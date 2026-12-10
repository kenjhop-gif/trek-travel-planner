"use client";

import React from "react";
import { ExchangeRateData } from "@/lib/use-exchange-rate";
import { TripWeatherData } from "@/lib/use-weather";
import { Trip } from "@/lib/types";
import { CurrencyConverter } from "./currency-converter";
import { PhrasebookSection } from "./phrasebook-section";
import { WeatherCard } from "./weather-card";

interface ToolkitTabProps {
  trip: Trip;
  weather: TripWeatherData | null;
  weatherLoading: boolean;
  weatherError: string | null;
  hasCoords: boolean;
  exchange: ExchangeRateData | null;
  fxLoading: boolean;
  fxError: string | null;
}

export function ToolkitTab({
  trip,
  weather,
  weatherLoading,
  weatherError,
  hasCoords,
  exchange,
  fxLoading,
  fxError,
}: ToolkitTabProps) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-serif text-2xl font-semibold">Travel Toolkit</h2>
        <p className="text-sm text-[var(--trek-muted)]">
          Offline-ready currency converter, Tap-to-Speak phrasebook, and Open-Meteo weather.
        </p>
      </div>

      <CurrencyConverter
        localCurrency={trip.local_currency}
        homeCurrency={trip.home_currency}
        exchange={exchange}
        loading={fxLoading}
        error={fxError}
      />

      <PhrasebookSection trip={trip} />

      <WeatherCard
        destination={trip.destination}
        weather={weather}
        loading={weatherLoading}
        error={weatherError}
        hasCoords={hasCoords}
      />
    </div>
  );
}
