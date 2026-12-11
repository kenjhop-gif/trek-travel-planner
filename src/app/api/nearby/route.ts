import { NextRequest, NextResponse } from "next/server";
import type { NearbyCategory, NearbyPoi } from "@/lib/overpass";
import type { PlaceCategory } from "@/lib/types";

interface CategoryConfig {
  id: NearbyCategory;
  color: string;
  mappedPlaceCategory: PlaceCategory;
  nominatimQueries: string[];
  photonQuery: string;
}

const CATEGORY_CONFIG: Record<NearbyCategory, CategoryConfig> = {
  Food: {
    id: "Food",
    color: "#E76F51",
    mappedPlaceCategory: "Food",
    nominatimQueries: ["[amenity=restaurant]"],
    photonQuery: "restaurant",
  },
  Cafes: {
    id: "Cafes",
    color: "#B45309",
    mappedPlaceCategory: "Food",
    nominatimQueries: ["[amenity=cafe]", "[amenity=bakery]"],
    photonQuery: "cafe",
  },
  Bars: {
    id: "Bars",
    color: "#7C3AED",
    mappedPlaceCategory: "Nightlife",
    nominatimQueries: ["[amenity=bar]", "[amenity=pub]"],
    photonQuery: "bar",
  },
  Attractions: {
    id: "Attractions",
    color: "#E63946",
    mappedPlaceCategory: "Sights",
    nominatimQueries: ["[tourism=attraction]", "[tourism=viewpoint]", "[historic=monument]"],
    photonQuery: "monument",
  },
  Museums: {
    id: "Museums",
    color: "#0077B6",
    mappedPlaceCategory: "Museum",
    nominatimQueries: ["[tourism=museum]", "[tourism=gallery]"],
    photonQuery: "museum",
  },
  Shopping: {
    id: "Shopping",
    color: "#D97706",
    mappedPlaceCategory: "Shopping",
    nominatimQueries: ["[amenity=marketplace]", "[shop=mall]", "[shop=books]"],
    photonQuery: "market",
  },
};

const VALID_CATEGORIES = new Set<NearbyCategory>(
  Object.keys(CATEGORY_CONFIG) as NearbyCategory[]
);

interface CacheEntry {
  items: NearbyPoi[];
  source: string;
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
  "https://lz4.overpass-api.de/api/interpreter",
  "https://overpass.private.coffee/api/interpreter",
];

async function querySingleOverpass(
  endpoint: string,
  query: string,
  categories: NearbyCategory[]
): Promise<NearbyPoi[]> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 7000);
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
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const text = await res.text();
    if (text.trim().startsWith("<")) throw new Error("XML error");
    const parsed = JSON.parse(text) as {
      elements?: Array<{
        type: string;
        id: number;
        lat?: number;
        lon?: number;
        tags?: Record<string, string>;
      }>;
    };
    if (!Array.isArray(parsed.elements)) throw new Error("Invalid Overpass JSON");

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
  } finally {
    clearTimeout(timer);
  }
}

async function tryOverpassRace(
  lat: number,
  lng: number,
  categories: NearbyCategory[],
  radius: number
): Promise<NearbyPoi[] | null> {
  const query = buildFastNodeOverpassQuery(lat, lng, categories, radius);
  try {
    return await Promise.any(
      OVERPASS_ENDPOINTS.map((ep) => querySingleOverpass(ep, query, categories))
    );
  } catch {
    return null;
  }
}

