export interface VerifiedCitation {
  claim: string;
  source: string;
  url: string;
  status: "verified";
}

export interface SoftenedClaim {
  originalClaim: string;
  revisedClaim: string;
  reason: string;
}

export interface FlaggedForReview {
  claim: string;
  issue: string;
  foundSource: string;
}

export interface CitationCheckResult {
  revisedArticle: string;
  verifiedCitations: VerifiedCitation[];
  softenedClaims: SoftenedClaim[];
  flaggedForReview: FlaggedForReview[];
  skipped?: boolean;
  skipReason?: "disabled" | "no_claims";
  unavailable?: boolean;
  warning?: string;
  tokensUsed?: number;
}
