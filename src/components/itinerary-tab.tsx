"use client";

import React, { useMemo, useState } from "react";
import {
  BedDouble,
  Calendar,
  Check,
  Clock,
  LogIn,
  LogOut,
  MapPin,
  Navigation,
  Plane,
  Plus,
  Star,
} from "lucide-react";
import { toast } from "sonner";
import { lookupAirportTimezone } from "@/lib/airports";
import { useTrek } from "@/lib/store";
import { Flight, Place, Stay, Trip } from "@/lib/types";
import {
  calculateFlightDuration,
  cn,
  extractDateStrInZone,
  extractLocalDateStr,
  formatTime,
  formatTimeInZone,
  getGoogleMapsDirectionsUrl,
  getTimezoneShortName,
  getTripDayList,
  PLACE_CATEGORY_META,
} from "@/lib/utils";
import { CopyButton } from "./copy-button";
import { PlaceFormModal } from "./place-form-modal";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { Select } from "./ui/input";

interface ItineraryTabProps {
  trip: Trip;
  flights: Flight[];
  stays: Stay[];
  places: Place[];
  dayFilter: string;
  onDayFilterChange: (day: string) => void;
  onSelectPin: (pinId: string | null) => void;
}

type TimelineEvent =
  | {
      id: string;
      sortTime: number;
      kind: "flight";
      flight: Flight;
    }
  | {
      id: string;
      sortTime: number;
      kind: "check_in" | "check_out";
      stay: Stay;
      isoTime: string;
    }
  | {
      id: string;
      sortTime: number;
      kind: "place";
      place: Place;
    };

