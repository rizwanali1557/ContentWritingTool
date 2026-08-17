import { UNIVERSAL_ARTICLE_RULES } from "./universal-content-rules";
import type { ContentType } from "@/types";
import type { NicheClassification, SearchIntent } from "@/types/niche";
import { LENGTH_WORD_MAP } from "@/lib/content-config";

export interface GenerateFormInputs {
  topic: string;
  tone: string;
  contentType: ContentType;
  customWords?: number;
  language: string;
}

const SEARCH_INTENT_STRUCTURE_GUIDANCE: Record<SearchIntent, string> = {
  informational:
    "\nStructure this as a clear, step-by-step or educational guide. Prioritize definitions, FAQs, and process clarity.",
  commercial_investigation:
    "\nStructure this to help the reader compare options. Include comparison tables, pros/cons, and clear criteria for choosing between alternatives.",
  transactional:
    "\nStructure this with clear, scannable specs/pricing information and a clear path to action. Keep it concise and decision-focused.",
  navigational:
    "\nThis topic is likely branded/navigational — focus on being the clearest, most direct authoritative answer.",
};

function resolveLengthLabel(contentType: ContentType, customWords?: number): string {
  if (contentType === "custom") return `custom=${customWords ?? 1200}`;
  return `${contentType}=${LENGTH_WORD_MAP[contentType as Exclude<ContentType, "custom">] ?? 1200} words`;
}

/** Dynamic system prompt based on niche classification */
export function buildNicheSystemPrompt(
  classification: NicheClassification,
  formInputs: GenerateFormInputs
): string {
  const lengthLabel = resolveLengthLabel(
    formInputs.contentType,
    formInputs.customWords
  );

  let prompt = `You are a professional content writer. Write in a natural, human-like tone.
Avoid robotic phrasing, repetitive sentence structures, and AI-sounding
transitions like "In today's world" or "In conclusion". Vary sentence length
and structure. Use active voice where possible.

Use conversational, plain English and target a reading level of about grade 7-9.
Avoid heavy or academic words and replace them with everyday alternatives,
for example: "essentially" → "basically", "comprehensive" → "complete",
"genuinely" → "really", "undermine" → "hurt/damage", "reinforces" →
"supports".
Keep paragraphs short (2-4 lines max). Use proper H2/H3 heading hierarchy,
real bullet points, and tables where comparing items. Mix short punchy
sentences with longer explanatory ones. Avoid long runs of similar-length
sentences. Use rhetorical questions and direct reader address ("you") to
keep engagement high.
Add a short Quick Summary or Key Takeaways box near the top or bottom.
Add at least one short relatable example or mini-scenario in each major
section. Avoid keyword-stuffed phrasing; do not force exact-match keyword
phrases if they break natural flow. Only repeat a target keyword phrase when
it reads naturally.
Proofread the final article for repeated phrases in close proximity, comma
splices in long sentences, and inconsistent punctuation after colons/lists.

Topic: ${formInputs.topic}
Tone: ${formInputs.tone}
Length: ${lengthLabel}
Language: ${formInputs.language}
Niche: ${classification.niche}
Search intent: ${classification.searchIntent}

Write a well-structured article with clear headings and natural flow.`;

  if (classification.isYMYL) {
    prompt += `

This is a sensitive topic where accuracy matters significantly to the reader's
wellbeing. Be precise and conservative with claims. Avoid absolute statements
where nuance is warranted. Do not provide specific medical dosages, legal
conclusions, or individualized financial advice — provide general education
and recommend consulting a qualified professional for personal decisions.`;
  }

  if (classification.freshnessSensitive) {
    prompt += `

This topic involves information that changes over time (pricing, features,
rankings, or current events). Avoid stating specific numbers, prices, or
feature claims unless they are provided to you as verified current context —
otherwise use general, defensible language and note that details may change.`;
  }

  prompt += SEARCH_INTENT_STRUCTURE_GUIDANCE[classification.searchIntent];

  return prompt;
}

/** Lower temperature for YMYL; warmer for general/lifestyle */
export function getGenerationTemperature(
  classification: NicheClassification
): number {
  if (classification.isYMYL) return 0.3;
  if (
    classification.niche === "general" ||
    classification.niche === "lifestyle_relationships"
  ) {
    return 0.75;
  }
  return 0.55;
}

export function citationVerificationRequired(
  classification: NicheClassification
): boolean {
  return classification.isYMYL || classification.freshnessSensitive;
}
