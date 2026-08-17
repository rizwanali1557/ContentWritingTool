import "server-only";

import Anthropic from "@anthropic-ai/sdk";
import { normalizeMarkdown, MARKDOWN_BLOG_FORMAT } from "@/lib/content-format";
import {
  buildGenerateSystemPrompt,
  maxTokensForWords,
  resolveWordCount,
} from "@/lib/content-config";
import { UNIVERSAL_ARTICLE_RULES } from "./universal-content-rules";
import {
  buildNicheSystemPrompt,
  getGenerationTemperature,
} from "@/lib/niche-prompts";
import type { NicheClassification } from "@/types/niche";
import { withRetry } from "@/lib/retry";
import { getAnthropicApiKey } from "@/lib/anthropic-env";
import type { ContentType } from "@/types";

const client = new Anthropic({
  apiKey: getAnthropicApiKey(),
  timeout: 180_000,
  maxRetries: 2,
});

/** Sonnet 4 (20250514) retired June 2026 — use Sonnet 4.6 */
export const CLAUDE_MODEL =
  process.env.CLAUDE_MODEL || "claude-sonnet-4-6";

export interface GenerateDraftResult {
  draft: string;
  tokensUsed: number;
  model: string;
}

export interface InsertKeywordsResult {
  content: string;
  tokensUsed: number;
  model: string;
}

function mapClaudeError(error: unknown): Error {
  if (error instanceof Anthropic.APIConnectionTimeoutError) {
    return new Error(
      "Claude request timed out. Long articles can take up to a minute — please try again."
    );
  }
  if (error instanceof Anthropic.APIConnectionError) {
    return new Error(
      "Could not reach Claude API. Check your internet connection and try again in a few seconds."
    );
  }
  if (error instanceof Anthropic.APIError) {
    if (error.status === 401) {
      return new Error("Invalid Anthropic API key. Check ANTHROPIC_API_KEY in .env");
    }
    if (error.status === 429) {
      return new Error("Claude rate limit reached. Please wait a moment and try again.");
    }
    if (error.status === 529 || error.status === 503) {
      return new Error("Claude is temporarily overloaded. Please try again shortly.");
    }
    return new Error(`Claude API: ${error.message}`);
  }
  if (error instanceof Error) return error;
  return new Error("Claude request failed");
}

async function createMessage(params: {
  system: string;
  user: string;
  maxTokens: number;
  temperature?: number;
}): Promise<{ text: string; tokensUsed: number }> {
  if (!getAnthropicApiKey()) {
    throw new Error("ANTHROPIC_API_KEY is not set in .env");
  }

  const response = await client.messages.create({
    model: CLAUDE_MODEL,
    max_tokens: params.maxTokens,
    temperature: params.temperature ?? 0.8,
    system: params.system,
    messages: [{ role: "user", content: params.user }],
  });

  const block = response.content[0];
  const text = block.type === "text" ? block.text : "";
  const tokensUsed =
    (response.usage?.input_tokens ?? 0) + (response.usage?.output_tokens ?? 0);

  if (!text.trim()) {
    throw new Error("Claude returned empty content. Try again.");
  }

  return { text, tokensUsed };
}

/** Multi-turn conversation for Advanced Article research wizard */
export async function runClaudeConversation(params: {
  system: string;
  messages: Array<{ role: "user" | "assistant"; content: string }>;
  maxTokens: number;
  temperature?: number;
}): Promise<{ text: string; tokensUsed: number }> {
  if (!getAnthropicApiKey()) {
    throw new Error("ANTHROPIC_API_KEY is not set in .env");
  }

  const response = await client.messages.create({
    model: CLAUDE_MODEL,
    max_tokens: params.maxTokens,
    temperature: params.temperature ?? 0.75,
    system: params.system,
    messages: params.messages.map((m) => ({
      role: m.role,
      content: m.content,
    })),
  });

  const block = response.content[0];
  const text = block.type === "text" ? block.text : "";
  const tokensUsed =
    (response.usage?.input_tokens ?? 0) + (response.usage?.output_tokens ?? 0);

  if (!text.trim()) {
    throw new Error("Claude returned empty content. Try again.");
  }

  return { text, tokensUsed };
}

