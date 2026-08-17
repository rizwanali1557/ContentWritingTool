import { UNIVERSAL_ARTICLE_RULES } from "./universal-content-rules";
import type { ContentType, Tone } from "@/types";

export const LENGTH_WORD_MAP: Record<Exclude<ContentType, "custom">, number> = {
  short: 500,
  medium: 1200,
  long: 2500,
};

export const MIN_TOPIC_LENGTH = 3;
export const MAX_TOPIC_LENGTH = 500;
export const MIN_CUSTOM_WORDS = 100;
export const MAX_CUSTOM_WORDS = 5000;

export function resolveWordCount(
  contentType: ContentType,
  customWords?: number
): number {
  if (contentType === "custom") {
    const words = customWords ?? 1200;
    return Math.min(Math.max(words, MIN_CUSTOM_WORDS), MAX_CUSTOM_WORDS);
  }
  return LENGTH_WORD_MAP[contentType];
}

export function maxTokensForWords(wordCount: number): number {
  return Math.min(Math.max(Math.ceil(wordCount * 2.5), 1024), 8192);
}

export function buildGenerateSystemPrompt(params: {
  topic: string;
  tone: string;
  length: string;
  customWords?: number;
  language: string;
}): string {
  const { topic, tone, length, customWords, language } = params;
  const lengthLabel =
    length === "custom"
      ? `custom=${customWords ?? 1200}`
      : `${length}=${LENGTH_WORD_MAP[length as Exclude<ContentType, "custom">] ?? 1200} words`;

  return `You are a professional content writer. Write in a natural, human-like tone.
Avoid robotic phrasing, repetitive sentence structures, and AI-sounding
transitions like "In today's world" or "In conclusion". Vary sentence length
and structure. Use active voice where possible.

Use conversational, plain English and target a reading level of about grade 7-9.
Avoid heavy or academic words and replace them with everyday alternatives,
for example: "essentially" → "basically", "comprehensive" → "complete",
"genuinely" → "really", "undermine" → "hurt/damage", "reinforces" →
"supports".
Keep paragraphs short (2-4 lines max). Use proper H2/H3 heading hierarchy,
real bullet points, and tables where comparing items. Mix short punchy
sentences with longer explanatory ones. Avoid long runs of similar-length
sentences. Use rhetorical questions and direct reader address ("you") to
keep engagement high.
Add a short Quick Summary or Key Takeaways box near the top or bottom.
Add at least one short relatable example or mini-scenario in each major
section. Avoid keyword-stuffed phrasing; do not force exact-match keyword
phrases if they break natural flow. Only repeat a target keyword phrase when
it reads naturally.
Proofread the final article for repeated phrases in close proximity, comma
splices in long sentences, and inconsistent punctuation after colons/lists.

Topic: ${topic}
Tone: ${tone}
Length: ${lengthLabel}
Language: ${language}

Write a well-structured article with clear headings and natural flow.`;
}

export function validateGenerateInput(input: {
  topic?: string;
  contentType?: ContentType;
  wordLimit?: number;
}): { ok: true } | { ok: false; error: string } {
  const topic = input.topic?.trim() ?? "";
  if (!topic) return { ok: false, error: "Topic is required" };
  if (topic.length < MIN_TOPIC_LENGTH) {
    return { ok: false, error: `Topic must be at least ${MIN_TOPIC_LENGTH} characters` };
  }
  if (topic.length > MAX_TOPIC_LENGTH) {
    return { ok: false, error: `Topic must be under ${MAX_TOPIC_LENGTH} characters` };
  }

  if (input.contentType === "custom") {
    const words = input.wordLimit ?? 0;
    if (words < MIN_CUSTOM_WORDS || words > MAX_CUSTOM_WORDS) {
      return {
        ok: false,
        error: `Custom length must be between ${MIN_CUSTOM_WORDS} and ${MAX_CUSTOM_WORDS} words`,
      };
    }
  }

  return { ok: true };
}

export const DEFAULT_TONE: Tone = "Professional";
export const DEFAULT_LANGUAGE = "English";
