import { expect, test } from "bun:test";
import {
  focusAdvice,
  focusColorLabel,
  focusScoreText,
  focusValue,
  focusVerdict,
  isTargetMistake,
} from "../src/shared/focusColor";
import type { MoveAnalysis } from "../src/shared/types";

const cp = (value: number) => ({ kind: "cp" as const, value });
const mate = (value: number) => ({ kind: "mate" as const, value });

test("cp scores are interpreted from the chosen target colour", () => {
  // Stockfish reports from the side to move: +100 when White is to move.
  expect(focusValue(cp(100), "w", "w")).toBe(100);
  expect(focusValue(cp(100), "w", "b")).toBe(-100);
  // The same +100 when Black is to move means White is worse.
  expect(focusValue(cp(100), "b", "w")).toBe(-100);
  expect(focusValue(cp(100), "b", "b")).toBe(100);
});

test("mate scores keep distance ordering from the target point of view", () => {
  expect(focusValue(mate(2), "w", "w")).toBeGreaterThan(
    focusValue(mate(4), "w", "w"),
  );
  expect(focusValue(mate(2), "w", "b")).toBeLessThan(
    focusValue(mate(4), "w", "b"),
  );
  expect(focusScoreText(mate(2), "w", "w")).toContain("مات در 2");
  expect(focusScoreText(mate(2), "w", "w")).toContain("به نفع هدف");
  expect(focusScoreText(mate(2), "w", "b")).toContain("علیه هدف");
});

test("verdicts are honest and only claim winning at the real threshold", () => {
  expect(focusVerdict(cp(300), "w", "w")).toBe("winning");
  expect(focusVerdict(cp(299), "w", "w")).toBe("advantage");
  expect(focusVerdict(cp(0), "w", "w")).toBe("balanced");
  expect(focusVerdict(cp(-100), "w", "w")).toBe("hard");
  expect(focusVerdict(cp(-300), "w", "w")).toBe("lost");
  // A winning score for White is a losing verdict when Black is the target.
  expect(focusVerdict(cp(350), "w", "b")).toBe("lost");
  expect(focusVerdict(mate(1), "b", "b")).toBe("mate-for");
  expect(focusVerdict(mate(1), "b", "w")).toBe("mate-against");
});

test("explanations never promise an invented win probability", () => {
  for (const verdict of [
    "winning",
    "advantage",
    "balanced",
    "hard",
    "lost",
    "mate-for",
    "mate-against",
  ] as const) {
    const text = focusAdvice(verdict);
    expect(text).not.toMatch(/درصد|احتمال|٪|%/);
    expect(text).not.toContain("تضمین");
  }
  expect(focusAdvice("lost")).toContain("پیروزی یافت نشد");
});

test("only mistakes made by the target colour are focused", () => {
  const move = (color: "w" | "b", quality: MoveAnalysis["quality"]) =>
    ({ color, quality }) as Pick<MoveAnalysis, "color" | "quality">;

  expect(isTargetMistake(move("w", "blunder"), "w")).toBe(true);
  expect(isTargetMistake(move("w", "inaccuracy"), "w")).toBe(true);
  expect(isTargetMistake(move("w", "missed-win"), "w")).toBe(true);
  expect(isTargetMistake(move("w", "blunder"), "b")).toBe(false);
  expect(isTargetMistake(move("b", "mistake"), "b")).toBe(true);
  expect(isTargetMistake(move("w", "best"), "w")).toBe(false);
  expect(isTargetMistake(move("w", "forced"), "w")).toBe(false);
});

test("Persian colour labels are used consistently", () => {
  expect(focusColorLabel("w")).toBe("سفید");
  expect(focusColorLabel("b")).toBe("سیاه");
});
