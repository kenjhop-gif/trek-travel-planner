"use client";

import { ExternalLink, MapPin, Navigation } from "lucide-react";
import { Stay, Trip } from "@/lib/types";
import { getGoogleMapsDirectionsUrl } from "@/lib/utils";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";

interface MapPanelPlaceholderProps {
  trip: Trip;
  stays: Stay[];
}

export function MapPanelPlaceholder({ trip, stays }: MapPanelPlaceholderProps) {
  return (
    <div className="p-5 space-y-5">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="font-serif text-lg font-semibold">Destination Map</h3>
          <p className="text-xs text-[var(--trek-muted)]">{trip.destination}</p>
        </div>
        <Badge variant="subtle">Phase 2 Live Map</Badge>
      </div>

      {/* Map Canvas Preview */}
      <div className="relative overflow-hidden rounded-2xl border border-[var(--trek-border)] bg-[var(--trek-surface-subtle)] p-5 space-y-3">
        <div className="flex items-center gap-2 text-sm font-medium">
          <MapPin className="h-4 w-4 text-[var(--trek-accent)]" />
          <span>Interactive Google Map</span>
        </div>
        <p className="text-xs leading-relaxed text-[var(--trek-muted)]">
          Live <code className="font-mono">@vis.gl/react-google-maps</code> markers, Places
          Autocomplete, and Midnight Atlas dark map styling activate in Phase 2.
        </p>
        {trip.center_lat != null && trip.center_lng != null && (
          <div className="font-mono text-[11px] text-[var(--trek-muted)]">
            Center: {trip.center_lat.toFixed(4)}, {trip.center_lng.toFixed(4)}
          </div>
        )}
      </div>

      {/* Stay Pins List */}
      <div className="space-y-2.5">
        <div className="text-xs font-medium text-[var(--trek-muted)]">
          Pinned Stays ({stays.length})
        </div>
        {stays.length === 0 ? (
          <p className="text-xs text-[var(--trek-muted)] rounded-xl border border-dashed border-[var(--trek-border)] p-4">
            Add a stay to pin its address and open directions from here.
          </p>
        ) : (
          stays.map((stay) => {
            const url = getGoogleMapsDirectionsUrl({
              lat: stay.lat,
              lng: stay.lng,
              address: stay.address,
              name: stay.name,
            });
            return (
              <div
                key={stay.id}
                className="rounded-xl border border-[var(--trek-border)] bg-[var(--trek-bg)] p-3 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-sm font-medium truncate">{stay.name}</div>
                    <div className="text-xs text-[var(--trek-muted)] line-clamp-2">
                      {stay.address}
                    </div>
                  </div>
                </div>
                <Button variant="outline" size="sm" className="w-full h-8 text-xs" asChild>
                  <a href={url} target="_blank" rel="noopener noreferrer">
                    <Navigation className="h-3 w-3" />
                    Open in Google Maps
                    <ExternalLink className="h-3 w-3 ml-auto opacity-60" />
                  </a>
                </Button>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
