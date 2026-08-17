"use client";

interface CardProps {
  children: React.ReactNode;
  className?: string;
  elevated?: boolean;
}

export function Card({ children, className = "", elevated }: CardProps) {
  return (
    <div
      className={`rounded-card border border-border p-5 ${elevated ? "bg-surface-2 shadow-glow" : "bg-surface"} ${className}`}
    >
      {children}
    </div>
  );
}
