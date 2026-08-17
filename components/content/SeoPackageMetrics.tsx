"use client";

import { useState, type ReactNode } from "react";
import {
  analyzeKeywordPlacement,
  getCharCounterState,
  getDensityStatus,
  getSeoHealthIssues,
  METRIC_TOOLTIPS,
} from "@/lib/seo-metrics";
import { ChevronDown, ChevronUp, Info } from "lucide-react";
import type { SEOOptimizedResult } from "@/types";

function InfoTip({ text }: { text: string }) {
  const [open, setOpen] = useState(false);

  return (
    <span className="relative inline-flex align-middle ml-1">
      <button
        type="button"
        className="text-text-muted hover:text-primary transition-colors"
        aria-label="More info"
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onClick={() => setOpen((v) => !v)}
      >
        <Info className="w-3.5 h-3.5" />
      </button>
      {open && (
        <span
          role="tooltip"
          className="absolute z-50 bottom-full left-1/2 -translate-x-1/2 mb-2 w-56 sm:w-64 p-2.5 text-[11px] leading-relaxed text-text-secondary bg-surface border border-border rounded-card shadow-lg pointer-events-none"
        >
          {text}
        </span>
      )}
    </span>
  );
}

function MetricLabel({
  children,
  tooltip,
}: {
  children: ReactNode;
  tooltip: string;
}) {
  return (
    <span className="inline-flex items-center text-[10px] text-text-muted uppercase tracking-wider font-medium">
      {children}
      <InfoTip text={tooltip} />
    </span>
  );
}

function ExpandableSection({
  title,
  tooltip,
  count,
  defaultOpen = false,
  children,
}: {
  title: string;
  tooltip: string;
  count: number;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="border border-border rounded-card overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between gap-2 px-3 py-2.5 bg-surface-2 hover:bg-surface text-left text-sm"
      >
        <span className="flex items-center text-text-primary font-medium">
          {title}: {count}
          <InfoTip text={tooltip} />
        </span>
        {open ? (
          <ChevronUp className="w-4 h-4 text-text-muted shrink-0" />
        ) : (
          <ChevronDown className="w-4 h-4 text-text-muted shrink-0" />
        )}
      </button>
      {open && <div className="p-3 bg-surface border-t border-border space-y-2">{children}</div>}
    </div>
  );
}

function DensityBadge({ seoPackage }: { seoPackage: SEOOptimizedResult }) {
  const [showBreakdown, setShowBreakdown] = useState(false);
  const density = seoPackage.keywordDensity;
  const status = getDensityStatus(density);
  const placement = analyzeKeywordPlacement(
    seoPackage.article,
    seoPackage.seoTitle,
    seoPackage.primaryKeyword
  );

  return (
    <div className="relative">
      <button
        type="button"
        className={`text-xs px-2.5 py-1 rounded-full border ${status.className}`}
        onMouseEnter={() => setShowBreakdown(true)}
        onMouseLeave={() => setShowBreakdown(false)}
        onFocus={() => setShowBreakdown(true)}
        onBlur={() => setShowBreakdown(false)}
      >
        Density: {density}% ({status.label}) — for &quot;{seoPackage.primaryKeyword}&quot;
      </button>
      {showBreakdown && (
        <div className="absolute z-40 left-0 top-full mt-1 w-64 p-2.5 text-[11px] bg-surface border border-border rounded-card shadow-lg text-text-secondary">
          <p className="font-medium text-text-primary mb-1">Keyword breakdown</p>
          <p>Appears {placement.count} time{placement.count !== 1 ? "s" : ""} in article</p>
          <ul className="mt-1 space-y-0.5">
            <li>{placement.inTitle ? "✓" : "✗"} In SEO title</li>
            <li>{placement.inFirstPara ? "✓" : "✗"} In first paragraph</li>
            <li>
              {placement.headingCount > 0 ? "✓" : "✗"} In {placement.headingCount} heading
              {placement.headingCount !== 1 ? "s" : ""}
            </li>
          </ul>
        </div>
      )}
    </div>
  );
}

