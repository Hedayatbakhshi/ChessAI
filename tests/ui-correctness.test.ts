import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const app = readFileSync("web/app.ts", "utf8");
const css = readFileSync("web/styles.css", "utf8");
const server = readFileSync("src/server/index.ts", "utf8");
const types = readFileSync("src/shared/types.ts", "utf8");

test("engine errors are translated and escaped before being rendered as HTML", () => {
  expect(app).toContain("escapeHtml(localizeMessage(analysis.error))");
  expect(app).not.toContain("<p>${analysis.error}</p>");
});

test("stepping through move history plays the sound and slides the piece", () => {
  const navigation = app.slice(
    app.indexOf("function reviewNavigate"),
    app.indexOf("function renderSavedList"),
  );
  expect(navigation).toContain("playHistoryMoveSound");
  expect(navigation).toContain("animateHistoryMove");
  const moveList = app.slice(
    app.indexOf('moveListEl.addEventListener("click"'),
    app.indexOf('analysisBody.addEventListener("click"'),
  );
  expect(moveList).toContain("playHistoryMoveSound");
  expect(moveList).toContain("animateHistoryMove");
  expect(app).toContain("playMoveSound(move.isCapture)");
  expect(app).toContain('classList.add("piece-slide")');
  expect(css).toContain("@keyframes history-piece-slide");
});

test("cached game analysis is protected by a request sequence and game id", () => {
  const body = app.slice(
    app.indexOf("async function loadCachedGameAnalysis"),
    app.indexOf("async function loadSavedGames"),
  );
  expect(body).toContain("const seq = ++cachedAnalysisSeq");
  expect(body).toContain("seq !== cachedAnalysisSeq || activeGameId !== gameId");
  expect(body).toContain("saved: true");
  expect(app).toContain("cachedAnalysisSeq++;");
});

test("analysis chips and preview keep the live analysis in sync", () => {
  const chips = app.slice(
    app.indexOf('gameAnalysisMoves.addEventListener("click"'),
    app.indexOf('gameAnalysisCurrent.addEventListener("click"'),
  );
  expect(chips).toContain("void requestAnalysis()");

  expect(app).toContain("positionOverride?: { positionCommand: string; fen: string }");
  expect(app).toContain("positionOverride ?? game.getEnginePosition()");
  expect(app).toContain("boardSession.showPreview({ fen, pv, title })");
  expect(app).toContain("positionCommand: `position fen ${fen}`");
  expect(app).toContain("candidate?.afterFen === snapshot.fen");
});

test("polling updates progress locally instead of rebuilding the whole UI", () => {
  const poll = app.slice(
    app.indexOf("async function pollGameAnalysis"),
    app.indexOf("async function startGameAnalysis"),
  );
  expect(poll).not.toContain("renderAll()");
  expect(poll).toContain("renderGameAnalysisProgress(data.progress)");
  expect(poll).toContain("if (terminal) renderGameAnalysis(game.snapshot())");
});

test("clock state distinguishes review freeze from a user pause", () => {
  const view = readFileSync("web/toolbarView.ts", "utf8");
  expect(view).toContain("clockDisabled");
  expect(view).toContain('T(lang, "غیرفعال", "Disabled")');
  const toolbar = app.slice(
    app.indexOf("function renderToolbar"),
    app.indexOf("function renderSavedList"),
  );
  expect(toolbar).toContain("reviewing: Boolean(activeGameId)");
  const imported = app.slice(
    app.indexOf("function openImportedPayload"),
    app.indexOf("async function saveCurrentGame"),
  );
  expect(imported).toContain("createClockForSide(preferredClockConfig, game.snapshot().turn");
});

test("saved state is a separate, explicit progress field", () => {
  expect(types).toContain("saved: boolean");
  expect(app).toContain("progress.done && !progress.saved");
  expect(app).toContain("ذخیرهٔ نتیجه ناموفق بود");
});

test("reading analysis never deletes a stored file", () => {
  const analysisRoute = server.slice(
    server.indexOf('url.pathname === "/api/game-analysis/result"'),
    server.indexOf('url.pathname === "/api/games" && req.method === "GET"'),
  );
  expect(analysisRoute).toContain("mismatchResponse(error)");
  expect(analysisRoute).not.toContain("store.delete");

  const analysisRead = server.slice(
    server.indexOf('if (wantsAnalysis && req.method === "GET")'),
    server.indexOf('if (wantsPgn && req.method === "GET")'),
  );
  expect(analysisRead).toContain("analysisMismatchReason(");
  expect(analysisRead).not.toContain("delete(");
  // Deleting a game still deletes its analysis; that is a different route.
  const deleteRoute = server.slice(
    server.indexOf("if (!wantsPgn && !wantsAnalysis && req.method === \"DELETE\")"),
    server.indexOf("return json({ ok: false, error: \"روش درخواست مجاز نیست.\" }, 405);"),
  );
  expect(deleteRoute).toContain("gameAnalysis.store.delete(gameId)");
});

test("mobile layout uses larger touch targets and scrollable modals", () => {
  expect(css).toContain("overflow-y: auto; }\n.modal[hidden]");
  expect(css).toContain("max-height: calc(100dvh - 40px)");
  expect(css).toContain(".toolbar { grid-template-columns: repeat(5, 1fr)");
  expect(css).toContain(".toolbar button { min-height: 56px; }");
  expect(css).toContain(".toolbar button small { font-size: 12px; }");
  expect(css).toContain(".modal-actions button { min-height: 44px; }");
  expect(readFileSync("web/pieceLabels.ts", "utf8")).toContain('wp: "سرباز سفید"');
});
