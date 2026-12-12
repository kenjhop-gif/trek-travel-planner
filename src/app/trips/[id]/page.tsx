"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  BedDouble,
  Calendar,
  CheckSquare,
  Clock,
  Compass,
  Globe,
  LayoutGrid,
  Map as MapIcon,
  MapPin,
  Navigation,
  PanelRightClose,
  PanelRightOpen,
  Pencil,
  Plane,
  Trash2,
  Wrench,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import { CopyButton } from "@/components/copy-button";
import { FlightsTab } from "@/components/flights-tab";
import { ItineraryTab } from "@/components/itinerary-tab";
import { ListsTab } from "@/components/lists-tab";
import { PlacesTab } from "@/components/places-tab";
import { StaysTab } from "@/components/stays-tab";
import { ToolkitTab } from "@/components/toolkit-tab";
import { TripFormModal } from "@/components/trip-form-modal";
import { TripMap } from "@/components/trip-map";
import { WeatherCard, WeatherConditionIcon } from "@/components/weather-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { lookupAirportTimezone } from "@/lib/airports";
import { COVER_PHOTO_PRESETS } from "@/lib/seed-data";
import { useTrek } from "@/lib/store";
import { useExchangeRate } from "@/lib/use-exchange-rate";
import { useTripWeather } from "@/lib/use-weather";
import { TripTab } from "@/lib/types";
import {
  calculateNights,
  cn,
  formatDateRange,
  formatLocalClock,
  formatShortDateInZone,
  formatTimeInZone,
  getGoogleMapsDirectionsUrl,
  getTimezoneShortName,
  getTripCountdown,
  getTripDaysCount,
} from "@/lib/utils";

const DESKTOP_TABS: { id: TripTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "overview", label: "Overview", icon: LayoutGrid },
  { id: "flights", label: "Flights", icon: Plane },
  { id: "stays", label: "Stays", icon: BedDouble },
  { id: "itinerary", label: "Itinerary", icon: Calendar },
  { id: "places", label: "Places & Map", icon: MapIcon },
  { id: "lists", label: "Lists", icon: CheckSquare },
  { id: "toolkit", label: "Toolkit", icon: Wrench },
];

const MOBILE_BOTTOM_TABS: {
  id: TripTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "overview", label: "Overview", icon: LayoutGrid },
  { id: "itinerary", label: "Itinerary", icon: Calendar },
  { id: "places", label: "Map", icon: MapIcon },
  { id: "lists", label: "Lists", icon: CheckSquare },
  { id: "toolkit", label: "Toolkit", icon: Wrench },
];

