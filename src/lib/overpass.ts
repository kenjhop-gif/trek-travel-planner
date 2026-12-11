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
}

interface OverpassElement {
  type: "node" | "way" | "relation";
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

const nearbyCache = new Map<string, NearbyPoi[]>();

function buildCategoryClauses(
  lat: number,
  lng: number,
  categories: NearbyCategory[],
  radiusMeters: number
): string {
  const clauses: string[] = [];
  const around = `(around:${radiusMeters},${lat.toFixed(5)},${lng.toFixed(5)})`;

  for (const cat of categories) {
    switch (cat) {
      case "Food":
        clauses.push(`nwr["amenity"="restaurant"]["name"]${around};`);
        break;
      case "Cafes":
        clauses.push(`nwr["amenity"~"^(cafe|bakery)$"]["name"]${around};`);
        break;
      case "Bars":
        clauses.push(`nwr["amenity"~"^(bar|pub|nightclub|biergarten)$"]["name"]${around};`);
        break;
      case "Attractions":
        clauses.push(`nwr["tourism"~"^(attraction|viewpoint)$"]["name"]${around};`);
        clauses.push(`nwr["historic"~"^(monument|castle|memorial|ruins)$"]["name"]${around};`);
        break;
      case "Museums":
        clauses.push(`nwr["tourism"~"^(museum|gallery)$"]["name"]${around};`);
        break;
      case "Shopping":
        clauses.push(`nwr["amenity"="marketplace"]["name"]${around};`);
        clauses.push(`nwr["shop"~"^(mall|department_store|books|gift)$"]["name"]${around};`);
        break;
    }
  }
  return clauses.join("\n  ");
}

function classifyElement(
  tags: Record<string, string>,
  requested: NearbyCategory[]
): NearbyCategoryMeta | null {
  const amenity = tags.amenity ?? "";
  const tourism = tags.tourism ?? "";
  const historic = tags.historic ?? "";
  const shop = tags.shop ?? "";

  let matched: NearbyCategory | null = null;
  if (amenity === "restaurant") matched = "Food";
  else if (amenity === "cafe" || amenity === "bakery") matched = "Cafes";
  else if (["bar", "pub", "nightclub", "biergarten"].includes(amenity)) matched = "Bars";
  else if (tourism === "museum" || tourism === "gallery") matched = "Museums";
  else if (tourism === "attraction" || tourism === "viewpoint" || Boolean(historic))
    matched = "Attractions";
  else if (amenity === "marketplace" || Boolean(shop)) matched = "Shopping";

  if (!matched || !requested.includes(matched)) {
    matched = requested[0] ?? null;
  }
  if (!matched) return null;
  return NEARBY_CATEGORIES.find((c) => c.id === matched) ?? null;
}

function formatOsmAddress(tags: Record<string, string>): string | null {
  const street = tags["addr:street"];
  const num = tags["addr:housenumber"];
  const city = tags["addr:city"];
  const line = [street, num].filter(Boolean).join(" ");
  const full = [line, city].filter(Boolean).join(", ");
  return full || null;
}

const OVERPASS_ENDPOINTS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
];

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

  const bodyClauses = buildCategoryClauses(lat, lng, sortedCats, radiusMeters);
  const query = `[out:json][timeout:12];\n(\n  ${bodyClauses}\n);\nout center tags 48;`;

  let elements: OverpassElement[] | null = null;

  for (const endpoint of OVERPASS_ENDPOINTS) {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 11_000);
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8",
          Accept: "application/json",
        },
        body: `data=${encodeURIComponent(query)}`,
        signal: controller.signal,
      });
      if (!res.ok) continue;
      const contentType = res.headers.get("content-type") ?? "";
      const text = await res.text();
      if (!contentType.includes("application/json") && text.trim().startsWith("<")) {
        continue;
      }
      const parsed = JSON.parse(text) as { elements?: OverpassElement[] };
      if (Array.isArray(parsed.elements)) {
        elements = parsed.elements;
        break;
      }
    } catch {
      // try next Overpass mirror
    } finally {
      window.clearTimeout(timer);
    }
  }

  if (!elements) {
    throw new Error("Nearby places service is temporarily busy");
  }

  const seenNames = new Set<string>();
  const results: NearbyPoi[] = [];

  for (const el of elements) {
    const tags = el.tags ?? {};
    const name = tags.name?.trim();
    if (!name) continue;
    const pLat = el.lat ?? el.center?.lat;
    const pLng = el.lon ?? el.center?.lon;
    if (typeof pLat !== "number" || typeof pLng !== "number") continue;

    const meta = classifyElement(tags, sortedCats);
    if (!meta) continue;

    const dedupeKey = `${meta.id}:${name.toLowerCase()}`;
    if (seenNames.has(dedupeKey)) continue;
    seenNames.add(dedupeKey);

    results.push({
      id: `osm-${el.type}-${el.id}`,
      name,
      category: meta.id,
      mappedPlaceCategory: meta.mappedPlaceCategory,
      color: meta.color,
      lat: pLat,
      lng: pLng,
      address: formatOsmAddress(tags),
      opening_hours: tags.opening_hours ?? null,
      url: tags.website || tags["contact:website"] || null,
    });
  }

  nearbyCache.set(cacheKey, results);
  return results;
}
