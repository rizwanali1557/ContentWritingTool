import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import AdvancedArticleSession from "@/models/AdvancedArticleSession";
import { DEFAULT_LANGUAGE, DEFAULT_TONE } from "@/lib/content-config";

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const { topic, tone = DEFAULT_TONE, language = DEFAULT_LANGUAGE } = body as {
    topic?: string;
    tone?: string;
    language?: string;
  };

  if (!topic?.trim()) {
    return NextResponse.json({ error: "Topic is required" }, { status: 400 });
  }

  try {
    await connectDB();
    const created = await AdvancedArticleSession.create({
      userId: session.user.id,
      topic: topic.trim(),
      tone,
      language,
      status: "in_progress",
      currentStep: 1,
      messages: [],
      stepOutputs: {},
      tokensUsed: 0,
      keywordSource: "ai",
    });

    return NextResponse.json({ session: created });
  } catch (error) {
    console.error("Advanced session create failed:", error);
    return NextResponse.json({ error: "Could not create session" }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const id = req.nextUrl.searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Session id required" }, { status: 400 });
  }

  try {
    await connectDB();
    const doc = await AdvancedArticleSession.findOne({
      _id: id,
      userId: session.user.id,
    }).lean();

    if (!doc) {
      return NextResponse.json({ error: "Session not found" }, { status: 404 });
    }

    return NextResponse.json({ session: doc });
  } catch {
    return NextResponse.json({ error: "Fetch failed" }, { status: 500 });
  }
}
