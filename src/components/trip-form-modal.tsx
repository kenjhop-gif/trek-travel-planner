"use client";

import React, { useEffect, useState } from "react";
import { toast } from "sonner";
import { COVER_PHOTO_PRESETS } from "@/lib/seed-data";
import { useTrek } from "@/lib/store";
import { Trip, TripInput } from "@/lib/types";
import { cn, geocodeAddress } from "@/lib/utils";
import { PlacesAutocompleteInput } from "./places-autocomplete-input";
import { Button } from "./ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "./ui/dialog";
import { Input, Label, Select, Textarea } from "./ui/input";

interface TripFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingTrip?: Trip | null;
  onSaved?: (tripId: string) => void;
}

const CURRENCY_OPTIONS = ["CAD", "USD", "EUR", "GBP", "JPY", "CHF", "AUD", "MXN", "MAD", "ISK"];

const LANGUAGE_OPTIONS = [
  { code: "en-US", label: "English (en-US)" },
  { code: "pt-PT", label: "Portuguese (pt-PT)" },
  { code: "fr-FR", label: "French (fr-FR)" },
  { code: "es-ES", label: "Spanish (es-ES)" },
  { code: "it-IT", label: "Italian (it-IT)" },
  { code: "ja-JP", label: "Japanese (ja-JP)" },
  { code: "de-DE", label: "German (de-DE)" },
  { code: "is-IS", label: "Icelandic (is-IS)" },
];

const TIMEZONE_OPTIONS = [
  "UTC",
  "America/Toronto",
  "America/Vancouver",
  "America/Edmonton",
  "America/New_York",
  "Europe/Lisbon",
  "Europe/London",
  "Europe/Paris",
  "Europe/Rome",
  "Asia/Tokyo",
  "Atlantic/Reykjavik",
  "Africa/Casablanca",
];