export default function TripDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const tripId = params?.id ?? "";
  const {
    getTripById,
    getFlightsForTrip,
    getStaysForTrip,
    getPlacesForTrip,
    deleteTrip,
    isLoading,
  } = useTrek();

  const trip = getTripById(tripId);
  const flights = useMemo(() => (trip ? getFlightsForTrip(trip.id) : []), [getFlightsForTrip, trip]);
  const stays = useMemo(() => (trip ? getStaysForTrip(trip.id) : []), [getStaysForTrip, trip]);
  const places = useMemo(() => (trip ? getPlacesForTrip(trip.id) : []), [getPlacesForTrip, trip]);

  const fallbackCoords = useMemo(() => {
    const stay = stays.find((s) => s.lat != null && s.lng != null);
    if (stay && stay.lat != null && stay.lng != null) {
      return { lat: stay.lat, lng: stay.lng };
    }
    return null;
  }, [stays]);

  const {
    weather,
    loading: weatherLoading,
    error: weatherError,
    hasCoords,
  } = useTripWeather(trip, fallbackCoords);

  const {
    data: exchange,
    loading: fxLoading,
    error: fxError,
  } = useExchangeRate(trip?.local_currency ?? "EUR", trip?.home_currency ?? "CAD");

  const [activeTab, setActiveTab] = useState<TripTab>("overview");
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [selectedPinId, setSelectedPinId] = useState<string | null>(null);
  const [mapDayFilter, setMapDayFilter] = useState<string>("all");
  const [isMapPanelOpen, setIsMapPanelOpen] = useState(true);
  const [clock, setClock] = useState<{ time: string; date: string } | null>(null);

  function handleSelectPinFromContent(pinId: string | null) {
    setSelectedPinId(pinId);
    if (pinId && typeof window !== "undefined") {
      if (window.innerWidth >= 1280) {
        setIsMapPanelOpen(true);
      } else if (activeTab !== "places") {
        setActiveTab("places");
      }
    }
  }

  useEffect(() => {
    if (!trip) return;
    const updateClock = () => setClock(formatLocalClock(trip.timezone));
    updateClock();
    const timer = window.setInterval(updateClock, 30_000);
    return () => window.clearInterval(timer);
  }, [trip]);

  if (isLoading) {
    return (
      <AppShell>
        <div className="mx-auto max-w-5xl px-4 sm:px-6 py-8 space-y-6">
          <div className="h-64 rounded-2xl border border-[var(--trek-border)] bg-[var(--trek-surface)] animate-pulse" />
          <div className="h-48 rounded-2xl border border-[var(--trek-border)] bg-[var(--trek-surface)] animate-pulse" />
        </div>
      </AppShell>
    );
  }

  if (!trip) {
    return (
      <AppShell>
        <div className="mx-auto max-w-2xl px-4 py-16 text-center space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--trek-surface-subtle)] text-[var(--trek-accent)]">
            <Compass className="h-6 w-6" />
          </div>
          <h1 className="font-serif text-2xl font-semibold">Trip not found</h1>
          <p className="text-sm text-[var(--trek-muted)]">
            This trip may have been deleted or belongs to a different workspace.
          </p>
          <Button asChild>
            <Link href="/">Back to Dashboard</Link>
          </Button>
        </div>
      </AppShell>
    );
  }

  const countdown = getTripCountdown(trip.start_date, trip.end_date);
  const daysCount = getTripDaysCount(trip.start_date, trip.end_date);
  const coverSrc = trip.cover_image || COVER_PHOTO_PRESETS[0].url;
  const canShowRightMapPanel =
    activeTab === "stays" || activeTab === "places" || activeTab === "itinerary";
  const showRightMapPanel = canShowRightMapPanel && isMapPanelOpen;

  const nextFlight = flights[0] ?? null;
  const primaryStay = stays[0] ?? null;

  const mobileBottomNav = (
    <nav
      aria-label="Trip sections"
      className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-[var(--trek-border)] bg-[var(--trek-surface)]/95 backdrop-blur-md px-2 py-1.5"
    >
      <div className="grid grid-cols-5 gap-1">
        {MOBILE_BOTTOM_TABS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={cn(
                "flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-medium transition-[color,background-color] cursor-pointer",
                isActive
                  ? "text-[var(--trek-accent)] bg-[var(--trek-surface-subtle)]"
                  : "text-[var(--trek-muted)]"
              )}
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );

  return (
    <AppShell
      headerLeft={
        <div className="flex items-center gap-2 min-w-0">
          <Button variant="ghost" size="sm" asChild className="px-2">
            <Link href="/">
              <ArrowLeft className="h-4 w-4" />
              <span className="hidden sm:inline">Trips</span>
            </Link>
          </Button>
          <span className="text-[var(--trek-border)]">/</span>
          <span className="text-sm font-medium truncate">{trip.destination}</span>
        </div>
      }
      headerRight={
        <div className="flex items-center gap-1.5">
          {canShowRightMapPanel && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsMapPanelOpen((open) => !open)}
              className="hidden xl:inline-flex"
            >
              {isMapPanelOpen ? (
                <>
                  <PanelRightClose className="h-3.5 w-3.5" />
                  <span>Hide Map</span>
                </>
              ) : (
                <>
                  <PanelRightOpen className="h-3.5 w-3.5" />
                  <span>Show Map</span>
                </>
              )}
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={() => setEditModalOpen(true)}>
            <Pencil className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Edit Trip</span>
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setDeleteConfirmOpen(true)}
            aria-label="Delete trip"
            className="h-9 w-9 text-red-600 hover:text-red-600"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      }
      rightPanel={
        showRightMapPanel ? (
          <div className="p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium uppercase tracking-wider text-[var(--trek-muted)]">
                Trip Map
              </span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setIsMapPanelOpen(false)}
                aria-label="Close trip map"
                className="h-7 px-2 text-xs text-[var(--trek-muted)] hover:text-[var(--trek-text)]"
              >
                <X className="h-3.5 w-3.5" />
                <span>Close</span>
              </Button>
            </div>
            <TripMap
              trip={trip}
              stays={stays}
              places={places}
              selectedPinId={selectedPinId}
              onSelectPin={setSelectedPinId}
              dayFilter={mapDayFilter}
              onDayFilterChange={setMapDayFilter}
            />
          </div>
        ) : undefined
      }
      mobileBottomNav={mobileBottomNav}
    >
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Full-Bleed Editorial Hero Banner */}
        <section className="relative overflow-hidden rounded-3xl border border-[var(--trek-border)] shadow-sm">
          <div className="relative min-h-[260px] sm:min-h-[300px] flex flex-col justify-between p-6 sm:p-8 text-white">
            <img
              src={coverSrc}
              alt={trip.destination}
              className="absolute inset-0 h-full w-full object-cover"
            />
            <div
              className="absolute inset-0"
              style={{
                background:
                  "linear-gradient(180deg, rgba(15,23,42,0.22) 0%, rgba(15,23,42,0.45) 45%, rgba(15,23,42,0.88) 100%)",
              }}
            />

            <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Badge
                  variant={countdown.tone === "active" ? "accent" : "default"}
                  className="font-mono backdrop-blur-sm"
                >
                  {countdown.label}
                </Badge>
                {trip.status === "archived" && (
                  <Badge variant="subtle" className="bg-black/50 text-white border-white/20">
                    Archived
                  </Badge>
                )}
              </div>

              <span className="rounded-full bg-black/45 px-3 py-1 font-mono text-xs text-white backdrop-blur-sm">
                {daysCount} {daysCount === 1 ? "day" : "days"}
              </span>
            </div>

            <div className="relative z-10 space-y-2 max-w-2xl pt-8">
              <div className="flex items-center gap-1.5 text-sm text-white/85">
                <MapPin className="h-4 w-4 shrink-0" />
                <span>{trip.destination}</span>
              </div>
              <h1 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight leading-tight">
                {trip.title}
              </h1>
              <div className="flex items-center gap-2 text-sm text-white/90">
                <Calendar className="h-4 w-4 shrink-0" />
                <span>{formatDateRange(trip.start_date, trip.end_date)}</span>
              </div>
            </div>
          </div>

          {/* Floating Quick-Glance Vitals Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[var(--trek-border)] bg-[var(--trek-surface)] px-4 py-3.5">
            <div className="px-2 py-1">
              <div className="flex items-center gap-1.5 text-[11px] text-[var(--trek-muted)]">
                <Clock className="h-3.5 w-3.5 text-[var(--trek-accent)]" />
                Local Clock
              </div>
              <div className="font-mono text-sm font-semibold mt-0.5">
                {clock ? `${clock.time} · ${clock.date}` : "--:--"}
              </div>
            </div>

            <div className="px-2 py-1">
              <div className="flex items-center gap-1.5 text-[11px] text-[var(--trek-muted)]">
                {weather ? (
                  <WeatherConditionIcon
                    code={weather.currentCode ?? weather.days[0]?.weatherCode ?? 1}
                    className="h-3.5 w-3.5 text-[var(--trek-accent)]"
                  />
                ) : (
                  <Compass className="h-3.5 w-3.5 text-[var(--trek-accent)]" />
                )}
                <span>{weather?.mode === "forecast" ? "Forecast" : "Climate"}</span>
              </div>
              <div className="font-mono text-sm font-semibold mt-0.5">
                {weather
                  ? weather.mode === "forecast" && weather.currentTemp != null
                    ? `${weather.currentTemp}°C · ${weather.avgHigh}°/${weather.avgLow}°`
                    : `${weather.avgHigh}° / ${weather.avgLow}°C`
                  : weatherLoading
                    ? "Loading..."
                    : "—"}
              </div>
            </div>

            <div className="px-2 py-1">
              <div className="flex items-center gap-1.5 text-[11px] text-[var(--trek-muted)]">
                <Globe className="h-3.5 w-3.5 text-[var(--trek-accent)]" />
                Exchange Rate
              </div>
              <div className="font-mono text-sm font-semibold mt-0.5 truncate">
                {exchange
                  ? `1 ${trip.local_currency} = ${exchange.rate.toFixed(
                      trip.home_currency === "JPY" || trip.local_currency === "JPY" ? 2 : 2
                    )} ${trip.home_currency}`
                  : `${trip.home_currency} ↔ ${trip.local_currency}`}
              </div>
            </div>

            <div className="px-2 py-1">
              <div className="text-[11px] text-[var(--trek-muted)]">Saved</div>
              <div className="font-mono text-sm font-semibold mt-0.5">
                {flights.length} transit · {stays.length} {stays.length === 1 ? "stay" : "stays"} ·{" "}
                {places.length} {places.length === 1 ? "place" : "places"}
              </div>
            </div>
          </div>
        </section>

        {/* Section Tabs (visible across desktop & quick switch on mobile for Flights/Stays) */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {DESKTOP_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "inline-flex items-center gap-2 whitespace-nowrap rounded-xl border px-3.5 py-2 text-sm font-medium transition-[background-color,border-color,color] cursor-pointer",
                  active
                    ? "border-[var(--trek-accent)] bg-[var(--trek-accent)] text-[var(--trek-accent-fg)] shadow-sm"
                    : "border-[var(--trek-border)] bg-[var(--trek-surface)] text-[var(--trek-muted)] hover:text-[var(--trek-text)] hover:bg-[var(--trek-surface-subtle)]"
                )}
              >
                <Icon className="h-4 w-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Active Tab Content */}
        {activeTab === "overview" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Next Transit Card */}
            <div className="rounded-2xl border border-[var(--trek-border)] bg-[var(--trek-surface)] p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <Plane className="h-4 w-4 text-[var(--trek-accent)]" />
                  <span>Next Flight / Transit</span>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setActiveTab("flights")}
                  className="text-xs h-7"
                >
                  View all ({flights.length})
                </Button>
              </div>

              {nextFlight ? (
                <div className="space-y-3">
                  <div className="flex items-baseline justify-between gap-2">
                    <div className="font-mono text-2xl font-semibold">
                      {nextFlight.departure_airport} → {nextFlight.arrival_airport}
                    </div>
                    <div className="font-mono text-sm text-[var(--trek-muted)]">
                      {formatTimeInZone(
                        nextFlight.departure_time,
                        nextFlight.departure_timezone ||
                          lookupAirportTimezone(nextFlight.departure_airport)
                      )}{" "}
                      {getTimezoneShortName(
                        nextFlight.departure_time,
                        nextFlight.departure_timezone ||
                          lookupAirportTimezone(nextFlight.departure_airport)
                      )}
                    </div>
                  </div>
                  <div className="text-xs text-[var(--trek-muted)]">
                    {nextFlight.airline} {nextFlight.flight_number} ·{" "}
                    {formatShortDateInZone(
                      nextFlight.departure_time,
                      nextFlight.departure_timezone ||
                        lookupAirportTimezone(nextFlight.departure_airport)
                    )}
                  </div>
                  {nextFlight.confirmation_code && (
                    <CopyButton
                      value={nextFlight.confirmation_code}
                      label={`PNR ${nextFlight.confirmation_code}`}
                      toastMessage="Confirmation code copied"
                    />
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-sm text-[var(--trek-muted)]">
                    No flights or rail legs added yet.
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setActiveTab("flights")}
                  >
                    Add Flight / Transit
                  </Button>
                </div>
              )}
            </div>

            {/* Primary Stay Card */}
            <div className="rounded-2xl border border-[var(--trek-border)] bg-[var(--trek-surface)] p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <BedDouble className="h-4 w-4 text-[var(--trek-accent)]" />
                  <span>Primary Stay</span>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setActiveTab("stays")}
                  className="text-xs h-7"
                >
                  View all ({stays.length})
                </Button>
              </div>

              {primaryStay ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-serif text-lg font-semibold truncate">
                      {primaryStay.name}
                    </div>
                    <Badge variant="subtle" className="font-mono shrink-0">
                      {calculateNights(primaryStay.check_in, primaryStay.check_out)} nights
                    </Badge>
                  </div>
                  <p className="text-xs text-[var(--trek-muted)] line-clamp-2">
                    {primaryStay.address}
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <CopyButton
                      value={primaryStay.address}
                      label="Copy Address"
                      toastMessage="Address copied"
                      mono={false}
                    />
                    <Button variant="secondary" size="sm" className="h-7 text-xs" asChild>
                      <a
                        href={getGoogleMapsDirectionsUrl({
                          lat: primaryStay.lat,
                          lng: primaryStay.lng,
                          address: primaryStay.address,
                          name: primaryStay.name,
                        })}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <Navigation className="h-3 w-3" />
                        Directions
                      </a>
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-sm text-[var(--trek-muted)]">
                    No accommodations saved yet.
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setActiveTab("stays")}
                  >
                    Add Stay
                  </Button>
                </div>
              )}
            </div>

            {/* Saved Places Summary Card */}
            <div className="md:col-span-2 rounded-2xl border border-[var(--trek-border)] bg-[var(--trek-surface)] p-5 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <MapPin className="h-4 w-4 text-[var(--trek-accent)]" />
                  <span>Places & Interactive Map</span>
                </div>
                <p className="text-xs text-[var(--trek-muted)]">
                  <span className="font-mono font-medium text-[var(--trek-text)]">
                    {places.filter((p) => p.visited).length}/{places.length}
                  </span>{" "}
                  places visited ·{" "}
                  <span className="font-mono font-medium text-[var(--trek-text)]">
                    {places.filter((p) => p.priority === "must_do").length}
                  </span>{" "}
                  Must-Do spots pinned
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={() => setActiveTab("itinerary")}>
                  Open Itinerary
                </Button>
                <Button size="sm" onClick={() => setActiveTab("places")}>
                  Open Map
                </Button>
              </div>
            </div>

            {/* Weather Bento Card */}
            <div className="md:col-span-2">
              <WeatherCard
                destination={trip.destination}
                weather={weather}
                loading={weatherLoading}
                error={weatherError}
                hasCoords={hasCoords}
              />
            </div>

            {/* Editorial Notes Card */}
            <div className="md:col-span-2 rounded-2xl border border-[var(--trek-border)] bg-[var(--trek-surface)] p-5 space-y-2">
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-lg font-semibold">Field Notes</h2>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 text-xs"
                  onClick={() => setEditModalOpen(true)}
                >
                  Edit
                </Button>
              </div>
              <p className="text-sm leading-relaxed text-[var(--trek-muted)]">
                {trip.notes ||
                  "No field notes yet. Use Edit Trip to jot down neighborhoods, dining ideas, or reminders."}
              </p>
            </div>
          </div>
        )}

        {activeTab === "flights" && (
          <FlightsTab tripId={trip.id} tripStartDate={trip.start_date} />
        )}

        {activeTab === "stays" && (
          <StaysTab
            tripId={trip.id}
            tripStartDate={trip.start_date}
            tripEndDate={trip.end_date}
          />
        )}

        {activeTab === "itinerary" && (
          <ItineraryTab
            trip={trip}
            flights={flights}
            stays={stays}
            places={places}
            dayFilter={mapDayFilter}
            onDayFilterChange={setMapDayFilter}
            onSelectPin={handleSelectPinFromContent}
          />
        )}

        {activeTab === "places" && (
          <PlacesTab
            trip={trip}
            stays={stays}
            selectedPinId={selectedPinId}
            onSelectPin={setSelectedPinId}
            dayFilter={mapDayFilter}
            onDayFilterChange={setMapDayFilter}
          />
        )}

        {activeTab === "lists" && <ListsTab tripId={trip.id} />}

        {activeTab === "toolkit" && (
          <ToolkitTab
            trip={trip}
            weather={weather}
            weatherLoading={weatherLoading}
            weatherError={weatherError}
            hasCoords={hasCoords}
            exchange={exchange}
            fxLoading={fxLoading}
            fxError={fxError}
          />
        )}
      </div>

      <TripFormModal
        open={editModalOpen}
        onOpenChange={setEditModalOpen}
        editingTrip={trip}
      />

      <Dialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Delete this trip?</DialogTitle>
            <DialogDescription>
              This permanently removes <strong>{trip.title}</strong> along with its flights,
              stays, places, and checklists.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteConfirmOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={async () => {
                await deleteTrip(trip.id);
                setDeleteConfirmOpen(false);
                toast.success(`Deleted "${trip.title}"`);
                router.push("/");
              }}
            >
              Delete Trip
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
