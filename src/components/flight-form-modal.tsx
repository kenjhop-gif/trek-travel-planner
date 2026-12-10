"use client";

import React, { useEffect, useState } from "react";
import { toast } from "sonner";
import { useTrek } from "@/lib/store";
import { Flight, FlightInput, TransitType } from "@/lib/types";
import { fromDateTimeLocalValue, toDateTimeLocalValue } from "@/lib/utils";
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

export function FlightFormModal({
  open,
  onOpenChange,
  tripId,
  defaultDate,
  editingFlight,
}: FlightFormModalProps) {
  const { createFlight, updateFlight } = useTrek();
  const [submitting, setSubmitting] = useState(false);

  const [type, setType] = useState<TransitType>("flight");
  const [airline, setAirline] = useState("");
  const [flightNumber, setFlightNumber] = useState("");
  const [departureAirport, setDepartureAirport] = useState("");
  const [arrivalAirport, setArrivalAirport] = useState("");
  const [departureTime, setDepartureTime] = useState("");
  const [arrivalTime, setArrivalTime] = useState("");
  const [terminal, setTerminal] = useState("");
  const [gate, setGate] = useState("");
  const [seat, setSeat] = useState("");
  const [confirmationCode, setConfirmationCode] = useState("");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (!open) return;
    if (editingFlight) {
      setType(editingFlight.type);
      setAirline(editingFlight.airline || "");
      setFlightNumber(editingFlight.flight_number || "");
      setDepartureAirport(editingFlight.departure_airport);
      setArrivalAirport(editingFlight.arrival_airport);
      setDepartureTime(toDateTimeLocalValue(editingFlight.departure_time));
      setArrivalTime(toDateTimeLocalValue(editingFlight.arrival_time));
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
      setArrivalTime(`${defaultDate}T12:30`);
      setTerminal("");
      setGate("");
      setSeat("");
      setConfirmationCode("");
      setNotes("");
    }
  }, [defaultDate, editingFlight, open]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!departureAirport.trim() || !arrivalAirport.trim() || !departureTime || !arrivalTime) {
      toast.error("Please enter origin, destination, and departure/arrival times");
      return;
    }

    const depIso = fromDateTimeLocalValue(departureTime);
    const arrIso = fromDateTimeLocalValue(arrivalTime);
    if (new Date(arrIso).getTime() <= new Date(depIso).getTime()) {
      toast.error("Arrival time must be after departure time");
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
            Track flights, rail journeys, car rentals, or airport transfers.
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
                onChange={(e) => setDepartureAirport(e.target.value)}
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
                onChange={(e) => setArrivalAirport(e.target.value)}
                required
                className="font-mono uppercase"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label htmlFor="flt-dep">Departure (Local Time)</Label>
              <Input
                id="flt-dep"
                type="datetime-local"
                value={departureTime}
                onChange={(e) => setDepartureTime(e.target.value)}
                required
                className="font-mono"
              />
            </div>
            <div>
              <Label htmlFor="flt-arr">Arrival (Local Time)</Label>
              <Input
                id="flt-arr"
                type="datetime-local"
                value={arrivalTime}
                onChange={(e) => setArrivalTime(e.target.value)}
                required
                className="font-mono"
              />
            </div>
          </div>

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
