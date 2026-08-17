import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { claudeDeepHumanize } from "@/lib/claude-humanize";
import {
  writeHumanTextSimilarity,
} from "@/lib/writehuman";
import { connectDB } from "@/lib/mongodb";
import Content from "@/models/Content";
import { runHumanizeStep } from "@/lib/pipeline";
import { checkRateLimit, trackApiUsage } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { text, contentId, tone, language } = await req.json();

  if (!text?.trim()) {
    return NextResponse.json({ error: "Text is required" }, { status: 400 });
  }

  if (text.trim().length < 30) {
    return NextResponse.json(
      { error: "Text must be at least 30 characters to humanize" },
      { status: 400 }
    );
  }

  const rate = await checkRateLimit(session.user.id, "humanize");
  if (!rate.allowed) {
    return NextResponse.json({ error: rate.error }, { status: 429 });
  }

  try {
    const original = text.trim();
    let humanizedText = original;
    let humanizeSource = "fallback-original";
    let humanizeWarning: string | undefined;
    let wordsUsed = 0;
    let writeHumanMeta: {
      passes?: number;
      detectRetries?: number;
      tier?: string;
    } = {};

    console.log("[Humanize] pipeline start");

    const result = await runHumanizeStep(original, { language });
    humanizedText = result.text;
    humanizeSource = result.source;
    humanizeWarning = result.warning;
    wordsUsed = result.inputWords;
    writeHumanMeta = {
      passes: result.passes,
      tier: result.tier,
    };

    if (result.fallback) {
      console.log("[Humanize] WriteHuman unavailable — showing original draft");
    } else {
      const similarity = writeHumanTextSimilarity(original, humanizedText);
      console.log(
        `[Humanize] WriteHuman similarity vs original: ${Math.round(similarity * 100)}%`
      );

      if (!result.changed || similarity >= 0.85) {
        console.log(
          "[Humanize] WriteHuman output too similar — Claude fallback"
        );
        humanizedText = await claudeDeepHumanize(original, tone);
        humanizeSource = "writehuman+claude-fallback";
      }
    }

    const finalSimilarity = writeHumanTextSimilarity(original, humanizedText);
    console.log(
      `[Humanize] done — source=${humanizeSource}, similarity=${Math.round(finalSimilarity * 100)}%`
    );

    if (contentId) {
      await connectDB();
      await Content.findByIdAndUpdate(contentId, {
        humanizedContent: humanizedText,
        status: "humanized",
        humanizeSource,
        humanizeWarning,
        updatedAt: new Date(),
      });
    }

    await trackApiUsage({
      userId: session.user.id,
      action: "humanize",
      provider: result.fallback ? "claude" : "writehuman",
      tokensUsed: 0,
    });

    return NextResponse.json({
      humanizedContent: humanizedText,
      originalContent: original,
      humanizeSource,
      humanizeWarning,
      fallback: !!result.fallback,
      wordsUsed,
      changed: finalSimilarity < 0.65,
      passes: writeHumanMeta.passes,
      tier: writeHumanMeta.tier,
    });
  } catch (error) {
    console.error("Humanize failed:", error);
    const message =
      error instanceof Error ? error.message : "Humanization failed";

    return NextResponse.json({
      humanizedContent: text.trim(),
      originalContent: text.trim(),
      humanizeSource: "fallback-original",
      humanizeWarning: "Humanization unavailable, showing original draft",
      fallback: true,
      changed: false,
      error: message,
    });
  }
}
