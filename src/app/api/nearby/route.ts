import { NextRequest, NextResponse } from "next/server";
import type { NearbyCategory, NearbyPoi } from "@/lib/overpass";
import type { PlaceCategory } from "@/lib/types";

interface CategoryConfig {
  id: NearbyCategory;
  color: string;
  mappedPlaceCategory: PlaceCategory;
  photonQueries: string[];
}

const CATEGORY_CONFIG: Record<NearbyCategory, CategoryConfig> = {
  Food: {
    id: "Food",
    color: "#E76F51",
    mappedPlaceCategory: "Food",
    photonQueries: ["restaurant"],
  },
  Cafes: {
    id: "Cafes",
    color: "#B45309",
    mappedPlaceCategory: "Food",
    photonQueries: ["cafe", "bakery"],
  },
  Bars: {
    id: "Bars",
    color: "#7C3AED",
    mappedPlaceCategory: "Nightlife",
    photonQueries: ["bar", "pub"],
  },
  Attractions: {
    id: "Attractions",
    color: "#E63946",
    mappedPlaceCategory: "Sights",
    photonQueries: ["attraction", "viewpoint", "monument"],
  },
  Museums: {
    id: "Museums",
    color: "#0077B6",
    mappedPlaceCategory: "Museum",
    photonQueries: ["museum", "gallery"],
  },
  Shopping: {
    id: "Shopping",
    color: "#D97706",
    mappedPlaceCategory: "Shopping",
    photonQueries: ["market", "bookstore"],
  },
};

const VALID_CATEGORIES = new Set<NearbyCategory>(
  Object.keys(CATEGORY_CONFIG) as NearbyCategory[]
);

interface CacheEntry {
  items: NearbyPoi[];
  source: "overpass" | "photon";
  expiresAt: number;
}

const serverCache = new Map<string, CacheEntry>();
const CACHE_TTL_MS = 10 * 60 * 1000;

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function buildFastNodeOverpassQuery(
  lat: number,
  lng: number,
  categories: NearbyCategory[],
  radius: number
): string {
  const around = `(around:${radius},${lat.toFixed(5)},${lng.toFixed(5)})`;
  const clauses: string[] = [];

  for (const cat of categories) {
    switch (cat) {
      case "Food":
        clauses.push(`node["amenity"="restaurant"]["name"]${around};`);
        break;
      case "Cafes":
        clauses.push(`node["amenity"~"^(cafe|bakery)$"]["name"]${around};`);
        break;
      case "Bars":
        clauses.push(`node["amenity"~"^(bar|pub)$"]["name"]${around};`);
        break;
      case "Attractions":
        clauses.push(`node["tourism"~"^(attraction|viewpoint)$"]["name"]${around};`);
        clauses.push(`node["historic"~"^(monument|castle|memorial)$"]["name"]${around};`);
        break;
      case "Museums":
        clauses.push(`node["tourism"~"^(museum|gallery)$"]["name"]${around};`);
        break;
      case "Shopping":
        clauses.push(`node["amenity"="marketplace"]["name"]${around};`);
        clauses.push(`node["shop"~"^(mall|department_store|books|gift)$"]["name"]${around};`);
        break;
    }
  }

  return `[out:json][timeout:6];\n(\n  ${clauses.join("\n  ")}\n);\nout body 45;`;
}

function classifyTags(
  tags: Record<string, string>,
  requested: NearbyCategory[]
): CategoryConfig {
  const amenity = tags.amenity ?? "";
  const tourism = tags.tourism ?? "";
  const historic = tags.historic ?? "";
  const shop = tags.shop ?? "";

  let matched: NearbyCategory | null = null;
  if (amenity === "restaurant") matched = "Food";
  else if (amenity === "cafe" || amenity === "bakery") matched = "Cafes";
  else if (amenity === "bar" || amenity === "pub") matched = "Bars";
  else if (tourism === "museum" || tourism === "gallery") matched = "Museums";
  else if (tourism === "attraction" || tourism === "viewpoint" || Boolean(historic)) {
    matched = "Attractions";
  } else if (amenity === "marketplace" || Boolean(shop)) {
    matched = "Shopping";
  }

  if (!matched || !requested.includes(matched)) {
    matched = requested[0];
  }
  return CATEGORY_CONFIG[matched];
}

function formatOsmAddress(tags: Record<string, string>): string | null {
  const line = [tags["addr:street"], tags["addr:housenumber"]].filter(Boolean).join(" ");
  const full = [line, tags["addr:city"]].filter(Boolean).join(", ");
  return full || null;
}

const OVERPASS_ENDPOINTS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.private.coffee/api/interpreter",
];

