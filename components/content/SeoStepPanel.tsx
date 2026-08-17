"use client";

import { Button } from "@/components/ui/Button";
import { MarkdownContent } from "@/components/ui/MarkdownContent";
import { SeoPackageMetrics } from "@/components/content/SeoPackageMetrics";
import {
  StepProgressLoader,
  useStepProgress,
} from "@/components/content/StepProgressLoader";
import { Sparkles, Target } from "lucide-react";
import type { SEOOptimizedResult } from "@/types";

const SEO_MESSAGES = [
  "Analyzing heading structure...",
  "Optimizing meta tags...",
  "Checking keyword density...",
  "Building FAQ section...",
  "Generating schema markup...",
];

interface SeoStepPanelProps {
  sourceContent: string;
  seoPackage?: SEOOptimizedResult;
  seoOptimizing: boolean;
  seoWarning?: string;
  primaryKeyword?: string;
  onRunSeo: () => void;
  onSeoChange?: (pkg: SEOOptimizedResult) => void;
}

export function SeoStepPanel({
  sourceContent,
  seoPackage,
  seoOptimizing,
  seoWarning,
  primaryKeyword,
  onRunSeo,
  onSeoChange,
}: SeoStepPanelProps) {
  const { progress, statusMessage, showLoader, finishing } = useStepProgress(
    seoOptimizing,
    !seoOptimizing && !!seoPackage,
    SEO_MESSAGES
  );

  const showResult = !!seoPackage && !showLoader;
  const previewContent = seoPackage?.article || sourceContent;

  return (
    <div className="space-y-5">
      <div className="flex items-start gap-4">
        <div className="w-12 h-12 rounded-xl bg-accent/15 flex items-center justify-center shrink-0">
          <Target className="w-6 h-6 text-accent" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-heading text-xl text-text-primary">Claude SEO</h3>
          <p className="text-sm text-text-muted mt-1">
            Claude optimizes your keyword-rich article into a Google-ready package
            with meta tags, FAQ, and schema.
          </p>
        </div>
      </div>

      {seoWarning && (
        <div className="rounded-card border border-warning/40 bg-warning/10 px-4 py-3 text-sm text-warning">
          {seoWarning}
        </div>
      )}

      {primaryKeyword && !showResult && (
        <p className="text-xs text-text-muted">
          Primary keyword:{" "}
          <span className="text-primary font-medium">{primaryKeyword}</span>
        </p>
      )}

      {showResult && seoPackage ? (
        <div className="flex flex-col rounded-card border border-border bg-surface-2 overflow-hidden min-h-[420px] w-full">
          <div className="px-4 py-3 border-b border-border bg-surface/80">
            <p className="text-xs font-medium text-text-muted uppercase tracking-wider">
              SEO package preview
            </p>
          </div>
          <div className="flex-1 p-4 sm:p-6 overflow-y-auto scrollbar-thin max-h-[70vh]">
            <SeoPackageMetrics
              seoPackage={seoPackage}
              editable={!!onSeoChange}
              onChange={onSeoChange}
            />
            <div className="pt-4 border-t border-border">
              <p className="text-[10px] text-text-muted uppercase tracking-wider mb-3">
                Optimized article
              </p>
              <MarkdownContent content={previewContent} className="text-sm" />
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 min-h-[360px]">
          <div className="flex flex-col rounded-card border border-border bg-surface-2 overflow-hidden min-h-[320px] lg:min-h-[360px]">
            <div className="px-4 py-3 border-b border-border bg-surface/80">
              <p className="text-xs font-medium text-text-muted uppercase tracking-wider">
                Keyword-optimized article
              </p>
            </div>
            <div className="flex-1 p-4 overflow-y-auto scrollbar-thin max-h-[50vh]">
              {sourceContent ? (
                <MarkdownContent content={sourceContent} className="text-sm" />
              ) : (
                <p className="text-sm text-text-muted text-center py-12">
                  Complete the Keywords step first
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-col rounded-card border border-border bg-surface-2 overflow-hidden min-h-[320px] lg:min-h-[360px]">
            <div className="px-4 py-3 border-b border-border bg-surface/80">
              <p className="text-xs font-medium text-text-muted uppercase tracking-wider">
                {showLoader ? "Processing" : "Ready"}
              </p>
            </div>
            <div className="flex-1 flex flex-col items-stretch p-6 overflow-y-auto min-h-[280px]">
              {showLoader ? (
                <StepProgressLoader
                  percent={progress}
                  message={statusMessage}
                  finishing={finishing}
                  align="top"
                />
              ) : (
                <div className="flex flex-col items-center justify-start gap-3 text-center pt-4 px-4 w-full">
                  <Sparkles className="w-10 h-10 text-text-muted" />
                  <p className="text-sm text-text-muted max-w-[280px]">
                    Run SEO to generate title, meta description, FAQ & schema
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {!showResult && (
        <Button
          onClick={onRunSeo}
          size="lg"
          fullWidth
          loading={seoOptimizing}
          disabled={!sourceContent || seoOptimizing}
        >
          <Sparkles className="w-4 h-4" /> Run SEO
        </Button>
      )}

      {showResult && (
        <p className="text-xs text-accent font-medium text-center">
          ✓ SEO ready — review metrics above, then click Next to humanize
        </p>
      )}
    </div>
  );
}
