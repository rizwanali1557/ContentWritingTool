const CITATION_SIGNAL_PATTERNS = [
  /\bstudy\b/i,
  /\bresearch\s+shows?\b/i,
  /\baccording\s+to\b/i,
  /\bfound\s+that\b/i,
  /\d+\s*%/,
  /\b\d{4}\s+study\b/i,
  /\bjournal\s+of\b/i,
  /\bpublished\s+in\b/i,
  /\bmeta-?analysis\b/i,
  /\bclinical\s+trial\b/i,
  /\bscientists?\s+(at|from)\b/i,
];

export function isCitationVerificationEnabled(): boolean {
  return process.env.ENABLE_CITATION_VERIFICATION !== "false";
}

export function isCitationVerificationEnabledClient(): boolean {
  return process.env.NEXT_PUBLIC_ENABLE_CITATION_VERIFICATION !== "false";
}

/** Quick pre-check — skip API call when no citation-like claims detected */
export function articleNeedsCitationCheck(text: string): boolean {
  return CITATION_SIGNAL_PATTERNS.some((pattern) => pattern.test(text));
}
