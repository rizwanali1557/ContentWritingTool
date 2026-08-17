const STOP_WORDS = new Set([
  "the", "a", "an", "is", "are", "was", "were", "be", "been", "being",
  "have", "has", "had", "do", "does", "did", "will", "would", "could",
  "should", "may", "might", "must", "shall", "can", "need", "to", "of",
  "in", "for", "on", "with", "at", "by", "from", "as", "into", "through",
  "and", "or", "but", "if", "then", "else", "when", "up", "out", "about",
  "that", "this", "these", "those", "it", "its", "your", "you", "we",
  "they", "their", "our", "my", "me", "i", "who", "what", "which",
]);

function cleanText(text: string): string {
  return text
    .replace(/https?:\/\/\S+/g, "")
    .replace(/[^\w\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function topKeywords(content: string, count = 3): string[] {
  const words = cleanText(content.toLowerCase()).split(/\s+/);
  const freq: Record<string, number> = {};

  for (const w of words) {
    if (w.length < 4 || STOP_WORDS.has(w)) continue;
    freq[w] = (freq[w] ?? 0) + 1;
  }

  return Object.entries(freq)
    .sort((a, b) => b[1] - a[1])
    .slice(0, count)
    .map(([w]) => w);
}

export function extractSeedFromContent(content: string): string {
  const trimmed = content.trim();
  if (!trimmed) return "";

  // Strip [META] prefix and markdown headings from generated content
  const withoutMeta = trimmed
    .replace(/^\[META\]\s*/i, "")
    .replace(/^#+\s*/, "")
    .replace(/\*+/g, "")
    .trim();

  const cleaned = cleanText(withoutMeta || trimmed);

  // First sentence (best for pasted paragraphs)
  const firstSentence = cleaned.split(/[.!?]/)[0]?.trim() ?? "";
  if (firstSentence.length >= 10) {
    const words = firstSentence.split(/\s+/).slice(0, 6).join(" ");
    if (words.length >= 8) return words;
  }

  // First line if multiline
  const firstLine = trimmed
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)[0]
    ?.replace(/^#+\s*/, "")
    .replace(/\*+/g, "")
    .trim();

  if (firstLine && firstLine.length >= 3 && firstLine.length <= 120) {
    return cleanText(firstLine).split(/\s+/).slice(0, 6).join(" ");
  }

  // Frequent meaningful words as seed phrase
  const keywords = topKeywords(trimmed, 3);
  if (keywords.length >= 2) {
    return keywords.join(" ");
  }

  return cleaned.split(/\s+/).slice(0, 6).join(" ");
}

export function extractSeedCandidates(content: string): string[] {
  const primary = extractSeedFromContent(content);
  const candidates = new Set<string>();

  if (primary) candidates.add(primary);

  const keywords = topKeywords(content, 5);
  if (keywords.length >= 2) candidates.add(keywords.slice(0, 3).join(" "));
  if (keywords.length >= 1) candidates.add(keywords[0]);

  const firstWords = cleanText(content).split(/\s+/).slice(0, 4).join(" ");
  if (firstWords) candidates.add(firstWords);

  return Array.from(candidates).filter((s) => s.length >= 3);
}
