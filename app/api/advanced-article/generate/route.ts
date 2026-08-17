import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import Content from "@/models/Content";
import AdvancedArticleSession from "@/models/AdvancedArticleSession";
import {
  generateArticleFromResearch,
  mergeStepOutputs,
} from "@/lib/advancedArticle";
import { mapClaudeError } from "@/lib/claude";
import { countWords } from "@/lib/utils";
import { checkRateLimit, trackApiUsage } from "@/lib/rate-limit";

export const maxDuration = 60;

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const { sessionId, tone, wordCount, language, metadata, source: contentSource } = body as {
    sessionId?: string;
    tone?: string;
    wordCount?: number;
    language?: string;
    source?: "advanced_article" | "pro_advanced_article";
    metadata?: {
      title?: string;
      language?: string;
      length?: string;
      type?: string;
      tone?: string;
      style?: string;
    };
  };

  if (!sessionId) {
    return NextResponse.json({ error: "Session id required" }, { status: 400 });
  }

  const rate = await checkRateLimit(session.user.id, "advanced_generate");
  if (!rate.allowed) {
    return NextResponse.json({ error: rate.error }, { status: 429 });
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

    if (!doc.stepOutputs?.step6?.outline) {
      return NextResponse.json(
        { error: "Complete Step 6 (Final Outline) first" },
        { status: 400 }
      );
    }

    const targetWords =
      wordCount ?? doc.stepOutputs.step6.wordCount ?? doc.wordCount ?? 1500;
    const articleTone = tone ?? doc.tone ?? "Professional";
    const articleLanguage = language ?? doc.language ?? "English";
    const articleMetadata = {
      title: metadata?.title ?? doc.topic,
      language: metadata?.language ?? articleLanguage,
      length: metadata?.length,
      type: metadata?.type,
      tone: metadata?.tone ?? articleTone,
      style: metadata?.style,
    };

    const result = await generateArticleFromResearch({
      messages: doc.messages ?? [],
      tone: articleTone,
      wordCount: targetWords,
      language: articleLanguage,
      title: articleMetadata.title,
      length: articleMetadata.length,
      type: articleMetadata.type,
      style: articleMetadata.style,
    });

    const stepOutputs = mergeStepOutputs(doc.stepOutputs ?? {}, {
      step7: { article: result.article },
      finalArticleDraft: result.article,
    });

    doc.messages = result.messages;
    doc.stepOutputs = stepOutputs;
    doc.tone = articleTone;
    doc.language = articleLanguage;
    doc.wordCount = targetWords;
    doc.tokensUsed = (doc.tokensUsed ?? 0) + result.tokensUsed;
    doc.currentStep = 7;
    doc.status = "pipeline";
    doc.updatedAt = new Date();

    let contentId = doc.contentId?.toString();
    const actualWordCount = countWords(result.article);

    const saveSource = contentSource ?? "advanced_article";

    if (!contentId) {
      const saved = await Content.create({
        userId: session.user.id,
        title: doc.topic,
        originalContent: result.article,
        wordCount: actualWordCount,
        contentType: "custom",
        status: "draft",
        model: result.model,
        tokensUsed: result.tokensUsed,
        source: saveSource,
        advancedSessionId: doc._id,
      });
      contentId = saved._id.toString();
      doc.contentId = saved._id;
    } else {
      await Content.findOneAndUpdate(
        { _id: contentId, userId: session.user.id },
        {
          $set: {
            originalContent: result.article,
            wordCount: actualWordCount,
            tokensUsed: result.tokensUsed,
            updatedAt: new Date(),
          },
        }
      );
    }

    await doc.save();

    await trackApiUsage({
      userId: session.user.id,
      action: "advanced_generate",
      provider: "claude",
      tokensUsed: result.tokensUsed,
      model: result.model,
    });

    return NextResponse.json({
      session: doc,
      article: result.article,
      contentId,
      wordCount: actualWordCount,
      tokensUsed: result.tokensUsed,
    });
  } catch (error) {
    console.error("Article generation failed:", error);
    const message = error instanceof Error ? error.message : "Article generation failed";
    console.error("Article generation failed", error);
    return NextResponse.json(
      { error: message },
      { status: 500 }
    );
  }
}