async function tryNominatimBounded(
  lat: number,
  lng: number,
  categories: NearbyCategory[],
  radius: number
): Promise<{ items: NearbyPoi[]; ok: boolean }> {
  const latDelta = Math.max(0.015, radius / 111_000);
  const lngDelta = Math.max(
    0.02,
    radius / (111_000 * Math.max(0.25, Math.cos((lat * Math.PI) / 180)))
  );
  const viewbox = `${(lng - lngDelta).toFixed(5)},${(lat + latDelta).toFixed(5)},${(
    lng + lngDelta
  ).toFixed(5)},${(lat - latDelta).toFixed(5)}`;

  const seen = new Set<string>();
  const items: NearbyPoi[] = [];
  let anySucceeded = false;

  await Promise.all(
    categories.map(async (cat) => {
      const cfg = CATEGORY_CONFIG[cat];
      const q = cfg.nominatimQueries[0];
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 6500);
      try {
        const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&bounded=1&viewbox=${viewbox}&q=${encodeURIComponent(
          q
        )}&limit=14&addressdetails=1`;
        const res = await fetch(url, {
          headers: {
            Accept: "application/json",
            "User-Agent": "TrekTravelPlanner/1.0 (personal-travel-app)",
          },
          signal: controller.signal,
        });
        if (!res.ok) return;
        const rows = (await res.json()) as Array<{
          place_id?: number;
          lat?: string;
          lon?: string;
          name?: string;
          display_name?: string;
          address?: {
            road?: string;
            house_number?: string;
            city?: string;
            town?: string;
          };
        }>;
        if (!Array.isArray(rows)) return;
        anySucceeded = true;

        for (const r of rows) {
          const pLat = Number(r.lat);
          const pLng = Number(r.lon);
          const name = (r.name || r.display_name?.split(",")[0] || "").trim();
          if (!name || Number.isNaN(pLat) || Number.isNaN(pLng)) continue;

          const key = `${cfg.id}:${name.toLowerCase()}`;
          if (seen.has(key)) continue;
          seen.add(key);

          const street = [r.address?.road, r.address?.house_number]
            .filter(Boolean)
            .join(" ");
          const city = r.address?.city || r.address?.town;
          const address = [street, city].filter(Boolean).join(", ") || null;

          items.push({
            id: `nom-${r.place_id ?? Math.random().toString(36).slice(2)}`,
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
        // ignore individual category error
      } finally {
        clearTimeout(timer);
      }
    })
  );

  return { items, ok: anySucceeded };
}

async function tryPhotonFallback(
  lat: number,
  lng: number,
  categories: NearbyCategory[],
  radius: number
): Promise<{ items: NearbyPoi[]; ok: boolean }> {
  const maxKm = Math.max(3.5, (radius / 1000) * 2);
  const seen = new Set<string>();
  const results: NearbyPoi[] = [];
  let anySucceeded = false;

  await Promise.all(
    categories.map(async (cat) => {
      const cfg = CATEGORY_CONFIG[cat];
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5500);
      try {
        const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(
          cfg.photonQuery
        )}&lat=${lat}&lon=${lng}&limit=16`;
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
        if (!Array.isArray(data.features)) return;
        anySucceeded = true;

        for (const f of data.features) {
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
        // ignore individual category timeout
      } finally {
        clearTimeout(timer);
      }
    })
  );

  return { items: results, ok: anySucceeded };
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

  // 1. Fast Overpass parallel race
  const overpassItems = await tryOverpassRace(lat, lng, sortedCats, radius);
  if (overpassItems && overpassItems.length > 0) {
    serverCache.set(cacheKey, {
      items: overpassItems,
      source: "overpass",
      expiresAt: Date.now() + CACHE_TTL_MS,
    });
    return NextResponse.json({ items: overpassItems, source: "overpass" });
  }

  // 2. Nominatim bounded OSM category search
  const nominatim = await tryNominatimBounded(lat, lng, sortedCats, radius);
  if (nominatim.items.length > 0) {
    serverCache.set(cacheKey, {
      items: nominatim.items,
      source: "nominatim",
      expiresAt: Date.now() + CACHE_TTL_MS,
    });
    return NextResponse.json({ items: nominatim.items, source: "nominatim" });
  }

  // 3. Photon OSM fallback
  const photon = await tryPhotonFallback(lat, lng, sortedCats, radius);
  if (photon.items.length > 0) {
    serverCache.set(cacheKey, {
      items: photon.items,
      source: "photon",
      expiresAt: Date.now() + CACHE_TTL_MS,
    });
    return NextResponse.json({ items: photon.items, source: "photon" });
  }

  if (overpassItems || nominatim.ok || photon.ok) {
    return NextResponse.json({ items: [], source: "empty" });
  }

  return NextResponse.json(
    { items: [], error: "Unable to reach nearby places service — check your connection" },
    { status: 503 }
  );
}
