/** Shared Markdown blog formatting rules for Claude prompts */
export const MARKDOWN_BLOG_FORMAT = `OUTPUT FORMAT — Markdown blog article (required):
- Start with # Article Title (H1)
- Use ## for main section headings (minimum 3 sections for longer articles)
- Use ### for subsections where helpful
- Put a blank line between every paragraph
- Use **bold** for important terms
- Use bullet lists (- item) or numbered lists (1. item) where appropriate
- For comparison/data tables use GitHub Markdown tables — EACH ROW ON ITS OWN LINE:
  | Column A | Column B | Column C |
  |----------|----------|----------|
  | Value 1  | Value 2  | Value 3  |
  Put a blank line before and after every table. Never put multiple table rows on one line.
- Do NOT output plain text walls without headings
- Do NOT wrap the article in code blocks
- Do NOT add preamble like "Here is your article" — output ONLY the article`;

export const PRESERVE_MARKDOWN_FORMAT = `FORMATTING — preserve Markdown structure:
- Keep all #, ##, ### headings EXACTLY identical. Do NOT rewrite, paraphrase, or humanize any headings.
- Keep all Markdown tables EXACTLY identical. Do NOT rewrite table rows, columns, or data.
- Keep paragraph breaks, **bold**, and lists intact
- ONLY rewrite the paragraph content and list items, not the section headings or tables.`;

/** Fix tables Claude sometimes outputs as one long line */
export function repairMarkdownTables(text: string): string {
  const lines = text.split("\n");
  const repaired = lines.map((line) => {
    const pipeCount = (line.match(/\|/g) || []).length;
    if (pipeCount < 4) return line;

    const hasInlineSeparator = /\|\s*[-:| ]+\|/.test(line);
    const looksLikeMashedTable = hasInlineSeparator || (line.length > 100 && pipeCount >= 8);
    if (!looksLikeMashedTable) return line;

    let fixed = line;
    let prev = "";
    let guard = 0;
    while (fixed !== prev && guard < 20) {
      prev = fixed;
      fixed = fixed
        .replace(/\|\s+\|(\s*[-:]+)/g, "|\n|$1")
        .replace(/\|\s+\|(\s*[A-Za-z0-9*])/g, "|\n|$1");
      guard++;
    }
    return fixed;
  });

  return repaired.join("\n");
}

/** Strip accidental code-fence wrapping from Claude output */
export function normalizeMarkdown(text: string): string {
  const trimmed = text.trim();
  const fenced = trimmed.match(/^```(?:markdown|md)?\s*\n([\s\S]*?)\n```$/);
  const base = fenced ? fenced[1].trim() : trimmed;
  return repairMarkdownTables(base);
}
