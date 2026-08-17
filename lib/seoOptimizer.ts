import { runClaudePrompt, CLAUDE_MODEL } from "@/lib/claude";
import { applyNicheSchemas } from "@/lib/schema-builder";
import { UNIVERSAL_ARTICLE_RULES } from "@/lib/universal-content-rules";
import type { SEOFaqItem, SEOOptimizedResult } from "@/types";
import type { NicheClassification } from "@/types/niche";

const SEO_SYSTEM_PROMPT = `${UNIVERSAL_ARTICLE_RULES}

You are an expert SEO content editor following Google's latest ranking and
indexing guidelines (Helpful Content system, E-E-A-T, and structured data
best practices). Take the provided article and keyword targets, and produce
a fully SEO-optimized package.

CRITICAL — KEYWORD & READABILITY RULES (highest priority):
- Target ONLY the ONE primary keyword and at most TWO secondary keywords
  provided in the user message. Ignore all other keyword phrases.
- Natural readability ALWAYS wins over exact-match keyword insertion.
- NEVER force a keyword into a sentence if it breaks natural flow — paraphrase,
  use synonyms, or omit the exact phrase instead.
- Do NOT insert multiple long-tail variations of the same keyword theme.
- Do NOT bold keyword phrases for SEO. Bold at most 1–2 genuinely important
  terms per major section for scannability only.
- Primary keyword: use naturally in title, meta, first ~100 words, and one H2.
  Aim for ~1–2% density total — never stuff.
- Secondary keywords: use at most once or twice each, only where they fit naturally.

Requirements:
1. SEO Title: 50-60 characters, primary keyword near the start, compelling for clicks.
2. Meta Description: 150-160 characters, includes primary keyword, clear value prop or CTA.
3. URL Slug: short, lowercase, hyphenated, keyword-rich, no stop words.
4. Heading Structure: exactly one H1, logical H2s, H3s for sub-points. Headings should
   sound natural — include search intent only when it reads well, never force keywords.
5. Keyword Density Check: calculate density for the primary keyword only. Flag low/good/high.
6. Readability Pass: break paragraphs longer than 4 lines. Use lists where natural.
   Preserve the author's voice — the article must read like a human wrote it.
   Preserve Markdown tables: keep each row on its own line with | separators; never flatten
   a table into a single line.
7. FAQ Section (REQUIRED): generate exactly 4-5 question-answer pairs for "People Also Ask"
   queries. Each answer 40-60 words. Append as ## FAQ at the end of the article Markdown.
   Also populate the "faq" JSON array with the same Q&A pairs.
8. Internal Linking Suggestions (REQUIRED): provide exactly 3-5 entries with anchorText
   and suggestedTopic — phrases that already exist or could naturally exist in the article.
9. Image Alt Text Suggestions (REQUIRED): provide 3-5 entries with placement and altText
   for logical image points after major sections.

Do not alter factual claims or the article's core meaning. Keep tone consistent.

JSON OUTPUT RULES (strict):
- Return ONLY one valid JSON object. No markdown fences, no preamble, no trailing text.
- Escape all double quotes and newlines inside string values with backslashes.
- The "article" value must be a single JSON string with \\n for line breaks.

Return this exact shape:
{
  "seoTitle": string,
  "metaDescription": string,
  "urlSlug": string,
  "article": string,
  "primaryKeyword": string,
  "keywordDensity": number,
  "keywordDensityFlag": "low" | "good" | "high",
  "faq": [{ "question": string, "answer": string }],
  "internalLinkSuggestions": [{ "anchorText": string, "suggestedTopic": string }],
  "imageAltTextSuggestions": [{ "placement": string, "altText": string }]
}`;

function stripJsonFences(raw: string): string {
  let text = raw.trim();
  if (text.startsWith("```")) {
    text = text.replace(/^```(?:json)?\s*/i, "").replace(/\s*```[\s\S]*$/, "");
  }
  return text.trim();
}

function repairTrailingCommas(json: string): string {
  return json.replace(/,\s*([}\]])/g, "$1");
}

function normalizeSmartQuotes(text: string): string {
  return text
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2018\u2019]/g, "'");
}

