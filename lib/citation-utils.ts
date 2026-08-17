import type { VerifiedCitation } from "@/types/citation";

/** Append a Sources section from verified citations (client-safe) */
export function appendSourcesSection(
  article: string,
  citations: VerifiedCitation[]
): string {
  const withUrls = citations.filter((c) => c.url?.trim());
  if (!withUrls.length) return article;

  const lines = withUrls.map((c, i) => {
    const label = c.source?.trim() || c.claim.slice(0, 80);
    return `${i + 1}. [${label}](${c.url})`;
  });

  if (article.includes("## Sources")) return article;
  return `${article.trim()}\n\n## Sources\n\n${lines.join("\n")}`;
}
