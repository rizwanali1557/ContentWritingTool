import { countWords } from "./utils";

const BASE_URL = "https://api.writehuman.ai";
const MAX_WORDS_STANDARD = 2000;
const MAX_WORDS_PREMIUM = 4000;
/** WriteHuman "Standard" = omit tone param (matches web dashboard per support) */
const USE_DASHBOARD_STANDARD_TONE = true;
const MIN_HUMAN_SCORE = 70;
const MAX_AI_SCORE = 30;
const MAX_DETECT_RETRIES = 2;
const UNCHANGED_SIMILARITY = 0.92;

export type WriteHumanTone =
  | "professional"
  | "academic"
  | "blog"
  | "casual"
  | "creative"
  | "scientific"
  | "technical";

export interface WriteHumanDetectResult {
  aiScore: number;
  humanScore: number;
  predictedClass: "ai" | "human" | "mixed";
  scanId?: string;
}

export interface WriteHumanHumanizeResult {
  text: string;
  humanScore?: number;
  inputWords: number;
  wordsRemaining?: number;
  changed: boolean;
  passes?: number;
  detectRetries?: number;
  tier?: string;
}

type ContentBlock = { kind: "heading" | "body" | "table"; content: string };
type ProcessBlock =
  | { kind: "heading" | "table"; content: string }
  | { kind: "body-batch"; content: string };

let cachedTier: string | null = null;

function getApiKey(): string {
  const key = process.env.WRITEHUMAN_API_KEY;
  if (!key) throw new Error("WriteHuman API key not configured");
  return key;
}

function authHeaders(): HeadersInit {
  return {
    Authorization: `Bearer ${getApiKey()}`,
    "Content-Type": "application/json",
  };
}

async function parseError(response: Response): Promise<string> {
  try {
    const data = (await response.json()) as { error?: string };
    return data.error || `WriteHuman API error (${response.status})`;
  } catch {
    return `WriteHuman API error (${response.status})`;
  }
}

function normalizeLanguage(language?: string): string | undefined {
  if (!language) return undefined;
  return language.toLowerCase();
}

/** Optional override via WRITEHUMAN_TONE env; otherwise Standard (no tone in API body) */
export function resolveWriteHumanApiTone(
  uiTone?: string
): WriteHumanTone | undefined {
  const envTone = process.env.WRITEHUMAN_TONE?.toLowerCase();
  const allowed: WriteHumanTone[] = [
    "professional",
    "academic",
    "blog",
    "casual",
    "creative",
    "scientific",
    "technical",
  ];
  if (envTone && allowed.includes(envTone as WriteHumanTone)) {
    return envTone as WriteHumanTone;
  }

  if (USE_DASHBOARD_STANDARD_TONE) {
    return undefined;
  }

  return mapToneToWriteHuman(uiTone);
}

/** Map app tone labels when Standard mode is disabled */
export function mapToneToWriteHuman(tone?: string): WriteHumanTone {
  const map: Record<string, WriteHumanTone> = {
    Professional: "professional",
    Casual: "casual",
    Informal: "casual",
    Persuasive: "blog",
    Educational: "academic",
    Creative: "creative",
    Technical: "technical",
  };
  if (!tone) return "professional";
  return map[tone] ?? "professional";
}

function parseContentBlocks(text: string): ContentBlock[] {
  return text
    .split(/\n\n+/)
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      let kind: "heading" | "table" | "body" = "body";
      if (/^#{1,6}\s/.test(part)) {
        kind = "heading";
      } else if (/\|.*\|.*\n\|[-:\s|]+\|/.test(part)) {
        kind = "table";
      }
      return { kind, content: part };
    });
}

