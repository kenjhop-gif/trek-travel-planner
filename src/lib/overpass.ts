import { PlaceCategory } from "./types";

export type NearbyCategory =
  | "Food"
  | "Cafes"
  | "Bars"
  | "Attractions"
  | "Museums"
  | "Shopping";

export interface NearbyCategoryMeta {
  id: NearbyCategory;
  label: string;
  color: string;
  mappedPlaceCategory: PlaceCategory;
}

export const NEARBY_CATEGORIES: NearbyCategoryMeta[] = [
  { id: "Food", label: "Food", color: "#E76F51", mappedPlaceCategory: "Food" },
  { id: "Cafes", label: "Cafés", color: "#B45309", mappedPlaceCategory: "Food" },
  { id: "Bars", label: "Bars", color: "#7C3AED", mappedPlaceCategory: "Nightlife" },
  { id: "Attractions", label: "Attractions", color: "#E63946", mappedPlaceCategory: "Sights" },
  { id: "Museums", label: "Museums", color: "#0077B6", mappedPlaceCategory: "Museum" },
  { id: "Shopping", label: "Shopping", color: "#D97706", mappedPlaceCategory: "Shopping" },
];

export interface NearbyPoi {
  id: string;
  name: string;
  category: NearbyCategory;
  mappedPlaceCategory: PlaceCategory;
  color: string;
  lat: number;
  lng: number;
  address: string | null;
  opening_hours: string | null;
  url: string | null;
  rating?: number | null;
  userRatingCount?: number | null;
  googleMapsUrl?: string | null;
  source?: "google" | "osm";
}

const nearbyCache = new Map<string, NearbyPoi[]>();

export async function fetchNearbyPois(
  lat: number,
  lng: number,
  categories: NearbyCategory[],
  radiusMeters = 1500
): Promise<NearbyPoi[]> {
  if (categories.length === 0) return [];

  const sortedCats = [...categories].sort();
  const cacheKey = `${lat.toFixed(2)},${lng.toFixed(2)}:${radiusMeters}:${sortedCats.join(",")}`;
  const cached = nearbyCache.get(cacheKey);
  if (cached) return cached;

  const params = new URLSearchParams({
    lat: String(lat),
    lng: String(lng),
    radius: String(radiusMeters),
    categories: sortedCats.join(","),
  });

  const res = await fetch(`/api/nearby?${params.toString()}`, {
    headers: { Accept: "application/json" },
  });

  const payload = (await res.json()) as { items?: NearbyPoi[]; error?: string };
  if (!res.ok) {
    throw new Error(payload.error || "Nearby places service is temporarily busy");
  }

  const results = Array.isArray(payload.items) ? payload.items : [];
  nearbyCache.set(cacheKey, results);
  return results;
}
