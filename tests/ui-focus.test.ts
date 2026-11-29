import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const app = readFileSync("web/app.ts", "utf8");
const html = readFileSync("web/index.html", "utf8");
const css = readFileSync("web/styles.css", "utf8");
const engine = readFileSync("src/server/analysisService.ts", "utf8");
const parser = readFileSync("src/engine/uciParser.ts", "utf8");
const bundle = readFileSync("web/app.js", "utf8");

test("target colour is selectable in settings and persisted independently", () => {
  expect(html).toContain('id="setting-target-color"');
  expect(html).toContain('<option value="w">سفید</option>');
  expect(html).toContain('<option value="b">سیاه</option>');
  expect(app).toContain('const TARGET_COLOR_KEY = "chessai.targetColor"');
  expect(app).toContain("settingTargetColor.addEventListener");
  expect(app).toContain("persistTargetColor(color)");
  const listener = app.slice(
    app.indexOf('settingTargetColor.addEventListener("change"'),
    app.indexOf('newGameTime.addEventListener("change"'),
  );
  expect(listener).not.toContain("requestAnalysis()");
});

test("the active target colour is visible in the analysis panel", () => {
  expect(html).toContain('id="target-focus-badge"');
  expect(app).toContain('T(lang, "رنگ هدف", "Target color")');
  expect(app).toContain("colorText(targetColor)");
  expect(app).toContain('class="focus-note"');
  expect(css).toContain(".target-focus-badge");
  expect(css).toContain(".focus-note");
});

test("saved-game mistakes and alternatives are focused on the target colour", () => {
  expect(app).toContain("const mistake = isTargetMistake(move, targetColor)");
  expect(app).toContain('class="focus-badge"');
  expect(app).toContain("حرکت جایگزین Stockfish");
  expect(app).toContain("focus-target");
  expect(app).toContain("focus-mistake");
});

test("analysis arrows use only the current turn's first MultiPV moves", () => {
  const arrows = app.slice(
    app.indexOf("function renderArrows"),
    app.indexOf("function summaryCell"),
  );
  expect(arrows).toContain("analysisArrowMoves(");
  expect(arrows).toContain("analysis.fen");
  expect(arrows).not.toContain("const reply = pv[1]");
  expect(arrows).not.toContain("replyLines");
  expect(arrows).not.toContain("arrow-reply");
  expect(arrows).toContain('const colors = ["#4ade80", "#facc15", "#60a5fa"]');
  expect(arrows).toContain("move.slice(0, 2)");
});

test("engine options, MultiPV and parser contract are unchanged", () => {
  expect(engine).toContain("multipv: 3,");
  expect(engine).toContain("depth: null,");
  expect(engine).toContain("movetime: 1200,");
  expect(engine).toContain("threads: 2,");
  expect(engine).toContain("hash: 64,");
  expect(parser).toContain("line.multipv >= 1 && line.multipv <= 3");
  expect(app).toContain("analysisArrowMoves(");
  expect(
    readFileSync("src/shared/analysisArrows.ts", "utf8"),
  ).toContain("lines.slice(0, 3)");
});

test("no branch search, victory endpoint or new engine process is introduced", () => {
  expect(app).not.toContain("/api/victory");
  expect(app).not.toContain("beam");
  expect(engine).not.toContain("beam");
  expect(bundle).toContain('navigator.serviceWorker.register("/sw.js")');
});