/** Group body paragraphs into larger batches (up to word limit per API call) */
function groupBlocksForHumanize(
  blocks: ContentBlock[],
  maxWords: number
): ProcessBlock[] {
  const grouped: ProcessBlock[] = [];
  let batch = "";

  for (const block of blocks) {
    if (block.kind === "heading" || block.kind === "table") {
      if (batch.trim()) {
        grouped.push({ kind: "body-batch", content: batch.trim() });
        batch = "";
      }
      grouped.push({ kind: block.kind, content: block.content });
      continue;
    }

    const next = batch ? `${batch}\n\n${block.content}` : block.content;
    if (countWords(toPlainForHumanize(next)) <= maxWords) {
      batch = next;
    } else {
      if (batch.trim()) grouped.push({ kind: "body-batch", content: batch.trim() });
      batch = block.content;
    }
  }

  if (batch.trim()) grouped.push({ kind: "body-batch", content: batch.trim() });
  return grouped;
}

function toPlainForHumanize(text: string): string {
  return text
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/^[-*+]\s+/gm, "")
    .replace(/^\d+\.\s+/gm, "")
    .trim();
}

function textSimilarity(a: string, b: string): number {
  const wordsA = new Set(a.toLowerCase().split(/\s+/).filter(Boolean));
  const wordsB = new Set(b.toLowerCase().split(/\s+/).filter(Boolean));
  if (wordsA.size === 0) return 1;
  let overlap = 0;
  wordsA.forEach((w) => {
    if (wordsB.has(w)) overlap++;
  });
  return overlap / wordsA.size;
}

function splitPlainText(text: string, maxWords: number): string[] {
  const words = countWords(text);
  if (words <= maxWords) return [text];

  const chunks: string[] = [];
  const paragraphs = text.split(/\n\n+/);
  let block = "";

  for (const para of paragraphs) {
    const next = block ? `${block}\n\n${para}` : para;
    if (countWords(next) <= maxWords) {
      block = next;
    } else {
      if (block) chunks.push(block.trim());
      block = para;
    }
  }
  if (block) chunks.push(block.trim());
  return chunks.filter(Boolean);
}

function pickBestResult(
  results: string[],
  scores: (number | null)[] | null | undefined,
  original: string
): { text: string; humanScore?: number } {
  if (!results.length) {
    throw new Error("WriteHuman returned empty result");
  }

  if (scores?.length) {
    let bestIdx = 0;
    let bestScore = -1;
    for (let i = 0; i < results.length; i++) {
      const score = scores[i];
      if (score != null && score > bestScore) {
        bestScore = score;
        bestIdx = i;
      }
    }
    const text = results[bestIdx]?.trim();
    if (!text) throw new Error("WriteHuman returned empty result");
    return {
      text,
      humanScore: bestScore >= 0 ? Math.round(bestScore * 100) : undefined,
    };
  }

  const text = results[0]?.trim();
  if (!text) throw new Error("WriteHuman returned empty result");
  return { text };
}

/** Fetch plan tier from WriteHuman (cached per process) */
export async function getWriteHumanTier(): Promise<string> {
  if (cachedTier) return cachedTier;

  const envPremium = process.env.WRITEHUMAN_PREMIUM?.toLowerCase();
  if (envPremium === "true" || envPremium === "1" || envPremium === "yes") {
    cachedTier = "api_premium";
    return cachedTier;
  }

  try {
    console.log("[WriteHuman] GET /v1/usage — checking plan tier");
    const response = await fetch(`${BASE_URL}/v1/usage`, {
      headers: authHeaders(),
    });

    if (!response.ok) {
      console.warn("[WriteHuman] usage check failed, assuming standard plan");
      cachedTier = "api_standard";
      return cachedTier;
    }

    const data = (await response.json()) as { tier?: string };
    cachedTier = data.tier === "api_premium" ? "api_premium" : "api_standard";
    console.log(`[WriteHuman] plan tier: ${cachedTier}`);
    return cachedTier;
  } catch (error) {
    console.warn("[WriteHuman] usage check error, assuming standard plan", error);
    cachedTier = "api_standard";
    return cachedTier;
  }
}

async function getMaxWordsPerRequest(): Promise<number> {
  const tier = await getWriteHumanTier();
  return tier === "api_premium" ? MAX_WORDS_PREMIUM : MAX_WORDS_STANDARD;
}

