"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { MarkdownContent } from "@/components/ui/MarkdownContent";
import {
  downloadSeoChecklist,
  downloadSeoHtml,
  downloadSeoMarkdown,
} from "@/lib/seo-export";
import { copyFormattedArticle } from "@/lib/copy-article";
import {
  CitationCheckPanel,
  confirmCitationReviewProceed,
} from "@/components/content/CitationCheckPanel";
import toast from "react-hot-toast";
import { CheckCircle2, ChevronDown, ChevronUp, Copy, Download, Link2, Image, AlertTriangle } from "lucide-react";
import type { SEOOptimizedResult } from "@/types";
import type { CitationCheckResult } from "@/types/citation";
import type { AuthorCredential, NicheClassification } from "@/types/niche";
import { NICHE_LABELS } from "@/lib/niche-labels";

function CharCounter({
  value,
  min,
  max,
  label,
}: {
  value: string;
  min: number;
  max: number;
  label: string;
}) {
  const len = value.length;
  const ok = len >= min && len <= max;
  return (
    <p className={`text-[10px] mt-1 ${ok ? "text-text-muted" : "text-warning"}`}>
      {label}: {len} chars {ok ? "" : `(target ${min}–${max})`}
    </p>
  );
}

function EmptySection({ message }: { message: string }) {
  return (
    <p className="text-xs text-text-muted italic py-2">{message}</p>
  );
}

interface FinishStepPanelProps {
  seoPackage?: SEOOptimizedResult;
  articleContent: string;
  citationCheck?: CitationCheckResult;
  nicheClassification?: NicheClassification;
  disclaimer?: string;
  onDisclaimerChange?: (text: string) => void;
  authorCredential?: AuthorCredential;
  onAuthorCredentialChange?: (cred: AuthorCredential) => void;
  onSeoChange: (pkg: SEOOptimizedResult) => void;
  onSave: () => void;
  saving?: boolean;
}

