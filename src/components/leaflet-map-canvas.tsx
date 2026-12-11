"use client";

import "leaflet/dist/leaflet.css";
import React, { useEffect, useRef, useState } from "react";
import type * as LeafletNS from "leaflet";
import { NearbyPoi } from "@/lib/overpass";
import { MapPinItem } from "@/lib/types";
import { PLACE_CATEGORY_META, STAY_PIN_COLOR } from "@/lib/utils";

interface LeafletMapCanvasProps {
  center: { lat: number; lng: number };
  pins: MapPinItem[];
  nearbyPois: NearbyPoi[];
  selectedPinId: string | null;
  selectedNearbyId: string | null;
  onSelectPin: (pinId: string) => void;
  onSelectNearby: (poi: NearbyPoi) => void;
  onCenterChange?: (center: { lat: number; lng: number }) => void;
  isDark: boolean;
}

function getPinId(item: MapPinItem): string {
  return `${item.kind}:${item.data.id}`;
}

function getPinColor(item: MapPinItem): string {
  if (item.kind === "stay") return STAY_PIN_COLOR;
  return PLACE_CATEGORY_META[item.data.category]?.color ?? "#E63946";
}

function escapeAttr(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

const OSM_TILE_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const TILE_ATTR =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';

export function LeafletMapCanvas({
  center,
  pins,
  nearbyPois,
  selectedPinId,
  selectedNearbyId,
  onSelectPin,
  onSelectNearby,
  onCenterChange,
  isDark,
}: LeafletMapCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const leafletRef = useRef<typeof LeafletNS | null>(null);
  const mapRef = useRef<LeafletNS.Map | null>(null);
  const tileLayerRef = useRef<LeafletNS.TileLayer | null>(null);
  const savedLayerRef = useRef<LeafletNS.LayerGroup | null>(null);
  const nearbyLayerRef = useRef<LeafletNS.LayerGroup | null>(null);
  const hasFittedRef = useRef(false);
  const lastFittedPinsKeyRef = useRef<string | null>(null);
  const [mapReady, setMapReady] = useState(false);

  const onSelectPinRef = useRef(onSelectPin);
  const onSelectNearbyRef = useRef(onSelectNearby);
  const onCenterChangeRef = useRef(onCenterChange);

  useEffect(() => {
    onSelectPinRef.current = onSelectPin;
    onSelectNearbyRef.current = onSelectNearby;
    onCenterChangeRef.current = onCenterChange;
  }, [onCenterChange, onSelectNearby, onSelectPin]);

  // Initialize Leaflet map once on client
  useEffect(() => {
    let mounted = true;

    async function initMap() {
      if (!containerRef.current || mapRef.current) return;
      const L = await import("leaflet");
      if (!mounted || !containerRef.current) return;

      leafletRef.current = L;
      const map = L.map(containerRef.current, {
        center: [center.lat, center.lng],
        zoom: 13,
        zoomControl: true,
        attributionControl: true,
      });

      const tileLayer = L.tileLayer(OSM_TILE_URL, {
        attribution: TILE_ATTR,
        maxZoom: 19,
      }).addTo(map);

      const savedLayer = L.layerGroup().addTo(map);
      const nearbyLayer = L.layerGroup().addTo(map);

      map.on("moveend", () => {
        const c = map.getCenter();
        onCenterChangeRef.current?.({ lat: c.lat, lng: c.lng });
      });

      mapRef.current = map;
      tileLayerRef.current = tileLayer;
      savedLayerRef.current = savedLayer;
      nearbyLayerRef.current = nearbyLayer;
      setMapReady(true);
    }

    initMap();

    return () => {
      mounted = false;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
      tileLayerRef.current = null;
      savedLayerRef.current = null;
      nearbyLayerRef.current = null;
      hasFittedRef.current = false;
      lastFittedPinsKeyRef.current = null;
      setMapReady(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Switch light / dark street tiles live when theme changes
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    if (isDark) {
      el.classList.add("trek-leaflet-dark");
    } else {
      el.classList.remove("trek-leaflet-dark");
    }
  }, [isDark, mapReady]);

  // Render saved stays & places markers
  useEffect(() => {
    const map = mapRef.current;
    const L = leafletRef.current;
    const layer = savedLayerRef.current;
    if (!map || !L || !layer) return;

    layer.clearLayers();
    const withCoords = pins.filter((p) => p.data.lat != null && p.data.lng != null);

    withCoords.forEach((item) => {
      const lat = item.data.lat!;
      const lng = item.data.lng!;
      const id = getPinId(item);
      const isSelected = id === selectedPinId;
      const color = getPinColor(item);
      const isVisited = item.kind === "place" && item.data.visited;
      const size = isSelected ? 34 : 28;
      const glyph = item.kind === "stay" ? "H" : isVisited ? "✓" : "•";

      const icon = L.divIcon({
        className: "",
        iconSize: [size, size],
        iconAnchor: [size / 2, size / 2],
        html: `<div title="${escapeAttr(item.data.name)}" style="
          width:${size}px;height:${size}px;border-radius:9999px;
          background:${color};color:#fff;border:2.5px solid #fff;
          display:flex;align-items:center;justify-content:center;
          font-weight:700;font-size:${item.kind === "stay" ? "11px" : "13px"};
          box-shadow:0 3px 10px rgba(0,0,0,0.32);
          opacity:${isVisited ? "0.62" : "1"};
          transform:${isSelected ? "scale(1.14)" : "scale(1)"};
          outline:${isSelected ? "2.5px solid #E63946" : "none"};
          cursor:pointer;
        ">${glyph}</div>`,
      });

      const marker = L.marker([lat, lng], { icon, zIndexOffset: isSelected ? 600 : 300 });
      marker.bindTooltip(escapeAttr(item.data.name), {
        direction: "top",
        offset: [0, -14],
      });
      marker.on("click", () => onSelectPinRef.current(id));
      marker.addTo(layer);
    });

    // Fit map bounds only when the pin set actually changes (never when closing a popup)
    const pinsKey =
      withCoords.length > 0
        ? withCoords.map((p) => `${getPinId(p)}:${p.data.lat},${p.data.lng}`).join("|")
        : `fallback:${center.lat},${center.lng}`;

    if (!selectedPinId && !selectedNearbyId && pinsKey !== lastFittedPinsKeyRef.current) {
      lastFittedPinsKeyRef.current = pinsKey;
      if (withCoords.length > 1) {
        const bounds = L.latLngBounds(
          withCoords.map((p) => [p.data.lat!, p.data.lng!] as [number, number])
        );
        map.fitBounds(bounds, { padding: [42, 42], maxZoom: 15 });
        hasFittedRef.current = true;
      } else if (withCoords.length === 1) {
        map.setView([withCoords[0].data.lat!, withCoords[0].data.lng!], 14);
        hasFittedRef.current = true;
      } else if (!hasFittedRef.current) {
        map.setView([center.lat, center.lng], 13);
      }
    }
  }, [center.lat, center.lng, mapReady, pins, selectedNearbyId, selectedPinId]);

  // Render Explore Nearby POI markers (white-centered ring pins)
  useEffect(() => {
    const L = leafletRef.current;
    const layer = nearbyLayerRef.current;
    if (!L || !layer) return;

    layer.clearLayers();
    nearbyPois.forEach((poi) => {
      const isSelected = poi.id === selectedNearbyId;
      const size = isSelected ? 28 : 22;

      const icon = L.divIcon({
        className: "",
        iconSize: [size, size],
        iconAnchor: [size / 2, size / 2],
        html: `<div title="${escapeAttr(poi.name)}" style="
          width:${size}px;height:${size}px;border-radius:9999px;
          background:#ffffff;border:3px solid ${poi.color};
          box-shadow:0 2px 8px rgba(0,0,0,0.28);
          display:flex;align-items:center;justify-content:center;
          transform:${isSelected ? "scale(1.16)" : "scale(1)"};
          cursor:pointer;
        "><span style="width:6px;height:6px;border-radius:9999px;background:${poi.color};"></span></div>`,
      });

      const marker = L.marker([poi.lat, poi.lng], {
        icon,
        zIndexOffset: isSelected ? 550 : 120,
      });
      marker.bindTooltip(`${escapeAttr(poi.name)} (${poi.category})`, {
        direction: "top",
        offset: [0, -10],
      });
      marker.on("click", () => onSelectNearbyRef.current(poi));
      marker.addTo(layer);
    });
  }, [mapReady, nearbyPois, selectedNearbyId]);

  // Pan and zoom to street level when selecting a hotel, place, or nearby POI
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (selectedPinId) {
      const target = pins.find((p) => getPinId(p) === selectedPinId);
      if (target && target.data.lat != null && target.data.lng != null) {
        const targetZoom = target.kind === "stay" ? 17 : 16;
        const nextZoom = Math.max(map.getZoom(), targetZoom);
        map.setView([target.data.lat, target.data.lng], nextZoom, { animate: true });
        return;
      }
    }

    if (selectedNearbyId) {
      const poi = nearbyPois.find((p) => p.id === selectedNearbyId);
      if (poi) {
        const nextZoom = Math.max(map.getZoom(), 16);
        map.setView([poi.lat, poi.lng], nextZoom, { animate: true });
      }
    }
  }, [mapReady, nearbyPois, pins, selectedNearbyId, selectedPinId]);

  return (
    <div
      ref={containerRef}
      className={`relative z-0 h-full w-full ${isDark ? "trek-leaflet-dark" : ""}`}
    />
  );
}
