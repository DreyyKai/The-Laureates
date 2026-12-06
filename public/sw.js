const CACHE_NAME = "laureates-25-v7";
const CORE_ASSETS = [
  "/manifest.webmanifest",
  "/laureates-logo-teal.svg",
  "/laureates-logo-black.svg",
  "/Fennec%20Fox%20Doctor%20Portrait%20(1).png",
  "/image_f5e862cc.jpg",
  "/icon-192.svg",
  "/icon-512.svg",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(CORE_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(event.request)
      .then((response) => {
        const isHtml =
          event.request.mode === "navigate" ||
          (response.headers.get("content-type") || "").includes("text/html");
        if (response.ok && !isHtml) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return response;
      })
      .catch(async () => {
        const cached = await caches.match(event.request);
        if (cached) return cached;
        if (event.request.mode === "navigate") {
          return new Response(
            "You are offline. Reconnect to load the portal.",
            {
              status: 503,
              headers: { "Content-Type": "text/plain; charset=utf-8" },
            }
          );
        }
        return Response.error();
      })
  );
});
