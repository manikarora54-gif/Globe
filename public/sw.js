// Minimal service worker: enables PWA installability and caches static,
// content-addressed assets (icons, country border data) for resilience on
// flaky connections. Deliberately does not precache app pages/build chunks —
// Next.js's hashed build output changes on every deploy, so a network-first
// strategy for navigation avoids ever serving a stale shell.
const CACHE = "world-atlas-static-v1";
const RUNTIME_CACHEABLE = [/^\/icons\//, /^\/data\//];

self.addEventListener("install", (event) => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  const isCacheable = RUNTIME_CACHEABLE.some((re) => re.test(url.pathname));
  if (isCacheable) {
    event.respondWith(
      caches.open(CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        if (cached) return cached;
        const response = await fetch(request);
        if (response.ok) cache.put(request, response.clone());
        return response;
      })
    );
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(() => caches.match(request).then((r) => r || caches.match("/")))
    );
  }
});
