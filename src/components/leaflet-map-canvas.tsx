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

const LIGHT_TILE_URL =
  "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png";
const DARK_TILE_URL =
  "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png";
const TILE_ATTR =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>';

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

      const tileLayer = L.tileLayer(isDark ? DARK_TILE_URL : LIGHT_TILE_URL, {
        attribution: TILE_ATTR,
        subdomains: "abcd",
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
      setMapReady(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Switch light / dark street tiles live when theme changes
  useEffect(() => {
    const map = mapRef.current;
    const L = leafletRef.current;
    if (!map || !L) return;

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }
    tileLayerRef.current = L.tileLayer(isDark ? DARK_TILE_URL : LIGHT_TILE_URL, {
      attribution: TILE_ATTR,
      subdomains: "abcd",
      maxZoom: 19,
    }).addTo(map);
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

    // Fit map bounds once or when pins change and nothing is selected
    if (!selectedPinId && !selectedNearbyId) {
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

  // Pan smoothly to selected saved pin or nearby POI
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (selectedPinId) {
      const target = pins.find((p) => getPinId(p) === selectedPinId);
      if (target && target.data.lat != null && target.data.lng != null) {
        map.panTo([target.data.lat, target.data.lng], { animate: true });
        return;
      }
    }

    if (selectedNearbyId) {
      const poi = nearbyPois.find((p) => p.id === selectedNearbyId);
      if (poi) {
        map.panTo([poi.lat, poi.lng], { animate: true });
      }
    }
  }, [mapReady, nearbyPois, pins, selectedNearbyId, selectedPinId]);

  return <div ref={containerRef} className="relative z-0 h-full w-full" />;
}
