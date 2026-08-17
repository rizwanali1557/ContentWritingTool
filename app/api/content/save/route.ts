import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import Content from "@/models/Content";

const SAVE_FIELDS = [
  "title",
  "originalContent",
  "humanizedContent",
  "optimizedContent",
  "seoPackage",
  "keywords",
  "status",
  "contentType",
  "wordCount",
  "aiScore",
  "humanScore",
  "model",
  "tokensUsed",
  "optimizeTokensUsed",
  "seoTokensUsed",
  "humanizeSource",
  "humanizeWarning",
  "source",
  "advancedSessionId",
  "researchSummary",
  "citationCheck",
  "nicheClassification",
  "disclaimer",
  "authorCredential",
] as const;

function pickSavePayload(body: Record<string, unknown>) {
  const payload: Record<string, unknown> = { updatedAt: new Date() };
  for (const key of SAVE_FIELDS) {
    if (body[key] !== undefined) payload[key] = body[key];
  }
  return payload;
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const contentId = body.contentId as string | undefined;

  try {
    await connectDB();
    const payload = pickSavePayload(body);

    if (contentId) {
      const updated = await Content.findOneAndUpdate(
        { _id: contentId, userId: session.user.id },
        { $set: payload },
        { new: true, runValidators: true }
      );

      if (!updated) {
        return NextResponse.json({ error: "Content not found" }, { status: 404 });
      }

      return NextResponse.json({ content: updated });
    }

    const saved = await Content.create({
      userId: session.user.id,
      ...payload,
    });

    return NextResponse.json({ content: saved });
  } catch (error) {
    console.error("Save failed:", error);
    const msg = error instanceof Error ? error.message : "Save failed";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    await connectDB();
    const contents = await Content.find({ userId: session.user.id })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    return NextResponse.json({ contents });
  } catch {
    return NextResponse.json({ error: "Fetch failed" }, { status: 500 });
  }
}
