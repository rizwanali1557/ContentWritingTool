import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import Content from "@/models/Content";
import { optimizeForSEO, isSeoStepEnabled, pickSecondaryKeywords } from "@/lib/seoOptimizer";
import { mapClaudeError } from "@/lib/claude";
import { checkRateLimit, trackApiUsage } from "@/lib/rate-limit";
import type { KeywordData } from "@/types";
import type { NicheClassification } from "@/types/niche";

function pickPrimaryKeyword(
  selected: string[],
  suggestions: KeywordData[]
): string {
  if (!selected.length) return "";
  const ranked = selected.map((kw) => {
    const meta = suggestions.find((s) => s.keyword === kw);
    return {
      kw,
      volume: meta?.volume ?? 0,
      difficulty: meta?.difficulty ?? 50,
    };
  });
  ranked.sort((a, b) => b.volume - a.volume || a.difficulty - b.difficulty);
  return ranked[0].kw;
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isSeoStepEnabled()) {
    return NextResponse.json({
      skipped: true,
      warning: "SEO optimization step is disabled (ENABLE_SEO_STEP=false)",
    });
  }

  const {
    article,
    topic,
    selectedKeywords = [],
    keywordSuggestions = [],
    contentId,
    classification: bodyClassification,
  } = await req.json();

  if (!article?.trim()) {
    return NextResponse.json({ error: "Article is required" }, { status: 400 });
  }

  const primaryKeyword = pickPrimaryKeyword(
    selectedKeywords,
    keywordSuggestions as KeywordData[]
  );

  if (!primaryKeyword) {
    return NextResponse.json({
      skipped: true,
      warning:
        "No primary keyword selected — skipping SEO optimization. Select keywords first or continue to Finish.",
    });
  }

  const rate = await checkRateLimit(session.user.id, "optimize");
  if (!rate.allowed) {
    return NextResponse.json({ error: rate.error }, { status: 429 });
  }

  try {
    let classification: NicheClassification | undefined = bodyClassification;

    if (!classification?.niche && contentId) {
      await connectDB();
      const doc = (await Content.findById(contentId)
        .select("nicheClassification")
        .lean()) as { nicheClassification?: NicheClassification } | null;
      if (doc?.nicheClassification) {
        classification = doc.nicheClassification;
      }
    }

    const result = await optimizeForSEO({
      article,
      primaryKeyword,
      secondaryKeywords: pickSecondaryKeywords(selectedKeywords, primaryKeyword),
      topic: topic || primaryKeyword,
      classification,
    });

    const { tokensUsed, model, ...seoPackage } = result;

    if (contentId) {
      await connectDB();
      await Content.findByIdAndUpdate(contentId, {
        seoPackage,
        optimizedContent: seoPackage.article,
        status: "seo_ready",
        seoTokensUsed: tokensUsed,
        updatedAt: new Date(),
      });
    }

    await trackApiUsage({
      userId: session.user.id,
      action: "optimize",
      provider: "claude",
      tokensUsed,
      model,
    });

    return NextResponse.json({ seoPackage, tokensUsed, model });
  } catch (error) {
    console.error("SEO optimize failed:", error);
    const message = mapClaudeError(error).message;
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
