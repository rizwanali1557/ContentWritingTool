import "server-only";

import { runClaudePrompt, CLAUDE_MODEL } from "@/lib/claude";
import type {
  NicheCategory,
  NicheClassification,
  SearchIntent,
  SuggestedSchemaType,
} from "@/types/niche";

const VALID_NICHES: NicheCategory[] = [
  "health_medical",
  "finance_legal",
  "tech_software",
  "tech_hardware",
  "travel",
  "food_recipe",
  "lifestyle_relationships",
  "education_howto",
  "home_diy",
  "career_business",
  "general",
];

const VALID_INTENTS: SearchIntent[] = [
  "informational",
  "commercial_investigation",
  "transactional",
  "navigational",
];

const VALID_SCHEMAS: SuggestedSchemaType[] = [
  "Article",
  "HowTo",
  "FAQPage",
  "Recipe",
  "Product",
  "Review",
  "Course",
];

function buildClassificationPrompt(topic: string, primaryKeyword?: string): string {
  const kw = primaryKeyword?.trim() || topic.trim();
  return `Classify the following content topic across four dimensions. Return ONLY
valid JSON, no markdown fences, no preamble.

Topic: ${topic.trim()}
Primary keyword: ${kw}

Classify:
1. niche: one of ["health_medical", "finance_legal", "tech_software",
   "tech_hardware", "travel", "food_recipe", "lifestyle_relationships",
   "education_howto", "home_diy", "career_business", "general"]
2. isYMYL: boolean — true if this topic falls under Google's "Your Money or
   Your Life" category (health, financial, legal, safety-critical advice
   where inaccurate information could cause real harm)
3. freshnessSensitive: boolean — true if this topic involves pricing,
   software features, product specs, current events, rankings, or anything
   that commonly changes within months and could go stale
4. searchIntent: one of ["informational", "commercial_investigation",
   "transactional", "navigational"]
5. suggestedSchema: one of ["Article", "HowTo", "FAQPage", "Recipe",
   "Product", "Review", "Course"] — pick the single best fit

Return this exact JSON shape:
{
  "niche": string,
  "isYMYL": boolean,
  "freshnessSensitive": boolean,
  "searchIntent": string,
  "suggestedSchema": string,
  "reasoning": string
}`;
}

function extractJsonObject(text: string): string {
  const cleaned = text.replace(/```json|```/g, "").trim();
  const start = cleaned.indexOf("{");
  if (start === -1) return cleaned;
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let i = start; i < cleaned.length; i++) {
    const ch = cleaned[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === "\\") escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') inString = true;
    else if (ch === "{") depth++;
    else if (ch === "}") {
      depth--;
      if (depth === 0) return cleaned.slice(start, i + 1);
    }
  }
  return cleaned.slice(start);
}

function normalizeClassification(raw: Partial<NicheClassification>): NicheClassification {
  const niche = VALID_NICHES.includes(raw.niche as NicheCategory)
    ? (raw.niche as NicheCategory)
    : "general";
  const searchIntent = VALID_INTENTS.includes(raw.searchIntent as SearchIntent)
    ? (raw.searchIntent as SearchIntent)
    : "informational";
  const suggestedSchema = VALID_SCHEMAS.includes(
    raw.suggestedSchema as SuggestedSchemaType
  )
    ? (raw.suggestedSchema as SuggestedSchemaType)
    : "Article";

  return {
    niche,
    isYMYL: Boolean(raw.isYMYL),
    freshnessSensitive: Boolean(raw.freshnessSensitive),
    searchIntent,
    suggestedSchema,
    reasoning: raw.reasoning?.trim() || "Classified based on topic keywords.",
  };
}

const FALLBACK: NicheClassification = {
  niche: "general",
  isYMYL: false,
  freshnessSensitive: false,
  searchIntent: "informational",
  suggestedSchema: "Article",
  reasoning: "Default classification — could not parse niche analysis.",
};

/** Classify topic before content generation (fast, no web search) */
export async function classifyTopic(params: {
  topic: string;
  primaryKeyword?: string;
}): Promise<{ classification: NicheClassification; tokensUsed: number }> {
  const prompt = buildClassificationPrompt(params.topic, params.primaryKeyword);

  const { text, tokensUsed } = await runClaudePrompt(
    "You are a content taxonomy classifier. Return only valid JSON.",
    prompt,
    512,
    { temperature: 0.2 }
  );

  try {
    const parsed = JSON.parse(extractJsonObject(text)) as Partial<NicheClassification>;
    return { classification: normalizeClassification(parsed), tokensUsed };
  } catch {
    console.error("Niche classification parse failed:", text.slice(0, 300));
    return { classification: FALLBACK, tokensUsed };
  }
}

export { CLAUDE_MODEL };
