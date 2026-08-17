"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { Select } from "@/components/ui/Select";
import { MarkdownContent } from "@/components/ui/MarkdownContent";
import {
  StepProgressLoader,
  useStepProgress,
} from "@/components/content/StepProgressLoader";
import { FinishStepPanel } from "@/components/content/FinishStepPanel";
import { HumanizeStepPanel } from "@/components/content/HumanizeStepPanel";
import {
  AdvancedArticleStepper,
  advancedStepLabel,
} from "./AdvancedArticleStepper";
import { ResearchSummaryPanel } from "./ResearchSummaryPanel";
import toast from "react-hot-toast";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Sparkles,
  RefreshCw,
} from "lucide-react";
import type { Tone, SEOOptimizedResult } from "@/types";
import type {
  AdvancedStepOutputs,
  ResearchSummary,
} from "@/types/advanced-article";
import { ADVANCED_WIZARD_STEP_COUNT } from "@/types/advanced-article";
import type { CitationCheckResult } from "@/types/citation";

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

const GENERATE_MESSAGES = [
  "Writing from research context...",
  "Following approved outline...",
  "Incorporating keywords naturally...",
  "Addressing competitor gaps...",
  "Almost done...",
];

const PIPELINE_MESSAGES = [
  "Verifying claims against real sources...",
  "Optimizing keywords...",
  "Building SEO package...",
  "Polishing output...",
  "Almost done...",
];

type PipelinePhase =
  | "idle"
  | "generating"
  | "citation"
  | "humanize"
  | "keywords"
  | "seo"
  | "done";

function stepOutputKey(step: number): keyof AdvancedStepOutputs | null {
  const map: Record<number, keyof AdvancedStepOutputs> = {
    1: "step1",
    2: "step2",
    3: "step3",
    4: "step4",
    5: "step5",
    6: "step6",
    7: "step7",
  };
  return map[step] ?? null;
}

function getStepContent(outputs: AdvancedStepOutputs, step: number): string {
  switch (step) {
    case 1:
      return outputs.step1?.brainstorm ?? "";
    case 2:
      return outputs.step2
        ? `**Primary:** ${outputs.step2.primaryKeyword}\n\n${outputs.step2.keywords.map((k) => `- ${k.keyword}`).join("\n")}`
        : "";
    case 3:
      return outputs.step3?.queryMapping ?? "";
    case 4:
      return outputs.step4?.competitorReview ?? "";
    case 5:
      return outputs.step5?.sectionPlan ?? "";
    case 6:
      return outputs.step6?.outline ?? "";
    case 7:
      return outputs.step7?.article ?? outputs.finalArticleDraft ?? "";
    default:
      return "";
  }
}

