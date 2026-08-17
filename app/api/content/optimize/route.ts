import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { insertKeywords, mapClaudeError } from "@/lib/claude";
import { connectDB } from "@/lib/mongodb";
import Content from "@/models/Content";
import { checkRateLimit, trackApiUsage } from "@/lib/rate-limit";
import { calculateKeywordDensity } from "@/lib/utils";

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { content, keywords, contentId } = await req.json();

  if (!content?.trim()) {
    return NextResponse.json({ error: "Content is required" }, { status: 400 });
  }

  if (!keywords?.length) {
    return NextResponse.json(
      { error: "At least one keyword is required" },
      { status: 400 }
    );
  }

  const rate = await checkRateLimit(session.user.id, "optimize");
  if (!rate.allowed) {
    return NextResponse.json({ error: rate.error }, { status: 429 });
  }

  try {
    const result = await insertKeywords(content, keywords);
    const keywordDensities = calculateKeywordDensity(result.content, keywords);
    const avgDensity =
      Object.values(keywordDensities).reduce((a, b) => a + b, 0) /
      keywords.length;
    const seoScore = Math.max(
      0,
      Math.min(100, Math.round(100 - Math.abs(avgDensity - 1.5) * 25))
    );

    if (contentId) {
      await connectDB();
      await Content.findByIdAndUpdate(contentId, {
        optimizedContent: result.content,
        keywords,
        status: "optimized",
        optimizeTokensUsed: result.tokensUsed,
        updatedAt: new Date(),
      });
    }

    await trackApiUsage({
      userId: session.user.id,
      action: "optimize",
      provider: "claude",
      tokensUsed: result.tokensUsed,
      model: result.model,
    });

    return NextResponse.json({
      optimizedContent: result.content,
      keywords,
      keywordDensities,
      seoScore,
      tokensUsed: result.tokensUsed,
      model: result.model,
    });
  } catch (error) {
    console.error("Optimize failed:", error);
    const message = mapClaudeError(error).message;
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
