import { expect, test } from "bun:test";
import { Chess } from "chess.js";
import { findEngine } from "../src/engine/enginePath";
import { UciEngine } from "../src/engine/UciEngine";
import { collectAnalysis, parseInfo } from "../src/engine/uciParser";
import { PlayBatchCollector } from "../src/server/playBatch";
import type { PrincipalVariation } from "../src/shared/types";

const cp = (value: number) => ({ kind: "cp" as const, value });
const mate = (value: number) => ({ kind: "mate" as const, value });

test("parseInfo keeps exact cp/mate scores and marks lowerbound/upperbound", () => {
  const exactCp = parseInfo("info depth 12 multipv 1 score cp 35 pv e2e4 e7e5");
  expect(exactCp).not.toBeNull();
  expect(exactCp!.score).toEqual(cp(35));
  expect(exactCp!.exact).toBe(true);
  expect(exactCp!.bound).toBeUndefined();

  const exactMate = parseInfo("info depth 12 multipv 1 score mate 3 pv d1d8");
  expect(exactMate!.score).toEqual(mate(3));
  expect(exactMate!.exact).toBe(true);

  const lower = parseInfo(
    "info depth 12 seldepth 14 multipv 2 score cp 900 lowerbound nodes 10 pv e2e4",
  );
  expect(lower!.score).toEqual(cp(900));
  expect(lower!.exact).toBe(false);
  expect(lower!.bound).toBe("lower");

  const upper = parseInfo(
    "info depth 12 multipv 3 score mate -4 upperbound pv d2d4",
  );
  expect(upper!.score).toEqual(mate(-4));
  expect(upper!.exact).toBe(false);
  expect(upper!.bound).toBe("upper");
});

test("bound scores are never returned as definitive analysis lines", () => {
  const boundOnly = collectAnalysis(
    [
      "info depth 12 multipv 1 score cp 700 lowerbound pv e2e4",
      "info depth 12 multipv 2 score cp 600 upperbound pv d2d4",
      "info depth 12 multipv 3 score cp 500 lowerbound pv g1f3",
      "bestmove e2e4",
    ],
    3,
  );
  expect(boundOnly.lines).toEqual([]);
  expect(boundOnly.bestmove).toBe("e2e4");
  expect(boundOnly.infoLineCount).toBe(3);

  const mixed = collectAnalysis(
    [
      "info depth 11 multipv 1 score cp 20 pv e2e4",
      "info depth 11 multipv 2 score cp 10 pv d2d4",
      "info depth 11 multipv 3 score cp 0 pv g1f3",
      "info depth 12 multipv 1 score cp 800 lowerbound pv e2e4",
      "info depth 12 multipv 2 score cp 700 lowerbound pv d2d4",
      "info depth 12 multipv 3 score cp 600 upperbound pv g1f3",
      "bestmove e2e4",
    ],
    3,
  );
  expect(mixed.lines.map((line) => line.depth)).toEqual([11, 11, 11]);
  expect(
    mixed.lines.every((line) => line.exact === true && line.bound === undefined),
  ).toBe(true);
});

test("one uniform depth is used and a late older-depth line cannot replace it", () => {
  // Deliberately unusual UCI order: deepest lines first, stale lines after.
  const snapshot = collectAnalysis(
    [
      "info depth 13 multipv 3 score cp 5 pv g1f3",
      "info depth 13 multipv 1 score cp 25 pv e2e4",
      "info depth 12 multipv 1 score cp 999 pv c2c4",
      "info depth 13 multipv 2 score cp 15 pv d2d4",
      "info depth 12 multipv 2 score cp 888 pv d2d4",
      "info depth 11 multipv 1 score cp 777 pv a2a3",
      "bestmove e2e4",
    ],
    3,
  );
  expect(snapshot.lines.map((line) => line.multipv)).toEqual([1, 2, 3]);
  expect(snapshot.lines.map((line) => line.depth)).toEqual([13, 13, 13]);
  expect(snapshot.lines.map((line) => line.pv[0])).toEqual([
    "e2e4",
    "d2d4",
    "g1f3",
  ]);
});

test("an incomplete MultiPV set is rejected, not filled from an older depth", () => {
  const snapshot = collectAnalysis(
    [
      "info depth 10 multipv 1 score cp 10 pv e2e4",
      "info depth 10 multipv 2 score cp 5 pv d2d4",
      "info depth 10 multipv 3 score cp 0 pv g1f3",
      "info depth 11 multipv 1 score cp 300 pv c2c4",
      "bestmove c2c4",
    ],
    3,
  );
  expect(snapshot.lines.map((line) => line.depth)).toEqual([10, 10, 10]);

  const none = collectAnalysis(
    ["info depth 11 multipv 1 score cp 300 pv c2c4"],
    3,
  );
  expect(none.lines).toEqual([]);
});

