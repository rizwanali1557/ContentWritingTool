"use client";

import { Loader } from "@/components/ui/Loader";
import { formatVolume, getDifficultyLabel } from "@/lib/utils";
import type { KeywordData } from "@/types";
import { Check, Plus } from "lucide-react";

interface KeywordSuggestionsProps {
  suggestions: KeywordData[];
  loading?: boolean;
  seed?: string;
  emptyText?: string;
  /** Select mode — toggle selected list */
  selected?: string[];
  onToggle?: (keyword: string) => void;
  /** Insert mode — add keyword into content on click */
  onInsert?: (keyword: string) => void;
  contentText?: string;
}

export function KeywordSuggestions({
  suggestions,
  loading,
  seed,
  emptyText = "Paste or type content — keywords will appear here.",
  selected = [],
  onToggle,
  onInsert,
  contentText = "",
}: KeywordSuggestionsProps) {
  const isInsertMode = !!onInsert;

  if (loading) {
    return <Loader size="sm" text="Analyzing content for keywords..." />;
  }

  if (!suggestions.length) {
    return (
      <p className="text-xs text-text-muted text-center py-3">{emptyText}</p>
    );
  }

  return (
    <div className="space-y-2 max-h-[420px] overflow-y-auto scrollbar-thin pr-1">
      {seed && (
        <p className="text-[10px] text-text-muted px-1">
          Suggested from: <span className="text-primary">{seed}</span>
        </p>
      )}
      <p className="text-[11px] text-text-muted sticky top-0 bg-surface py-1 z-10">
        {isInsertMode
          ? "Click keyword — it will be added to your content"
          : "Click to select keyword"}
      </p>
      {suggestions.map((kw) => {
        const inContent =
          isInsertMode &&
          contentText.toLowerCase().includes(kw.keyword.toLowerCase());
        const isSelected = selected.includes(kw.keyword);
        const diff = getDifficultyLabel(kw.difficulty);

        return (
          <button
            key={kw.keyword}
            type="button"
            onClick={() =>
              isInsertMode ? onInsert!(kw.keyword) : onToggle?.(kw.keyword)
            }
            disabled={isInsertMode && inContent}
            className={`w-full text-left flex items-center justify-between gap-2 px-3 py-2 rounded-input border transition-all disabled:opacity-50 ${
              inContent || isSelected
                ? "bg-primary/15 border-primary/40 text-primary"
                : "bg-surface-2 border-border hover:border-primary/30 text-text-secondary hover:text-text-primary"
            }`}
          >
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium truncate">{kw.keyword}</p>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="text-[10px] text-text-muted">
                  Vol {formatVolume(kw.volume)}
                </span>
                <span className={`text-[10px] px-1 rounded ${diff.color}`}>
                  {diff.label}
                </span>
              </div>
            </div>
            {inContent || isSelected ? (
              <Check className="w-4 h-4 shrink-0 text-primary" />
            ) : (
              <Plus className="w-4 h-4 shrink-0 text-text-muted" />
            )}
          </button>
        );
      })}
    </div>
  );
}
