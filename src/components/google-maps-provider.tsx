"use client";

import React from "react";
import { APIProvider } from "@vis.gl/react-google-maps";

export const GOOGLE_MAPS_API_KEY =
  process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ?? "";

export const GOOGLE_MAPS_MAP_ID =
  process.env.NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID ?? "";

export const isGoogleMapsConfigured = Boolean(
  GOOGLE_MAPS_API_KEY &&
    !GOOGLE_MAPS_API_KEY.includes("your_google_maps_key")
);

export function TrekMapsProvider({ children }: { children: React.ReactNode }) {
  if (!isGoogleMapsConfigured) {
    return <>{children}</>;
  }

  return (
    <APIProvider apiKey={GOOGLE_MAPS_API_KEY} libraries={["places"]}>
      {children}
    </APIProvider>
  );
}
