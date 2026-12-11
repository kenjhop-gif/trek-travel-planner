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

// Baseline reference rates relative to 1 USD (used only if all live APIs and cache are offline)
const FALLBACK_PER_USD: Record<string, number> = {
  USD: 1,
  EUR: 0.92,
  CAD: 1.4,
  GBP: 0.79,
  JPY: 151.5,
  CHF: 0.88,
  AUD: 1.54,
  MXN: 20.1,
  MAD: 9.95,
  ISK: 138.0,
};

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

async function fetchJsonSafely(url: string): Promise<Record<string, unknown> | null> {
  const res = await fetch(url, { headers: { Accept: "application/json" } });
  if (!res.ok) return null;
  const contentType = res.headers.get("content-type") ?? "";
  const text = await res.text();
  if (!contentType.includes("application/json") && text.trim().startsWith("<")) {
    return null;
  }
  try {
    return JSON.parse(text) as Record<string, unknown>;
  } catch {
    return null;
  }
}

function getReferenceRate(from: string, to: string): number | null {
  const fromUsd = FALLBACK_PER_USD[from];
  const toUsd = FALLBACK_PER_USD[to];
  if (!fromUsd || !toUsd) return null;
  return toUsd / fromUsd;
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
        // 1. Primary: Frankfurter v1 API
        const frankfurter = await fetchJsonSafely(
          `https://api.frankfurter.dev/v1/latest?base=${encodeURIComponent(from)}&symbols=${encodeURIComponent(to)}`
        );
        const fRates = frankfurter?.rates as Record<string, number> | undefined;
        let rate = typeof fRates?.[to] === "number" ? fRates[to] : null;
        let rateDate =
          typeof frankfurter?.date === "string"
            ? frankfurter.date
            : new Date().toISOString().slice(0, 10);

        // 2. Fallback: Open ExchangeRate API (supports MAD, ISK, etc.)
        if (rate == null) {
          const erApi = await fetchJsonSafely(
            `https://open.er-api.com/v6/latest/${encodeURIComponent(from)}`
          );
          const erRates = erApi?.rates as Record<string, number> | undefined;
          if (typeof erRates?.[to] === "number") {
            rate = erRates[to];
            rateDate = new Date().toISOString().slice(0, 10);
          }
        }

        if (rate == null) {
          throw new Error("Currency pair rate unavailable right now");
        }

        const next: ExchangeRateData = {
          base: from,
          target: to,
          rate,
          date: rateDate,
          updatedAt: new Date().toISOString(),
          fromCache: false,
        };
        if (!cancelled) {
          setData(next);
          writeFxCache(cacheKey, next);
        }
      } catch (err) {
        if (!cancelled && !cached) {
          const fallbackRate = getReferenceRate(from, to);
          if (fallbackRate != null) {
            setData({
              base: from,
              target: to,
              rate: fallbackRate,
              date: new Date().toISOString().slice(0, 10),
              updatedAt: new Date().toISOString(),
              fromCache: true,
            });
          } else {
            setError(err instanceof Error ? err.message : "Rate unavailable");
          }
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
