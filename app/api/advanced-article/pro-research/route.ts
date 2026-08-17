import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import User from "@/models/User";
import { getProResearch } from "@/lib/pro-advanced-article";
import { canAccessProFeatures } from "@/lib/plan-access";

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const topic = body?.topic?.toString().trim();
  const language = body?.language?.toString();
  const length = body?.length?.toString();
  const type = body?.type?.toString();
  const tone = body?.tone?.toString();
  const style = body?.style?.toString();
  if (!topic) {
    return NextResponse.json({ error: "Topic is required" }, { status: 400 });
  }

  try {
    await connectDB();
    const user = await User.findById(session.user.id).select("plan");
    const hasAccess = canAccessProFeatures(user?.plan);

    if (!hasAccess) {
      return NextResponse.json(
        { error: "Pro plan required for this feature", locked: true },
        { status: 403 }
      );
    }

    const research = await getProResearch(topic, { language, length, type, tone, style });
    return NextResponse.json({ research });
  } catch (error) {
    console.error("Pro research failed", error);
    return NextResponse.json({ error: "Could not load pro research" }, { status: 500 });
  }
}
