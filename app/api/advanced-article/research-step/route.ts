import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import AdvancedArticleSession from "@/models/AdvancedArticleSession";

export const maxDuration = 60;
import {
  mergeStepOutputs,
  runResearchStep,
} from "@/lib/advancedArticle";
import { mapClaudeError } from "@/lib/claude";
import { checkRateLimit, trackApiUsage } from "@/lib/rate-limit";
import type { AdvancedStepOutputs } from "@/types/advanced-article";

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const { sessionId, step, outline, metadata } = body as {
    sessionId?: string;
    step?: number;
    outline?: string;
    metadata?: {
      title?: string;
      language?: string;
      length?: string;
      type?: string;
      tone?: string;
      style?: string;
    };
  };

  if (!sessionId || !step || step < 1 || step > 6) {
    return NextResponse.json({ error: "Invalid session or step" }, { status: 400 });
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

    if (step === 6 && outline?.trim()) {
      const wordCountMatch = outline.match(/target word count[:\s*]*(\d[\d,]*)/i);
      const wordCount = wordCountMatch
        ? parseInt(wordCountMatch[1].replace(/,/g, ""), 10)
        : doc.stepOutputs?.step6?.wordCount ?? 1500;

      const stepOutputs = mergeStepOutputs(doc.stepOutputs ?? {}, {
        step6: { outline: outline.trim(), wordCount },
      });

      const approvalMessages = [
        ...(doc.messages ?? []),
        {
          role: "user" as const,
          content: `I've reviewed and approved this final outline for the article:\n\n${outline.trim()}`,
        },
        {
          role: "assistant" as const,
          content: "Outline approved. Ready to write the full article when you are.",
        },
      ];

      doc.messages = approvalMessages;
      doc.stepOutputs = stepOutputs;
      doc.wordCount = wordCount;
      doc.currentStep = 7;
      doc.updatedAt = new Date();
      await doc.save();

      return NextResponse.json({ session: doc, skippedGeneration: true });
    }

    const result = await runResearchStep({
      step,
      topic: doc.topic,
      messages: doc.messages ?? [],
      metadata,
    });

    const stepOutputs = mergeStepOutputs(
      (doc.stepOutputs ?? {}) as AdvancedStepOutputs,
      result.stepOutput
    );

    doc.messages = result.messages;
    doc.stepOutputs = stepOutputs;
    doc.tokensUsed = (doc.tokensUsed ?? 0) + result.tokensUsed;
    doc.currentStep = step + 1;
    doc.keywordSource = result.keywordSource;

    if (stepOutputs.step6?.wordCount) {
      doc.wordCount = stepOutputs.step6.wordCount;
    }

    doc.updatedAt = new Date();
    await doc.save();

    await trackApiUsage({
      userId: session.user.id,
      action: "advanced_generate",
      provider: "claude",
      tokensUsed: result.tokensUsed,
    });

    return NextResponse.json({ session: doc });
  } catch (error) {
    console.error("Research step failed:", error);
    const message = error instanceof Error ? error.message : "Research step failed";
    console.error("Research step failed", error);
    return NextResponse.json(
      { error: message },
      { status: 500 }
    );
  }
}
