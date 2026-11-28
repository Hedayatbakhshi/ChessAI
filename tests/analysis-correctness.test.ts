import { expect, test } from "bun:test";
import { mkdir, mkdtemp, rm } from "node:fs/promises";
import { join } from "node:path";
import { ChessGame, STANDARD_FEN } from "../src/chess";
import { settingsForMode } from "../src/classification/config";
import { FenCache } from "../src/classification/cache";
import {
  AnalysisService,
  type AnalyzeRequest,
  type AnalyzeResponse,
} from "../src/server/analysisService";
import { GameAnalysisService } from "../src/server/gameAnalysisService";
import {
  AnalysisMismatchError,
  AnalysisStore,
} from "../src/storage/analysisStore";
import type { StoredGameAnalysis } from "../src/shared/types";

const GAME_ID = "22222222-2222-4222-8222-222222222222";
const SIGNATURE = "b".repeat(64);

async function tempRoot(): Promise<{ root: string; cleanup: () => Promise<void> }> {
  await mkdir("data/analysis", { recursive: true });
  const root = await mkdtemp(join("data/analysis", ".test-correct-"));
  return { root, cleanup: () => rm(root, { recursive: true, force: true }) };
}

function canned(fen: string | null): AnalyzeResponse {
  return {
    ok: true,
    fen,
    bestmove: "e2e4",
    depth: 8,
    enginePath: "stub",
    engineVersion: "Stockfish 19",
    elapsedMs: 1,
    lines: [
      {
        multipv: 1,
        depth: 8,
        score: { kind: "cp", value: 0 },
        pv: ["e2e4"],
        raw: "info depth 8 score cp 0 pv e2e4",
      },
    ],
  };
}

function stubAnalysis(
  analyzeExact: (request: AnalyzeRequest) => Promise<AnalyzeResponse>,
): AnalysisService {
  return {
    engineVersion: async () => "Stockfish 19",
    analyzeExact,
    stop: async () => {},
  } as unknown as AnalysisService;
}

function pgnFrom(ucis: string[]): string {
  const game = new ChessGame();
  for (const uci of ucis) expect(game.playMove(uci).ok).toBe(true);
  return game.exportFullPgn();
}

async function waitFor(
  predicate: () => boolean,
  timeoutMs = 5000,
): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (predicate()) return;
    await Bun.sleep(10);
  }
  throw new Error("زمان انتظار تحلیل تمام شد.");
}

test("reading with different settings or signature never deletes stored analysis", async () => {
  const { root, cleanup } = await tempRoot();
  const store = new AnalysisStore(root);
  const service = new GameAnalysisService(
    stubAnalysis(async () => canned(null)),
    store,
  );
  try {
    const started = await service.start({
      pgn: pgnFrom(["e2e4"]),
      gameId: GAME_ID,
      gameSignature: SIGNATURE,
      mode: "fast",
    });
    expect(started.ok).toBe(true);
    await waitFor(() => service.status().done || !!service.status().error);
    const before = await store.get(GAME_ID);
    expect(before).not.toBeNull();
    expect(service.status().saved).toBe(true);

    let mismatch: AnalysisMismatchError | null = null;
    try {
      await service.loadForGame(GAME_ID, SIGNATURE, settingsForMode("deep"));
    } catch (error) {
      mismatch = error as AnalysisMismatchError;
    }
    expect(mismatch).toBeInstanceOf(AnalysisMismatchError);
    expect(mismatch?.reason).toBe("settings");
    // The read was side-effect free.
    expect(await store.get(GAME_ID)).toEqual(before);

    let signatureMismatch: AnalysisMismatchError | null = null;
    try {
      await service.loadForGame(GAME_ID, "c".repeat(64), settingsForMode("fast"));
    } catch (error) {
      signatureMismatch = error as AnalysisMismatchError;
    }
    expect(signatureMismatch?.reason).toBe("signature");
    expect(await store.get(GAME_ID)).toEqual(before);
  } finally {
    await cleanup();
  }
});