/** Shared Claude call for structured / SEO services */
export async function runClaudePrompt(
  system: string,
  user: string,
  maxTokens: number,
  options?: { temperature?: number }
) {
  return withRetry(() =>
    createMessage({
      system,
      user,
      maxTokens,
      temperature: options?.temperature,
    })
  );
}

/** Step 1: Generate draft from topic/tone/length/language */
export async function generateDraft(params: {
  topic: string;
  tone: string;
  contentType: ContentType;
  customWords?: number;
  language: string;
  classification?: NicheClassification;
  groundingContext?: string;
}): Promise<GenerateDraftResult> {
  const wordCount = resolveWordCount(params.contentType, params.customWords);

  const system = params.classification
    ? buildNicheSystemPrompt(params.classification, {
        topic: params.topic,
        tone: params.tone,
        contentType: params.contentType,
        customWords: wordCount,
        language: params.language,
      })
    : buildGenerateSystemPrompt({
        topic: params.topic,
        tone: params.tone,
        length: params.contentType,
        customWords: wordCount,
        language: params.language,
      });

  let user = `Write the full article now in Markdown with a # title, ## sections, and natural flow. Target approximately ${wordCount} words.

${MARKDOWN_BLOG_FORMAT}`;

  if (params.groundingContext) {
    user = `${params.groundingContext}\n\n${user}`;
  }

  const temperature = params.classification
    ? getGenerationTemperature(params.classification)
    : 0.8;

  const { text, tokensUsed } = await withRetry(() =>
    createMessage({
      system,
      user,
      maxTokens: maxTokensForWords(wordCount),
      temperature,
    })
  );

  return {
    draft: normalizeMarkdown(text),
    tokensUsed,
    model: CLAUDE_MODEL,
  };
}

/** Step 3: Insert keywords naturally into humanized article */
export async function insertKeywords(
  article: string,
  keywords: string[]
): Promise<InsertKeywordsResult> {
  const keywordList = keywords.join(", ");
  const system = `${UNIVERSAL_ARTICLE_RULES}

You are an expert SEO editor. Revise articles to naturally incorporate target keywords without keyword-stuffing. Preserve tone, meaning, and Markdown structure.`;

  const user = `Revise this article to naturally incorporate these keywords: ${keywordList}.
Do not keyword-stuff. Preserve tone and meaning. Keep keyword density around 1–2%.
Add a meta description at the top wrapped in [META]: ... [/META] if not present.

Article:
${article}

Return the full revised Markdown article:`;

  const { text, tokensUsed } = await withRetry(() =>
    createMessage({
      system,
      user,
      maxTokens: maxTokensForWords(Math.max(1200, Math.ceil(article.length / 4))),
    })
  );

  return {
    content: normalizeMarkdown(text),
    tokensUsed,
    model: CLAUDE_MODEL,
  };
}

/** Generic content generation (keyword fallback, etc.) */
export async function generateContent(prompt: string, maxTokens: number) {
  const { text } = await withRetry(() =>
    createMessage({
      system: "You are a helpful assistant.",
      user: prompt,
      maxTokens,
    })
  );
  return text;
}

export async function streamContent(
  prompt: string,
  maxTokens: number,
  onChunk: (text: string) => void
) {
  const stream = client.messages.stream({
    model: CLAUDE_MODEL,
    max_tokens: Math.min(Math.max(maxTokens, 1024), 8192),
    temperature: 0.8,
    messages: [{ role: "user", content: prompt }],
  });

  let fullText = "";
  for await (const event of stream) {
    if (
      event.type === "content_block_delta" &&
      event.delta.type === "text_delta"
    ) {
      fullText += event.delta.text;
      onChunk(fullText);
    }
  }

  return fullText;
}

export { client, mapClaudeError };
