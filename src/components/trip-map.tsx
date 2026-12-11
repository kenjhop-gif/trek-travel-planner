"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  AdvancedMarker,
  Map as GoogleMap,
  Marker,
  useMap,
} from "@vis.gl/react-google-maps";
import {
  BedDouble,
  Check,
  Clock,
  ExternalLink,
  LocateFixed,
  MapPin,
  Navigation,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { useTrek } from "@/lib/store";
import { MapPinItem, Place, PlaceCategory, Stay, Trip } from "@/lib/types";
import {
  calculateDistanceKm,
  cn,
  extractLocalDateStr,
  formatDistanceFromStay,
  geocodeAddress,
  getGoogleMapsDirectionsUrl,
  getTripDayList,
  PLACE_CATEGORY_META,
  STAY_PIN_COLOR,
} from "@/lib/utils";
import {
  GOOGLE_MAPS_MAP_ID,
  isGoogleMapsConfigured,
} from "./google-maps-provider";
import { useTheme } from "./theme-provider";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { Select } from "./ui/input";

type ScopeFilter = "all" | "stays" | "places";

const PLACE_CATEGORIES: PlaceCategory[] = [
  "Food",
  "Sights",
  "Nature",
  "Museum",
  "Nightlife",
  "Shopping",
];

const DARK_MAP_STYLES: google.maps.MapTypeStyle[] = [
  { elementType: "geometry", stylers: [{ color: "#0f172a" }] },
  { elementType: "labels.text.stroke", stylers: [{ color: "#0f172a" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#94a3b8" }] },
  {
    featureType: "administrative.locality",
    elementType: "labels.text.fill",
    stylers: [{ color: "#e2e8f0" }],
  },
  {
    featureType: "poi",
    elementType: "labels.text.fill",
    stylers: [{ color: "#64748b" }],
  },
  {
    featureType: "road",
    elementType: "geometry",
    stylers: [{ color: "#1e293b" }],
  },
  {
    featureType: "road",
    elementType: "geometry.stroke",
    stylers: [{ color: "#334155" }],
  },
  {
    featureType: "water",
    elementType: "geometry",
    stylers: [{ color: "#020617" }],
  },
  {
    featureType: "water",
    elementType: "labels.text.fill",
    stylers: [{ color: "#475569" }],
  },
];

interface TripMapProps {
  trip: Trip;
  stays: Stay[];
  places: Place[];
  selectedPinId?: string | null;
  onSelectPin?: (pinId: string | null) => void;
  dayFilter?: string;
  onDayFilterChange?: (day: string) => void;
  compact?: boolean;
}

function getPinId(item: MapPinItem): string {
  return `${item.kind}:${item.data.id}`;
}

function getPinColor(item: MapPinItem): string {
  if (item.kind === "stay") return STAY_PIN_COLOR;
  return PLACE_CATEGORY_META[item.data.category]?.color ?? "#E63946";
}

function MapViewportController({
  pins,
  selectedPin,
  fallbackCenter,
}: {
  pins: MapPinItem[];
  selectedPin: MapPinItem | null;
  fallbackCenter: { lat: number; lng: number };
}) {
  const map = useMap();

  useEffect(() => {
    if (!map) return;

    if (selectedPin && selectedPin.data.lat != null && selectedPin.data.lng != null) {
      map.panTo({ lat: selectedPin.data.lat, lng: selectedPin.data.lng });
      return;
    }

    const withCoords = pins.filter(
      (p) => p.data.lat != null && p.data.lng != null
    );
    if (withCoords.length === 0) {
      map.panTo(fallbackCenter);
      return;
    }
    if (withCoords.length === 1) {
      map.panTo({
        lat: withCoords[0].data.lat!,
        lng: withCoords[0].data.lng!,
      });
      return;
    }

    if (typeof google !== "undefined" && google.maps?.LatLngBounds) {
      const bounds = new google.maps.LatLngBounds();
      withCoords.forEach((p) => {
        bounds.extend({ lat: p.data.lat!, lng: p.data.lng! });
      });
      map.fitBounds(bounds, 48);
    }
  }, [fallbackCenter, map, pins, selectedPin]);

  return null;
}

function LiveGoogleMapCanvas({
  center,
  pins,
  selectedPinId,
  onSelectPin,
  isDark,
}: {
  center: { lat: number; lng: number };
  pins: MapPinItem[];
  selectedPinId: string | null;
  onSelectPin: (pinId: string) => void;
  isDark: boolean;
}) {
  const selectedPin = useMemo(
    () => pins.find((p) => getPinId(p) === selectedPinId) ?? null,
    [pins, selectedPinId]
  );

  const hasMapId = Boolean(GOOGLE_MAPS_MAP_ID);

  return (
    <GoogleMap
      defaultCenter={center}
      defaultZoom={13}
      mapId={hasMapId ? GOOGLE_MAPS_MAP_ID : undefined}
      colorScheme={isDark ? "DARK" : "LIGHT"}
      styles={!hasMapId && isDark ? DARK_MAP_STYLES : undefined}
      disableDefaultUI={false}
      gestureHandling="greedy"
      className="h-full w-full"
    >
      <MapViewportController
        pins={pins}
        selectedPin={selectedPin}
        fallbackCenter={center}
      />

      {pins.map((item) => {
        const lat = item.data.lat;
        const lng = item.data.lng;
        if (lat == null || lng == null) return null;
        const id = getPinId(item);
        const isSelected = id === selectedPinId;
        const color = getPinColor(item);
        const isVisited = item.kind === "place" && item.data.visited;

        if (!hasMapId) {
          return (
            <Marker
              key={id}
              position={{ lat, lng }}
              title={item.data.name}
              opacity={isVisited ? 0.55 : 1}
              onClick={() => onSelectPin(id)}
            />
          );
        }

        return (
          <AdvancedMarker
            key={id}
            position={{ lat, lng }}
            title={item.data.name}
            onClick={() => onSelectPin(id)}
          >
            <button
              type="button"
              aria-label={item.data.name}
              className={cn(
                "flex items-center justify-center rounded-full border-2 border-white shadow-md transition-transform cursor-pointer",
                isSelected ? "h-9 w-9 scale-115 ring-2 ring-[var(--trek-accent)]" : "h-7 w-7",
                isVisited && "opacity-60"
              )}
              style={{ backgroundColor: color }}
            >
              {item.kind === "stay" ? (
                <BedDouble className="h-3.5 w-3.5 text-white" />
              ) : isVisited ? (
                <Check className="h-3.5 w-3.5 text-white" />
              ) : (
                <MapPin className="h-3.5 w-3.5 text-white" />
              )}
            </button>
          </AdvancedMarker>
        );
      })}
    </GoogleMap>
  );
}

function FallbackPinCanvas({
  pins,
  selectedPinId,
  onSelectPin,
  isDark,
}: {
  pins: MapPinItem[];
  selectedPinId: string | null;
  onSelectPin: (pinId: string) => void;
  isDark: boolean;
}) {
  const withCoords = pins.filter((p) => p.data.lat != null && p.data.lng != null);

  const bounds = useMemo(() => {
    if (withCoords.length === 0) return null;
    const lats = withCoords.map((p) => p.data.lat!);
    const lngs = withCoords.map((p) => p.data.lng!);
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLng = Math.min(...lngs);
    const maxLng = Math.max(...lngs);
    return {
      minLat,
      maxLat,
      minLng,
      maxLng,
      latSpan: Math.max(0.015, maxLat - minLat),
      lngSpan: Math.max(0.015, maxLng - minLng),
    };
  }, [withCoords]);

  return (
    <div
      className={cn(
        "relative h-full w-full overflow-hidden select-none",
        isDark ? "bg-[#0B1324]" : "bg-[#EDE9DF]"
      )}
      style={{
        backgroundImage: isDark
          ? "radial-gradient(circle at 1px 1px, rgba(148,163,184,0.16) 1px, transparent 0)"
          : "radial-gradient(circle at 1px 1px, rgba(27,42,74,0.12) 1px, transparent 0)",
        backgroundSize: "22px 22px",
      }}
    >
      {/* Top status pill */}
      <div className="absolute top-3 left-3 right-3 z-10 flex items-center justify-between gap-2 pointer-events-none">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--trek-border)] bg-[var(--trek-surface)]/90 px-2.5 py-1 text-[11px] font-medium text-[var(--trek-muted)] backdrop-blur-sm shadow-sm">
          <MapPin className="h-3 w-3 text-[var(--trek-accent)]" />
          Pin Preview · Add Google Maps key for live street tiles
        </span>
      </div>

      {withCoords.length === 0 ? (
        <div className="flex h-full items-center justify-center p-6 text-center text-xs text-[var(--trek-muted)]">
          No mappable coordinates match the current filter.
        </div>
      ) : (
        withCoords.map((item) => {
          const id = getPinId(item);
          const isSelected = id === selectedPinId;
          const color = getPinColor(item);
          const isVisited = item.kind === "place" && item.data.visited;

          const xPct = bounds
            ? 14 + ((item.data.lng! - bounds.minLng) / bounds.lngSpan) * 72
            : 50;
          const yPct = bounds
            ? 82 - ((item.data.lat! - bounds.minLat) / bounds.latSpan) * 60
            : 50;

          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectPin(id)}
              style={{
                left: `${Math.min(88, Math.max(12, xPct))}%`,
                top: `${Math.min(86, Math.max(18, yPct))}%`,
              }}
              className="group absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-1 cursor-pointer focus-visible:outline-none"
            >
              <span
                className={cn(
                  "flex items-center justify-center rounded-full border-2 border-white shadow-md transition-transform",
                  isSelected
                    ? "h-9 w-9 scale-115 ring-2 ring-[var(--trek-accent)]"
                    : "h-7 w-7 group-hover:scale-110",
                  isVisited && "opacity-60"
                )}
                style={{ backgroundColor: color }}
              >
                {item.kind === "stay" ? (
                  <BedDouble className="h-3.5 w-3.5 text-white" />
                ) : isVisited ? (
                  <Check className="h-3.5 w-3.5 text-white" />
                ) : (
                  <MapPin className="h-3.5 w-3.5 text-white" />
                )}
              </span>
              <span
                className={cn(
                  "max-w-[110px] truncate rounded-md border border-[var(--trek-border)] bg-[var(--trek-surface)]/95 px-1.5 py-0.5 text-[10px] font-medium shadow-sm",
                  isSelected && "border-[var(--trek-accent)] text-[var(--trek-accent)]"
                )}
              >
                {item.data.name}
              </span>
            </button>
          );
        })
      )}
    </div>
  );
}

