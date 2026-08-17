"use client";

import { Check } from "lucide-react";
import { ADVANCED_WIZARD_STEPS } from "@/types/advanced-article";

interface AdvancedArticleStepperProps {
  currentStep: number;
  layout?: "horizontal" | "vertical";
}

export function AdvancedArticleStepper({
  currentStep,
  layout = "horizontal",
}: AdvancedArticleStepperProps) {
  const isHorizontal = layout === "horizontal";

  return (
    <div
      className={
        isHorizontal
          ? "flex items-start justify-between gap-1 overflow-x-auto pb-2 scrollbar-thin"
          : "space-y-3"
      }
    >
      {ADVANCED_WIZARD_STEPS.map((step, index) => {
        const stepNum = index + 1;
        const done = currentStep > stepNum;
        const active = currentStep === stepNum;
        const upcoming = currentStep < stepNum;

        return (
          <div
            key={step.key}
            className={
              isHorizontal
                ? "flex flex-col items-center min-w-[72px] flex-1"
                : "flex items-center gap-3"
            }
          >
            <div className="flex items-center w-full">
              {isHorizontal && index > 0 && (
                <div
                  className={`h-0.5 flex-1 -mr-1 ${
                    done || active ? "bg-primary" : "bg-border"
                  }`}
                />
              )}
              <div
                className={`shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold border-2 transition-colors ${
                  done
                    ? "bg-primary border-primary text-white"
                    : active
                      ? "border-primary text-primary bg-primary/10"
                      : "border-border text-text-muted bg-surface"
                }`}
              >
                {done ? <Check className="w-4 h-4" /> : stepNum}
              </div>
              {isHorizontal && index < ADVANCED_WIZARD_STEPS.length - 1 && (
                <div
                  className={`h-0.5 flex-1 -ml-1 ${
                    done ? "bg-primary" : "bg-border"
                  }`}
                />
              )}
            </div>
            <div className={isHorizontal ? "text-center mt-2 px-1" : "min-w-0"}>
              <p
                className={`text-[11px] font-medium leading-tight ${
                  active
                    ? "text-primary"
                    : upcoming
                      ? "text-text-muted"
                      : "text-text-secondary"
                }`}
              >
                {step.label}
              </p>
              {!isHorizontal && (
                <p className="text-[10px] text-text-muted">{step.description}</p>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function advancedStepLabel(step: number): string {
  return ADVANCED_WIZARD_STEPS[step - 1]?.label ?? `Step ${step}`;
}
