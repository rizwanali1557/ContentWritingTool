import "server-only";

import { CLAUDE_MODEL } from "@/lib/claude";
import { getAnthropicApiKey } from "@/lib/anthropic-env";
import { normalizeMarkdown } from "@/lib/content-format";
import {
  articleNeedsCitationCheck,
  isCitationVerificationEnabled,
} from "@/lib/citation-config";
import type {
  CitationCheckResult,
  FlaggedForReview,
  SoftenedClaim,
  VerifiedCitation,
} from "@/types/citation";

const ANTHROPIC_VERSION = "2023-06-01";
const REQUEST_TIMEOUT_MS = 120_000;

interface AnthropicContentBlock {
  type: string;
  text?: string;
}

interface AnthropicMessageResponse {
  content: AnthropicContentBlock[];
  usage?: { input_tokens?: number; output_tokens?: number };
}

function buildCitationPrompt(articleText: string): string {
  return `You are a fact-checking editor. Below is an article draft. Your job is to
find every specific factual or scientific claim that cites a study, statistic,
research finding, or named source (e.g. "a 2019 study found...", "research
shows X%...", "according to [organization]...").

For EACH such claim:
1. Use web search to verify whether a real source supports this claim.
2. If you find a real, verifiable source that supports the claim, keep the
   claim but note the actual source (publication name, and URL if available)
   so it can be properly attributed.
3. If you find NO real source supporting the specific claim as written
   (including if you cannot verify the exact study, year, or statistic),
   REWRITE the claim to be general and defensible without fabricating a
   specific source — e.g. change "A 2019 study in the Journal of X found
   that Y" to "Research on this topic generally shows Y" — and do NOT
   invent a citation.
4. If you find a source that CONTRADICTS or doesn't quite match the claim,
   flag it explicitly for human review rather than silently changing it.

Do not alter any part of the article that isn't a factual/research claim.
Preserve the original tone, structure, and headings exactly.

Article:
${articleText}

Return ONLY valid JSON in this exact shape, no markdown fences, no preamble:
{
  "revisedArticle": string,
  "verifiedCitations": [
    { "claim": string, "source": string, "url": string, "status": "verified" }
  ],
  "softenedClaims": [
    { "originalClaim": string, "revisedClaim": string, "reason": "no source found" }
  ],
  "flaggedForReview": [
    { "claim": string, "issue": string, "foundSource": string }
  ]
}`;
}

function extractFinalTextBlock(data: AnthropicMessageResponse): string {
  const textBlocks = data.content.filter((block) => block.type === "text");
  const finalText = textBlocks[textBlocks.length - 1]?.text ?? "";
  if (!finalText.trim()) {
    throw new Error("Citation verification returned no text response");
  }
  return finalText;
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

function parseCitationJson(text: string): CitationCheckResult | null {
  try {
    const raw = JSON.parse(extractJsonObject(text)) as Partial<CitationCheckResult>;
    if (!raw.revisedArticle || typeof raw.revisedArticle !== "string") return null;

    return {
      revisedArticle: normalizeMarkdown(raw.revisedArticle),
      verifiedCitations: (raw.verifiedCitations ?? []) as VerifiedCitation[],
      softenedClaims: (raw.softenedClaims ?? []) as SoftenedClaim[],
      flaggedForReview: (raw.flaggedForReview ?? []) as FlaggedForReview[],
    };
  } catch {
    return null;
  }
}

async function callCitationApi(
  messages: Array<{ role: "user" | "assistant"; content: string }>
): Promise<AnthropicMessageResponse> {
  const apiKey = getAnthropicApiKey();
  if (!apiKey) throw new Error("ANTHROPIC_API_KEY is not set");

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
        max_tokens: 4000,
        temperature: 0.3,
        tools: [{ type: "web_search_20250305", name: "web_search" }],
        messages,
      }),
      signal: controller.signal,
    });

    const data = (await response.json()) as AnthropicMessageResponse & {
      error?: { message?: string };
    };

    if (!response.ok) {
      throw new Error(data.error?.message ?? `Citation API error ${response.status}`);
    }

    return data;
  } finally {
    clearTimeout(timer);
  }
}

function passthrough(
  articleText: string,
  extra: Partial<CitationCheckResult>
): CitationCheckResult {
  return {
    revisedArticle: articleText,
    verifiedCitations: [],
    softenedClaims: [],
    flaggedForReview: [],
    ...extra,
  };
}

/** Verify factual citations via Claude web_search */
export async function verifyCitations(
  articleText: string,
  options?: { required?: boolean }
): Promise<CitationCheckResult> {
  const normalized = normalizeMarkdown(articleText);
  const required = options?.required ?? false;

  if (!required && !isCitationVerificationEnabled()) {
    return passthrough(normalized, { skipped: true, skipReason: "disabled" });
  }

  if (!required && !articleNeedsCitationCheck(normalized)) {
    return passthrough(normalized, { skipped: true, skipReason: "no_claims" });
  }

  try {
    const prompt = buildCitationPrompt(normalized);
    const data = await callCitationApi([{ role: "user", content: prompt }]);
    const finalText = extractFinalTextBlock(data);
    let parsed = parseCitationJson(finalText);

    if (!parsed) {
      const retryData = await callCitationApi([
        { role: "user", content: prompt },
        { role: "assistant", content: finalText },
        {
          role: "user",
          content:
            "Return only valid JSON matching the schema, no markdown fences or extra text.",
        },
      ]);
      const retryText = extractFinalTextBlock(retryData);
      parsed = parseCitationJson(retryText);
      if (!parsed) {
        throw new Error("Could not parse citation verification JSON");
      }
      const tokensUsed =
        (retryData.usage?.input_tokens ?? 0) +
        (retryData.usage?.output_tokens ?? 0);
      return { ...parsed, tokensUsed };
    }

    const tokensUsed =
      (data.usage?.input_tokens ?? 0) + (data.usage?.output_tokens ?? 0);
    return { ...parsed, tokensUsed };
  } catch (error) {
    console.error("Citation verification failed:", error);
    return passthrough(normalized, {
      unavailable: true,
      warning:
        "Citation verification unavailable — please manually verify any research claims before publishing.",
    });
  }
}

export { appendSourcesSection } from "@/lib/citation-utils";
