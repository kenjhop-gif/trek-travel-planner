"use client";

import React from "react";
import {
  Cloud,
  CloudLightning,
  CloudRain,
  CloudSnow,
  CloudSun,
  Droplets,
  Sun,
  Sunrise,
  Sunset,
  Wind,
} from "lucide-react";
import { TripWeatherData } from "@/lib/use-weather";
import { describeWmoWeatherCode, parseLocalDate } from "@/lib/utils";
import { Badge } from "./ui/badge";

export function WeatherConditionIcon({
  code,
  className = "h-5 w-5",
}: {
  code: number;
  className?: string;
}) {
  const { kind } = describeWmoWeatherCode(code);
  switch (kind) {
    case "clear":
      return <Sun className={className} />;
    case "partly":
      return <CloudSun className={className} />;
    case "rain":
      return <CloudRain className={className} />;
    case "snow":
      return <CloudSnow className={className} />;
    case "storm":
      return <CloudLightning className={className} />;
    default:
      return <Cloud className={className} />;
  }
}

interface WeatherCardProps {
  destination: string;
  weather: TripWeatherData | null;
  loading: boolean;
  error: string | null;
  hasCoords: boolean;
}

export function WeatherCard({
  destination,
  weather,
  loading,
  error,
  hasCoords,
}: WeatherCardProps) {
  if (!hasCoords) {
    return (
      <div className="rounded-2xl border border-[var(--trek-border)] bg-[var(--trek-surface)] p-5 space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="font-serif text-lg font-semibold">Destination Climate</h3>
          <Badge variant="subtle">Open-Meteo</Badge>
        </div>
        <p className="text-xs text-[var(--trek-muted)]">
          Add destination coordinates (or a stay with latitude/longitude) to load live or
          historical climate data for {destination}.
        </p>
      </div>
    );
  }

  if (loading && !weather) {
    return (
      <div className="rounded-2xl border border-[var(--trek-border)] bg-[var(--trek-surface)] p-5 space-y-3 animate-pulse">
        <div className="h-5 w-44 rounded bg-[var(--trek-surface-subtle)]" />
        <div className="grid grid-cols-5 gap-2">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-20 rounded-xl bg-[var(--trek-surface-subtle)]" />
          ))}
        </div>
      </div>
    );
  }

  if (!weather) {
    return (
      <div className="rounded-2xl border border-[var(--trek-border)] bg-[var(--trek-surface)] p-5 space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="font-serif text-lg font-semibold">Destination Weather</h3>
          <Badge variant="subtle">Offline</Badge>
        </div>
        <p className="text-xs text-[var(--trek-muted)]">
          {error || "Unable to fetch weather right now."}
        </p>
      </div>
    );
  }

  const isLive = weather.mode === "forecast";
  const firstDay = weather.days[0];
  const avgPrecip =
    !isLive && weather.days.length > 0
      ? (
          weather.days.reduce((acc, d) => acc + (d.precipMm ?? 0), 0) / weather.days.length
        ).toFixed(1)
      : null;

  return (
    <section className="rounded-2xl border border-[var(--trek-border)] bg-[var(--trek-surface)] p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="font-serif text-lg font-semibold">
              {isLive ? "Live Forecast" : "Historical Climate Averages"}
            </h3>
            <Badge variant={isLive ? "accent" : "subtle"}>
              {isLive ? "10-day window" : "Typical weather"}
            </Badge>
          </div>
          <p className="text-xs text-[var(--trek-muted)] mt-0.5">
            {isLive
              ? `Current conditions & daily forecast for ${destination}`
              : `Same-week historical averages for ${destination} (live forecast activates within 10 days)`}
          </p>
        </div>

        <div className="flex items-center gap-3">
          {isLive && weather.currentTemp != null && weather.currentCode != null ? (
            <div className="flex items-center gap-2 rounded-xl border border-[var(--trek-border)] bg-[var(--trek-bg)] px-3 py-1.5">
              <WeatherConditionIcon
                code={weather.currentCode}
                className="h-5 w-5 text-[var(--trek-accent)]"
              />
              <div>
                <div className="font-mono text-base font-semibold leading-none">
                  {weather.currentTemp}°C
                </div>
                <div className="text-[10px] text-[var(--trek-muted)]">
                  {describeWmoWeatherCode(weather.currentCode).label}
                </div>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-3 rounded-xl border border-[var(--trek-border)] bg-[var(--trek-bg)] px-3 py-1.5">
              <div>
                <div className="text-[10px] text-[var(--trek-muted)]">Avg High / Low</div>
                <div className="font-mono text-sm font-semibold">
                  {weather.avgHigh}° / {weather.avgLow}°C
                </div>
              </div>
              {avgPrecip != null && (
                <div className="border-l border-[var(--trek-border)] pl-3">
                  <div className="text-[10px] text-[var(--trek-muted)]">Avg Rain</div>
                  <div className="font-mono text-sm font-semibold">{avgPrecip} mm</div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Daily Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
        {weather.days.slice(0, 7).map((day) => {
          const d = parseLocalDate(day.date);
          const dayLabel = new Intl.DateTimeFormat("en-US", {
            weekday: "short",
            month: "short",
            day: "numeric",
          }).format(d);

          return (
            <div
              key={day.date}
              className="rounded-xl border border-[var(--trek-border)] bg-[var(--trek-bg)] p-3 flex flex-col justify-between gap-2"
            >
              <div className="text-[11px] font-medium text-[var(--trek-muted)] truncate">
                {dayLabel}
              </div>
              <div className="flex items-center justify-between gap-1">
                <WeatherConditionIcon
                  code={day.weatherCode}
                  className="h-5 w-5 text-[var(--trek-accent)] shrink-0"
                />
                <div className="font-mono text-xs font-semibold text-right">
                  <span>{day.tempMax}°</span>
                  <span className="text-[var(--trek-muted)] ml-1">{day.tempMin}°</span>
                </div>
              </div>
              {isLive ? (
                <div className="flex items-center justify-between text-[10px] font-mono text-[var(--trek-muted)]">
                  <span className="inline-flex items-center gap-0.5">
                    <Droplets className="h-3 w-3 text-sky-500" />
                    {day.rainProb ?? 0}%
                  </span>
                  {day.windMax != null && (
                    <span className="inline-flex items-center gap-0.5">
                      <Wind className="h-3 w-3" />
                      {Math.round(day.windMax)}
                    </span>
                  )}
                </div>
              ) : (
                <div className="text-[10px] font-mono text-[var(--trek-muted)]">
                  {(day.precipMm ?? 0).toFixed(1)} mm rain
                </div>
              )}
            </div>
          );
        })}
      </div>

      {isLive && firstDay?.sunrise && firstDay?.sunset && (
        <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--trek-muted)] pt-1">
          <span className="inline-flex items-center gap-1.5 font-mono">
            <Sunrise className="h-3.5 w-3.5 text-amber-500" />
            Sunrise {firstDay.sunrise.slice(11, 16)}
          </span>
          <span className="inline-flex items-center gap-1.5 font-mono">
            <Sunset className="h-3.5 w-3.5 text-orange-500" />
            Sunset {firstDay.sunset.slice(11, 16)}
          </span>
        </div>
      )}
    </section>
  );
}
