const CACHE_NAME = "laureates-25-v10";
const IMAGE_CACHE_NAME = "laureates-yearbook-images-v1";
const CORE_ASSETS = [
  "/manifest.webmanifest",
  "/laureates-logo-teal.svg",
  "/laureates-logo-black.svg",
  "/Fennec%20Fox%20Doctor%20Portrait%20(1).png",
  "/image_f5e862cc.jpg",
  "/laureates-app-icon.svg",
];

self.addEventListener("install", (event) => {
  const cachePromise = caches.open(CACHE_NAME);
  const downloads = CORE_ASSETS.map((asset) =>
    cachePromise.then((cache) => cache.add(asset))
  );
  // Activate the update even if an optional image or icon failed to download.
  event.waitUntil(Promise.allSettled(downloads).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .catch(() => [])
      .then((keys) => {
        const oldCaches = keys.filter(
          (key) =>
            key === "laureates-26-v6" ||
            (key.startsWith("laureates-25-v") && key !== CACHE_NAME)
        );
        return Promise.allSettled(oldCaches.map((key) => caches.delete(key)));
      })
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  // Let the browser handle page loads and authentication redirects directly.
  if (
    request.mode === "navigate" ||
    request.method !== "GET" ||
    request.headers.has("range")
  ) {
    return;
  }

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (url.pathname.startsWith("/api/yearbook-image/")) {
    event.respondWith(fetchImmutableImage(event));
    return;
  }

  const isStaticAsset =
    CORE_ASSETS.includes(url.pathname) ||
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/class-photos/") ||
    url.pathname.startsWith("/vendor/") ||
    url.pathname === "/laureates_kling_without_sound.mp4";
  if (isStaticAsset) event.respondWith(fetchAsset(event));
});

async function fetchImmutableImage(event) {
  const { request } = event;
  const cache = await caches.open(IMAGE_CACHE_NAME);
  const cached = await cache.match(request);
  if (cached) return cached;

  let response;
  try {
    response = await fetch(request);
  } catch {
    return Response.error();
  }

  if (response.status === 200 && !response.redirected) {
    const contentType = response.headers.get("content-type") || "";
    if (contentType.startsWith("image/")) {
      const copy = response.clone();
      event.waitUntil(cache.put(request, copy));
    }
  }
  return response;
}

async function fetchAsset(event) {
  const { request } = event;
  let response;
  try {
    response = await fetch(request);
  } catch {
    const cached = await caches.match(request, { cacheName: CACHE_NAME });
    return cached || Response.error();
  }

  const isHtml = response.headers.get("content-type")?.includes("text/html");
  if (response.status === 200 && !response.redirected && !isHtml) {
    const copy = response.clone();
    event.waitUntil(
      caches.open(CACHE_NAME).then((cache) => cache.put(request, copy))
    );
  }
  return response;
}
