import { expect, test } from "bun:test";
import { existsSync, readFileSync } from "node:fs";

const WEB = "web";
const manifestPath = `${WEB}/manifest.webmanifest`;
const swPath = `${WEB}/sw.js`;
const indexPath = `${WEB}/index.html`;

test("manifest is valid installable metadata with local icons only", () => {
  const raw = readFileSync(manifestPath, "utf8");
  const manifest = JSON.parse(raw) as {
    name: string;
    short_name: string;
    start_url: string;
    scope: string;
    display: string;
    lang: string;
    dir: string;
    theme_color: string;
    background_color: string;
    icons: Array<{ src: string; sizes: string; type: string }>;
  };

  expect(manifest.name).toBeTruthy();
  expect(manifest.short_name).toBeTruthy();
  expect(manifest.start_url).toBe("/");
  expect(manifest.scope).toBe("/");
  expect(manifest.display).toBe("standalone");
  // The manifest must describe the UI's actual default language/direction.
  expect(manifest.lang).toBe("en");
  expect(manifest.dir).toBe("ltr");
  expect(manifest.theme_color).toBeTruthy();
  expect(manifest.background_color).toBeTruthy();

  const sizes = manifest.icons.map((icon) => icon.sizes).sort();
  expect(sizes).toEqual(["192x192", "512x512"]);
  for (const icon of manifest.icons) {
    expect(icon.src.startsWith("/assets/icons/")).toBe(true);
    expect(icon.type).toBe("image/png");
    expect(icon.src.startsWith("http")).toBe(false);
    expect(existsSync(`${WEB}${icon.src}`)).toBe(true);
  }
  expect(raw).not.toMatch(/https?:\/\//);
});

test("icons are real local PNG files with correct dimensions", () => {
  for (const size of [192, 512]) {
    const bytes = readFileSync(`${WEB}/assets/icons/icon-${size}.png`);
    expect(bytes.subarray(0, 8)).toEqual(
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    );
    expect(bytes.readUInt32BE(16)).toBe(size);
    expect(bytes.readUInt32BE(20)).toBe(size);
  }
});

test("service worker caches an offline shell and never caches API requests", () => {
  const sw = readFileSync(swPath, "utf8");
  // The cache name is a cache-busting token; a bump must not require a test edit.
  expect(sw).toMatch(/const CACHE = "chessai-v\d+\.\d+\.\d+"/);
  expect(sw).toContain('self.addEventListener("install"');
  expect(sw).toContain('self.addEventListener("activate"');
  expect(sw).toContain('self.addEventListener("fetch"');
  expect(sw).toContain('cache.addAll(SHELL)');
  expect(sw).toContain("self.skipWaiting()");
  expect(sw).toContain("self.clients.claim()");
  expect(sw).toContain("caches.match(request)");
  expect(sw).toContain('caches.match("/index.html")');
  // Network-first with offline fallback.
  expect(sw).toContain("fetch(request)");
  expect(sw.indexOf("fetch(request)")).toBeLessThan(sw.indexOf("caches.match(request)"));

  // The local engine API must stay live and must never be served from cache.
  expect(sw).toContain('url.pathname.startsWith("/api/")');
  const apiGuard = sw.indexOf('url.pathname.startsWith("/api/")');
  const respondWith = sw.indexOf("event.respondWith(");
  expect(apiGuard).toBeGreaterThan(-1);
  expect(apiGuard).toBeLessThan(respondWith);
});

test("offline shell lists every asset the UI needs", () => {
  const sw = readFileSync(swPath, "utf8");
  const required = [
    "/",
    "/index.html",
    "/styles.css",
    "/app.js",
    "/manifest.webmanifest",
    "/assets/icons/icon-192.png",
    "/assets/icons/icon-512.png",
  ];
  for (const asset of required) {
    expect(sw).toContain(`"${asset}"`);
  }
  // The legacy set and all generated skins are needed: "classic" is the
  // default skin, so it must be available on a fresh offline start.
  for (const folder of ["pieces", "skins/classic", "skins/wooden", "skins/outline"]) {
    for (const side of ["w", "b"]) {
      for (const piece of ["p", "n", "b", "r", "q", "k"]) {
        expect(sw).toContain(`"/assets/${folder}/${side}${piece}.svg"`);
      }
    }
  }
});

test("every file in the offline shell exists on disk", () => {
  const sw = readFileSync(swPath, "utf8");
  const shellPaths = [...sw.matchAll(/^\s*"(\/[^"]*)",$/gm)].map(
    (match) => match[1]!,
  );
  // 5 core files + 2 icons + 2 sounds + 48 piece SVGs.
  expect(shellPaths.length).toBe(57);
  for (const asset of shellPaths) {
    const filePath = asset === "/" ? `${WEB}/index.html` : `${WEB}${asset}`;
    expect(existsSync(filePath)).toBe(true);
  }
});

test("HTML links the manifest and icons for Chrome Add to Home Screen", () => {
  const html = readFileSync(indexPath, "utf8");
  expect(html).toContain('rel="manifest"');
  expect(html).toContain('href="/manifest.webmanifest"');
  expect(html).toContain('rel="icon"');
  expect(html).toContain('href="/assets/icons/icon-192.png"');
  expect(html).toContain('href="/styles.css"');
  expect(html).not.toMatch(/https?:\/\//);
});

test("the generated bundle registers /sw.js and has no external URLs", () => {
  const bundle = readFileSync(`${WEB}/app.js`, "utf8");
  expect(bundle).toContain('navigator.serviceWorker.register("/sw.js")');
  const urls = bundle.match(/https?:\/\/[^\s"'`]+/g) ?? [];
  // Preact carries XML namespace identifiers, not network resources.
  const namespaces = new Set([
    "http://www.w3.org/1999/xhtml",
    "http://www.w3.org/2000/svg",
    "http://www.w3.org/1998/Math/MathML",
  ]);
  expect(urls.every((url) => url === "http://app.local" || namespaces.has(url))).toBe(true);
  expect(urls.some((url) => url.startsWith("https://"))).toBe(false);
});

test("the server declares manifest and PNG MIME types and keeps API local", () => {
  const server = readFileSync("src/server/index.ts", "utf8");
  expect(server).toContain('".webmanifest": "application/manifest+json; charset=utf-8"');
  expect(server).toContain('".png": "image/png"');
  expect(server).toContain('"/api/analyze"');
  expect(server).toContain('"/api/games"');
  expect(server).toContain('url.pathname.startsWith("/api/")');
});
