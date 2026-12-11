"use client";

import React from "react";
import { APIProvider } from "@vis.gl/react-google-maps";

export const GOOGLE_MAPS_API_KEY =
  (process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ?? "").trim();

export const GOOGLE_MAPS_MAP_ID =
  (process.env.NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID ?? "").trim();

export const isGoogleMapsConfigured =
  /^AIza[0-9A-Za-z_-]{30,}$/.test(GOOGLE_MAPS_API_KEY);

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
