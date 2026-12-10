import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Trek — Personal Travel Planner",
    short_name: "Trek",
    description:
      "Editorial travel companion for flights, stays, places, maps, weather, currency, phrasebooks, and voice checklists.",
    start_url: "/",
    display: "standalone",
    background_color: "#FAF9F6",
    theme_color: "#E63946",
    icons: [
      {
        src: "/icons/icon-192.svg",
        sizes: "192x192",
        type: "image/svg+xml",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.svg",
        sizes: "512x512",
        type: "image/svg+xml",
        purpose: "maskable",
      },
    ],
  };
}
