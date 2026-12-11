const CACHE_NAME = "trek-offline-v3";
const PRECACHE_URLS = ["/", "/manifest.webmanifest", "/icons/icon-192.svg", "/icons/icon-512.svg"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS).catch(() => undefined))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
      )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (!url.protocol.startsWith("http")) return;

  // Never intercept localhost/dev server requests so local code changes show immediately
  if (url.hostname === "localhost" || url.hostname === "127.0.0.1") {
    return;
  }

  // Never cache API routes (e.g. live cloud sync)
  if (url.origin === self.location.origin && url.pathname.startsWith("/api/")) {
    return;
  }

  // Network-first for navigation, Next.js bundles, and weather/FX APIs with offline cache fallback
  if (
    request.mode === "navigate" ||
    url.origin === self.location.origin ||
    url.hostname.includes("frankfurter") ||
    url.hostname.includes("er-api.com") ||
    url.hostname.includes("open-meteo.com")
  ) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() =>
          caches.match(request).then((cached) => {
            if (cached) return cached;
            if (request.mode === "navigate") return caches.match("/");
            return undefined;
          })
        )
    );
  }
});
