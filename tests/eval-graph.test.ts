import { expect, test } from "bun:test";
import type { MoveAnalysis, WhiteScore } from "../src/shared/types";
import { buildEvalGraph, evalToPawns } from "../web/evalGraph";

function move(afterWhite: WhiteScore): MoveAnalysis {
  return { afterWhite } as MoveAnalysis;
}

test("evaluation converts to clamped pawns and pins mates", () => {
  expect(evalToPawns({ kind: "cp", value: 250 })).toBe(2.5);
  expect(evalToPawns({ kind: "cp", value: -900 })).toBe(-8);
  expect(evalToPawns({ kind: "mate", value: 2 })).toBe(10);
  expect(evalToPawns({ kind: "mate", value: -3 })).toBe(-10);
});

test("the graph starts at zero and spans the full width", () => {
  const graph = buildEvalGraph([
    move({ kind: "cp", value: 100 }),
    move({ kind: "cp", value: -200 }),
  ]);
  expect(graph).not.toBeNull();
  expect(graph!.points).toHaveLength(3);
  expect(graph!.points[0]).toMatchObject({ ply: 0, x: 0, value: 0, y: 50 });
  expect(graph!.points[2]!.x).toBe(100);
  expect(graph!.polyline.split(" ")).toHaveLength(3);
  expect(graph!.area.startsWith("M0.00,50.00")).toBe(true);
});

test("an empty review has no graph", () => {
  expect(buildEvalGraph([])).toBeNull();
});
