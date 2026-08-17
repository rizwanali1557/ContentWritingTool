import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { extractSeedCandidates } from "@/lib/extract-seed";
import { suggestKeywordsWithClaude } from "@/lib/keyword-fallback";
import { checkRateLimit, trackApiUsage } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { content, limit = 15 } = await req.json();

  if (!content?.trim()) {
    return NextResponse.json({ error: "Content is required" }, { status: 400 });
  }

  const rate = await checkRateLimit(session.user.id, "keywords");
  if (!rate.allowed) {
    return NextResponse.json({ error: rate.error }, { status: 429 });
  }

  const seeds = extractSeedCandidates(content);
  if (!seeds.length) {
    return NextResponse.json(
      { error: "Could not extract topic from content" },
      { status: 400 }
    );
  }

  try {
    const keywords = await suggestKeywordsWithClaude(seeds[0], limit);
    await trackApiUsage({
      userId: session.user.id,
      action: "keywords",
      provider: "claude",
    });
    return NextResponse.json({
      seed: seeds[0],
      keywords,
      total: keywords.length,
      source: "claude",
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Keyword suggestion failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
