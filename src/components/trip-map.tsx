"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Marker,
  useMap,
  useMapsLibrary,
} from "@vis.gl/react-google-maps";
import {
  BedDouble,
  Check,
  Clock,
  Compass,
  ExternalLink,
  Eye,
  Loader2,
  LocateFixed,
  MapPin,
  Navigation,
  Plus,
  RefreshCw,
  Star,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  fetchNearbyPois,
  NEARBY_CATEGORIES,
  NearbyCategory,
  NearbyPoi,
} from "@/lib/overpass";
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
import { GoogleNearbyFetcher } from "./google-nearby-fetcher";
import { LeafletMapCanvas } from "./leaflet-map-canvas";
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
  selectedNearby,
  fallbackCenter,
}: {
  pins: MapPinItem[];
  selectedPin: MapPinItem | null;
  selectedNearby: NearbyPoi | null;
  fallbackCenter: { lat: number; lng: number };
}) {
  const map = useMap();
  const lastFittedPinsKeyRef = useRef<string | null>(null);

  // Pan and zoom in when a pin or nearby spot is selected
  useEffect(() => {
    if (!map) return;

    if (selectedPin && selectedPin.data.lat != null && selectedPin.data.lng != null) {
      map.panTo({ lat: selectedPin.data.lat, lng: selectedPin.data.lng });
      const targetZoom = selectedPin.kind === "stay" ? 17 : 16;
      if ((map.getZoom() ?? 13) < targetZoom) {
        map.setZoom(targetZoom);
      }
      return;
    }

    if (selectedNearby) {
      map.panTo({ lat: selectedNearby.lat, lng: selectedNearby.lng });
      if ((map.getZoom() ?? 13) < 16) {
        map.setZoom(16);
      }
    }
  }, [map, selectedNearby, selectedPin]);

  // Fit bounds only when the filtered pin set actually changes (not when closing a popup)
  useEffect(() => {
    if (!map) return;
    const withCoords = pins.filter(
      (p) => p.data.lat != null && p.data.lng != null
    );
    const pinsKey =
      withCoords.length > 0
        ? withCoords.map((p) => `${getPinId(p)}:${p.data.lat},${p.data.lng}`).join("|")
        : `fallback:${fallbackCenter.lat},${fallbackCenter.lng}`;

    if (pinsKey === lastFittedPinsKeyRef.current) return;
    lastFittedPinsKeyRef.current = pinsKey;

    if (selectedPin || selectedNearby) return;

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
  }, [fallbackCenter, map, pins, selectedNearby, selectedPin]);

  return null;
}

function mapGooglePrimaryTypeToNearbyCategory(primaryType?: string | null): NearbyCategory {
  const t = (primaryType ?? "").toLowerCase();
  if (t.includes("cafe") || t.includes("coffee") || t.includes("bakery")) return "Cafes";
  if (t.includes("bar") || t.includes("pub") || t.includes("night")) return "Bars";
  if (t.includes("museum") || t.includes("gallery")) return "Museums";
  if (t.includes("shop") || t.includes("mall") || t.includes("store") || t.includes("market")) {
    return "Shopping";
  }
  if (t.includes("restaurant") || t.includes("food") || t.includes("meal")) return "Food";
  return "Attractions";
}