function getDefaultDates() {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 21);
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 28);
  const fmt = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
      d.getDate()
    ).padStart(2, "0")}`;
  return { start: fmt(start), end: fmt(end) };
}

export function TripFormModal({
  open,
  onOpenChange,
  editingTrip,
  onSaved,
}: TripFormModalProps) {
  const { createTrip, updateTrip } = useTrek();
  const [submitting, setSubmitting] = useState(false);

  const [title, setTitle] = useState("");
  const [destination, setDestination] = useState("");
  const [centerLat, setCenterLat] = useState<number | null>(null);
  const [centerLng, setCenterLng] = useState<number | null>(null);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [homeCurrency, setHomeCurrency] = useState("CAD");
  const [localCurrency, setLocalCurrency] = useState("EUR");
  const [localLanguage, setLocalLanguage] = useState("en-US");
  const [timezone, setTimezone] = useState("Europe/Lisbon");
  const [coverImage, setCoverImage] = useState(COVER_PHOTO_PRESETS[0].url);
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (!open) return;
    if (editingTrip) {
      setTitle(editingTrip.title);
      setDestination(editingTrip.destination);
      setCenterLat(editingTrip.center_lat);
      setCenterLng(editingTrip.center_lng);
      setStartDate(editingTrip.start_date);
      setEndDate(editingTrip.end_date);
      setHomeCurrency(editingTrip.home_currency || "CAD");
      setLocalCurrency(editingTrip.local_currency || "EUR");
      setLocalLanguage(editingTrip.local_language || "en-US");
      setTimezone(editingTrip.timezone || "UTC");
      setCoverImage(editingTrip.cover_image || COVER_PHOTO_PRESETS[0].url);
      setNotes(editingTrip.notes || "");
    } else {
      const defaults = getDefaultDates();
      setTitle("");
      setDestination("");
      setCenterLat(null);
      setCenterLng(null);
      setStartDate(defaults.start);
      setEndDate(defaults.end);
      setHomeCurrency("CAD");
      setLocalCurrency("EUR");
      setLocalLanguage("pt-PT");
      setTimezone("Europe/Lisbon");
      setCoverImage(COVER_PHOTO_PRESETS[0].url);
      setNotes("");
    }
  }, [editingTrip, open]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !destination.trim() || !startDate || !endDate) {
      toast.error("Please fill in trip title, destination, and dates");
      return;
    }
    if (endDate < startDate) {
      toast.error("End date must be on or after start date");
      return;
    }

    setSubmitting(true);
    try {
      let finalLat = centerLat;
      let finalLng = centerLng;
      const destChanged =
        editingTrip && editingTrip.destination.trim() !== destination.trim();
      if (finalLat == null || finalLng == null || destChanged) {
        const geo = await geocodeAddress(destination.trim());
        if (geo) {
          finalLat = geo.lat;
          finalLng = geo.lng;
        }
      }

      const payload: TripInput = {
        title: title.trim(),
        destination: destination.trim(),
        center_lat: finalLat,
        center_lng: finalLng,
        start_date: startDate,
        end_date: endDate,
        home_currency: homeCurrency,
        local_currency: localCurrency,
        local_language: localLanguage,
        timezone,
        cover_image: coverImage.trim() || COVER_PHOTO_PRESETS[0].url,
        notes: notes.trim() || null,
      };

      if (editingTrip) {
        await updateTrip(editingTrip.id, payload);
        toast.success("Trip updated");
        onSaved?.(editingTrip.id);
      } else {
        const created = await createTrip(payload);
        toast.success(`Created "${created.title}"`);
        onSaved?.(created.id);
      }
      onOpenChange(false);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{editingTrip ? "Edit Trip" : "Plan a New Trip"}</DialogTitle>
          <DialogDescription>
            Set your destination, dates, currencies, and editorial cover image.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="trip-title">Trip Title</Label>
              <Input
                id="trip-title"
                placeholder="e.g., Atlantic Light: Lisbon & Sintra"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>
            <div>
              <Label htmlFor="trip-destination">Destination</Label>
              <PlacesAutocompleteInput
                id="trip-destination"
                placeholder="e.g., Lisbon, Portugal"
                value={destination}
                onValueChange={setDestination}
                placeTypes={["(cities)"]}
                onPlaceSelect={(details) => {
                  setDestination(details.address || details.name || destination);
                  if (details.lat != null) setCenterLat(details.lat);
                  if (details.lng != null) setCenterLng(details.lng);
                }}
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="trip-start">Start Date</Label>
              <Input
                id="trip-start"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                required
              />
            </div>
            <div>
              <Label htmlFor="trip-end">End Date</Label>
              <Input
                id="trip-end"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <Label htmlFor="trip-home-curr">Home Currency</Label>
              <Select
                id="trip-home-curr"
                value={homeCurrency}
                onChange={(e) => setHomeCurrency(e.target.value)}
              >
                {CURRENCY_OPTIONS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="trip-local-curr">Local Currency</Label>
              <Select
                id="trip-local-curr"
                value={localCurrency}
                onChange={(e) => setLocalCurrency(e.target.value)}
              >
                {CURRENCY_OPTIONS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="trip-lang">Local Language</Label>
              <Select
                id="trip-lang"
                value={localLanguage}
                onChange={(e) => setLocalLanguage(e.target.value)}
              >
                {LANGUAGE_OPTIONS.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.label}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="trip-tz">Timezone</Label>
              <Select
                id="trip-tz"
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
              >
                {TIMEZONE_OPTIONS.map((tz) => (
                  <option key={tz} value={tz}>
                    {tz}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="trip-cover">Cover Photo URL or Preset</Label>
            <Input
              id="trip-cover"
              type="url"
              placeholder="https://images.unsplash.com/..."
              value={coverImage}
              onChange={(e) => setCoverImage(e.target.value)}
            />
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 max-h-44 overflow-y-auto pr-1">
              {COVER_PHOTO_PRESETS.map((preset) => {
                const selected = coverImage === preset.url;
                return (
                  <button
                    key={preset.url}
                    type="button"
                    onClick={() => setCoverImage(preset.url)}
                    title={preset.label}
                    className={cn(
                      "group relative h-16 overflow-hidden rounded-xl border-2 text-left transition-[border-color,transform] cursor-pointer",
                      selected
                        ? "border-[var(--trek-accent)] scale-[1.01]"
                        : "border-transparent opacity-85 hover:opacity-100"
                    )}
                  >
                    <img
                      src={preset.url}
                      alt={preset.label}
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute inset-x-0 bottom-0 bg-black/60 px-1.5 py-0.5 text-[10px] font-medium text-white truncate">
                      {preset.label}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <Label htmlFor="trip-notes">Trip Notes</Label>
            <Textarea
              id="trip-notes"
              placeholder="High-level reminders, neighborhoods to stay in, or packing notes..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting
                ? "Saving..."
                : editingTrip
                  ? "Save Changes"
                  : "Create Trip"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
