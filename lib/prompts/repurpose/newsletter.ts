export function buildNewsletterPrompt(article: string): string {
  return `You are an expert newsletter editor.
Turn the following article into a polished email newsletter section.

Requirements:
- Write an engaging subject line and preview text.
- Keep the content concise and scannable.
- Use a warm, helpful tone.
- End with a soft CTA for the reader.

Article:
${article}`;
}