function LiveGoogleMapCanvas({
  center,
  pins,
  nearbyPois,
  selectedPinId,
  selectedNearby,
  distanceText,
  onSelectPin,
  onSelectNearby,
  onCloseSelection,
  onSaveNearby,
  savingNearbyId,
  onCenterChange,
  isDark,
}: {
  center: { lat: number; lng: number };
  pins: MapPinItem[];
  nearbyPois: NearbyPoi[];
  selectedPinId: string | null;
  selectedNearby: NearbyPoi | null;
  distanceText: string | null;
  onSelectPin: (pinId: string) => void;
  onSelectNearby: (poi: NearbyPoi) => void;
  onCloseSelection: () => void;
  onSaveNearby: (poi: NearbyPoi) => void;
  savingNearbyId: string | null;
  onCenterChange?: (c: { lat: number; lng: number }) => void;
  isDark: boolean;
}) {
  const placesLib = useMapsLibrary("places");

  const selectedPin = useMemo(
    () => pins.find((p) => getPinId(p) === selectedPinId) ?? null,
    [pins, selectedPinId]
  );

  const hasMapId = Boolean(GOOGLE_MAPS_MAP_ID);
  const selectedNearbyId = selectedNearby?.id ?? null;

  async function handleNativePoiClick(placeId: string) {
    if (!placesLib?.Place) return;
    try {
      const place = new placesLib.Place({ id: placeId });
      await place.fetchFields({
        fields: [
          "id",
          "displayName",
          "formattedAddress",
          "location",
          "rating",
          "userRatingCount",
          "googleMapsURI",
          "websiteURI",
          "regularOpeningHours",
          "primaryType",
        ],
      });
      const name = place.displayName?.trim();
      const lat = place.location?.lat();
      const lng = place.location?.lng();
      if (!name || typeof lat !== "number" || typeof lng !== "number") return;

      const cat = mapGooglePrimaryTypeToNearbyCategory(place.primaryType);
      const meta = NEARBY_CATEGORIES.find((c) => c.id === cat) ?? NEARBY_CATEGORIES[3];
      const weekdayHours = place.regularOpeningHours?.weekdayDescriptions;

      onSelectNearby({
        id: `gplace-${place.id}`,
        name,
        category: cat,
        mappedPlaceCategory: meta.mappedPlaceCategory,
        color: meta.color,
        lat,
        lng,
        address: place.formattedAddress ?? null,
        opening_hours:
          weekdayHours && weekdayHours.length > 0 ? weekdayHours[0] : null,
        url: place.websiteURI ?? null,
        rating: typeof place.rating === "number" ? place.rating : null,
        userRatingCount:
          typeof place.userRatingCount === "number" ? place.userRatingCount : null,
        googleMapsUrl:
          place.googleMapsURI ??
          `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
            name
          )}&query_place_id=${encodeURIComponent(place.id)}`,
        source: "google",
      });
    } catch {
      // Ignore if native POI lookup fails
    }
  }

  return (
    <GoogleMap
      defaultCenter={center}
      defaultZoom={13}
      mapId={hasMapId ? GOOGLE_MAPS_MAP_ID : undefined}
      colorScheme={isDark ? "DARK" : "LIGHT"}
      styles={!hasMapId && isDark ? DARK_MAP_STYLES : undefined}
      disableDefaultUI={false}
      gestureHandling="greedy"
      onClick={(ev) => {
        if (ev.detail.placeId) {
          ev.stop();
          handleNativePoiClick(ev.detail.placeId);
        }
      }}
      onCameraChanged={(ev) => {
        if (ev.detail.center) {
          onCenterChange?.(ev.detail.center);
        }
      }}
      className="h-full w-full"
    >
      <MapViewportController
        pins={pins}
        selectedPin={selectedPin}
        selectedNearby={selectedNearby}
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
            clickable={true}
            onClick={() => onSelectPin(id)}
          >
            <div
              role="button"
              tabIndex={0}
              aria-label={item.data.name}
              onClick={(e) => {
                e.stopPropagation();
                onSelectPin(id);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onSelectPin(id);
                }
              }}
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
            </div>
          </AdvancedMarker>
        );
      })}

      {nearbyPois.map((poi) => {
        const isSelected = poi.id === selectedNearbyId;
        if (!hasMapId) {
          return (
            <Marker
              key={poi.id}
              position={{ lat: poi.lat, lng: poi.lng }}
              title={`${poi.name} (${poi.category})`}
              onClick={() => onSelectNearby(poi)}
            />
          );
        }
        return (
          <AdvancedMarker
            key={poi.id}
            position={{ lat: poi.lat, lng: poi.lng }}
            title={`${poi.name} (${poi.category})`}
            clickable={true}
            onClick={() => onSelectNearby(poi)}
          >
            <div
              role="button"
              tabIndex={0}
              aria-label={poi.name}
              onClick={(e) => {
                e.stopPropagation();
                onSelectNearby(poi);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onSelectNearby(poi);
                }
              }}
              className={cn(
                "flex items-center justify-center rounded-full bg-white shadow-md transition-transform cursor-pointer",
                isSelected ? "h-7 w-7 scale-115 ring-2 ring-[var(--trek-accent)]" : "h-5 w-5"
              )}
              style={{ border: `3px solid ${poi.color}` }}
            >
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: poi.color }}
              />
            </div>
          </AdvancedMarker>
        );
      })}

      {/* Native Google Maps InfoWindow for selected saved stay/place */}
      {selectedPin && selectedPin.data.lat != null && selectedPin.data.lng != null && (
        <InfoWindow
          position={{ lat: selectedPin.data.lat, lng: selectedPin.data.lng }}
          pixelOffset={[0, -18]}
          onCloseClick={onCloseSelection}
        >
          <div className="max-w-[230px] text-slate-900 space-y-1.5 p-0.5">
            <div className="flex items-center gap-1.5">
              <span
                className="inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold text-white"
                style={{ backgroundColor: getPinColor(selectedPin) }}
              >
                {selectedPin.kind === "stay" ? "Stay" : selectedPin.data.category}
              </span>
              {distanceText && (
                <span className="font-mono text-[10px] text-slate-500">{distanceText}</span>
              )}
            </div>
            <div className="font-semibold text-sm leading-snug">
              {selectedPin.data.name}
            </div>
            {selectedPin.data.address && (
              <div className="text-[11px] text-slate-600 leading-snug">
                {selectedPin.data.address}
              </div>
            )}
            <div className="flex flex-wrap gap-2 pt-1 text-[11px] font-medium">
              <a
                href={getGoogleMapsDirectionsUrl({
                  lat: selectedPin.data.lat,
                  lng: selectedPin.data.lng,
                  address: selectedPin.data.address,
                  name: selectedPin.data.name,
                })}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sky-700 hover:underline"
              >
                Directions
              </a>
              <a
                href={`https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${selectedPin.data.lat},${selectedPin.data.lng}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sky-700 hover:underline"
              >
                Street View
              </a>
            </div>
          </div>
        </InfoWindow>
      )}

      {/* Native Google Maps InfoWindow for selected nearby POI */}
      {!selectedPin && selectedNearby && (
        <InfoWindow
          position={{ lat: selectedNearby.lat, lng: selectedNearby.lng }}
          pixelOffset={[0, -14]}
          onCloseClick={onCloseSelection}
        >
          <div className="max-w-[240px] text-slate-900 space-y-1.5 p-0.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className="inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold text-white"
                style={{ backgroundColor: selectedNearby.color }}
              >
                {selectedNearby.category}
              </span>
              {selectedNearby.rating != null && (
                <span className="text-[11px] font-semibold text-amber-600">
                  ★ {selectedNearby.rating.toFixed(1)}
                  {selectedNearby.userRatingCount != null
                    ? ` (${selectedNearby.userRatingCount})`
                    : ""}
                </span>
              )}
            </div>
            <div className="font-semibold text-sm leading-snug">{selectedNearby.name}</div>
            {selectedNearby.address && (
              <div className="text-[11px] text-slate-600 leading-snug">
                {selectedNearby.address}
              </div>
            )}
            {selectedNearby.opening_hours && (
              <div className="text-[11px] text-slate-500">{selectedNearby.opening_hours}</div>
            )}
            <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] font-medium">
              <button
                type="button"
                disabled={savingNearbyId === selectedNearby.id}
                onClick={() => onSaveNearby(selectedNearby)}
                className="rounded bg-slate-900 px-2 py-0.5 text-white hover:bg-slate-700 cursor-pointer"
              >
                + Save to Trip
              </button>
              <a
                href={
                  selectedNearby.googleMapsUrl ||
                  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                    selectedNearby.name
                  )}%20${selectedNearby.lat},${selectedNearby.lng}`
                }
                target="_blank"
                rel="noopener noreferrer"
                className="text-sky-700 hover:underline"
              >
                Google Maps
              </a>
              <a
                href={getGoogleMapsDirectionsUrl({
                  lat: selectedNearby.lat,
                  lng: selectedNearby.lng,
                  address: selectedNearby.address,
                  name: selectedNearby.name,
                })}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sky-700 hover:underline"
              >
                Directions
              </a>
            </div>
          </div>
        </InfoWindow>
      )}
    </GoogleMap>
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
  const { togglePlaceVisited, createPlace, updatePlace, updateStay } = useTrek();

  const [scope, setScope] = useState<ScopeFilter>("all");
  const [categoryFilter, setCategoryFilter] = useState<PlaceCategory | "all">("all");
  const [internalDayFilter, setInternalDayFilter] = useState<string>("all");
  const [internalPinId, setInternalPinId] = useState<string | null>(null);
  const [locatingMissing, setLocatingMissing] = useState(false);
  const [useFreeMap, setUseFreeMap] = useState(!isGoogleMapsConfigured);

  // Explore Nearby state
  const [nearbyCategories, setNearbyCategories] = useState<NearbyCategory[]>([]);
  const [nearbyPois, setNearbyPois] = useState<NearbyPoi[]>([]);
  const [nearbyLoading, setNearbyLoading] = useState(false);
  const [selectedNearby, setSelectedNearby] = useState<NearbyPoi | null>(null);
  const [viewportCenter, setViewportCenter] = useState<{ lat: number; lng: number } | null>(
    null
  );
  const [searchAnchor, setSearchAnchor] = useState<{ lat: number; lng: number } | null>(null);
  const [savingNearbyId, setSavingNearbyId] = useState<string | null>(null);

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
    if (coordPin) {
      return { lat: coordPin.data.lat!, lng: coordPin.data.lng! };
    }
    if (trip.center_lat != null && trip.center_lng != null) {
      return { lat: trip.center_lat, lng: trip.center_lng };
    }
    return { lat: 38.7223, lng: -9.1393 };
  }, [filteredPins, trip.center_lat, trip.center_lng]);

  const useGoogleEngine = isGoogleMapsConfigured && !useFreeMap;

  // Fetch nearby POIs via OSM fallback only when not using Google Maps Places Nearby
  useEffect(() => {
    if (useGoogleEngine) return;

    if (nearbyCategories.length === 0) {
      setNearbyPois([]);
      setSelectedNearby(null);
      return;
    }

    let cancelled = false;
    const target = searchAnchor ?? mapCenter;

    async function loadNearby() {
      setNearbyLoading(true);
      try {
        const items = await fetchNearbyPois(target.lat, target.lng, nearbyCategories, 1500);
        if (!cancelled) {
          setNearbyPois(items);
        }
      } catch (err) {
        if (!cancelled) {
          toast.error(
            err instanceof Error ? err.message : "Could not load nearby places"
          );
        }
      } finally {
        if (!cancelled) {
          setNearbyLoading(false);
        }
      }
    }

    loadNearby();
    return () => {
      cancelled = true;
    };
  }, [mapCenter, nearbyCategories, searchAnchor, useGoogleEngine]);

  const selectedPin = useMemo(
    () => filteredPins.find((p) => getPinId(p) === selectedPinId) ?? null,
    [filteredPins, selectedPinId]
  );

  // Clear nearby selection if user clicks a saved pin
  useEffect(() => {
    if (selectedPinId) {
      setSelectedNearby(null);
    }
  }, [selectedPinId]);

  const distanceText = useMemo(() => {
    if (!primaryStay || primaryStay.lat == null || primaryStay.lng == null) {
      return null;
    }
    if (selectedPin) {
      if (selectedPin.kind === "stay" && selectedPin.data.id === primaryStay.id) {
        return null;
      }
      if (selectedPin.data.lat == null || selectedPin.data.lng == null) {
        return null;
      }
      return formatDistanceFromStay(
        calculateDistanceKm(
          primaryStay.lat,
          primaryStay.lng,
          selectedPin.data.lat,
          selectedPin.data.lng
        )
      );
    }
    if (selectedNearby) {
      return formatDistanceFromStay(
        calculateDistanceKm(
          primaryStay.lat,
          primaryStay.lng,
          selectedNearby.lat,
          selectedNearby.lng
        )
      );
    }
    return null;
  }, [primaryStay, selectedNearby, selectedPin]);

  const unpinnedPins = useMemo(
    () => filteredPins.filter((p) => p.data.lat == null || p.data.lng == null),
    [filteredPins]
  );

  const pinnedPinsCount = filteredPins.length - unpinnedPins.length;

  const canSearchMovedArea = useMemo(() => {
    if (nearbyCategories.length === 0 || !viewportCenter) return false;
    const anchor = searchAnchor ?? mapCenter;
    const movedKm = calculateDistanceKm(
      anchor.lat,
      anchor.lng,
      viewportCenter.lat,
      viewportCenter.lng
    );
    return movedKm > 0.35;
  }, [mapCenter, nearbyCategories.length, searchAnchor, viewportCenter]);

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

  function toggleNearbyCategory(cat: NearbyCategory) {
    setNearbyCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  }

  async function handleSaveNearbyToTrip(poi: NearbyPoi) {
    setSavingNearbyId(poi.id);
    try {
      const created = await createPlace({
        trip_id: trip.id,
        name: poi.name,
        category: poi.mappedPlaceCategory,
        address: poi.address,
        lat: poi.lat,
        lng: poi.lng,
        priority: "maybe",
        assigned_day: dayFilter !== "all" ? dayFilter : null,
        opening_hours: poi.opening_hours,
        url: poi.url,
      });
      setSelectedNearby(null);
      setSelectedPinId(`place:${created.id}`);
      toast.success(`Saved "${created.name}" to your trip`);
    } finally {
      setSavingNearbyId(null);
    }
  }

  const alreadySavedNames = useMemo(
    () => new Set(places.map((p) => p.name.toLowerCase())),
    [places]
  );

  const visibleNearbyPois = useMemo(
    () => nearbyPois.filter((p) => !alreadySavedNames.has(p.name.toLowerCase())),
    [alreadySavedNames, nearbyPois]
  );

  return (
    <div className={cn("flex flex-col", compact ? "p-4 space-y-3" : "space-y-3")}>
      {/* Header & Day Filter */}
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="font-serif text-lg font-semibold leading-tight">
            Trip Map
          </h3>
          <p className="text-xs text-[var(--trek-muted)]">
            {pinnedPinsCount} saved {pinnedPinsCount === 1 ? "pin" : "pins"}
            {visibleNearbyPois.length > 0
              ? ` · ${visibleNearbyPois.length} nearby`
              : ""}
            {unpinnedPins.length > 0 ? ` · ${unpinnedPins.length} unpinned` : ""}
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          {isGoogleMapsConfigured && (
            <button
              type="button"
              onClick={() => setUseFreeMap((prev) => !prev)}
              className="rounded-lg border border-[var(--trek-border)] bg-[var(--trek-surface)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--trek-muted)] hover:text-[var(--trek-text)] cursor-pointer"
            >
              {useFreeMap ? "Use Google" : "Free Map"}
            </button>
          )}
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
      </div>

      {/* Saved Pins Filter Pills */}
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

      {/* Explore Nearby Layer Controls */}
      <div className="rounded-xl border border-[var(--trek-border)] bg-[var(--trek-bg)] p-2.5 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--trek-muted)]">
            <Compass className="h-3.5 w-3.5 text-[var(--trek-accent)]" />
            Explore Around Area
          </span>
          {nearbyLoading ? (
            <span className="inline-flex items-center gap-1 text-[11px] text-[var(--trek-muted)]">
              <Loader2 className="h-3 w-3 animate-spin" />
              Searching...
            </span>
          ) : canSearchMovedArea && viewportCenter ? (
            <button
              type="button"
              onClick={() => setSearchAnchor(viewportCenter)}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--trek-accent)] hover:underline cursor-pointer"
            >
              <RefreshCw className="h-3 w-3" />
              Search this area
            </button>
          ) : nearbyCategories.length > 0 ? (
            <button
              type="button"
              onClick={() => setNearbyCategories([])}
              className="text-[11px] text-[var(--trek-muted)] hover:text-[var(--trek-text)] cursor-pointer"
            >
              Clear
            </button>
          ) : null}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {NEARBY_CATEGORIES.map((cat) => {
            const active = nearbyCategories.includes(cat.id);
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => toggleNearbyCategory(cat.id)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium border transition-[background-color,border-color,color] cursor-pointer",
                  active
                    ? "border-[var(--trek-text)] bg-[var(--trek-surface)] text-[var(--trek-text)] shadow-xs"
                    : "border-[var(--trek-border)] bg-transparent text-[var(--trek-muted)] hover:text-[var(--trek-text)]"
                )}
              >
                <span
                  className="h-2 w-2 rounded-full shrink-0"
                  style={{
                    backgroundColor: active ? cat.color : "transparent",
                    border: `2px solid ${cat.color}`,
                  }}
                />
                {cat.label}
              </button>
            );
          })}
        </div>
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

      {/* Street Map Viewport */}
      {useGoogleEngine && (
        <GoogleNearbyFetcher
          center={searchAnchor ?? mapCenter}
          categories={nearbyCategories}
          onResults={setNearbyPois}
          onLoadingChange={setNearbyLoading}
          onError={(msg) => toast.error(msg)}
        />
      )}

      <div
        className={cn(
          "relative overflow-hidden rounded-2xl border border-[var(--trek-border)]",
          compact ? "h-[360px]" : "h-[360px] sm:h-[420px]"
        )}
      >
        {useGoogleEngine ? (
          <LiveGoogleMapCanvas
            center={mapCenter}
            pins={filteredPins}
            nearbyPois={visibleNearbyPois}
            selectedPinId={selectedPinId}
            selectedNearby={selectedNearby}
            distanceText={distanceText}
            onSelectPin={(id) => {
              setSelectedNearby(null);
              setSelectedPinId(id);
            }}
            onSelectNearby={(poi) => {
              setSelectedPinId(null);
              setSelectedNearby(poi);
            }}
            onCloseSelection={() => {
              setSelectedPinId(null);
              setSelectedNearby(null);
            }}
            onSaveNearby={handleSaveNearbyToTrip}
            savingNearbyId={savingNearbyId}
            onCenterChange={setViewportCenter}
            isDark={isDark}
          />
        ) : (
          <LeafletMapCanvas
            center={mapCenter}
            pins={filteredPins}
            nearbyPois={visibleNearbyPois}
            selectedPinId={selectedPinId}
            selectedNearbyId={selectedNearby?.id ?? null}
            onSelectPin={(id) => {
              setSelectedNearby(null);
              setSelectedPinId(id);
            }}
            onSelectNearby={(poi) => {
              setSelectedPinId(null);
              setSelectedNearby(poi);
            }}
            onCenterChange={setViewportCenter}
            isDark={isDark}
          />
        )}

        {/* Selected Saved Pin Detail Card */}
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

              {selectedPin.data.lat != null && selectedPin.data.lng != null && (
                <Button variant="outline" size="sm" className="h-8 text-xs" asChild>
                  <a
                    href={`https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${selectedPin.data.lat},${selectedPin.data.lng}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Street View
                  </a>
                </Button>
              )}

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

        {/* Selected Nearby POI Detail Card */}
        {!selectedPin && selectedNearby && (
          <div className="fixed inset-x-3 bottom-20 z-50 md:static md:inset-auto md:absolute md:bottom-3 md:left-3 md:right-3 md:z-20 rounded-2xl border border-[var(--trek-border)] bg-[var(--trek-surface)]/95 p-4 shadow-2xl backdrop-blur-md space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium text-white"
                    style={{ backgroundColor: selectedNearby.color }}
                  >
                    {selectedNearby.category}
                  </span>
                  <Badge variant="subtle" className="text-[10px]">
                    {selectedNearby.source === "google" ? "Google Maps" : "Nearby"}
                  </Badge>
                  {selectedNearby.rating != null && (
                    <span className="inline-flex items-center gap-0.5 font-mono text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                      <Star className="h-3 w-3 fill-current" />
                      {selectedNearby.rating.toFixed(1)}
                      {selectedNearby.userRatingCount != null
                        ? ` (${selectedNearby.userRatingCount})`
                        : ""}
                    </span>
                  )}
                  {distanceText && (
                    <span className="font-mono text-[11px] text-[var(--trek-muted)]">
                      {distanceText}
                    </span>
                  )}
                </div>
                <h4 className="font-serif text-base font-semibold leading-snug truncate">
                  {selectedNearby.name}
                </h4>
              </div>

              <button
                type="button"
                aria-label="Close nearby place details"
                onClick={() => setSelectedNearby(null)}
                className="rounded-lg p-1 text-[var(--trek-muted)] hover:bg-[var(--trek-surface-subtle)] hover:text-[var(--trek-text)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {selectedNearby.address && (
              <p className="text-xs text-[var(--trek-muted)] line-clamp-2">
                {selectedNearby.address}
              </p>
            )}

            {selectedNearby.opening_hours && (
              <div className="flex items-center gap-1.5 text-xs text-[var(--trek-muted)]">
                <Clock className="h-3.5 w-3.5 text-[var(--trek-accent)] shrink-0" />
                <span className="truncate">{selectedNearby.opening_hours}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <Button
                variant="primary"
                size="sm"
                className="h-8 text-xs"
                disabled={savingNearbyId === selectedNearby.id}
                onClick={() => handleSaveNearbyToTrip(selectedNearby)}
              >
                <Plus className="h-3.5 w-3.5" />
                Save to Trip
              </Button>

              <Button variant="secondary" size="sm" className="h-8 text-xs" asChild>
                <a
                  href={getGoogleMapsDirectionsUrl({
                    lat: selectedNearby.lat,
                    lng: selectedNearby.lng,
                    address: selectedNearby.address,
                    name: selectedNearby.name,
                  })}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Navigation className="h-3.5 w-3.5" />
                  Directions
                </a>
              </Button>

              <Button variant="outline" size="sm" className="h-8 text-xs" asChild>
                <a
                  href={
                    selectedNearby.googleMapsUrl ||
                    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                      selectedNearby.name
                    )}%20${selectedNearby.lat},${selectedNearby.lng}`
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Google Maps
                  <ExternalLink className="h-3 w-3" />
                </a>
              </Button>

              {selectedNearby.url && (
                <Button variant="ghost" size="sm" className="h-8 text-xs" asChild>
                  <a
                    href={selectedNearby.url}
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

      {/* Interactive Locations Directory */}
      {(filteredPins.length > 0 || visibleNearbyPois.length > 0) && (
        <div className="space-y-1.5 pt-1">
          <div className="text-xs font-medium text-[var(--trek-muted)]">
            Locations ({filteredPins.length} saved
            {visibleNearbyPois.length > 0 ? ` · ${visibleNearbyPois.length} nearby` : ""})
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
                  onClick={() => {
                    setSelectedNearby(null);
                    setSelectedPinId(id);
                  }}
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

            {visibleNearbyPois.map((poi) => {
              const isSelected = selectedNearby?.id === poi.id;
              const mapsLink =
                poi.googleMapsUrl ||
                `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                  poi.name
                )}%20${poi.lat},${poi.lng}`;
              return (
                <div
                  key={poi.id}
                  className={cn(
                    "w-full flex items-center justify-between gap-2 rounded-xl border px-3 py-2 transition-[border-color,background-color]",
                    isSelected
                      ? "border-[var(--trek-accent)] bg-[var(--trek-surface-subtle)]"
                      : "border-[var(--trek-border)] bg-[var(--trek-bg)] hover:border-[var(--trek-accent)]/50"
                  )}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedPinId(null);
                      setSelectedNearby(poi);
                    }}
                    className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-full shrink-0 bg-white"
                      style={{ border: `2.5px solid ${poi.color}` }}
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-medium truncate">{poi.name}</span>
                        {poi.rating != null && (
                          <span className="inline-flex items-center gap-0.5 font-mono text-[10px] font-semibold text-amber-600 dark:text-amber-400 shrink-0">
                            ★ {poi.rating.toFixed(1)}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-[var(--trek-muted)] truncate">
                        {poi.category}
                        {poi.address ? ` · ${poi.address}` : ""}
                      </div>
                    </div>
                  </button>
                  <a
                    href={mapsLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Open in Google Maps"
                    className="rounded-lg p-1.5 text-[var(--trek-muted)] hover:bg-[var(--trek-surface-subtle)] hover:text-[var(--trek-text)] shrink-0"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
