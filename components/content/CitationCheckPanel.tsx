"use client";

import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  ShieldCheck,
} from "lucide-react";
import type { CitationCheckResult } from "@/types/citation";
import { appendSourcesSection } from "@/lib/citation-utils";

interface CitationCheckPanelProps {
  citationCheck?: CitationCheckResult;
  article: string;
  onArticleChange: (article: string) => void;
}

export function CitationCheckPanel({
  citationCheck,
  article,
  onArticleChange,
}: CitationCheckPanelProps) {
  const [open, setOpen] = useState(true);
  const [addSources, setAddSources] = useState(false);

  if (!citationCheck) return null;

  const {
    verifiedCitations,
    softenedClaims,
    flaggedForReview,
    skipped,
    skipReason,
    unavailable,
    warning,
  } = citationCheck;

  const hasData =
    verifiedCitations.length > 0 ||
    softenedClaims.length > 0 ||
    flaggedForReview.length > 0 ||
    unavailable ||
    skipped;

  if (!hasData) return null;

  const handleSourcesToggle = (checked: boolean) => {
    setAddSources(checked);
    if (checked) {
      onArticleChange(appendSourcesSection(article, verifiedCitations));
    }
  };

  return (
    <div
      className={`border rounded-card overflow-hidden ${
        flaggedForReview.length > 0
          ? "border-warning/40 bg-warning/5"
          : "border-border bg-surface-2"
      }`}
    >
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-4 py-3 text-sm font-medium text-text-primary"
      >
        <span className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-primary" />
          Citation Check
          {flaggedForReview.length > 0 && (
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-warning/20 text-warning">
              {flaggedForReview.length} need review
            </span>
          )}
        </span>
        {open ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
      </button>

      {open && (
        <div className="px-4 pb-4 space-y-4 border-t border-border/50">
          {unavailable && warning && (
            <p className="text-xs text-warning pt-3 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              {warning}
            </p>
          )}

          {skipped && skipReason === "no_claims" && (
            <p className="text-xs text-text-muted pt-3">
              No research citations detected — verification skipped.
            </p>
          )}

          {verifiedCitations.length > 0 && (
            <div className="pt-3">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-accent mb-2 flex items-center gap-1.5">
                <CheckCircle2 className="w-3 h-3" /> Verified Sources
              </p>
              <ul className="space-y-2">
                {verifiedCitations.map((item, i) => (
                  <li
                    key={i}
                    className="text-xs bg-surface border border-border rounded-input p-3"
                  >
                    <p className="text-text-primary font-medium">{item.claim}</p>
                    <p className="text-text-muted mt-1">{item.source}</p>
                    {item.url && (
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary inline-flex items-center gap-1 mt-1 hover:underline"
                      >
                        View source <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </li>
                ))}
              </ul>
              <label className="flex items-center gap-2 mt-3 text-xs text-text-secondary cursor-pointer">
                <input
                  type="checkbox"
                  checked={addSources}
                  onChange={(e) => handleSourcesToggle(e.target.checked)}
                  className="rounded border-border"
                />
                Add sources list to article
              </label>
            </div>
          )}

          {softenedClaims.length > 0 && (
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-text-muted mb-2">
                Automatically Softened Claims
              </p>
              <ul className="space-y-2">
                {softenedClaims.map((item, i) => (
                  <li
                    key={i}
                    className="text-xs bg-surface border border-border rounded-input p-3 space-y-1.5"
                  >
                    <p className="text-danger line-through">{item.originalClaim}</p>
                    <p className="text-accent">{item.revisedClaim}</p>
                    <p className="text-text-muted italic">{item.reason}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {flaggedForReview.length > 0 && (
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-warning mb-2 flex items-center gap-1.5">
                <AlertTriangle className="w-3 h-3" /> Needs Your Review
              </p>
              <ul className="space-y-2">
                {flaggedForReview.map((item, i) => (
                  <li
                    key={i}
                    className="text-xs bg-warning/10 border border-warning/30 rounded-input p-3"
                  >
                    <p className="text-text-primary font-medium">{item.claim}</p>
                    <p className="text-warning mt-1">{item.issue}</p>
                    {item.foundSource && (
                      <p className="text-text-muted mt-1">Found: {item.foundSource}</p>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function hasCitationReviewFlags(citationCheck?: CitationCheckResult): boolean {
  return (citationCheck?.flaggedForReview?.length ?? 0) > 0;
}

export function confirmCitationReviewProceed(
  citationCheck?: CitationCheckResult
): boolean {
  const count = citationCheck?.flaggedForReview?.length ?? 0;
  if (count === 0) return true;
  return window.confirm(
    `${count} claim${count !== 1 ? "s" : ""} need your review before publishing — continue anyway?`
  );
}
