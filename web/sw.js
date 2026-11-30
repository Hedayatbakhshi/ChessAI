/*
 * Local-only service worker for Chess AI Analyzer (phase 5).
 * Static assets use network-first with an offline cache fallback, so a fresh
 * bundle is served immediately while the UI still works without a connection.
 * /api/* is never cached: Stockfish stays local and live through the Bun server.
 */
const CACHE = "chessai-v0.5.3";
const SHELL = [
  "/",
  "/index.html",
  "/styles.css",
  "/app.js",
  "/manifest.webmanifest",
  "/assets/icons/icon-192.png",
  "/assets/icons/icon-512.png",
  "/assets/sounds/move.mp3",
  "/assets/sounds/capture.mp3",
  "/assets/pieces/wp.svg",
  "/assets/pieces/wn.svg",
  "/assets/pieces/wb.svg",
  "/assets/pieces/wr.svg",
  "/assets/pieces/wq.svg",
  "/assets/pieces/wk.svg",
  "/assets/pieces/bp.svg",
  "/assets/pieces/bn.svg",
  "/assets/pieces/bb.svg",
  "/assets/pieces/br.svg",
  "/assets/pieces/bq.svg",
  "/assets/pieces/bk.svg",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;

  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.ok) {
          const copy = response.clone();
          void caches.open(CACHE).then((cache) => cache.put(request, copy));
        }
        return response;
      })
      .catch(async () => {
        const cached = await caches.match(request);
        if (cached) return cached;
        if (request.mode === "navigate") {
          const shell = await caches.match("/index.html");
          if (shell) return shell;
        }
        return Response.error();
      }),
  );
});
