"use client";

import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { format } from "date-fns";
import { Eye, Pencil, Trash2 } from "lucide-react";

interface ContentCardProps {
  id: string;
  title?: string;
  status: string;
  wordCount?: number;
  createdAt: string;
  source?: string;
  onDelete?: (id: string) => void;
  deleting?: boolean;
}

const statusVariant: Record<
  string,
  "default" | "success" | "warning" | "primary"
> = {
  draft: "default",
  humanized: "warning",
  optimized: "success",
  seo_ready: "success",
};

export function ContentCard({
  id,
  title,
  status,
  wordCount,
  createdAt,
  source,
  onDelete,
  deleting,
}: ContentCardProps) {
  return (
    <div className="flex items-center justify-between p-4 bg-surface-2 rounded-input border border-border hover:border-primary/30 transition-all">
      <div className="flex-1 min-w-0">
        <p className="text-text-primary font-medium truncate">
          {title || "Untitled Content"}
        </p>
        <div className="flex items-center gap-2 mt-1">
          <Badge variant={statusVariant[status] || "default"}>
            {status.toUpperCase()}
          </Badge>
          {source === "pro_advanced_article" && (
            <Badge variant="primary">PRO</Badge>
          )}
          {source === "advanced_article" && (
            <Badge variant="primary">RESEARCH</Badge>
          )}
          {wordCount && (
            <span className="text-text-muted text-xs">{wordCount} words</span>
          )}
          <span className="text-text-muted text-xs">
            {format(new Date(createdAt), "MMM d, yyyy")}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-1 ml-4 shrink-0">
        <Link href={`/content?id=${id}&mode=view`}>
          <Button
            variant="ghost"
            size="sm"
            title="View article"
            className="text-text-muted hover:text-primary"
          >
            <Eye className="w-4 h-4" />
          </Button>
        </Link>
        <Link href={`/content?id=${id}`}>
          <Button
            variant="ghost"
            size="sm"
            title="Edit article"
            className="text-blue-500 hover:text-blue-600"
          >
            <Pencil className="w-4 h-4" />
          </Button>
        </Link>
        {onDelete && (
          <Button
            variant="ghost"
            size="sm"
            title="Delete from history"
            onClick={() => onDelete(id)}
            loading={deleting}
            className="text-danger hover:text-danger"
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        )}
      </div>
    </div>
  );
}
