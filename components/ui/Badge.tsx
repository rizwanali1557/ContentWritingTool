"use client";

interface BadgeProps {
  children: React.ReactNode;
  variant?: "default" | "success" | "warning" | "danger" | "primary";
  className?: string;
  onClick?: () => void;
}

const variants = {
  default: "bg-surface-2 text-text-secondary border-border",
  success: "bg-accent/20 text-accent",
  warning: "bg-warning/20 text-warning",
  danger: "bg-danger/20 text-danger",
  primary: "bg-primary/20 text-primary",
};

export function Badge({
  children,
  variant = "default",
  className = "",
  onClick,
}: BadgeProps) {
  return (
    <span
      onClick={onClick}
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${variants[variant]} ${onClick ? "cursor-pointer hover:opacity-80" : ""} ${className}`}
    >
      {children}
    </span>
  );
}
