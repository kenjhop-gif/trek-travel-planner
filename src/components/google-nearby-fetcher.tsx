"use client";

import { useEffect, useRef } from "react";
import { useMapsLibrary } from "@vis.gl/react-google-maps";
import {
  fetchNearbyPois,
  NEARBY_CATEGORIES,
  NearbyCategory,
  NearbyPoi,
} from "@/lib/overpass";

const GOOGLE_NEARBY_TYPES: Record<NearbyCategory, string[]> = {
  Food: ["restaurant"],
  Cafes: ["cafe", "coffee_shop", "bakery"],
  Bars: ["bar", "pub", "wine_bar"],
  Attractions: ["tourist_attraction", "historical_landmark"],
  Museums: ["museum", "art_gallery"],
  Shopping: ["shopping_mall", "market", "book_store"],
};

const googleNearbyCache = new Map<string, NearbyPoi[]>();

interface GoogleNearbyFetcherProps {
  center: { lat: number; lng: number };
  categories: NearbyCategory[];
  radiusMeters?: number;
  onResults: (items: NearbyPoi[]) => void;
  onLoadingChange: (loading: boolean) => void;
  onError: (message: string) => void;
}

export function GoogleNearbyFetcher({
  center,
  categories,
  radiusMeters = 1500,
  onResults,
  onLoadingChange,
  onError,
}: GoogleNearbyFetcherProps) {
  const placesLib = useMapsLibrary("places");
  const callbacksRef = useRef({ onResults, onLoadingChange, onError });

  useEffect(() => {
    callbacksRef.current = { onResults, onLoadingChange, onError };
  }, [onError, onLoadingChange, onResults]);

  const sortedKey = [...categories].sort().join(",");

  useEffect(() => {
    if (categories.length === 0) {
      callbacksRef.current.onResults([]);
      callbacksRef.current.onLoadingChange(false);
      return;
    }

    if (!placesLib) return;

    let cancelled = false;
    const cacheKey = `${center.lat.toFixed(2)},${center.lng.toFixed(2)}:${radiusMeters}:${sortedKey}`;
    const cached = googleNearbyCache.get(cacheKey);
    if (cached) {
      callbacksRef.current.onResults(cached);
      callbacksRef.current.onLoadingChange(false);
      return;
    }

    async function runSearch() {
      callbacksRef.current.onLoadingChange(true);
      try {
        const PlaceClass = placesLib?.Place;
        if (!PlaceClass || typeof PlaceClass.searchNearby !== "function") {
          throw new Error("Google Places searchNearby unavailable");
        }

        const seen = new Set<string>();
        const merged: NearbyPoi[] = [];

        await Promise.all(
          categories.map(async (cat) => {
            const meta = NEARBY_CATEGORIES.find((m) => m.id === cat);
            if (!meta) return;

            const response = await PlaceClass.searchNearby({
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
              ],
              locationRestriction: {
                center: { lat: center.lat, lng: center.lng },
                radius: radiusMeters,
              },
              includedPrimaryTypes: GOOGLE_NEARBY_TYPES[cat],
              maxResultCount: 12,
            });

            for (const p of response.places ?? []) {
              const name = p.displayName?.trim();
              const lat = p.location?.lat();
              const lng = p.location?.lng();
              if (!name || typeof lat !== "number" || typeof lng !== "number") continue;

              const dedupe = `${cat}:${name.toLowerCase()}`;
              if (seen.has(dedupe)) continue;
              seen.add(dedupe);

              const weekdayHours = p.regularOpeningHours?.weekdayDescriptions;
              merged.push({
                id: `gplace-${p.id}`,
                name,
                category: cat,
                mappedPlaceCategory: meta.mappedPlaceCategory,
                color: meta.color,
                lat,
                lng,
                address: p.formattedAddress ?? null,
                opening_hours:
                  weekdayHours && weekdayHours.length > 0
                    ? weekdayHours[0]
                    : null,
                url: p.websiteURI ?? null,
                rating: typeof p.rating === "number" ? p.rating : null,
                userRatingCount:
                  typeof p.userRatingCount === "number" ? p.userRatingCount : null,
                googleMapsUrl:
                  p.googleMapsURI ??
                  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                    name
                  )}&query_place_id=${encodeURIComponent(p.id)}`,
                source: "google",
              });
            }
          })
        );

        // Sort highest-rated spots first
        merged.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));

        if (!cancelled) {
          googleNearbyCache.set(cacheKey, merged);
          callbacksRef.current.onResults(merged);
        }
      } catch {
        // Fallback smoothly to /api/nearby (OpenStreetMap/Nominatim) if Google Places fails
        try {
          const fallback = await fetchNearbyPois(
            center.lat,
            center.lng,
            categories,
            radiusMeters
          );
          if (!cancelled) {
            callbacksRef.current.onResults(fallback);
          }
        } catch (fallbackErr) {
          if (!cancelled) {
            callbacksRef.current.onError(
              fallbackErr instanceof Error
                ? fallbackErr.message
                : "Could not load nearby places"
            );
          }
        }
      } finally {
        if (!cancelled) {
          callbacksRef.current.onLoadingChange(false);
        }
      }
    }

    runSearch();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [center.lat, center.lng, placesLib, radiusMeters, sortedKey]);

  return null;
}
