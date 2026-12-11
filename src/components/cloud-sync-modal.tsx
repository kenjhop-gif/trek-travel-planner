"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Cloud,
  CloudOff,
  Copy,
  Download,
  Eye,
  EyeOff,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Unlink,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { type CloudSyncPreview, useTrek } from "@/lib/store";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "./ui/dialog";
import { Input } from "./ui/input";

interface CloudSyncModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const CODE_WORDS = [
  "lisbon",
  "porto",
  "alps",
  "kyoto",
  "amalfi",
  "atlas",
  "nordic",
  "sintra",
  "lagos",
  "osaka",
];

function generateReadableSyncCode(): string {
  const word = CODE_WORDS[Math.floor(Math.random() * CODE_WORDS.length)];
  const num = Math.floor(1000 + Math.random() * 9000);
  return `trek-${word}-${num}`;
}

export function CloudSyncModal({ open, onOpenChange }: CloudSyncModalProps) {
  const {
    trips,
    flights,
    stays,
    places,
    syncConfigured,
    syncCode,
    syncStatus,
    lastSyncedAt,
    hasPrePullBackup,
    peekCloudSync,
    restorePrePullBackup,
    enableCloudSync,
    disableCloudSync,
    syncNow,
  } = useTrek();

  const [codeInput, setCodeInput] = useState("");
  const [showCode, setShowCode] = useState(false);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [pendingPreview, setPendingPreview] = useState<{
    code: string;
    preview: CloudSyncPreview;
  } | null>(null);

  const isWorking = busy || syncStatus === "syncing";

  async function handleRecheck() {
    setBusy(true);
    try {
      await syncNow("auto");
    } finally {
      setBusy(false);
    }
  }

  async function handleConnect(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = codeInput.trim();
    if (trimmed.length < 4) {
      toast.error("Please enter a sync code with at least 4 characters.");
      return;
    }
    setBusy(true);
    try {
      const preview = await peekCloudSync(trimmed);
      if (!preview.configured) {
        toast.error(
          preview.error || "Cloud storage is not connected on Vercel yet."
        );
        return;
      }
      if (preview.error) {
        toast.error(preview.error);
        return;
      }

      if (!preview.found) {
        const res = await enableCloudSync(trimmed, "push");
        if (!res.ok) {
          toast.error(res.error || "Unable to upload trips to cloud.");
        } else {
          toast.success("Synced! Saved this device's trips to the cloud.");
        }
        return;
      }

      setPendingPreview({ code: trimmed, preview });
    } finally {
      setBusy(false);
    }
  }

  async function handleConfirmChoice(mode: "pull" | "push") {
    if (!pendingPreview) return;
    setBusy(true);
    try {
      const res = await enableCloudSync(pendingPreview.code, mode);
      if (!res.ok) {
        toast.error(res.error || "Unable to complete sync.");
      } else {
        setPendingPreview(null);
        if (res.direction === "pulled") {
          toast.success("Synced! Pulled cloud trips onto this device.");
        } else {
          toast.success("Synced! Pushed this device's trips to the cloud.");
        }
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleSyncAction(mode: "auto" | "push" | "pull") {
    setBusy(true);
    try {
      const res = await syncNow(mode);
      if (!res.ok) {
        toast.error(res.error || "Sync failed.");
      } else if (res.direction === "pulled") {
        toast.success("Pulled latest trips from the cloud.");
      } else if (res.direction === "pushed") {
        toast.success("Pushed this device's trips to the cloud.");
      } else {
        toast.success("Already up to date.");
      }
    } finally {
      setBusy(false);
    }
  }

  function handleRestoreBackup() {
    const res = restorePrePullBackup();
    if (res.ok) {
      toast.success(
        `Restored local backup (${res.tripsCount ?? 0} trips) from before the last cloud pull.`
      );
    } else {
      toast.error("No pre-pull local backup available.");
    }
  }

  async function handleCopyCode() {
    if (!syncCode) return;
    try {
      await navigator.clipboard.writeText(syncCode);
      setCopied(true);
      toast.success("Sync code copied");
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Unable to copy code");
    }
  }

  function handleDisconnect() {
    setPendingPreview(null);
    disableCloudSync();
    toast.success("Cloud sync disconnected on this device");
  }

  const formattedLastSync = lastSyncedAt
    ? new Date(lastSyncedAt).toLocaleTimeString([], {
        hour: "numeric",
        minute: "2-digit",
      })
    : null;

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) setPendingPreview(null);
        onOpenChange(nextOpen);
      }}
    >
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Cloud className="h-5 w-5 text-[var(--trek-accent)]" />
            Cloud Sync (Desktop ↔ Phone)
          </DialogTitle>
          <DialogDescription>
            Keep trips, stays, places, and packing lists automatically synced across your devices.
          </DialogDescription>
        </DialogHeader>

        {hasPrePullBackup && (
          <div className="mt-2 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 flex items-center justify-between gap-3">
            <div className="flex items-start gap-2 min-w-0">
              <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
              <div className="text-xs leading-snug">
                <div className="font-medium text-[var(--trek-text)]">
                  Previous local trips backed up
                </div>
                <div className="text-[11px] text-[var(--trek-muted)]">
                  Saved automatically before the last cloud pull.
                </div>
              </div>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={handleRestoreBackup}
              className="shrink-0 h-8 text-xs"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Restore
            </Button>
          </div>
        )}

        {!syncConfigured ? (
          <div className="space-y-4 mt-2">
            <div className="rounded-xl border border-[var(--trek-border)] bg-[var(--trek-bg)] p-4 space-y-2.5">
              <div className="flex items-center gap-2 text-sm font-medium">
                <CloudOff className="h-4 w-4 text-amber-500 shrink-0" />
                Cloud storage not connected yet
              </div>
              <p className="text-xs leading-relaxed text-[var(--trek-muted)]">
                To enable free automatic sync across desktop and phone, connect an{" "}
                <strong className="text-[var(--trek-text)]">Upstash Redis</strong>{" "}
                database in Vercel:
              </p>
              <ol className="text-xs space-y-1.5 list-decimal list-inside text-[var(--trek-text)]">
                <li>
                  Open your project in the <span className="font-medium">Vercel Dashboard</span> →{" "}
                  <span className="font-medium">Storage</span> tab.
                </li>
                <li>
                  Click <span className="font-medium">Create Database</span> → choose{" "}
                  <span className="font-medium">Upstash Redis</span> (free tier) →{" "}
                  <span className="font-medium">Connect</span> to this project.
                </li>
                <li>
                  Trigger a <span className="font-medium">Redeploy</span> in Vercel, then re-open this dialog.
                </li>
              </ol>
            </div>

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={handleRecheck}
                disabled={isWorking}
              >
                <RefreshCw
                  className={isWorking ? "h-4 w-4 animate-spin" : "h-4 w-4"}
                />
                Re-check Connection
              </Button>
            </div>
          </div>
        ) : pendingPreview ? (
          <div className="space-y-4 mt-2">
            <div className="rounded-xl border border-[var(--trek-border)] bg-[var(--trek-bg)] p-3.5 space-y-2.5">
              <div className="text-xs font-medium text-[var(--trek-text)]">
                Existing cloud data found for{" "}
                <code className="font-mono text-[var(--trek-accent)]">
                  {pendingPreview.code}
                </code>
              </div>
              <div className="space-y-1.5 text-xs">
                <div className="rounded-lg border border-[var(--trek-border)] bg-[var(--trek-surface)] px-3 py-2">
                  <div className="font-medium text-[var(--trek-text)]">
                    This Device
                  </div>
                  <div className="text-[11px] text-[var(--trek-muted)]">
                    {trips.length} trips · {flights.length} flights ·{" "}
                    {stays.length} stays · {places.length} places
                  </div>
                </div>
                <div className="rounded-lg border border-[var(--trek-border)] bg-[var(--trek-surface)] px-3 py-2">
                  <div className="font-medium text-[var(--trek-text)]">
                    Cloud Backup
                  </div>
                  <div className="text-[11px] text-[var(--trek-muted)]">
                    {pendingPreview.preview.tripsCount} trips ·{" "}
                    {pendingPreview.preview.flightsCount} flights ·{" "}
                    {pendingPreview.preview.staysCount} stays ·{" "}
                    {pendingPreview.preview.placesCount} places
                  </div>
                </div>
              </div>
              <p className="text-[11px] text-[var(--trek-muted)] leading-relaxed">
                Choose which version to keep first before automatic syncing starts:
              </p>
            </div>

            <div className="space-y-2">
              <Button
                type="button"
                className="w-full"
                onClick={() => handleConfirmChoice("pull")}
                disabled={isWorking}
              >
                <Download className="h-4 w-4" />
                Pull Cloud → This Device
              </Button>
              <Button
                type="button"
                variant="outline"
                className="w-full"
                onClick={() => handleConfirmChoice("push")}
                disabled={isWorking}
              >
                <Upload className="h-4 w-4" />
                Push This Device → Cloud
              </Button>
            </div>

            <div className="flex justify-start">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setPendingPreview(null)}
                disabled={isWorking}
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back
              </Button>
            </div>
          </div>
        ) : !syncCode ? (
          <form onSubmit={handleConnect} className="space-y-4 mt-2">
            <div className="space-y-2">
              <label className="text-xs font-medium text-[var(--trek-text)]">
                Personal Sync Code
              </label>
              <div className="flex gap-2">
                <Input
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value)}
                  placeholder="e.g. trek-lisbon-4829"
                  autoComplete="off"
                  autoCapitalize="none"
                  spellCheck={false}
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setCodeInput(generateReadableSyncCode())}
                  className="shrink-0"
                >
                  <Sparkles className="h-4 w-4" />
                  Generate
                </Button>
              </div>
              <p className="text-xs text-[var(--trek-muted)] leading-relaxed">
                Enter the same sync code on your desktop and your phone to pair them automatically.
              </p>
            </div>

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="ghost"
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isWorking}>
                {isWorking ? (
                  <RefreshCw className="h-4 w-4 animate-spin" />
                ) : (
                  <Cloud className="h-4 w-4" />
                )}
                Connect &amp; Sync
              </Button>
            </div>
          </form>
        ) : (
          <div className="space-y-4 mt-2">
            <div className="rounded-xl border border-[var(--trek-border)] bg-[var(--trek-bg)] p-3.5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[var(--trek-muted)]">
                  Status
                </span>
                <div className="flex items-center gap-2">
                  {formattedLastSync && (
                    <span className="text-[11px] text-[var(--trek-muted)]">
                      Last synced {formattedLastSync}
                    </span>
                  )}
                  <Badge
                    variant={
                      syncStatus === "synced"
                        ? "default"
                        : syncStatus === "offline" || syncStatus === "error"
                          ? "warning"
                          : "subtle"
                    }
                    className="text-[11px]"
                  >
                    {syncStatus === "syncing"
                      ? "Syncing…"
                      : syncStatus === "synced"
                        ? "Synced"
                        : syncStatus === "offline"
                          ? "Offline"
                          : syncStatus === "error"
                            ? "Error"
                            : "Connected"}
                  </Badge>
                </div>
              </div>

              <div className="space-y-1">
                <div className="text-xs font-medium text-[var(--trek-muted)]">
                  Sync Code (enter on your phone too)
                </div>
                <div className="flex items-center gap-1.5">
                  <code className="flex-1 rounded-lg border border-[var(--trek-border)] bg-[var(--trek-surface)] px-2.5 py-1.5 font-mono text-xs truncate">
                    {showCode ? syncCode : "••••••••••••••••"}
                  </code>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setShowCode((s) => !s)}
                    aria-label={showCode ? "Hide sync code" : "Show sync code"}
                    className="h-8 px-2.5"
                  >
                    {showCode ? (
                      <EyeOff className="h-3.5 w-3.5" />
                    ) : (
                      <Eye className="h-3.5 w-3.5" />
                    )}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleCopyCode}
                    aria-label="Copy sync code"
                    className="h-8 px-2.5"
                  >
                    {copied ? (
                      <Check className="h-3.5 w-3.5 text-emerald-500" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </Button>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <Button
                type="button"
                className="w-full"
                onClick={() => handleSyncAction("auto")}
                disabled={isWorking}
              >
                <RefreshCw
                  className={isWorking ? "h-4 w-4 animate-spin" : "h-4 w-4"}
                />
                Sync Now
              </Button>

              <div className="grid grid-cols-2 gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => handleSyncAction("push")}
                  disabled={isWorking}
                  className="text-xs"
                >
                  <Upload className="h-3.5 w-3.5" />
                  Push Device → Cloud
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => handleSyncAction("pull")}
                  disabled={isWorking}
                  className="text-xs"
                >
                  <Download className="h-3.5 w-3.5" />
                  Pull Cloud → Device
                </Button>
              </div>
            </div>

            <div className="pt-1 border-t border-[var(--trek-border)] flex justify-between items-center">
              <span className="text-[11px] text-[var(--trek-muted)]">
                Auto-syncs on edits &amp; app resume
              </span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleDisconnect}
                className="h-8 text-xs text-rose-500 hover:text-rose-600"
              >
                <Unlink className="h-3.5 w-3.5" />
                Disconnect
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
