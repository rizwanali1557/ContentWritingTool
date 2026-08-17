import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { classifyTopic } from "@/lib/nicheClassifier";
import { mapClaudeError } from "@/lib/claude";
import { checkRateLimit, trackApiUsage } from "@/lib/rate-limit";
import type { NicheClassification } from "@/types/niche";

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const { topic, primaryKeyword, classification } = body as {
    topic?: string;
    primaryKeyword?: string;
    classification?: NicheClassification;
  };

  if (!topic?.trim()) {
    return NextResponse.json({ error: "Topic is required" }, { status: 400 });
  }

  if (classification?.niche) {
    return NextResponse.json({ classification });
  }

  const rate = await checkRateLimit(session.user.id, "generate");
  if (!rate.allowed) {
    return NextResponse.json({ error: rate.error }, { status: 429 });
  }

  try {
    const result = await classifyTopic({
      topic: topic.trim(),
      primaryKeyword,
    });

    await trackApiUsage({
      userId: session.user.id,
      action: "generate",
      provider: "claude",
      tokensUsed: result.tokensUsed,
    });

    return NextResponse.json({
      classification: result.classification,
      tokensUsed: result.tokensUsed,
    });
  } catch (error) {
    console.error("Niche classify failed:", error);
    return NextResponse.json(
      { error: mapClaudeError(error).message },
      { status: 500 }
    );
  }
}
