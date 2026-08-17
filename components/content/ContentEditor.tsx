"use client";

import { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { Loader } from "@/components/ui/Loader";
import { MarkdownContent } from "@/components/ui/MarkdownContent";
import toast from "react-hot-toast";
import { ArrowLeft, ArrowRight, CheckCircle2 } from "lucide-react";
import {
  WorkflowStepper,
  getWorkflowSteps,
  stepIndex,
  type FlowStep,
} from "./WorkflowStepper";
import { HumanizeStepPanel } from "./HumanizeStepPanel";
import { GenerateStepPanel } from "./GenerateStepPanel";
import { KeywordsStepPanel } from "./KeywordsStepPanel";
import { SeoStepPanel } from "./SeoStepPanel";
import { FinishStepPanel } from "./FinishStepPanel";
import type {
  ContentType,
  ContentStatus,
  Tone,
  KeywordData,
  ContentItem,
  SEOOptimizedResult,
} from "@/types";
import type { CitationCheckResult } from "@/types/citation";
import type { AuthorCredential, NicheClassification } from "@/types/niche";

const SEO_STEP_ENABLED = process.env.NEXT_PUBLIC_ENABLE_SEO_STEP !== "false";

function stepFromContent(c: ContentItem): FlowStep {
  if (c.humanizedContent) return "finish";
  if (c.seoPackage || c.status === "seo_ready") return "humanize";
  if (c.status === "optimized" && c.optimizedContent) {
    return SEO_STEP_ENABLED ? "seo" : "humanize";
  }
  if (c.originalContent) {
    return SEO_STEP_ENABLED ? "keywords" : "humanize";
  }
  return "generate";
}

function pickPrimaryKeyword(
  selected: string[],
  suggestions: KeywordData[]
): string {
  if (!selected.length) return "";
  const ranked = selected.map((kw) => {
    const meta = suggestions.find((s) => s.keyword === kw);
    return { kw, volume: meta?.volume ?? 0, difficulty: meta?.difficulty ?? 50 };
  });
  ranked.sort((a, b) => b.volume - a.volume || a.difficulty - b.difficulty);
  return ranked[0].kw;
}

export function ContentEditor() {
  const searchParams = useSearchParams();

  const [topic, setTopic] = useState("");
  const [contentType, setContentType] = useState<ContentType>("medium");
  const [wordLimit, setWordLimit] = useState(1200);
  const [tone, setTone] = useState<Tone>("Professional");
  const [language, setLanguage] = useState("English");

  const [originalContent, setOriginalContent] = useState("");
  const [humanizedContent, setHumanizedContent] = useState("");
  const [optimizedContent, setOptimizedContent] = useState("");
  const [contentId, setContentId] = useState<string>();
  const [status, setStatus] = useState<ContentStatus>("draft");

  const [generating, setGenerating] = useState(false);
  const [keywordsOptimizing, setKeywordsOptimizing] = useState(false);
  const [humanizing, setHumanizing] = useState(false);
  const [saving, setSaving] = useState(false);

  const [flowStep, setFlowStep] = useState<FlowStep>("generate");
  const [selectedKeywords, setSelectedKeywords] = useState<string[]>([]);
  const [suggestedKeywords, setSuggestedKeywords] = useState<KeywordData[]>([]);
  const [keywordSeed, setKeywordSeed] = useState("");
  const [humanizeWarning, setHumanizeWarning] = useState<string>();
  const [seoPackage, setSeoPackage] = useState<SEOOptimizedResult>();
  const [seoOptimizing, setSeoOptimizing] = useState(false);
  const [seoWarning, setSeoWarning] = useState<string>();
  const [citationCheck, setCitationCheck] = useState<CitationCheckResult>();
  const [nicheClassification, setNicheClassification] = useState<NicheClassification>();
  const [classifying, setClassifying] = useState(false);
  const [disclaimer, setDisclaimer] = useState("");
  const [authorCredential, setAuthorCredential] = useState<AuthorCredential>({
    name: "",
    title: "",
  });

  const [loadingContent, setLoadingContent] = useState(false);
  const workflowSteps = getWorkflowSteps(SEO_STEP_ENABLED);

  useEffect(() => {
    const optimize = searchParams.get("optimize");
    if (optimize) {
      const stored = localStorage.getItem("selectedKeywords");
      if (stored) setSelectedKeywords(JSON.parse(stored));
    }
  }, [searchParams]);

  useEffect(() => {
    const id = searchParams.get("id");
    if (!id) return;

    let cancelled = false;
    const controller = new AbortController();
    setLoadingContent(true);

    fetch(`/api/content/get?id=${id}`, { signal: controller.signal })
      .then(async (res) => {
        const data = await res.json();
        if (cancelled) return;
        if (!res.ok || !data.content) {
          throw new Error(data.error || "Content not found");
        }
        const c = data.content as ContentItem;
        setContentId(c._id);
        setTopic(c.title || "");
        setOriginalContent(c.originalContent || "");
        setHumanizedContent(c.humanizedContent || "");
        setOptimizedContent(c.optimizedContent || "");
        setSeoPackage(
          c.seoPackage
            ? c.humanizedContent
              ? { ...c.seoPackage, article: c.humanizedContent }
              : c.seoPackage
            : undefined
        );
        setCitationCheck(c.citationCheck);
        setNicheClassification(c.nicheClassification);
        setDisclaimer(c.disclaimer || "");
        setAuthorCredential(c.authorCredential || { name: "", title: "" });
        setStatus(c.status || "draft");
        setSelectedKeywords(c.keywords || []);
        if (c.contentType) setContentType(c.contentType);
        setFlowStep(stepFromContent(c));
        toast.success("Saved content loaded");
      })
      .catch((err) => {
        if (cancelled) return;
        if (err instanceof Error && err.name === "AbortError") return;
        toast.error(
          err instanceof Error ? err.message : "Could not load content"
        );
      })
      .finally(() => {
        if (!cancelled) setLoadingContent(false);
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [searchParams]);

  const handleRegenerate = () => {
    setOriginalContent("");
    setHumanizedContent("");
    setOptimizedContent("");
    setSeoPackage(undefined);
    setCitationCheck(undefined);
    setNicheClassification(undefined);
    setDisclaimer("");
    setSelectedKeywords([]);
    setSuggestedKeywords([]);
    setKeywordSeed("");
    setStatus("draft");
  };

  const handleTopicChange = (value: string) => {
    setTopic(value);
    setNicheClassification(undefined);
  };

  const handleAnalyzeTopic = async () => {
    if (!topic.trim()) return toast.error("Enter a topic");
    setClassifying(true);
    setNicheClassification(undefined);
    try {
      const res = await fetch("/api/content/classify-niche", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic: topic.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setNicheClassification(data.classification);
      toast.success("Topic analyzed — review profile below");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Classification failed");
    } finally {
      setClassifying(false);
    }
  };

  const handleGenerate = async () => {
    if (!topic.trim()) return toast.error("Enter a topic");

    let classification = nicheClassification;
    if (!classification) {
      setClassifying(true);
      try {
        const classifyRes = await fetch("/api/content/classify-niche", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ topic: topic.trim() }),
        });
        const classifyData = await classifyRes.json();
        if (!classifyRes.ok) throw new Error(classifyData.error);
        classification = classifyData.classification;
        setNicheClassification(classification);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Classification failed");
        return;
      } finally {
        setClassifying(false);
      }
    }
    if (!classification) return;

    setGenerating(true);
    setOriginalContent("");
    setHumanizedContent("");
    setOptimizedContent("");
    setHumanizeWarning(undefined);
    setSeoPackage(undefined);
    setSeoWarning(undefined);
    setCitationCheck(undefined);
    try {
      const res = await fetch("/api/content/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic,
          contentType,
          wordLimit: contentType === "custom" ? wordLimit : undefined,
          tone,
          language,
          classification,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setOriginalContent(data.content);
      setHumanizedContent("");
      setOptimizedContent("");
      setHumanizeWarning(undefined);
      setSeoPackage(undefined);
      setSeoWarning(undefined);
      setCitationCheck(data.citationCheck);
      setNicheClassification(data.nicheClassification ?? classification);
      setDisclaimer(data.disclaimer || "");
      setContentId(data.contentId);
      setStatus("draft");
      setSelectedKeywords([]);
      setSuggestedKeywords([]);
      setKeywordSeed("");
      if (data.warning) toast(data.warning, { icon: "⚠️", duration: 6000 });
      if (data.citationCheck?.flaggedForReview?.length) {
        toast(
          `${data.citationCheck.flaggedForReview.length} claim(s) need review — see Finish step`,
          { icon: "⚠️", duration: 7000 }
        );
      }
      toast.success(
        SEO_STEP_ENABLED
          ? "Content generated! Click Next for keywords."
          : "Content generated! Click Next to humanize."
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Generation failed");
    } finally {
      setGenerating(false);
    }
  };

  const toggleKeyword = (keyword: string) => {
    setSelectedKeywords((prev) =>
      prev.includes(keyword)
        ? prev.filter((k) => k !== keyword)
        : [...prev, keyword]
    );
  };

  const handleOptimizeKeywords = async () => {
    const source = originalContent;
    if (!source) return toast.error("Generate content first");

    setKeywordsOptimizing(true);
    setOptimizedContent("");
    try {
      const kwRes = await fetch("/api/keywords/suggest-from-content", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: source.trim(), limit: 15 }),
      });
      const kwData = await kwRes.json();
      if (!kwRes.ok) throw new Error(kwData.error);

      const suggestions: KeywordData[] = kwData.keywords ?? [];
      setSuggestedKeywords(suggestions);
      setKeywordSeed(kwData.seed ?? "");

      if (!suggestions.length) {
        throw new Error("Could not find keywords for this content");
      }

      const ranked = [...suggestions].sort((a, b) => a.difficulty - b.difficulty);
      const keywords = ranked.slice(0, 5).map((k) => k.keyword);
      setSelectedKeywords(keywords);

      const optRes = await fetch("/api/content/optimize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: source, keywords, contentId }),
      });
      const optData = await optRes.json();
      if (!optRes.ok) throw new Error(optData.error);

      setOptimizedContent(optData.optimizedContent);
      setSeoPackage(undefined);
      setStatus("optimized");
      toast.success("Keywords added! Click Next for SEO.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Keyword optimization failed");
    } finally {
      setKeywordsOptimizing(false);
    }
  };

  const handleRunSeo = async () => {
    const article = optimizedContent;
    if (!article) return toast.error("Optimize keywords first");
    if (!selectedKeywords.length) {
      return toast.error("No keywords selected");
    }

    const primary = pickPrimaryKeyword(selectedKeywords, suggestedKeywords);
    if (!primary) {
      return toast.error("Could not determine primary keyword");
    }

    setSeoOptimizing(true);
    setSeoPackage(undefined);
    setSeoWarning(undefined);

    try {
      const res = await fetch("/api/content/seo-optimize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          article,
          topic,
          selectedKeywords,
          keywordSuggestions: suggestedKeywords,
          contentId,
          classification: nicheClassification,
        }),
      });
      const data = await res.json();
      if (data.skipped) {
        setSeoWarning(data.warning);
        toast(data.warning, { duration: 6000, icon: "⚠️" });
        return;
      }
      if (!res.ok) throw new Error(data.error);
      setSeoPackage(data.seoPackage);
      setOptimizedContent(data.seoPackage.article);
      setStatus("seo_ready");
      toast.success("SEO package ready! Click Next to humanize.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "SEO optimization failed");
    } finally {
      setSeoOptimizing(false);
    }
  };

  const handleHumanize = async () => {
    const textToHumanize =
      seoPackage?.article || optimizedContent || originalContent;
    if (!textToHumanize) return toast.error("No content to humanize");
    setHumanizing(true);
    setHumanizedContent("");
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
      if (data.humanizedContent && seoPackage) {
        setSeoPackage({ ...seoPackage, article: data.humanizedContent });
      }
      setStatus("humanized");
      if (data.humanizeWarning) {
        toast(data.humanizeWarning, { duration: 6000, icon: "⚠️" });
      } else {
        toast.success("Humanized! Click Next to finish.");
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
          status: humanizedContent ? "humanized" : seoPackage ? "seo_ready" : status,
          seoPackage,
          humanizedContent,
          optimizedContent: seoPackage?.article || optimizedContent,
          citationCheck,
          nicheClassification,
          disclaimer,
          authorCredential:
            authorCredential.name.trim() ? authorCredential : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed");
      toast.success("Saved to history!");
      // Full navigation avoids Next.js dev RSC chunk errors after long workflows
      window.location.href = "/dashboard";
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const goNext = () => {
    if (flowStep === "generate") {
      if (!originalContent) return toast.error("Generate content first");
      setFlowStep(SEO_STEP_ENABLED ? "keywords" : "humanize");
      return;
    }
    if (flowStep === "keywords") {
      if (!optimizedContent) return toast.error("Click Optimize Keywords first");
      setFlowStep("seo");
      return;
    }
    if (flowStep === "seo") {
      if (!seoPackage) return toast.error("Click Run SEO first");
      setFlowStep("humanize");
      return;
    }
    if (flowStep === "humanize") {
      if (!humanizedContent) return toast.error("Humanize content first");
      setFlowStep("finish");
      return;
    }
    const idx = stepIndex(flowStep, SEO_STEP_ENABLED);
    if (idx < workflowSteps.length - 1) {
      setFlowStep(workflowSteps[idx + 1].key);
    }
  };

  const goBack = () => {
    const idx = stepIndex(flowStep, SEO_STEP_ENABLED);
    if (idx > 0) setFlowStep(workflowSteps[idx - 1].key);
  };

  const currentStepNum = stepIndex(flowStep, SEO_STEP_ENABLED) + 1;
  const isFirst = flowStep === "generate";
  const isLast = flowStep === "finish";

  const humanizeSourceContent =
    seoPackage?.article || optimizedContent || originalContent;
  const finishContent =
    humanizedContent ||
    seoPackage?.article ||
    optimizedContent ||
    originalContent;
  const isViewMode = searchParams.get("mode") === "view";

  if (loadingContent) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <Loader text="Loading saved content..." />
      </div>
    );
  }

  if (isViewMode) {
    return (
      <div className="max-w-4xl mx-auto space-y-6 pb-8">
        <Card className="!p-5 sm:!p-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wider text-text-muted">
                Article Preview
              </p>
              <h2 className="font-heading text-lg text-text-primary mt-0.5">
                {topic || "Untitled content"}
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="primary">{status.toUpperCase()}</Badge>
              <Button
                variant="secondary"
                onClick={() => (window.location.href = "/history")}
              >
                Back to History
              </Button>
            </div>
          </div>

          {finishContent ? (
            <div className="rounded-card border border-border bg-surface-2/50 p-4 sm:p-6">
              <MarkdownContent content={finishContent} className="text-sm" />
            </div>
          ) : (
            <p className="text-text-muted">No article content available.</p>
          )}
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-8">
      <Card className="!p-4 sm:!p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wider text-text-muted">
              Content Workflow
            </p>
            <h2 className="font-heading text-lg text-text-primary mt-0.5">
              Step {currentStepNum} of {workflowSteps.length}:{" "}
              {workflowSteps[stepIndex(flowStep, SEO_STEP_ENABLED)]?.label}
            </h2>
          </div>
          <Badge variant="primary">
            {workflowSteps[stepIndex(flowStep, SEO_STEP_ENABLED)]?.description}
          </Badge>
        </div>
        <WorkflowStepper currentStep={flowStep} layout="horizontal" seoEnabled={SEO_STEP_ENABLED} />
      </Card>

      <Card elevated className="!p-5 sm:!p-8 min-h-[420px]">
        {flowStep === "generate" && (
          <GenerateStepPanel
            topic={topic}
            onTopicChange={handleTopicChange}
            contentType={contentType}
            onContentTypeChange={setContentType}
            wordLimit={wordLimit}
            onWordLimitChange={setWordLimit}
            tone={tone}
            onToneChange={setTone}
            language={language}
            onLanguageChange={setLanguage}
            generating={generating}
            classifying={classifying}
            originalContent={originalContent}
            nicheClassification={nicheClassification}
            onAnalyzeTopic={handleAnalyzeTopic}
            onClassificationChange={setNicheClassification}
            onGenerate={handleGenerate}
            onRegenerate={handleRegenerate}
          />
        )}

        {flowStep === "keywords" && SEO_STEP_ENABLED && (
          <KeywordsStepPanel
            sourceContent={originalContent}
            optimizedContent={optimizedContent}
            suggestions={suggestedKeywords}
            selectedKeywords={selectedKeywords}
            keywordSeed={keywordSeed}
            optimizing={keywordsOptimizing}
            onOptimizeKeywords={handleOptimizeKeywords}
            onToggleKeyword={toggleKeyword}
          />
        )}

        {flowStep === "seo" && SEO_STEP_ENABLED && (
          <SeoStepPanel
            sourceContent={optimizedContent}
            seoPackage={seoPackage}
            seoOptimizing={seoOptimizing}
            seoWarning={seoWarning}
            primaryKeyword={pickPrimaryKeyword(selectedKeywords, suggestedKeywords)}
            onRunSeo={handleRunSeo}
            onSeoChange={(pkg) => {
              setSeoPackage(pkg);
              setOptimizedContent(pkg.article);
            }}
          />
        )}

        {flowStep === "humanize" && (
          <HumanizeStepPanel
            originalContent={humanizeSourceContent}
            humanizedContent={humanizedContent}
            humanizing={humanizing}
            humanizeWarning={humanizeWarning}
            onHumanize={handleHumanize}
            onCopyHumanized={handleCopyHumanized}
          />
        )}

        {flowStep === "finish" && (
          <FinishStepPanel
            seoPackage={seoPackage}
            articleContent={finishContent}
            citationCheck={citationCheck}
            nicheClassification={nicheClassification}
            disclaimer={disclaimer}
            onDisclaimerChange={setDisclaimer}
            authorCredential={authorCredential}
            onAuthorCredentialChange={setAuthorCredential}
            onSeoChange={(pkg) => {
              setSeoPackage(pkg);
              setOptimizedContent(pkg.article);
            }}
            onSave={handleSave}
            saving={saving}
          />
        )}
      </Card>

      <div className="flex items-center justify-between gap-4 sticky bottom-0 bg-background/95 backdrop-blur-sm py-3 border-t border-border -mx-1 px-1">
        <Button
          variant="secondary"
          onClick={goBack}
          disabled={isFirst}
          className="min-w-[120px]"
        >
          <ArrowLeft className="w-4 h-4" /> Back
        </Button>

        {!isLast ? (
          <Button onClick={goNext} className="min-w-[140px]">
            Next <ArrowRight className="w-4 h-4" />
          </Button>
        ) : (
          <Button onClick={handleSave} loading={saving} className="min-w-[140px]">
            <CheckCircle2 className="w-4 h-4" /> Save to History
          </Button>
        )}
      </div>
    </div>
  );
}