test("a failed save is reported as unsaved while the computation is done", async () => {
  const { root, cleanup } = await tempRoot();
  class FailingStore extends AnalysisStore {
    override async save(): Promise<StoredGameAnalysis> {
      throw new Error("disk full");
    }
  }
  const service = new GameAnalysisService(
    stubAnalysis(async () => canned(null)),
    new FailingStore(root),
  );
  try {
    const started = await service.start({
      pgn: pgnFrom(["e2e4"]),
      gameId: GAME_ID,
      gameSignature: SIGNATURE,
      mode: "fast",
    });
    expect(started.ok).toBe(true);
    await waitFor(() => service.status().done || !!service.status().error);
    const status = service.status();
    expect(status.done).toBe(true);
    expect(status.saved).toBe(false);
    expect(status.result).not.toBeNull();
    expect(status.error).toContain("ذخیره نشد");
  } finally {
    await cleanup();
  }
});

test("an invalid PGN never cancels an already active analysis job", async () => {
  const { root, cleanup } = await tempRoot();
  let release = (): void => {};
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  const service = new GameAnalysisService(
    stubAnalysis(async () => {
      await gate;
      return canned(null);
    }),
    new AnalysisStore(root),
  );
  try {
    const first = await service.start({
      pgn: pgnFrom(["e2e4", "e7e5"]),
      mode: "fast",
    });
    expect(first.ok).toBe(true);
    const jobId = service.status().jobId;
    expect(service.status().active).toBe(true);

    const bad = await service.start({ pgn: "not a valid pgn at all" });
    expect(bad.ok).toBe(false);
    const during = service.status();
    expect(during.active).toBe(true);
    expect(during.jobId).toBe(jobId);
    expect(during.cancelled).toBe(false);

    const empty = await service.start({ pgn: "" });
    expect(empty.ok).toBe(false);
    expect(service.status().active).toBe(true);

    release();
    await waitFor(() => service.status().done || !!service.status().error);
    expect(await service.stop()).toBe(false);
    const final = service.status();
    expect(final.saved).toBe(false);
    expect(final.result?.moves.length).toBe(2);
  } finally {
    release();
    await cleanup();
  }
});

test("game analysis sends the full UCI history to Stockfish", async () => {
  const { root, cleanup } = await tempRoot();
  const commands: string[] = [];
  const service = new GameAnalysisService(
    stubAnalysis(async (request) => {
      commands.push(request.positionCommand ?? "");
      return canned(request.fen ?? null);
    }),
    new AnalysisStore(root),
  );
  try {
    const started = await service.start({
      pgn: pgnFrom(["e2e4", "e7e5"]),
      mode: "fast",
    });
    expect(started.ok).toBe(true);
    await waitFor(() => service.status().done || !!service.status().error);
    expect(service.status().error).toBeNull();

    expect(commands[0]).toBe(`position fen ${STANDARD_FEN}`);
    expect(commands).toContain(`position fen ${STANDARD_FEN} moves e2e4`);
    expect(commands).toContain(
      `position fen ${STANDARD_FEN} moves e2e4 e7e5`,
    );
  } finally {
    await cleanup();
  }
});

test("each analysis job starts with an empty FEN cache", async () => {
  const { root, cleanup } = await tempRoot();
  class TrackingCache extends FenCache {
    clears = 0;
    override clear(): void {
      this.clears++;
      super.clear();
    }
  }
  const cache = new TrackingCache();
  const service = new GameAnalysisService(
    stubAnalysis(async () => canned(null)),
    new AnalysisStore(root),
    cache,
  );
  try {
    await service.start({ pgn: pgnFrom(["e2e4"]), mode: "fast" });
    await waitFor(() => service.status().done || !!service.status().error);
    expect(cache.clears).toBe(1);
    await service.start({ pgn: pgnFrom(["e2e4", "e7e5"]), mode: "fast" });
    await waitFor(() => service.status().done || !!service.status().error);
    expect(cache.clears).toBe(2);
  } finally {
    await cleanup();
  }
});

test("stop clears active, done, saved and result consistently", async () => {
  const { root, cleanup } = await tempRoot();
  let release = (): void => {};
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  const service = new GameAnalysisService(
    stubAnalysis(async () => {
      await gate;
      return canned(null);
    }),
    new AnalysisStore(root),
  );
  try {
    expect(
      (await service.start({ pgn: pgnFrom(["e2e4"]), mode: "fast" })).ok,
    ).toBe(true);
    expect(await service.stop()).toBe(true);
    const status = service.status();
    expect(status.active).toBe(false);
    expect(status.cancelled).toBe(true);
    expect(status.done).toBe(false);
    expect(status.saved).toBe(false);
    expect(status.result).toBeNull();
  } finally {
    release();
    await cleanup();
  }
});
