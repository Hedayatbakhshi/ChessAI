import { expect, test } from "bun:test";
import type { TauriBridge } from "../src/client/tauriBridge";
import { TauriAnalysisStore, TauriGameStore } from "../src/storage/tauriGameStorage";
import { gameSignature } from "../src/storage/gameStore";
import type { SaveGameInput } from "../src/storage/gameStore";
import type { StoredGameAnalysis } from "../src/shared/types";

/** In-memory stand-in for the Rust commands. */
function fakeStorage() {
  const documents = new Map<string, Map<string, string>>([
    ["games", new Map()],
    ["analysis", new Map()],
  ]);
  const calls: string[] = [];

  const bridge: TauriBridge = {
    invoke<T>(command: string, args?: Record<string, unknown>): Promise<T> {
      calls.push(command);
      const kind = String(args?.kind ?? "");
      const bucket = documents.get(kind);
      const id = String(args?.id ?? "");
      switch (command) {
        case "storage_write": {
          bucket?.set(id, String(args?.contents ?? ""));
          return Promise.resolve(undefined as T);
        }
        case "storage_read":
          return Promise.resolve((bucket?.get(id) ?? null) as T);
        case "storage_delete":
          return Promise.resolve(Boolean(bucket?.delete(id)) as T);
        case "storage_list":
          return Promise.resolve(Array.from(bucket?.values() ?? []) as T);
        default:
          return Promise.reject(new Error(`unexpected command ${command}`));
      }
    },
    listen: () => Promise.resolve(() => {}),
  };

  return { bridge, documents, calls };
}

const INPUT: SaveGameInput = {
  pgn: "1. e4 e5 2. Nf3",
  fen: "rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 1 2",
  startFen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
  white: "سفید",
  black: "سیاه",
  result: "*",
  moves: [{ uci: "e2e4" }, { uci: "e7e5" }, { uci: "g1f3" }],
  headers: {},
  playerColor: "w",
  boardOrientation: "w",
  clock: null,
  name: "بازی تست",
};

test("save persists a record and get returns it", async () => {
  const { bridge, documents } = fakeStorage();
  const store = new TauriGameStore(bridge);

  const result = await store.save(INPUT);
  expect(result.ok).toBe(true);
  if (!result.ok) return;

  expect(documents.get("games")!.size).toBe(1);
  const loaded = await store.get(result.game.id);
  expect(loaded?.pgn).toBe(INPUT.pgn);
  expect(loaded?.name).toBe("بازی تست");
});

test("duplicate saves are rejected with the existing id", async () => {
  const { bridge } = fakeStorage();
  const store = new TauriGameStore(bridge);

  const first = await store.save(INPUT);
  const second = await store.save(INPUT);

  expect(first.ok).toBe(true);
  expect(second.ok).toBe(false);
  if (first.ok && !second.ok) {
    expect(second.reason).toBe("duplicate");
    expect(second.existingId).toBe(first.game.id);
  }
});

test("update keeps id and createdAt, preserves an omitted name, reports unchanged", async () => {
  const { bridge } = fakeStorage();
  const store = new TauriGameStore(bridge);

  const created = await store.save(INPUT);
  if (!created.ok) throw new Error("save failed");
  const { id, createdAt } = created.game;

  const same = await store.update(id, { ...INPUT, name: undefined });
  expect(same.ok).toBe(true);
  if (same.ok) {
    expect(same.unchanged).toBe(true);
    expect(same.game.name).toBe("بازی تست");
  }

  const changed = await store.update(id, { ...INPUT, pgn: "1. d4" });
  expect(changed.ok).toBe(true);
  if (changed.ok) {
    expect(changed.unchanged).toBe(false);
    expect(changed.game.id).toBe(id);
    expect(changed.game.createdAt).toBe(createdAt);
    expect(changed.game.pgn).toBe("1. d4");
  }
});

test("conflict and invalid-name are reported, not thrown", async () => {
  const { bridge } = fakeStorage();
  const store = new TauriGameStore(bridge);

  const created = await store.save(INPUT);
  if (!created.ok) throw new Error("save failed");

  const conflict = await store.update(created.game.id, INPUT, {
    expectedUpdatedAt: "1999-01-01T00:00:00.000Z",
  });
  expect(conflict).toEqual({ ok: false, reason: "conflict" });

  const badName = await store.rename(created.game.id, "   ");
  expect(badName).toEqual({ ok: false, reason: "invalid-name" });
});

test("list sorts newest first and drops pgn while counting moves", async () => {
  const { bridge } = fakeStorage();
  const store = new TauriGameStore(bridge);

  const older = await store.save(INPUT);
  if (!older.ok) throw new Error("save failed");
  await new Promise((resolve) => setTimeout(resolve, 5));
  const newer = await store.save({ ...INPUT, pgn: "1. c4" });
  if (!newer.ok) throw new Error("save failed");

  const list = await store.list();
  expect(list).toHaveLength(2);
  expect(list[0]!.id).toBe(newer.game.id);
  expect(list[0]!.moveCount).toBe(3);
  expect("pgn" in list[0]!).toBe(false);
});

test("delete removes the file and reports a miss honestly", async () => {
  const { bridge, documents } = fakeStorage();
  const store = new TauriGameStore(bridge);

  const created = await store.save(INPUT);
  if (!created.ok) throw new Error("save failed");

  expect(await store.delete(created.game.id)).toBe(true);
  expect(documents.get("games")!.size).toBe(0);
  expect(await store.delete(created.game.id)).toBe(false);
});

test("webview signature matches the Bun store byte for byte", async () => {
  const { bridge } = fakeStorage();
  const store = new TauriGameStore(bridge);

  const result = await store.save(INPUT);
  if (!result.ok) throw new Error("save failed");

  // If these ever differ, every stored signature and every analysis mismatch
  // check would be wrong on one platform only.
  expect(result.game.signature).toBe(gameSignature(INPUT));
});

test("analysis store round-trips, clears and ignores junk ids", async () => {
  const { bridge } = fakeStorage();
  const store = new TauriAnalysisStore(bridge);

  const record = {
    gameId: "ce43ae12-f95b-44d7-8004-7bcba21ab598",
    pgn: "1. e4",
    signature: "abc",
    settings: { mode: "fast", depth: 8, movetime: 350, threads: 1, hash: 32 },
    result: {},
  } as unknown as StoredGameAnalysis;

  await store.save(record);
  expect((await store.get(record.gameId))?.gameId).toBe(record.gameId);

  expect(await store.get("../etc/passwd")).toBeNull();
  expect(await store.delete("../etc/passwd")).toBe(false);

  await store.clear();
  expect(await store.get(record.gameId)).toBeNull();
});
