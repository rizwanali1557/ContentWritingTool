"use client";

import { useState } from "react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Select";
import { MarkdownContent } from "@/components/ui/MarkdownContent";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Sparkles,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  ChevronDown,
  ChevronUp,
  Eye,
  ShieldAlert,
} from "lucide-react";
import toast from "react-hot-toast";
import { ProAdvancedArticleStepper } from "./ProAdvancedArticleStepper";

interface ProAdvancedArticleWizardProps {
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

interface GeneratedKeywords {
  primary: string[];
  secondary: string[];
  longTail: string[];
  clusters?: Array<{ topic: string; keywords: string[] }>;
}

interface QueryMapItem {
  keyword: string;
  intent: string;
  suggestedSection: string;
}

interface CompetitorReview {
  competitorsCover: string[];
  contentGaps: string[];
  differentiationAngle: string;
}

interface SectionPlanItem {
  id: string;
  heading: string;
  description: string;
}

interface OutlineItem {
  id: string;
  heading: string;
  level: number;
  brief: string;
  bulletPoints: string[];
  isExpanded?: boolean;
}

interface ProWizardState {
  title: string;
  language: string;
  length: string;
  type: string;
  tone: string;
  style: string;
  researchSnapshot: string;
  generatedKeywords: GeneratedKeywords | null;
  selectedKeywords: string[];
  queryMapping: QueryMapItem[] | null;
  competitorReview: CompetitorReview | null;
  sectionPlan: SectionPlanItem[];
  outline: OutlineItem[] | null;
  articleDraft: string;
  humanizedDraft: string;
  humanizeScore: number | null;
}

const TOTAL_STEPS = 7;

export function ProAdvancedArticleWizard({ topic = "" }: ProAdvancedArticleWizardProps) {
  const [currentStep, setCurrentStep] = useState(1);
  const [completed, setCompleted] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [savedContentId, setSavedContentId] = useState<string | null>(null);
  const [errorState, setErrorState] = useState<string | null>(null);
  const [activeTab6, setActiveTab6] = useState<"edit" | "preview">("preview");
  const [activeTab7, setActiveTab7] = useState<"edit" | "preview">("preview");

  const [state, setState] = useState<ProWizardState>({
    title: topic,
    language: "English (US)",
    length: "1200 words",
    type: "Informative",
    tone: "Auto",
    style: "Professional",
    researchSnapshot: "",
    generatedKeywords: null,
    selectedKeywords: [],
    queryMapping: null,
    competitorReview: null,
    sectionPlan: [],
    outline: null,
    articleDraft: "",
    humanizedDraft: "",
    humanizeScore: null,
  });

  /* ─────────────────── helpers ─────────────────── */

  const toggleKeyword = (kw: string) => {
    setState((prev) => {
      const isSelected = prev.selectedKeywords.includes(kw);
      return {
        ...prev,
        selectedKeywords: isSelected
          ? prev.selectedKeywords.filter((k) => k !== kw)
          : [...prev.selectedKeywords, kw],
      };
    });
  };

  const updateSectionHeading = (id: string, heading: string) =>
    setState((prev) => ({
      ...prev,
      sectionPlan: prev.sectionPlan.map((s) => (s.id === id ? { ...s, heading } : s)),
    }));

  const updateSectionDescription = (id: string, description: string) =>
    setState((prev) => ({
      ...prev,
      sectionPlan: prev.sectionPlan.map((s) => (s.id === id ? { ...s, description } : s)),
    }));

  const deleteSection = (id: string) =>
    setState((prev) => ({ ...prev, sectionPlan: prev.sectionPlan.filter((s) => s.id !== id) }));

  const moveSection = (index: number, direction: "up" | "down") => {
    setState((prev) => {
      const list = [...prev.sectionPlan];
      const target = direction === "up" ? index - 1 : index + 1;
      if (target < 0 || target >= list.length) return prev;
      [list[index], list[target]] = [list[target], list[index]];
      return { ...prev, sectionPlan: list };
    });
  };

  const addSection = () =>
    setState((prev) => ({
      ...prev,
      sectionPlan: [
        ...prev.sectionPlan,
        { id: `section-${Date.now()}`, heading: "New Section", description: "Describe what this section covers." },
      ],
    }));

  const updateOutlineHeading = (id: string, heading: string) =>
    setState((prev) => ({
      ...prev,
      outline: prev.outline ? prev.outline.map((o) => (o.id === id ? { ...o, heading } : o)) : null,
    }));

  const updateOutlineBrief = (id: string, brief: string) =>
    setState((prev) => ({
      ...prev,
      outline: prev.outline ? prev.outline.map((o) => (o.id === id ? { ...o, brief } : o)) : null,
    }));

  const updateOutlineBullet = (id: string, idx: number, val: string) =>
    setState((prev) => ({
      ...prev,
      outline: prev.outline
        ? prev.outline.map((o) => {
            if (o.id !== id) return o;
            const bps = [...o.bulletPoints];
            bps[idx] = val;
            return { ...o, bulletPoints: bps };
          })
        : null,
    }));

  const addOutlineBullet = (id: string) =>
    setState((prev) => ({
      ...prev,
      outline: prev.outline
        ? prev.outline.map((o) => (o.id === id ? { ...o, bulletPoints: [...o.bulletPoints, "New point"] } : o))
        : null,
    }));

  const deleteOutlineBullet = (id: string, idx: number) =>
    setState((prev) => ({
      ...prev,
      outline: prev.outline
        ? prev.outline.map((o) =>
            o.id === id ? { ...o, bulletPoints: o.bulletPoints.filter((_, i) => i !== idx) } : o
          )
        : null,
    }));

  const deleteOutlineItem = (id: string) =>
    setState((prev) => ({
      ...prev,
      outline: prev.outline ? prev.outline.filter((o) => o.id !== id) : null,
    }));

  const addOutlineItem = () =>
    setState((prev) => ({
      ...prev,
      outline: prev.outline
        ? [
            ...prev.outline,
            {
              id: `outline-${Date.now()}`,
              heading: "## New Section",
              level: 2,
              brief: "Brief description of what this section covers.",
              bulletPoints: ["Key point 1", "Key point 2"],
              isExpanded: true,
            },
          ]
        : null,
    }));

  const toggleOutlineExpand = (id: string) =>
    setState((prev) => ({
      ...prev,
      outline: prev.outline
        ? prev.outline.map((o) => (o.id === id ? { ...o, isExpanded: !o.isExpanded } : o))
        : null,
    }));

  /* ─────────────────── API callers ─────────────────── */

  async function callWizardApi(payload: Record<string, unknown>) {
    const res = await fetch("/api/advanced-article/pro-wizard", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Request failed");
    return data;
  }

  const withBusy = async (fn: () => Promise<void>) => {
    setIsBusy(true);
    setErrorState(null);
    try {
      await fn();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Something went wrong";
      setErrorState(msg);
      toast.error(msg);
    } finally {
      setIsBusy(false);
    }
  };

  const generateResearch = () =>
    withBusy(async () => {
      if (!state.title.trim()) { toast.error("Please enter a title first"); return; }
      const data = await callWizardApi({
        action: "brainstorm",
        title: state.title, language: state.language, length: state.length,
        type: state.type, tone: state.tone, style: state.style,
      });
      setState((prev) => ({ ...prev, researchSnapshot: data.result }));
      toast.success("Research brief generated");
    });

  const generateKeywords = () =>
    withBusy(async () => {
      const data = await callWizardApi({
        action: "keywords",
        title: state.title,
        researchSnapshot: state.researchSnapshot,
      });
      const kwData: GeneratedKeywords = data.result;
      setState((prev) => ({
        ...prev,
        generatedKeywords: kwData,
        selectedKeywords: kwData.primary ?? [],
      }));
      toast.success("Categorized keywords generated");
    });

  const generateQueryMapping = () =>
    withBusy(async () => {
      const data = await callWizardApi({ action: "query-mapping", selectedKeywords: state.selectedKeywords });
      setState((prev) => ({ ...prev, queryMapping: data.result }));
      toast.success("Query mapping generated");
    });

  const generateCompetitorReview = () =>
    withBusy(async () => {
      const data = await callWizardApi({
        action: "competitor-review",
        title: state.title,
        researchSnapshot: state.researchSnapshot,
        queryMapping: state.queryMapping,
      });
      setState((prev) => ({ ...prev, competitorReview: data.result }));
      toast.success("Competitor review generated");
    });

  const generateOutline = () =>
    withBusy(async () => {
      // Step 1: Auto-generate section plan (invisible to user)
      const planData = await callWizardApi({
        action: "section-planning",
        title: state.title, language: state.language, length: state.length,
        type: state.type, tone: state.tone, style: state.style,
        selectedKeywords: state.selectedKeywords,
        queryMapping: state.queryMapping,
        competitorReview: state.competitorReview,
      });
      const autoSectionPlan = planData.result;
      // Step 2: Generate detailed outline from the auto section plan
      const data = await callWizardApi({ action: "final-outline", sectionPlan: autoSectionPlan });
      setState((prev) => ({
        ...prev,
        sectionPlan: autoSectionPlan,
        outline: (data.result as any[]).map((item: any, idx: number) => ({
          ...item,
          id: `outline-${idx}-${Date.now()}`,
          isExpanded: true,
        })),
      }));
      toast.success("Detailed outline generated");
    });

  const generateArticle = () =>
    withBusy(async () => {
      const data = await callWizardApi({
        action: "write-article",
        title: state.title, language: state.language, length: state.length,
        type: state.type, tone: state.tone, style: state.style,
        selectedKeywords: state.selectedKeywords,
        outline: state.outline,
        competitorReview: state.competitorReview,
        researchSnapshot: state.researchSnapshot,
      });
      setState((prev) => ({ ...prev, articleDraft: data.result }));
      toast.success("Full article draft written");
    });

  /* ─────────────────── save to dashboard ─────────────────── */

  const saveToDatabase = async (overrideState?: Partial<ProWizardState>, existingId?: string | null) => {
    const s = overrideState ? { ...state, ...overrideState } : state;
    const finalContent = s.humanizedDraft || s.articleDraft;
    if (!finalContent) return null;

    setIsSaving(true);
    try {
      const res = await fetch("/api/content/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contentId: existingId ?? savedContentId ?? undefined,
          title: s.title,
          originalContent: s.articleDraft,
          humanizedContent: s.humanizedDraft || undefined,
          keywords: s.selectedKeywords,
          wordCount: finalContent.split(/\s+/).filter(Boolean).length,
          contentType: (["short", "medium", "long", "custom"].includes(s.length.toLowerCase())
            ? s.length.toLowerCase()
            : "custom") as "short" | "medium" | "long" | "custom",
          status: s.humanizedDraft ? "humanized" : "draft",
          source: "pro_advanced_article",
          researchSummary: {
            researchSnapshot: s.researchSnapshot,
            queryMapping: s.queryMapping,
            competitorReview: s.competitorReview,
            outline: s.outline,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed");
      const id = data.content?._id as string;
      setSavedContentId(id);
      return id;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Save failed";
      toast.error("Dashboard save failed: " + msg);
      return null;
    } finally {
      setIsSaving(false);
    }
  };

  const runWriteHuman = () =>
    withBusy(async () => {
      const res = await fetch("/api/content/humanize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: state.articleDraft, tone: state.tone, language: state.language }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Humanizer pass failed");
      const score = data.humanScore ?? 90;
      const humanizedContent = data.humanizedContent as string;
      setState((prev) => ({ ...prev, humanizedDraft: humanizedContent, humanizeScore: score }));
      toast.success("Draft humanized successfully!");
      // Auto-save humanized draft to dashboard
      await saveToDatabase({ humanizedDraft: humanizedContent });
    });

  /* ─────────────────── navigation ─────────────────── */

  const isNextDisabled = (): boolean => {
    if (isBusy) return true;
    switch (currentStep) {
      case 1: return !state.researchSnapshot;
      case 2: return !state.generatedKeywords || state.selectedKeywords.length === 0;
      case 3: return !state.queryMapping || state.queryMapping.length === 0;
      case 4: return !state.competitorReview;
      case 5: return !state.outline || state.outline.length === 0;
      case 6: return !state.articleDraft;
      case 7: return !state.humanizedDraft;
      default: return false;
    }
  };

  const stepLabel = () => {
    const labels = ["Brainstorm", "Keywords", "Query Mapping", "Competitor Review",
      "Final Outline", "Write Article", "WriteHuman"];
    return labels[currentStep - 1] ?? `Step ${currentStep}`;
  };

  const handleNext = () => { setErrorState(null); if (currentStep < TOTAL_STEPS) setCurrentStep((s) => s + 1); };
  const handleBack = () => { setErrorState(null); if (currentStep > 1) setCurrentStep((s) => s - 1); };
  const handleFinish = async () => {
    const saveId = await saveToDatabase();
    if (saveId) toast.success("Article saved to dashboard!");
    setCompleted(true);
  };

  /* ─────────────────── retry ─────────────────── */

  const handleRetry = () => {
    if (currentStep === 1) generateResearch();
    else if (currentStep === 2) generateKeywords();
    else if (currentStep === 3) generateQueryMapping();
    else if (currentStep === 4) generateCompetitorReview();
    else if (currentStep === 5) generateOutline();
    else if (currentStep === 6) generateArticle();
    else if (currentStep === 7) runWriteHuman();
  };

  /* ─────────────────── chip renderer ─────────────────── */

  const Chip = ({ kw }: { kw: string }) => {
    const sel = state.selectedKeywords.includes(kw);
    return (
      <button
        onClick={() => toggleKeyword(kw)}
        className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
          sel ? "bg-primary border-primary text-white" : "bg-surface border-border text-text-secondary hover:bg-surface-2"
        }`}
      >
        {kw} {sel ? "✓" : "+"}
      </button>
    );
  };

  /* ─────────────────── completion screen ─────────────────── */

  if (completed) {
    return (
      <div className="space-y-6">
        <Card className="!p-6 sm:!p-8">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="w-8 h-8 text-emerald-500" />
              <div>
                <p className="text-[11px] font-medium uppercase tracking-wider text-text-muted">Pro Advanced Article</p>
                <h2 className="font-heading text-2xl text-text-primary mt-0.5">Article completed!</h2>
              </div>
            </div>
            <p className="text-text-secondary">
              The article has been written and humanized. Below is the final humanized output.
            </p>

            <div className="rounded-card border border-border bg-surface-2/50 p-4">
              <h3 className="font-medium text-text-primary border-b border-border pb-2 mb-3">Humanized Draft</h3>
              <div className="max-h-72 overflow-y-auto scrollbar-thin pr-1">
                <MarkdownContent content={state.humanizedDraft || state.articleDraft} className="text-sm" />
              </div>
            </div>

            {process.env.NODE_ENV !== "production" && (
              <details className="text-xs">
                <summary className="cursor-pointer text-text-muted hover:text-text-secondary font-mono">
                  Dev: view full wizard state
                </summary>
                <pre className="mt-2 p-3 bg-surface border border-border rounded-card text-text-secondary font-mono overflow-auto max-h-80 scrollbar-thin">
                  {JSON.stringify(state, null, 2)}
                </pre>
              </details>
            )}

            <Button onClick={() => (window.location.href = "/dashboard")}>Back to Dashboard</Button>
          </div>
        </Card>
      </div>
    );
  }

  /* ─────────────────── main render ─────────────────── */

  return (
    <div className="space-y-4">
      {/* Header + stepper */}
      <Card className="!p-4 sm:!p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wider text-text-muted">PRO ADVANCED ARTICLE</p>
            <h2 className="font-heading text-lg text-text-primary mt-0.5">
              Step {currentStep} of {TOTAL_STEPS}: {stepLabel()}
            </h2>
          </div>
          <div className="rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
            Pro workflow
          </div>
        </div>
        <ProAdvancedArticleStepper currentStep={currentStep} />
      </Card>

      {/* Step content */}
      <Card className="!p-5 sm:!p-8 min-h-[420px]">

        {/* ── Step 1: Brainstorm ── */}
        {currentStep === 1 && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-text-primary">Article title</label>
                <input
                  value={state.title}
                  onChange={(e) => setState((p) => ({ ...p, title: e.target.value }))}
                  className="w-full mt-1 bg-surface-2 border border-border rounded-input px-3 py-2.5 text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-primary/50"
                  placeholder="Enter an article title or topic"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-text-primary">Language</label>
                <Select value={state.language} options={LANGUAGE_OPTIONS} onChange={(e) => setState((p) => ({ ...p, language: e.target.value }))} className="mt-1" />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-text-primary">Length</label>
                <input
                  value={state.length}
                  onChange={(e) => setState((p) => ({ ...p, length: e.target.value }))}
                  className="w-full mt-1 bg-surface-2 border border-border rounded-input px-3 py-2.5 text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-primary/50"
                  placeholder="e.g. 2000 words, 1500 words, long..."
                />
                <div className="flex flex-wrap gap-1.5 mt-1.5">
                  {["600 words", "1200 words", "1600 words", "2000 words", "2500 words", "3000 words"].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setState((p) => ({ ...p, length: preset }))}
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium border transition-colors ${
                        state.length === preset
                          ? "bg-primary border-primary text-white"
                          : "bg-surface border-border text-text-muted hover:text-text-primary hover:border-primary/40"
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-sm font-medium text-text-primary">Type</label>
                <Select value={state.type} options={TYPE_OPTIONS} onChange={(e) => setState((p) => ({ ...p, type: e.target.value }))} className="mt-1" />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-text-primary">Tone</label>
                <Select value={state.tone} options={TONE_OPTIONS} onChange={(e) => setState((p) => ({ ...p, tone: e.target.value }))} className="mt-1" />
              </div>
              <div>
                <label className="text-sm font-medium text-text-primary">Style</label>
                <Select value={state.style} options={STYLE_OPTIONS} onChange={(e) => setState((p) => ({ ...p, style: e.target.value }))} className="mt-1" />
              </div>
            </div>
            <Button onClick={generateResearch} loading={isBusy}>
              <Sparkles className="w-4 h-4 mr-2" /> Generate Research Brief
            </Button>
            {state.researchSnapshot && (
              <div className="rounded-card border border-border bg-surface-2/50 p-4 mt-2">
                <h3 className="font-heading text-base text-text-primary mb-2">Research Snapshot</h3>
                <MarkdownContent content={state.researchSnapshot} className="text-sm text-text-secondary" />
              </div>
            )}
          </div>
        )}

        {/* ── Step 2: Keywords ── */}
        {currentStep === 2 && (
          <div className="space-y-4">
            <div className="rounded-card border border-border bg-surface-2/50 p-4">
              <h3 className="font-medium text-text-primary mb-2 text-sm">Research snapshot</h3>
              <div className="max-h-40 overflow-y-auto pr-1 scrollbar-thin">
                <MarkdownContent content={state.researchSnapshot} className="text-xs text-text-muted" />
              </div>
            </div>

            <Button onClick={generateKeywords} loading={isBusy}>
              <Sparkles className="w-4 h-4 mr-2" /> Generate Categorized Keywords
            </Button>

            {state.generatedKeywords && (
              <div className="space-y-4 mt-2">
                <p className="text-xs text-text-muted italic">Toggle keywords to carry them forward. Select at least one.</p>

                {[
                  { label: "Primary Keyword", list: state.generatedKeywords.primary },
                  { label: "Secondary Keywords", list: state.generatedKeywords.secondary },
                  { label: "Long-Tail Keywords", list: state.generatedKeywords.longTail },
                ].map(({ label, list }) => (
                  <div key={label}>
                    <h4 className="text-xs font-semibold text-primary uppercase tracking-wider mb-2">{label}</h4>
                    <div className="flex flex-wrap gap-2">
                      {list.map((kw) => <Chip key={kw} kw={kw} />)}
                    </div>
                  </div>
                ))}

                {state.generatedKeywords.clusters && state.generatedKeywords.clusters.length > 0 && (
                  <div>
                    <h4 className="text-xs font-semibold text-primary uppercase tracking-wider mb-2">Keyword Clusters</h4>
                    <div className="space-y-3">
                      {state.generatedKeywords.clusters.map((cl, i) => (
                        <div key={i} className="p-3 rounded-card border border-border/50 bg-surface-2/30">
                          <span className="text-xs font-semibold text-text-primary block mb-2">{cl.topic}</span>
                          <div className="flex flex-wrap gap-2">
                            {cl.keywords.map((kw) => <Chip key={kw} kw={kw} />)}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ── Step 3: Query Mapping ── */}
        {currentStep === 3 && (
          <div className="space-y-4">
            <div className="rounded-card border border-border bg-surface-2/50 p-4">
              <h3 className="font-medium text-text-primary mb-2 text-sm">Selected keywords</h3>
              <div className="flex flex-wrap gap-2">
                {state.selectedKeywords.map((kw) => (
                  <span key={kw} className="rounded-full bg-primary/10 border border-primary/20 px-3 py-1 text-xs text-primary font-medium">{kw}</span>
                ))}
              </div>
            </div>

            <Button onClick={generateQueryMapping} loading={isBusy}>
              <Sparkles className="w-4 h-4 mr-2" /> Generate Query Mapping
            </Button>

            {state.queryMapping && (
              <div className="rounded-card border border-border bg-surface-2/50 overflow-hidden mt-2">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-border bg-surface-2 text-xs font-semibold text-text-muted uppercase tracking-wider">
                        <th className="p-3">Keyword</th>
                        <th className="p-3">Intent</th>
                        <th className="p-3">Suggested Section</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border text-text-secondary">
                      {state.queryMapping.map((item, idx) => (
                        <tr key={idx} className="hover:bg-surface/30">
                          <td className="p-3 font-medium text-text-primary">{item.keyword}</td>
                          <td className="p-3">
                            <span className={`inline-block px-2 py-0.5 rounded text-[11px] font-semibold ${
                              item.intent === "Informational" ? "bg-blue-500/10 text-blue-400 border border-blue-500/20" :
                              item.intent === "Commercial" ? "bg-amber-500/10 text-amber-400 border border-amber-500/20" :
                              item.intent === "Transactional" ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" :
                              "bg-purple-500/10 text-purple-400 border border-purple-500/20"
                            }`}>{item.intent}</span>
                          </td>
                          <td className="p-3">{item.suggestedSection}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── Step 4: Competitor Review ── */}
        {currentStep === 4 && (
          <div className="space-y-4">
            <Button onClick={generateCompetitorReview} loading={isBusy}>
              <Sparkles className="w-4 h-4 mr-2" /> Run Competitor Analysis
            </Button>

            {state.competitorReview && (
              <div className="space-y-4 mt-2">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="rounded-card border border-border bg-surface-2/50 p-4">
                    <h3 className="font-semibold text-text-primary mb-3 flex items-center gap-2 text-sm">
                      <Eye className="w-4 h-4 text-primary" /> What top competitors cover
                    </h3>
                    <ul className="list-disc pl-5 space-y-1.5 text-sm text-text-secondary">
                      {state.competitorReview.competitorsCover.map((item, idx) => <li key={idx}>{item}</li>)}
                    </ul>
                  </div>
                  <div className="rounded-card border border-border bg-surface-2/50 p-4">
                    <h3 className="font-semibold text-text-primary mb-3 flex items-center gap-2 text-sm">
                      <Plus className="w-4 h-4 text-emerald-500" /> Content gaps to exploit
                    </h3>
                    <ul className="list-disc pl-5 space-y-1.5 text-sm text-emerald-300">
                      {state.competitorReview.contentGaps.map((item, idx) => <li key={idx}>{item}</li>)}
                    </ul>
                  </div>
                </div>
                <div className="rounded-card border border-border bg-surface-2/50 p-4">
                  <h3 className="font-semibold text-text-primary mb-2 text-sm">Differentiation angle</h3>
                  <p className="text-sm text-text-secondary leading-relaxed bg-surface p-3 rounded-card border border-border/50">
                    {state.competitorReview.differentiationAngle}
                  </p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── Step 5: Final Outline ── */}
        {currentStep === 5 && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <p className="text-xs text-text-muted italic">Each heading expands into an editable content brief and bullet points.</p>
              <Button onClick={generateOutline} loading={isBusy} size="sm">
                <Sparkles className="w-3.5 h-3.5 mr-1.5" /> {state.outline && state.outline.length > 0 ? "Regenerate Outline" : "Generate Detailed Outline"}
              </Button>
            </div>

            {state.outline && state.outline.length > 0 && (
              <div className="space-y-3">
                {state.outline.map((item) => (
                  <div key={item.id} className="rounded-card border border-border bg-surface-2/40 overflow-hidden hover:border-primary/20 transition-all">
                    <div className="flex items-center justify-between p-3 bg-surface-2/60 border-b border-border/50 gap-3">
                      <div className="flex items-center gap-2 flex-1">
                        <button onClick={() => toggleOutlineExpand(item.id)} className="p-1 rounded bg-surface hover:bg-surface-2 text-text-secondary border border-border">
                          {item.isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                        </button>
                        <input
                          value={item.heading}
                          onChange={(e) => updateOutlineHeading(item.id, e.target.value)}
                          className="bg-transparent focus:ring-1 focus:ring-primary rounded px-2 py-0.5 text-sm font-semibold text-text-primary flex-1 border-none focus:outline-none"
                        />
                      </div>
                      <button onClick={() => deleteOutlineItem(item.id)} className="p-1 rounded bg-surface hover:bg-red-500/10 text-text-muted hover:text-red-400 border border-border">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    {item.isExpanded && (
                      <div className="p-4 space-y-3 bg-surface/20">
                        <div>
                          <label className="text-[10px] font-semibold text-text-muted uppercase tracking-wider block mb-1">Section Brief</label>
                          <textarea
                            value={item.brief}
                            onChange={(e) => updateOutlineBrief(item.id, e.target.value)}
                            rows={2}
                            className="w-full bg-surface border border-border rounded-input p-2 text-xs text-text-secondary focus:outline-none focus:border-primary"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-semibold text-text-muted uppercase tracking-wider block mb-1.5">Bullet Points</label>
                          <div className="space-y-2">
                            {item.bulletPoints.map((bullet, bidx) => (
                              <div key={bidx} className="flex gap-2 items-center">
                                <span className="text-text-muted font-mono text-xs">•</span>
                                <input
                                  value={bullet}
                                  onChange={(e) => updateOutlineBullet(item.id, bidx, e.target.value)}
                                  className="flex-1 bg-surface border border-border rounded-input px-2.5 py-1 text-xs text-text-secondary focus:outline-none focus:border-primary"
                                />
                                <button onClick={() => deleteOutlineBullet(item.id, bidx)} className="p-1 text-text-muted hover:text-red-400">
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </div>
                            ))}
                            <button onClick={() => addOutlineBullet(item.id)} className="inline-flex items-center text-[10px] font-medium text-primary hover:underline mt-1">
                              <Plus className="w-3 h-3 mr-1" /> Add Point
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
                <div className="flex justify-center">
                  <Button onClick={addOutlineItem} variant="secondary" size="sm">
                    <Plus className="w-4 h-4 mr-1.5" /> Add Section
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── Step 6: Write Article ── */}
        {currentStep === 6 && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div>
                <p className="text-xs text-text-muted italic">
                  Generates a full, publication-ready article from your outline and research. Edit freely after generation.
                </p>
                <p className="text-[10px] text-text-muted mt-1">
                  Params: {state.tone} tone · {state.style} style · {state.type} · {state.length}
                </p>
              </div>
              <Button onClick={generateArticle} loading={isBusy} size="sm">
                <Sparkles className="w-3.5 h-3.5 mr-1.5" /> {state.articleDraft ? "Regenerate" : "Generate Article"}
              </Button>
            </div>

            {state.articleDraft && (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs text-text-muted px-1 font-mono">
                  <span>~{state.articleDraft.split(/\s+/).filter(Boolean).length} words</span>
                  <div className="flex border border-border rounded bg-surface p-0.5">
                    <button
                      type="button"
                      onClick={() => setActiveTab6("preview")}
                      className={`px-3 py-1 rounded text-xs transition-colors ${
                        activeTab6 === "preview" ? "bg-primary text-white font-medium" : "text-text-muted hover:text-text-primary"
                      }`}
                    >
                      Preview
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab6("edit")}
                      className={`px-3 py-1 rounded text-xs transition-colors ${
                        activeTab6 === "edit" ? "bg-primary text-white font-medium" : "text-text-muted hover:text-text-primary"
                      }`}
                    >
                      Edit
                    </button>
                  </div>
                </div>

                {activeTab6 === "preview" ? (
                  <div className="w-full bg-surface-2 border border-border rounded-card p-6 min-h-[440px] max-h-[70vh] overflow-y-auto scrollbar-thin">
                    <MarkdownContent content={state.articleDraft} className="text-sm" />
                  </div>
                ) : (
                  <textarea
                    value={state.articleDraft}
                    onChange={(e) => setState((p) => ({ ...p, articleDraft: e.target.value }))}
                    rows={22}
                    className="w-full bg-surface-2 border border-border rounded-card p-4 text-sm font-sans text-text-primary focus:outline-none focus:ring-2 focus:ring-primary/50 leading-relaxed scrollbar-thin"
                    placeholder="Article draft will appear here..."
                  />
                )}
              </div>
            )}
          </div>
        )}

        {/* ── Step 7: WriteHuman ── */}
        {currentStep === 7 && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <p className="text-xs text-text-muted">
                Click the <span className="text-primary font-semibold">Humanize</span> button — your text will be converted into natural, human-like content.
              </p>
              <Button onClick={runWriteHuman} loading={isBusy}>
                <Sparkles className="w-4 h-4 mr-2" /> Humanize
              </Button>
            </div>

            {state.humanizedDraft ? (
              <div className="space-y-4">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div className="flex flex-col">
                    <label className="text-[10px] font-semibold text-text-muted uppercase tracking-wider mb-1 block">Original Article Draft</label>
                    <div className="w-full bg-surface-2 border border-border rounded-card p-4 text-xs text-text-muted leading-relaxed scrollbar-thin h-[28rem] overflow-y-auto">
                      <MarkdownContent content={state.articleDraft} className="text-sm" />
                    </div>
                  </div>
                  <div className="flex flex-col">
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-[10px] font-semibold text-text-muted uppercase tracking-wider block">WriteHuman Output</label>
                      <div className="flex border border-border rounded bg-surface p-0.5">
                        <button
                          type="button"
                          onClick={() => setActiveTab7("preview")}
                          className={`px-2 py-0.5 rounded text-[10px] transition-colors ${
                            activeTab7 === "preview" ? "bg-primary text-white font-medium" : "text-text-muted hover:text-text-primary"
                          }`}
                        >
                          Preview
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveTab7("edit")}
                          className={`px-2 py-0.5 rounded text-[10px] transition-colors ${
                            activeTab7 === "edit" ? "bg-primary text-white font-medium" : "text-text-muted hover:text-text-primary"
                          }`}
                        >
                          Edit
                        </button>
                      </div>
                    </div>
                    {activeTab7 === "preview" ? (
                      <div className="w-full bg-surface-2 border border-border rounded-card p-4 text-xs text-text-primary leading-relaxed scrollbar-thin h-[28rem] overflow-y-auto">
                        <MarkdownContent content={state.humanizedDraft} className="text-sm" />
                      </div>
                    ) : (
                      <textarea
                        value={state.humanizedDraft}
                        onChange={(e) => setState((p) => ({ ...p, humanizedDraft: e.target.value }))}
                        rows={18}
                        className="w-full bg-surface-2 border border-border rounded-card p-3 text-xs text-text-primary font-sans leading-relaxed scrollbar-thin h-[28rem]"
                      />
                    )}
                  </div>
                </div>
                <div className="rounded-card border border-border bg-surface-2/30 p-4 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-text-primary font-medium">Bypass Confidence:</span>
                    <span className="inline-flex rounded-full bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 text-sm font-semibold text-emerald-400">
                      {state.humanizeScore}% Human-like
                    </span>
                  </div>
                  <p className="text-xs text-text-muted italic">Bypasses mainstream AI detectors automatically.</p>
                </div>
              </div>
            ) : (
              <div className="rounded-card border border-dashed border-border bg-surface-2/20 p-10 text-center text-text-muted text-sm">
                Click the <span className="text-primary font-semibold">Humanize</span> button above — your text will convert into human-like content.
              </div>
            )}
          </div>
        )}

        {/* Error / Retry banner */}
        {errorState && (
          <div className="rounded-card border border-red-500/30 bg-red-500/10 p-4 mt-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-start gap-2">
              <ShieldAlert className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
              <div>
                <span className="text-xs font-semibold text-red-400 block">Operation Failed</span>
                <p className="text-xs text-text-muted mt-0.5 leading-normal">{errorState}</p>
              </div>
            </div>
            <Button size="sm" variant="secondary" onClick={handleRetry} className="shrink-0">
              Retry
            </Button>
          </div>
        )}
      </Card>

      {/* Navigation */}
      <div className="flex items-center justify-between gap-4 border-t border-border pt-4">
        <Button variant="secondary" onClick={handleBack} disabled={currentStep === 1 || isBusy}>
          <ArrowLeft className="w-4 h-4 mr-1.5" /> Back
        </Button>
        {currentStep < TOTAL_STEPS ? (
          <Button onClick={handleNext} disabled={isNextDisabled()}>
            Next <ArrowRight className="w-4 h-4 ml-1.5" />
          </Button>
        ) : (
          <Button onClick={handleFinish} disabled={isNextDisabled() || isSaving} loading={isSaving}>
            <CheckCircle2 className="w-4 h-4 mr-1.5" /> {isSaving ? "Saving..." : "Finish & Save"}
          </Button>
        )}
      </div>
    </div>
  );
}
