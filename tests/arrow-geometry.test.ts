import { expect, test } from "bun:test";
import { arrowGeometry, isKnightVector } from "../web/arrowGeometry";

test("straight arrows have no bend point", () => {
  expect(isKnightVector("e2", "e4")).toBe(false);
  const arrow = arrowGeometry("e2", "e4", "w");
  expect(arrow).toEqual({ x1: 450, y1: 650, x2: 450, y2: 450 });
  expect(arrow.via).toBeUndefined();
});

test("knight arrows bend along the long axis first", () => {
  expect(isKnightVector("g1", "f3")).toBe(true);
  // White orientation: g1 = (650,750), f3 = (550,550); go up, then left.
  expect(arrowGeometry("g1", "f3", "w")).toEqual({
    x1: 650,
    y1: 750,
    x2: 550,
    y2: 550,
    via: { x: 650, y: 550 },
  });
  // b1 -> c3 is one file and two ranks: vertical first as well.
  expect(arrowGeometry("b1", "c3", "w").via).toEqual({ x: 150, y: 550 });
});
