"use client";

import { CheckCircle2 } from "lucide-react";

export type FlowStep = "generate" | "keywords" | "seo" | "humanize" | "finish";

export const WORKFLOW_STEPS: {
  key: FlowStep;
  label: string;
  description: string;
}[] = [
  { key: "generate", label: "Generate", description: "Topic & AI content" },
  { key: "keywords", label: "Keywords", description: "Claude keywords" },
  { key: "seo", label: "SEO", description: "Claude SEO package" },
  { key: "humanize", label: "Humanize", description: "WriteHuman rewrite" },
  { key: "finish", label: "Finish", description: "Review & export" },
];

export function getWorkflowSteps(seoEnabled = true) {
  if (seoEnabled) return WORKFLOW_STEPS;
  return WORKFLOW_STEPS.filter((s) => s.key !== "keywords" && s.key !== "seo");
}

export function stepIndex(step: FlowStep, seoEnabled = true): number {
  return getWorkflowSteps(seoEnabled).findIndex((s) => s.key === step);
}

export function WorkflowStepper({
  currentStep,
  layout = "horizontal",
  seoEnabled = true,
}: {
  currentStep: FlowStep;
  layout?: "vertical" | "horizontal";
  seoEnabled?: boolean;
}) {
  const steps = getWorkflowSteps(seoEnabled);
  const currentIndex = stepIndex(currentStep, seoEnabled);

  if (layout === "horizontal") {
    return (
      <div className="w-full">
        <div className="flex items-start justify-between gap-1 sm:gap-0.5">
          {steps.map((step, i) => {
            const isDone = i < currentIndex;
            const isActive = step.key === currentStep;
            const isLast = i === steps.length - 1;
            const isReady = isDone || isActive;

            return (
              <div key={step.key} className="flex items-start flex-1 min-w-0">
                <div className="flex flex-col items-center flex-1 min-w-0">
                  <div
                    className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center shrink-0 transition-all ${
                      isDone
                        ? "bg-accent/20 text-accent ring-2 ring-accent/30"
                        : isActive
                          ? "bg-primary text-white ring-2 ring-primary/40 shadow-glow"
                          : "bg-surface-2 text-text-muted border border-border"
                    }`}
                  >
                    {isDone ? (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    ) : (
                      <span className="text-[10px] sm:text-xs font-bold">{i + 1}</span>
                    )}
                  </div>
                  <p
                    className={`text-[9px] sm:text-[10px] font-medium mt-1.5 text-center leading-tight ${
                      isActive
                        ? "text-primary"
                        : isDone
                          ? "text-text-primary"
                          : "text-text-muted"
                    }`}
                  >
                    {step.label}
                  </p>
                  <p className={`text-[8px] sm:text-[9px] text-center mt-0.5 hidden md:block leading-snug px-0.5 ${isReady ? "text-accent" : "text-text-muted"}`}>
                    {isReady ? "Ready" : "Draft"}
                  </p>
                </div>
                {!isLast && (
                  <div
                    className={`h-0.5 w-full max-w-[20px] sm:max-w-[28px] mt-3.5 sm:mt-4 mx-0.5 rounded-full shrink-0 ${
                      isDone ? "bg-accent/50" : "bg-border"
                    }`}
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-1">
      {steps.map((step, i) => {
        const isDone = i < currentIndex;
        const isActive = step.key === currentStep;
        const isLast = i === steps.length - 1;
        const isReady = isDone || isActive;

        return (
          <div key={step.key} className="flex gap-3">
            <div className="flex flex-col items-center">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                  isDone
                    ? "bg-accent/20 text-accent ring-2 ring-accent/30"
                    : isActive
                      ? "bg-primary text-white ring-2 ring-primary/40"
                      : "bg-surface-2 text-text-muted border border-border"
                }`}
              >
                {isDone ? (
                  <CheckCircle2 className="w-4 h-4" />
                ) : (
                  <span className="text-xs font-bold">{i + 1}</span>
                )}
              </div>
              {!isLast && (
                <div
                  className={`w-0.5 flex-1 min-h-[16px] my-1 rounded-full ${
                    isDone ? "bg-accent/50" : "bg-border"
                  }`}
                />
              )}
            </div>
            <div className={`pb-3 min-w-0 flex-1 ${isLast ? "pb-0" : ""}`}>
              <p
                className={`text-sm font-medium ${
                  isActive ? "text-primary" : isDone ? "text-text-primary" : "text-text-muted"
                }`}
              >
                {step.label}
              </p>
              <p className={`text-[11px] ${isReady ? "text-accent" : "text-text-muted"}`}>
                {isReady ? "Ready" : "Draft"}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
