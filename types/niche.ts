export type NicheCategory =
  | "health_medical"
  | "finance_legal"
  | "tech_software"
  | "tech_hardware"
  | "travel"
  | "food_recipe"
  | "lifestyle_relationships"
  | "education_howto"
  | "home_diy"
  | "career_business"
  | "general";

export type SearchIntent =
  | "informational"
  | "commercial_investigation"
  | "transactional"
  | "navigational";

export type SuggestedSchemaType =
  | "Article"
  | "HowTo"
  | "FAQPage"
  | "Recipe"
  | "Product"
  | "Review"
  | "Course";

export interface NicheClassification {
  niche: NicheCategory;
  isYMYL: boolean;
  freshnessSensitive: boolean;
  searchIntent: SearchIntent;
  suggestedSchema: SuggestedSchemaType;
  reasoning: string;
}

export interface AuthorCredential {
  name: string;
  title: string;
}