export function TripMap({
  trip,
  stays,
  places,
  selectedPinId: controlledPinId,
  onSelectPin: controlledOnSelectPin,
  dayFilter: controlledDayFilter,
  onDayFilterChange,
  compact = false,
}: TripMapProps) {
  const { isDark } = useTheme();
  const { togglePlaceVisited, updatePlace, updateStay } = useTrek();

  const [scope, setScope] = useState<ScopeFilter>("all");
  const [categoryFilter, setCategoryFilter] = useState<PlaceCategory | "all">("all");
  const [internalDayFilter, setInternalDayFilter] = useState<string>("all");
  const [internalPinId, setInternalPinId] = useState<string | null>(null);
  const [locatingMissing, setLocatingMissing] = useState(false);

  const dayFilter = controlledDayFilter ?? internalDayFilter;
  const setDayFilter = onDayFilterChange ?? setInternalDayFilter;

  const selectedPinId =
    controlledPinId !== undefined ? controlledPinId : internalPinId;
  const setSelectedPinId = controlledOnSelectPin ?? setInternalPinId;

  const days = useMemo(
    () => getTripDayList(trip.start_date, trip.end_date),
    [trip.end_date, trip.start_date]
  );

  const primaryStay = useMemo(
    () => stays.find((s) => s.lat != null && s.lng != null) ?? null,
    [stays]
  );

  const filteredPins = useMemo<MapPinItem[]>(() => {
    const result: MapPinItem[] = [];

    if (scope === "all" || scope === "stays") {
      stays.forEach((stay) => {
        if (dayFilter !== "all") {
          const checkInDay = extractLocalDateStr(stay.check_in);
          const checkOutDay = extractLocalDateStr(stay.check_out);
          if (dayFilter < checkInDay || dayFilter > checkOutDay) {
            return;
          }
        }
        result.push({ kind: "stay", data: stay });
      });
    }

    if (scope === "all" || scope === "places") {
      places.forEach((place) => {
        if (categoryFilter !== "all" && place.category !== categoryFilter) {
          return;
        }
        if (dayFilter !== "all" && place.assigned_day !== dayFilter) {
          return;
        }
        result.push({ kind: "place", data: place });
      });
    }

    return result;
  }, [categoryFilter, dayFilter, places, scope, stays]);

  const mapCenter = useMemo(() => {
    const coordPin = filteredPins.find(
      (p) => p.data.lat != null && p.data.lng != null
    );
    if (trip.center_lat != null && trip.center_lng != null) {
      return { lat: trip.center_lat, lng: trip.center_lng };
    }
    if (coordPin) {
      return { lat: coordPin.data.lat!, lng: coordPin.data.lng! };
    }
    return { lat: 38.7223, lng: -9.1393 };
  }, [filteredPins, trip.center_lat, trip.center_lng]);

  const selectedPin = useMemo(
    () => filteredPins.find((p) => getPinId(p) === selectedPinId) ?? null,
    [filteredPins, selectedPinId]
  );

  const distanceText = useMemo(() => {
    if (!selectedPin || !primaryStay) return null;
    if (
      selectedPin.kind === "stay" &&
      selectedPin.data.id === primaryStay.id
    ) {
      return null;
    }
    if (
      selectedPin.data.lat == null ||
      selectedPin.data.lng == null ||
      primaryStay.lat == null ||
      primaryStay.lng == null
    ) {
      return null;
    }
    const km = calculateDistanceKm(
      primaryStay.lat,
      primaryStay.lng,
      selectedPin.data.lat,
      selectedPin.data.lng
    );
    return formatDistanceFromStay(km);
  }, [primaryStay, selectedPin]);

  const unpinnedPins = useMemo(
    () =>
      filteredPins.filter(
        (p) => p.data.lat == null || p.data.lng == null
      ),
    [filteredPins]
  );

  const pinnedPinsCount = filteredPins.length - unpinnedPins.length;

  async function handleLocateUnpinned() {
    if (unpinnedPins.length === 0 || locatingMissing) return;
    setLocatingMissing(true);
    let located = 0;
    try {
      for (const item of unpinnedPins) {
        const query = item.data.address
          ? item.data.address
          : `${item.data.name}, ${trip.destination}`;
        const geo = await geocodeAddress(query);
        if (geo) {
          if (item.kind === "stay") {
            await updateStay(item.data.id, { lat: geo.lat, lng: geo.lng });
          } else {
            await updatePlace(item.data.id, { lat: geo.lat, lng: geo.lng });
          }
          located += 1;
        }
      }
      if (located > 0) {
        toast.success(`Pinned ${located} ${located === 1 ? "location" : "locations"} on the map`);
      } else {
        toast.error("Could not find coordinates automatically — add an address or lat/lng");
      }
    } finally {
      setLocatingMissing(false);
    }
  }

  function handleScopeChange(next: ScopeFilter) {
    setScope(next);
    if (next === "stays") setCategoryFilter("all");
  }

  return (
    <div className={cn("flex flex-col", compact ? "p-4 space-y-3" : "space-y-3")}>
      {/* Header & Day Filter */}
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="font-serif text-lg font-semibold leading-tight">
            Trip Map
          </h3>
          <p className="text-xs text-[var(--trek-muted)]">
            {pinnedPinsCount} pinned
            {unpinnedPins.length > 0 ? ` · ${unpinnedPins.length} awaiting coordinates` : ""}
          </p>
        </div>

        <Select
          aria-label="Filter map by day"
          value={dayFilter}
          onChange={(e) => setDayFilter(e.target.value)}
          className="h-8 w-auto min-w-[130px] text-xs px-2.5"
        >
          <option value="all">All Days</option>
          {days.map((d) => (
            <option key={d.dateStr} value={d.dateStr}>
              {d.label} ({d.shortDate})
            </option>
          ))}
        </Select>
      </div>

      {/* Scope Filter Pills */}
      <div className="flex flex-wrap items-center gap-1.5">
        {(
          [
            { id: "all", label: "All" },
            { id: "stays", label: "Stays" },
            { id: "places", label: "Places" },
          ] as { id: ScopeFilter; label: string }[]
        ).map((pill) => {
          const active = scope === pill.id && categoryFilter === "all";
          return (
            <button
              key={pill.id}
              type="button"
              onClick={() => {
                handleScopeChange(pill.id);
                if (pill.id === "all") setCategoryFilter("all");
              }}
              className={cn(
                "rounded-full px-3 py-1 text-xs font-medium border transition-[background-color,border-color,color] cursor-pointer",
                active
                  ? "border-[var(--trek-accent)] bg-[var(--trek-accent)] text-[var(--trek-accent-fg)]"
                  : "border-[var(--trek-border)] bg-[var(--trek-surface)] text-[var(--trek-muted)] hover:text-[var(--trek-text)]"
              )}
            >
              {pill.label}
            </button>
          );
        })}

        {scope !== "stays" &&
          PLACE_CATEGORIES.map((cat) => {
            const active = categoryFilter === cat;
            const meta = PLACE_CATEGORY_META[cat];
            return (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setScope("places");
                  setCategoryFilter(active ? "all" : cat);
                }}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium border transition-[background-color,border-color,color] cursor-pointer",
                  active
                    ? "border-[var(--trek-text)] bg-[var(--trek-text)] text-[var(--trek-bg)]"
                    : "border-[var(--trek-border)] bg-[var(--trek-surface)] text-[var(--trek-muted)] hover:text-[var(--trek-text)]"
                )}
              >
                <span
                  className="h-2 w-2 rounded-full shrink-0"
                  style={{ backgroundColor: meta.color }}
                />
                {cat}
              </button>
            );
          })}
      </div>

      {unpinnedPins.length > 0 && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--trek-border)] bg-[var(--trek-surface-subtle)] px-3 py-2">
          <span className="text-xs text-[var(--trek-muted)]">
            {unpinnedPins.length}{" "}
            {unpinnedPins.length === 1 ? "location lacks" : "locations lack"} coordinates
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleLocateUnpinned}
            disabled={locatingMissing}
            className="h-7 text-xs"
          >
            <LocateFixed className="h-3.5 w-3.5" />
            {locatingMissing ? "Locating..." : "Locate on Map"}
          </Button>
        </div>
      )}

      {/* Map Viewport */}
      <div
        className={cn(
          "relative overflow-hidden rounded-2xl border border-[var(--trek-border)]",
          compact ? "h-[360px]" : "h-[340px] sm:h-[420px]"
        )}
      >
        {isGoogleMapsConfigured ? (
          <LiveGoogleMapCanvas
            center={mapCenter}
            pins={filteredPins}
            selectedPinId={selectedPinId}
            onSelectPin={(id) => setSelectedPinId(id)}
            isDark={isDark}
          />
        ) : (
          <FallbackPinCanvas
            pins={filteredPins}
            selectedPinId={selectedPinId}
            onSelectPin={(id) => setSelectedPinId(id)}
            isDark={isDark}
          />
        )}

        {/* Selected Pin Detail Card (floating on desktop, slide-up sheet on mobile) */}
        {selectedPin && (
          <div className="fixed inset-x-3 bottom-20 z-50 md:static md:inset-auto md:absolute md:bottom-3 md:left-3 md:right-3 md:z-20 rounded-2xl border border-[var(--trek-border)] bg-[var(--trek-surface)]/95 p-4 shadow-2xl backdrop-blur-md space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium text-white"
                    style={{ backgroundColor: getPinColor(selectedPin) }}
                  >
                    {selectedPin.kind === "stay" ? "Stay" : selectedPin.data.category}
                  </span>
                  {distanceText && (
                    <span className="font-mono text-[11px] text-[var(--trek-muted)]">
                      {distanceText}
                    </span>
                  )}
                  {selectedPin.kind === "place" && selectedPin.data.visited && (
                    <Badge variant="success" className="text-[10px] px-2 py-0">
                      Visited
                    </Badge>
                  )}
                </div>
                <h4 className="font-serif text-base font-semibold leading-snug truncate">
                  {selectedPin.data.name}
                </h4>
              </div>

              <button
                type="button"
                aria-label="Close pin details"
                onClick={() => setSelectedPinId(null)}
                className="rounded-lg p-1 text-[var(--trek-muted)] hover:bg-[var(--trek-surface-subtle)] hover:text-[var(--trek-text)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {selectedPin.data.address && (
              <p className="text-xs text-[var(--trek-muted)] line-clamp-2">
                {selectedPin.data.address}
              </p>
            )}

            {selectedPin.kind === "place" && selectedPin.data.opening_hours && (
              <div className="flex items-center gap-1.5 text-xs text-[var(--trek-muted)]">
                <Clock className="h-3.5 w-3.5 text-[var(--trek-accent)] shrink-0" />
                <span className="truncate">{selectedPin.data.opening_hours}</span>
              </div>
            )}

            {selectedPin.data.notes && (
              <p className="text-xs leading-relaxed text-[var(--trek-text)]/85 line-clamp-2">
                {selectedPin.data.notes}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <Button variant="secondary" size="sm" className="h-8 text-xs" asChild>
                <a
                  href={getGoogleMapsDirectionsUrl({
                    lat: selectedPin.data.lat,
                    lng: selectedPin.data.lng,
                    address: selectedPin.data.address,
                    name: selectedPin.data.name,
                  })}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Navigation className="h-3.5 w-3.5" />
                  Get Directions
                </a>
              </Button>

              {selectedPin.kind === "place" && (
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 text-xs"
                  onClick={() => togglePlaceVisited(selectedPin.data.id)}
                >
                  <Check className="h-3.5 w-3.5" />
                  {selectedPin.data.visited ? "Visited" : "Mark Visited"}
                </Button>
              )}

              {selectedPin.kind === "place" && selectedPin.data.url && (
                <Button variant="ghost" size="sm" className="h-8 text-xs" asChild>
                  <a
                    href={selectedPin.data.url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Website
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </Button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Interactive Locations Directory (shows all matching stays & places) */}
      {filteredPins.length > 0 && (
        <div className="space-y-1.5 pt-1">
          <div className="text-xs font-medium text-[var(--trek-muted)]">
            Locations ({filteredPins.length})
          </div>
          <div className="max-h-48 overflow-y-auto space-y-1.5 pr-0.5">
            {filteredPins.map((item) => {
              const id = getPinId(item);
              const isSelected = id === selectedPinId;
              const hasCoords = item.data.lat != null && item.data.lng != null;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setSelectedPinId(id)}
                  className={cn(
                    "w-full flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left transition-[border-color,background-color] cursor-pointer",
                    isSelected
                      ? "border-[var(--trek-accent)] bg-[var(--trek-surface-subtle)]"
                      : "border-[var(--trek-border)] bg-[var(--trek-bg)] hover:border-[var(--trek-accent)]/50"
                  )}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="h-2.5 w-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: getPinColor(item) }}
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-medium truncate">
                        {item.data.name}
                      </div>
                      <div className="text-[11px] text-[var(--trek-muted)] truncate">
                        {item.kind === "stay" ? "Stay" : item.data.category}
                        {item.data.address ? ` · ${item.data.address}` : ""}
                      </div>
                    </div>
                  </div>
                  {!hasCoords && (
                    <Badge variant="subtle" className="text-[10px] shrink-0">
                      Unpinned
                    </Badge>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
