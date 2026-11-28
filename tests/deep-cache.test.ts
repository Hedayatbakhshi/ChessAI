import { expect, test } from "bun:test";
import { mkdir, mkdtemp, rm } from "node:fs/promises";
import { join } from "node:path";
import { ChessGame, STANDARD_FEN } from "../src/chess";
import { FenCache } from "../src/classification/cache";
import { settingsForMode } from "../src/classification/config";
import { GameAnalysisService } from "../src/server/gameAnalysisService";
import type { AnalysisService } from "../src/server/analysisService";
import {
  AnalysisConflictError,
  AnalysisMismatchError,
  AnalysisStore,
  isValidStoredAnalysis,
} from "../src/storage/analysisStore";
import { summarizeMoves } from "../src/classification/summary";
import type { StoredGameAnalysis } from "../src/shared/types";

const GAME_ID = "33333333-3333-4333-8333-333333333333";
const SIGNATURE = "d".repeat(64);
const VERSION = "Stockfish 19";

async function tempRoot(): Promise<{ root: string; cleanup: () => Promise<void> }> {
  await mkdir("data/analysis", { recursive: true });
  const root = await mkdtemp(join("data", "analysis", ".test-deep-cache-"));
  return { root, cleanup: () => rm(root, { recursive: true, force: true }) };
}

function stubAnalysis(): AnalysisService {
  return {
    engineVersion: async () => VERSION,
    analyzeExact: async (request: { fen?: string }) => ({
      ok: true as const,
      fen: request.fen ?? null,
      bestmove: "e2e4",
      depth: 8,
      lines: [
        {
          multipv: 1,
          depth: 8,
          score: { kind: "cp" as const, value: 10 },
          pv: ["e2e4"],
          raw: "info depth 8 score cp 10 pv e2e4",
          exact: true,
        },
      ],
      enginePath: "stub",
      engineVersion: VERSION,
      elapsedMs: 1,
    }),
    stop: async () => {},
  } as unknown as AnalysisService;
}

function pgnFrom(ucis: string[]): string {
  const game = new ChessGame();
  for (const uci of ucis) expect(game.playMove(uci).ok).toBe(true);
  return game.exportFullPgn();
}

async function waitFor(predicate: () => boolean, timeoutMs = 3000): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (predicate()) return;
    await Bun.sleep(5);
  }
  throw new Error("timeout waiting for game analysis");
}

function record(overrides: Partial<StoredGameAnalysis> = {}): StoredGameAnalysis {
  const settings = settingsForMode("deep");
  const move = {
    ply: 1,
    moveNumber: 1,
    color: "w" as const,
    san: "e4",
    uci: "e2e4",
    beforeFen: STANDARD_FEN,
    afterFen: "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1",
    beforeWhite: { kind: "cp" as const, value: 0 },
    afterWhite: { kind: "cp" as const, value: 12 },
    bestWhite: { kind: "cp" as const, value: 12 },
    bestMove: "e2e4",
    bestPv: ["e2e4"],
    cpLoss: 0,
    quality: "best" as const,
    uncertain: false,
    depth: settings.depth,
    elapsedMs: 120,
    explanation: "test",
    legalMoveCount: 20,
  };
  return {
    gameId: GAME_ID,
    gameSignature: SIGNATURE,
    settings,
    engineVersion: VERSION,
    moves: [move],
    summary: summarizeMoves([move]),
    createdAt: new Date().toISOString(),
    ...overrides,
  };
}

test("cached deep evaluation is bound to the game id and its content signature", () => {
  const cache = new FenCache();
  const settings = settingsForMode("deep");
  const value = {
    score: { kind: "cp" as const, value: 25 },
    bestmove: "e2e4",
    pv: ["e2e4"],
    depth: settings.depth,
    elapsedMs: 10,
  };
  const keyA = `${GAME_ID}\u0000sig-a`;
  const keyB = `${GAME_ID}\u0000sig-b`;
  const otherGame = `other\u0000sig-a`;

  cache.set(STANDARD_FEN, settings, VERSION, value, "", keyA);
  expect(cache.get(STANDARD_FEN, settings, VERSION, settings.depth, "", keyA)).not.toBeNull();
  expect(cache.get(STANDARD_FEN, settings, VERSION, settings.depth, "", keyB)).toBeNull();
  expect(cache.get(STANDARD_FEN, settings, VERSION, settings.depth, "", otherGame)).toBeNull();
  // The original entry is still usable after the rejected lookups.
  expect(cache.get(STANDARD_FEN, settings, VERSION, settings.depth, "", keyA)).not.toBeNull();
});

test("cache size stays capped across many deep positions", () => {
  const cache = new FenCache(4);
  const settings = settingsForMode("deep");
  const value = {
    score: { kind: "cp" as const, value: 1 },
    bestmove: "e2e4",
    pv: ["e2e4"],
    depth: settings.depth,
    elapsedMs: 1,
  };
  for (let i = 0; i < 400; i++) {
    cache.set(STANDARD_FEN, settings, VERSION, value, `history-${i}`, GAME_ID);
  }
  expect(cache.size).toBe(4);
});

