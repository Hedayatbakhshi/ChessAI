import { expect, test } from "bun:test";
import { mkdir, mkdtemp, rm } from "node:fs/promises";
import { join } from "node:path";
import { settingsForMode } from "../src/classification/config";
import { summarizeMoves } from "../src/classification/summary";
import {
  AnalysisStore,
  analysisIsCurrent,
  isValidStoredAnalysis,
} from "../src/storage/analysisStore";
import type { StoredGameAnalysis } from "../src/shared/types";

const GAME_ID = "11111111-1111-4111-8111-111111111111";
const SIGNATURE = "a".repeat(64);

async function tempRoot(): Promise<{ root: string; cleanup: () => Promise<void> }> {
  await mkdir("data", { recursive: true });
  await mkdir("data/analysis", { recursive: true });
  const root = await mkdtemp(join("data", "analysis", ".test-store-"));
  return { root, cleanup: () => rm(root, { recursive: true, force: true }) };
}

function record(overrides: Partial<StoredGameAnalysis> = {}): StoredGameAnalysis {
  const settings = settingsForMode("fast");
  const move = {
    ply: 1,
    moveNumber: 1,
    color: "w" as const,
    san: "e4",
    uci: "e2e4",
    beforeFen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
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
    engineVersion: "Stockfish 19",
    moves: [move],
    summary: summarizeMoves([move]),
    createdAt: new Date().toISOString(),
    ...overrides,
  };
}

test("analysis is saved, reloaded and deleted without touching game files", async () => {
  const { root, cleanup } = await tempRoot();
  try {
    const store = new AnalysisStore(root);
    const saved = record();
    await store.save(saved);

    const loaded = await store.get(GAME_ID);
    expect(loaded).toEqual(saved);
    expect(isValidStoredAnalysis(loaded)).toBe(true);

    expect(await store.delete(GAME_ID)).toBe(true);
    expect(await store.get(GAME_ID)).toBeNull();
    expect(await store.delete(GAME_ID)).toBe(false);
  } finally {
    await cleanup();
  }
});

test("damaged or forged analysis files are rejected on load", async () => {
  const { root, cleanup } = await tempRoot();
  try {
    const store = new AnalysisStore(root);
    expect(isValidStoredAnalysis({ gameId: GAME_ID })).toBe(false);

    const bad = { ...record(), gameSignature: "short", engineVersion: "" };
    expect(isValidStoredAnalysis(bad)).toBe(false);
    await Bun.write(
      join(root, `${GAME_ID}.json`),
      JSON.stringify(bad),
    );
    expect(await store.get(GAME_ID)).toBeNull();

    expect(await store.get("../outside")).toBeNull();
    expect(await store.delete("../../etc/passwd")).toBe(false);
  } finally {
    await cleanup();
  }
});

test("signature, settings and engine version invalidate stale analysis", () => {
  const stored = record();
  const settings = settingsForMode("fast");
  expect(
    analysisIsCurrent(stored, SIGNATURE, settings, "Stockfish 19"),
  ).toBe(true);
  expect(
    analysisIsCurrent(stored, "b".repeat(64), settings, "Stockfish 19"),
  ).toBe(false);
  expect(
    analysisIsCurrent(stored, SIGNATURE, settingsForMode("deep"), "Stockfish 19"),
  ).toBe(false);
  expect(
    analysisIsCurrent(stored, SIGNATURE, settings, "Stockfish 18"),
  ).toBe(false);
});
