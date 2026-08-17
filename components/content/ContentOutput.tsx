"use client";

import { MarkdownContent } from "@/components/ui/MarkdownContent";
import { Badge } from "@/components/ui/Badge";
import { WordCountBadge } from "./WordCountBadge";
import { ContentControls } from "./ContentControls";
import { countWords, estimateReadingTime } from "@/lib/utils";
import type { ContentStatus } from "@/types";

interface ContentOutputProps {
  content: string;
  status: ContentStatus;
  activeTab: "original" | "humanized" | "optimized";
  onTabChange: (tab: "original" | "humanized" | "optimized") => void;
  originalContent?: string;
  humanizedContent?: string;
  optimizedContent?: string;
  contentId?: string;
  onSave?: () => void;
  saving?: boolean;
  onHumanize?: () => void;
  humanizing?: boolean;
  showHumanize?: boolean;
}

const statusVariant: Record<ContentStatus, "default" | "warning" | "success"> = {
  draft: "default",
  humanized: "warning",
  optimized: "success",
  seo_ready: "success",
};

export function ContentOutput({
  content,
  status,
  activeTab,
  onTabChange,
  originalContent,
  humanizedContent,
  optimizedContent,
  contentId,
  onSave,
  saving,
  onHumanize,
  humanizing,
  showHumanize,
}: ContentOutputProps) {
  const wordCount = countWords(content);
  const charCount = content.length;

  const tabs = [
    { key: "original" as const, label: "Original", available: !!originalContent },
    { key: "humanized" as const, label: "Humanized", available: !!humanizedContent },
    { key: "optimized" as const, label: "Optimized", available: !!optimizedContent },
  ];

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <Badge variant={statusVariant[status]}>{status.toUpperCase()}</Badge>
          <WordCountBadge count={wordCount} />
        </div>
        <ContentControls
          content={content}
          contentId={contentId}
          onSave={onSave}
          saving={saving}
          onHumanize={onHumanize}
          humanizing={humanizing}
          showHumanize={showHumanize}
        />
      </div>

      {(humanizedContent || optimizedContent) && (
        <div className="flex gap-1 mb-4 bg-surface-2 p-1 rounded-input">
          {tabs
            .filter((t) => t.available)
            .map((tab) => (
              <button
                key={tab.key}
                onClick={() => onTabChange(tab.key)}
                className={`flex-1 px-3 py-1.5 text-sm rounded-button transition-all ${
                  activeTab === tab.key
                    ? "bg-primary text-white"
                    : "text-text-secondary hover:text-text-primary"
                }`}
              >
                {tab.label}
              </button>
            ))}
        </div>
      )}

      {activeTab === "humanized" && content && (
        <p className="text-[11px] text-warning mb-3 px-1 leading-relaxed">
          Copyleaks tip: use <strong>Copy plain</strong> (no # headings). WriteHuman
          API rewrites text but may still show AI on Copyleaks — compare the same
          text on writehuman.ai dashboard; manual edits to 2–3 sentences help most.
        </p>
      )}

      <div className="flex-1 overflow-y-auto bg-surface-2 border border-border rounded-card p-5 min-h-[50vh]">
        {content ? (
          <MarkdownContent content={content} />
        ) : (
          <div className="flex items-center justify-center h-full text-text-muted">
            Generated content will appear here...
          </div>
        )}
      </div>

      {content && (
        <div className="flex items-center gap-4 mt-3 text-xs text-text-muted">
          <span>{charCount.toLocaleString()} characters</span>
          <span>{estimateReadingTime(wordCount)}</span>
        </div>
      )}
    </div>
  );
}
