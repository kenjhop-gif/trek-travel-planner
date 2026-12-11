"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Archive,
  ArchiveRestore,
  BedDouble,
  Calendar,
  MapPin,
  MoreHorizontal,
  Pencil,
  Plane,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { COVER_PHOTO_PRESETS } from "@/lib/seed-data";
import { useTrek } from "@/lib/store";
import { Trip } from "@/lib/types";
import { formatDateRange, getTripCountdown } from "@/lib/utils";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "./ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";

interface TripCardProps {
  trip: Trip;
  onEdit: (trip: Trip) => void;
}

export function TripCard({ trip, onEdit }: TripCardProps) {
  const { getFlightsForTrip, getStaysForTrip, archiveTrip, deleteTrip } = useTrek();
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const flightsCount = getFlightsForTrip(trip.id).length;
  const staysCount = getStaysForTrip(trip.id).length;
  const countdown = getTripCountdown(trip.start_date, trip.end_date);
  const coverSrc = trip.cover_image || COVER_PHOTO_PRESETS[0].url;
  const isArchived = trip.status === "archived";

  async function handleArchiveToggle() {
    await archiveTrip(trip.id, !isArchived);
    toast.success(isArchived ? `Restored "${trip.title}"` : `Archived "${trip.title}"`);
  }

  async function handleDelete() {
    await deleteTrip(trip.id);
    setConfirmDeleteOpen(false);
    toast.success(`Deleted "${trip.title}"`);
  }

  return (
    <>
      <article className="group relative flex flex-col overflow-hidden rounded-2xl border border-[var(--trek-border)] bg-[var(--trek-surface)] shadow-sm transition-[transform,border-color] duration-200 hover:-translate-y-0.5 hover:border-[var(--trek-accent)]/50">
        <Link href={`/trips/${trip.id}`} className="relative block aspect-[16/10] overflow-hidden">
          <img
            src={coverSrc}
            alt={trip.destination}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(180deg, rgba(15,23,42,0.12) 0%, rgba(15,23,42,0.28) 45%, rgba(15,23,42,0.86) 100%)",
            }}
          />

          <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2">
            <Badge
              variant={
                countdown.tone === "active"
                  ? "accent"
                  : countdown.tone === "upcoming"
                    ? "default"
                    : "subtle"
              }
              className="font-mono text-xs shadow-sm backdrop-blur-sm"
            >
              {countdown.label}
            </Badge>

            <span className="rounded-full bg-black/45 px-2.5 py-0.5 font-mono text-[11px] text-white backdrop-blur-sm">
              {trip.home_currency} → {trip.local_currency}
            </span>
          </div>

          <div className="absolute bottom-3.5 left-4 right-4 text-white">
            <div className="flex items-center gap-1.5 text-xs text-white/85 mb-1">
              <MapPin className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{trip.destination}</span>
            </div>
            <h2 className="font-serif text-xl sm:text-2xl font-semibold leading-tight tracking-tight line-clamp-2">
              {trip.title}
            </h2>
          </div>
        </Link>

        <div className="flex items-center justify-between gap-3 px-4 py-3.5">
          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--trek-text)]">
              <Calendar className="h-3.5 w-3.5 text-[var(--trek-accent)] shrink-0" />
              <span className="truncate">{formatDateRange(trip.start_date, trip.end_date)}</span>
            </div>
            <div className="flex items-center gap-3 text-xs text-[var(--trek-muted)]">
              <span className="inline-flex items-center gap-1">
                <Plane className="h-3.5 w-3.5" />
                <span className="font-mono">{flightsCount}</span>{" "}
                {flightsCount === 1 ? "leg" : "legs"}
              </span>
              <span className="inline-flex items-center gap-1">
                <BedDouble className="h-3.5 w-3.5" />
                <span className="font-mono">{staysCount}</span>{" "}
                {staysCount === 1 ? "stay" : "stays"}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <Button variant="outline" size="sm" asChild>
              <Link href={`/trips/${trip.id}`}>Open</Link>
            </Button>

            {isArchived && (
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Delete ${trip.title}`}
                onClick={() => setConfirmDeleteOpen(true)}
                className="h-8 w-8 text-red-600 hover:text-red-600"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            )}

            <DropdownMenu modal={false}>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Actions for ${trip.title}`}
                  className="h-8 w-8"
                >
                  <MoreHorizontal className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onSelect={() => onEdit(trip)}>
                  <Pencil className="h-4 w-4 text-[var(--trek-muted)]" />
                  Edit Trip
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={handleArchiveToggle}>
                  {isArchived ? (
                    <>
                      <ArchiveRestore className="h-4 w-4 text-[var(--trek-muted)]" />
                      Restore to Upcoming
                    </>
                  ) : (
                    <>
                      <Archive className="h-4 w-4 text-[var(--trek-muted)]" />
                      Archive Trip
                    </>
                  )}
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onSelect={() => {
                    window.setTimeout(() => setConfirmDeleteOpen(true), 0);
                  }}
                  className="text-red-600 focus:text-red-600"
                >
                  <Trash2 className="h-4 w-4" />
                  Delete Trip
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </article>

      <Dialog open={confirmDeleteOpen} onOpenChange={setConfirmDeleteOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Delete this trip?</DialogTitle>
            <DialogDescription>
              This permanently removes <strong>{trip.title}</strong> along with its flights and
              stays. This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmDeleteOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={handleDelete}>
              Delete Trip
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
