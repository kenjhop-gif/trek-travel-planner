import * as React from "react";
import { cn } from "@/lib/utils";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: "default" | "accent" | "secondary" | "subtle" | "success" | "warning";
}

export function Badge({
  className,
  variant = "default",
  ...props
}: BadgeProps) {
  const variants: Record<NonNullable<BadgeProps["variant"]>, string> = {
    default:
      "border border-[var(--trek-border)] bg-[var(--trek-surface)] text-[var(--trek-text)]",
    accent:
      "bg-[var(--trek-accent)] text-[var(--trek-accent-fg)] border border-transparent",
    secondary:
      "bg-[var(--trek-secondary)] text-white border border-transparent",
    subtle:
      "bg-[var(--trek-surface-subtle)] text-[var(--trek-muted)] border border-[var(--trek-border)]",
    success:
      "bg-emerald-600/15 text-emerald-700 dark:text-emerald-300 border border-emerald-600/25",
    warning:
      "bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/30",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium",
        variants[variant],
        className
      )}
      {...props}
    />
  );
}
