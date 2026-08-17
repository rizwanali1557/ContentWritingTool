import { runClaudeConversation, CLAUDE_MODEL } from "@/lib/claude";
import { normalizeMarkdown, MARKDOWN_BLOG_FORMAT } from "@/lib/content-format";
import { withRetry } from "@/lib/retry";
import type { KeywordData } from "@/types";
import type {
  AdvancedStepOutputs,
  ClaudeConversationMessage,
  ResearchSummary,
} from "@/types/advanced-article";

export const RESEARCH_SYSTEM_PROMPT = `You are an expert SEO content strategist and semantic search researcher.
Guide the user through a rigorous research process to plan a comprehensive, rank-worthy article.
Be specific, actionable, and thorough. Use Markdown formatting where helpful.`;

export interface ResearchPromptMetadata {
  title?: string;
  language?: string;
  length?: string;
  type?: string;
  tone?: string;
  style?: string;
}

function formatPromptMetadata(metadata?: ResearchPromptMetadata) {
  const title = metadata?.title?.trim() || "(not provided)";
  const language = metadata?.language?.trim() || "English";
  const length = metadata?.length?.trim() || "medium";
  const type = metadata?.type?.trim() || "Informative";
  const tone = metadata?.tone?.trim() || "Professional";
  const style = metadata?.style?.trim() || "Professional";

  return `Content brief:
- Title: ${title}
- Language: ${language}
- Length: ${length}
- Type: ${type}
- Tone: ${tone}
- Style: ${style}`;
}

export function buildResearchStepPrompt(
  step: number,
  topic: string,
  metadata?: ResearchPromptMetadata
): string {
  const promptMetadata = formatPromptMetadata(metadata);
  const stepPrompts: Record<number, (topic: string) => string> = {
    1: (topic) =>
      `We're starting semantic SEO research for this article topic: "${topic}"

${promptMetadata}

Step 1 — Brainstorm:
- List 5–8 unique angles and hooks that would differentiate this article
- Identify the target audience and their main pain points
- Suggest 3–4 content formats or approaches (how-to, comparison, guide, etc.)
- Note any timely trends or seasonal angles
- Tailor the brainstorm to the requested content type, tone, and style

Provide a thorough brainstorm now.`,

    2: (topic) =>
      `Step 2 — Keyword Research for "${topic}":

${promptMetadata}

Based on our brainstorm above, provide semantic SEO keywords.

Return your response in two parts:
1. A brief explanation of keyword strategy (2–3 sentences)
2. A JSON array with exactly 15 keywords in this format (no markdown code fence):
[{"keyword":"phrase","volume":0,"difficulty":45,"cpc":0,"competition":0.5}]

Include: 1 primary keyword, 5–7 secondary keywords, and 7+ long-tail phrases.
Mark the primary keyword clearly in your explanation.`,

    3: (topic) =>
      `Step 3 — Query Mapping for "${topic}":

${promptMetadata}

Map search intent and conversational queries users ask about this topic.

Include:
- Informational queries (what, how, why)
- Commercial/comparison queries
- Voice-search and conversational questions (natural language)
- People Also Ask style questions
- AI Overview / featured snippet opportunities

Organize by intent cluster with example queries under each.`,

    4: (topic) =>
      `Step 4 — Competitor Content Review for "${topic}":

${promptMetadata}

Analyze what top-ranking content likely covers and identify gaps we can exploit.

Include:
- Common topics covered by ranking articles
- **Content Gaps** — list at least 5 specific gaps (use bullet points starting with "- ")
- Weaknesses in typical competitor content
- Opportunities to be more comprehensive or unique
- Suggested differentiators for our article`,

    5: (topic) =>
      `Step 5 — Section Planning for "${topic}":

${promptMetadata}

Create a detailed section plan building on keywords, queries, and competitor gaps.

Include:
- Recommended H1 title
- H2 sections with brief purpose for each
- H3 subsections where needed
- Notes on which keywords/queries each section should address
- Suggested word count per major section
- Always end the plan with a final H2 "Conclusion" section, placed after any FAQ section if one exists
- The conclusion should be a pure wrap-up only, not introducing new subtopics or new information`,

    6: (topic) =>
      `Step 6 — Final Outline for "${topic}":

${promptMetadata}

Produce the final approved outline with exact heading structure.

Format:
- Start with recommended H1
- Use ## for H2 and ### for H3 exactly as they should appear in the article
- Under each heading, add a 1–2 sentence content brief
- If a FAQ section is included, place the final H2 "Conclusion" immediately after it
- Always include a final "Conclusion" section at the end of the outline
- End with: **Target word count:** [number]

This outline will be used to write the full article.`,
  };

  return stepPrompts[step]?.(topic) ?? "";
}

