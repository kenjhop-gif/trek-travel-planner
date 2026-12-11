"use client";

import React, { useEffect, useState } from "react";
import { toast } from "sonner";
import { useTrek } from "@/lib/store";
import { Stay, StayInput } from "@/lib/types";
import { fromDateTimeLocalValue, geocodeAddress, toDateTimeLocalValue } from "@/lib/utils";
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
import { Input, Label, Textarea } from "./ui/input";

interface StayFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tripId: string;
  defaultStartDate: string;
  defaultEndDate: string;
  editingStay?: Stay | null;
}

export function StayFormModal({
  open,
  onOpenChange,
  tripId,
  defaultStartDate,
  defaultEndDate,
  editingStay,
}: StayFormModalProps) {
  const { createStay, updateStay } = useTrek();
  const [submitting, setSubmitting] = useState(false);

  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [lat, setLat] = useState("");
  const [lng, setLng] = useState("");
  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [confirmationCode, setConfirmationCode] = useState("");
  const [phone, setPhone] = useState("");
  const [accessCodes, setAccessCodes] = useState("");
  const [wifiDetails, setWifiDetails] = useState("");
  const [cancellationDeadline, setCancellationDeadline] = useState("");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (!open) return;
    if (editingStay) {
      setName(editingStay.name);
      setAddress(editingStay.address);
      setLat(editingStay.lat != null ? String(editingStay.lat) : "");
      setLng(editingStay.lng != null ? String(editingStay.lng) : "");
      setCheckIn(toDateTimeLocalValue(editingStay.check_in));
      setCheckOut(toDateTimeLocalValue(editingStay.check_out));
      setConfirmationCode(editingStay.confirmation_code || "");
      setPhone(editingStay.phone || "");
      setAccessCodes(editingStay.access_codes || "");
      setWifiDetails(editingStay.wifi_details || "");
      setCancellationDeadline(editingStay.cancellation_deadline || "");
      setNotes(editingStay.notes || "");
    } else {
      setName("");
      setAddress("");
      setLat("");
      setLng("");
      setCheckIn(`${defaultStartDate}T15:00`);
      setCheckOut(`${defaultEndDate}T11:00`);
      setConfirmationCode("");
      setPhone("");
      setAccessCodes("");
      setWifiDetails("");
      setCancellationDeadline("");
      setNotes("");
    }
  }, [defaultEndDate, defaultStartDate, editingStay, open]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !address.trim() || !checkIn || !checkOut) {
      toast.error("Please enter property name, address, and check-in/out times");
      return;
    }

    const inIso = fromDateTimeLocalValue(checkIn);
    const outIso = fromDateTimeLocalValue(checkOut);
    if (new Date(outIso).getTime() <= new Date(inIso).getTime()) {
      toast.error("Check-out must be after check-in");
      return;
    }

    const parsedLat = lat.trim() ? Number(lat) : null;
    const parsedLng = lng.trim() ? Number(lng) : null;

    let finalLat = parsedLat != null && !Number.isNaN(parsedLat) ? parsedLat : null;
    let finalLng = parsedLng != null && !Number.isNaN(parsedLng) ? parsedLng : null;

    setSubmitting(true);
    try {
      if (finalLat == null || finalLng == null) {
        const geo = await geocodeAddress(address.trim() || name.trim());
        if (geo) {
          finalLat = geo.lat;
          finalLng = geo.lng;
        }
      }

      const payload: StayInput = {
        trip_id: tripId,
        name: name.trim(),
        address: address.trim(),
        lat: finalLat,
        lng: finalLng,
        check_in: inIso,
        check_out: outIso,
        confirmation_code: confirmationCode.trim() || null,
        phone: phone.trim() || null,
        access_codes: accessCodes.trim() || null,
        wifi_details: wifiDetails.trim() || null,
        cancellation_deadline: cancellationDeadline || null,
        notes: notes.trim() || null,
      };

      if (editingStay) {
        await updateStay(editingStay.id, payload);
        toast.success("Stay updated");
      } else {
        await createStay(payload);
        toast.success("Stay added");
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
          <DialogTitle>{editingStay ? "Edit Stay" : "Add Hotel or Rental"}</DialogTitle>
          <DialogDescription>
            Store check-in details, door codes, Wi-Fi credentials, and directions.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label htmlFor="stay-name">Property Name (Google Places search)</Label>
              <PlacesAutocompleteInput
                id="stay-name"
                placeholder="e.g., AlmaLusa Baixa/Chiado"
                value={name}
                onValueChange={setName}
                showSearchIcon
                onPlaceSelect={(details) => {
                  if (details.name) setName(details.name);
                  if (details.address) setAddress(details.address);
                  if (details.lat != null) setLat(String(details.lat));
                  if (details.lng != null) setLng(String(details.lng));
                  if (details.phone) setPhone(details.phone);
                }}
                required
              />
            </div>
            <div>
              <Label htmlFor="stay-conf">Confirmation #</Label>
              <Input
                id="stay-conf"
                placeholder="ALMA-4920"
                value={confirmationCode}
                onChange={(e) => setConfirmationCode(e.target.value)}
                className="font-mono"
              />
            </div>
          </div>

          <div>
            <Label htmlFor="stay-addr">Street Address</Label>
            <Input
              id="stay-addr"
              placeholder="Praça do Município 21, 1100-365 Lisboa, Portugal"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label htmlFor="stay-in">Check-in</Label>
              <Input
                id="stay-in"
                type="datetime-local"
                value={checkIn}
                onChange={(e) => setCheckIn(e.target.value)}
                required
                className="font-mono"
              />
            </div>
            <div>
              <Label htmlFor="stay-out">Check-out</Label>
              <Input
                id="stay-out"
                type="datetime-local"
                value={checkOut}
                onChange={(e) => setCheckOut(e.target.value)}
                required
                className="font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label htmlFor="stay-access">Door / Keypad Access Code</Label>
              <Input
                id="stay-access"
                placeholder="Front gate #4821* · Room 304"
                value={accessCodes}
                onChange={(e) => setAccessCodes(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="stay-wifi">Wi-Fi Network & Password</Label>
              <Input
                id="stay-wifi"
                placeholder="Network / Password"
                value={wifiDetails}
                onChange={(e) => setWifiDetails(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label htmlFor="stay-phone">Phone Number</Label>
              <Input
                id="stay-phone"
                type="tel"
                placeholder="+351 21 269 7440"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="stay-cancel">Free Cancellation Deadline</Label>
              <Input
                id="stay-cancel"
                type="date"
                value={cancellationDeadline}
                onChange={(e) => setCancellationDeadline(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="stay-lat">Latitude (optional)</Label>
              <Input
                id="stay-lat"
                type="number"
                step="any"
                placeholder="38.7082"
                value={lat}
                onChange={(e) => setLat(e.target.value)}
                className="font-mono"
              />
            </div>
            <div>
              <Label htmlFor="stay-lng">Longitude (optional)</Label>
              <Input
                id="stay-lng"
                type="number"
                step="any"
                placeholder="-9.1391"
                value={lng}
                onChange={(e) => setLng(e.target.value)}
                className="font-mono"
              />
            </div>
          </div>

          <div>
            <Label htmlFor="stay-notes">Notes</Label>
            <Textarea
              id="stay-notes"
              placeholder="Breakfast hours, luggage storage, late check-in instructions..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Saving..." : editingStay ? "Save Stay" : "Add Stay"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
