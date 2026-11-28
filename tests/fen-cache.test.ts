import { expect, test } from "bun:test";
import { FenCache } from "../src/classification/cache";
import { settingsForMode } from "../src/classification/config";
import { STANDARD_FEN } from "../src/chess";

const settings = settingsForMode("fast");
const engineVersion = "Stockfish 19";
const afterE4 = "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1";

function value(depth: number) {
  return {
    score: { kind: "cp" as const, value: 25 },
    bestmove: "e7e5",
    pv: ["e7e5", "g1f3"],
    depth,
    elapsedMs: 120,
  };
}

test("valid cached FEN is reused for the same settings and engine", () => {
  const cache = new FenCache();
  expect(cache.get(STANDARD_FEN, settings, engineVersion, settings.depth)).toBeNull();

  const stored = cache.set(STANDARD_FEN, settings, engineVersion, value(settings.depth));
  expect(stored).not.toBeNull();
  expect(cache.get(STANDARD_FEN, settings, engineVersion, settings.depth)).toEqual(stored);
  expect(cache.size).toBe(1);
});

test("wrong FEN, settings, engine version or stale depth is rejected", () => {
  const cache = new FenCache();
  cache.set(STANDARD_FEN, settings, engineVersion, value(settings.depth));

  expect(cache.get(afterE4, settings, engineVersion, settings.depth)).toBeNull();
  expect(
    cache.get(
      STANDARD_FEN,
      settingsForMode("deep"),
      engineVersion,
      settingsForMode("deep").depth,
    ),
  ).toBeNull();
  expect(cache.get(STANDARD_FEN, settings, "Stockfish 18", settings.depth)).toBeNull();

  cache.set(STANDARD_FEN, settings, engineVersion, value(2));
  expect(cache.get(STANDARD_FEN, settings, engineVersion, settings.depth)).toBeNull();
});

test("the UCI move history is part of the cache key", () => {
  const cache = new FenCache();
  const historyOne = "e2e4";
  const historyTwo = "d2d4 e7e5";
  cache.set(STANDARD_FEN, settings, engineVersion, value(settings.depth), historyOne);

  // An identical FEN reached through a different history must not be reused:
  // repetition and fifty-move context can change Stockfish's evaluation.
  expect(
    cache.get(STANDARD_FEN, settings, engineVersion, settings.depth, historyTwo),
  ).toBeNull();
  expect(
    cache.get(STANDARD_FEN, settings, engineVersion, settings.depth, historyOne),
  ).not.toBeNull();
});

test("clear removes every entry so a new job cannot reuse old results", () => {
  const cache = new FenCache();
  cache.set(STANDARD_FEN, settings, engineVersion, value(settings.depth));
  expect(cache.size).toBe(1);
  cache.clear();
  expect(cache.size).toBe(0);
  expect(cache.get(STANDARD_FEN, settings, engineVersion, settings.depth)).toBeNull();
});

test("invalid FEN is never cached and entry count is capped", () => {
  const cache = new FenCache(2);
  expect(cache.set("not a fen", settings, engineVersion, value(8))).toBeNull();
  expect(cache.get("not a fen", settings, engineVersion, 8)).toBeNull();

  cache.set(STANDARD_FEN, settings, engineVersion, value(8));
  cache.set(afterE4, settings, engineVersion, value(8));
  expect(cache.size).toBe(2);

  const third = "rnbqkbnr/pppppppp/8/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1";
  cache.set(third, settings, engineVersion, value(8));
  expect(cache.size).toBe(2);
});
