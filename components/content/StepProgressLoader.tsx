"use client";

import { useEffect, useRef, useState } from "react";

export function CircularProgress({ percent }: { percent: number }) {
  const size = 120;
  const stroke = 6;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (percent / 100) * circumference;

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={stroke}
          className="text-border"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="text-primary transition-[stroke-dashoffset] duration-300 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="text-2xl font-semibold text-text-primary tabular-nums">
          {Math.round(percent)}%
        </span>
      </div>
    </div>
  );
}

/**
 * Simulated progress while `active`; animates to 100% when `complete` flips true
 * after a run started. Pass complete as "!active && hasResult" so idle content
 * does not re-trigger the finish animation.
 */
export function useStepProgress(
  active: boolean,
  complete: boolean,
  messages: string[]
) {
  const [progress, setProgress] = useState(0);
  const [statusIndex, setStatusIndex] = useState(0);
  const [finishing, setFinishing] = useState(false);
  const startedRef = useRef(false);

  useEffect(() => {
    if (!active) return;

    startedRef.current = true;
    setFinishing(false);
    setProgress(5);

    const start = Date.now();
    const progressTimer = setInterval(() => {
      const elapsed = Date.now() - start;
      const simulated = Math.min(
        88,
        5 + 83 * (1 - Math.exp(-elapsed / 7000))
      );
      setProgress(simulated);
    }, 120);

    const statusTimer = setInterval(() => {
      setStatusIndex((i) => (i + 1) % messages.length);
    }, 2200);

    return () => {
      clearInterval(progressTimer);
      clearInterval(statusTimer);
    };
  }, [active, messages.length]);

  useEffect(() => {
    if (!complete || !startedRef.current) return;

    startedRef.current = false;
    setFinishing(true);
    setProgress(100);

    const doneTimer = setTimeout(() => setFinishing(false), 700);
    return () => clearTimeout(doneTimer);
  }, [complete]);

  useEffect(() => {
    if (!active && !complete && !finishing) {
      setProgress(0);
      setStatusIndex(0);
      startedRef.current = false;
    }
  }, [active, complete, finishing]);

  const showLoader = active || finishing;
  const statusMessage = finishing
    ? "Complete!"
    : (messages[statusIndex] ?? messages[0]);

  return { progress, statusMessage, showLoader, finishing };
}

export function StepProgressLoader({
  percent,
  message,
  finishing = false,
  align = "center",
}: {
  percent: number;
  message: string;
  finishing?: boolean;
  align?: "center" | "top";
}) {
  return (
    <div
      className={`flex flex-col items-center gap-5 text-center w-full ${
        align === "top" ? "justify-start pt-4 pb-8" : "justify-center py-8"
      }`}
    >
      <CircularProgress percent={percent} />
      <p
        className={`text-sm ${finishing ? "text-accent font-medium" : "text-text-secondary animate-pulse"}`}
      >
        {message}
      </p>
    </div>
  );
}
