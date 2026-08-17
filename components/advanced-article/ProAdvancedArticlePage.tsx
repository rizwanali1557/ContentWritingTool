"use client";

import { useState } from "react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Loader } from "@/components/ui/Loader";
import { Select } from "@/components/ui/Select";
import { HelpCircle } from "lucide-react";
import toast from "react-hot-toast";
import type { ProResearchResult } from "@/types/advanced-article";

interface ProAdvancedArticlePageProps {
  topic?: string;
}

const LANGUAGE_OPTIONS = [
  { value: "English (US)", label: "English (US)" },
  { value: "English (UK)", label: "English (UK)" },
  { value: "Spanish", label: "Spanish" },
  { value: "French", label: "French" },
  { value: "German", label: "German" },
  { value: "Portuguese", label: "Portuguese" },
  { value: "Arabic", label: "Arabic" },
  { value: "Urdu", label: "Urdu" },
];

const LENGTH_OPTIONS = [
  { value: "short", label: "Short (~600-900 words)" },
  { value: "medium", label: "Medium (~1200-1600 words)" },
  { value: "long", label: "Long (~2000-2500 words)" },
];

const TYPE_OPTIONS = [
  { value: "Informative", label: "Informative" },
  { value: "Listicle", label: "Listicle" },
  { value: "How-To Guide", label: "How-To Guide" },
  { value: "Comparison", label: "Comparison" },
  { value: "Review", label: "Review" },
  { value: "Opinion/Editorial", label: "Opinion/Editorial" },
  { value: "News", label: "News" },
];

const TONE_OPTIONS = [
  { value: "Auto", label: "Auto" },
  { value: "Professional", label: "Professional" },
  { value: "Casual", label: "Casual" },
  { value: "Friendly", label: "Friendly" },
  { value: "Authoritative", label: "Authoritative" },
  { value: "Persuasive", label: "Persuasive" },
  { value: "Witty", label: "Witty" },
];

const STYLE_OPTIONS = [
  { value: "Professional", label: "Professional" },
  { value: "Conversational", label: "Conversational" },
  { value: "Technical", label: "Technical" },
  { value: "Storytelling", label: "Storytelling" },
];

function FieldLabel({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-1.5 mb-2">
      <label className="text-sm font-medium text-text-primary">{label}</label>
      <span className="text-text-muted" title={label}>
        <HelpCircle className="w-3.5 h-3.5" />
      </span>
    </div>
  );
}

export function ProAdvancedArticlePage({ topic = "" }: ProAdvancedArticlePageProps) {
  const [loading, setLoading] = useState(false);
  const [research, setResearch] = useState<ProResearchResult | null>(null);
  const [form, setForm] = useState({
    title: topic,
    language: "English (US)",
    length: "medium",
    type: "Informative",
    tone: "Auto",
    style: "Professional",
  });

  const runResearch = async () => {
    if (!form.title.trim()) {
      toast.error("Enter an article title to continue");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/advanced-article/pro-research", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic: form.title.trim(),
          language: form.language,
          length: form.length,
          type: form.type,
          tone: form.tone,
          style: form.style,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Unable to load pro research");
      }
      setResearch(data.research);
      toast.success("Pro research loaded");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Research failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <Card className="!p-6 sm:!p-8">
        <div className="space-y-4">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wider text-text-muted">
              Pro Advanced Article
            </p>
            <h2 className="font-heading text-2xl text-text-primary mt-1">
              Premium research enhancements
            </h2>
          </div>

          <p className="text-text-secondary leading-relaxed">
            This pro workspace extends the existing advanced article wizard with deeper research, suggested subheadings, and content-gap insights.
          </p>

          <div className="space-y-4">
            <div>
              <FieldLabel label="Article Title" />
              <input
                value={form.title}
                onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
                placeholder="Enter a blog topic"
                className="w-full bg-surface border border-border rounded-input px-3 py-2.5 text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <FieldLabel label="Language" />
                <Select
                  options={LANGUAGE_OPTIONS}
                  value={form.language}
                  onChange={(e) => setForm((prev) => ({ ...prev, language: e.target.value }))}
                />
              </div>
              <div>
                <FieldLabel label="Length" />
                <Select
                  options={LENGTH_OPTIONS}
                  value={form.length}
                  onChange={(e) => setForm((prev) => ({ ...prev, length: e.target.value }))}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <FieldLabel label="Type" />
                <Select
                  options={TYPE_OPTIONS}
                  value={form.type}
                  onChange={(e) => setForm((prev) => ({ ...prev, type: e.target.value }))}
                />
              </div>
              <div>
                <FieldLabel label="Tone" />
                <Select
                  options={TONE_OPTIONS}
                  value={form.tone}
                  onChange={(e) => setForm((prev) => ({ ...prev, tone: e.target.value }))}
                />
              </div>
            </div>

            <div>
              <FieldLabel label="Style" />
              <Select
                options={STYLE_OPTIONS}
                value={form.style}
                onChange={(e) => setForm((prev) => ({ ...prev, style: e.target.value }))}
              />
            </div>
          </div>

          <Button onClick={runResearch} loading={loading}>
            Start Pro Research
          </Button>
        </div>
      </Card>

      {loading ? (
        <Loader text="Loading pro research..." />
      ) : research ? (
        <Card className="!p-6 sm:!p-8">
          <div className="space-y-5">
            <div>
              <h3 className="font-heading text-lg text-text-primary">Research snapshot</h3>
              <p className="text-sm text-text-muted mt-1">{research.topic}</p>
            </div>

            <div>
              <h4 className="font-medium text-text-primary mb-2">Top results</h4>
              <ul className="space-y-2">
                {research.topResults.map((item) => (
                  <li key={item.url} className="rounded-card border border-border bg-surface-2/50 p-3">
                    <p className="font-medium text-text-primary">{item.title}</p>
                    <p className="text-sm text-text-muted mt-1">{item.snippet}</p>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h4 className="font-medium text-text-primary mb-2">People also ask</h4>
              <ul className="list-disc pl-5 text-text-secondary space-y-1">
                {research.peopleAlsoAsk.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>

            <div>
              <h4 className="font-medium text-text-primary mb-2">Suggested subheadings</h4>
              <div className="flex flex-wrap gap-2">
                {research.suggestedSubheadings.map((item) => (
                  <span key={item} className="rounded-full border border-border px-3 py-1 text-sm text-text-secondary">
                    {item}
                  </span>
                ))}
              </div>
            </div>

            <div>
              <h4 className="font-medium text-text-primary mb-2">Content gaps</h4>
              <ul className="list-disc pl-5 text-text-secondary space-y-1">
                {research.contentGaps.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          </div>
        </Card>
      ) : null}
    </div>
  );
}
