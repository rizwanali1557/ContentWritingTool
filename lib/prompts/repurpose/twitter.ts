export function buildTwitterPrompt(article: string): string {
  return `You are an expert social copywriter.
Repurpose the following article into a Twitter/X thread that is engaging and easy to read.

Requirements:
- Create 6-10 short posts.
- Keep each post concise and punchy.
- Preserve the main message and strongest takeaways.
- Add a strong first post hook and a clear ending.

Article:
${article}`;
}
