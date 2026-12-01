import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { analysisArrowMoves } from "../src/shared/analysisArrows";
import type { PrincipalVariation } from "../src/shared/types";

const START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
const AFTER_E4 = "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1";

function line(multipv: number, pv: string[]): PrincipalVariation {
  return {
    multipv,
    depth: 10,
    score: { kind: "cp", value: 20 - multipv },
    pv,
    raw: "info",
  };
}

test("white to move: only legal white first moves are returned", () => {
  const lines = [
    line(1, ["e2e4", "e7e5"]),
    line(2, ["d2d4"]),
    line(3, ["g1f3", "b8c6"]),
  ];
  expect(analysisArrowMoves(lines, START, START)).toEqual(["e2e4", "d2d4", "g1f3"]);
});

test("black to move: white moves are filtered out", () => {
  const lines = [
    line(1, ["e7e5", "g1f3"]),
    line(2, ["c7c5"]),
    line(3, ["e2e4"]), // illegal for Black in this position
  ];
  expect(analysisArrowMoves(lines, AFTER_E4, AFTER_E4)).toEqual(["e7e5", "c7c5"]);
});

test("stale analysis from a previous position never produces arrows", () => {
  const lines = [line(1, ["e2e4"])];
  expect(analysisArrowMoves(lines, AFTER_E4, START)).toEqual([]);
  expect(analysisArrowMoves(lines, AFTER_E4, null)).toEqual([]);
});

test("only the first move of each PV is drawn, at most three arrows", () => {
  const lines = [
    line(1, ["e2e4", "e7e5", "g1f3"]),
    line(2, ["d2d4", "d7d5"]),
    line(3, ["g1f3", "b8c6"]),
    line(4, ["c2c4"]),
    line(5, ["e2e3"]),
  ];
  const result = analysisArrowMoves(lines, START, START);
  expect(result).toEqual(["e2e4", "d2d4", "g1f3"]);
  expect(result.length).toBeLessThanOrEqual(3);
});

test("malformed and duplicate moves are rejected", () => {
  const lines = [
    line(1, ["e2e5"]), // illegal
    line(2, ["e2e4", "e7e5"]),
    line(3, ["e2e4"]), // duplicate
    line(4, ["nonsense"]),
  ];
  expect(analysisArrowMoves(lines, START, START)).toEqual(["e2e4"]);
});

test("both arrow builders hand the board an array, never SVG markup", () => {
  const app = readFileSync("web/app.ts", "utf8");
  expect(app).toContain("function renderArrows(snapshot: GameSnapshot): BoardArrow[]");
  expect(app).toContain("function renderPlayArrows(): BoardArrow[]");
  expect(app).toContain(
    "renderBoard(snapshot, playReviewGame ? [] : renderPlayArrows())",
  );
});

test("the panel clears arrows immediately when a new analysis starts", () => {
  const app = readFileSync("web/app.ts", "utf8");
  const block = app.slice(
    app.indexOf("async function requestAnalysis"),
    app.indexOf("async function startGameAnalysisPolling"),
  );
  expect(block).toContain("analysis = null");
  expect(block).toContain("renderBoard(game.snapshot())");
});
