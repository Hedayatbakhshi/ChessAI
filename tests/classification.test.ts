import { expect, test } from "bun:test";
import { classifyMove, type ClassificationInput } from "../src/classification/classify";
import { settingsForMode } from "../src/classification/config";
import {
  centipawnLoss,
  comparableWhite,
  isNoLongerWinning,
  isWinningValue,
  playerValue,
  toWhiteScore,
} from "../src/classification/scoring";
import { summarizeMoves } from "../src/classification/summary";
import type { MoveAnalysis, MoveQuality, Side, WhiteScore } from "../src/shared/types";

const settings = settingsForMode("fast");

function cp(value: number): WhiteScore {
  return { kind: "cp", value };
}

function mate(value: number): WhiteScore {
  return { kind: "mate", value };
}

function context(overrides: Partial<ClassificationInput> = {}): ClassificationInput {
  const beforeWhite = cp(100);
  return {
    color: "w",
    beforeWhite,
    afterWhite: cp(100),
    bestWhite: beforeWhite,
    cpLoss: 0,
    bestMove: "e2e4",
    playedMove: "e2e4",
    legalMoveCount: 20,
    depth: settings.depth,
    requestedDepth: settings.depth,
    ...overrides,
  };
}

function makeMove(
  ply: number,
  color: Side,
  quality: MoveQuality,
  cpLoss: number,
): MoveAnalysis {
  return {
    ply,
    moveNumber: Math.ceil(ply / 2),
    color,
    san: "test",
    uci: "e2e4",
    beforeFen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
    afterFen: "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1",
    beforeWhite: cp(0),
    afterWhite: cp(0),
    bestWhite: cp(0),
    bestMove: "e2e4",
    bestPv: ["e2e4"],
    cpLoss,
    quality,
    uncertain: false,
    depth: settings.depth,
    elapsedMs: 100,
    explanation: "test",
    legalMoveCount: 20,
  };
}

test("UCI scores are normalized once, then read from the mover's side", () => {
  expect(toWhiteScore(cp(50), "w")).toEqual(cp(50));
  expect(toWhiteScore(cp(50), "b")).toEqual(cp(-50));
  expect(toWhiteScore(mate(2), "b")).toEqual(mate(-2));

  expect(comparableWhite(mate(2))).toBeGreaterThan(comparableWhite(mate(3)));
  expect(comparableWhite(mate(-2))).toBeLessThan(comparableWhite(mate(-3)));

  // Black's +100 cp becomes -100 from White; from Black it is still +100.
  expect(playerValue(cp(-100), "b")).toBe(100);
  expect(playerValue(cp(-100), "w")).toBe(-100);
});

test("centipawn loss uses the mover's best continuation and never goes negative", () => {
  expect(centipawnLoss(cp(100), cp(50), "w")).toBe(50);
  expect(centipawnLoss(cp(-100), cp(-30), "b")).toBe(70);
  expect(centipawnLoss(cp(-100), cp(-150), "b")).toBe(0);
  expect(centipawnLoss(mate(1), cp(0), "w")).toBe(
    Math.min(2000, 100_000 - 1),
  );
});

test("best, good, inaccuracy, mistake and blunder thresholds are respected", () => {
  expect(classifyMove(context()).quality).toBe("best");
  expect(classifyMove(context({ cpLoss: 4, playedMove: "e2e4" })).quality).toBe("best");
  expect(classifyMove(context({ cpLoss: 4, playedMove: "d2d4" })).quality).toBe("excellent");
  expect(classifyMove(context({ cpLoss: 35, playedMove: "d2d4" })).quality).toBe("good");
  expect(classifyMove(context({ cpLoss: 70, playedMove: "d2d4" })).quality).toBe("inaccuracy");
  expect(classifyMove(context({ cpLoss: 150, playedMove: "d2d4" })).quality).toBe("mistake");
  expect(classifyMove(context({ cpLoss: 400, playedMove: "d2d4" })).quality).toBe("blunder");
});

test("a winning position that becomes merely equal is a missed win", () => {
  const result = classifyMove(
    context({
      color: "w",
      beforeWhite: cp(400),
      afterWhite: cp(0),
      cpLoss: 400,
      playedMove: "d2d4",
    }),
  );
  expect(result.quality).toBe("missed-win");
  expect(result.explanation).toContain("فرصت برد");

  // If the win turns into a clearly lost position, it is a blunder instead.
  expect(
    classifyMove(
      context({
        beforeWhite: cp(400),
        afterWhite: cp(-700),
        cpLoss: 1100,
        playedMove: "d2d4",
      }),
    ).quality,
  ).toBe("blunder");
});

test("mate scores are handled without cross-perspective comparison", () => {
  expect(isWinningValue(playerValue(mate(1), "w"))).toBe(true);
  expect(isWinningValue(playerValue(mate(1), "b"))).toBe(false);
  expect(isNoLongerWinning(playerValue(cp(0), "w"))).toBe(true);

  const missed = classifyMove(
    context({
      color: "w",
      beforeWhite: mate(1),
      afterWhite: cp(0),
      cpLoss: centipawnLoss(mate(1), cp(0), "w"),
      playedMove: "d2d4",
    }),
  );
  expect(missed.quality).toBe("missed-win");
});

test("brilliant is conservative, forced needs proof, book needs a source", () => {
  const brilliant = classifyMove(
    context({
      beforeWhite: cp(-200),
      afterWhite: cp(200),
      cpLoss: 0,
      playedMove: "e2e4",
      bestMove: "e2e4",
    }),
  );
  expect(brilliant.quality).toBe("brilliant");

  expect(
    classifyMove(
      context({
        beforeWhite: cp(700),
        afterWhite: cp(900),
        cpLoss: 0,
      }),
    ).quality,
  ).toBe("best");

  expect(classifyMove(context({ legalMoveCount: 1, cpLoss: 300 })).quality).toBe("forced");
  expect(classifyMove(context()).quality).not.toBe("book");
  expect(
    classifyMove(context({ bookSource: "opening-database-v1" })).quality,
  ).toBe("book");
});

test("insufficient depth makes a classification explicitly uncertain", () => {
  const result = classifyMove(context({ depth: settings.depth - 4 }));
  expect(result.uncertain).toBe(true);
  expect(result.explanation).toContain("موقت");
});

test("accuracy follows the documented exponential formula", () => {
  const summary = summarizeMoves([
    makeMove(1, "w", "best", 0),
    makeMove(2, "b", "excellent", 100),
    makeMove(3, "b", "good", 0),
  ]);
  expect(summary.analyzedMoves).toBe(3);
  expect(summary.bestOrExcellent).toBe(2);
  expect(summary.good).toBe(1);
  expect(summary.accuracyWhite).toBe(100);
  expect(summary.accuracyBlack).toBe(77.9);

  const empty = summarizeMoves([]);
  expect(empty.accuracyWhite).toBe(100);
  expect(empty.accuracyBlack).toBe(100);
});
