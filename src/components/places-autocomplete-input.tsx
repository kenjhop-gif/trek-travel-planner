"use client";

import React, { useEffect, useRef, useState } from "react";
import { useMapsLibrary } from "@vis.gl/react-google-maps";
import { Loader2, MapPin, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { isGoogleMapsConfigured } from "./google-maps-provider";
import { Input } from "./ui/input";

export interface SelectedPlaceDetails {
  name?: string;
  address?: string;
  lat?: number;
  lng?: number;
  phone?: string;
  website?: string;
  openingHours?: string;
}

interface PlacesAutocompleteInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "onChange"> {
  value: string;
  onValueChange: (val: string) => void;
  onPlaceSelect?: (details: SelectedPlaceDetails) => void;
  placeTypes?: string[];
  showSearchIcon?: boolean;
}

function GooglePlacesInputInner({
  value,
  onValueChange,
  onPlaceSelect,
  placeTypes,
  showSearchIcon = false,
  className,
  onKeyDown,
  onBlur,
  onFocus,
  ...rest
}: PlacesAutocompleteInputProps) {
  const placesLib = useMapsLibrary("places");

  const [suggestions, setSuggestions] = useState<
    google.maps.places.PlacePrediction[]
  >([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const sessionTokenRef =
    useRef<google.maps.places.AutocompleteSessionToken | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const requestIdRef = useRef(0);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const nextVal = e.target.value;
    onValueChange(nextVal);

    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
      debounceRef.current = null;
    }

    const trimmed = nextVal.trim();
    if (!placesLib || trimmed.length < 2) {
      requestIdRef.current += 1;
      setSuggestions([]);
      setOpen(false);
      setLoading(false);
      setActiveIndex(-1);
      return;
    }

    debounceRef.current = setTimeout(async () => {
      const reqId = ++requestIdRef.current;
      try {
        if (!sessionTokenRef.current) {
          sessionTokenRef.current = new placesLib.AutocompleteSessionToken();
        }
        setLoading(true);

        const request: google.maps.places.AutocompleteRequest = {
          input: trimmed,
          sessionToken: sessionTokenRef.current,
          ...(placeTypes && placeTypes.length > 0
            ? { includedPrimaryTypes: placeTypes }
            : {}),
        };

        const { suggestions: raw } =
          await placesLib.AutocompleteSuggestion.fetchAutocompleteSuggestions(
            request
          );

        if (reqId !== requestIdRef.current) return;

        const preds = raw
          .map((s) => s.placePrediction)
          .filter(
            (p): p is google.maps.places.PlacePrediction => p !== null
          );

        setSuggestions(preds);
        setActiveIndex(-1);
        setOpen(preds.length > 0);
      } catch {
        if (reqId !== requestIdRef.current) return;
        setSuggestions([]);
        setOpen(false);
      } finally {
        if (reqId === requestIdRef.current) {
          setLoading(false);
        }
      }
    }, 250);
  };

  const handleSelect = async (
    prediction: google.maps.places.PlacePrediction
  ) => {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
      debounceRef.current = null;
    }
    requestIdRef.current += 1;

    setOpen(false);
    setSuggestions([]);
    setActiveIndex(-1);

    const optimisticLabel =
      prediction.mainText?.text || prediction.text?.text || value;
    onValueChange(optimisticLabel);
    setLoading(true);

    try {
      const place = prediction.toPlace();
      await place.fetchFields({
        fields: [
          "displayName",
          "formattedAddress",
          "location",
          "internationalPhoneNumber",
          "websiteURI",
          "regularOpeningHours",
        ],
      });

      const lat = place.location?.lat();
      const lng = place.location?.lng();
      const weekdayDescriptions = place.regularOpeningHours?.weekdayDescriptions;
      const openingHours =
        weekdayDescriptions && weekdayDescriptions.length > 0
          ? weekdayDescriptions.slice(0, 2).join(" · ")
          : undefined;

      const details: SelectedPlaceDetails = {
        name: place.displayName || prediction.mainText?.text || undefined,
        address:
          place.formattedAddress || prediction.secondaryText?.text || undefined,
        lat: typeof lat === "number" ? lat : undefined,
        lng: typeof lng === "number" ? lng : undefined,
        phone: place.internationalPhoneNumber ?? undefined,
        website: place.websiteURI ?? undefined,
        openingHours,
      };

      sessionTokenRef.current = null;
      onValueChange(details.name || details.address || optimisticLabel);
      onPlaceSelect?.(details);
    } catch {
      // Keep optimistic text if fetchFields fails so manual entry continues cleanly
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (open && suggestions.length > 0) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIndex((prev) =>
          prev < suggestions.length - 1 ? prev + 1 : 0
        );
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIndex((prev) =>
          prev > 0 ? prev - 1 : suggestions.length - 1
        );
      } else if (e.key === "Enter" && activeIndex >= 0) {
        const selected = suggestions[activeIndex];
        if (selected) {
          e.preventDefault();
          void handleSelect(selected);
          return;
        }
      } else if (e.key === "Escape") {
        e.preventDefault();
        setOpen(false);
        setActiveIndex(-1);
      }
    }
    onKeyDown?.(e);
  };

  const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    setOpen(false);
    setActiveIndex(-1);
    onBlur?.(e);
  };

  const handleFocus = (e: React.FocusEvent<HTMLInputElement>) => {
    if (suggestions.length > 0) {
      setOpen(true);
    }
    onFocus?.(e);
  };

  return (
    <div ref={containerRef} className="relative">
      {showSearchIcon && (
        <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--trek-muted)]" />
      )}
      <Input
        value={value}
        onChange={handleInputChange}
        onKeyDown={handleKeyDown}
        onBlur={handleBlur}
        onFocus={handleFocus}
        className={cn(showSearchIcon && "pl-9", loading && "pr-8", className)}
        {...rest}
      />
      {loading && (
        <Loader2 className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-[var(--trek-muted)]" />
      )}

      {open && suggestions.length > 0 && (
        <div
          role="listbox"
          className="absolute left-0 right-0 top-full mt-1 z-50 max-h-60 overflow-y-auto rounded-lg border border-[var(--trek-border)] bg-[var(--trek-surface)] shadow-xl py-1"
        >
          {suggestions.map((prediction, index) => {
            const mainText =
              prediction.mainText?.text || prediction.text?.text || "";
            const secondaryText = prediction.secondaryText?.text || "";
            const isActive = index === activeIndex;

            return (
              <button
                key={prediction.placeId || `${mainText}-${index}`}
                type="button"
                role="option"
                aria-selected={isActive}
                onMouseDown={(e) => {
                  e.preventDefault();
                  void handleSelect(prediction);
                }}
                onMouseEnter={() => setActiveIndex(index)}
                className={cn(
                  "flex w-full items-start gap-2.5 px-3 py-2 text-left text-sm transition-colors",
                  isActive
                    ? "bg-[var(--trek-surface-alt)]"
                    : "hover:bg-[var(--trek-surface-alt)]"
                )}
              >
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--trek-muted)]" />
                <div className="min-w-0 flex-1">
                  <div className="truncate font-medium text-[var(--trek-text)]">
                    {mainText}
                  </div>
                  {secondaryText && (
                    <div className="truncate text-xs text-[var(--trek-muted)]">
                      {secondaryText}
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function PlacesAutocompleteInput({
  value,
  onValueChange,
  onPlaceSelect,
  placeTypes,
  showSearchIcon = false,
  className,
  ...rest
}: PlacesAutocompleteInputProps) {
  if (!isGoogleMapsConfigured) {
    return (
      <div className="relative">
        {showSearchIcon && (
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--trek-muted)]" />
        )}
        <Input
          value={value}
          onChange={(e) => onValueChange(e.target.value)}
          className={cn(showSearchIcon && "pl-9", className)}
          {...rest}
        />
      </div>
    );
  }

  return (
    <GooglePlacesInputInner
      value={value}
      onValueChange={onValueChange}
      onPlaceSelect={onPlaceSelect}
      placeTypes={placeTypes}
      showSearchIcon={showSearchIcon}
      className={className}
      {...rest}
    />
  );
}