test("deep analysis reloads in a fresh service with its stored mode and settings", async () => {
  const { root, cleanup } = await tempRoot();
  try {
    const store = new AnalysisStore(root);
    const service = new GameAnalysisService(stubAnalysis(), store);
    const started = await service.start({
      pgn: pgnFrom(["e2e4", "e7e5"]),
      gameId: GAME_ID,
      gameSignature: SIGNATURE,
      mode: "deep",
    });
    expect(started.ok).toBe(true);
    await waitFor(() => service.status().done || !!service.status().error);
    expect(service.status().saved).toBe(true);
    expect(service.status().error).toBeNull();

    // Simulate a reload: brand-new store object and service instance.
    const reloadedStore = new AnalysisStore(root);
    const stored = await reloadedStore.get(GAME_ID);
    expect(stored?.settings.mode).toBe("deep");
    expect(stored?.moves.length).toBe(2);

    const reloadedService = new GameAnalysisService(stubAnalysis(), reloadedStore);
    const loaded = await reloadedService.loadForGame(
      GAME_ID,
      SIGNATURE,
      settingsForMode("deep"),
    );
    expect(loaded.settings.mode).toBe("deep");
    expect(loaded.moves.map((move) => move.ply)).toEqual([1, 2]);
    await expect(
      reloadedService.loadForGame(GAME_ID, SIGNATURE, settingsForMode("fast")),
    ).rejects.toBeInstanceOf(AnalysisMismatchError);
    // A mismatch is read-only: the original file is still intact.
    expect(await reloadedStore.get(GAME_ID)).toEqual(stored);
  } finally {
    await cleanup();
  }
});

test("a game changed during analysis prevents the stale result from being saved", async () => {
  const { root, cleanup } = await tempRoot();
  try {
    const store = new AnalysisStore(root);
    const service = new GameAnalysisService(stubAnalysis(), store);
    service.setGameVerifier(async () => false);
    expect(
      (await service.start({
        pgn: pgnFrom(["e2e4"]),
        gameId: GAME_ID,
        gameSignature: SIGNATURE,
        mode: "deep",
      })).ok,
    ).toBe(true);
    await waitFor(() => service.status().done || !!service.status().error);
    const status = service.status();
    expect(status.done).toBe(true);
    expect(status.saved).toBe(false);
    expect(status.error).toContain("تغییر");
    expect(await store.get(GAME_ID)).toBeNull();
  } finally {
    await cleanup();
  }
});

test("cancelling a deep job clears its in-memory cache", async () => {
  const { root, cleanup } = await tempRoot();
  try {
    let calls = 0;
    let release = (): void => {};
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const gated = {
      engineVersion: async () => VERSION,
      analyzeExact: async () => {
        calls++;
        if (calls === 2) await gate;
        return {
          ok: true as const,
          fen: STANDARD_FEN,
          bestmove: "e2e4",
          depth: 8,
          lines: [
            {
              multipv: 1,
              depth: 8,
              score: { kind: "cp" as const, value: 5 },
              pv: ["e2e4"],
              raw: "info",
            },
          ],
          enginePath: "stub",
          engineVersion: VERSION,
          elapsedMs: 1,
        };
      },
      stop: async () => {},
    } as unknown as AnalysisService;
    const cache = new FenCache();
    const service = new GameAnalysisService(gated, new AnalysisStore(root), cache);
    try {
      expect(
        (await service.start({ pgn: pgnFrom(["e2e4"]), mode: "deep" })).ok,
      ).toBe(true);
      await waitFor(() => cache.size > 0);
      expect(await service.stop()).toBe(true);
      expect(cache.size).toBe(0);
      expect(service.status().cancelled).toBe(true);
    } finally {
      release();
    }
  } finally {
    await cleanup();
  }
});

test("incomplete or malformed analysis is rejected without deleting the file", async () => {
  const { root, cleanup } = await tempRoot();
  try {
    const store = new AnalysisStore(root);
    const valid = record();
    expect(isValidStoredAnalysis(valid)).toBe(true);
    expect(
      isValidStoredAnalysis({
        ...valid,
        summary: { ...valid.summary, analyzedMoves: 0 },
      }),
    ).toBe(false);
    expect(isValidStoredAnalysis({ ...valid, moves: [] })).toBe(false);
    expect(
      isValidStoredAnalysis({ ...valid, moves: [{ ...valid.moves[0]!, ply: 2 }] }),
    ).toBe(false);
    expect(
      isValidStoredAnalysis({
        ...valid,
        moves: [{ ...valid.moves[0]!, afterWhite: { kind: "mate" } }],
      }),
    ).toBe(false);

    const path = join(root, `${GAME_ID}.json`);
    await Bun.write(path, JSON.stringify({ ...valid, moves: [] }));
    expect(await store.get(GAME_ID)).toBeNull();
    expect(await Bun.file(path).exists()).toBe(true); // never deleted by a read
  } finally {
    await cleanup();
  }
});

test("an older analysis result cannot overwrite a newer one", async () => {
  const { root, cleanup } = await tempRoot();
  try {
    const store = new AnalysisStore(root);
    const newer = record({ createdAt: "2026-01-02T00:00:00.000Z" });
    const older = record({ createdAt: "2026-01-01T00:00:00.000Z" });
    await store.save(newer);
    await expect(store.save(older)).rejects.toBeInstanceOf(AnalysisConflictError);
    expect(await store.get(GAME_ID)).toEqual(newer);
  } finally {
    await cleanup();
  }
});
