const CACHE = "campus-leave-local-rebuild-v1.0.0";
const SHELL = [
  "./",
  "./index.html",
  "./styles.css?v=1.0.0",
  "./app.js?v=1.0.0",
  "./manifest.webmanifest?v=1.0.0"
];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(SHELL)));
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  const htmlRequest = request.mode === "navigate" || url.pathname.endsWith(".html") || url.pathname === "/";
  event.respondWith((async () => {
    try {
      const fresh = await fetch(new Request(request, { cache: "reload" }));
      if (fresh && fresh.ok) {
        const cache = await caches.open(CACHE);
        await cache.put(request, fresh.clone());
      }
      return fresh;
    } catch {
      const cached = await caches.match(request);
      if (cached) return cached;
      if (htmlRequest) return (await caches.match("./index.html")) || Response.error();
      return Response.error();
    }
  })());
});
