"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Clock } from "lucide-react";
import { toast } from "sonner";
import { COMMON_TIMEZONES, lookupAirportTimezone } from "@/lib/airports";
import { useTrek } from "@/lib/store";
import { Flight, FlightInput, TransitType } from "@/lib/types";
import {
  calculateFlightDuration,
  toDateTimeLocalInZone,
  zonedDateTimeToUtcIso,
} from "@/lib/utils";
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

interface FlightFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tripId: string;
  defaultDate: string;
  editingFlight?: Flight | null;
}

const TRANSIT_TYPES: { value: TransitType; label: string }[] = [
  { value: "flight", label: "Flight" },
  { value: "train", label: "Train" },
  { value: "car", label: "Car Rental" },
  { value: "transfer", label: "Airport / Ground Transfer" },
];

function getBrowserTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
}

export function FlightFormModal({
  open,
  onOpenChange,
  tripId,
  defaultDate,
  editingFlight,
}: FlightFormModalProps) {
  const { createFlight, updateFlight, getTripById } = useTrek();
  const trip = getTripById(tripId);
  const [submitting, setSubmitting] = useState(false);

  const [type, setType] = useState<TransitType>("flight");
  const [airline, setAirline] = useState("");
  const [flightNumber, setFlightNumber] = useState("");
  const [departureAirport, setDepartureAirport] = useState("");
  const [arrivalAirport, setArrivalAirport] = useState("");
  const [departureTime, setDepartureTime] = useState("");
  const [arrivalTime, setArrivalTime] = useState("");
  const [departureTimezone, setDepartureTimezone] = useState("America/Toronto");
  const [arrivalTimezone, setArrivalTimezone] = useState("Europe/Lisbon");
  const [depTzManual, setDepTzManual] = useState(false);
  const [arrTzManual, setArrTzManual] = useState(false);
  const [terminal, setTerminal] = useState("");
  const [gate, setGate] = useState("");
  const [seat, setSeat] = useState("");
  const [confirmationCode, setConfirmationCode] = useState("");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (!open) return;
    if (editingFlight) {
      const depTz =
        editingFlight.departure_timezone ||
        lookupAirportTimezone(editingFlight.departure_airport) ||
        getBrowserTimeZone();
      const arrTz =
        editingFlight.arrival_timezone ||
        lookupAirportTimezone(editingFlight.arrival_airport) ||
        trip?.timezone ||
        getBrowserTimeZone();

      setType(editingFlight.type);
      setAirline(editingFlight.airline || "");
      setFlightNumber(editingFlight.flight_number || "");
      setDepartureAirport(editingFlight.departure_airport);
      setArrivalAirport(editingFlight.arrival_airport);
      setDepartureTimezone(depTz);
      setArrivalTimezone(arrTz);
      setDepartureTime(toDateTimeLocalInZone(editingFlight.departure_time, depTz));
      setArrivalTime(toDateTimeLocalInZone(editingFlight.arrival_time, arrTz));
      setDepTzManual(Boolean(editingFlight.departure_timezone));
      setArrTzManual(Boolean(editingFlight.arrival_timezone));
      setTerminal(editingFlight.terminal || "");
      setGate(editingFlight.gate || "");
      setSeat(editingFlight.seat || "");
      setConfirmationCode(editingFlight.confirmation_code || "");
      setNotes(editingFlight.notes || "");
    } else {
      setType("flight");
      setAirline("");
      setFlightNumber("");
      setDepartureAirport("");
      setArrivalAirport("");
      setDepartureTime(`${defaultDate}T09:00`);
      setArrivalTime(`${defaultDate}T16:30`);
      setDepartureTimezone(getBrowserTimeZone());
      setArrivalTimezone(trip?.timezone || "UTC");
      setDepTzManual(false);
      setArrTzManual(false);
      setTerminal("");
      setGate("");
      setSeat("");
      setConfirmationCode("");
      setNotes("");
    }
  }, [defaultDate, editingFlight, open, trip?.timezone]);

  const timezoneOptions = useMemo(() => {
    const existing = new Set(COMMON_TIMEZONES.map((t) => t.value));
    const list = [...COMMON_TIMEZONES];
    if (departureTimezone && !existing.has(departureTimezone)) {
      list.unshift({ value: departureTimezone, label: departureTimezone });
      existing.add(departureTimezone);
    }
    if (arrivalTimezone && !existing.has(arrivalTimezone)) {
      list.unshift({ value: arrivalTimezone, label: arrivalTimezone });
    }
    return list;
  }, [arrivalTimezone, departureTimezone]);

  const liveDurationPreview = useMemo(() => {
    if (!departureTime || !arrivalTime) return null;
    const depIso = zonedDateTimeToUtcIso(departureTime, departureTimezone);
    const arrIso = zonedDateTimeToUtcIso(arrivalTime, arrivalTimezone);
    const diffMs = new Date(arrIso).getTime() - new Date(depIso).getTime();
    if (diffMs <= 0) return null;
    return calculateFlightDuration(depIso, arrIso);
  }, [arrivalTime, arrivalTimezone, departureTime, departureTimezone]);

  function handleDepartureCodeChange(val: string) {
    setDepartureAirport(val);
    if (!depTzManual) {
      const matched = lookupAirportTimezone(val);
      if (matched) setDepartureTimezone(matched);
    }
  }

  function handleArrivalCodeChange(val: string) {
    setArrivalAirport(val);
    if (!arrTzManual) {
      const matched = lookupAirportTimezone(val);
      if (matched) setArrivalTimezone(matched);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!departureAirport.trim() || !arrivalAirport.trim() || !departureTime || !arrivalTime) {
      toast.error("Please enter origin, destination, and departure/arrival times");
      return;
    }

    const depIso = zonedDateTimeToUtcIso(departureTime, departureTimezone);
    const arrIso = zonedDateTimeToUtcIso(arrivalTime, arrivalTimezone);
    if (new Date(arrIso).getTime() <= new Date(depIso).getTime()) {
      toast.error(
        "Arrival time must be after departure time (accounting for timezones)"
      );
      return;
    }

    setSubmitting(true);
    try {
      const payload: FlightInput = {
        trip_id: tripId,
        type,
        airline: airline.trim() || null,
        flight_number: flightNumber.trim() || null,
        departure_airport: departureAirport.trim().toUpperCase(),
        arrival_airport: arrivalAirport.trim().toUpperCase(),
        departure_time: depIso,
        arrival_time: arrIso,
        departure_timezone: departureTimezone,
        arrival_timezone: arrivalTimezone,
        terminal: terminal.trim() || null,
        gate: gate.trim() || null,
        seat: seat.trim() || null,
        confirmation_code: confirmationCode.trim().toUpperCase() || null,
        notes: notes.trim() || null,
      };

      if (editingFlight) {
        await updateFlight(editingFlight.id, payload);
        toast.success("Transit leg updated");
      } else {
        await createFlight(payload);
        toast.success("Transit leg added");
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
          <DialogTitle>
            {editingFlight ? "Edit Flight / Transit" : "Add Flight or Transit"}
          </DialogTitle>
          <DialogDescription>
            Enter local departure and arrival times with their respective timezones—duration and
            layovers adjust automatically.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <Label htmlFor="flt-type">Type</Label>
              <Select
                id="flt-type"
                value={type}
                onChange={(e) => setType(e.target.value as TransitType)}
              >
                {TRANSIT_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="flt-airline">Airline / Operator</Label>
              <Input
                id="flt-airline"
                placeholder="e.g., Air Canada"
                value={airline}
                onChange={(e) => setAirline(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="flt-number">Flight / Route #</Label>
              <Input
                id="flt-number"
                placeholder="e.g., AC 810"
                value={flightNumber}
                onChange={(e) => setFlightNumber(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="flt-from">Origin (Airport / Station)</Label>
              <Input
                id="flt-from"
                placeholder="e.g., YYZ"
                value={departureAirport}
                onChange={(e) => handleDepartureCodeChange(e.target.value)}
                required
                className="font-mono uppercase"
              />
            </div>
            <div>
              <Label htmlFor="flt-to">Destination (Airport / Station)</Label>
              <Input
                id="flt-to"
                placeholder="e.g., LIS"
                value={arrivalAirport}
                onChange={(e) => handleArrivalCodeChange(e.target.value)}
                required
                className="font-mono uppercase"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-2 rounded-xl border border-[var(--trek-border)] bg-[var(--trek-bg)] p-3">
              <div>
                <Label htmlFor="flt-dep">Departure (Origin Local Time)</Label>
                <Input
                  id="flt-dep"
                  type="datetime-local"
                  value={departureTime}
                  onChange={(e) => setDepartureTime(e.target.value)}
                  required
                  className="font-mono bg-[var(--trek-surface)]"
                />
              </div>
              <div>
                <Label htmlFor="flt-dep-tz">Departure Timezone</Label>
                <Select
                  id="flt-dep-tz"
                  value={departureTimezone}
                  onChange={(e) => {
                    setDepartureTimezone(e.target.value);
                    setDepTzManual(true);
                  }}
                  className="h-9 text-xs bg-[var(--trek-surface)]"
                >
                  {timezoneOptions.map((tz) => (
                    <option key={`dep-${tz.value}`} value={tz.value}>
                      {tz.label}
                    </option>
                  ))}
                </Select>
              </div>
            </div>

            <div className="space-y-2 rounded-xl border border-[var(--trek-border)] bg-[var(--trek-bg)] p-3">
              <div>
                <Label htmlFor="flt-arr">Arrival (Destination Local Time)</Label>
                <Input
                  id="flt-arr"
                  type="datetime-local"
                  value={arrivalTime}
                  onChange={(e) => setArrivalTime(e.target.value)}
                  required
                  className="font-mono bg-[var(--trek-surface)]"
                />
              </div>
              <div>
                <Label htmlFor="flt-arr-tz">Arrival Timezone</Label>
                <Select
                  id="flt-arr-tz"
                  value={arrivalTimezone}
                  onChange={(e) => {
                    setArrivalTimezone(e.target.value);
                    setArrTzManual(true);
                  }}
                  className="h-9 text-xs bg-[var(--trek-surface)]"
                >
                  {timezoneOptions.map((tz) => (
                    <option key={`arr-${tz.value}`} value={tz.value}>
                      {tz.label}
                    </option>
                  ))}
                </Select>
              </div>
            </div>
          </div>

          {liveDurationPreview && (
            <div className="flex items-center gap-2 rounded-xl border border-[var(--trek-border)] bg-[var(--trek-surface-subtle)] px-3 py-2 text-xs">
              <Clock className="h-3.5 w-3.5 text-[var(--trek-accent)]" />
              <span className="text-[var(--trek-muted)]">Timezone-adjusted duration:</span>
              <span className="font-mono font-semibold">{liveDurationPreview}</span>
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <Label htmlFor="flt-pnr">Confirmation / PNR</Label>
              <Input
                id="flt-pnr"
                placeholder="K9W4PX"
                value={confirmationCode}
                onChange={(e) => setConfirmationCode(e.target.value)}
                className="font-mono uppercase"
              />
            </div>
            <div>
              <Label htmlFor="flt-term">Terminal</Label>
              <Input
                id="flt-term"
                placeholder="1"
                value={terminal}
                onChange={(e) => setTerminal(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="flt-gate">Gate / Track</Label>
              <Input
                id="flt-gate"
                placeholder="E74"
                value={gate}
                onChange={(e) => setGate(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="flt-seat">Seat</Label>
              <Input
                id="flt-seat"
                placeholder="14A"
                value={seat}
                onChange={(e) => setSeat(e.target.value)}
              />
            </div>
          </div>

          <div>
            <Label htmlFor="flt-notes">Notes</Label>
            <Textarea
              id="flt-notes"
              placeholder="Baggage allowance, lounge notes, or boarding instructions..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Saving..." : editingFlight ? "Save Leg" : "Add Leg"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
