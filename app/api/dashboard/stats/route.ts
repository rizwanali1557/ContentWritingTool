import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import Content from "@/models/Content";
import { getUserUsageStats } from "@/lib/rate-limit";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    await connectDB();
    const userId = session.user.id;

    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    const contents = await Content.find({ userId });
    const thisMonth = contents.filter(
      (c) => new Date(c.createdAt) >= startOfMonth
    );

    const humanizedCount = contents.filter(
      (c) =>
        c.status === "humanized" ||
        c.status === "optimized" ||
        c.status === "seo_ready"
    ).length;

    const keywordsResearched = contents.reduce(
      (sum, c) => sum + (c.keywords?.length ?? 0),
      0
    );

    const recent = await Content.find({ userId })
      .sort({ createdAt: -1 })
      .limit(5)
      .select("title status wordCount createdAt updatedAt")
      .lean();

    const usage = await getUserUsageStats(userId);

    return NextResponse.json({
      stats: {
        totalContent: thisMonth.length,
        humanizedCount,
        keywordsResearched,
        contentSaved: contents.length,
        totalTokens: usage.totalTokens,
        totalApiCalls: usage.totalCalls,
        usageByAction: usage.byAction,
      },
      recent,
    });
  } catch {
    return NextResponse.json({ error: "Stats fetch failed" }, { status: 500 });
  }
}