function parseKeywordsFromText(text: string): {
  keywords: KeywordData[];
  primaryKeyword: string;
} {
  const match = text.match(/\[[\s\S]*?\]/);
  let keywords: KeywordData[] = [];

  if (match) {
    try {
      const parsed = JSON.parse(match[0]) as Array<{
        keyword?: string;
        volume?: number;
        difficulty?: number;
        cpc?: number;
        competition?: number;
      }>;
      keywords = parsed
        .filter((k) => k.keyword?.trim())
        .map((k) => ({
          keyword: k.keyword!.trim(),
          volume: k.volume ?? 0,
          difficulty: k.difficulty ?? 50,
          cpc: k.cpc ?? 0,
          competition: k.competition ?? 0.5,
        }));
    } catch {
      /* fall through */
    }
  }

  if (!keywords.length) {
    const lines = text
      .split("\n")
      .map((l) => l.replace(/^[-*•\d.]+\s*/, "").trim())
      .filter((l) => l.length > 3 && l.length < 80);
    keywords = lines.slice(0, 15).map((kw) => ({
      keyword: kw,
      volume: 0,
      difficulty: 50,
      cpc: 0,
      competition: 0.5,
    }));
  }

  const primaryMatch = text.match(/primary keyword[:\s]+["']?([^"'\n]+)["']?/i);
  const primaryKeyword =
    primaryMatch?.[1]?.trim() || keywords[0]?.keyword || "";

  return { keywords, primaryKeyword };
}