async function tryOverpass(
  lat: number,
  lng: number,
  categories: NearbyCategory[],
  radius: number
): Promise<NearbyPoi[] | null> {
  const query = buildFastNodeOverpassQuery(lat, lng, categories, radius);

  for (const endpoint of OVERPASS_ENDPOINTS) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5500);
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8",
          Accept: "application/json",
          "User-Agent": "TrekTravelPlanner/1.0",
        },
        body: `data=${encodeURIComponent(query)}`,
        signal: controller.signal,
      });
      if (!res.ok) continue;
      const text = await res.text();
      if (text.trim().startsWith("<")) continue;
      const parsed = JSON.parse(text) as {
        elements?: Array<{
          type: string;
          id: number;
          lat?: number;
          lon?: number;
          tags?: Record<string, string>;
        }>;
      };
      if (!Array.isArray(parsed.elements)) continue;

      const seen = new Set<string>();
      const pois: NearbyPoi[] = [];
      for (const el of parsed.elements) {
        const tags = el.tags ?? {};
        const name = tags.name?.trim();
        if (!name || typeof el.lat !== "number" || typeof el.lon !== "number") continue;
        const cfg = classifyTags(tags, categories);
        const key = `${cfg.id}:${name.toLowerCase()}`;
        if (seen.has(key)) continue;
        seen.add(key);

        pois.push({
          id: `osm-${el.type}-${el.id}`,
          name,
          category: cfg.id,
          mappedPlaceCategory: cfg.mappedPlaceCategory,
          color: cfg.color,
          lat: el.lat,
          lng: el.lon,
          address: formatOsmAddress(tags),
          opening_hours: tags.opening_hours ?? null,
          url: tags.website || tags["contact:website"] || null,
        });
      }
      return pois;
    } catch {
      // try next mirror
    } finally {
      clearTimeout(timer);
    }
  }
  return null;
}

async function tryPhotonFallback(
  lat: number,
  lng: number,
  categories: NearbyCategory[],
  radius: number
): Promise<NearbyPoi[]> {
  const maxKm = Math.max(3.5, (radius / 1000) * 2);
  const seen = new Set<string>();
  const results: NearbyPoi[] = [];

  await Promise.all(
    categories.map(async (cat) => {
      const cfg = CATEGORY_CONFIG[cat];
      const term = cfg.photonQueries[0];
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5500);
      try {
        const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(
          term
        )}&lat=${lat}&lon=${lng}&limit=18`;
        const res = await fetch(url, {
          headers: {
            Accept: "application/json",
            "User-Agent": "TrekTravelPlanner/1.0",
          },
          signal: controller.signal,
        });
        if (!res.ok) return;
        const data = (await res.json()) as {
          features?: Array<{
            geometry?: { coordinates?: [number, number] };
            properties?: {
              osm_id?: number;
              osm_type?: string;
              name?: string;
              street?: string;
              housenumber?: string;
              city?: string;
            };
          }>;
        };

        for (const f of data.features ?? []) {
          const coords = f.geometry?.coordinates;
          const props = f.properties;
          const name = props?.name?.trim();
          if (!coords || coords.length < 2 || !name) continue;

          const [pLng, pLat] = coords;
          if (haversineKm(lat, lng, pLat, pLng) > maxKm) continue;

          const dedupeKey = `${cfg.id}:${name.toLowerCase()}`;
          if (seen.has(dedupeKey)) continue;
          seen.add(dedupeKey);

          const streetLine = [props?.street, props?.housenumber].filter(Boolean).join(" ");
          const address = [streetLine, props?.city].filter(Boolean).join(", ") || null;

          results.push({
            id: `photon-${props?.osm_type ?? "n"}-${props?.osm_id ?? Math.random().toString(36).slice(2)}`,
            name,
            category: cfg.id,
            mappedPlaceCategory: cfg.mappedPlaceCategory,
            color: cfg.color,
            lat: pLat,
            lng: pLng,
            address,
            opening_hours: null,
            url: null,
          });
        }
      } catch {
        // ignore individual Photon category timeout
      } finally {
        clearTimeout(timer);
      }
    })
  );

  return results;
}

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const lat = Number(searchParams.get("lat"));
  const lng = Number(searchParams.get("lng"));
  const radius = Math.min(3000, Math.max(500, Number(searchParams.get("radius")) || 1500));
  const rawCats = (searchParams.get("categories") ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter((s): s is NearbyCategory => VALID_CATEGORIES.has(s as NearbyCategory));

  if (Number.isNaN(lat) || Number.isNaN(lng) || rawCats.length === 0) {
    return NextResponse.json(
      { items: [], error: "Missing valid lat, lng, or categories" },
      { status: 400 }
    );
  }

  const sortedCats = [...new Set(rawCats)].sort();
  const cacheKey = `${lat.toFixed(2)},${lng.toFixed(2)}:${radius}:${sortedCats.join(",")}`;
  const cached = serverCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return NextResponse.json({ items: cached.items, source: cached.source });
  }

  const overpassItems = await tryOverpass(lat, lng, sortedCats, radius);
  if (overpassItems && overpassItems.length > 0) {
    serverCache.set(cacheKey, {
      items: overpassItems,
      source: "overpass",
      expiresAt: Date.now() + CACHE_TTL_MS,
    });
    return NextResponse.json({ items: overpassItems, source: "overpass" });
  }

  const photonItems = await tryPhotonFallback(lat, lng, sortedCats, radius);
  if (photonItems.length > 0) {
    serverCache.set(cacheKey, {
      items: photonItems,
      source: "photon",
      expiresAt: Date.now() + CACHE_TTL_MS,
    });
    return NextResponse.json({ items: photonItems, source: "photon" });
  }

  if (overpassItems) {
    return NextResponse.json({ items: [], source: "overpass" });
  }

  return NextResponse.json(
    { items: [], error: "Nearby places lookup timed out — please try again" },
    { status: 503 }
  );
}
