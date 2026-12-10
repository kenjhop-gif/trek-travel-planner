"use client";

import React, { useEffect, useRef } from "react";
import { useMapsLibrary } from "@vis.gl/react-google-maps";
import { Search } from "lucide-react";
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
  ...rest
}: PlacesAutocompleteInputProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const placesLib = useMapsLibrary("places");
  const onPlaceSelectRef = useRef(onPlaceSelect);
  const onValueChangeRef = useRef(onValueChange);

  useEffect(() => {
    onPlaceSelectRef.current = onPlaceSelect;
    onValueChangeRef.current = onValueChange;
  }, [onPlaceSelect, onValueChange]);

  useEffect(() => {
    if (!placesLib || !inputRef.current) return;

    const autocomplete = new placesLib.Autocomplete(inputRef.current, {
      fields: [
        "name",
        "formatted_address",
        "geometry",
        "international_phone_number",
        "website",
        "opening_hours",
      ],
      ...(placeTypes && placeTypes.length > 0 ? { types: placeTypes } : {}),
    });

    const listener = autocomplete.addListener("place_changed", () => {
      const place = autocomplete.getPlace();
      if (!place) return;

      const lat = place.geometry?.location?.lat();
      const lng = place.geometry?.location?.lng();
      const weekdayText = place.opening_hours?.weekday_text;
      const openingHours =
        weekdayText && weekdayText.length > 0
          ? weekdayText.slice(0, 2).join(" · ")
          : undefined;

      const details: SelectedPlaceDetails = {
        name: place.name ?? undefined,
        address: place.formatted_address ?? undefined,
        lat: typeof lat === "number" ? lat : undefined,
        lng: typeof lng === "number" ? lng : undefined,
        phone: place.international_phone_number ?? undefined,
        website: place.website ?? undefined,
        openingHours,
      };

      const displayValue = details.name || details.address || "";
      if (displayValue) {
        onValueChangeRef.current(displayValue);
      }
      onPlaceSelectRef.current?.(details);
    });

    return () => {
      listener.remove();
    };
  }, [placesLib, placeTypes]);

  return (
    <div className="relative">
      {showSearchIcon && (
        <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--trek-muted)]" />
      )}
      <Input
        ref={inputRef}
        value={value}
        onChange={(e) => onValueChange(e.target.value)}
        className={cn(showSearchIcon && "pl-9", className)}
        {...rest}
      />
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
