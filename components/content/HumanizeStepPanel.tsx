"use client";

import { Button } from "@/components/ui/Button";
import { MarkdownContent } from "@/components/ui/MarkdownContent";
import {
  StepProgressLoader,
  useStepProgress,
} from "@/components/content/StepProgressLoader";
import { Bot, Copy, Sparkles } from "lucide-react";

const STATUS_MESSAGES = [
  "Reading every word...",
  "Analyzing sentence flow...",
  "Rewriting naturally...",
  "Polishing tone...",
  "Almost done...",
];

interface HumanizeStepPanelProps {
  originalContent: string;
  humanizedContent: string;
  humanizing: boolean;
  humanizeWarning?: string;
  sourceLabel?: string;
  onHumanize: () => void;
  onCopyHumanized: (text: string) => void;
}

export function HumanizeStepPanel({
  originalContent,
  humanizedContent,
  humanizing,
  humanizeWarning,
  sourceLabel = "SEO optimized article",
  onHumanize,
  onCopyHumanized,
}: HumanizeStepPanelProps) {
  const { progress, statusMessage, showLoader, finishing } = useStepProgress(
    humanizing,
    !humanizing && !!humanizedContent,
    STATUS_MESSAGES
  );

  const showResult = !!humanizedContent && !showLoader;

  return (
    <div className="space-y-5">
      <div className="flex items-start gap-4">
        <div className="w-12 h-12 rounded-xl bg-primary/15 flex items-center justify-center shrink-0">
          <Bot className="w-6 h-6 text-primary" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-heading text-xl text-text-primary">
            Humanize Content
          </h3>
          <p className="text-sm text-text-muted mt-1">
            WriteHuman rewrites your SEO article so it reads naturally human.
          </p>
        </div>
        {!humanizedContent && !humanizing && (
          <Button onClick={onHumanize} size="lg" className="shrink-0">
            <Sparkles className="w-4 h-4" /> Humanize
          </Button>
        )}
      </div>

      {humanizeWarning && (
        <div className="rounded-card border border-warning/40 bg-warning/10 px-4 py-3 text-sm text-warning">
          {humanizeWarning}
        </div>
      )}

      {showResult ? (
        <div className="flex flex-col rounded-card border border-border bg-surface-2 overflow-hidden min-h-[420px] w-full">
          <div className="px-4 py-3 border-b border-border bg-surface/80 flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-text-muted uppercase tracking-wider">
              Humanized output
            </p>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => onCopyHumanized(humanizedContent)}
            >
              <Copy className="w-4 h-4" /> Copy
            </Button>
          </div>
          <div className="flex-1 p-6 overflow-y-auto scrollbar-thin max-h-[70vh]">
            <MarkdownContent content={humanizedContent} className="text-sm" />
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 min-h-[420px]">
          <div className="flex flex-col rounded-card border border-border bg-surface-2 overflow-hidden min-h-[360px] lg:min-h-[420px]">
            <div className="px-4 py-3 border-b border-border bg-surface/80">
              <p className="text-xs font-medium text-text-muted uppercase tracking-wider">
                {sourceLabel}
              </p>
            </div>
            <div className="flex-1 p-4 overflow-y-auto scrollbar-thin max-h-[480px] lg:max-h-none">
              {originalContent ? (
                <MarkdownContent content={originalContent} className="text-sm" />
              ) : (
                <p className="text-sm text-text-muted text-center py-12">
                  Complete the SEO step first
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-col rounded-card border border-border bg-surface-2 overflow-hidden min-h-[360px] lg:min-h-[420px]">
            <div className="px-4 py-3 border-b border-border bg-surface/80">
              <p className="text-xs font-medium text-text-muted uppercase tracking-wider">
                Processing
              </p>
            </div>

            <div className="flex-1 flex flex-col items-stretch p-6 overflow-y-auto min-h-[320px]">
              {showLoader && (
                <StepProgressLoader
                  percent={progress}
                  message={statusMessage}
                  finishing={finishing}
                  align="top"
                />
              )}

              {!showLoader && !showResult && (
                <div className="flex flex-col items-center justify-start gap-4 text-center pt-4 pb-8 px-4 w-full">
                  <div className="w-16 h-16 rounded-full border-2 border-dashed border-border flex items-center justify-center">
                    <Sparkles className="w-7 h-7 text-text-muted" />
                  </div>
                  <p className="text-sm text-text-muted max-w-[220px]">
                    Click Humanize to rewrite your SEO article on the right
                  </p>
                  {originalContent && (
                    <Button onClick={onHumanize} size="lg">
                      <Sparkles className="w-4 h-4" /> Humanize AI Text
                    </Button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {showResult && (
        <p className="text-xs text-accent font-medium text-center">
          ✓ Humanized — review below, then click Next
        </p>
      )}
    </div>
  );
}
