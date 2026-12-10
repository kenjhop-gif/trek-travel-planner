"use client";

import { useEffect, useState } from "react";
import { Trip } from "./types";
import { getTripCountdown, parseLocalDate } from "./utils";

const WEATHER_CACHE_KEY = "trek-weather-cache-v1";

export interface DailyWeatherPoint {
  date: string;
  weatherCode: number;
  tempMax: number;
  tempMin: number;
  rainProb?: number | null;
  precipMm?: number | null;
  windMax?: number | null;
  sunrise?: string | null;
  sunset?: string | null;
}

export interface TripWeatherData {
  mode: "forecast" | "historical";
  currentTemp?: number | null;
  currentCode?: number | null;
  days: DailyWeatherPoint[];
  avgHigh: number;
  avgLow: number;
  updatedAt: string;
  fromCache?: boolean;
}

function shiftDateBackYears(dateStr: string, years: number): string {
  const d = parseLocalDate(dateStr);
  d.setFullYear(d.getFullYear() - years);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function clampEndDate(startStr: string, endStr: string, maxDays = 10): string {
  const start = parseLocalDate(startStr);
  const end = parseLocalDate(endStr);
  const maxEnd = new Date(start.getTime() + (maxDays - 1) * 86_400_000);
  const chosen = end.getTime() > maxEnd.getTime() ? maxEnd : end;
  const y = chosen.getFullYear();
  const m = String(chosen.getMonth() + 1).padStart(2, "0");
  const day = String(chosen.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function readWeatherCache(cacheKey: string): TripWeatherData | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(WEATHER_CACHE_KEY);
    if (!raw) return null;
    const all = JSON.parse(raw) as Record<string, TripWeatherData>;
    return all[cacheKey] ?? null;
  } catch {
    return null;
  }
}

function writeWeatherCache(cacheKey: string, data: TripWeatherData) {
  if (typeof window === "undefined") return;
  try {
    const raw = window.localStorage.getItem(WEATHER_CACHE_KEY);
    const all = raw ? (JSON.parse(raw) as Record<string, TripWeatherData>) : {};
    all[cacheKey] = data;
    window.localStorage.setItem(WEATHER_CACHE_KEY, JSON.stringify(all));
  } catch {
    // ignore storage quota errors
  }
}

export function useTripWeather(
  trip: Trip | undefined,
  fallbackCoords?: { lat: number; lng: number } | null
) {
  const lat = trip?.center_lat ?? fallbackCoords?.lat ?? null;
  const lng = trip?.center_lng ?? fallbackCoords?.lng ?? null;

  const [weather, setWeather] = useState<TripWeatherData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!trip || lat == null || lng == null) {
      setWeather(null);
      return;
    }

    let cancelled = false;
    const countdown = getTripCountdown(trip.start_date, trip.end_date);
    const isForecast = countdown.daysUntilStart <= 10 && countdown.daysUntilStart >= -14;
    const mode: "forecast" | "historical" = isForecast ? "forecast" : "historical";
    const cacheKey = `${trip.id}:${mode}:${lat.toFixed(2)},${lng.toFixed(2)}:${trip.start_date}`;

    const cached = readWeatherCache(cacheKey);
    if (cached) {
      setWeather({ ...cached, fromCache: true });
    }

    async function fetchWeather() {
      if (!trip) return;
      setLoading(true);
      setError(null);

      try {
        let url = "";
        if (isForecast) {
          url =
            `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}` +
            `&current=temperature_2m,weather_code` +
            `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max,sunrise,sunset` +
            `&timezone=auto&forecast_days=7`;
        } else {
          const clampedEnd = clampEndDate(trip.start_date, trip.end_date, 10);
          let yearsBack = 1;
          const todayMinusBuffer = new Date(Date.now() - 7 * 86_400_000);
          if (parseLocalDate(shiftDateBackYears(clampedEnd, 1)) > todayMinusBuffer) {
            yearsBack = 2;
          }
          const archiveStart = shiftDateBackYears(trip.start_date, yearsBack);
          const archiveEnd = shiftDateBackYears(clampedEnd, yearsBack);
          url =
            `https://archive-api.open-meteo.com/v1/archive?latitude=${lat}&longitude=${lng}` +
            `&start_date=${archiveStart}&end_date=${archiveEnd}` +
            `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum&timezone=auto`;
        }

        const res = await fetch(url);
        if (!res.ok) {
          throw new Error(`Open-Meteo returned ${res.status}`);
        }
        const json = await res.json();
        const daily = json.daily ?? {};
        const times: string[] = daily.time ?? [];
        const codes: number[] = daily.weather_code ?? [];
        const maxTemps: number[] = daily.temperature_2m_max ?? [];
        const minTemps: number[] = daily.temperature_2m_min ?? [];
        const rainProbs: number[] = daily.precipitation_probability_max ?? [];
        const precipSums: number[] = daily.precipitation_sum ?? [];
        const windMaxes: number[] = daily.wind_speed_10m_max ?? [];
        const sunrises: string[] = daily.sunrise ?? [];
        const sunsets: string[] = daily.sunset ?? [];

        const days: DailyWeatherPoint[] = times.map((dateStr, idx) => ({
          date: dateStr,
          weatherCode: codes[idx] ?? 1,
          tempMax: Math.round(maxTemps[idx] ?? 0),
          tempMin: Math.round(minTemps[idx] ?? 0),
          rainProb: isForecast ? (rainProbs[idx] ?? null) : null,
          precipMm: !isForecast ? (precipSums[idx] ?? null) : null,
          windMax: isForecast ? (windMaxes[idx] ?? null) : null,
          sunrise: isForecast ? (sunrises[idx] ?? null) : null,
          sunset: isForecast ? (sunsets[idx] ?? null) : null,
        }));

        const avgHigh =
          days.length > 0
            ? Math.round(days.reduce((acc, d) => acc + d.tempMax, 0) / days.length)
            : 0;
        const avgLow =
          days.length > 0
            ? Math.round(days.reduce((acc, d) => acc + d.tempMin, 0) / days.length)
            : 0;

        const nextData: TripWeatherData = {
          mode,
          currentTemp:
            isForecast && json.current?.temperature_2m != null
              ? Math.round(json.current.temperature_2m)
              : null,
          currentCode:
            isForecast && json.current?.weather_code != null
              ? json.current.weather_code
              : null,
          days,
          avgHigh,
          avgLow,
          updatedAt: new Date().toISOString(),
          fromCache: false,
        };

        if (!cancelled) {
          setWeather(nextData);
          writeWeatherCache(cacheKey, nextData);
        }
      } catch (err) {
        if (!cancelled && !cached) {
          setError(err instanceof Error ? err.message : "Weather unavailable");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    fetchWeather();
    return () => {
      cancelled = true;
    };
  }, [lat, lng, trip]);

  return { weather, loading, error, hasCoords: lat != null && lng != null };
}
