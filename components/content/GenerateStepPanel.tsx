"use client";

import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Select";
import { Badge } from "@/components/ui/Badge";
import { MarkdownContent } from "@/components/ui/MarkdownContent";
import {
  StepProgressLoader,
  useStepProgress,
} from "@/components/content/StepProgressLoader";
import { Sparkles, Search } from "lucide-react";
import type { ContentType, Tone } from "@/types";
import type { NicheClassification } from "@/types/niche";
import { ContentProfileCard } from "./ContentProfileCard";

const GENERATE_MESSAGES = [
  "Analyzing topic profile...",
  "Understanding your topic...",
  "Building article structure...",
  "Gathering current facts...",
  "Writing natural paragraphs...",
  "Crafting headings...",
  "Verifying claims against real sources...",
  "Almost done...",
];

const LENGTH_TABS: { key: ContentType; label: string; words: number }[] = [
  { key: "short", label: "SHORT", words: 500 },
  { key: "medium", label: "MEDIUM", words: 1200 },
  { key: "long", label: "LONG", words: 2500 },
  { key: "custom", label: "CUSTOM", words: 0 },
];

const WORD_PRESETS = [200, 500, 800, 1000, 1500, 2000, 3000];

const TONE_OPTIONS = [
  { value: "Professional", label: "Professional" },
  { value: "Casual", label: "Casual" },
  { value: "Informal", label: "Informal" },
  { value: "Persuasive", label: "Persuasive" },
  { value: "Educational", label: "Educational" },
  { value: "Creative", label: "Creative" },
  { value: "Technical", label: "Technical" },
];

const LANGUAGE_OPTIONS = [
  { value: "English", label: "English" },
  { value: "Urdu", label: "Urdu" },
  { value: "Arabic", label: "Arabic" },
  { value: "Spanish", label: "Spanish" },
  { value: "French", label: "French" },
  { value: "German", label: "German" },
];

interface GenerateStepPanelProps {
  topic: string;
  onTopicChange: (v: string) => void;
  contentType: ContentType;
  onContentTypeChange: (v: ContentType) => void;
  wordLimit: number;
  onWordLimitChange: (v: number) => void;
  tone: Tone;
  onToneChange: (v: Tone) => void;
  language: string;
  onLanguageChange: (v: string) => void;
  generating: boolean;
  classifying?: boolean;
  originalContent: string;
  nicheClassification?: NicheClassification;
  onAnalyzeTopic?: () => void;
  onClassificationChange?: (c: NicheClassification) => void;
  onGenerate: () => void;
  onRegenerate?: () => void;
}

