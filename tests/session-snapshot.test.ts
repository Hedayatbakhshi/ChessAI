import { expect, test } from "bun:test";
import {
  SESSION_STORAGE_KEY,
  SESSION_VERSION,
  clearSessionSnapshot,
  decodeSessionSnapshot,
  readSessionSnapshot,
  writeSessionSnapshot,
  type SessionSnapshot,
  type SessionStorage,
} from "../web/sessionSnapshot";

class MemoryStorage implements SessionStorage {
  private readonly values = new Map<string, string>();

  getItem(key: string): string | null {
    return this.values.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    this.values.set(key, value);
  }

  removeItem(key: string): void {
    this.values.delete(key);
  }
}

function analysisSnapshot(): SessionSnapshot {
  return {
    version: SESSION_VERSION,
    mode: "analysis",
    pgn: "1. e4 e5 2. Nf3 Nc6 *",
    cursor: 3,
    activeGameId: null,
    playGameId: null,
    playEnabled: false,
    playerColor: "w",
    savedBoardOrientation: null,
    activeSideTab: "history",
    currentSavedName: null,
    whiteName: "White",
    blackName: "Black",
    result: "*",
    clock: {
      initialSeconds: 300,
      incrementSeconds: 2,
      whiteRemainingMs: 298_000,
      blackRemainingMs: 300_000,
      active: "b",
      winner: null,
      running: true,
      deadlineAt: 1_900_000_000_000,
    },
    clockPausedByUser: false,
    clockWinner: null,
    clockPausedBeforePlay: false,
    reviewReturn: null,
    play: null,
  };
}

test("a complete analysis session round-trips through storage", () => {
  const storage = new MemoryStorage();
  const snapshot = analysisSnapshot();

  expect(writeSessionSnapshot(storage, snapshot)).toBe(true);
  expect(storage.getItem(SESSION_STORAGE_KEY)).not.toBeNull();
  expect(readSessionSnapshot(storage)).toEqual(snapshot);
});

test("a review session keeps its identity, orientation and return point", () => {
  const snapshot: SessionSnapshot = {
    ...analysisSnapshot(),
    mode: "review",
    activeGameId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
    savedBoardOrientation: "b",
    clockPausedByUser: true,
    clock: { ...analysisSnapshot().clock!, running: false, deadlineAt: null },
    reviewReturn: {
      pgn: "1. d4 d5 *",
      color: "w",
      savedClock: {
        initialSeconds: 300,
        incrementSeconds: 0,
        whiteRemainingMs: 250_000,
        blackRemainingMs: 260_000,
        active: "b",
        winner: null,
      },
      paused: false,
      winner: null,
      white: "A",
      black: "B",
      result: "*",
    },
  };

  const decoded = decodeSessionSnapshot(JSON.parse(JSON.stringify(snapshot)) as unknown);
  expect(decoded).toEqual(snapshot);
});

test("a play session round-trips its mode, identity and strengths", () => {
  const snapshot: SessionSnapshot = {
    ...analysisSnapshot(),
    mode: "play",
    pgn: null,
    playGameId: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
    playEnabled: true,
    activeSideTab: "history",
    play: {
      pgn: "1. e4 c5 *",
      playGameId: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
      playMode: "ai",
      playHumanColor: "w",
      playPlayerLevel: 1200,
      playOpponentLevel: "max",
      resumeClock: null,
      resumeMoveCount: 2,
    },
  };

  const decoded = decodeSessionSnapshot(JSON.parse(JSON.stringify(snapshot)) as unknown);
  expect(decoded).toEqual(snapshot);
});

test("inconsistent mode, mission identity or version is rejected", () => {
  const base = analysisSnapshot();

  expect(decodeSessionSnapshot({ ...base, version: 2 })).toBeNull();
  expect(decodeSessionSnapshot({ ...base, mode: "review", activeGameId: null })).toBeNull();
  expect(decodeSessionSnapshot({ ...base, mode: "review", activeGameId: 42 })).toBeNull();
  expect(decodeSessionSnapshot({ ...base, mode: "play", play: null })).toBeNull();
  expect(
    decodeSessionSnapshot({ ...base, activeGameId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa" }),
  ).toBeNull();
  expect(decodeSessionSnapshot({ ...base, pgn: 42 })).toBeNull();
  expect(decodeSessionSnapshot("not a snapshot")).toBeNull();
});

test("a running clock without a deadline is restored paused", () => {
  const base = analysisSnapshot();
  const decoded = decodeSessionSnapshot({
    ...base,
    clock: { ...base.clock!, deadlineAt: null },
  });

  expect(decoded?.clock).toEqual({
    ...base.clock!,
    running: false,
    deadlineAt: null,
  });
});

test("unknown cosmetic fields fall back instead of discarding the game", () => {
  const decoded = decodeSessionSnapshot({
    ...analysisSnapshot(),
    activeSideTab: "unknown",
    playerColor: "black",
  });

  expect(decoded?.activeSideTab).toBe("analysis");
  expect(decoded?.playerColor).toBe("w");
});

test("unreadable storage and quota failures are non-fatal", () => {
  const broken = new MemoryStorage();
  broken.setItem(SESSION_STORAGE_KEY, "{not json");
  expect(readSessionSnapshot(broken)).toBeNull();

  const failing: SessionStorage = {
    getItem: () => null,
    setItem: () => {
      throw new Error("quota exceeded");
    },
    removeItem: () => {},
  };
  expect(writeSessionSnapshot(failing, analysisSnapshot())).toBe(false);
  expect(writeSessionSnapshot(null, analysisSnapshot())).toBe(false);
});

test("clearing the snapshot removes only the session document", () => {
  const storage = new MemoryStorage();
  storage.setItem("chessai.lang", "fa");
  writeSessionSnapshot(storage, analysisSnapshot());

  clearSessionSnapshot(storage);

  expect(storage.getItem(SESSION_STORAGE_KEY)).toBeNull();
  expect(storage.getItem("chessai.lang")).toBe("fa");
});
