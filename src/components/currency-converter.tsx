"use client";

import React, { useMemo, useState } from "react";
import { ArrowLeftRight, RefreshCw } from "lucide-react";
import { ExchangeRateData } from "@/lib/use-exchange-rate";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { Input, Label } from "./ui/input";

interface CurrencyConverterProps {
  localCurrency: string;
  homeCurrency: string;
  exchange: ExchangeRateData | null;
  loading: boolean;
  error: string | null;
}

const CHEAT_AMOUNTS = [5, 10, 20, 50, 100];

export function CurrencyConverter({
  localCurrency,
  homeCurrency,
  exchange,
  loading,
  error,
}: CurrencyConverterProps) {
  const [swapped, setSwapped] = useState(false);
  const [amountStr, setAmountStr] = useState("25");

  const fromCurrency = swapped ? homeCurrency : localCurrency;
  const toCurrency = swapped ? localCurrency : homeCurrency;

  const effectiveRate = useMemo(() => {
    if (!exchange) return null;
    return swapped ? 1 / exchange.rate : exchange.rate;
  }, [exchange, swapped]);

  const numericAmount = Number(amountStr);
  const converted =
    effectiveRate != null && !Number.isNaN(numericAmount)
      ? (numericAmount * effectiveRate).toFixed(toCurrency === "JPY" ? 0 : 2)
      : "—";

  const updatedLabel = useMemo(() => {
    if (!exchange?.updatedAt) return null;
    try {
      return new Intl.DateTimeFormat("en-US", {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }).format(new Date(exchange.updatedAt));
    } catch {
      return exchange.date;
    }
  }, [exchange]);

  return (
    <section className="rounded-2xl border border-[var(--trek-border)] bg-[var(--trek-surface)] p-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-serif text-xl font-semibold">Currency Converter</h3>
          <p className="text-xs text-[var(--trek-muted)]">
            Two-way conversion paired to your trip currencies with offline caching.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {exchange ? (
            <Badge variant={exchange.fromCache ? "warning" : "subtle"} className="font-mono">
              1 {localCurrency} = {exchange.rate.toFixed(localCurrency === "JPY" || homeCurrency === "JPY" ? 2 : 3)}{" "}
              {homeCurrency}
            </Badge>
          ) : loading ? (
            <Badge variant="subtle">
              <RefreshCw className="h-3 w-3 animate-spin" />
              Fetching rate...
            </Badge>
          ) : null}
        </div>
      </div>

      {error && !exchange && (
        <div className="rounded-xl border border-[var(--trek-border)] bg-[var(--trek-bg)] p-3 text-xs text-[var(--trek-muted)]">
          {error}. Connect once online to cache daily rates for offline travel.
        </div>
      )}

      {/* Two-way input & swap */}
      <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-end gap-3">
        <div>
          <Label htmlFor="fx-from-input">Amount in {fromCurrency}</Label>
          <div className="relative">
            <Input
              id="fx-from-input"
              type="number"
              min="0"
              step="any"
              value={amountStr}
              onChange={(e) => setAmountStr(e.target.value)}
              className="font-mono text-lg pr-14 h-12"
            />
            <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 font-mono text-xs font-semibold text-[var(--trek-muted)]">
              {fromCurrency}
            </span>
          </div>
        </div>

        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={() => setSwapped((s) => !s)}
          aria-label="Swap currencies"
          className="h-12 w-12 rounded-xl self-end mx-auto sm:mx-0"
        >
          <ArrowLeftRight className="h-4 w-4 text-[var(--trek-accent)]" />
        </Button>

        <div>
          <Label htmlFor="fx-to-output">Converted to {toCurrency}</Label>
          <div
            id="fx-to-output"
            className="flex h-12 items-center justify-between rounded-xl border border-[var(--trek-border)] bg-[var(--trek-surface-subtle)] px-3.5 font-mono text-lg font-semibold"
          >
            <span>{converted}</span>
            <span className="text-xs text-[var(--trek-muted)]">{toCurrency}</span>
          </div>
        </div>
      </div>

      {/* Quick-Glance Cheat Sheet Strip */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs text-[var(--trek-muted)]">
          <span>
            Quick Cheat Sheet ({localCurrency} → {homeCurrency})
          </span>
          {updatedLabel && (
            <span className="font-mono text-[11px]">
              {exchange?.fromCache ? "Cached" : "Updated"} {updatedLabel}
            </span>
          )}
        </div>

        <div className="grid grid-cols-5 gap-2">
          {CHEAT_AMOUNTS.map((amt) => {
            const val =
              exchange != null
                ? (amt * exchange.rate).toFixed(homeCurrency === "JPY" ? 0 : 2)
                : "—";
            return (
              <button
                key={amt}
                type="button"
                onClick={() => {
                  setSwapped(false);
                  setAmountStr(String(amt));
                }}
                className="rounded-xl border border-[var(--trek-border)] bg-[var(--trek-bg)] p-2.5 text-left hover:border-[var(--trek-accent)] transition-[border-color] cursor-pointer"
              >
                <div className="font-mono text-xs text-[var(--trek-muted)]">
                  {amt} {localCurrency}
                </div>
                <div className="font-mono text-sm font-semibold mt-0.5 truncate">
                  {val}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
