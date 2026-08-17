"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp, Search, Target, MessageCircle } from "lucide-react";
import type { ResearchSummary } from "@/types/advanced-article";

interface ResearchSummaryPanelProps {
  summary?: ResearchSummary;
}

export function ResearchSummaryPanel({ summary }: ResearchSummaryPanelProps) {
  const [open, setOpen] = useState(true);

  if (!summary) return null;

  const hasContent =
    summary.keywordsTargeted.length > 0 ||
    summary.competitorGapsAddressed.length > 0 ||
    summary.queriesAnswered.length > 0;

  if (!hasContent) return null;

  return (
    <div className="border border-primary/20 rounded-card overflow-hidden bg-primary/5">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-4 py-3 text-sm font-medium text-text-primary"
      >
        <span className="flex items-center gap-2">
          <Search className="w-4 h-4 text-primary" />
          Research Summary
        </span>
        {open ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
      </button>

      {open && (
        <div className="px-4 pb-4 space-y-4 border-t border-primary/10">
          {summary.primaryKeyword && (
            <p className="text-xs text-text-secondary pt-3">
              Primary keyword:{" "}
              <span className="font-medium text-primary">{summary.primaryKeyword}</span>
            </p>
          )}

          {summary.keywordsTargeted.length > 0 && (
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-text-muted mb-2 flex items-center gap-1.5">
                <Target className="w-3 h-3" /> Keywords targeted
              </p>
              <div className="flex flex-wrap gap-1.5">
                {summary.keywordsTargeted.slice(0, 12).map((kw) => (
                  <span
                    key={kw}
                    className="text-[11px] px-2 py-0.5 rounded-full bg-surface border border-border text-text-secondary"
                  >
                    {kw}
                  </span>
                ))}
              </div>
            </div>
          )}

          {summary.competitorGapsAddressed.length > 0 && (
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-text-muted mb-2">
                Competitor gaps addressed
              </p>
              <ul className="space-y-1">
                {summary.competitorGapsAddressed.map((gap, i) => (
                  <li key={i} className="text-xs text-text-secondary flex gap-2">
                    <span className="text-accent shrink-0">✓</span>
                    {gap}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {summary.queriesAnswered.length > 0 && (
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-text-muted mb-2 flex items-center gap-1.5">
                <MessageCircle className="w-3 h-3" /> Queries answered
              </p>
              <ul className="space-y-1">
                {summary.queriesAnswered.slice(0, 8).map((q, i) => (
                  <li key={i} className="text-xs text-text-secondary">
                    {q}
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