/** Brace-aware JSON extractor that respects quoted strings */
export function extractBalancedJson(raw: string): string | null {
  const text = normalizeSmartQuotes(stripJsonFences(raw));
  const start = text.indexOf("{");
  if (start === -1) return null;

  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let i = start; i < text.length; i++) {
    const ch = text[i];

    if (escaped) {
      escaped = false;
      continue;
    }

    if (ch === "\\" && inString) {
      escaped = true;
      continue;
    }

    if (ch === '"') {
      inString = !inString;
      continue;
    }

    if (inString) continue;

    if (ch === "{") depth++;
    if (ch === "}") {
      depth--;
      if (depth === 0) return text.slice(start, i + 1);
    }
  }

  return null;
}

function tryParseJsonObject(raw: string): unknown {
  const candidates = [
    stripJsonFences(raw),
    extractBalancedJson(raw),
  ].filter((value): value is string => Boolean(value));

  let lastError: Error | null = null;

  for (const candidate of candidates) {
    for (const attempt of [candidate, repairTrailingCommas(candidate)]) {
      try {
        return JSON.parse(attempt);
      } catch (error) {
        lastError =
          error instanceof Error ? error : new Error("JSON parse failed");
      }
    }
  }

  throw lastError ?? new Error("Could not parse SEO JSON");
}

function normalizeFaq(faq: unknown): SEOFaqItem[] {
  if (!Array.isArray(faq)) return [];
  return faq
    .filter(
      (item): item is { question?: string; answer?: string } =>
        item !== null && typeof item === "object"
    )
    .map((item) => ({
      question: String(item.question ?? "").trim(),
      answer: String(item.answer ?? "").trim(),
    }))
    .filter((item) => item.question && item.answer);
}

function normalizeLinks(
  links: unknown
): SEOOptimizedResult["internalLinkSuggestions"] {
  if (!Array.isArray(links)) return [];
  return links
    .filter(
      (item): item is { anchorText?: string; suggestedTopic?: string } =>
        item !== null && typeof item === "object"
    )
    .map((item) => ({
      anchorText: String(item.anchorText ?? "").trim(),
      suggestedTopic: String(item.suggestedTopic ?? "").trim(),
    }))
    .filter((item) => item.anchorText && item.suggestedTopic);
}

function normalizeImageAlts(
  images: unknown
): SEOOptimizedResult["imageAltTextSuggestions"] {
  if (!Array.isArray(images)) return [];
  return images
    .filter(
      (item): item is { placement?: string; altText?: string } =>
        item !== null && typeof item === "object"
    )
    .map((item) => ({
      placement: String(item.placement ?? "").trim(),
      altText: String(item.altText ?? "").trim(),
    }))
    .filter((item) => item.placement && item.altText);
}

function buildArticleSchemaJsonLd(params: {
  seoTitle: string;
  metaDescription: string;
  urlSlug: string;
}): string {
  return JSON.stringify({
    "@context": "https://schema.org",
    "@type": "Article",
    headline: params.seoTitle,
    description: params.metaDescription,
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": `https://example.com/${params.urlSlug}`,
    },
  });
}

function buildFaqSchemaJsonLd(faq: SEOFaqItem[]): string {
  return JSON.stringify({
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faq.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  });
}

function seoMaxTokens(articleLength: number): number {
  const estimatedOutput = Math.ceil(articleLength / 3) + 3500;
  return Math.min(Math.max(estimatedOutput, 6000), 8192);
}

