import type { NicheCategory, SearchIntent, SuggestedSchemaType } from "@/types/niche";

/** Client-safe display labels — no server imports */
export const NICHE_LABELS: Record<NicheCategory, string> = {
  health_medical: "Health & Medical",
  finance_legal: "Finance & Legal",
  tech_software: "Tech / Software",
  tech_hardware: "Tech / Hardware",
  travel: "Travel",
  food_recipe: "Food & Recipe",
  lifestyle_relationships: "Lifestyle & Relationships",
  education_howto: "Education & How-To",
  home_diy: "Home & DIY",
  career_business: "Career & Business",
  general: "General",
};

export const INTENT_LABELS: Record<SearchIntent, string> = {
  informational: "Informational",
  commercial_investigation: "Commercial / Comparison",
  transactional: "Transactional",
  navigational: "Navigational",
};

export const SCHEMA_LABELS: Record<SuggestedSchemaType, string> = {
  Article: "Article",
  HowTo: "HowTo",
  FAQPage: "FAQ",
  Recipe: "Recipe",
  Product: "Product",
  Review: "Review",
  Course: "Course",
};

export function profileSummary(classification: {
  niche: NicheCategory;
  isYMYL: boolean;
  freshnessSensitive: boolean;
  searchIntent: SearchIntent;
  suggestedSchema: SuggestedSchemaType;
}): string {
  const parts: string[] = [];
  parts.push(`This looks like a ${NICHE_LABELS[classification.niche]} topic with ${INTENT_LABELS[classification.searchIntent].toLowerCase()} intent.`);
  if (classification.isYMYL) {
    parts.push("We'll apply extra fact-checking and add a disclaimer.");
  }
  if (classification.freshnessSensitive) {
    parts.push("We'll verify current facts before writing.");
  }
  return parts.join(" ");
}
