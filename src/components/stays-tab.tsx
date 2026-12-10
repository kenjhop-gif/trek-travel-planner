"use client";

import React, { useState } from "react";
import {
  BedDouble,
  CalendarClock,
  KeyRound,
  MapPin,
  Navigation,
  Pencil,
  Phone,
  Plus,
  Trash2,
  Wifi,
} from "lucide-react";
import { toast } from "sonner";
import { useTrek } from "@/lib/store";
import { Stay } from "@/lib/types";
import {
  calculateNights,
  formatDateTimeReadable,
  formatShortDate,
  getGoogleMapsDirectionsUrl,
} from "@/lib/utils";
import { CopyButton } from "./copy-button";
import { StayFormModal } from "./stay-form-modal";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";

interface StaysTabProps {
  tripId: string;
  tripStartDate: string;
  tripEndDate: string;
}

export function StaysTab({ tripId, tripStartDate, tripEndDate }: StaysTabProps) {
  const { getStaysForTrip, deleteStay } = useTrek();
  const stays = getStaysForTrip(tripId);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingStay, setEditingStay] = useState<Stay | null>(null);

  function handleAdd() {
    setEditingStay(null);
    setModalOpen(true);
  }

  function handleEdit(stay: Stay) {
    setEditingStay(stay);
    setModalOpen(true);
  }

  async function handleDelete(stay: Stay) {
    await deleteStay(stay.id);
    toast.success(`Removed "${stay.name}"`);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl font-semibold">Stays & Accommodations</h2>
          <p className="text-sm text-[var(--trek-muted)]">
            Check-in windows, door codes, Wi-Fi, and 1-tap Google Maps directions.
          </p>
        </div>
        <Button size="sm" onClick={handleAdd}>
          <Plus className="h-4 w-4" />
          Add Stay
        </Button>
      </div>

      {stays.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--trek-border)] bg-[var(--trek-surface)] p-10 text-center space-y-3">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--trek-surface-subtle)] text-[var(--trek-accent)]">
            <BedDouble className="h-5 w-5" />
          </div>
          <h3 className="font-serif text-lg font-semibold">No stays added yet</h3>
          <p className="text-sm text-[var(--trek-muted)] max-w-md mx-auto">
            Add your hotels or apartments so addresses, door codes, and directions are ready the
            moment you land.
          </p>
          <Button size="sm" onClick={handleAdd}>
            <Plus className="h-4 w-4" />
            Add First Stay
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          {stays.map((stay) => {
            const nights = calculateNights(stay.check_in, stay.check_out);
            const directionsUrl = getGoogleMapsDirectionsUrl({
              lat: stay.lat,
              lng: stay.lng,
              address: stay.address,
              name: stay.name,
            });

            return (
              <article
                key={stay.id}
                className="rounded-2xl border border-[var(--trek-border)] bg-[var(--trek-surface)] p-5 shadow-sm space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-serif text-xl font-semibold">{stay.name}</h3>
                      <Badge variant="accent" className="font-mono">
                        {nights} {nights === 1 ? "night" : "nights"}
                      </Badge>
                    </div>
                    <div className="flex items-start gap-1.5 text-sm text-[var(--trek-muted)]">
                      <MapPin className="h-4 w-4 shrink-0 mt-0.5 text-[var(--trek-accent)]" />
                      <span>{stay.address}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {stay.confirmation_code && (
                      <CopyButton
                        value={stay.confirmation_code}
                        label={`#${stay.confirmation_code}`}
                        toastMessage="Confirmation code copied"
                      />
                    )}
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleEdit(stay)}
                      aria-label="Edit stay"
                      className="h-8 w-8"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleDelete(stay)}
                      aria-label="Delete stay"
                      className="h-8 w-8 text-red-600 hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>

                {/* Check-in / Check-out strip */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-[var(--trek-border)] bg-[var(--trek-bg)] p-3.5">
                  <div>
                    <div className="text-xs text-[var(--trek-muted)]">Check-in</div>
                    <div className="font-mono text-sm font-medium mt-0.5">
                      {formatDateTimeReadable(stay.check_in)}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-[var(--trek-muted)]">Check-out</div>
                    <div className="font-mono text-sm font-medium mt-0.5">
                      {formatDateTimeReadable(stay.check_out)}
                    </div>
                  </div>
                </div>

                {/* Access Codes, Wi-Fi, Cancellation */}
                {(stay.access_codes || stay.wifi_details || stay.cancellation_deadline) && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {stay.access_codes && (
                      <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--trek-border)] bg-[var(--trek-surface-subtle)] px-3 py-2.5">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 text-xs text-[var(--trek-muted)]">
                            <KeyRound className="h-3.5 w-3.5 text-[var(--trek-accent)]" />
                            Access Code
                          </div>
                          <div className="font-mono text-xs font-medium truncate mt-0.5">
                            {stay.access_codes}
                          </div>
                        </div>
                        <CopyButton
                          value={stay.access_codes}
                          label="Copy"
                          toastMessage="Access code copied"
                          mono={false}
                        />
                      </div>
                    )}

                    {stay.wifi_details && (
                      <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--trek-border)] bg-[var(--trek-surface-subtle)] px-3 py-2.5">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 text-xs text-[var(--trek-muted)]">
                            <Wifi className="h-3.5 w-3.5 text-[var(--trek-accent)]" />
                            Wi-Fi
                          </div>
                          <div className="font-mono text-xs font-medium truncate mt-0.5">
                            {stay.wifi_details}
                          </div>
                        </div>
                        <CopyButton
                          value={stay.wifi_details}
                          label="Copy"
                          toastMessage="Wi-Fi details copied"
                          mono={false}
                        />
                      </div>
                    )}

                    {stay.cancellation_deadline && (
                      <div className="sm:col-span-2 flex items-center gap-2 text-xs text-[var(--trek-muted)]">
                        <CalendarClock className="h-3.5 w-3.5 text-[var(--trek-secondary)]" />
                        <span>
                          Free cancellation until{" "}
                          <strong className="font-mono text-[var(--trek-text)]">
                            {formatShortDate(stay.cancellation_deadline)}
                          </strong>
                        </span>
                      </div>
                    )}
                  </div>
                )}

                {stay.notes && (
                  <p className="text-xs leading-relaxed text-[var(--trek-muted)]">
                    {stay.notes}
                  </p>
                )}

                {/* Quick Actions */}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <CopyButton
                    value={stay.address}
                    label="Copy Address"
                    toastMessage="Address copied"
                    mono={false}
                    className="h-9 px-3 text-xs"
                  />

                  {stay.phone && (
                    <Button variant="outline" size="sm" asChild>
                      <a href={`tel:${stay.phone}`}>
                        <Phone className="h-3.5 w-3.5" />
                        Call Hotel
                      </a>
                    </Button>
                  )}

                  <Button variant="secondary" size="sm" asChild>
                    <a href={directionsUrl} target="_blank" rel="noopener noreferrer">
                      <Navigation className="h-3.5 w-3.5" />
                      Get Directions
                    </a>
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <StayFormModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        tripId={tripId}
        defaultStartDate={tripStartDate}
        defaultEndDate={tripEndDate}
        editingStay={editingStay}
      />
    </div>
  );
}
