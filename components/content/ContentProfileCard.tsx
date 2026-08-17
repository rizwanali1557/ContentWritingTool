"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import {
  NICHE_LABELS,
  INTENT_LABELS,
  SCHEMA_LABELS,
  profileSummary,
} from "@/lib/niche-labels";
import type { NicheClassification } from "@/types/niche";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  ClipboardList,
  Pencil,
} from "lucide-react";

interface ContentProfileCardProps {
  classification: NicheClassification;
  onClassificationChange: (c: NicheClassification) => void;
  onConfirm: () => void;
  loading?: boolean;
}

const NICHE_OPTIONS = Object.entries(NICHE_LABELS) as [
  NicheClassification["niche"],
  string,
][];

export function ContentProfileCard({
  classification,
  onClassificationChange,
  onConfirm,
  loading,
}: ContentProfileCardProps) {
  const [editing, setEditing] = useState(false);

  return (
    <div className="border border-primary/25 rounded-card bg-primary/5 p-4 space-y-3">
      <div className="flex items-center gap-2">
        <ClipboardList className="w-4 h-4 text-primary" />
        <p className="text-sm font-medium text-text-primary">Content Profile</p>
      </div>

      {!editing ? (
        <>
          <div className="flex flex-wrap gap-2">
            <Badge variant="primary">
              {NICHE_LABELS[classification.niche]}
            </Badge>
            <Badge variant="default">
              {INTENT_LABELS[classification.searchIntent]}
            </Badge>
            <Badge variant="default">
              Schema: {SCHEMA_LABELS[classification.suggestedSchema]}
              {classification.suggestedSchema !== "Article" ? " + Article" : ""}
            </Badge>
          </div>

          <p className="text-xs text-text-secondary">{profileSummary(classification)}</p>
          <p className="text-[11px] text-text-muted italic">{classification.reasoning}</p>

          <div className="space-y-1">
            {classification.isYMYL && (
              <p className="text-xs text-warning flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                Sensitive topic — extra fact-checking + disclaimer will be applied
              </p>
            )}
            {classification.freshnessSensitive && (
              <p className="text-xs text-primary flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 shrink-0" />
                Freshness-sensitive — will verify current facts before writing
              </p>
            )}
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            <Button size="sm" onClick={onConfirm} loading={loading}>
              <CheckCircle2 className="w-4 h-4" /> Looks right — Generate
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setEditing(true)}
            >
              <Pencil className="w-4 h-4" /> Change classification
            </Button>
          </div>
        </>
      ) : (
        <div className="space-y-3">
          <div>
            <label className="text-xs text-text-muted">Niche</label>
            <select
              value={classification.niche}
              onChange={(e) =>
                onClassificationChange({
                  ...classification,
                  niche: e.target.value as NicheClassification["niche"],
                })
              }
              className="w-full mt-1 bg-surface border border-border rounded-input px-3 py-2 text-sm"
            >
              {NICHE_OPTIONS.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <label className="flex items-center gap-2 text-xs text-text-secondary">
            <input
              type="checkbox"
              checked={classification.isYMYL}
              onChange={(e) =>
                onClassificationChange({
                  ...classification,
                  isYMYL: e.target.checked,
                })
              }
            />
            YMYL (sensitive topic)
          </label>
          <label className="flex items-center gap-2 text-xs text-text-secondary">
            <input
              type="checkbox"
              checked={classification.freshnessSensitive}
              onChange={(e) =>
                onClassificationChange({
                  ...classification,
                  freshnessSensitive: e.target.checked,
                })
              }
            />
            Freshness-sensitive
          </label>
          <Button size="sm" onClick={() => setEditing(false)}>
            Done editing
          </Button>
        </div>
      )}
    </div>
  );
}
