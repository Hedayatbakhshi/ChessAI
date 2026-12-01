import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const html = readFileSync("web/index.html", "utf8");
const app = readFileSync("web/app.ts", "utf8");
const css = readFileSync("web/styles.css", "utf8");
const manifest = JSON.parse(readFileSync("web/manifest.webmanifest", "utf8")) as {
  name: string;
  short_name: string;
};
const pkg = JSON.parse(readFileSync("package.json", "utf8")) as { name: string };
const tauri = JSON.parse(readFileSync("src-tauri/tauri.conf.json", "utf8")) as {
  productName: string;
  identifier: string;
};

test("the product is branded ChessCraftix everywhere that ships", () => {
  expect(pkg.name).toBe("chesscraftix");
  expect(manifest.name).toBe("ChessCraftix");
  expect(manifest.short_name).toBe("ChessCraftix");
  expect(tauri.productName).toBe("ChessCraftix");
  expect(tauri.identifier).toBe("com.hedayatbakhshi.chesscraftix");
  expect(html).toContain("<title>ChessCraftix</title>");
  expect(html).toContain("<h1>ChessCraftix</h1>");
  expect(html).not.toContain("Chess AI Analyzer");
});

test("board display toggles persist and map to body attributes", () => {
  expect(html).toContain('id="setting-coordinates"');
  expect(html).toContain('id="setting-last-move"');
  expect(html).toContain('id="setting-piece-animations"');
  expect(app).toContain('const COORDINATES_KEY = "chessai.showCoordinates"');
  expect(app).toContain('document.body.dataset.coordinates = showCoordinates');
  expect(app).toContain('document.body.dataset.lastMove = highlightLastMove');
  expect(app).toContain('document.body.dataset.pieceAnimations = pieceAnimations');
  expect(css).toContain('body[data-coordinates="off"] .coord');
  expect(css).toContain('body[data-last-move="off"] .square.last-move::before');
  expect(css).toContain('body[data-piece-animations="off"]');
});

test("the games panel shows local saved-game statistics", () => {
  expect(html).toContain('id="saved-stats"');
  expect(app).toContain("savedStats.innerHTML");
  expect(app).toContain('T(lang, "برد", "Wins")');
  expect(css).toContain(".saved-stats");
});

test("play levels are named and the engine budget follows the clock", () => {
  expect(app).toContain("function playLevelTier");
  expect(app).toContain('T(lang, "مبتدی", "Beginner")');
  expect(app).toContain("playLevelTier(level)");
  expect(app).toContain("const safetyMs = Math.max(500, Math.min(10_000, Math.round(remaining / 25)))");
  const api = readFileSync("src/client/api.ts", "utf8");
  const server = readFileSync("src/server/index.ts", "utf8");
  const play = readFileSync("src/server/playService.ts", "utf8");
  expect(api).toContain("safetyMs?: number");
  expect(server).toContain("Math.max(500, Math.min(10_000, Math.round(body.safetyMs)))");
  expect(play).toContain("safetyMs: input.safetyMs ?? this.safetyMs");
});
