import { expect, test } from "bun:test";
import { findEngine } from "../src/engine/enginePath";
import { UciEngine } from "../src/engine/UciEngine";
import { collectAnalysis, parseBestmove, parseInfo } from "../src/engine/uciParser";

test("UCI parser extracts multipv, depth, score and pv", () => {
  const info = parseInfo(
    "info depth 12 seldepth 15 multipv 2 score cp -15 nodes 1234 pv d2d4 d7d5 c1f4",
  );
  expect(info).not.toBeNull();
  expect(info!.multipv).toBe(2);
  expect(info!.depth).toBe(12);
  expect(info!.score).toEqual({ kind: "cp", value: -15 });
  expect(info!.pv).toEqual(["d2d4", "d7d5", "c1f4"]);

  const mate = parseInfo("info depth 20 multipv 1 score mate 3 pv e2e4 e7e5 g1f3");
  expect(mate!.score).toEqual({ kind: "mate", value: 3 });
  expect(parseBestmove("bestmove e2e4 ponder e7e5")).toBe("e2e4");
  expect(parseInfo("info string useless")).toBeNull();

  const snapshot = collectAnalysis([
    "info depth 10 multipv 1 score cp 20 pv e2e4",
    "info depth 11 multipv 1 score cp 25 pv e2e4 e7e5",
    "info depth 11 multipv 2 score cp 10 pv d2d4",
    "info depth 11 multipv 3 score cp 5 pv g1f3",
    "bestmove e2e4",
  ]);
  expect(snapshot.bestmove).toBe("e2e4");
  expect(snapshot.lines.map((l) => l.multipv)).toEqual([1, 2, 3]);
  expect(snapshot.lines[0]!.depth).toBe(11);
});

test(
  "real Stockfish handshake and MultiPV=3 analysis",
  async () => {
    const location = findEngine();
    expect(location).not.toBeNull();
    if (!location) return;

    const engine = new UciEngine(location.path);
    const captured: string[] = [];
    engine.subscribe((line) => captured.push(line));

    try {
      expect(
        await engine.request("uci", (line) => line === "uciok", 10_000, "uciok"),
      ).toBe("uciok");
      expect(
        await engine.request("isready", (line) => line === "readyok", 10_000, "readyok"),
      ).toBe("readyok");

      engine.send("setoption name MultiPV value 3");
      engine.send("setoption name Threads value 2");
      engine.send("setoption name Hash value 64");
      engine.send("position startpos");

      captured.length = 0;
      await engine.request(
        "go movetime 1200",
        (line) => line.startsWith("bestmove "),
        20_000,
        "bestmove",
      );

      const snapshot = collectAnalysis(captured);
      expect(snapshot.bestmove).toBeTruthy();
      expect(snapshot.lines.length).toBeGreaterThanOrEqual(3);
      expect(snapshot.lines.map((l) => l.multipv).sort()).toEqual([1, 2, 3]);
      expect(snapshot.lines[0]!.pv.length).toBeGreaterThan(0);
    } finally {
      await engine.close();
    }
  },
  30_000,
);
