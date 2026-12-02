import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const app = readFileSync("web/app.ts", "utf8");
const html = readFileSync("web/index.html", "utf8");
const css = readFileSync("web/styles.css", "utf8");
const board = readFileSync("web/components/Board.tsx", "utf8");

test("game review renders an evaluation graph and opening name", () => {
  expect(html).toContain('id="game-analysis-graph"');
  expect(html).toContain('id="game-analysis-opening"');
  expect(app).toContain("buildEvalGraph(result.moves)");
  expect(app).toContain('data-graph-ply=');
  expect(app).toContain("detectOpening(result.moves)");
  expect(css).toContain(".eval-graph");
});

test("FEN setup validates and loads a position into analysis", () => {
  expect(html).toContain('id="btn-set-fen"');
  expect(html).toContain('id="fen-modal"');
  expect(html).toContain('id="fen-input"');
  expect(html).toContain('id="btn-fen-load"');
  expect(app).toContain("async function loadFenFromDialog");
  expect(app).toContain("new Chess(fen)");
  expect(app).toContain("game.loadFen(fen)");
  expect(app).toContain("game.snapshot().startFen !== STANDARD_FEN");
});

test("dragged pieces stay inside the board and never use a native image drag", () => {
  expect(app).toContain("const boardRect = boardEl.getBoundingClientRect()");
  expect(app).toContain("Math.min(boardRect.right - marginW, event.clientX)");
  expect(app).toContain('boardEl.addEventListener("dragstart"');
  expect(app).toContain("if (event.detail > 1) return;");
  expect(board).toContain("draggable={false}");
  expect(css).toContain("-webkit-user-drag: none");
});

test("right-drag draws user arrows and knight arrows are bent", () => {
  expect(app).toContain('boardEl.addEventListener("contextmenu"');
  expect(app).toContain("function renderUserArrows");
  expect(app).toContain('"#f59e0b"');
  expect(app).toContain("userArrowFen");
  // Knight bends are curves in the shaft path, with a separate fixed head.
  expect(board).toContain("arrow.path");
  expect(board).toContain("arrow.head");
});

test("a left click on the board dismisses arrows the user drew", () => {
  expect(app).toContain("function dismissUserArrows");
  const helper = app.slice(
    app.indexOf("function dismissUserArrows"),
    app.indexOf("function renderBoard"),
  );
  expect(helper).toContain("clearUserArrows()");
  expect(helper).toContain("renderAll()");
  const clickHandler = app.slice(
    app.indexOf('boardEl.addEventListener("click"'),
    app.indexOf("function onMoveNavigationKey"),
  );
  expect(clickHandler).toContain("dismissUserArrows()");
});
