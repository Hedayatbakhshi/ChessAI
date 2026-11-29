import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { boardOrientationFromRecord } from "../src/shared/orientation";
import { UPDATE_COMPARE_KEYS } from "../src/storage/gameFields";

const app = readFileSync("web/app.ts", "utf8");
const html = readFileSync("web/index.html", "utf8");
const css = readFileSync("web/styles.css", "utf8");
const server = readFileSync("src/server/index.ts", "utf8");
const types = readFileSync("src/shared/types.ts", "utf8");
const store = readFileSync("src/storage/gameStore.ts", "utf8");

test("board orientation is stored independently and restored from saved records", () => {
  expect(types).toContain("boardOrientation?: Side");
  expect(server).toContain("body.boardOrientation === \"w\" || body.boardOrientation === \"b\"");
  // Field list moved to the shared module both stores use; assert it directly.
  expect(UPDATE_COMPARE_KEYS).toContain("playerColor");
  expect(UPDATE_COMPARE_KEYS).toContain("boardOrientation");
  expect(app).toContain("boardOrientation: playerColor");
  expect(app).toContain("boardOrientationFromRecord(record)");
});

test("orientation restore prefers the saved field and keeps the old default", () => {
  expect(boardOrientationFromRecord({ boardOrientation: "b", playerColor: "w" })).toBe("b");
  expect(boardOrientationFromRecord({ boardOrientation: "w", playerColor: "b" })).toBe("w");
  expect(boardOrientationFromRecord({ playerColor: "b" })).toBe("b");
  expect(boardOrientationFromRecord({})).toBe("w");
});

test("board orientation is applied in both play and review rendering", () => {
  expect(app).toContain('boardColumn.classList.toggle("flipped", orientation === "b")');
  const playRender = app.slice(
    app.indexOf("function renderPlayAll"),
    app.indexOf("function stopPlayPolling"),
  );
  expect(playRender).toContain("applyBoardOrientation()");
  expect(app.match(/applyBoardOrientation\(\);/g)?.length).toBeGreaterThanOrEqual(2);
});

test("resume does not override restored orientation with the human colour", () => {
  const activate = app.slice(
    app.indexOf("function activatePlayGame"),
    app.indexOf("async function enterPlayMode"),
  );
  expect(activate).toContain("orientationOverride");
  expect(activate).toContain("const orientation = orientationOverride ?? playHumanColor");
  expect(activate).toContain("applyPlayerColor(orientation, gameId === null)");
});

test("review bar has four explicit navigation buttons", () => {
  for (const id of ["review-first", "review-prev", "review-next", "review-last"]) {
    expect(html).toContain(`id="${id}"`);
  }
  expect(html).toContain("⏮");
  expect(html).toContain("◀");
  expect(html).toContain("▶");
  expect(html).toContain("⏭");
  expect(css).toContain(".review-controls");
});

test("all navigation buttons use the same read-only game navigation", () => {
  const nav = app.slice(
    app.indexOf("function reviewNavigate"),
    app.indexOf("function renderSavedList"),
  );
  expect(nav).toContain("game.goToPly(0)");
  expect(nav).toContain("game.undo()");
  expect(nav).toContain("game.redo()");
  expect(nav).toContain("game.getHistory().length");
  for (const id of ["reviewFirst", "reviewPrev", "reviewNext", "reviewLast"]) {
    expect(app).toContain(`${id}.addEventListener("click"`);
  }
  expect(app).toContain("reviewFirst.disabled = view.nav.first");
  expect(readFileSync("web/toolbarView.ts", "utf8")).toContain("navigationDisabled({");
});

test("saved game import uses the recorded PGN history, not the final FEN alone", () => {
  const open = app.slice(
    app.indexOf("async function openSavedGame"),
    app.indexOf("async function resumeSavedGame"),
  );
  expect(open).toContain("game.importPgn(record.pgn)");
  expect(open).toContain("boardOrientationFromRecord(record)");
  expect(open).toContain("applySession(enterReviewState(currentSession(), record.id))");
  // Review stays read-only.
  expect(app).toContain("if (activeGameId && !playEnabled)");
});