function parseSeoJson(
  raw: string,
  classification?: NicheClassification
): SEOOptimizedResult {
  const extracted = extractBalancedJson(raw);
  if (!extracted) {
    console.error(
      "SEO JSON extraction failed — response may be truncated. Preview:",
      raw.slice(0, 400)
    );
    throw new Error(
      "SEO optimizer response was incomplete — article may be too long, please retry"
    );
  }

  let parsed: unknown;
  try {
    parsed = tryParseJsonObject(raw);
  } catch {
    console.error(
      "SEO JSON parse failed. Preview:",
      extracted.slice(0, 400),
      "...",
      extracted.slice(-200)
    );
    throw new Error("SEO optimizer returned malformed JSON — please retry");
  }

  const data = parsed as Partial<SEOOptimizedResult>;
  const required = [
    "seoTitle",
    "metaDescription",
    "urlSlug",
    "article",
    "primaryKeyword",
  ] as const;

  for (const key of required) {
    if (!data[key] || typeof data[key] !== "string") {
      throw new Error(`SEO optimizer response missing field: ${key}`);
    }
  }

  const faq = normalizeFaq(data.faq);
  const internalLinkSuggestions = normalizeLinks(data.internalLinkSuggestions);
  const imageAltTextSuggestions = normalizeImageAlts(data.imageAltTextSuggestions);

  if (faq.length < 4) {
    throw new Error(
      "SEO optimizer did not generate enough FAQ items (need 4–5) — please retry"
    );
  }
  if (internalLinkSuggestions.length < 3) {
    throw new Error(
      "SEO optimizer missing internal link suggestions — please retry"
    );
  }
  if (imageAltTextSuggestions.length < 3) {
    throw new Error(
      "SEO optimizer missing image alt text suggestions — please retry"
    );
  }

  const flag = data.keywordDensityFlag;
  const densityFlag =
    flag === "low" || flag === "good" || flag === "high" ? flag : "good";

  const base = {
    seoTitle: data.seoTitle!,
    metaDescription: data.metaDescription!,
    urlSlug: data.urlSlug!,
    article: data.article!,
    primaryKeyword: data.primaryKeyword!,
    keywordDensity:
      typeof data.keywordDensity === "number" ? data.keywordDensity : 0,
    keywordDensityFlag: densityFlag,
    faq,
    internalLinkSuggestions,
    imageAltTextSuggestions,
    articleSchemaJsonLd: buildArticleSchemaJsonLd({
      seoTitle: data.seoTitle!,
      metaDescription: data.metaDescription!,
      urlSlug: data.urlSlug!,
    }),
    faqSchemaJsonLd: buildFaqSchemaJsonLd(faq),
  };

  return applyNicheSchemas(base, classification) as SEOOptimizedResult;
}

export function isSeoStepEnabled(): boolean {
  return process.env.ENABLE_SEO_STEP !== "false";
}

export function pickSecondaryKeywords(
  selected: string[],
  primaryKeyword: string,
  max = 2
): string[] {
  return selected
    .filter((kw) => kw.trim() && kw !== primaryKeyword)
    .slice(0, max);
}

function isParseError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  return /JSON|malformed|incomplete|missing field|FAQ|schema/i.test(
    error.message
  );
}

export async function optimizeForSEO(params: {
  article: string;
  primaryKeyword: string;
  secondaryKeywords?: string[];
  topic: string;
  classification?: NicheClassification;
}): Promise<SEOOptimizedResult & { tokensUsed: number; model: string }> {
  if (!params.primaryKeyword?.trim()) {
    throw new Error("Primary keyword is required for SEO optimization");
  }

  const secondary = (params.secondaryKeywords ?? []).slice(0, 2);
  const secondaryLine =
    secondary.length > 0
      ? secondary.join(", ")
      : "(none — use primary keyword only)";

  const schemaHint = params.classification
    ? `\nSuggested primary schema type for this content: ${params.classification.suggestedSchema}. Structure headings to support this schema where appropriate.`
    : "";

  const user = `Topic: ${params.topic}
${schemaHint}

PRIMARY KEYWORD (use this as the main SEO target):
${params.primaryKeyword}

SECONDARY KEYWORDS (optional, max 2 — use only if natural, never force):
${secondaryLine}

Remember: ONE primary + at most TWO secondary keywords only. Prioritize natural
readability. Paraphrase instead of forcing exact-match phrases.

Article to optimize:
${params.article}`;

  const maxTokens = seoMaxTokens(params.article.length);
  let lastRaw = "";
  let totalTokens = 0;

  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const { text, tokensUsed } = await runClaudePrompt(
        SEO_SYSTEM_PROMPT,
        attempt > 1
          ? `${user}\n\nIMPORTANT: Your previous response was not valid JSON. Return ONLY a single valid JSON object with properly escaped strings.`
          : user,
        maxTokens,
        { temperature: 0.2 }
      );

      lastRaw = text;
      totalTokens += tokensUsed;
      const result = parseSeoJson(text, params.classification);
      return { ...result, tokensUsed: totalTokens, model: CLAUDE_MODEL };
    } catch (error) {
      if (attempt >= 3 || !isParseError(error)) {
        throw error;
      }
      console.warn(`SEO parse attempt ${attempt} failed, retrying...`, error);
    }
  }

  console.error("SEO optimizer exhausted retries. Last raw preview:", lastRaw.slice(0, 500));
  throw new Error("SEO optimizer returned malformed JSON — please retry");
}
