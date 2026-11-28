import { expect, test } from "bun:test";
import { ChessGame } from "../src/chess";
import { findEngine } from "../src/engine/enginePath";
import { UciEngine } from "../src/engine/UciEngine";
import { collectAnalysis } from "../src/engine/uciParser";

test(
  "Stockfish accepts the position exported by the chess rules layer",
  async () => {
    const location = findEngine();
    expect(location).not.toBeNull();
    if (!location) return;

    const game = new ChessGame();
    for (const move of ["e2e4", "e7e5", "g1f3", "b8c6", "f1b5"]) {
      expect(game.playMove(move).ok).toBe(true);
    }

    const position = game.getEnginePosition();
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
      engine.send(position.uciPositionCommand);

      captured.length = 0;
      await engine.request(
        "go movetime 800",
        (line) => line.startsWith("bestmove "),
        20_000,
        "bestmove",
      );

      const analysis = collectAnalysis(captured);
      expect(analysis.bestmove).toBeTruthy();
      expect(analysis.lines.length).toBeGreaterThanOrEqual(1);

      // The engine's move must be legal according to chess.js, not hand-made logic.
      expect(game.getLegalMoves()).toContain(analysis.bestmove!);
      expect(game.playMove(analysis.bestmove!).ok).toBe(true);
    } finally {
      await engine.close();
    }
  },
  30_000,
);
