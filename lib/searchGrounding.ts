import "server-only";

import { CLAUDE_MODEL } from "@/lib/claude";
import { getAnthropicApiKey } from "@/lib/anthropic-env";

const ANTHROPIC_VERSION = "2023-06-01";
const REQUEST_TIMEOUT_MS = 90_000;

interface AnthropicContentBlock {
  type: string;
  text?: string;
}

function extractFinalText(data: { content: AnthropicContentBlock[] }): string {
  const blocks = data.content.filter((b) => b.type === "text");
  return blocks[blocks.length - 1]?.text?.trim() ?? "";
}

/** Web search BEFORE drafting for freshness-sensitive topics */
export async function fetchCurrentFactsContext(params: {
  topic: string;
  primaryKeyword?: string;
}): Promise<{ context: string; tokensUsed: number } | null> {
  const apiKey = getAnthropicApiKey();
  if (!apiKey) return null;

  const prompt = `Use web search to gather CURRENT, verifiable facts about this topic
that a writer needs before drafting an article. Focus on pricing, versions,
features, rankings, dates, or other details that change over time.

Topic: ${params.topic}
Primary keyword: ${params.primaryKeyword || params.topic}

Return a concise bullet-point brief (max 400 words) of verified current facts
with source names. If you cannot verify something, say so — do not guess.
Format as plain text bullets, no JSON.`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": ANTHROPIC_VERSION,
      },
      body: JSON.stringify({
        model: CLAUDE_MODEL,
        max_tokens: 1500,
        temperature: 0.2,
        tools: [{ type: "web_search_20250305", name: "web_search" }],
        messages: [{ role: "user", content: prompt }],
      }),
      signal: controller.signal,
    });

    const data = (await response.json()) as {
      content: AnthropicContentBlock[];
      usage?: { input_tokens?: number; output_tokens?: number };
      error?: { message?: string };
    };

    if (!response.ok) {
      console.error("Search grounding failed:", data.error?.message);
      return null;
    }

    const text = extractFinalText(data);
    if (!text) return null;

    const tokensUsed =
      (data.usage?.input_tokens ?? 0) + (data.usage?.output_tokens ?? 0);

    return {
      context: `VERIFIED CURRENT CONTEXT (from web search — use these facts, do not invent others):\n${text}`,
      tokensUsed,
    };
  } catch (err) {
    console.error("Search grounding error:", err);
    return null;
  } finally {
    clearTimeout(timer);
  }
}