export function ItineraryTab({
  trip,
  flights,
  stays,
  places,
  dayFilter,
  onDayFilterChange,
  onSelectPin,
}: ItineraryTabProps) {
  const { togglePlaceVisited, updatePlace } = useTrek();
  const [placeModalOpen, setPlaceModalOpen] = useState(false);
  const [modalDefaultDay, setModalDefaultDay] = useState<string | null>(null);

  const days = useMemo(
    () => getTripDayList(trip.start_date, trip.end_date),
    [trip.end_date, trip.start_date]
  );

  const visibleDays = useMemo(() => {
    if (dayFilter === "all") return days;
    return days.filter((d) => d.dateStr === dayFilter);
  }, [dayFilter, days]);

  const unassignedPlaces = useMemo(
    () => places.filter((p) => !p.assigned_day),
    [places]
  );

  function buildEventsForDay(dateStr: string): TimelineEvent[] {
    const events: TimelineEvent[] = [];

    flights.forEach((flight) => {
      const depTz =
        flight.departure_timezone || lookupAirportTimezone(flight.departure_airport);
      if (extractDateStrInZone(flight.departure_time, depTz) === dateStr) {
        events.push({
          id: `flt-${flight.id}`,
          sortTime: new Date(flight.departure_time).getTime(),
          kind: "flight",
          flight,
        });
      }
    });

    stays.forEach((stay) => {
      if (extractLocalDateStr(stay.check_in) === dateStr) {
        events.push({
          id: `in-${stay.id}`,
          sortTime: new Date(stay.check_in).getTime(),
          kind: "check_in",
          stay,
          isoTime: stay.check_in,
        });
      }
      if (extractLocalDateStr(stay.check_out) === dateStr) {
        events.push({
          id: `out-${stay.id}`,
          sortTime: new Date(stay.check_out).getTime(),
          kind: "check_out",
          stay,
          isoTime: stay.check_out,
        });
      }
    });

    // Place events are ordered after morning check-outs / before late-night flights using noon anchor unless sorted
    const dayEndSort = new Date(`${dateStr}T12:00:00`).getTime();
    places.forEach((place, index) => {
      if (place.assigned_day === dateStr) {
        events.push({
          id: `plc-${place.id}`,
          sortTime: dayEndSort + index,
          kind: "place",
          place,
        });
      }
    });

    return events.sort((a, b) => a.sortTime - b.sortTime);
  }

  function handleAddForDay(dateStr: string) {
    setModalDefaultDay(dateStr);
    setPlaceModalOpen(true);
  }

  async function handleAssignDay(place: Place, dateStr: string) {
    await updatePlace(place.id, { assigned_day: dateStr || null });
    if (dateStr) {
      const target = days.find((d) => d.dateStr === dateStr);
      toast.success(
        `Scheduled "${place.name}" on ${target ? target.label : dateStr}`
      );
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl font-semibold">Day-by-Day Itinerary</h2>
          <p className="text-sm text-[var(--trek-muted)]">
            Chronological timeline combining flights, hotel check-ins, and scheduled places.
          </p>
        </div>
        <Button
          size="sm"
          onClick={() => {
            setModalDefaultDay(dayFilter !== "all" ? dayFilter : days[0]?.dateStr ?? null);
            setPlaceModalOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          Add Place to Day
        </Button>
      </div>

      {/* Day Switcher Strip */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => onDayFilterChange("all")}
          className={cn(
            "whitespace-nowrap rounded-xl border px-3.5 py-2 text-xs font-medium transition-[background-color,border-color,color] cursor-pointer",
            dayFilter === "all"
              ? "border-[var(--trek-accent)] bg-[var(--trek-accent)] text-[var(--trek-accent-fg)] shadow-sm"
              : "border-[var(--trek-border)] bg-[var(--trek-surface)] text-[var(--trek-muted)] hover:text-[var(--trek-text)]"
          )}
        >
          All Days ({days.length})
        </button>

        {days.map((day) => {
          const active = dayFilter === day.dateStr;
          return (
            <button
              key={day.dateStr}
              type="button"
              onClick={() => onDayFilterChange(day.dateStr)}
              className={cn(
                "whitespace-nowrap rounded-xl border px-3.5 py-2 text-left transition-[background-color,border-color,color] cursor-pointer",
                active
                  ? "border-[var(--trek-accent)] bg-[var(--trek-accent)] text-[var(--trek-accent-fg)] shadow-sm"
                  : "border-[var(--trek-border)] bg-[var(--trek-surface)] text-[var(--trek-muted)] hover:text-[var(--trek-text)]"
              )}
            >
              <div className="text-xs font-semibold leading-tight">{day.label}</div>
              <div
                className={cn(
                  "text-[11px] leading-tight mt-0.5",
                  active ? "opacity-90" : "opacity-75"
                )}
              >
                {day.shortDate}
              </div>
            </button>
          );
        })}
      </div>

      {/* Chronological Day Sections */}
      <div className="space-y-6">
        {visibleDays.map((day) => {
          const events = buildEventsForDay(day.dateStr);
          return (
            <section
              key={day.dateStr}
              className="rounded-2xl border border-[var(--trek-border)] bg-[var(--trek-surface)] p-5 space-y-4 shadow-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--trek-border)]">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--trek-surface-subtle)] font-mono text-xs font-semibold text-[var(--trek-accent)]">
                    D{day.dayNumber}
                  </span>
                  <div>
                    <h3 className="font-serif text-lg font-semibold leading-tight">
                      {day.label} · {day.shortDate}
                    </h3>
                    <div className="font-mono text-[11px] text-[var(--trek-muted)]">
                      {day.dateStr}
                    </div>
                  </div>
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 text-xs"
                  onClick={() => handleAddForDay(day.dateStr)}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add to {day.label}
                </Button>
              </div>

              {events.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[var(--trek-border)] bg-[var(--trek-bg)] px-4 py-6 text-center text-xs text-[var(--trek-muted)]">
                  Nothing scheduled for {day.label} yet — add a place or leave it open for
                  spontaneous wandering.
                </div>
              ) : (
                <div className="relative pl-5 space-y-3 before:absolute before:left-1.5 before:top-2 before:bottom-2 before:w-px before:bg-[var(--trek-border)]">
                  {events.map((event) => {
                    if (event.kind === "flight") {
                      const f = event.flight;
                      const depTz =
                        f.departure_timezone || lookupAirportTimezone(f.departure_airport);
                      const depTzLabel = getTimezoneShortName(f.departure_time, depTz);
                      return (
                        <div
                          key={event.id}
                          className="relative rounded-xl border border-[var(--trek-border)] bg-[var(--trek-bg)] p-3.5 space-y-2"
                        >
                          <span className="absolute -left-[19px] top-4 h-2.5 w-2.5 rounded-full bg-[var(--trek-accent)] ring-4 ring-[var(--trek-surface)]" />
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <Plane className="h-4 w-4 text-[var(--trek-accent)]" />
                              <span className="font-mono text-sm font-semibold">
                                {formatTimeInZone(f.departure_time, depTz)}
                                {depTzLabel ? ` ${depTzLabel}` : ""}
                              </span>
                              <span className="font-mono text-sm font-semibold">
                                {f.departure_airport} → {f.arrival_airport}
                              </span>
                              <Badge variant="subtle" className="font-mono text-[11px]">
                                {calculateFlightDuration(f.departure_time, f.arrival_time)}
                              </Badge>
                            </div>
                            {f.confirmation_code && (
                              <CopyButton
                                value={f.confirmation_code}
                                label={`PNR ${f.confirmation_code}`}
                                toastMessage="Confirmation code copied"
                              />
                            )}
                          </div>
                          <div className="text-xs text-[var(--trek-muted)]">
                            {f.airline || "Transit"} {f.flight_number || ""}
                            {f.terminal ? ` · Terminal ${f.terminal}` : ""}
                            {f.gate ? ` · Gate ${f.gate}` : ""}
                          </div>
                        </div>
                      );
                    }

                    if (event.kind !== "place") {
                      const s = event.stay;
                      const isIn = event.kind === "check_in";
                      return (
                        <div
                          key={event.id}
                          className="relative rounded-xl border border-[var(--trek-border)] bg-[var(--trek-bg)] p-3.5 space-y-2"
                        >
                          <span className="absolute -left-[19px] top-4 h-2.5 w-2.5 rounded-full bg-[var(--trek-secondary)] ring-4 ring-[var(--trek-surface)]" />
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              {isIn ? (
                                <LogIn className="h-4 w-4 text-emerald-600 shrink-0" />
                              ) : (
                                <LogOut className="h-4 w-4 text-amber-600 shrink-0" />
                              )}
                              <span className="font-mono text-sm font-semibold">
                                {formatTime(event.isoTime)}
                              </span>
                              <span className="text-sm font-semibold truncate">
                                {isIn ? "Check in" : "Check out"}: {s.name}
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-7 text-xs"
                                onClick={() => onSelectPin(`stay:${s.id}`)}
                              >
                                <BedDouble className="h-3.5 w-3.5" />
                                Pin
                              </Button>
                              <Button variant="outline" size="sm" className="h-7 text-xs" asChild>
                                <a
                                  href={getGoogleMapsDirectionsUrl({
                                    lat: s.lat,
                                    lng: s.lng,
                                    address: s.address,
                                    name: s.name,
                                  })}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                >
                                  <Navigation className="h-3 w-3" />
                                  Directions
                                </a>
                              </Button>
                            </div>
                          </div>
                          <div className="text-xs text-[var(--trek-muted)]">{s.address}</div>
                        </div>
                      );
                    }

                    const p = event.place;
                    const meta = PLACE_CATEGORY_META[p.category];
                    return (
                      <div
                        key={event.id}
                        className={cn(
                          "relative rounded-xl border border-[var(--trek-border)] bg-[var(--trek-bg)] p-3.5 space-y-2",
                          p.visited && "opacity-75"
                        )}
                      >
                        <span
                          className="absolute -left-[19px] top-4 h-2.5 w-2.5 rounded-full ring-4 ring-[var(--trek-surface)]"
                          style={{ backgroundColor: meta.color }}
                        />
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="space-y-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className="inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium text-white"
                                style={{ backgroundColor: meta.color }}
                              >
                                {p.category}
                              </span>
                              {p.priority === "must_do" && (
                                <Badge variant="warning" className="text-[10px]">
                                  <Star className="h-2.5 w-2.5" />
                                  Must-Do
                                </Badge>
                              )}
                            </div>
                            <div
                              className={cn(
                                "text-sm font-semibold",
                                p.visited && "line-through"
                              )}
                            >
                              {p.name}
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            <Button
                              variant={p.visited ? "secondary" : "outline"}
                              size="sm"
                              className="h-7 text-xs"
                              onClick={() => togglePlaceVisited(p.id)}
                            >
                              <Check className="h-3 w-3" />
                              {p.visited ? "Visited" : "Visit"}
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 text-xs"
                              onClick={() => onSelectPin(`place:${p.id}`)}
                            >
                              <MapPin className="h-3 w-3" />
                              Map
                            </Button>
                            <Button variant="outline" size="sm" className="h-7 text-xs" asChild>
                              <a
                                href={getGoogleMapsDirectionsUrl({
                                  lat: p.lat,
                                  lng: p.lng,
                                  address: p.address,
                                  name: p.name,
                                })}
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                <Navigation className="h-3 w-3" />
                                Go
                              </a>
                            </Button>
                          </div>
                        </div>

                        {p.opening_hours && (
                          <div className="flex items-center gap-1.5 text-xs text-[var(--trek-muted)]">
                            <Clock className="h-3 w-3 text-[var(--trek-accent)]" />
                            <span>{p.opening_hours}</span>
                          </div>
                        )}
                        {p.notes && (
                          <p className="text-xs text-[var(--trek-muted)] leading-relaxed">
                            {p.notes}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          );
        })}
      </div>

      {/* Unassigned Places Quick Scheduler */}
      {unassignedPlaces.length > 0 && (
        <section className="rounded-2xl border border-[var(--trek-border)] bg-[var(--trek-surface)] p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-[var(--trek-accent)]" />
            <h3 className="font-serif text-lg font-semibold">
              Unassigned Places ({unassignedPlaces.length})
            </h3>
          </div>
          <p className="text-xs text-[var(--trek-muted)]">
            Assign any saved place below to slot it into your day-by-day timeline.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {unassignedPlaces.map((place) => (
              <div
                key={place.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-[var(--trek-border)] bg-[var(--trek-bg)] px-3.5 py-2.5"
              >
                <div className="min-w-0">
                  <div className="text-sm font-medium truncate">{place.name}</div>
                  <div className="text-xs text-[var(--trek-muted)]">{place.category}</div>
                </div>
                <Select
                  aria-label={`Assign day for ${place.name}`}
                  value=""
                  onChange={(e) => handleAssignDay(place, e.target.value)}
                  className="h-8 w-auto min-w-[120px] text-xs px-2"
                >
                  <option value="">Pick day...</option>
                  {days.map((d) => (
                    <option key={d.dateStr} value={d.dateStr}>
                      {d.label} ({d.shortDate})
                    </option>
                  ))}
                </Select>
              </div>
            ))}
          </div>
        </section>
      )}

      <PlaceFormModal
        open={placeModalOpen}
        onOpenChange={setPlaceModalOpen}
        trip={trip}
        defaultDay={modalDefaultDay}
      />
    </div>
  );
}
