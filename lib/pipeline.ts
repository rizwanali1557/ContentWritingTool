import { generateDraft, insertKeywords } from "@/lib/claude";
import { humanizeWithWriteHuman, isWriteHumanConfigured } from "@/lib/writehuman";
import { suggestKeywordsWithClaude } from "@/lib/keyword-fallback";
import { optimizeForSEO } from "@/lib/seoOptimizer";
import { verifyCitations } from "@/lib/citationVerifier";
import { withRetry } from "@/lib/retry";
import type { ContentType, KeywordData, SEOOptimizedResult } from "@/types";
import type { CitationCheckResult } from "@/types/citation";
import type { NicheClassification } from "@/types/niche";
import { citationVerificationRequired } from "@/lib/niche-prompts";

export type PipelineStep =
  | "generate"
  | "citation"
  | "humanize"
  | "keywords"
  | "insert"
  | "seo";

export type AdvancedPipelinePhase =
  | "citation"
  | "humanize"
  | "keywords"
  | "insert"
  | "seo";

/** generateDraft() → citationVerification() → humanize() → keywords → insert → SEO */
export async function runGenerateStep(input: {
  topic: string;
  tone: string;
  contentType: ContentType;
  customWords?: number;
  language: string;
}) {
  return generateDraft(input);
}

export async function runCitationVerificationStep(
  article: string,
  classification?: NicheClassification
): Promise<CitationCheckResult> {
  const required = classification
    ? citationVerificationRequired(classification)
    : false;
  return verifyCitations(article, { required });
}

export async function runHumanizeStep(
  draft: string,
  options?: { language?: string }
) {
  if (!isWriteHumanConfigured()) {
    return {
      text: draft,
      fallback: true,
      warning: "Humanization unavailable, showing original draft",
      source: "fallback-original" as const,
      inputWords: 0,
      changed: false,
    };
  }

  try {
    const result = await withRetry(
      () => humanizeWithWriteHuman(draft, { language: options?.language }),
      { maxAttempts: 2 }
    );
    return {
      text: result.text,
      fallback: false,
      warning: undefined,
      source: "writehuman" as const,
      inputWords: result.inputWords,
      changed: result.changed,
      passes: result.passes,
      tier: result.tier,
    };
  } catch {
    return {
      text: draft,
      fallback: true,
      warning: "Humanization unavailable, showing original draft",
      source: "fallback-original" as const,
      inputWords: 0,
      changed: false,
    };
  }
}

export async function runKeywordsStep(seed: string, limit = 15): Promise<KeywordData[]> {
  return withRetry(() => suggestKeywordsWithClaude(seed, limit));
}

export async function runInsertKeywordsStep(article: string, keywords: string[]) {
  return insertKeywords(article, keywords);
}

export async function runSeoOptimizeStep(params: {
  article: string;
  primaryKeyword: string;
  secondaryKeywords?: string[];
  topic: string;
  classification?: NicheClassification;
}) {
  return optimizeForSEO(params);
}

/** Advanced Article: citation → humanize → keywords → insert → SEO */
export async function runAdvancedArticlePipeline(params: {
  draft: string;
  topic: string;
  tone: string;
  language: string;
  wizardKeywords?: KeywordData[];
  primaryKeyword?: string;
  keywordSource?: "ai" | "research";
  useFreshKeywords?: boolean;
  classification?: NicheClassification;
  skipHumanize?: boolean;
  skipCitation?: boolean;
  onPhase?: (phase: AdvancedPipelinePhase) => void;
}): Promise<{
  humanizedContent: string;
  optimizedContent: string;
  seoPackage?: SEOOptimizedResult;
  selectedKeywords: string[];
  keywordSuggestions: KeywordData[];
  warnings: string[];
  humanizeWarning?: string;
  citationCheck?: CitationCheckResult;
  tokensUsed: {
    citation: number;
    humanize: number;
    keywords: number;
    insert: number;
    seo: number;
  };
}> {
  const warnings: string[] = [];
  const tokensUsed = {
    citation: 0,
    humanize: 0,
    keywords: 0,
    insert: 0,
    seo: 0,
  };

  params.onPhase?.("citation");
  let citationCheck: CitationCheckResult;
  if (params.skipCitation) {
    citationCheck = {
      revisedArticle: params.draft,
      verifiedCitations: [],
      softenedClaims: [],
      flaggedForReview: [],
      skipped: true,
      skipReason: "disabled",
    };
  } else {
    citationCheck = await runCitationVerificationStep(
      params.draft,
      params.classification
    );
  }
  tokensUsed.citation = citationCheck.tokensUsed ?? 0;
  if (citationCheck.warning) warnings.push(citationCheck.warning);
  if (citationCheck.flaggedForReview?.length) {
    warnings.push(
      `${citationCheck.flaggedForReview.length} claim(s) need your review before publishing`
    );
  }

  const verifiedDraft = citationCheck.revisedArticle;

  let humanizeResult: Awaited<ReturnType<typeof runHumanizeStep>> | undefined;
  let contentForKeywords = verifiedDraft;

  if (!params.skipHumanize) {
    params.onPhase?.("humanize");
    humanizeResult = await runHumanizeStep(verifiedDraft, {
      language: params.language,
    });
    if (humanizeResult.warning) warnings.push(humanizeResult.warning);
    contentForKeywords = humanizeResult.text;
  }

  params.onPhase?.("keywords");
  let keywordSuggestions: KeywordData[];
  if (
    params.wizardKeywords?.length &&
    !params.useFreshKeywords
  ) {
    keywordSuggestions = params.wizardKeywords;
  } else {
    keywordSuggestions = await runKeywordsStep(params.topic);
    tokensUsed.keywords = 500;
  }

  const ranked = [...keywordSuggestions].sort(
    (a, b) => (b.volume || 0) - (a.volume || 0) || a.difficulty - b.difficulty
  );
  const selectedKeywords = ranked.slice(0, 5).map((k) => k.keyword);
  const primaryKeyword =
    params.primaryKeyword || selectedKeywords[0] || params.topic;

  params.onPhase?.("insert");
  let optimizedContent = contentForKeywords;
  try {
    const insertResult = await runInsertKeywordsStep(
      contentForKeywords,
      selectedKeywords
    );
    optimizedContent = insertResult.content;
    tokensUsed.insert = insertResult.tokensUsed;
  } catch (err) {
    warnings.push(
      err instanceof Error ? err.message : "Keyword insertion failed"
    );
  }

  params.onPhase?.("seo");
  let seoPackage: SEOOptimizedResult | undefined;
  try {
    const seoResult = await runSeoOptimizeStep({
      article: optimizedContent,
      primaryKeyword,
      secondaryKeywords: selectedKeywords.slice(1),
      topic: params.topic,
      classification: params.classification,
    });
    const { tokensUsed: seoTokens, model: _model, ...pkg } = seoResult;
    seoPackage = pkg;
    optimizedContent = pkg.article;
    tokensUsed.seo = seoTokens;
  } catch (err) {
    warnings.push(
      err instanceof Error ? err.message : "SEO optimization failed"
    );
  }

  return {
    humanizedContent: humanizeResult?.text ?? "",
    optimizedContent,
    seoPackage,
    selectedKeywords,
    keywordSuggestions,
    warnings,
    humanizeWarning: humanizeResult?.warning,
    citationCheck,
    tokensUsed,
  };
}
