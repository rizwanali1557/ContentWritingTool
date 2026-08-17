export function buildLinkedInPrompt(article: string): string {
  return `You are an expert B2B content repurposer.
Turn the following article into a polished LinkedIn post that feels native to the platform.

Requirements:
- Keep the core idea intact.
- Write 4-7 short paragraphs or a concise carousel-style structure.
- Use a confident, professional voice.
- Open with a strong hook and close with a clear CTA.
- Preserve the most valuable insight from the article.

Article:
${article}`;
}
