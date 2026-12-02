import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const app = readFileSync("web/app.ts", "utf8");
const html = readFileSync("web/index.html", "utf8");
const css = readFileSync("web/styles.css", "utf8");
const server = readFileSync("src/server/index.ts", "utf8");
const service = readFileSync("src/server/playService.ts", "utf8");
const engine = readFileSync("src/server/analysisService.ts", "utf8");

test("play mode has an independent menu with both level selectors", () => {
  expect(html).toContain('id="setting-play-enabled"');
  expect(html).toContain('id="setting-play-player-level"');
  expect(html).toContain('id="setting-play-opponent-level"');
  expect(html).toContain('id="btn-play-stop"');
  expect(html).toContain('id="setting-play-human-color"');
  expect(html).toContain('id="setting-play-mode"');
  expect(html).toContain("انسان در مقابل انسان");
  expect(html).toContain("انسان در مقابل موتور");
  expect(html).toContain("سطح هدف تقریبی");
  expect(app).toContain('const PLAY_ENABLED_KEY = "chessai.play.enabled"');
  expect(app).toContain('const PLAY_PLAYER_LEVEL_KEY = "chessai.play.playerLevel"');
  expect(app).toContain('const PLAY_OPPONENT_LEVEL_KEY = "chessai.play.opponentLevel"');
  expect(app).toContain('const PLAY_HUMAN_COLOR_KEY = "chessai.play.humanColor"');
  expect(app).toContain('const PLAY_MODE_KEY = "chessai.play.mode"');
  expect(css).toContain(".play-settings");
});

test("green arrow is always the executed move", () => {
  expect(app).toContain("playGame.playMove(result.chosen)");
  const arrows = app.slice(
    app.indexOf("function renderPlayArrows"),
    app.indexOf("function playStatusText"),
  );
  expect(arrows).toContain('const colors = ["#4ade80", "#facc15", "#60a5fa"]');
  expect(arrows).toContain("playArrows");
  expect(arrows).toContain(".slice(0, 3)");
  expect(arrows).toContain("colors[i]!");
});

test("server isolates play from the normal analysis engine", () => {
  expect(server).toContain('url.pathname === "/api/play/start"');
  expect(server).toContain('url.pathname === "/api/play/status"');
  expect(server).toContain('url.pathname === "/api/play/stop"');
  expect(server).toContain('url.pathname === "/api/play/exit"');
  expect(server).toContain("await analysis.stop()");
  expect(server).toContain("const play = new PlayService(analysis)");
  expect(engine).toContain("multipv: 3,");
  expect(engine).toContain("movetime: 1200,");
  expect(service).not.toContain("Skill Level");
  expect(service).not.toContain("UCI_Elo");
  expect(engine).toContain('"go infinite"');
});

test("play arrows are gated to the human turn only", () => {
  expect(app).toContain("shouldShowPlayArrows({");
  expect(app).toContain("humanColor: playHumanColor");
  expect(app).toContain("autoApply: playAutoApply");
  expect(app).toContain('playMode === "pvp" || playGame?.snapshot().turn === playHumanColor');
  expect(app).toContain("playGame.snapshot().turn !== playHumanColor");
});

test("two play modes are wired without a second engine", () => {
  expect(app).toContain('settingPlayMode.value === "pvp"');
  expect(app).toContain('playMode === "ai" && playGame.snapshot().turn !== playHumanColor');
  expect(app).toContain('void startPlaySearch(playMode === "ai")');
  expect(app).toContain('playMode === "pvp" || playGame?.snapshot().turn === playHumanColor');
  expect(service).not.toContain("engineFactory");
  expect(service).not.toContain("new RealUciEngine");
  expect(service).toContain("analysis.playSearch(");
});

test("play actions include a full-strength hint and a real takeback", () => {
  expect(html).toContain('id="btn-play-hint"');
  expect(html).toContain('id="btn-play-takeback"');
  expect(app).toContain("function requestHint");
  expect(app).toContain("function takebackPlay");
  expect(app).toContain("playGame.takeBack(plies)");
  expect(app).toContain('level: hint ? "max" : playLevelForTurn()');
  expect(app).toContain("alignClockSide(clock, result.snapshot.turn, Date.now())");
  expect(app).toContain("function takebackPlies");
  expect(app).toContain('btnPlayHint?.addEventListener("click", requestHint)');
  expect(app).toContain('btnPlayTakeback?.addEventListener("click", takebackPlay)');
});

test("premoves can be dragged, not only clicked", () => {
  expect(app).toContain("premove: boolean");
  expect(app).toContain("const context = dragContext()");
  expect(app).toContain(
    "premoveMoves(context.game.getFen(), playHumanColor, from)",
  );
  expect(app).toContain("const isPremove = drag.premove");
  expect(app).toContain("if (queuePremove(from, destination))");
});

test("a queued premove can be cancelled", () => {
  expect(app).toContain("function cancelPremove");
  expect(app).toContain("if (clickOnly && cancelPremove())");
  const escapeHandler = app.slice(
    app.indexOf('if (event.key === "Escape")'),
    app.indexOf('if (event.key.toLowerCase() !== "f")'),
  );
  expect(escapeHandler).toContain("cancelPremove()");
});

test("premoves are a setting and run only between engine turns", () => {
  expect(html).toContain('id="setting-play-premoves"');
  expect(html).toContain('id="play-premove-field"');
  expect(app).toContain('const PREMOVES_KEY = "chessai.play.premoves"');
  expect(app).toContain("function premoveAllowed");
  expect(app).toContain("function handlePremoveClick");
  expect(app).toContain("function applyQueuedPremove");
  expect(app).toContain("premoveMoves(");
  expect(app).toContain("premoveUci(");
  expect(app).toContain("handlePremoveClick(square)");
  // A premove is validated again after the engine's move, then answered.
  expect(app).toContain("premoveRan = applyQueuedPremove()");
  expect(app).toContain("if (premoveRan) {");
  expect(css).toContain(".square.premove-from");
});

test("play arrows are bound to the position they were searched for", () => {
  expect(app).toContain("function setPlayArrows");
  expect(app).toContain("let playArrowFen");
  expect(app).toContain("if (!fen || playArrowFen !== fen) return [];");
  expect(app).toContain("if (!legal?.has(uci)) return null;");
  expect(app).toContain("setPlayArrows(result.arrows)");
});

test("no automatic move without a complete candidate batch", () => {
  expect(service).toContain("هیچ بستهٔ کامل تحلیل یافت نشد");
  expect(service).toContain("حرکت انتخابشده قانونی نبود");
  expect(engine).toContain("collector.reset()");
});
