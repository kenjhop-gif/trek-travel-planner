"use client";

import { useEffect, useState } from "react";

const FX_CACHE_KEY = "trek-fx-cache-v1";

export interface ExchangeRateData {
  base: string;
  target: string;
  rate: number;
  date: string;
  updatedAt: string;
  fromCache?: boolean;
}

function readFxCache(key: string): ExchangeRateData | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(FX_CACHE_KEY);
    if (!raw) return null;
    const all = JSON.parse(raw) as Record<string, ExchangeRateData>;
    return all[key] ?? null;
  } catch {
    return null;
  }
}

function writeFxCache(key: string, data: ExchangeRateData) {
  if (typeof window === "undefined") return;
  try {
    const raw = window.localStorage.getItem(FX_CACHE_KEY);
    const all = raw ? (JSON.parse(raw) as Record<string, ExchangeRateData>) : {};
    all[key] = data;
    window.localStorage.setItem(FX_CACHE_KEY, JSON.stringify(all));
  } catch {
    // ignore storage errors
  }
}

export function useExchangeRate(localCurrency: string, homeCurrency: string) {
  const from = (localCurrency || "EUR").toUpperCase();
  const to = (homeCurrency || "CAD").toUpperCase();

  const [data, setData] = useState<ExchangeRateData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (from === to) {
      setData({
        base: from,
        target: to,
        rate: 1,
        date: new Date().toISOString().slice(0, 10),
        updatedAt: new Date().toISOString(),
        fromCache: false,
      });
      return;
    }

    let cancelled = false;
    const cacheKey = `${from}->${to}`;
    const cached = readFxCache(cacheKey);
    if (cached) {
      setData({ ...cached, fromCache: true });
    }

    async function fetchRate() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(
          `https://api.frankfurter.app/latest?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`
        );
        if (!res.ok) {
          throw new Error(`Frankfurter returned ${res.status}`);
        }
        const json = await res.json();
        const rate = json.rates?.[to];
        if (typeof rate !== "number") {
          throw new Error("Currency pair not available");
        }
        const next: ExchangeRateData = {
          base: from,
          target: to,
          rate,
          date: json.date || new Date().toISOString().slice(0, 10),
          updatedAt: new Date().toISOString(),
          fromCache: false,
        };
        if (!cancelled) {
          setData(next);
          writeFxCache(cacheKey, next);
        }
      } catch (err) {
        if (!cancelled && !cached) {
          setError(err instanceof Error ? err.message : "Rate unavailable");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    fetchRate();
    return () => {
      cancelled = true;
    };
  }, [from, to]);

  return { data, loading, error };
}