export function FinishStepPanel({
  seoPackage,
  articleContent,
  citationCheck,
  nicheClassification,
  disclaimer = "",
  onDisclaimerChange,
  authorCredential = { name: "", title: "" },
  onAuthorCredentialChange,
  onSeoChange,
  onSave,
  saving,
}: FinishStepPanelProps) {
  const [articleSchemaOpen, setArticleSchemaOpen] = useState(false);
  const [faqSchemaOpen, setFaqSchemaOpen] = useState(false);
  const [nicheSchemaOpen, setNicheSchemaOpen] = useState(false);
  const [copyingArticle, setCopyingArticle] = useState(false);

  const showYMYLCredentialWarning =
    nicheClassification?.isYMYL && !authorCredential.name.trim();

  const articlePreview = seoPackage?.article || articleContent;

  const handleCopyArticle = async (markdown: string) => {
    if (!confirmCitationReviewProceed(citationCheck)) return;
    setCopyingArticle(true);
    try {
      await copyFormattedArticle(markdown);
      toast.success("Article copied with formatting!");
    } catch {
      toast.error("Could not copy article");
    } finally {
      setCopyingArticle(false);
    }
  };

  const handleSave = () => {
    if (!confirmCitationReviewProceed(citationCheck)) return;
    onSave();
  };

  const guardedDownload = (fn: () => void) => {
    if (!confirmCitationReviewProceed(citationCheck)) return;
    fn();
  };

  if (!seoPackage) {
    return (
      <div className="space-y-4">
        <div className="flex items-start gap-4">
          <CheckCircle2 className="w-8 h-8 text-accent shrink-0" />
          <div>
            <h3 className="font-heading text-xl text-text-primary">Review & Export</h3>
            <p className="text-sm text-text-muted mt-1">
              SEO package was skipped. Showing latest content version.
            </p>
          </div>
        </div>
        <div className="bg-surface-2 border border-border rounded-card overflow-hidden">
          <div className="px-4 py-3 border-b border-border bg-surface/80 flex items-center justify-between gap-3">
            <p className="text-xs font-medium text-text-muted uppercase tracking-wider">
              Article preview
            </p>
            <Button
              variant="secondary"
              size="sm"
              loading={copyingArticle}
              onClick={() => handleCopyArticle(articleContent)}
            >
              <Copy className="w-4 h-4" /> Copy Article
            </Button>
          </div>
          <div className="p-4 max-h-[50vh] overflow-y-auto">
            <MarkdownContent content={articleContent} className="text-sm" />
          </div>
        </div>
        <CitationCheckPanel
          citationCheck={citationCheck}
          article={articleContent}
          onArticleChange={() => {}}
        />
        {disclaimer && onDisclaimerChange && (
          <div className="bg-warning/10 border border-warning/30 rounded-card p-4 space-y-2">
            <p className="text-xs font-medium text-warning flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5" /> Disclaimer (shown in article)
            </p>
            <textarea
              value={disclaimer}
              onChange={(e) => onDisclaimerChange(e.target.value)}
              rows={3}
              className="w-full bg-surface border border-border rounded-input px-3 py-2 text-sm resize-none"
            />
          </div>
        )}
        {showYMYLCredentialWarning && onAuthorCredentialChange && (
          <div className="bg-warning/10 border border-warning/40 rounded-card p-4 space-y-3">
            <p className="text-sm text-warning font-medium flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              This is a sensitive topic. Adding author credentials or a &quot;reviewed by&quot;
              byline significantly helps this content meet Google&apos;s trust guidelines.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                value={authorCredential.name}
                onChange={(e) =>
                  onAuthorCredentialChange({ ...authorCredential, name: e.target.value })
                }
                placeholder="Author / reviewer name"
                className="bg-surface border border-border rounded-input px-3 py-2 text-sm"
              />
              <input
                value={authorCredential.title}
                onChange={(e) =>
                  onAuthorCredentialChange({ ...authorCredential, title: e.target.value })
                }
                placeholder="Credentials (e.g. RD, CPA)"
                className="bg-surface border border-border rounded-input px-3 py-2 text-sm"
              />
            </div>
          </div>
        )}
        <Button onClick={handleSave} loading={saving} size="lg">
          <CheckCircle2 className="w-4 h-4" /> Save to History
        </Button>
      </div>
    );
  }

  const densityColor =
    seoPackage.keywordDensityFlag === "good"
      ? "bg-accent/20 text-accent"
      : "bg-warning/20 text-warning";

  const update = (patch: Partial<SEOOptimizedResult>) => {
    onSeoChange({ ...seoPackage, ...patch });
  };

  const copyText = async (text: string, label: string) => {
    await navigator.clipboard.writeText(text);
    toast.success(`${label} copied!`);
  };

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div className="flex items-start gap-4">
          <CheckCircle2 className="w-8 h-8 text-accent shrink-0" />
          <div>
            <h3 className="font-heading text-xl text-text-primary">Review & Export</h3>
            <p className="text-sm text-text-muted mt-1">
              Edit SEO fields, preview FAQ & schema, then export or save.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => guardedDownload(() => downloadSeoHtml(seoPackage))}
          >
            <Download className="w-4 h-4" /> HTML
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => guardedDownload(() => downloadSeoMarkdown(seoPackage))}
          >
            <Download className="w-4 h-4" /> Markdown
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => guardedDownload(() => downloadSeoChecklist(seoPackage))}
          >
            <Download className="w-4 h-4" /> SEO Checklist
          </Button>
        </div>
      </div>

      {nicheClassification && (
        <div className="flex flex-wrap items-center gap-2 text-xs text-text-muted">
          <Badge variant="default">{NICHE_LABELS[nicheClassification.niche]}</Badge>
          {nicheClassification.isYMYL && (
            <span className="text-warning flex items-center gap-1">
              <AlertTriangle className="w-3 h-3" /> YMYL topic
            </span>
          )}
        </div>
      )}

      {showYMYLCredentialWarning && onAuthorCredentialChange && (
        <div className="bg-warning/10 border border-warning/40 rounded-card p-4 space-y-3">
          <p className="text-sm text-warning font-medium flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            This is a sensitive topic. Adding author credentials or a &quot;reviewed by&quot;
            byline significantly helps this content meet Google&apos;s trust guidelines.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              value={authorCredential.name}
              onChange={(e) =>
                onAuthorCredentialChange({ ...authorCredential, name: e.target.value })
              }
              placeholder="Author / reviewer name"
              className="bg-surface border border-border rounded-input px-3 py-2 text-sm"
            />
            <input
              value={authorCredential.title}
              onChange={(e) =>
                onAuthorCredentialChange({ ...authorCredential, title: e.target.value })
              }
              placeholder="Credentials (e.g. Dr. Jane Smith, RD)"
              className="bg-surface border border-border rounded-input px-3 py-2 text-sm"
            />
          </div>
        </div>
      )}

      {disclaimer && onDisclaimerChange && (
        <div className="bg-warning/10 border border-warning/30 rounded-card p-4 space-y-2">
          <p className="text-xs font-medium text-warning flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5" /> Disclaimer callout (appended to article)
          </p>
          <textarea
            value={disclaimer}
            onChange={(e) => onDisclaimerChange(e.target.value)}
            rows={3}
            className="w-full bg-surface border border-border rounded-input px-3 py-2 text-sm resize-none"
          />
          <p className="text-[10px] text-text-muted">
            Rendered as a styled callout at the end of the article. Edit before export.
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <div className="xl:col-span-2 space-y-4">
          {/* Meta fields */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-medium text-text-primary">SEO Title</label>
              <input
                value={seoPackage.seoTitle}
                onChange={(e) => update({ seoTitle: e.target.value })}
                className="w-full mt-1 bg-surface-2 border border-border rounded-input px-3 py-2 text-sm"
              />
              <CharCounter value={seoPackage.seoTitle} min={50} max={60} label="Title length" />
            </div>
            <div>
              <label className="text-xs font-medium text-text-primary">URL Slug</label>
              <input
                value={seoPackage.urlSlug}
                onChange={(e) => update({ urlSlug: e.target.value })}
                className="w-full mt-1 bg-surface-2 border border-border rounded-input px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-text-primary">Meta Description</label>
            <textarea
              value={seoPackage.metaDescription}
              onChange={(e) => update({ metaDescription: e.target.value })}
              rows={3}
              className="w-full mt-1 bg-surface-2 border border-border rounded-input px-3 py-2 text-sm resize-none"
            />
            <CharCounter
              value={seoPackage.metaDescription}
              min={150}
              max={160}
              label="Meta length"
            />
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <Badge variant="primary">{seoPackage.primaryKeyword}</Badge>
            <span className={`text-xs px-2 py-1 rounded-full ${densityColor}`}>
              Keyword density: {seoPackage.keywordDensity}% ({seoPackage.keywordDensityFlag})
            </span>
          </div>

          <CitationCheckPanel
            citationCheck={citationCheck}
            article={articlePreview}
            onArticleChange={(article) => update({ article })}
          />

          {/* Live article preview */}
          <div className="bg-surface-2 border border-border rounded-card overflow-hidden">
            <div className="px-4 py-3 border-b border-border bg-surface/80 flex items-center justify-between gap-3">
              <p className="text-xs font-medium text-text-muted uppercase tracking-wider">
                Article preview
              </p>
              <Button
                variant="secondary"
                size="sm"
                loading={copyingArticle}
                onClick={() => handleCopyArticle(seoPackage.article)}
              >
                <Copy className="w-4 h-4" /> Copy Article
              </Button>
            </div>
            <div className="p-4 max-h-72 overflow-y-auto scrollbar-thin">
              <MarkdownContent content={seoPackage.article} className="text-sm" />
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-text-primary mb-2 block">
              Final article (Markdown, editable)
            </label>
            <textarea
              value={articlePreview}
              onChange={(e) => update({ article: e.target.value })}
              rows={10}
              className="w-full bg-surface-2 border border-border rounded-card p-4 text-sm font-mono resize-y min-h-[200px]"
            />
          </div>

          {/* FAQ */}
          <div className="bg-surface-2 border border-border rounded-card p-4">
            <p className="text-xs font-medium text-text-primary mb-3">
              FAQ ({seoPackage.faq.length} items)
            </p>
            {seoPackage.faq.length === 0 ? (
              <EmptySection message="No FAQ generated — run SEO optimization again." />
            ) : (
              <>
                <div className="space-y-3 mb-4">
                  {seoPackage.faq.map((item, i) => (
                    <div
                      key={i}
                      className="bg-surface border border-border rounded-input p-3 space-y-2"
                    >
                      <input
                        value={item.question}
                        onChange={(e) => {
                          const faq = [...seoPackage.faq];
                          faq[i] = { ...faq[i], question: e.target.value };
                          update({ faq });
                        }}
                        className="w-full bg-surface-2 border border-border rounded-input px-2 py-1.5 text-sm font-medium"
                        placeholder="Question"
                      />
                      <textarea
                        value={item.answer}
                        onChange={(e) => {
                          const faq = [...seoPackage.faq];
                          faq[i] = { ...faq[i], answer: e.target.value };
                          update({ faq });
                        }}
                        rows={2}
                        className="w-full bg-surface-2 border border-border rounded-input px-2 py-1.5 text-sm resize-none"
                        placeholder="Answer"
                      />
                    </div>
                  ))}
                </div>
                <div className="border-t border-border pt-3">
                  <p className="text-[10px] text-text-muted uppercase mb-2">FAQ preview</p>
                  <div className="space-y-3">
                    {seoPackage.faq.map((item, i) => (
                      <div key={`preview-${i}`}>
                        <p className="text-sm font-medium text-text-primary">
                          Q: {item.question}
                        </p>
                        <p className="text-sm text-text-secondary mt-1">{item.answer}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Schema markup */}
          <div className="space-y-2">
            <div className="border border-border rounded-card overflow-hidden">
              <button
                type="button"
                onClick={() => setArticleSchemaOpen(!articleSchemaOpen)}
                className="w-full flex items-center justify-between px-4 py-3 bg-surface-2 text-sm font-medium text-text-primary"
              >
                Article Schema (JSON-LD)
                {articleSchemaOpen ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </button>
              {articleSchemaOpen && (
                <div className="p-4 space-y-2 bg-surface">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      copyText(seoPackage.articleSchemaJsonLd, "Article schema")
                    }
                  >
                    <Copy className="w-4 h-4" /> Copy Article Schema
                  </Button>
                  <pre className="text-[10px] bg-surface-2 border border-border rounded-input p-3 overflow-x-auto text-text-secondary max-h-48 whitespace-pre-wrap">
                    {seoPackage.articleSchemaJsonLd || "{}"}
                  </pre>
                </div>
              )}
            </div>

            <div className="border border-border rounded-card overflow-hidden">
              <button
                type="button"
                onClick={() => setFaqSchemaOpen(!faqSchemaOpen)}
                className="w-full flex items-center justify-between px-4 py-3 bg-surface-2 text-sm font-medium text-text-primary"
              >
                FAQPage Schema (JSON-LD)
                {faqSchemaOpen ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </button>
              {faqSchemaOpen && (
                <div className="p-4 space-y-2 bg-surface">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => copyText(seoPackage.faqSchemaJsonLd, "FAQ schema")}
                  >
                    <Copy className="w-4 h-4" /> Copy FAQ Schema
                  </Button>
                  <pre className="text-[10px] bg-surface-2 border border-border rounded-input p-3 overflow-x-auto text-text-secondary max-h-48 whitespace-pre-wrap">
                    {seoPackage.faqSchemaJsonLd || "{}"}
                  </pre>
                </div>
              )}
            </div>

            {seoPackage.nicheSchemaJsonLd && (
              <div className="border border-border rounded-card overflow-hidden">
                <button
                  type="button"
                  onClick={() => setNicheSchemaOpen(!nicheSchemaOpen)}
                  className="w-full flex items-center justify-between px-4 py-3 bg-surface-2 text-sm font-medium text-text-primary"
                >
                  {nicheClassification?.suggestedSchema ?? "Niche"} Schema (JSON-LD)
                  {nicheSchemaOpen ? (
                    <ChevronUp className="w-4 h-4" />
                  ) : (
                    <ChevronDown className="w-4 h-4" />
                  )}
                </button>
                {nicheSchemaOpen && (
                  <div className="p-4 space-y-2 bg-surface">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() =>
                        copyText(
                          seoPackage.nicheSchemaJsonLd!,
                          `${nicheClassification?.suggestedSchema ?? "Niche"} schema`
                        )
                      }
                    >
                      <Copy className="w-4 h-4" /> Copy Niche Schema
                    </Button>
                    <pre className="text-[10px] bg-surface-2 border border-border rounded-input p-3 overflow-x-auto text-text-secondary max-h-48 whitespace-pre-wrap">
                      {seoPackage.nicheSchemaJsonLd}
                    </pre>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Sidebar checklist */}
        <div className="space-y-4">
          <div className="bg-surface-2 border border-border rounded-card p-4">
            <p className="text-xs font-medium text-text-primary mb-2 flex items-center gap-1.5">
              <Link2 className="w-3.5 h-3.5" />
              Internal links ({seoPackage.internalLinkSuggestions.length})
            </p>
            {seoPackage.internalLinkSuggestions.length === 0 ? (
              <EmptySection message="No internal link suggestions generated." />
            ) : (
              <ul className="space-y-2">
                {seoPackage.internalLinkSuggestions.map((link, i) => (
                  <li key={i} className="text-xs text-text-secondary">
                    <span className="text-primary font-medium">{link.anchorText}</span>
                    <span className="text-text-muted"> → {link.suggestedTopic}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="bg-surface-2 border border-border rounded-card p-4">
            <p className="text-xs font-medium text-text-primary mb-2 flex items-center gap-1.5">
              <Image className="w-3.5 h-3.5" />
              Image alt text ({seoPackage.imageAltTextSuggestions.length})
            </p>
            {seoPackage.imageAltTextSuggestions.length === 0 ? (
              <EmptySection message="No image alt text suggestions generated." />
            ) : (
              <ul className="space-y-2">
                {seoPackage.imageAltTextSuggestions.map((img, i) => (
                  <li key={i} className="text-xs text-text-secondary">
                    <span className="text-text-muted block">{img.placement}</span>
                    {img.altText}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <Button onClick={handleSave} loading={saving} size="lg" fullWidth>
            <CheckCircle2 className="w-4 h-4" /> Save to History
          </Button>
        </div>
      </div>
    </div>
  );
}
