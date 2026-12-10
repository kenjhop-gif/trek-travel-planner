"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface CopyButtonProps {
  value: string;
  toastMessage?: string;
  label?: string;
  className?: string;
  mono?: boolean;
}

export function CopyButton({
  value,
  toastMessage = "Copied to clipboard",
  label,
  className,
  mono = true,
}: CopyButtonProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      toast.success(toastMessage);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Unable to copy to clipboard");
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      title={`Copy ${value}`}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-lg border border-[var(--trek-border)] bg-[var(--trek-surface-subtle)] px-2.5 py-1 text-xs font-medium text-[var(--trek-text)] hover:border-[var(--trek-accent)] transition-[border-color,background-color,color] cursor-pointer",
        mono && "font-mono",
        className
      )}
    >
      {label ? <span>{label}</span> : <span>{value}</span>}
      {copied ? (
        <Check className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
      ) : (
        <Copy className="h-3.5 w-3.5 text-[var(--trek-muted)] shrink-0" />
      )}
    </button>
  );
}
