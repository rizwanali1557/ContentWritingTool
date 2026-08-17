import type { KeywordData } from "@/types";

export type AdvancedArticleStep =
  | "brainstorm"
  | "keywords"
  | "query-mapping"
  | "competitor"
  | "outline"
  | "write"
  | "humanize";

export type AdvancedSessionStatus =
  | "in_progress"
  | "pipeline"
  | "completed"
  | "failed";

export type KeywordResearchSource = "ai" | "research";

export interface ClaudeConversationMessage {
  role: "user" | "assistant";
  content: string;
}

export interface AdvancedStepOutputs {
  step1?: { brainstorm: string };
  step2?: {
    keywords: KeywordData[];
    primaryKeyword: string;
    source: KeywordResearchSource;
  };
  step3?: { queryMapping: string };
  step4?: { competitorReview: string; gaps: string[] };
  step5?: { sectionPlan: string };
  step6?: { outline: string; wordCount: number };
  step7?: { article: string };
  finalArticleDraft?: string;
}

export interface ResearchSummary {
  primaryKeyword: string;
  keywordsTargeted: string[];
  competitorGapsAddressed: string[];
  queriesAnswered: string[];
}

export interface ProResearchResultItem {
  title: string;
  url: string;
  snippet: string;
}

export interface ProResearchResult {
  topic: string;
  topResults: ProResearchResultItem[];
  peopleAlsoAsk: string[];
  suggestedSubheadings: string[];
  contentGaps: string[];
  citations: Array<{ title: string; url: string }>;
}

export interface AdvancedArticleSessionItem {
  _id: string;
  userId: string;
  topic: string;
  tone: string;
  language: string;
  wordCount: number;
  status: AdvancedSessionStatus;
  currentStep: number;
  messages: ClaudeConversationMessage[];
  stepOutputs: AdvancedStepOutputs;
  contentId?: string;
  tokensUsed: number;
  keywordSource: KeywordResearchSource;
  researchSummary?: ResearchSummary;
  pipelineError?: string;
  createdAt: string;
  updatedAt: string;
}

export const ADVANCED_WIZARD_STEPS: {
  key: AdvancedArticleStep;
  label: string;
  description: string;
}[] = [
  { key: "brainstorm", label: "Brainstorm", description: "Angles & ideas" },
  { key: "keywords", label: "Keywords", description: "Semantic keywords" },
  { key: "query-mapping", label: "Query Mapping", description: "Search intent" },
  { key: "competitor", label: "Competitor Review", description: "Content gaps" },
  { key: "outline", label: "Final Outline", description: "Approve outline" },
  { key: "write", label: "Write Article", description: "Research-backed draft" },
  { key: "humanize", label: "WriteHuman", description: "Humanize with WriteHuman" },
];

export const ADVANCED_WIZARD_STEP_COUNT = ADVANCED_WIZARD_STEPS.length;

export type ProArticleStep =
  | "brainstorm"
  | "keywords"
  | "query-mapping"
  | "competitor"
  | "outline"
  | "write"
  | "humanize";

/** Pro workflow: WriteHuman is the final step (7) */
export const PRO_WIZARD_STEPS: {
  key: ProArticleStep;
  label: string;
  description: string;
}[] = [
  { key: "brainstorm", label: "Brainstorm", description: "Angles & ideas" },
  { key: "keywords", label: "Keywords", description: "Semantic keywords" },
  { key: "query-mapping", label: "Query Mapping", description: "Search intent" },
  { key: "competitor", label: "Competitor Review", description: "Content gaps" },
  { key: "outline", label: "Final Outline", description: "Approve outline" },
  { key: "write", label: "Write Article", description: "Research-backed draft" },
  { key: "humanize", label: "WriteHuman", description: "Humanize with WriteHuman" },
];

export const PRO_WIZARD_STEP_COUNT = PRO_WIZARD_STEPS.length;

export function proStepLabel(step: number): string {
  return PRO_WIZARD_STEPS[step - 1]?.label ?? `Step ${step}`;
}
