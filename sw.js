const VERSION = "v3";
const PRECACHE = `xm-calculator-precache-${VERSION}`;
const RUNTIME = `xm-calculator-runtime-${VERSION}`;
const CACHE_PREFIX = "xm-calculator-";
const INDEX_URL = new URL("./index.html", self.location).href;
const PRECACHE_URLS = [
  "./",
  "./index.html",
  "./styles.css?v=3",
  "./app.js?v=3",
  "./manifest.webmanifest",
  "./icons/icon.svg",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-192.svg",
  "./icons/icon-512.svg",
];
const PRECACHE_KEYS = new Set(PRECACHE_URLS.map((url) => new URL(url, self.location).href));

function isCacheable(response) {
  return response && response.ok && response.type === "basic";
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(PRECACHE).then((cache) =>
      cache.addAll(
        PRECACHE_URLS.map((url) => new Request(new URL(url, self.location), { cache: "reload" }))
      )
    )
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    Promise.all([
      caches.keys().then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith(CACHE_PREFIX) && ![PRECACHE, RUNTIME].includes(key))
            .map((key) => caches.delete(key))
        )
      ),
      self.registration.navigationPreload?.enable(),
      self.clients.claim(),
    ])
  );
});

self.addEventListener("message", (event) => {
  if (event.data?.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

self.addEventListener("fetch", (event) => {
  const { request } = event;

  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) {
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(networkFirstNavigation(event));
    return;
  }

  if (PRECACHE_KEYS.has(request.url) || isStaticAsset(request)) {
    event.respondWith(cacheFirst(request));
    return;
  }

  event.respondWith(staleWhileRevalidate(request));
});

function isStaticAsset(request) {
  return ["style", "script", "image", "manifest", "font"].includes(request.destination);
}

async function networkFirstNavigation(event) {
  const cache = await caches.open(PRECACHE);

  try {
    const preload = await event.preloadResponse;
    const response = preload || (await fetch(event.request));

    if (isCacheable(response)) {
      await cache.put(INDEX_URL, response.clone());
    }

    return response;
  } catch {
    return (await caches.match(INDEX_URL)) || (await caches.match(new URL("./", self.location).href));
  }
}

async function cacheFirst(request) {
  const cached = await caches.match(request);

  if (cached) {
    return cached;
  }

  const response = await fetch(request);

  if (isCacheable(response)) {
    const cache = await caches.open(RUNTIME);
    await cache.put(request, response.clone());
  }

  return response;
}

async function staleWhileRevalidate(request) {
  const cached = await caches.match(request);
  const networked = fetch(request)
    .then(async (response) => {
      if (isCacheable(response)) {
        const cache = await caches.open(RUNTIME);
        await cache.put(request, response.clone());
      }

      return response;
    })
    .catch(() => undefined);

  return cached || (await networked) || Response.error();
}