export function GenerateStepPanel({
  topic,
  onTopicChange,
  contentType,
  onContentTypeChange,
  wordLimit,
  onWordLimitChange,
  tone,
  onToneChange,
  language,
  onLanguageChange,
  generating,
  classifying,
  originalContent,
  nicheClassification,
  onAnalyzeTopic,
  onClassificationChange,
  onGenerate,
  onRegenerate,
}: GenerateStepPanelProps) {
  const { progress, statusMessage, showLoader, finishing } = useStepProgress(
    generating || !!classifying,
    !generating && !classifying && !!originalContent,
    GENERATE_MESSAGES
  );

  const showResult = !!originalContent && !showLoader;
  const formDisabled = generating || classifying;
  const canGenerate = !!topic.trim() && !!nicheClassification && !formDisabled;

  return (
    <div className="space-y-5">
      <div className="flex items-start gap-4">
        <div className="w-12 h-12 rounded-xl bg-primary/15 flex items-center justify-center shrink-0">
          <Sparkles className="w-6 h-6 text-primary" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-heading text-xl text-text-primary">
            Generate Content
          </h3>
          <p className="text-sm text-text-muted mt-1">
            Enter your topic and settings. AI will write your first draft.
          </p>
        </div>
        {!showResult && !generating && (
          <Button
            onClick={onGenerate}
            size="lg"
            className="shrink-0"
            disabled={!topic.trim()}
          >
            <Sparkles className="w-4 h-4" /> Generate
          </Button>
        )}
      </div>

      {showResult ? (
        <div className="flex flex-col rounded-card border border-border bg-surface-2 overflow-hidden min-h-[420px] w-full">
          <div className="px-4 py-3 border-b border-border bg-surface/80">
            <p className="text-xs font-medium text-text-muted uppercase tracking-wider">
              Generated draft
            </p>
          </div>
          <div className="flex-1 p-6 overflow-y-auto scrollbar-thin max-h-[70vh]">
            <MarkdownContent content={originalContent} className="text-sm" />
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 min-h-[420px]">
          <div className="flex flex-col rounded-card border border-border bg-surface-2 overflow-hidden min-h-[360px] lg:min-h-[420px]">
            <div className="px-4 py-3 border-b border-border bg-surface/80">
              <p className="text-xs font-medium text-text-muted uppercase tracking-wider">
                Topic & settings
              </p>
            </div>
            <div
              className={`flex-1 p-4 space-y-5 overflow-y-auto scrollbar-thin ${formDisabled ? "opacity-70 pointer-events-none" : ""}`}
            >
              <div>
                <label className="text-sm font-medium text-text-primary mb-2 block">
                  Topic
                </label>
                <textarea
                  value={topic}
                  onChange={(e) => onTopicChange(e.target.value)}
                  placeholder="Enter your content topic..."
                  disabled={formDisabled}
                  className="w-full h-28 bg-surface border border-border rounded-input p-4 text-text-primary placeholder:text-text-muted resize-none focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm disabled:cursor-not-allowed"
                />
                {onAnalyzeTopic && !nicheClassification && topic.trim() && (
                  <Button
                    variant="secondary"
                    size="sm"
                    className="mt-2"
                    onClick={onAnalyzeTopic}
                    loading={classifying}
                    disabled={formDisabled}
                  >
                    <Search className="w-4 h-4" /> Analyze Topic
                  </Button>
                )}
              </div>

              {nicheClassification && onClassificationChange && (
                <ContentProfileCard
                  classification={nicheClassification}
                  onClassificationChange={onClassificationChange}
                  onConfirm={onGenerate}
                  loading={generating}
                />
              )}

              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-text-primary mb-2 block">
                    Content Length
                  </label>
                  <div className="grid grid-cols-2 gap-2 bg-surface p-2 rounded-input">
                    {LENGTH_TABS.map((tab) => (
                      <button
                        key={tab.key}
                        type="button"
                        disabled={formDisabled}
                        onClick={() => {
                          onContentTypeChange(tab.key);
                          if (tab.words) onWordLimitChange(tab.words);
                        }}
                        className={`px-3 py-2.5 text-xs font-medium rounded-button transition-all disabled:cursor-not-allowed ${
                          contentType === tab.key
                            ? "bg-primary text-white"
                            : "text-text-secondary hover:bg-surface-2"
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                  {contentType === "custom" && (
                    <input
                      type="number"
                      min={100}
                      max={5000}
                      value={wordLimit}
                      disabled={formDisabled}
                      onChange={(e) => onWordLimitChange(Number(e.target.value))}
                      className="w-full mt-2 bg-surface border border-border rounded-input px-3 py-2 text-sm"
                    />
                  )}
                  <div className="flex flex-wrap gap-1.5 mt-3">
                    {WORD_PRESETS.map((preset) => (
                      <Badge
                        key={preset}
                        variant={wordLimit === preset ? "primary" : "default"}
                        onClick={() => {
                          if (formDisabled) return;
                          onWordLimitChange(preset);
                          onContentTypeChange("custom");
                        }}
                      >
                        {preset}
                      </Badge>
                    ))}
                  </div>
                </div>

                <Select
                  label="Tone"
                  options={TONE_OPTIONS}
                  value={tone}
                  onChange={(e) => onToneChange(e.target.value as Tone)}
                />
                <Select
                  label="Language"
                  options={LANGUAGE_OPTIONS}
                  value={language}
                  onChange={(e) => onLanguageChange(e.target.value)}
                />
              </div>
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
                  <p className="text-sm text-text-muted max-w-[240px]">
                    Fill in your topic on the left, then generate your AI draft here
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {!showResult && (
        <Button
          onClick={nicheClassification ? onGenerate : onAnalyzeTopic}
          size="lg"
          fullWidth
          loading={generating || classifying}
          disabled={!topic.trim() || formDisabled}
        >
          <Sparkles className="w-4 h-4" />
          {nicheClassification ? "Generate Content" : "Analyze Topic First"}
        </Button>
      )}

      {showResult && (
        <>
          <p className="text-xs text-accent font-medium text-center">
            ✓ Draft ready — review above, then click Next
          </p>
          {onRegenerate && (
            <Button variant="secondary" onClick={onRegenerate} fullWidth>
              Generate Again
            </Button>
          )}
        </>
      )}
    </div>
  );
}
