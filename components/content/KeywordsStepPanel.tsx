"use client";

import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { MarkdownContent } from "@/components/ui/MarkdownContent";
import { KeywordSuggestions } from "@/components/content/KeywordSuggestions";
import {
  StepProgressLoader,
  useStepProgress,
} from "@/components/content/StepProgressLoader";
import { Search, Sparkles } from "lucide-react";
import type { KeywordData } from "@/types";

const KEYWORD_MESSAGES = [
  "Analyzing your article...",
  "Finding keyword ideas...",
  "Ranking best keywords...",
  "Inserting keywords naturally...",
  "Almost done...",
];

interface KeywordsStepPanelProps {
  sourceContent: string;
  optimizedContent: string;
  suggestions: KeywordData[];
  selectedKeywords: string[];
  keywordSeed?: string;
  optimizing: boolean;
  onOptimizeKeywords: () => void;
  onToggleKeyword: (keyword: string) => void;
}

export function KeywordsStepPanel({
  sourceContent,
  optimizedContent,
  suggestions,
  selectedKeywords,
  keywordSeed,
  optimizing,
  onOptimizeKeywords,
  onToggleKeyword,
}: KeywordsStepPanelProps) {
  const { progress, statusMessage, showLoader, finishing } = useStepProgress(
    optimizing,
    !optimizing && !!optimizedContent,
    KEYWORD_MESSAGES
  );

  const showResult = !!optimizedContent && !showLoader;
  const displayContent = optimizedContent || sourceContent;

  return (
    <div className="space-y-5">
      <div className="flex items-start gap-4">
        <div className="w-12 h-12 rounded-xl bg-accent/15 flex items-center justify-center shrink-0">
          <Search className="w-6 h-6 text-accent" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-heading text-xl text-text-primary">Keywords</h3>
          <p className="text-sm text-text-muted mt-1">
            Claude finds keywords and inserts them into your article. Added keywords
            appear on the right.
          </p>
        </div>
      </div>

      {showResult ? (
        <div className="flex flex-col rounded-card border border-border bg-surface-2 overflow-hidden min-h-[420px] w-full">
          <div className="px-4 py-3 border-b border-border bg-surface/80">
            <p className="text-xs font-medium text-text-muted uppercase tracking-wider">
              Keyword-optimized article
            </p>
          </div>
          <div className="flex-1 p-6 overflow-y-auto scrollbar-thin max-h-[70vh]">
            <MarkdownContent content={displayContent} className="text-sm" />
            {selectedKeywords.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-6 pt-4 border-t border-border">
                {selectedKeywords.map((kw) => (
                  <Badge key={kw} variant="primary">
                    {kw}
                  </Badge>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 min-h-[360px]">
          <div className="flex flex-col rounded-card border border-border bg-surface-2 overflow-hidden min-h-[320px] lg:min-h-[360px]">
            <div className="px-4 py-3 border-b border-border bg-surface/80">
              <p className="text-xs font-medium text-text-muted uppercase tracking-wider">
                Your content
              </p>
            </div>
            <div className="flex-1 p-4 overflow-y-auto scrollbar-thin max-h-[50vh]">
              {sourceContent ? (
                <MarkdownContent content={sourceContent} className="text-sm" />
              ) : (
                <p className="text-sm text-text-muted text-center py-12">
                  Generate content first
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-col rounded-card border border-border bg-surface-2 overflow-hidden min-h-[320px] lg:min-h-[360px]">
            <div className="px-4 py-3 border-b border-border bg-surface/80">
              <p className="text-xs font-medium text-text-muted uppercase tracking-wider">
                {showLoader ? "Processing" : "Keywords"}
              </p>
            </div>
            <div className="flex-1 flex flex-col p-4 overflow-y-auto min-h-[280px]">
              {showLoader ? (
                <StepProgressLoader
                  percent={progress}
                  message={statusMessage}
                  finishing={finishing}
                  align="top"
                />
              ) : suggestions.length > 0 || selectedKeywords.length > 0 ? (
                <KeywordSuggestions
                  suggestions={suggestions}
                  selected={selectedKeywords}
                  seed={keywordSeed}
                  onToggle={onToggleKeyword}
                  emptyText="Click Optimize Keywords below"
                />
              ) : (
                <div className="flex flex-col items-center justify-start gap-3 text-center pt-4 px-2 w-full">
                  <Sparkles className="w-10 h-10 text-text-muted" />
                  <p className="text-sm text-text-muted max-w-[260px]">
                    Keywords will appear here after you optimize
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {!showResult && (
        <Button
          onClick={onOptimizeKeywords}
          size="lg"
          fullWidth
          loading={optimizing}
          disabled={!sourceContent || optimizing}
        >
          <Sparkles className="w-4 h-4" /> Optimize Keywords
        </Button>
      )}

      {showResult && (
        <p className="text-xs text-accent font-medium text-center">
          ✓ Keywords added — review above, then click Next for SEO
        </p>
      )}
    </div>
  );
}
