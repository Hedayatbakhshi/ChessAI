import { expect, test } from "bun:test";
import { mkdtemp, mkdir, rm } from "node:fs/promises";
import { join } from "node:path";
import { ChessGame, STANDARD_FEN } from "../src/chess";
import { settingsForMode } from "../src/classification/config";
import { centipawnLoss } from "../src/classification/scoring";
import { AnalysisService } from "../src/server/analysisService";
import { GameAnalysisService } from "../src/server/gameAnalysisService";
import { AnalysisStore } from "../src/storage/analysisStore";
import { GameStore, gameSignature } from "../src/storage/gameStore";
import { payloadFromGame } from "../src/storage/pgn";

const QUEEN_FEN = "3r1k2/8/8/8/3Q4/8/8/4K3 w - - 0 1";

async function tempDir(parent: string): Promise<{ root: string; cleanup: () => Promise<void> }> {
  await mkdir(parent, { recursive: true });
  const root = await mkdtemp(join(parent, ".test-"));
  return { root, cleanup: () => rm(root, { recursive: true, force: true }) };
}

function pgnFrom(ucis: string[], fen?: string): string {
  const game = fen ? new ChessGame(fen) : new ChessGame();
  for (const uci of ucis) {
    const result = game.playMove(uci);
    expect(result.ok).toBe(true);
  }
  return game.exportFullPgn();
}

/** Real engine tests need more than Bun's 5s default under Termux load. */
const slowTest = (name: string, fn: () => Promise<void>): void => {
  test(name, fn, 120_000);
};

async function waitFor(
  predicate: () => boolean,
  timeoutMs = 60_000,
): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (predicate()) return;
    await Bun.sleep(25);
  }
  throw new Error("زمان انتظار تحلیل تمام شد.");
}

slowTest("real engine best move is not classified as a mistake", async () => {
  const { root, cleanup } = await tempDir("data/analysis");
  const service = new AnalysisService();
  try {
    const probe = await service.analyzeExact({
      fen: QUEEN_FEN,
      depth: 8,
      movetime: 350,
      threads: 1,
      hash: 32,
    });
    expect(probe.ok).toBe(true);
    expect(probe.lines.length).toBe(1);
    expect(probe.bestmove).toBeTruthy();
    const best = probe.bestmove!;

    const analyzed = new GameAnalysisService(service, new AnalysisStore(root));
    const started = await analyzed.start({
      pgn: pgnFrom([best], QUEEN_FEN),
      mode: "fast",
    });
    expect(started.ok).toBe(true);
    await waitFor(() => {
      const status = analyzed.status();
      return status.done || !!status.error;
    });

    const status = analyzed.status();
    expect(status.error).toBeNull();
    expect(status.result).not.toBeNull();
    const move = status.result!.moves[0]!;
    expect(move.uci).toBe(best);
    expect(move.bestMove).toBe(best);
    expect(move.cpLoss).toBeLessThan(200);
    expect(["best", "excellent", "good"]).toContain(move.quality);
  } finally {
    await service.close();
    await cleanup();
  }
});

slowTest("a clear tactical blunder is detected by the real engine", async () => {
  const { root, cleanup } = await tempDir("data/analysis");
  const service = new AnalysisService();
  try {
    const analyzed = new GameAnalysisService(service, new AnalysisStore(root));
    const started = await analyzed.start({
      pgn: pgnFrom(["e1e2"], QUEEN_FEN),
      mode: "fast",
    });
    expect(started.ok).toBe(true);
    await waitFor(() => {
      const status = analyzed.status();
      return status.done || !!status.error;
    });

    const result = analyzed.status().result;
    expect(result).not.toBeNull();
    const move = result!.moves[0]!;
    expect(move.bestMove).toBeTruthy();
    expect(move.bestMove).not.toBe(move.uci);
    expect(move.cpLoss).toBeGreaterThanOrEqual(200);
    expect(move.quality).toBe("blunder");
  } finally {
    await service.close();
    await cleanup();
  }
});