function SeoHealthBanner({ issues }: { issues: string[] }) {
  const ready = issues.length === 0;

  return (
    <div
      className={`rounded-card border px-4 py-3 ${
        ready
          ? "border-accent/40 bg-accent/10"
          : "border-warning/40 bg-warning/10"
      }`}
    >
      <p
        className={`text-sm font-medium ${ready ? "text-accent" : "text-warning"}`}
      >
        {ready ? "✅ SEO Ready (all checks passed)" : `⚠️ Needs Attention (${issues.length} issue${issues.length !== 1 ? "s" : ""} found)`}
      </p>
      {!ready && (
        <ul className="mt-2 space-y-1 text-xs text-text-secondary list-disc list-inside">
          {issues.map((issue) => (
            <li key={issue}>{issue}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

interface SeoPackageMetricsProps {
  seoPackage: SEOOptimizedResult;
  editable?: boolean;
  onChange?: (pkg: SEOOptimizedResult) => void;
}

export function SeoPackageMetrics({
  seoPackage,
  editable = false,
  onChange,
}: SeoPackageMetricsProps) {
  const issues = getSeoHealthIssues(seoPackage);

  const update = (patch: Partial<SEOOptimizedResult>) => {
    onChange?.({ ...seoPackage, ...patch });
  };

  const titleCounter = getCharCounterState(seoPackage.seoTitle.length, 50, 60);
  const metaCounter = getCharCounterState(
    seoPackage.metaDescription.length,
    150,
    160
  );

  return (
    <div className="space-y-4 mb-5 pb-5 border-b border-border">
      <SeoHealthBanner issues={issues} />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
        <div>
          <MetricLabel tooltip={METRIC_TOOLTIPS.seoTitle}>SEO Title</MetricLabel>
          {editable ? (
            <>
              <input
                value={seoPackage.seoTitle}
                onChange={(e) => update({ seoTitle: e.target.value })}
                className="w-full mt-1 bg-surface border border-border rounded-input px-3 py-2 text-sm text-text-primary"
              />
              <p className={`text-[10px] mt-1 ${titleCounter.className}`}>
                {titleCounter.message}
              </p>
            </>
          ) : (
            <p className="text-text-primary font-medium mt-1">{seoPackage.seoTitle}</p>
          )}
          {!editable && (
            <p className={`text-[10px] mt-1 ${titleCounter.className}`}>
              {titleCounter.message}
            </p>
          )}
        </div>

        <div>
          <MetricLabel tooltip={METRIC_TOOLTIPS.urlSlug}>URL Slug</MetricLabel>
          {editable ? (
            <input
              value={seoPackage.urlSlug}
              onChange={(e) => update({ urlSlug: e.target.value })}
              className="w-full mt-1 bg-surface border border-border rounded-input px-3 py-2 text-sm text-accent"
            />
          ) : (
            <p className="text-accent mt-1">{seoPackage.urlSlug}</p>
          )}
        </div>

        <div className="md:col-span-2">
          <MetricLabel tooltip={METRIC_TOOLTIPS.metaDescription}>
            Meta Description
          </MetricLabel>
          {editable ? (
            <>
              <textarea
                value={seoPackage.metaDescription}
                onChange={(e) => update({ metaDescription: e.target.value })}
                rows={3}
                className="w-full mt-1 bg-surface border border-border rounded-input px-3 py-2 text-sm text-text-secondary resize-none"
              />
              <p className={`text-[10px] mt-1 ${metaCounter.className}`}>
                {metaCounter.message}
              </p>
            </>
          ) : (
            <p className="text-text-secondary mt-1">{seoPackage.metaDescription}</p>
          )}
          {!editable && (
            <p className={`text-[10px] mt-1 ${metaCounter.className}`}>
              {metaCounter.message}
            </p>
          )}
        </div>
      </div>

      <div>
        <MetricLabel tooltip={METRIC_TOOLTIPS.keywordDensity}>
          Keyword Density
        </MetricLabel>
        <div className="mt-1.5">
          <DensityBadge seoPackage={seoPackage} />
        </div>
      </div>

      <div className="space-y-2">
        <ExpandableSection
          title="FAQ"
          tooltip={METRIC_TOOLTIPS.faq}
          count={seoPackage.faq.length}
        >
          {seoPackage.faq.length === 0 ? (
            <p className="text-xs text-text-muted italic">No FAQ items generated.</p>
          ) : (
            seoPackage.faq.map((item, i) => (
              <div
                key={i}
                className="bg-surface-2 border border-border rounded-input p-2.5 space-y-1.5"
              >
                {editable ? (
                  <>
                    <input
                      value={item.question}
                      onChange={(e) => {
                        const faq = [...seoPackage.faq];
                        faq[i] = { ...faq[i], question: e.target.value };
                        update({ faq });
                      }}
                      className="w-full bg-surface border border-border rounded-input px-2 py-1.5 text-xs font-medium"
                    />
                    <textarea
                      value={item.answer}
                      onChange={(e) => {
                        const faq = [...seoPackage.faq];
                        faq[i] = { ...faq[i], answer: e.target.value };
                        update({ faq });
                      }}
                      rows={2}
                      className="w-full bg-surface border border-border rounded-input px-2 py-1.5 text-xs resize-none"
                    />
                  </>
                ) : (
                  <>
                    <p className="text-xs font-medium text-text-primary">
                      Q: {item.question}
                    </p>
                    <p className="text-xs text-text-secondary">{item.answer}</p>
                  </>
                )}
              </div>
            ))
          )}
        </ExpandableSection>

        <ExpandableSection
          title="Internal links"
          tooltip={METRIC_TOOLTIPS.internalLinks}
          count={seoPackage.internalLinkSuggestions.length}
        >
          {seoPackage.internalLinkSuggestions.length === 0 ? (
            <p className="text-xs text-text-muted italic">No suggestions generated.</p>
          ) : (
            seoPackage.internalLinkSuggestions.map((link, i) => (
              <div
                key={i}
                className="text-xs text-text-secondary bg-surface-2 border border-border rounded-input p-2.5"
              >
                {editable ? (
                  <div className="space-y-1.5">
                    <input
                      value={link.anchorText}
                      onChange={(e) => {
                        const internalLinkSuggestions = [
                          ...seoPackage.internalLinkSuggestions,
                        ];
                        internalLinkSuggestions[i] = {
                          ...internalLinkSuggestions[i],
                          anchorText: e.target.value,
                        };
                        update({ internalLinkSuggestions });
                      }}
                      className="w-full bg-surface border border-border rounded-input px-2 py-1 text-xs"
                      placeholder="Anchor text"
                    />
                    <input
                      value={link.suggestedTopic}
                      onChange={(e) => {
                        const internalLinkSuggestions = [
                          ...seoPackage.internalLinkSuggestions,
                        ];
                        internalLinkSuggestions[i] = {
                          ...internalLinkSuggestions[i],
                          suggestedTopic: e.target.value,
                        };
                        update({ internalLinkSuggestions });
                      }}
                      className="w-full bg-surface border border-border rounded-input px-2 py-1 text-xs"
                      placeholder="Suggested topic"
                    />
                  </div>
                ) : (
                  <>
                    <span className="text-primary font-medium">{link.anchorText}</span>
                    <span className="text-text-muted"> → {link.suggestedTopic}</span>
                  </>
                )}
              </div>
            ))
          )}
        </ExpandableSection>

        <ExpandableSection
          title="Image alt texts"
          tooltip={METRIC_TOOLTIPS.imageAlt}
          count={seoPackage.imageAltTextSuggestions.length}
        >
          {seoPackage.imageAltTextSuggestions.length === 0 ? (
            <p className="text-xs text-text-muted italic">No suggestions generated.</p>
          ) : (
            seoPackage.imageAltTextSuggestions.map((img, i) => (
              <div
                key={i}
                className="text-xs bg-surface-2 border border-border rounded-input p-2.5"
              >
                {editable ? (
                  <div className="space-y-1.5">
                    <input
                      value={img.placement}
                      onChange={(e) => {
                        const imageAltTextSuggestions = [
                          ...seoPackage.imageAltTextSuggestions,
                        ];
                        imageAltTextSuggestions[i] = {
                          ...imageAltTextSuggestions[i],
                          placement: e.target.value,
                        };
                        update({ imageAltTextSuggestions });
                      }}
                      className="w-full bg-surface border border-border rounded-input px-2 py-1 text-xs text-text-muted"
                      placeholder="Placement"
                    />
                    <input
                      value={img.altText}
                      onChange={(e) => {
                        const imageAltTextSuggestions = [
                          ...seoPackage.imageAltTextSuggestions,
                        ];
                        imageAltTextSuggestions[i] = {
                          ...imageAltTextSuggestions[i],
                          altText: e.target.value,
                        };
                        update({ imageAltTextSuggestions });
                      }}
                      className="w-full bg-surface border border-border rounded-input px-2 py-1 text-xs"
                      placeholder="Alt text"
                    />
                  </div>
                ) : (
                  <>
                    <p className="text-text-muted">{img.placement}</p>
                    <p className="text-text-secondary mt-0.5">{img.altText}</p>
                  </>
                )}
              </div>
            ))
          )}
        </ExpandableSection>
      </div>
    </div>
  );
}