function pv(
  multipv: number,
  depth: number,
  extra: Partial<PrincipalVariation> = {},
): PrincipalVariation {
  return {
    multipv,
    depth,
    score: cp(10),
    pv: ["e2e4"],
    raw: "info",
    ...extra,
  };
}

test("PlayBatchCollector rejects bound scores and mixed/stale depths", () => {
  const collector = new PlayBatchCollector(3);
  expect(collector.push(pv(1, 4, { exact: false, bound: "lower" }))).toBeNull();
  expect(collector.push(pv(1, 4, { bound: "upper" }))).toBeNull();
  expect(collector.size).toBe(0);

  expect(collector.push(pv(1, 5))).toBeNull();
  expect(collector.push(pv(2, 4))).toBeNull(); // older depth, ignored
  expect(collector.push(pv(2, 5))).toBeNull();
  const complete = collector.push(pv(3, 5));
  expect(complete).not.toBeNull();
  expect(complete!.map((item) => item.multipv)).toEqual([1, 2, 3]);
  expect(complete!.every((item) => item.depth === 5)).toBe(true);
  expect(collector.size).toBe(0);

  // A late depth-4 reply cannot corrupt the next depth-6 batch.
  expect(collector.push(pv(1, 4))).toBeNull();
  expect(collector.size).toBe(0);
  expect(collector.push(pv(1, 6))).toBeNull();
  expect(collector.push(pv(2, 6))).toBeNull();
  expect(collector.size).toBe(2); // incomplete: never emitted as definitive
  collector.reset();
  expect(collector.size).toBe(0);
  expect(collector.push(pv(1, 2))).toBeNull(); // reset allows a fresh depth
  expect(collector.size).toBe(1);
  for (let index = 0; index < 6; index++) {
    expect(collector.push(pv(1, 2))).toBeNull();
  }
  expect(collector.size).toBe(0); // bounded flood guard preserved
});

const MATE_FEN = "6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1";

test(
  "real Stockfish lines are exact, same-depth and from one healthy process",
  async () => {
    const chess = new Chess(MATE_FEN);
    chess.move({ from: "d1", to: "d8" });
    expect(chess.isCheckmate()).toBe(true); // verified mate-in-one position

    const location = findEngine();
    expect(location).not.toBeNull();
    if (!location) return;

    const engine = new UciEngine(location.path);
    const captured: string[] = [];
    engine.subscribe((line) => captured.push(line));
    const search = async (position: string): Promise<ReturnType<typeof collectAnalysis>> => {
      captured.length = 0;
      engine.send(position);
      await engine.request(
        "go depth 8 movetime 800",
        (line) => line.startsWith("bestmove "),
        25_000,
        "bestmove",
      );
      return collectAnalysis(captured, 3);
    };

    try {
      expect(
        await engine.request("uci", (line) => line === "uciok", 10_000, "uciok"),
      ).toBe("uciok");
      expect(
        await engine.request(
          "isready",
          (line) => line === "readyok",
          10_000,
          "readyok",
        ),
      ).toBe("readyok");
      engine.send("setoption name MultiPV value 3");
      await engine.request(
        "isready",
        (line) => line === "readyok",
        10_000,
        "readyok-after-options",
      );

      const positions = [
        "position startpos",
        "position fen r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4",
      ];
      for (const position of positions) {
        const snapshot = await search(position);
        expect(snapshot.lines.length).toBeGreaterThanOrEqual(3);
        expect(snapshot.lines.map((line) => line.multipv)).toEqual([1, 2, 3]);
        expect(new Set(snapshot.lines.map((line) => line.depth)).size).toBe(1);
        expect(
          snapshot.lines.every(
            (line) => line.exact === true && line.bound === undefined,
          ),
        ).toBe(true);
        expect(snapshot.bestmove).toBeTruthy();
        // The final bestmove may come from a depth that was cut off mid-batch;
        // it must still be the first move of a valid info line in this search.
        expect(
          captured.some((raw) => parseInfo(raw)?.pv[0] === snapshot.bestmove),
        ).toBe(true);
      }

      const forcedMate = await search(`position fen ${MATE_FEN}`);
      expect(forcedMate.lines.length).toBeGreaterThanOrEqual(1);
      expect(forcedMate.lines[0]!.score.kind).toBe("mate");
      expect(forcedMate.lines[0]!.score.value).toBeGreaterThan(0);
      expect(
        forcedMate.lines.every((line) => line.exact === true),
      ).toBe(true);

      // The same process is still responsive after three searches.
      expect(
        await engine.request(
          "isready",
          (line) => line === "readyok",
          10_000,
          "readyok-after-search",
        ),
      ).toBe("readyok");
    } finally {
      await engine.close();
    }
  },
  60_000,
);
