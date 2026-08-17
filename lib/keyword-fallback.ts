import { generateContent } from "./claude";
import type { KeywordData } from "@/types";

/** Claude AI keyword suggestions for the content workflow */
export async function suggestKeywordsWithClaude(
  seed: string,
  limit = 15
): Promise<KeywordData[]> {
  const prompt = `Generate exactly ${limit} SEO keyword phrases related to this topic: "${seed}"

Return ONLY a valid JSON array (no markdown, no explanation):
[
  {"keyword":"example keyword phrase","volume":0,"difficulty":45,"cpc":0,"competition":0.5}
]

Rules:
- Mix short-tail and long-tail keywords
- difficulty: integer 20-80
- competition: 0-1 decimal
- volume: use 0 (unknown)
- cpc: use 0`;

  const raw = await generateContent(prompt, 2048);
  const match = raw.match(/\[[\s\S]*\]/);
  if (!match) {
    throw new Error("Could not generate keyword suggestions");
  }

  const parsed = JSON.parse(match[0]) as Array<{
    keyword?: string;
    volume?: number;
    difficulty?: number;
    cpc?: number;
    competition?: number;
  }>;

  return parsed
    .filter((item) => item.keyword?.trim())
    .slice(0, limit)
    .map((item) => ({
      keyword: item.keyword!.trim(),
      volume: item.volume ?? 0,
      difficulty: item.difficulty ?? 50,
      cpc: item.cpc ?? 0,
      competition: item.competition ?? 0.5,
      trend: [],
    }));
}
