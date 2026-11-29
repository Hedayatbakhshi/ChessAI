import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { grainClass, isLightSquare } from "../web/boardPattern";

const FILES = "abcdefgh";

function squareClass(square: string): "light" | "dark" {
  const file = FILES.indexOf(square[0]!);
  const rank = Number(square[1]);
  return isLightSquare(file, rank) ? "light" : "dark";
}

test("standard orientation: required squares", () => {
  expect(squareClass("a1")).toBe("dark");
  expect(squareClass("b1")).toBe("light");
  expect(squareClass("a2")).toBe("light");
  expect(squareClass("b2")).toBe("dark");
  expect(squareClass("a8")).toBe("light");
  expect(squareClass("h8")).toBe("dark");
});

test("all 64 squares alternate and split 32/32", () => {
  let light = 0;
  let dark = 0;
  for (let rank = 1; rank <= 8; rank++) {
    for (let file = 0; file < 8; file++) {
      const here = isLightSquare(file, rank);
      const right = file < 7 ? isLightSquare(file + 1, rank) : null;
      const above = rank < 8 ? isLightSquare(file, rank + 1) : null;
      expect(here).toBe((file + rank) % 2 === 0);
      if (right !== null) expect(right).toBe(!here);
      if (above !== null) expect(above).toBe(!here);
      if (here) light++;
      else dark++;
    }
  }
  expect(light).toBe(32);
  expect(dark).toBe(32);
});

test("renderer uses the shared pattern helper and keeps data-square", () => {
  const board = readFileSync("web/components/Board.tsx", "utf8");
  const view = readFileSync("web/boardViewModel.ts", "utf8");
  expect(view).toContain('import { grainClass, isLightSquare } from "./boardPattern"');
  expect(view).toContain("light: isLightSquare(fileIndex, rank)");
  expect(board).toContain("data-square={view.square}");
  expect(view).not.toContain("(fileIndex + rank) % 2 === 1");

  const first = grainClass(0, 1);
  for (const file of [0, 3, 7]) {
    for (const rank of [1, 4, 8]) {
      expect(grainClass(file, rank)).toMatch(/^grain-[0-3]$/);
    }
  }
  expect(first).toMatch(/^grain-[0-3]$/);
});

test("CSS uses reference-matched wood colours with local grain texture", () => {
  const css = readFileSync("web/styles.css", "utf8");
  expect(css).toContain("--wood-light: #bf945a");
  expect(css).toContain("--wood-dark: #6d3b28");
  expect(css).toContain("repeating-linear-gradient");
  expect(css).toContain(".square.light.grain-0");
  expect(css).toContain(".square.dark.grain-2");
  expect(css).not.toContain("--wood-light: #e7c894");
});

test("selection, legal targets and analysis arrows keep square colours intact", () => {
  const css = readFileSync("web/styles.css", "utf8");

  // Selection/targets are pseudo-element overlays, never background replacements.
  expect(css).toContain(".square.selected::after");
  expect(css).toContain(".square.target::after");
  expect(css).toContain(".square.last-move::before");
  expect(css).not.toMatch(/\.square\.(selected|target)[^{]*\{[^}]*background-color/);

  // Arrows stay above the board and cannot intercept touches.
  expect(css).toContain(".arrows { position: absolute; inset: 0; width: 100%; height: 100%; z-index: 5; pointer-events: none; }");
  const board = readFileSync("web/components/Board.tsx", "utf8");
  expect(board).toContain('class="arrows"');

  // Orientation is a display-order change; real squares and colours stay put.
  const view = readFileSync("web/boardViewModel.ts", "utf8");
  expect(view).toContain("orderedSquares(input.playerColor)");
  expect(view).toContain("coordinateFor(square, input.playerColor)");
  expect(board).toContain('class="coord file"');
  expect(board).toContain('class="coord rank"');
  expect(css).toContain("aspect-ratio: 1 / 1");
});
