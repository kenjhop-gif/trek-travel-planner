"use client";

import React, { useEffect, useState } from "react";
import { toast } from "sonner";
import { useTrek } from "@/lib/store";
import { Place, PlaceCategory, PlaceInput, PlacePriority, Trip } from "@/lib/types";
import { geocodeAddress, getTripDayList } from "@/lib/utils";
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

interface PlaceFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  trip: Trip;
  editingPlace?: Place | null;
  defaultDay?: string | null;
}

const CATEGORIES: PlaceCategory[] = [
  "Food",
  "Sights",
  "Nature",
  "Museum",
  "Nightlife",
  "Shopping",
];

export function PlaceFormModal({
  open,
  onOpenChange,
  trip,
  editingPlace,
  defaultDay,
}: PlaceFormModalProps) {
  const { createPlace, updatePlace } = useTrek();
  const [submitting, setSubmitting] = useState(false);

  const [name, setName] = useState("");
  const [category, setCategory] = useState<PlaceCategory>("Sights");
  const [priority, setPriority] = useState<PlacePriority>("must_do");
  const [address, setAddress] = useState("");
  const [lat, setLat] = useState("");
  const [lng, setLng] = useState("");
  const [assignedDay, setAssignedDay] = useState("");
  const [openingHours, setOpeningHours] = useState("");
  const [url, setUrl] = useState("");
  const [visited, setVisited] = useState(false);
  const [notes, setNotes] = useState("");

  const days = getTripDayList(trip.start_date, trip.end_date);

  useEffect(() => {
    if (!open) return;
    if (editingPlace) {
      setName(editingPlace.name);
      setCategory(editingPlace.category);
      setPriority(editingPlace.priority);
      setAddress(editingPlace.address || "");
      setLat(editingPlace.lat != null ? String(editingPlace.lat) : "");
      setLng(editingPlace.lng != null ? String(editingPlace.lng) : "");
      setAssignedDay(editingPlace.assigned_day || "");
      setOpeningHours(editingPlace.opening_hours || "");
      setUrl(editingPlace.url || "");
      setVisited(editingPlace.visited);
      setNotes(editingPlace.notes || "");
    } else {
      setName("");
      setCategory("Sights");
      setPriority("must_do");
      setAddress("");
      setLat("");
      setLng("");
      setAssignedDay(defaultDay || "");
      setOpeningHours("");
      setUrl("");
      setVisited(false);
      setNotes("");
    }
  }, [defaultDay, editingPlace, open]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Please enter a place name");
      return;
    }

    const parsedLat = lat.trim() ? Number(lat) : null;
    const parsedLng = lng.trim() ? Number(lng) : null;

    let finalLat = parsedLat != null && !Number.isNaN(parsedLat) ? parsedLat : null;
    let finalLng = parsedLng != null && !Number.isNaN(parsedLng) ? parsedLng : null;

    setSubmitting(true);
    try {
      if (finalLat == null || finalLng == null) {
        const query = address.trim()
          ? address.trim()
          : `${name.trim()}, ${trip.destination}`;
        const geo = await geocodeAddress(query);
        if (geo) {
          finalLat = geo.lat;
          finalLng = geo.lng;
        }
      }

      const payload: PlaceInput = {
        trip_id: trip.id,
        name: name.trim(),
        category,
        priority,
        address: address.trim() || null,
        lat: finalLat,
        lng: finalLng,
        assigned_day: assignedDay || null,
        opening_hours: openingHours.trim() || null,
        url: url.trim() || null,
        visited,
        notes: notes.trim() || null,
      };

      if (editingPlace) {
        await updatePlace(editingPlace.id, payload);
        toast.success("Place updated");
      } else {
        await createPlace(payload);
        toast.success(`Added "${payload.name}"`);
      }
      onOpenChange(false);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>{editingPlace ? "Edit Place" : "Add Place to Visit"}</DialogTitle>
          <DialogDescription>
            Search with Google Places Autocomplete or enter address, hours, and day assignment.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="place-name">Place Name (Google Places search)</Label>
            <PlacesAutocompleteInput
              id="place-name"
              placeholder="e.g., Pastéis de Belém, Lisbon"
              value={name}
              onValueChange={setName}
              showSearchIcon
              onPlaceSelect={(details) => {
                if (details.name) setName(details.name);
                if (details.address) setAddress(details.address);
                if (details.lat != null) setLat(String(details.lat));
                if (details.lng != null) setLng(String(details.lng));
                if (details.openingHours) setOpeningHours(details.openingHours);
                if (details.website) setUrl(details.website);
              }}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <Label htmlFor="place-category">Category</Label>
              <Select
                id="place-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as PlaceCategory)}
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="place-priority">Priority</Label>
              <Select
                id="place-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as PlacePriority)}
              >
                <option value="must_do">Must-Do</option>
                <option value="maybe">If Time Permits</option>
              </Select>
            </div>
            <div>
              <Label htmlFor="place-day">Assigned Day</Label>
              <Select
                id="place-day"
                value={assignedDay}
                onChange={(e) => setAssignedDay(e.target.value)}
              >
                <option value="">Unassigned</option>
                {days.map((d) => (
                  <option key={d.dateStr} value={d.dateStr}>
                    {d.label} · {d.shortDate}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div>
            <Label htmlFor="place-address">Address</Label>
            <Input
              id="place-address"
              placeholder="Street address"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label htmlFor="place-hours">Opening Hours</Label>
              <Input
                id="place-hours"
                placeholder="e.g., 09:00 – 18:00"
                value={openingHours}
                onChange={(e) => setOpeningHours(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="place-url">Website</Label>
              <Input
                id="place-url"
                type="url"
                placeholder="https://..."
                value={url}
                onChange={(e) => setUrl(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="place-lat">Latitude (optional)</Label>
              <Input
                id="place-lat"
                type="number"
                step="any"
                placeholder="38.6975"
                value={lat}
                onChange={(e) => setLat(e.target.value)}
                className="font-mono"
              />
            </div>
            <div>
              <Label htmlFor="place-lng">Longitude (optional)</Label>
              <Input
                id="place-lng"
                type="number"
                step="any"
                placeholder="-9.2032"
                value={lng}
                onChange={(e) => setLng(e.target.value)}
                className="font-mono"
              />
            </div>
          </div>

          <div>
            <Label htmlFor="place-notes">Personal Notes</Label>
            <Textarea
              id="place-notes"
              placeholder="What to order, ticket reminders, best time of day..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={visited}
              onChange={(e) => setVisited(e.target.checked)}
              className="h-4 w-4 rounded border-[var(--trek-border)] accent-[var(--trek-accent)]"
            />
            <span>Mark as visited</span>
          </label>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Saving..." : editingPlace ? "Save Place" : "Add Place"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
