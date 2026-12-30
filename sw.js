const CACHE_NAME = "praxi-live-cache";
const PRECACHE_FILES = [
  "./",
  "./index.html",
  "./programme.html",
  "./projects.html",
  "./about.html",
  "./payments.html",
  "./faq.html",
  "./terms.html",
  "./404.html",
  "./styles.css",
  "./config.js",
  "./app.js",
  "./assistant.js",
  "./logo.svg",
  "./manifest.webmanifest"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_FILES))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  // Always check the network first so pushed edits reflect immediately
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response && response.ok && !url.pathname.endsWith("/certificates.json")) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        }
        return response;
      })
      .catch(() =>
        caches.match(event.request).then((cached) => cached || caches.match("./index.html"))
      )
  );
});
