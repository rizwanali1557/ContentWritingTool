import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import Content from "@/models/Content";
import AdvancedArticleSession from "@/models/AdvancedArticleSession";
import { buildResearchSummary } from "@/lib/advancedArticle";
import { runAdvancedArticlePipeline } from "@/lib/pipeline";
import { mapClaudeError } from "@/lib/claude";
import { isVercelRuntime } from "@/lib/anthropic-env";
import { checkRateLimit, trackApiUsage } from "@/lib/rate-limit";
import type { KeywordData } from "@/types";

export const maxDuration = 60;

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const { sessionId, useFreshKeywords, source: contentSource } = body as {
    sessionId?: string;
    useFreshKeywords?: boolean;
    source?: "advanced_article" | "pro_advanced_article";
  };

  if (!sessionId) {
    return NextResponse.json({ error: "Session id required" }, { status: 400 });
  }

  const humanizeRate = await checkRateLimit(session.user.id, "humanize");
  if (!humanizeRate.allowed) {
    return NextResponse.json({ error: humanizeRate.error }, { status: 429 });
  }

  try {
    await connectDB();
    const doc = await AdvancedArticleSession.findOne({
      _id: sessionId,
      userId: session.user.id,
    });

    if (!doc) {
      return NextResponse.json({ error: "Session not found" }, { status: 404 });
    }

    const draft =
      doc.stepOutputs?.finalArticleDraft ||
      doc.stepOutputs?.step7?.article;

    if (!draft) {
      return NextResponse.json(
        { error: "Generate the article first (Step 7)" },
        { status: 400 }
      );
    }

    const step2 = doc.stepOutputs?.step2;
    const researchSummary = buildResearchSummary(doc.stepOutputs ?? {});

    let pipelineResult;
    let pipelineError: string | undefined;

    try {
      pipelineResult = await runAdvancedArticlePipeline({
        draft,
        topic: doc.topic,
        tone: doc.tone,
        language: doc.language,
        wizardKeywords: step2?.keywords,
        primaryKeyword: step2?.primaryKeyword,
        keywordSource: doc.keywordSource,
        useFreshKeywords: useFreshKeywords ?? doc.keywordSource === "ai",
        skipHumanize: true,
        skipCitation: isVercelRuntime(),
      });
    } catch (err) {
      pipelineError = mapClaudeError(err).message;
      pipelineResult = {
        humanizedContent: "",
        optimizedContent: draft,
        seoPackage: undefined,
        selectedKeywords: step2?.keywords?.slice(0, 5).map((k: KeywordData) => k.keyword) ?? [],
        keywordSuggestions: step2?.keywords ?? [],
        warnings: [pipelineError],
        tokensUsed: { citation: 0, humanize: 0, keywords: 0, insert: 0, seo: 0 },
      };
    }

    const totalPipelineTokens =
      pipelineResult.tokensUsed.citation +
      pipelineResult.tokensUsed.humanize +
      pipelineResult.tokensUsed.keywords +
      pipelineResult.tokensUsed.insert +
      pipelineResult.tokensUsed.seo;

    doc.researchSummary = researchSummary;
    doc.tokensUsed = (doc.tokensUsed ?? 0) + totalPipelineTokens;
    doc.status = pipelineError ? "failed" : "completed";
    doc.pipelineError = pipelineError;
    doc.updatedAt = new Date();

    const saveSource = contentSource ?? "advanced_article";

    const contentUpdate: Record<string, unknown> = {
      optimizedContent: pipelineResult.optimizedContent,
      keywords: pipelineResult.selectedKeywords,
      researchSummary,
      source: saveSource,
      advancedSessionId: doc._id,
      updatedAt: new Date(),
    };

    if (pipelineResult.humanizedContent) {
      contentUpdate.humanizedContent = pipelineResult.humanizedContent;
    }

    if (pipelineResult.seoPackage) {
      contentUpdate.seoPackage = pipelineResult.seoPackage;
      contentUpdate.status = "seo_ready";
      contentUpdate.seoTokensUsed = pipelineResult.tokensUsed.seo;
    } else if (pipelineResult.optimizedContent !== draft) {
      contentUpdate.status = "optimized";
      contentUpdate.optimizeTokensUsed = pipelineResult.tokensUsed.insert;
    } else {
      contentUpdate.status = "draft";
    }

    if (pipelineResult.humanizeWarning) {
      contentUpdate.humanizeWarning = pipelineResult.humanizeWarning;
    }

    if (pipelineResult.citationCheck) {
      contentUpdate.citationCheck = pipelineResult.citationCheck;
      contentUpdate.originalContent = pipelineResult.citationCheck.revisedArticle;
    }

    let contentId = doc.contentId?.toString();
    if (contentId) {
      await Content.findOneAndUpdate(
        { _id: contentId, userId: session.user.id },
        { $set: contentUpdate }
      );
    } else {
      const saved = await Content.create({
        userId: session.user.id,
        title: doc.topic,
        originalContent: draft,
        ...contentUpdate,
        wordCount: draft.split(/\s+/).filter(Boolean).length,
        contentType: "custom",
      });
      contentId = saved._id.toString();
      doc.contentId = saved._id;
    }

    await doc.save();

    if (pipelineResult.tokensUsed.insert) {
      await trackApiUsage({
        userId: session.user.id,
        action: "optimize",
        provider: "claude",
        tokensUsed: pipelineResult.tokensUsed.insert,
      });
    }
    if (pipelineResult.tokensUsed.seo) {
      await trackApiUsage({
        userId: session.user.id,
        action: "optimize",
        provider: "claude",
        tokensUsed: pipelineResult.tokensUsed.seo,
      });
    }
    if (pipelineResult.tokensUsed.citation) {
      await trackApiUsage({
        userId: session.user.id,
        action: "citation_verify",
        provider: "claude",
        tokensUsed: pipelineResult.tokensUsed.citation,
      });
    }
    await trackApiUsage({
      userId: session.user.id,
      action: "humanize",
      provider: "writehuman",
      tokensUsed: pipelineResult.tokensUsed.humanize,
    });

    return NextResponse.json({
      session: doc,
      contentId,
      humanizedContent: pipelineResult.humanizedContent,
      optimizedContent: pipelineResult.optimizedContent,
      seoPackage: pipelineResult.seoPackage,
      selectedKeywords: pipelineResult.selectedKeywords,
      keywordSuggestions: pipelineResult.keywordSuggestions,
      warnings: pipelineResult.warnings,
      pipelineError,
      researchSummary,
      citationCheck: pipelineResult.citationCheck,
      rawDraft: draft,
    });
  } catch (error) {
    console.error("Advanced pipeline failed:", error);
    return NextResponse.json(
      { error: mapClaudeError(error).message },
      { status: 500 }
    );
  }
}
