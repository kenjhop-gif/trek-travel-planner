"use client";

import React, { useState } from "react";
import {
  ArrowRight,
  Bus,
  Car,
  Clock,
  Pencil,
  Plane,
  Plus,
  TrainFront,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { lookupAirportTimezone } from "@/lib/airports";
import { useTrek } from "@/lib/store";
import { Flight, TransitType } from "@/lib/types";
import {
  calculateFlightDuration,
  calculateLayover,
  formatShortDateInZone,
  formatTimeInZone,
  getTimezoneShortName,
} from "@/lib/utils";
import { CopyButton } from "./copy-button";
import { FlightFormModal } from "./flight-form-modal";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";

interface FlightsTabProps {
  tripId: string;
  tripStartDate: string;
}

function TransitIcon({ type }: { type: TransitType }) {
  switch (type) {
    case "train":
      return <TrainFront className="h-4 w-4" />;
    case "car":
      return <Car className="h-4 w-4" />;
    case "transfer":
      return <Bus className="h-4 w-4" />;
    default:
      return <Plane className="h-4 w-4" />;
  }
}

export function FlightsTab({ tripId, tripStartDate }: FlightsTabProps) {
  const { getFlightsForTrip, deleteFlight } = useTrek();
  const legs = getFlightsForTrip(tripId);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingFlight, setEditingFlight] = useState<Flight | null>(null);

  function handleAdd() {
    setEditingFlight(null);
    setModalOpen(true);
  }

  function handleEdit(flight: Flight) {
    setEditingFlight(flight);
    setModalOpen(true);
  }

  async function handleDelete(flight: Flight) {
    await deleteFlight(flight.id);
    toast.success(
      `Removed ${flight.departure_airport} → ${flight.arrival_airport}`
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl font-semibold">Flights & Transit</h2>
          <p className="text-sm text-[var(--trek-muted)]">
            Confirmation codes, terminals, and automatic layover calculations.
          </p>
        </div>
        <Button size="sm" onClick={handleAdd}>
          <Plus className="h-4 w-4" />
          Add Flight / Transit
        </Button>
      </div>

      {legs.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--trek-border)] bg-[var(--trek-surface)] p-10 text-center space-y-3">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--trek-surface-subtle)] text-[var(--trek-accent)]">
            <Plane className="h-5 w-5" />
          </div>
          <h3 className="font-serif text-lg font-semibold">No transit legs yet</h3>
          <p className="text-sm text-[var(--trek-muted)] max-w-md mx-auto">
            Add your flights, trains, or transfers to keep boarding info and PNR codes a single
            tap away.
          </p>
          <Button size="sm" onClick={handleAdd}>
            <Plus className="h-4 w-4" />
            Add First Leg
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          {legs.map((leg, idx) => {
            const prevLeg = idx > 0 ? legs[idx - 1] : null;
            const layover = prevLeg
              ? calculateLayover(prevLeg.arrival_time, leg.departure_time)
              : null;
            const duration = calculateFlightDuration(
              leg.departure_time,
              leg.arrival_time
            );
            const depTz =
              leg.departure_timezone || lookupAirportTimezone(leg.departure_airport);
            const arrTz =
              leg.arrival_timezone || lookupAirportTimezone(leg.arrival_airport);
            const depTzLabel = getTimezoneShortName(leg.departure_time, depTz);
            const arrTzLabel = getTimezoneShortName(leg.arrival_time, arrTz);

            return (
              <React.Fragment key={leg.id}>
                {layover && (
                  <div className="flex items-center justify-center py-1">
                    <div className="inline-flex items-center gap-2 rounded-full border border-[var(--trek-border)] bg-[var(--trek-surface-subtle)] px-3.5 py-1 text-xs text-[var(--trek-muted)]">
                      <Clock className="h-3.5 w-3.5 text-[var(--trek-accent)]" />
                      <span>
                        Layover in{" "}
                        <strong className="font-mono text-[var(--trek-text)]">
                          {prevLeg?.arrival_airport}
                        </strong>
                      </span>
                      <span className="font-mono font-semibold text-[var(--trek-text)]">
                        {layover.label}
                      </span>
                    </div>
                  </div>
                )}

                <article className="rounded-2xl border border-[var(--trek-border)] bg-[var(--trek-surface)] p-5 shadow-sm space-y-4">
                  {/* Top Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--trek-border)]">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--trek-surface-subtle)] text-[var(--trek-accent)]">
                        <TransitIcon type={leg.type} />
                      </span>
                      <div>
                        <div className="text-sm font-semibold">
                          {leg.airline || "Transit"}
                          {leg.flight_number ? (
                            <span className="ml-2 font-mono text-xs text-[var(--trek-muted)]">
                              {leg.flight_number}
                            </span>
                          ) : null}
                        </div>
                        <div className="text-xs text-[var(--trek-muted)]">
                          {formatShortDateInZone(leg.departure_time, depTz)}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {leg.confirmation_code && (
                        <CopyButton
                          value={leg.confirmation_code}
                          label={`PNR ${leg.confirmation_code}`}
                          toastMessage="Confirmation code copied"
                        />
                      )}
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleEdit(leg)}
                        aria-label="Edit transit leg"
                        className="h-8 w-8"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDelete(leg)}
                        aria-label="Delete transit leg"
                        className="h-8 w-8 text-red-600 hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>

                  {/* Boarding Pass Route Grid */}
                  <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-4">
                    <div>
                      <div className="font-mono text-2xl sm:text-3xl font-semibold tracking-tight">
                        {leg.departure_airport}
                      </div>
                      <div className="font-mono text-sm text-[var(--trek-text)] mt-0.5">
                        {formatTimeInZone(leg.departure_time, depTz)}
                        {depTzLabel && (
                          <span className="ml-1.5 text-[11px] text-[var(--trek-muted)]">
                            {depTzLabel}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-[var(--trek-muted)]">
                        {formatShortDateInZone(leg.departure_time, depTz)}
                      </div>
                    </div>

                    <div className="flex flex-col items-center gap-1 px-2">
                      <span className="font-mono text-xs font-medium text-[var(--trek-muted)]">
                        {duration}
                      </span>
                      <div className="flex items-center gap-1.5 text-[var(--trek-accent)]">
                        <span className="h-1.5 w-1.5 rounded-full bg-current" />
                        <span className="h-px w-10 sm:w-20 bg-[var(--trek-border)]" />
                        <ArrowRight className="h-3.5 w-3.5" />
                      </div>
                      <span className="text-[11px] capitalize text-[var(--trek-muted)]">
                        {leg.type}
                      </span>
                    </div>

                    <div className="text-right">
                      <div className="font-mono text-2xl sm:text-3xl font-semibold tracking-tight">
                        {leg.arrival_airport}
                      </div>
                      <div className="font-mono text-sm text-[var(--trek-text)] mt-0.5">
                        {formatTimeInZone(leg.arrival_time, arrTz)}
                        {arrTzLabel && (
                          <span className="ml-1.5 text-[11px] text-[var(--trek-muted)]">
                            {arrTzLabel}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-[var(--trek-muted)]">
                        {formatShortDateInZone(leg.arrival_time, arrTz)}
                      </div>
                    </div>
                  </div>

                  {/* Metadata Badges & Notes */}
                  {(leg.terminal || leg.gate || leg.seat || leg.notes) && (
                    <div className="pt-2 space-y-2">
                      {(leg.terminal || leg.gate || leg.seat) && (
                        <div className="flex flex-wrap gap-2">
                          {leg.terminal && (
                            <Badge variant="subtle" className="font-mono">
                              Terminal {leg.terminal}
                            </Badge>
                          )}
                          {leg.gate && (
                            <Badge variant="subtle" className="font-mono">
                              Gate {leg.gate}
                            </Badge>
                          )}
                          {leg.seat && (
                            <Badge variant="subtle" className="font-mono">
                              Seat {leg.seat}
                            </Badge>
                          )}
                        </div>
                      )}
                      {leg.notes && (
                        <p className="text-xs leading-relaxed text-[var(--trek-muted)]">
                          {leg.notes}
                        </p>
                      )}
                    </div>
                  )}
                </article>
              </React.Fragment>
            );
          })}
        </div>
      )}

      <FlightFormModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        tripId={tripId}
        defaultDate={tripStartDate}
        editingFlight={editingFlight}
      />
    </div>
  );
}
