/** Trimmed Anthropic API key — avoids Vercel env copy/paste whitespace issues */
export function getAnthropicApiKey(): string | undefined {
  const key = process.env.ANTHROPIC_API_KEY?.trim();
  return key || undefined;
}

export function isVercelRuntime(): boolean {
  return process.env.VERCEL === "1";
}
