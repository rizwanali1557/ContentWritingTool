import type { NicheCategory } from "@/types/niche";

export const DISCLAIMERS: Partial<Record<NicheCategory, string>> = {
  health_medical:
    "This article is for informational purposes only and is not a substitute for professional medical advice, diagnosis, or treatment. Always consult a qualified healthcare provider before making changes to your health, fitness, or nutrition routine.",
  finance_legal:
    "This article is for informational purposes only and does not constitute financial or legal advice. Consult a qualified professional before making financial or legal decisions.",
  career_business:
    "This article is for general informational purposes. Individual business or career outcomes vary — seek qualified professional advice for your specific situation.",
};

const DEFAULT_YMYL_DISCLAIMER =
  "This article is for informational purposes only. Verify important claims independently and consult a qualified professional when decisions could affect your health, finances, or safety.";

export function getDisclaimerForNiche(
  niche: NicheCategory,
  isYMYL: boolean
): string | undefined {
  if (!isYMYL) return undefined;
  return DISCLAIMERS[niche] ?? DEFAULT_YMYL_DISCLAIMER;
}

/** Markdown callout block for article footer */
export function formatDisclaimerBlock(text: string): string {
  return `\n\n> **Disclaimer:** ${text}\n`;
}

export function appendDisclaimer(
  article: string,
  disclaimer: string
): string {
  if (!disclaimer.trim()) return article;
  if (article.includes("**Disclaimer:**")) return article;
  return `${article.trim()}${formatDisclaimerBlock(disclaimer)}`;
}