slowTest("both colors, saved PGN integrity and analysis persistence", async () => {
  const games = await tempDir("data/games");
  const analyses = await tempDir("data/analysis");
  const service = new AnalysisService();
  try {
    const game = new ChessGame();
    for (const uci of ["e2e4", "e7e5", "g1f3", "b8c6"]) {
      expect(game.playMove(uci).ok).toBe(true);
    }
    const payload = payloadFromGame(game, {
      white: "آلیس",
      black: "بوب",
      result: "*",
    });
    const store = new GameStore(games.root);
    const saved = await store.save({
      white: payload.white,
      black: payload.black,
      result: payload.result,
      fen: payload.fen,
      startFen: payload.startFen,
      moves: payload.moves,
      pgn: payload.pgn,
      headers: payload.headers,
    });
    expect(saved.ok).toBe(true);
    if (!saved.ok) throw new Error("save failed");

    const signature = gameSignature(saved.game);
    const analyzed = new GameAnalysisService(
      service,
      new AnalysisStore(analyses.root),
    );
    const started = await analyzed.start({
      pgn: saved.game.pgn,
      gameId: saved.game.id,
      gameSignature: signature,
      mode: "fast",
    });
    expect(started.ok).toBe(true);
    await waitFor(() => {
      const status = analyzed.status();
      return status.done || !!status.error;
    });

    const result = analyzed.status().result;
    expect(result?.error).toBeUndefined();
    expect(result).not.toBeNull();
    expect(result!.moves.map((move) => move.color)).toEqual(["w", "b", "w", "b"]);
    for (const move of result!.moves) {
      expect(move.cpLoss).toBe(
        centipawnLoss(move.beforeWhite, move.afterWhite, move.color),
      );
      expect(move.bestWhite).toEqual(move.beforeWhite);
    }
    expect(Number.isFinite(result!.summary.accuracyWhite)).toBe(true);
    expect(Number.isFinite(result!.summary.accuracyBlack)).toBe(true);

    // The saved game is byte-for-byte unchanged after analysis.
    const reloaded = await new GameStore(games.root).get(saved.game.id);
    expect(reloaded?.pgn).toBe(saved.game.pgn);
    expect(reloaded?.moves).toEqual(saved.game.moves);

    const loaded = await analyzed.loadForGame(
      saved.game.id,
      signature,
      settingsForMode("fast"),
    );
    expect(loaded.moves.length).toBe(4);
    expect(loaded.settings).toEqual(settingsForMode("fast"));

    // Different settings invalidate the stored result.
    let rejected = false;
    try {
      await analyzed.loadForGame(
        saved.game.id,
        signature,
        settingsForMode("deep"),
      );
    } catch {
      rejected = true;
    }
    expect(rejected).toBe(true);
  } finally {
    await service.close();
    await games.cleanup();
    await analyses.cleanup();
  }
});

slowTest("stopping analysis leaves the shared engine queue usable", async () => {
  const { root, cleanup } = await tempDir("data/analysis");
  const service = new AnalysisService();
  try {
    const analyzed = new GameAnalysisService(service, new AnalysisStore(root));
    const first = await analyzed.start({
      pgn: pgnFrom([
        "e2e4",
        "e7e5",
        "g1f3",
        "b8c6",
        "f1c4",
        "a7a6",
      ]),
      mode: "fast",
      settings: { depth: 18, movetime: 3000 },
    });
    expect(first.ok).toBe(true);
    expect(analyzed.status().active).toBe(true);
    expect(await analyzed.stop()).toBe(true);
    expect(analyzed.status().active).toBe(false);
    expect(analyzed.status().cancelled).toBe(true);

    const second = await analyzed.start({
      pgn: pgnFrom(["e2e4", "e7e5"]),
      mode: "fast",
    });
    expect(second.ok).toBe(true);
    await waitFor(() => {
      const status = analyzed.status();
      return status.done || !!status.error;
    });

    const status = analyzed.status();
    expect(status.error).toBeNull();
    expect(status.result?.moves.length).toBe(2);

    // Live MultiPV=3 was restored, and a following exact search still gets 1 PV.
    const live = await service.analyze({ fen: STANDARD_FEN, movetime: 300 });
    expect(live.lines.length).toBeGreaterThanOrEqual(3);
    const exact = await service.analyzeExact({
      fen: STANDARD_FEN,
      depth: 6,
      movetime: 300,
      threads: 1,
      hash: 32,
    });
    expect(exact.lines.length).toBe(1);
  } finally {
    await service.close();
    await cleanup();
  }
});
