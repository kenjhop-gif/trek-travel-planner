"use client";

import React, { useState } from "react";
import { Archive, Compass, Plus } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { TripCard } from "@/components/trip-card";
import { TripFormModal } from "@/components/trip-form-modal";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useTrek } from "@/lib/store";
import { Trip } from "@/lib/types";

export default function TripDashboardPage() {
  const { trips, flights, stays, isLoading } = useTrek();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTrip, setEditingTrip] = useState<Trip | null>(null);
  const [activeTab, setActiveTab] = useState<"upcoming" | "archived">("upcoming");

  const upcomingTrips = trips
    .filter((t) => t.status === "upcoming")
    .sort((a, b) => a.start_date.localeCompare(b.start_date));

  const archivedTrips = trips
    .filter((t) => t.status === "archived")
    .sort((a, b) => b.start_date.localeCompare(a.start_date));

  function openNewTrip() {
    setEditingTrip(null);
    setModalOpen(true);
  }

  function openEditTrip(trip: Trip) {
    setEditingTrip(trip);
    setModalOpen(true);
  }

  return (
    <AppShell
      headerLeft={
        <span className="hidden lg:inline text-sm font-medium text-[var(--trek-muted)]">
          Personal Travel Planner
        </span>
      }
      headerRight={
        <Button size="sm" onClick={openNewTrip}>
          <Plus className="h-4 w-4" />
          New Trip
        </Button>
      }
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Editorial Hero Header */}
        <section className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-[var(--trek-border)] pb-7">
          <div className="space-y-2 max-w-2xl">
            <h1 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight leading-tight">
              Your Journeys, Collected
            </h1>
            <p className="text-sm sm:text-base text-[var(--trek-muted)] leading-relaxed">
              Every boarding pass, hotel keycode, and neighborhood note organized in one calm
              travel workspace.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="grid grid-cols-3 gap-3 rounded-2xl border border-[var(--trek-border)] bg-[var(--trek-surface)] px-4 py-2.5">
              <div>
                <div className="text-[11px] text-[var(--trek-muted)]">Upcoming</div>
                <div className="font-mono text-lg font-semibold">{upcomingTrips.length}</div>
              </div>
              <div className="border-l border-[var(--trek-border)] pl-3">
                <div className="text-[11px] text-[var(--trek-muted)]">Transit Legs</div>
                <div className="font-mono text-lg font-semibold">{flights.length}</div>
              </div>
              <div className="border-l border-[var(--trek-border)] pl-3">
                <div className="text-[11px] text-[var(--trek-muted)]">Stays</div>
                <div className="font-mono text-lg font-semibold">{stays.length}</div>
              </div>
            </div>
          </div>
        </section>

        {/* Upcoming & Past Trips Tabs */}
        <Tabs
          value={activeTab}
          onValueChange={(v) => setActiveTab(v as "upcoming" | "archived")}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <TabsList>
              <TabsTrigger value="upcoming">
                Upcoming ({upcomingTrips.length})
              </TabsTrigger>
              <TabsTrigger value="archived">
                Past Trips ({archivedTrips.length})
              </TabsTrigger>
            </TabsList>

            <Button variant="outline" size="sm" onClick={openNewTrip}>
              <Plus className="h-4 w-4" />
              Add Trip
            </Button>
          </div>

          <TabsContent value="upcoming" className="mt-6">
            {isLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[1, 2, 3].map((n) => (
                  <div
                    key={n}
                    className="h-72 rounded-2xl border border-[var(--trek-border)] bg-[var(--trek-surface)] animate-pulse"
                  />
                ))}
              </div>
            ) : upcomingTrips.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[var(--trek-border)] bg-[var(--trek-surface)] p-12 text-center space-y-4">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--trek-surface-subtle)] text-[var(--trek-accent)]">
                  <Compass className="h-6 w-6" />
                </div>
                <div className="space-y-1">
                  <h2 className="font-serif text-xl font-semibold">No upcoming trips yet</h2>
                  <p className="text-sm text-[var(--trek-muted)] max-w-md mx-auto">
                    Start planning your next departure with flights, stays, and local currency
                    settings.
                  </p>
                </div>
                <Button onClick={openNewTrip}>
                  <Plus className="h-4 w-4" />
                  Plan Your First Trip
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {upcomingTrips.map((trip) => (
                  <TripCard key={trip.id} trip={trip} onEdit={openEditTrip} />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="archived" className="mt-6">
            {archivedTrips.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[var(--trek-border)] bg-[var(--trek-surface)] p-12 text-center space-y-3">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--trek-surface-subtle)] text-[var(--trek-muted)]">
                  <Archive className="h-6 w-6" />
                </div>
                <h2 className="font-serif text-xl font-semibold">No archived trips</h2>
                <p className="text-sm text-[var(--trek-muted)] max-w-md mx-auto">
                  Archive completed trips from their card menu to keep your active dashboard
                  focused.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {archivedTrips.map((trip) => (
                  <TripCard key={trip.id} trip={trip} onEdit={openEditTrip} />
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>

      <TripFormModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        editingTrip={editingTrip}
      />
    </AppShell>
  );
}
