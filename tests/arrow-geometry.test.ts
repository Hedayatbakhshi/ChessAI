import { expect, test } from "bun:test";
import { arrowGeometry, isKnightVector } from "../web/arrowGeometry";

test("straight arrows keep their centres and stop short of the target", () => {
  expect(isKnightVector("e2", "e4")).toBe(false);
  const arrow = arrowGeometry("e2", "e4", "w");
  expect({
    x1: arrow.x1,
    y1: arrow.y1,
    x2: arrow.x2,
    y2: arrow.y2,
  }).toEqual({ x1: 450, y1: 650, x2: 450, y2: 450 });
  expect(arrow.via).toBeUndefined();
  expect(arrow.angle).toBe(-90);
  // Shaft starts just past the source and ends a head-length before the tip.
  expect(arrow.path).toBe("M450,640 L450,496");
  expect(arrow.head).toBe("450,456 467,496 433,496");
});

test("knight arrows curve through the L corner", () => {
  expect(isKnightVector("g1", "f3")).toBe(true);
  // White orientation: g1 = (650,750), f3 = (550,550); up first, then left.
  const arrow = arrowGeometry("g1", "f3", "w");
  expect({
    x1: arrow.x1,
    y1: arrow.y1,
    x2: arrow.x2,
    y2: arrow.y2,
    via: arrow.via,
  }).toEqual({
    x1: 650,
    y1: 750,
    x2: 550,
    y2: 550,
    via: { x: 650, y: 550 },
  });
  // Straight up the g-file, hard corner, then the short leg into the head.
  expect(arrow.path).toBe("M650,740 L650,550 L596,550");
  expect(arrow.head).toBe("556,550 596,533 596,567");
  expect(arrow.angle).toBe(180);

  // b1 -> c3 is one file and two ranks: vertical first as well.
  const shortLeg = arrowGeometry("b1", "c3", "w");
  expect(shortLeg.via).toEqual({ x: 150, y: 550 });
  expect(shortLeg.path).toBe("M150,740 L150,550 L204,550");
  expect(shortLeg.angle).toBe(0);
  expect(shortLeg.head).toBe("244,550 204,567 204,533");
});