/** Send text to API as-is (dashboard pastes raw content; do not strip markdown) */
async function callHumanizeApi(
  text: string,
  tone: WriteHumanTone | undefined,
  language?: string,
  stepLabel = "humanize"
): Promise<WriteHumanHumanizeResult> {
  const payload = text.trim();

  if (payload.length < 30) {
    console.log(`[WriteHuman] ${stepLabel}: skipped (text too short)`);
    return {
      text: payload,
      inputWords: countWords(payload),
      changed: false,
    };
  }

  const body: Record<string, string> = { text: payload };
  if (tone) body.tone = tone;
  const lang = normalizeLanguage(language);
  if (lang) body.language = lang;

  const toneLabel = tone ?? "standard (dashboard default, tone omitted)";

  console.log(
    `[WriteHuman] ${stepLabel}: POST /v1/humanize (${toneLabel}, words=${countWords(payload)}, chars=${payload.length})`
  );

  try {
    const response = await fetch(`${BASE_URL}/v1/humanize`, {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const errMsg = await parseError(response);
      console.error(`[WriteHuman] ${stepLabel}: API error — ${errMsg}`);
      throw new Error(errMsg);
    }

    const data = (await response.json()) as {
      results: string[];
      scores?: (number | null)[] | null;
      input_words: number;
      words_remaining?: { total: number };
    };

    const picked = pickBestResult(data.results, data.scores, payload);
    const similarity = textSimilarity(payload, picked.text);
    const changed = similarity < UNCHANGED_SIMILARITY;

    console.log(
      `[WriteHuman] ${stepLabel}: success (variations=${data.results.length}, humanScore=${picked.humanScore ?? "n/a"}, similarity=${Math.round(similarity * 100)}%, changed=${changed})`
    );

    if (!changed) {
      console.warn(
        `[WriteHuman] ${stepLabel}: output nearly identical to input — WriteHuman may not have rewritten this chunk`
      );
    }

    return {
      text: picked.text,
      humanScore: picked.humanScore,
      inputWords: data.input_words,
      wordsRemaining: data.words_remaining?.total,
      changed,
    };
  } catch (error) {
    console.error(`[WriteHuman] ${stepLabel}: request failed`, error);
    throw error instanceof Error
      ? error
      : new Error("WriteHuman humanize request failed");
  }
}

export async function detectWithWriteHuman(
  text: string
): Promise<WriteHumanDetectResult> {
  if (text.trim().length < 10) {
    throw new Error("WriteHuman detection requires at least 10 characters");
  }

  console.log(
    `[WriteHuman] detect: POST /v1/detect (chars=${text.trim().length})`
  );

  try {
    const response = await fetch(`${BASE_URL}/v1/detect`, {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify({ text: text.trim() }),
    });

    if (!response.ok) {
      const errMsg = await parseError(response);
      console.error(`[WriteHuman] detect: API error — ${errMsg}`);
      throw new Error(errMsg);
    }

    const data = (await response.json()) as {
      ai_probability: number;
      predicted_class: "ai" | "human" | "mixed";
      scanId?: string;
      class_probabilities?: { ai: number; human: number; mixed: number };
    };

    const aiScore = Math.round(data.ai_probability * 100);
    const humanProb = data.class_probabilities?.human;
    const humanScore =
      humanProb != null ? Math.round(humanProb * 100) : 100 - aiScore;

    console.log(
      `[WriteHuman] detect: ai=${aiScore}% human=${humanScore}% class=${data.predicted_class}`
    );

    return {
      aiScore,
      humanScore,
      predictedClass: data.predicted_class,
      scanId: data.scanId,
    };
  } catch (error) {
    console.error("[WriteHuman] detect: request failed", error);
    throw error instanceof Error
      ? error
      : new Error("WriteHuman detect request failed");
  }
}

async function humanizePlainBatch(
  text: string,
  tone: WriteHumanTone | undefined,
  language: string | undefined,
  maxWords: number,
  stepLabel: string
): Promise<WriteHumanHumanizeResult> {
  const chunks = splitPlainText(toPlainForHumanize(text), maxWords);
  const results: string[] = [];
  let totalWords = 0;
  let anyChanged = false;
  let lastHumanScore: number | undefined;
  let wordsRemaining: number | undefined;

  for (let i = 0; i < chunks.length; i++) {
    const result = await callHumanizeApi(
      chunks[i],
      tone,
      language,
      `${stepLabel}-chunk-${i + 1}/${chunks.length}`
    );
    results.push(result.text);
    totalWords += result.inputWords;
    if (result.changed) anyChanged = true;
    if (result.humanScore != null) lastHumanScore = result.humanScore;
    if (result.wordsRemaining != null) wordsRemaining = result.wordsRemaining;
  }

  return {
    text: results.join("\n\n"),
    humanScore: lastHumanScore,
    inputWords: totalWords,
    wordsRemaining,
    changed: anyChanged,
  };
}

async function humanizeFullDocument(
  text: string,
  tone: WriteHumanTone | undefined,
  language: string | undefined,
  passLabel: string
): Promise<WriteHumanHumanizeResult> {
  const maxWords = await getMaxWordsPerRequest();
  const trimmed = text.trim();
  const wordCount = countWords(trimmed);
  const toneLabel = tone ?? "standard";

  console.log(
    `[WriteHuman] ${passLabel}: FULL DOCUMENT (tone=${toneLabel}, words=${wordCount}, apiCalls=${Math.ceil(wordCount / maxWords)})`
  );

  if (wordCount < 10) {
    return { text: trimmed, inputWords: 0, changed: false };
  }

  const blocks = parseContentBlocks(trimmed);
  const processBlocks = groupBlocksForHumanize(blocks, maxWords);
  const results: string[] = [];
  let totalWords = 0;
  let anyChanged = false;
  let lastHumanScore: number | undefined;
  let wordsRemaining: number | undefined;

  let bodyBatchIndex = 0;
  const totalBodyBatches = processBlocks.filter((b) => b.kind === "body-batch").length;

  for (const block of processBlocks) {
    if (block.kind === "heading" || block.kind === "table") {
      // KEEP HEADING/TABLE EXACTLY AS IS
      results.push(block.content);
      continue;
    }

    bodyBatchIndex++;
    const result = await callHumanizeApi(
      block.content,
      tone,
      language,
      `${passLabel}-doc-${bodyBatchIndex}/${totalBodyBatches}`
    );
    results.push(result.text);
    totalWords += result.inputWords;
    if (result.changed) anyChanged = true;
    if (result.humanScore != null) lastHumanScore = result.humanScore;
    if (result.wordsRemaining != null) wordsRemaining = result.wordsRemaining;
  }

  const humanized = results.join("\n\n");
  const similarity = textSimilarity(text, humanized);

  console.log(
    `[WriteHuman] ${passLabel}: done (similarity=${Math.round(similarity * 100)}%, changed=${anyChanged})`
  );

  return {
    text: humanized,
    humanScore: lastHumanScore,
    inputWords: totalWords,
    wordsRemaining,
    changed: anyChanged || similarity < UNCHANGED_SIMILARITY,
  };
}

/** One pass — entire article, Standard tone (dashboard-matched) */
async function humanizeOnce(
  text: string,
  options?: { tone?: string; language?: string },
  passLabel = "pass-1"
): Promise<WriteHumanHumanizeResult> {
  const apiTone = resolveWriteHumanApiTone(options?.tone);
  return humanizeFullDocument(text, apiTone, options?.language, passLabel);
}

/**
 * Standard tone — single pass (matches dashboard).
 * Second pass only if output unchanged.
 */
export async function standardHumanize(
  text: string,
  options?: { tone?: string; language?: string }
): Promise<WriteHumanHumanizeResult> {
  const apiTone = resolveWriteHumanApiTone(options?.tone);

  console.log("[WriteHuman] standardHumanize: single pass (Standard tone)");

  let result: WriteHumanHumanizeResult;
  try {
    result = await humanizeFullDocument(
      text,
      apiTone,
      options?.language,
      "standard-pass-1"
    );
  } catch (error) {
    console.error("[WriteHuman] standardHumanize: pass failed", error);
    throw error;
  }

  let passes = 1;
  let totalWords = result.inputWords;

  if (textSimilarity(text, result.text) >= UNCHANGED_SIMILARITY) {
    console.warn("[WriteHuman] standardHumanize: unchanged — one retry");
    const retry = await humanizeFullDocument(
      text,
      apiTone,
      options?.language,
      "standard-pass-retry"
    );
    result = retry;
    totalWords += retry.inputWords;
    passes = 2;
  }

  const finalSimilarity = textSimilarity(text, result.text);
  console.log(
    `[WriteHuman] standardHumanize: complete (passes=${passes}, similarity=${Math.round(finalSimilarity * 100)}%)`
  );

  return {
    text: result.text,
    humanScore: result.humanScore,
    inputWords: totalWords,
    wordsRemaining: result.wordsRemaining,
    changed: result.changed || finalSimilarity < UNCHANGED_SIMILARITY,
    passes,
  };
}

/** @deprecated Use standardHumanize — kept as alias */
export async function tripleHumanize(
  text: string,
  options?: { tone?: string; language?: string }
): Promise<WriteHumanHumanizeResult> {
  return standardHumanize(text, options);
}

export async function doubleHumanize(
  text: string,
  options?: { tone?: string; language?: string }
): Promise<WriteHumanHumanizeResult> {
  return standardHumanize(text, options);
}

function needsDetectRetry(detect: WriteHumanDetectResult): boolean {
  return detect.humanScore < MIN_HUMAN_SCORE || detect.aiScore > MAX_AI_SCORE;
}

async function humanizeWithDetectRetry(
  result: WriteHumanHumanizeResult,
  options?: { tone?: string; language?: string }
): Promise<WriteHumanHumanizeResult> {
  let current = result;
  let detectRetries = 0;

  console.log("[WriteHuman] premium detect-retry: checking score");

  while (detectRetries < MAX_DETECT_RETRIES) {
    let detect: WriteHumanDetectResult;
    try {
      detect = await detectWithWriteHuman(current.text);
    } catch (error) {
      console.warn(
        "[WriteHuman] premium detect-retry: detect failed, skipping retries",
        error
      );
      return { ...current, detectRetries };
    }

    if (!needsDetectRetry(detect)) {
      console.log(
        `[WriteHuman] premium detect-retry: score OK (human=${detect.humanScore}%, ai=${detect.aiScore}%)`
      );
      return { ...current, detectRetries };
    }

    detectRetries++;
    console.log(
      `[WriteHuman] premium detect-retry: score low — retry ${detectRetries}/${MAX_DETECT_RETRIES}`
    );

    try {
      const retryPass = await humanizeFullDocument(
        current.text,
        resolveWriteHumanApiTone(options?.tone),
        options?.language,
        `detect-retry-${detectRetries}`
      );
      current = {
        text: retryPass.text,
        humanScore: retryPass.humanScore,
        inputWords: current.inputWords + retryPass.inputWords,
        wordsRemaining: retryPass.wordsRemaining,
        changed: current.changed || retryPass.changed,
        passes: (current.passes ?? 2) + 1,
        detectRetries,
      };
    } catch (error) {
      console.error(
        `[WriteHuman] premium detect-retry: retry ${detectRetries} failed`,
        error
      );
      break;
    }
  }

  console.log("[WriteHuman] premium detect-retry: finished");
  return { ...current, detectRetries };
}

/** Main entry: double humanize + optional premium detect retry */
export async function humanizeWithWriteHuman(
  text: string,
  options?: { tone?: string; language?: string }
): Promise<WriteHumanHumanizeResult> {
  console.log("[WriteHuman] humanizeWithWriteHuman: start");

  const tier = await getWriteHumanTier();
  const result = await standardHumanize(text, options);
  const withTier = { ...result, tier };

  if (tier === "api_premium") {
    console.log("[WriteHuman] premium plan — running detect retry loop");
    return humanizeWithDetectRetry(withTier, options);
  }

  console.log("[WriteHuman] humanizeWithWriteHuman: done (standard plan)");
  return withTier;
}

export function isWriteHumanConfigured(): boolean {
  return Boolean(process.env.WRITEHUMAN_API_KEY);
}

export function isWriteHumanPremium(): boolean {
  return cachedTier === "api_premium";
}

export { textSimilarity as writeHumanTextSimilarity };
