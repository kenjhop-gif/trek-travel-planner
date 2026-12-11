"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Cloud,
  Compass,
  Download,
  FolderArchive,
  HardDrive,
  Luggage,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Upload,
  WifiOff,
} from "lucide-react";
import { toast } from "sonner";
import { useTrek } from "@/lib/store";
import { cn, getTripCountdown } from "@/lib/utils";
import { CloudSyncModal } from "./cloud-sync-modal";
import { ThemeSwitcher } from "./theme-switcher";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";

interface AppShellProps {
  children: React.ReactNode;
  rightPanel?: React.ReactNode;
  headerLeft?: React.ReactNode;
  headerRight?: React.ReactNode;
  mobileBottomNav?: React.ReactNode;
}

export function AppShell({
  children,
  rightPanel,
  headerLeft,
  headerRight,
  mobileBottomNav,
}: AppShellProps) {
  const pathname = usePathname();
  const {
    trips,
    isDemoMode,
    exportDataJson,
    importDataJson,
    resetDemoData,
    syncConfigured,
    syncCode,
    syncStatus,
  } = useTrek();
  const [isOffline, setIsOffline] = useState(false);
  const [syncModalOpen, setSyncModalOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const syncStatus = () => setIsOffline(!navigator.onLine);
    syncStatus();
    window.addEventListener("online", syncStatus);
    window.addEventListener("offline", syncStatus);
    return () => {
      window.removeEventListener("online", syncStatus);
      window.removeEventListener("offline", syncStatus);
    };
  }, []);

  const upcomingTrips = trips.filter((t) => t.status === "upcoming");
  const archivedTrips = trips.filter((t) => t.status === "archived");

  function handleResetDemo() {
    resetDemoData();
    toast.success("Demo trips restored to defaults");
  }

  function handleExportBackup() {
    try {
      const json = exportDataJson();
      const blob = new Blob([json], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      const today = new Date().toISOString().slice(0, 10);
      a.href = url;
      a.download = `trek-backup-${today}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success("Exported Trek backup JSON");
    } catch {
      toast.error("Unable to export backup");
    }
  }

  async function handleImportFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const text = await file.text();
      const stats = importDataJson(text);
      toast.success(
        `Imported ${stats.tripsCount} trips, ${stats.flightsCount} transit legs, ${stats.staysCount} stays`
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Invalid backup JSON file");
    }
  }

  return (
    <div className="min-h-screen flex bg-[var(--trek-bg)] text-[var(--trek-text)]">
      {/* Compact Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col border-r border-[var(--trek-border)] bg-[var(--trek-surface)] sticky top-0 h-screen">
        <div className="flex items-center justify-between px-5 h-16 border-b border-[var(--trek-border)]">
          <Link href="/" className="flex items-center gap-2.5 group">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--trek-accent)] text-[var(--trek-accent-fg)] shadow-sm">
              <Compass className="h-5 w-5" />
            </span>
            <span className="font-serif text-xl font-semibold tracking-tight">
              Trek
            </span>
          </Link>
          {isDemoMode && (
            <Badge variant="subtle" className="text-[11px] px-2 py-0.5">
              Demo
            </Badge>
          )}
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
          <div className="space-y-1">
            <Link
              href="/"
              className={cn(
                "flex items-center justify-between rounded-xl px-3 py-2 text-sm font-medium transition-[background-color,color]",
                pathname === "/"
                  ? "bg-[var(--trek-surface-subtle)] text-[var(--trek-text)]"
                  : "text-[var(--trek-muted)] hover:bg-[var(--trek-surface-subtle)] hover:text-[var(--trek-text)]"
              )}
            >
              <span className="flex items-center gap-2.5">
                <Luggage className="h-4 w-4 text-[var(--trek-accent)]" />
                All Trips
              </span>
              <span className="font-mono text-xs text-[var(--trek-muted)]">
                {trips.length}
              </span>
            </Link>
          </div>

          {upcomingTrips.length > 0 && (
            <div>
              <div className="px-3 mb-2 text-xs font-medium text-[var(--trek-muted)]">
                Upcoming ({upcomingTrips.length})
              </div>
              <div className="space-y-1">
                {upcomingTrips.map((trip) => {
                  const active = pathname === `/trips/${trip.id}`;
                  const countdown = getTripCountdown(trip.start_date, trip.end_date);
                  return (
                    <Link
                      key={trip.id}
                      href={`/trips/${trip.id}`}
                      className={cn(
                        "block rounded-xl px-3 py-2 transition-[background-color,color]",
                        active
                          ? "bg-[var(--trek-surface-subtle)] text-[var(--trek-text)]"
                          : "text-[var(--trek-muted)] hover:bg-[var(--trek-surface-subtle)] hover:text-[var(--trek-text)]"
                      )}
                    >
                      <div className="text-sm font-medium truncate text-[var(--trek-text)]">
                        {trip.destination}
                      </div>
                      <div className="flex items-center justify-between gap-2 mt-0.5">
                        <span className="text-xs truncate">{trip.title}</span>
                        <span className="font-mono text-[11px] text-[var(--trek-accent)] shrink-0">
                          {countdown.label}
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          )}

          {archivedTrips.length > 0 && (
            <div>
              <div className="px-3 mb-2 flex items-center gap-1.5 text-xs font-medium text-[var(--trek-muted)]">
                <FolderArchive className="h-3.5 w-3.5" />
                Past Trips ({archivedTrips.length})
              </div>
              <div className="space-y-1">
                {archivedTrips.map((trip) => {
                  const active = pathname === `/trips/${trip.id}`;
                  return (
                    <Link
                      key={trip.id}
                      href={`/trips/${trip.id}`}
                      className={cn(
                        "block rounded-xl px-3 py-2 transition-[background-color,color]",
                        active
                          ? "bg-[var(--trek-surface-subtle)] text-[var(--trek-text)]"
                          : "text-[var(--trek-muted)] hover:bg-[var(--trek-surface-subtle)] hover:text-[var(--trek-text)]"
                      )}
                    >
                      <div className="text-sm font-medium truncate">{trip.destination}</div>
                      <div className="text-xs truncate opacity-80">{trip.title}</div>
                    </Link>
                  );
                })}
              </div>
            </div>
          )}
        </nav>

        <div className="border-t border-[var(--trek-border)] p-4 space-y-2.5">
          {isDemoMode ? (
            <div className="rounded-xl border border-[var(--trek-border)] bg-[var(--trek-bg)] p-3 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-medium">
                <Sparkles className="h-3.5 w-3.5 text-[var(--trek-accent)]" />
                Local-First Workspace
              </div>
              <p className="text-[11px] leading-relaxed text-[var(--trek-muted)]">
                Saved in this browser. Sync across devices or export JSON anytime.
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSyncModalOpen(true)}
                className="w-full h-8 text-xs justify-between px-2.5"
              >
                <span className="flex items-center gap-1.5">
                  <Cloud
                    className={cn(
                      "h-3.5 w-3.5",
                      syncCode && syncStatus === "synced"
                        ? "text-emerald-500"
                        : syncConfigured
                          ? "text-[var(--trek-accent)]"
                          : "text-[var(--trek-muted)]"
                    )}
                  />
                  {syncCode ? "Cloud Sync: Active" : "Set up Cloud Sync"}
                </span>
              </Button>
              <div className="grid grid-cols-2 gap-1.5">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleExportBackup}
                  className="h-8 text-xs px-2"
                >
                  <Download className="h-3 w-3" />
                  Export
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                  className="h-8 text-xs px-2"
                >
                  <Upload className="h-3 w-3" />
                  Import
                </Button>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleResetDemo}
                className="w-full h-7 text-[11px] text-[var(--trek-muted)]"
              >
                <RotateCcw className="h-3 w-3" />
                Reset Sample Trips
              </Button>
            </div>
          ) : (
            <div className="text-xs text-[var(--trek-muted)] px-1">
              Synced with Supabase
            </div>
          )}
        </div>
      </aside>

      {/* Main Content + Optional Persistent Right Map Panel */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="sticky top-0 z-30 h-16 border-b border-[var(--trek-border)] bg-[var(--trek-surface)]/90 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link href="/" className="lg:hidden flex items-center gap-2 shrink-0">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--trek-accent)] text-[var(--trek-accent-fg)]">
                <Compass className="h-4 w-4" />
              </span>
              <span className="font-serif text-lg font-semibold">Trek</span>
            </Link>
            {headerLeft && <div className="min-w-0">{headerLeft}</div>}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isOffline && (
              <Badge variant="warning" className="gap-1">
                <WifiOff className="h-3 w-3" />
                Offline
              </Badge>
            )}
            {isDemoMode && (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setSyncModalOpen(true)}
                  className="h-9 px-2.5 gap-1.5 rounded-full"
                  aria-label="Cloud sync across devices"
                >
                  {syncStatus === "syncing" ? (
                    <RefreshCw className="h-3.5 w-3.5 animate-spin text-[var(--trek-accent)]" />
                  ) : (
                    <Cloud
                      className={cn(
                        "h-3.5 w-3.5",
                        syncCode && syncStatus === "synced"
                          ? "text-emerald-500"
                          : "text-[var(--trek-muted)]"
                      )}
                    />
                  )}
                  <span className="hidden sm:inline text-xs">
                    {syncStatus === "syncing"
                      ? "Syncing…"
                      : syncCode && syncStatus === "synced"
                        ? "Synced"
                        : "Sync"}
                  </span>
                </Button>
                <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-9 px-2.5 gap-1.5 rounded-full"
                    aria-label="Backup and restore trips"
                  >
                    <HardDrive className="h-3.5 w-3.5 text-[var(--trek-muted)]" />
                    <span className="hidden sm:inline text-xs">Backup</span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  <DropdownMenuItem onClick={handleExportBackup}>
                    <Download className="h-4 w-4 text-[var(--trek-muted)]" />
                    Export Backup JSON
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => fileInputRef.current?.click()}>
                    <Upload className="h-4 w-4 text-[var(--trek-muted)]" />
                    Import Backup JSON
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleResetDemo}>
                    <RotateCcw className="h-4 w-4 text-[var(--trek-muted)]" />
                    Reset Sample Trips
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              </>
            )}
            {headerRight}
            <ThemeSwitcher />
          </div>
        </header>

        <input
          ref={fileInputRef}
          type="file"
          accept="application/json,.json"
          onChange={handleImportFileChange}
          className="hidden"
          aria-hidden="true"
        />

        <div className="flex-1 flex min-w-0">
          <main
            className={cn(
              "flex-1 min-w-0",
              mobileBottomNav ? "pb-24 lg:pb-10" : "pb-10"
            )}
          >
            {children}
          </main>

          {rightPanel && (
            <aside className="hidden xl:block w-[380px] 2xl:w-[420px] shrink-0 border-l border-[var(--trek-border)] bg-[var(--trek-surface)] sticky top-16 h-[calc(100vh-4rem)] overflow-y-auto">
              {rightPanel}
            </aside>
          )}
        </div>
      </div>

      {/* Mobile One-Handed Bottom Navigation */}
      {mobileBottomNav}

      <CloudSyncModal open={syncModalOpen} onOpenChange={setSyncModalOpen} />
    </div>
  );
}