export function AdvancedArticleEditor() {
  const [sessionId, setSessionId] = useState<string>();
  const [topic, setTopic] = useState("");
  const [currentStep, setCurrentStep] = useState(1);
  const [stepOutputs, setStepOutputs] = useState<AdvancedStepOutputs>({});
  const [outlineDraft, setOutlineDraft] = useState("");

  const [tone, setTone] = useState<Tone>("Professional");
  const [language, setLanguage] = useState("English");
  const [wordCount, setWordCount] = useState(1500);

  const [runningStep, setRunningStep] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [pipelinePhase, setPipelinePhase] = useState<PipelinePhase>("idle");
  const [pipelineError, setPipelineError] = useState<string>();

  const [contentId, setContentId] = useState<string>();
  const [rawDraft, setRawDraft] = useState("");
  const [humanizedContent, setHumanizedContent] = useState("");
  const [optimizedContent, setOptimizedContent] = useState("");
  const [seoPackage, setSeoPackage] = useState<SEOOptimizedResult>();
  const [researchSummary, setResearchSummary] = useState<ResearchSummary>();
  const [citationCheck, setCitationCheck] = useState<CitationCheckResult>();
  const [selectedKeywords, setSelectedKeywords] = useState<string[]>([]);
  const [humanizing, setHumanizing] = useState(false);
  const [humanizeWarning, setHumanizeWarning] = useState<string>();
  const [saving, setSaving] = useState(false);

  const [finished, setFinished] = useState(false);

  const pipelineActive =
    generating || (pipelinePhase !== "idle" && pipelinePhase !== "done");
  const generateProgress = useStepProgress(
    generating,
    !generating && !!rawDraft && pipelinePhase === "idle",
    GENERATE_MESSAGES
  );
  const pipelineProgress = useStepProgress(
    pipelinePhase !== "idle" && pipelinePhase !== "done",
    pipelinePhase === "done",
    PIPELINE_MESSAGES
  );

  const startSession = async () => {
    if (!topic.trim()) return toast.error("Enter a topic");
    setRunningStep(true);
    try {
      const res = await fetch("/api/advanced-article/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic, tone, language }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setSessionId(data.session._id);
      toast.success("Research session started!");

      await runResearchStep(1, data.session._id);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not start session";
      console.error("Advanced article startSession failed", err);
      toast.error(message);
    } finally {
      setRunningStep(false);
    }
  };

  const runResearchStep = async (step: number, sid?: string) => {
    const id = sid ?? sessionId;
    if (!id) return toast.error("No active session");

    setRunningStep(true);
    try {
      const res = await fetch("/api/advanced-article/research-step", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId: id, step }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      const outputs = data.session.stepOutputs as AdvancedStepOutputs;
      setStepOutputs(outputs);
      setCurrentStep(data.session.currentStep);

      if (outputs.step6?.wordCount) setWordCount(outputs.step6.wordCount);
      if (outputs.step6?.outline) setOutlineDraft(outputs.step6.outline);

      toast.success(`Step ${step} complete: ${advancedStepLabel(step)}`);
    } catch (err) {
      const message = err instanceof Error ? err.message : `Step ${step} failed`;
      console.error(`Advanced article step ${step} failed`, err);
      toast.error(message);
    } finally {
      setRunningStep(false);
    }
  };

  const approveOutline = async () => {
    if (!sessionId || !outlineDraft.trim()) {
      return toast.error("Outline cannot be empty");
    }
    setRunningStep(true);
    try {
      const res = await fetch("/api/advanced-article/research-step", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          step: 6,
          outline: outlineDraft,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      const outputs = data.session.stepOutputs as AdvancedStepOutputs;
      setStepOutputs(outputs);
      setCurrentStep(7);
      if (outputs.step6?.wordCount) setWordCount(outputs.step6.wordCount);
      toast.success("Outline approved! Ready to write article.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save outline");
    } finally {
      setRunningStep(false);
    }
  };

  const generateArticle = async (retry = false) => {
    if (!sessionId) return toast.error("No active session");
    setGenerating(true);
    setPipelineError(undefined);
    if (!retry) {
      setRawDraft("");
      setHumanizedContent("");
      setHumanizeWarning(undefined);
      setSeoPackage(undefined);
      setFinished(false);
    }

    let generatedArticle = "";
    try {
      const genRes = await fetch("/api/advanced-article/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, tone, wordCount, language }),
      });
      const genData = await genRes.json();
      if (!genRes.ok) throw new Error(genData.error);

      const article = genData.article as string;
      generatedArticle = article;
      setRawDraft(article);
      setStepOutputs(genData.session.stepOutputs);
      setContentId(genData.contentId);
      toast.success("Article draft generated!");

      setPipelinePhase("citation");
      const pipeRes = await fetch("/api/advanced-article/pipeline", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          useFreshKeywords: genData.session?.stepOutputs?.step2?.source === "ai",
        }),
      });
      const pipeData = await pipeRes.json();

      if (!pipeRes.ok && !pipeData.rawDraft) {
        throw new Error(pipeData.error);
      }

      setHumanizedContent(pipeData.humanizedContent ?? "");
      setOptimizedContent(pipeData.optimizedContent ?? article);
      setSeoPackage(pipeData.seoPackage);
      setResearchSummary(pipeData.researchSummary);
      setCitationCheck(pipeData.citationCheck);
      setSelectedKeywords(pipeData.selectedKeywords ?? []);
      setContentId(pipeData.contentId);

      if (pipeData.pipelineError || pipeData.warnings?.length) {
        const msg =
          pipeData.pipelineError ||
          pipeData.warnings?.join("; ") ||
          "Pipeline partially completed";
        setPipelineError(msg);
        toast(msg, { icon: "⚠️", duration: 6000 });
      } else {
        toast.success("Article ready! Continue to WriteHuman (Step 8).");
      }

      setPipelinePhase("done");
      setCurrentStep(8);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Generation failed";
      console.error("Advanced article generation failed", err);
      toast.error(msg);
      if (generatedArticle) {
        setRawDraft(generatedArticle);
        setPipelineError(msg);
        setCurrentStep(8);
      }
    } finally {
      setGenerating(false);
      setPipelinePhase("idle");
    }
  };

  const handleHumanize = async () => {
    const textToHumanize =
      seoPackage?.article || optimizedContent || rawDraft || stepOutputs.step7?.article;
    if (!textToHumanize) return toast.error("No content to humanize");
    setHumanizing(true);
    setHumanizeWarning(undefined);
    try {
      const res = await fetch("/api/content/humanize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: textToHumanize,
          contentId,
          tone,
          language,
        }),
      });
      const data = await res.json();
      if (!res.ok && !data.fallback) throw new Error(data.error);
      setHumanizedContent(data.humanizedContent);
      setHumanizeWarning(data.humanizeWarning);
      if (seoPackage) {
        setSeoPackage({ ...seoPackage, article: data.humanizedContent });
      }
      setOptimizedContent(data.humanizedContent);
      if (data.humanizeWarning) {
        toast(data.humanizeWarning, { icon: "⚠️", duration: 6000 });
      } else {
        toast.success("Humanized! Click Next to review and export.");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Humanization failed");
    } finally {
      setHumanizing(false);
    }
  };

  const handleCopyHumanized = async (text: string) => {
    if (!text) return;
    await navigator.clipboard.writeText(text);
    toast.success("Humanized text copied!");
  };

  const handleSave = async () => {
    if (!contentId) return toast.error("Nothing to save");
    setSaving(true);
    try {
      const res = await fetch("/api/content/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contentId,
          title: seoPackage?.seoTitle || topic,
          keywords: selectedKeywords,
          status: humanizedContent ? "humanized" : seoPackage ? "seo_ready" : "draft",
          seoPackage,
          humanizedContent,
          optimizedContent: seoPackage?.article || optimizedContent,
          source: "advanced_article",
          researchSummary,
          citationCheck,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed");
      toast.success("Saved to history!");
      window.location.href = "/dashboard";
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const goNext = () => {
    if (currentStep === 1 && !stepOutputs.step1) {
      return toast.error("Run brainstorm first");
    }
    if (currentStep < 6) {
      const next = currentStep + 1;
      const key = stepOutputKey(currentStep);
      const hasOutput = key && stepOutputs[key];
      if (!hasOutput) return toast.error(`Complete Step ${currentStep} first`);
      setCurrentStep(next);
      return;
    }
    if (currentStep === 6) {
      if (!stepOutputs.step6?.outline && !outlineDraft) {
        return toast.error("Generate or edit the outline first");
      }
      setCurrentStep(7);
      return;
    }
    if (currentStep === 7) {
      if (!rawDraft && !stepOutputs.step7?.article) {
        return toast.error("Generate the article first");
      }
      setCurrentStep(8);
      return;
    }
    if (currentStep === 8) {
      if (!humanizedContent) {
        return toast.error("Run WriteHuman first");
      }
      setFinished(true);
    }
  };

  const goBack = () => {
    if (finished) {
      setFinished(false);
      setCurrentStep(8);
      return;
    }
    if (currentStep > 1) setCurrentStep(currentStep - 1);
  };

  const stepContent = getStepContent(stepOutputs, currentStep);
  const showPipelineLoader =
    pipelinePhase !== "idle" && pipelinePhase !== "done" && !generating;
  const activeProgress = generating
    ? generateProgress
    : showPipelineLoader
      ? pipelineProgress
      : null;

  if (finished) {
    const fallbackContent =
      humanizedContent || seoPackage?.article || optimizedContent || rawDraft;

    return (
      <div className="max-w-5xl mx-auto space-y-6 pb-8">
        <Card className="!p-4 sm:!p-6">
          <ResearchSummaryPanel summary={researchSummary} />
        </Card>
        <Card elevated className="!p-5 sm:!p-8">
          {pipelineError && !seoPackage && (
            <div className="mb-4 p-3 rounded-input bg-warning/10 border border-warning/30 text-sm text-warning">
              Pipeline issue: {pipelineError}. Showing raw research-backed draft below.
            </div>
          )}
          <FinishStepPanel
            seoPackage={seoPackage}
            articleContent={fallbackContent}
            citationCheck={citationCheck}
            onSeoChange={(pkg) => {
              setSeoPackage(pkg);
              setOptimizedContent(pkg.article);
            }}
            onSave={handleSave}
            saving={saving}
          />
        </Card>
        <div className="flex justify-between gap-4">
          <Button variant="secondary" onClick={goBack}>
            <ArrowLeft className="w-4 h-4" /> Back to WriteHuman
          </Button>
          <Button onClick={handleSave} loading={saving}>
            <CheckCircle2 className="w-4 h-4" /> Save to History
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-8">
      <Card className="!p-4 sm:!p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wider text-text-muted">
              Advanced Article
            </p>
            <h2 className="font-heading text-lg text-text-primary mt-0.5">
              Step {currentStep} of {ADVANCED_WIZARD_STEP_COUNT}:{" "}
              {advancedStepLabel(currentStep)}
            </h2>
          </div>
          <Badge variant="primary">Semantic SEO Research</Badge>
        </div>
        <AdvancedArticleStepper currentStep={currentStep} />
      </Card>

      <Card elevated className="!p-5 sm:!p-8 min-h-[420px]">
        {activeProgress?.showLoader ? (
          <StepProgressLoader
            percent={activeProgress.progress}
            message={activeProgress.statusMessage}
            finishing={activeProgress.finishing}
            align="top"
          />
        ) : (
          <>
            {currentStep === 1 && (
              <div className="space-y-4">
                <div>
                  <label className="text-xs font-medium text-text-primary">
                    Article topic
                  </label>
                  <input
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    placeholder="e.g. Best project management tools for remote teams"
                    className="w-full mt-1 bg-surface-2 border border-border rounded-input px-3 py-2.5 text-sm"
                    disabled={!!sessionId}
                  />
                </div>
                {stepContent && (
                  <div className="bg-surface-2 border border-border rounded-card p-4 max-h-[40vh] overflow-y-auto">
                    <MarkdownContent content={stepContent} className="text-sm" />
                  </div>
                )}
                {!sessionId ? (
                  <Button
                    onClick={startSession}
                    loading={runningStep}
                    size="lg"
                    fullWidth
                  >
                    <Sparkles className="w-4 h-4" /> Start Research (Step 1)
                  </Button>
                ) : !stepOutputs.step1 ? (
                  <Button
                    onClick={() => runResearchStep(1)}
                    loading={runningStep}
                    size="lg"
                    fullWidth
                  >
                    <Sparkles className="w-4 h-4" /> Run Brainstorm
                  </Button>
                ) : null}
              </div>
            )}

            {currentStep >= 2 && currentStep <= 5 && (
              <div className="space-y-4">
                {stepContent ? (
                  <div className="bg-surface-2 border border-border rounded-card p-4 max-h-[50vh] overflow-y-auto">
                    <MarkdownContent content={stepContent} className="text-sm" />
                  </div>
                ) : (
                  <p className="text-sm text-text-muted">
                    Run Step {currentStep} to generate{" "}
                    {advancedStepLabel(currentStep).toLowerCase()}.
                  </p>
                )}
                <Button
                  onClick={() => runResearchStep(currentStep)}
                  loading={runningStep}
                  size="lg"
                  fullWidth
                >
                  <Sparkles className="w-4 h-4" />
                  {stepContent ? "Re-run" : "Run"} {advancedStepLabel(currentStep)}
                </Button>
              </div>
            )}

            {currentStep === 6 && (
              <div className="space-y-4">
                {!stepOutputs.step6?.outline && (
                  <Button
                    onClick={() => runResearchStep(6)}
                    loading={runningStep}
                    size="lg"
                    fullWidth
                  >
                    <Sparkles className="w-4 h-4" /> Generate Final Outline
                  </Button>
                )}
                <div>
                  <label className="text-xs font-medium text-text-primary">
                    Final outline (editable)
                  </label>
                  <textarea
                    value={outlineDraft}
                    onChange={(e) => setOutlineDraft(e.target.value)}
                    rows={16}
                    className="w-full mt-1 bg-surface-2 border border-border rounded-card p-4 text-sm font-mono resize-y min-h-[280px]"
                    placeholder="Outline will appear here after generation..."
                  />
                </div>
                <Button
                  onClick={approveOutline}
                  loading={runningStep}
                  size="lg"
                  fullWidth
                  disabled={!outlineDraft.trim()}
                >
                  <CheckCircle2 className="w-4 h-4" /> Approve Outline & Continue
                </Button>
              </div>
            )}

            {currentStep === 7 && (
              <div className="space-y-5">
                <p className="text-sm text-text-muted">
                  Research complete. Configure generation settings, then write the full
                  article. WriteHuman runs in Step 8 after the draft is ready.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="text-xs font-medium text-text-primary">Tone</label>
                    <Select
                      value={tone}
                      onChange={(e) => setTone(e.target.value as Tone)}
                      options={TONE_OPTIONS}
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-text-primary">
                      Target word count
                    </label>
                    <input
                      type="number"
                      min={500}
                      max={8000}
                      value={wordCount}
                      onChange={(e) => setWordCount(Number(e.target.value))}
                      className="w-full mt-1 bg-surface-2 border border-border rounded-input px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-text-primary">
                      Language
                    </label>
                    <Select
                      value={language}
                      onChange={(e) => setLanguage(e.target.value)}
                      options={LANGUAGE_OPTIONS}
                      className="mt-1"
                    />
                  </div>
                </div>

                {rawDraft && (
                  <div className="bg-surface-2 border border-border rounded-card p-4 max-h-48 overflow-y-auto">
                    <p className="text-[10px] uppercase text-text-muted mb-2">
                      Raw draft preview
                    </p>
                    <MarkdownContent content={rawDraft.slice(0, 2000)} className="text-sm" />
                  </div>
                )}

                <Button
                  onClick={() => generateArticle(!!rawDraft)}
                  loading={generating || showPipelineLoader}
                  size="lg"
                  fullWidth
                >
                  {rawDraft ? (
                    <>
                      <RefreshCw className="w-4 h-4" /> Retry Generate Full Article
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" /> Generate Full Article
                    </>
                  )}
                </Button>

                {rawDraft && (
                  <Button
                    variant="secondary"
                    onClick={() => setCurrentStep(8)}
                    size="lg"
                    fullWidth
                  >
                    Continue to WriteHuman <ArrowRight className="w-4 h-4" />
                  </Button>
                )}
              </div>
            )}

            {currentStep === 8 && (
              <HumanizeStepPanel
                originalContent={
                  seoPackage?.article || optimizedContent || rawDraft || stepContent
                }
                humanizedContent={humanizedContent}
                humanizing={humanizing}
                humanizeWarning={humanizeWarning}
                sourceLabel={
                  seoPackage ? "SEO optimized article" : "Research-backed draft"
                }
                onHumanize={handleHumanize}
                onCopyHumanized={handleCopyHumanized}
              />
            )}
          </>
        )}
      </Card>

      {!activeProgress?.showLoader && (
        <div className="flex items-center justify-between gap-4 sticky bottom-0 bg-background/95 backdrop-blur-sm py-3 border-t border-border -mx-1 px-1">
          <Button
            variant="secondary"
            onClick={goBack}
            disabled={currentStep === 1}
            className="min-w-[120px]"
          >
            <ArrowLeft className="w-4 h-4" /> Back
          </Button>

          {currentStep < ADVANCED_WIZARD_STEP_COUNT ? (
            <Button onClick={goNext} className="min-w-[140px]">
              Next <ArrowRight className="w-4 h-4" />
            </Button>
          ) : humanizedContent ? (
            <Button onClick={() => setFinished(true)} className="min-w-[140px]">
              Review & Export <ArrowRight className="w-4 h-4" />
            </Button>
          ) : null}
        </div>
      )}
    </div>
  );
}
