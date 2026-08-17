import type { CitationCheckResult } from "@/types/citation";
import type { AuthorCredential, NicheClassification } from "@/types/niche";

export type ContentType = "short" | "medium" | "long" | "custom";
export type ContentStatus = "draft" | "humanized" | "optimized" | "seo_ready";
export type Tone =
  | "Professional"
  | "Casual"
  | "Informal"
  | "Persuasive"
  | "Educational"
  | "Creative"
  | "Technical";

export interface KeywordData {
  keyword: string;
  volume: number;
  difficulty: number;
  cpc: number;
  competition: number;
  trend?: number[];
}

export interface SEOFaqItem {
  question: string;
  answer: string;
}

export interface SEOInternalLink {
  anchorText: string;
  suggestedTopic: string;
}

export interface SEOImageAlt {
  placement: string;
  altText: string;
}

export interface SEOOptimizedResult {
  seoTitle: string;
  metaDescription: string;
  urlSlug: string;
  article: string;
  primaryKeyword: string;
  keywordDensity: number;
  keywordDensityFlag: "low" | "good" | "high";
  faq: SEOFaqItem[];
  internalLinkSuggestions: SEOInternalLink[];
  imageAltTextSuggestions: SEOImageAlt[];
  articleSchemaJsonLd: string;
  faqSchemaJsonLd: string;
  nicheSchemaJsonLd?: string;
}

export interface ContentItem {
  _id: string;
  userId: string;
  title?: string;
  originalContent: string;
  humanizedContent?: string;
  optimizedContent?: string;
  seoPackage?: SEOOptimizedResult;
  keywords?: string[];
  wordCount: number;
  contentType: ContentType;
  aiScore?: number;
  humanScore?: number;
  status: ContentStatus;
  source?: "content_generator" | "advanced_article" | "pro_advanced_article";
  researchSummary?: {
    primaryKeyword: string;
    keywordsTargeted: string[];
    competitorGapsAddressed: string[];
    queriesAnswered: string[];
  };
  citationCheck?: CitationCheckResult;
  nicheClassification?: NicheClassification;
  disclaimer?: string;
  authorCredential?: AuthorCredential;
  createdAt: string;
}

export interface DashboardStats {
  totalContent: number;
  humanizedCount: number;
  keywordsResearched: number;
  contentSaved: number;
  totalTokens?: number;
  totalApiCalls?: number;
  usageByAction?: Record<string, { count: number; tokens: number }>;
}

export interface GenerateResult {
  content: string;
  draft?: string;
  wordCount: number;
  contentId?: string;
  tokensUsed?: number;
  model?: string;
  warning?: string;
}

export interface HumanizeResult {
  humanizedContent: string;
  originalContent?: string;
  humanizeSource: string;
  humanizeWarning?: string;
  fallback?: boolean;
  wordsUsed?: number;
}
