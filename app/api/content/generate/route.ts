import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import Content from "@/models/Content";
import { generateDraft, mapClaudeError } from "@/lib/claude";
import { classifyTopic } from "@/lib/nicheClassifier";
import { fetchCurrentFactsContext } from "@/lib/searchGrounding";
import { appendDisclaimer, getDisclaimerForNiche } from "@/lib/disclaimers";
import { countWords } from "@/lib/utils";
import {
  DEFAULT_LANGUAGE,
  DEFAULT_TONE,
  validateGenerateInput,
} from "@/lib/content-config";
import { checkRateLimit, trackApiUsage } from "@/lib/rate-limit";
import { runCitationVerificationStep } from "@/lib/pipeline";
import { getAnthropicApiKey, isVercelRuntime } from "@/lib/anthropic-env";
import type { ContentType, Tone } from "@/types";
import type { NicheClassification } from "@/types/niche";

export const maxDuration = 60;

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const {
    topic,
    contentType = "medium",
    wordLimit,
    tone = DEFAULT_TONE,
    language = DEFAULT_LANGUAGE,
    classification: clientClassification,
  } = body as {
    topic?: string;
    contentType?: ContentType;
    wordLimit?: number;
    tone?: Tone;
    language?: string;
    classification?: NicheClassification;
  };

  const validation = validateGenerateInput({ topic, contentType, wordLimit });
  if (!validation.ok) {
    return NextResponse.json({ error: validation.error }, { status: 400 });
  }

  if (!getAnthropicApiKey()) {
    return NextResponse.json(
      { error: "ANTHROPIC_API_KEY is not set on the server" },
      { status: 500 }
    );
  }

  const rate = await checkRateLimit(session.user.id, "generate");
  if (!rate.allowed) {
    return NextResponse.json({ error: rate.error }, { status: 429 });
  }

  try {
    let classification = clientClassification;
    let classifyTokens = 0;

    if (!classification?.niche) {
      const classified = await classifyTopic({ topic: topic!.trim() });
      classification = classified.classification;
      classifyTokens = classified.tokensUsed;
    }

    let groundingContext: string | undefined;
    let groundingTokens = 0;

    if (classification.freshnessSensitive && !isVercelRuntime()) {
      const grounded = await fetchCurrentFactsContext({
        topic: topic!.trim(),
        primaryKeyword: topic!.trim(),
      });
      if (grounded) {
        groundingContext = grounded.context;
        groundingTokens = grounded.tokensUsed;
      }
    }

    const result = await generateDraft({
      topic: topic!.trim(),
      tone,
      contentType,
      customWords: wordLimit,
      language,
      classification,
      groundingContext,
    });

    let citationCheck;
    if (isVercelRuntime()) {
      citationCheck = {
        revisedArticle: result.draft,
        verifiedCitations: [],
        softenedClaims: [],
        flaggedForReview: [],
        skipped: true,
        skipReason: "disabled" as const,
      };
    } else {
      citationCheck = await runCitationVerificationStep(
        result.draft,
        classification
      );
    }

    let draft = citationCheck.revisedArticle;

    const disclaimer = getDisclaimerForNiche(
      classification.niche,
      classification.isYMYL
    );
    if (disclaimer) {
      draft = appendDisclaimer(draft, disclaimer);
    }

    const actualWordCount = countWords(draft);
    let contentId: string | undefined;
    let warning: string | undefined;

    if (citationCheck.warning) warning = citationCheck.warning;

    try {
      await connectDB();
      const saved = await Content.create({
        userId: session.user.id,
        title: topic!.trim(),
        originalContent: draft,
        wordCount: actualWordCount,
        contentType,
        status: "draft",
        model: result.model,
        tokensUsed:
          result.tokensUsed +
          classifyTokens +
          groundingTokens +
          (citationCheck.tokensUsed ?? 0),
        citationCheck,
        nicheClassification: classification,
        disclaimer,
      });
      contentId = saved._id.toString();
    } catch (dbError) {
      console.error("Content save failed:", dbError);
      warning =
        warning ??
        "Content generated but could not save to history. Check MongoDB connection.";
    }

    await trackApiUsage({
      userId: session.user.id,
      action: "generate",
      provider: "claude",
      tokensUsed: result.tokensUsed + classifyTokens + groundingTokens,
      model: result.model,
    });

    if (citationCheck.tokensUsed && !citationCheck.skipped) {
      await trackApiUsage({
        userId: session.user.id,
        action: "citation_verify",
        provider: "claude",
        tokensUsed: citationCheck.tokensUsed,
        model: result.model,
      });
    }

    return NextResponse.json({
      content: draft,
      draft,
      wordCount: actualWordCount,
      tokensUsed:
        result.tokensUsed +
        classifyTokens +
        groundingTokens +
        (citationCheck.tokensUsed ?? 0),
      model: result.model,
      contentId,
      warning,
      citationCheck,
      nicheClassification: classification,
      disclaimer,
    });
  } catch (error) {
    console.error("Generate failed:", error);
    const message = mapClaudeError(error).message;
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
