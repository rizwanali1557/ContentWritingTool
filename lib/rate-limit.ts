import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";
import ApiUsage from "@/models/ApiUsage";

const HOURLY_LIMITS: Record<string, number> = {
  generate: 30,
  humanize: 40,
  keywords: 60,
  optimize: 30,
  advanced_generate: 20,
  citation_verify: 15,
};

export type ApiAction = keyof typeof HOURLY_LIMITS;

export async function checkRateLimit(
  userId: string,
  action: ApiAction
): Promise<{ allowed: true } | { allowed: false; error: string }> {
  await connectDB();
  const since = new Date(Date.now() - 60 * 60 * 1000);
  const count = await ApiUsage.countDocuments({
    userId,
    action,
    createdAt: { $gte: since },
  });

  const limit = HOURLY_LIMITS[action];
  if (count >= limit) {
    return {
      allowed: false,
      error: `Hourly limit reached for ${action} (${limit}/hour). Try again later.`,
    };
  }

  return { allowed: true };
}

export async function trackApiUsage(params: {
  userId: string;
  action: ApiAction;
  provider: "claude" | "writehuman";
  tokensUsed?: number;
  model?: string;
}) {
  await connectDB();
  await ApiUsage.create({
    userId: params.userId,
    action: params.action,
    provider: params.provider,
    tokensUsed: params.tokensUsed ?? 0,
    model: params.model,
  });
}

export async function getUserUsageStats(userId: string) {
  await connectDB();
  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);

  const rows = await ApiUsage.aggregate([
    {
      $match: {
        userId: new mongoose.Types.ObjectId(userId),
        createdAt: { $gte: startOfMonth },
      },
    },
    {
      $group: {
        _id: "$action",
        count: { $sum: 1 },
        tokens: { $sum: "$tokensUsed" },
      },
    },
  ]);

  const byAction: Record<string, { count: number; tokens: number }> = {};
  let totalTokens = 0;
  let totalCalls = 0;

  for (const row of rows) {
    byAction[row._id] = { count: row.count, tokens: row.tokens };
    totalTokens += row.tokens;
    totalCalls += row.count;
  }

  return { byAction, totalTokens, totalCalls };
}