function parseGapsFromCompetitorReview(text: string): string[] {
  const gapsSection = text.match(
    /content gaps?[:\s]*([\s\S]*?)(?:\n#{1,3}|\n\*\*[A-Z]|\nweaknesses|\nopportunit|$)/i
  );
  const source = gapsSection?.[1] || text;
  return source
    .split("\n")
    .map((l) => l.replace(/^[-*•\d.]+\s*/, "").trim())
    .filter((l) => l.length > 10)
    .slice(0, 10);
}

function parseQueriesFromMapping(text: string): string[] {
  return text
    .split("\n")
    .map((l) => l.replace(/^[-*•\d.]+\s*/, "").replace(/^["']|["']$/g, "").trim())
    .filter((l) => l.includes("?") || l.length > 15)
    .slice(0, 12);
}

function parseWordCountFromOutline(text: string): number {
  const match = text.match(/target word count[:\s*]*(\d[\d,]*)/i);
  if (match) {
    return parseInt(match[1].replace(/,/g, ""), 10) || 1500;
  }
  return 1500;
}

export function buildResearchSummary(
  stepOutputs: AdvancedStepOutputs
): ResearchSummary {
  const step2 = stepOutputs.step2;
  const keywordsTargeted =
    step2?.keywords.map((k) => k.keyword) ?? [];
  const competitorGapsAddressed = stepOutputs.step4?.gaps ?? [];
  const queriesAnswered = parseQueriesFromMapping(
    stepOutputs.step3?.queryMapping ?? ""
  );

  return {
    primaryKeyword: step2?.primaryKeyword ?? "",
    keywordsTargeted,
    competitorGapsAddressed,
    queriesAnswered,
  };
}

export async function runResearchStep(params: {
  step: number;
  topic: string;
  messages: ClaudeConversationMessage[];
  metadata?: ResearchPromptMetadata;
}): Promise<{
  messages: ClaudeConversationMessage[];
  stepOutput: Partial<AdvancedStepOutputs>;
  tokensUsed: number;
  keywordSource: "ai";
}> {
  const prompt = buildResearchStepPrompt(params.step, params.topic, params.metadata);
  if (!prompt) {
    throw new Error(`Invalid research step: ${params.step}`);
  }

  const conversation = [...params.messages, { role: "user" as const, content: prompt }];

  const { text, tokensUsed } = await withRetry(() =>
    runClaudeConversation({
      system: RESEARCH_SYSTEM_PROMPT,
      messages: conversation,
      maxTokens: params.step === 6 ? 4096 : 3072,
      temperature: 0.7,
    })
  );

  const updatedMessages: ClaudeConversationMessage[] = [
    ...conversation,
    { role: "assistant", content: text },
  ];

  const stepOutput: Partial<AdvancedStepOutputs> = {};

  switch (params.step) {
    case 1:
      stepOutput.step1 = { brainstorm: text };
      break;
    case 2: {
      const { keywords, primaryKeyword } = parseKeywordsFromText(text);
      stepOutput.step2 = { keywords, primaryKeyword, source: "ai" };
      break;
    }
    case 3:
      stepOutput.step3 = { queryMapping: text };
      break;
    case 4:
      stepOutput.step4 = {
        competitorReview: text,
        gaps: parseGapsFromCompetitorReview(text),
      };
      break;
    case 5:
      stepOutput.step5 = { sectionPlan: text };
      break;
    case 6: {
      const wordCount = parseWordCountFromOutline(text);
      stepOutput.step6 = { outline: text, wordCount };
      break;
    }
  }

  return {
    messages: updatedMessages,
    stepOutput,
    tokensUsed,
    keywordSource: "ai",
  };
}

function buildArticlePrompt(params: {
  tone: string;
  wordCount: number;
  language: string;
  title?: string;
  length?: string;
  type?: string;
  style?: string;
}): string {
  const title = params.title?.trim() || "(not provided)";
  const type = params.type?.trim() || "Informative";
  const style = params.style?.trim() || "Professional";
  const length = params.length?.trim() || "medium";

  return `Now write the complete article using everything we've established in this
research process — the brainstormed angles, the keyword and query research,
the competitor gaps we identified, the section plan, and the final outline
above.

Title: ${title}
Tone: ${params.tone}
Target word count: ${params.wordCount}
Language: ${params.language}
Length: ${length}
Type: ${type}
Style: ${style}

Requirements:
- Follow the approved outline's heading structure exactly (same H1, H2s, H3s)
- Write content for every section in the outline, including the final Conclusion
- Do not omit, shrink, or skip the Conclusion section; it must appear as the
  last major section and wrap the article cleanly
- Naturally incorporate the keywords and long-tail queries from our research
  where they fit — do not force them, do not stuff them
- Address the content gaps we identified in the competitor review, so this
  article is more complete than what's currently ranking
- Track topic-relevant words and phrases that are easy to overuse. If a word
  or phrase has already appeared 2 or more times in the last 3-4 paragraphs,
  use a synonym or rephrase the sentence instead of repeating it again
- This applies to both single words and repeated sentence openers or transition
  phrases; avoid starting multiple paragraphs with the same phrase
- After writing the draft, do a self-check pass for unusually frequent words or
  phrases, and replace a portion of those repeats with synonyms before finalizing
  output
- Write in a natural, human tone. Avoid robotic phrasing, repetitive sentence
  structures, and generic AI-sounding transitions like "In today's world" or
  "In conclusion"
- Vary sentence and paragraph length
- Where relevant, naturally answer the conversational/voice-search queries
  from our research within the body text (this helps with AI Overview and
  voice search visibility)

Write the full article now, formatted in Markdown with proper headings.

${MARKDOWN_BLOG_FORMAT}`;
}

export function maxTokensForArticle(wordCount: number): number {
  return Math.min(Math.max(Math.ceil(wordCount * 1.5), 2048), 8192);
}

/** Step 7: generate full article from full research conversation */
export async function generateArticleFromResearch(params: {
  messages: ClaudeConversationMessage[];
  tone: string;
  wordCount: number;
  language: string;
  title?: string;
  length?: string;
  type?: string;
  style?: string;
}): Promise<{
  article: string;
  messages: ClaudeConversationMessage[];
  tokensUsed: number;
  model: string;
}> {
  const finalPrompt = buildArticlePrompt(params);
  const conversation: ClaudeConversationMessage[] = [
    ...params.messages,
    { role: "user", content: finalPrompt },
  ];

  const { text, tokensUsed } = await withRetry(() =>
    runClaudeConversation({
      system: RESEARCH_SYSTEM_PROMPT,
      messages: conversation,
      maxTokens: maxTokensForArticle(params.wordCount),
      temperature: 0.75,
    })
  );

  const article = normalizeMarkdown(text);
  const updatedMessages: ClaudeConversationMessage[] = [
    ...conversation,
    { role: "assistant", content: article },
  ];

  return {
    article,
    messages: updatedMessages,
    tokensUsed,
    model: CLAUDE_MODEL,
  };
}

export function mergeStepOutputs(
  existing: AdvancedStepOutputs,
  patch: Partial<AdvancedStepOutputs>
): AdvancedStepOutputs {
  return { ...existing, ...patch };
}
