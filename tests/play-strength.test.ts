import { expect, test } from "bun:test";
import {
  isPlayLevel,
  PLAY_LEVELS,
  PLAY_MULTIPV,
  candidateValue,
  normalizedTarget,
  selectPlayMove,
  shouldShowPlayArrows,
  solveTemperature,
  targetProbability,
} from "../src/shared/playStrength";
import type { PlayCandidate } from "../src/shared/playStrength";

test("an explicit hint shows arrows even when the suggestion toggle is off", () => {
  const base = {
    playEnabled: true,
    showArrows: false,
    turn: "w" as const,
    humanColor: "w" as const,
    mode: "ai" as const,
    autoApply: false,
    hasArrows: true,
  };
  expect(shouldShowPlayArrows(base)).toBe(false);
  expect(shouldShowPlayArrows({ ...base, hint: true })).toBe(true);
  // An engine move in flight, or the engine's own turn, never shows a hint.
  expect(shouldShowPlayArrows({ ...base, hint: true, autoApply: true })).toBe(false);
  expect(shouldShowPlayArrows({ ...base, hint: true, turn: "b" })).toBe(false);
});

const cp = (value: number) => ({ kind: "cp" as const, value });
const mate = (value: number) => ({ kind: "mate" as const, value });

function candidates(scores: Array<{ kind: "cp" | "mate"; value: number }>): PlayCandidate[] {
  const ucis = ["e2e4", "d2d4", "g1f3", "c2c4", "e2e3"];
  return scores.map((score, index) => ({
    uci: ucis[index] ?? `a${index}a${index}`,
    score,
    pv: [ucis[index] ?? "a1a1"],
    multipv: index + 1,
  }));
}

test("all 56 levels plus max are accepted, others rejected", () => {
  expect(PLAY_LEVELS.length).toBe(56);
  expect(PLAY_LEVELS[0]).toBe(400);
  expect(PLAY_LEVELS[55]).toBe(3150);
  expect(isPlayLevel("max")).toBe(true);
  for (const level of PLAY_LEVELS) expect(isPlayLevel(level)).toBe(true);
  expect(isPlayLevel(425)).toBe(false);
  expect(isPlayLevel(3200)).toBe(false);
  expect(isPlayLevel(399)).toBe(false);
});

test("target probability is strictly increasing and temperature strictly decreasing", () => {
  let previousTarget = -1;
  let previousTemperature = Infinity;
  for (const level of PLAY_LEVELS) {
    const target = targetProbability(level);
    const temperature = solveTemperature(level);
    expect(target).toBeGreaterThan(previousTarget);
    expect(temperature).toBeLessThan(previousTemperature);
    previousTarget = target;
    previousTemperature = temperature;
  }
  expect(normalizedTarget(400)).toBeGreaterThanOrEqual(1 / PLAY_MULTIPV);
  expect(normalizedTarget(3150)).toBeLessThanOrEqual(1);
});

test("max uses the engine bestmove, never a weaker softmax choice", () => {
  const list = candidates([cp(80), cp(40), cp(0), cp(-30), cp(-60)]);
  const selection = selectPlayMove(list, "max", "w", "d2d4", () => 0)!;
  expect(selection.chosen).toBe("d2d4");
  expect(selection.arrows[0]).toBe(selection.chosen);
  expect(selection.temperature).toBeNull();
  expect(selection.pBestActual).toBe(1);
});

test("green arrow is always the executed move, arrows are legal candidates", () => {
  const list = candidates([cp(90), cp(20), cp(-10), cp(-40), cp(-80)]);
  for (const level of [400, 1500, 3150]) {
    const selection = selectPlayMove(list, level, "w", "e2e4", () => 0)!;
    expect(selection.arrows[0]).toBe(selection.chosen);
    expect(selection.arrows.length).toBe(3);
    for (const uci of selection.arrows) {
      expect(list.some((item) => item.uci === uci)).toBe(true);
    }
  }
});

test("higher levels choose the engine best move more often", () => {
  const list = candidates([cp(100), cp(0), cp(-50), cp(-80), cp(-120)]);
  const rate = (level: number) => {
    let best = 0;
    for (let i = 0; i < 2000; i++) {
      if (selectPlayMove(list, level, "w", "e2e4", () => (i * 37 % 2000) / 2000)!.chosen === "e2e4") best++;
    }
    return best / 2000;
  };
  const low = rate(400);
  const high = rate(3150);
  expect(high).toBeGreaterThan(low);
  expect(low).toBeGreaterThanOrEqual(0);
  expect(high).toBeLessThanOrEqual(1);
});

test("mate scores keep ordering and never become centipawns", () => {
  expect(candidateValue(mate(1), "w")).toBeGreaterThan(candidateValue(mate(2), "w"));
  expect(candidateValue(mate(1), "w")).toBeGreaterThan(candidateValue(cp(900), "w"));
  expect(candidateValue(mate(-1), "w")).toBeLessThan(candidateValue(cp(-900), "w"));
  // A +100 score for the side to move is +100 for that same mover.
  expect(candidateValue(cp(100), "b")).toBe(100);

  const forced = candidates([mate(1), cp(200), cp(0), cp(-50), cp(-100)]);
  const selection = selectPlayMove(forced, 3150, "w", "e2e4", () => 0)!;
  expect(selection.ranked[0]!.score.kind).toBe("mate");
  expect(selection.chosen).toBe("e2e4");

  const doomed = candidates([mate(-1), cp(-800), cp(-900), cp(-1000), cp(-1100)]);
  const defence = selectPlayMove(doomed, 3150, "w", "e2e4", () => 0)!;
  expect(defence.ranked[0]!.score.kind).toBe("cp");
});

test("arrows are shown only for the human player's own turn", () => {
  const base = {
    playEnabled: true,
    showArrows: true,
    humanColor: "w" as const,
    mode: "ai" as const,
    autoApply: false,
    hasArrows: true,
  };
  expect(shouldShowPlayArrows({ ...base, turn: "w" })).toBe(true);
  expect(shouldShowPlayArrows({ ...base, turn: "b" })).toBe(false);
  expect(shouldShowPlayArrows({ ...base, turn: "w", autoApply: true })).toBe(false);
  expect(shouldShowPlayArrows({ ...base, turn: "w", playEnabled: false })).toBe(false);
  expect(shouldShowPlayArrows({ ...base, turn: "w", showArrows: false })).toBe(false);
  expect(shouldShowPlayArrows({ ...base, turn: "w", hasArrows: false })).toBe(false);
  expect(
    shouldShowPlayArrows({ ...base, turn: "b", humanColor: "b" }),
  ).toBe(true);
  // PvP: both colours are human, so both sides' suggestions are visible.
  expect(
    shouldShowPlayArrows({ ...base, turn: "b", mode: "pvp" }),
  ).toBe(true);
  expect(
    shouldShowPlayArrows({ ...base, turn: "w", mode: "pvp" }),
  ).toBe(true);
});

test("fewer than three valid candidates never fabricates arrows", () => {
  const list = candidates([cp(50), cp(-50)]).filter((_, index) => index < 2);
  const selection = selectPlayMove(list, 2000, "w", "e2e4", () => 0)!;
  expect(selection.arrows.length).toBe(2);
  expect(selectPlayMove([], 2000, "w", "e2e4", () => 0)).toBeNull();
});
