/**
 * KairoKey Service Worker — offline-first shell caching
 *
 * Strategy:
 *  - Icons + fonts (true statics): Cache-First
 *  - Navigation (HTML pages): Network-First with offline fallback
 *  - _next/static/chunks/ (JS bundles): Network-Only — never cache, they
 *    change on every deploy and stale chunks cause module resolution errors.
 *  - /api/* routes: Network-only (never cache dynamic data)
 */

// ⚠️ Bump this version whenever you change sw.js or want to force a full
//    cache invalidation across all active clients.
const CACHE_NAME = "kairokey-v2";
const OFFLINE_PAGE = "/offline";

// Only pre-cache true long-lived statics (NOT JS chunks)
const PRECACHE_ASSETS = [
  "/manifest.json",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/offline",
];

// ── Install: pre-cache shell ────────────────────────────────────
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_ASSETS))
  );
  self.skipWaiting();
});

// ── Activate: clear ALL old caches ────────────────────────────
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

// ── Fetch: routing strategy ────────────────────────────────────
self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Skip non-GET and cross-origin
  if (request.method !== "GET" || url.origin !== location.origin) return;

  // ❌ Never cache: API routes
  if (url.pathname.startsWith("/api/")) return;

  // ❌ Never cache: Next.js JS/CSS chunks — they change on every build.
  //    Stale chunks cause "module factory not available" errors.
  if (url.pathname.startsWith("/_next/")) return;

  // ✅ Cache-First: icons and fonts only
  if (
    url.pathname.startsWith("/icons/") ||
    url.pathname.endsWith(".woff2") ||
    url.pathname.endsWith(".woff") ||
    url.pathname.endsWith(".ico") ||
    url.pathname === "/manifest.json"
  ) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ??
          fetch(request).then((res) => {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
            return res;
          })
      )
    );
    return;
  }

  // ✅ Network-First: page navigation with offline fallback
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(() =>
        caches.match(OFFLINE_PAGE).then(
          (cached) =>
            cached ??
            new Response("<h1>You are offline</h1>", {
              headers: { "Content-Type": "text/html" },
            })
        )
      )
    );
    return;
  }
});
