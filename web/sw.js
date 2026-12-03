/*
 * Local-only service worker for ChessCraftix (phase 5).
 * Static assets use network-first with an offline cache fallback, so a fresh
 * bundle is served immediately while the UI still works without a connection.
 * /api/* is never cached: Stockfish stays local and live through the Bun server.
 */
// Cache name is a cache-busting token, intentionally independent of package.json.
const CACHE = "chessai-v0.5.22";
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
  "/assets/skins/classic/wp.svg",
  "/assets/skins/classic/wn.svg",
  "/assets/skins/classic/wb.svg",
  "/assets/skins/classic/wr.svg",
  "/assets/skins/classic/wq.svg",
  "/assets/skins/classic/wk.svg",
  "/assets/skins/classic/bp.svg",
  "/assets/skins/classic/bn.svg",
  "/assets/skins/classic/bb.svg",
  "/assets/skins/classic/br.svg",
  "/assets/skins/classic/bq.svg",
  "/assets/skins/classic/bk.svg",
  "/assets/skins/wooden/wp.svg",
  "/assets/skins/wooden/wn.svg",
  "/assets/skins/wooden/wb.svg",
  "/assets/skins/wooden/wr.svg",
  "/assets/skins/wooden/wq.svg",
  "/assets/skins/wooden/wk.svg",
  "/assets/skins/wooden/bp.svg",
  "/assets/skins/wooden/bn.svg",
  "/assets/skins/wooden/bb.svg",
  "/assets/skins/wooden/br.svg",
  "/assets/skins/wooden/bq.svg",
  "/assets/skins/wooden/bk.svg",
  "/assets/skins/outline/wp.svg",
  "/assets/skins/outline/wn.svg",
  "/assets/skins/outline/wb.svg",
  "/assets/skins/outline/wr.svg",
  "/assets/skins/outline/wq.svg",
  "/assets/skins/outline/wk.svg",
  "/assets/skins/outline/bp.svg",
  "/assets/skins/outline/bn.svg",
  "/assets/skins/outline/bb.svg",
  "/assets/skins/outline/br.svg",
  "/assets/skins/outline/bq.svg",
  "/assets/skins/outline/bk.svg",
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
