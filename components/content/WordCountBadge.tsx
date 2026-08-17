"use client";

import { FileText } from "lucide-react";

export function WordCountBadge({ count }: { count: number }) {
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-surface-2 border border-border rounded-full text-xs text-text-secondary">
      <FileText className="w-3 h-3" />
      {count.toLocaleString()} words
    </span>
  );
}
