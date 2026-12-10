"use client";

import React, { useMemo, useState } from "react";
import {
  Check,
  Clock,
  ExternalLink,
  MapPin,
  Navigation,
  Pencil,
  Plus,
  Star,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { useTrek } from "@/lib/store";
import { Place, PlaceCategory, Stay, Trip } from "@/lib/types";
import {
  calculateDistanceKm,
  cn,
  formatDistanceFromStay,
  getGoogleMapsDirectionsUrl,
  getTripDayList,
  PLACE_CATEGORY_META,
} from "@/lib/utils";
import { PlaceFormModal } from "./place-form-modal";
import { TripMap } from "./trip-map";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";

interface PlacesTabProps {
  trip: Trip;
  stays: Stay[];
  selectedPinId: string | null;
  onSelectPin: (pinId: string | null) => void;
  dayFilter: string;
  onDayFilterChange: (day: string) => void;
}

const CATEGORIES: PlaceCategory[] = [
  "Food",
  "Sights",
  "Nature",
  "Museum",
  "Nightlife",
  "Shopping",
];

export function PlacesTab({
  trip,
  stays,
  selectedPinId,
  onSelectPin,
  dayFilter,
  onDayFilterChange,
}: PlacesTabProps) {
  const { getPlacesForTrip, togglePlaceVisited, deletePlace } = useTrek();
  const places = getPlacesForTrip(trip.id);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingPlace, setEditingPlace] = useState<Place | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<PlaceCategory | "all">("all");
  const [mustDoOnly, setMustDoOnly] = useState(false);
  const [hideVisited, setHideVisited] = useState(false);

  const days = useMemo(
    () => getTripDayList(trip.start_date, trip.end_date),
    [trip.end_date, trip.start_date]
  );

  const dayLabelMap = useMemo(() => {
    const map = new Map<string, string>();
    days.forEach((d) => map.set(d.dateStr, `${d.label} · ${d.shortDate}`));
    return map;
  }, [days]);

  const primaryStay = useMemo(
    () => stays.find((s) => s.lat != null && s.lng != null) ?? null,
    [stays]
  );

  const filteredPlaces = useMemo(() => {
    return places.filter((p) => {
      if (categoryFilter !== "all" && p.category !== categoryFilter) return false;
      if (mustDoOnly && p.priority !== "must_do") return false;
      if (hideVisited && p.visited) return false;
      if (dayFilter !== "all" && p.assigned_day !== dayFilter) return false;
      return true;
    });
  }, [categoryFilter, dayFilter, hideVisited, mustDoOnly, places]);

  function handleAdd() {
    setEditingPlace(null);
    setModalOpen(true);
  }

  function handleEdit(place: Place) {
    setEditingPlace(place);
    setModalOpen(true);
  }

  async function handleDelete(place: Place) {
    await deletePlace(place.id);
    if (selectedPinId === `place:${place.id}`) {
      onSelectPin(null);
    }
    toast.success(`Removed "${place.name}"`);
  }

  const visitedCount = places.filter((p) => p.visited).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl font-semibold">Places to Visit & Map</h2>
          <p className="text-sm text-[var(--trek-muted)]">
            <span className="font-mono">{visitedCount}</span> of{" "}
            <span className="font-mono">{places.length}</span> visited · Saved spots appear on
            the interactive map.
          </p>
        </div>
        <Button size="sm" onClick={handleAdd}>
          <Plus className="h-4 w-4" />
          Add Place
        </Button>
      </div>

      {/* Inline Map for Mobile / Tablet (< xl where persistent right panel hides) */}
      <div className="xl:hidden rounded-2xl border border-[var(--trek-border)] bg-[var(--trek-surface)] overflow-hidden">
        <TripMap
          trip={trip}
          stays={stays}
          places={places}
          selectedPinId={selectedPinId}
          onSelectPin={onSelectPin}
          dayFilter={dayFilter}
          onDayFilterChange={onDayFilterChange}
          compact
        />
      </div>

      {/* Category & Priority Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setCategoryFilter("all")}
          className={cn(
            "rounded-full px-3 py-1 text-xs font-medium border transition-[background-color,border-color,color] cursor-pointer",
            categoryFilter === "all"
              ? "border-[var(--trek-accent)] bg-[var(--trek-accent)] text-[var(--trek-accent-fg)]"
              : "border-[var(--trek-border)] bg-[var(--trek-surface)] text-[var(--trek-muted)] hover:text-[var(--trek-text)]"
          )}
        >
          All ({places.length})
        </button>
        {CATEGORIES.map((cat) => {
          const active = categoryFilter === cat;
          const meta = PLACE_CATEGORY_META[cat];
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(active ? "all" : cat)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium border transition-[background-color,border-color,color] cursor-pointer",
                active
                  ? "border-[var(--trek-text)] bg-[var(--trek-text)] text-[var(--trek-bg)]"
                  : "border-[var(--trek-border)] bg-[var(--trek-surface)] text-[var(--trek-muted)] hover:text-[var(--trek-text)]"
              )}
            >
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: meta.color }}
              />
              {cat}
            </button>
          );
        })}

        <div className="ml-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMustDoOnly((v) => !v)}
            className={cn(
              "inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium border transition-[background-color,border-color,color] cursor-pointer",
              mustDoOnly
                ? "border-[var(--trek-secondary)] bg-[var(--trek-secondary)] text-white"
                : "border-[var(--trek-border)] bg-[var(--trek-surface)] text-[var(--trek-muted)]"
            )}
          >
            <Star className="h-3 w-3" />
            Must-Do
          </button>
          <button
            type="button"
            onClick={() => setHideVisited((v) => !v)}
            className={cn(
              "rounded-full px-3 py-1 text-xs font-medium border transition-[background-color,border-color,color] cursor-pointer",
              hideVisited
                ? "border-[var(--trek-accent)] bg-[var(--trek-surface-subtle)] text-[var(--trek-text)]"
                : "border-[var(--trek-border)] bg-[var(--trek-surface)] text-[var(--trek-muted)]"
            )}
          >
            Hide Visited
          </button>
        </div>
      </div>

      {/* Places List */}
      {filteredPlaces.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--trek-border)] bg-[var(--trek-surface)] p-10 text-center space-y-3">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--trek-surface-subtle)] text-[var(--trek-accent)]">
            <MapPin className="h-5 w-5" />
          </div>
          <h3 className="font-serif text-lg font-semibold">
            {places.length === 0 ? "No places saved yet" : "No places match these filters"}
          </h3>
          <p className="text-sm text-[var(--trek-muted)] max-w-md mx-auto">
            {places.length === 0
              ? "Search restaurants, viewpoints, museums, and hidden gems to pin them onto your trip map."
              : "Clear a category or day filter to view your other saved spots."}
          </p>
          {places.length === 0 && (
            <Button size="sm" onClick={handleAdd}>
              <Plus className="h-4 w-4" />
              Add First Place
            </Button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {filteredPlaces.map((place) => {
            const meta = PLACE_CATEGORY_META[place.category];
            const distance =
              primaryStay &&
              primaryStay.lat != null &&
              primaryStay.lng != null &&
              place.lat != null &&
              place.lng != null
                ? formatDistanceFromStay(
                    calculateDistanceKm(
                      primaryStay.lat,
                      primaryStay.lng,
                      place.lat,
                      place.lng
                    )
                  )
                : null;
            const isSelectedOnMap = selectedPinId === `place:${place.id}`;

            return (
              <article
                key={place.id}
                className={cn(
                  "rounded-2xl border bg-[var(--trek-surface)] p-5 shadow-sm transition-[border-color,opacity]",
                  isSelectedOnMap
                    ? "border-[var(--trek-accent)]"
                    : "border-[var(--trek-border)]",
                  place.visited && "opacity-75"
                )}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium text-white"
                        style={{ backgroundColor: meta.color }}
                      >
                        {place.category}
                      </span>
                      {place.priority === "must_do" && (
                        <Badge variant="warning" className="text-[11px]">
                          <Star className="h-3 w-3" />
                          Must-Do
                        </Badge>
                      )}
                      {place.assigned_day && (
                        <Badge variant="subtle" className="font-mono text-[11px]">
                          {dayLabelMap.get(place.assigned_day) ?? place.assigned_day}
                        </Badge>
                      )}
                      {distance && (
                        <span className="font-mono text-xs text-[var(--trek-muted)]">
                          {distance}
                        </span>
                      )}
                    </div>

                    <h3
                      className={cn(
                        "font-serif text-xl font-semibold leading-snug",
                        place.visited && "line-through opacity-75"
                      )}
                    >
                      {place.name}
                    </h3>

                    {place.address && (
                      <div className="flex items-start gap-1.5 text-xs text-[var(--trek-muted)]">
                        <MapPin className="h-3.5 w-3.5 shrink-0 mt-0.5 text-[var(--trek-accent)]" />
                        <span>{place.address}</span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <Button
                      variant={place.visited ? "secondary" : "outline"}
                      size="sm"
                      onClick={() => togglePlaceVisited(place.id)}
                      className="h-8 text-xs"
                    >
                      <Check className="h-3.5 w-3.5" />
                      {place.visited ? "Visited" : "Mark Visited"}
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleEdit(place)}
                      aria-label={`Edit ${place.name}`}
                      className="h-8 w-8"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleDelete(place)}
                      aria-label={`Delete ${place.name}`}
                      className="h-8 w-8 text-red-600 hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>

                {(place.opening_hours || place.notes) && (
                  <div className="mt-3 space-y-1.5">
                    {place.opening_hours && (
                      <div className="flex items-center gap-1.5 text-xs text-[var(--trek-muted)]">
                        <Clock className="h-3.5 w-3.5 text-[var(--trek-accent)] shrink-0" />
                        <span>{place.opening_hours}</span>
                      </div>
                    )}
                    {place.notes && (
                      <p className="text-xs leading-relaxed text-[var(--trek-muted)]">
                        {place.notes}
                      </p>
                    )}
                  </div>
                )}

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-8 text-xs"
                    onClick={() => onSelectPin(`place:${place.id}`)}
                  >
                    <MapPin className="h-3.5 w-3.5" />
                    Show on Map
                  </Button>

                  <Button variant="secondary" size="sm" className="h-8 text-xs" asChild>
                    <a
                      href={getGoogleMapsDirectionsUrl({
                        lat: place.lat,
                        lng: place.lng,
                        address: place.address,
                        name: place.name,
                      })}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <Navigation className="h-3.5 w-3.5" />
                      Get Directions
                    </a>
                  </Button>

                  {place.url && (
                    <Button variant="ghost" size="sm" className="h-8 text-xs" asChild>
                      <a href={place.url} target="_blank" rel="noopener noreferrer">
                        Website
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </Button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <PlaceFormModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        trip={trip}
        editingPlace={editingPlace}
      />
    </div>
  );
}
