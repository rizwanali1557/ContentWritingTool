import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import Content from "@/models/Content";
import { runCitationVerificationStep } from "@/lib/pipeline";
import { mapClaudeError } from "@/lib/claude";
import { checkRateLimit, trackApiUsage } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const { article, contentId } = body as {
    article?: string;
    contentId?: string;
  };

  if (!article?.trim()) {
    return NextResponse.json({ error: "Article text is required" }, { status: 400 });
  }

  const rate = await checkRateLimit(session.user.id, "citation_verify");
  if (!rate.allowed) {
    return NextResponse.json({ error: rate.error }, { status: 429 });
  }

  try {
    const citationCheck = await runCitationVerificationStep(article.trim());

    if (contentId && !citationCheck.unavailable) {
      await connectDB();
      await Content.findOneAndUpdate(
        { _id: contentId, userId: session.user.id },
        {
          $set: {
            originalContent: citationCheck.revisedArticle,
            citationCheck,
            updatedAt: new Date(),
          },
        }
      );
    }

    if (citationCheck.tokensUsed) {
      await trackApiUsage({
        userId: session.user.id,
        action: "citation_verify",
        provider: "claude",
        tokensUsed: citationCheck.tokensUsed,
      });
    }

    return NextResponse.json({ citationCheck });
  } catch (error) {
    console.error("Citation verify failed:", error);
    return NextResponse.json(
      { error: mapClaudeError(error).message },
      { status: 500 }
    );
  }
}
