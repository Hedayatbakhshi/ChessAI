import { expect, test } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { join } from "node:path";
import { ChessGame } from "../src/chess/game";
import { GameStore } from "../src/storage/gameStore";
import { payloadFromGame } from "../src/storage/pgn";
import type { SaveGameInput } from "../src/storage/gameStore";

async function tempStore(): Promise<{ store: GameStore; cleanup: () => Promise<void> }> {
  const root = await mkdtemp(join("data", "games", ".test-store-"));
  return {
    store: new GameStore(root),
    cleanup: () => rm(root, { recursive: true, force: true }),
  };
}

function draft(moves: string[], white: string, result = "1-0"): SaveGameInput {
  const game = new ChessGame();
  for (const move of moves) {
    const played = game.playMove(move);
    expect(played.ok).toBe(true);
  }
  const payload = payloadFromGame(game, { white, black: "سیاه", result }, true);
  return {
    white: payload.white,
    black: payload.black,
    result: payload.result,
    fen: payload.fen,
    startFen: payload.startFen,
    moves: payload.moves,
    pgn: payload.pgn,
    headers: payload.headers,
  };
}

test("save persists a game and a fresh store instance reloads it", async () => {
  const { store, cleanup } = await tempStore();
  try {
    const saved = await store.save(draft(["e2e4", "e7e5"], "آلیس"));
    expect(saved.ok).toBe(true);
    if (!saved.ok) throw new Error("save failed");

    expect(saved.game.id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
    );
    expect(Number.isNaN(Date.parse(saved.game.createdAt))).toBe(false);
    expect(saved.game.updatedAt).toBe(saved.game.createdAt);
    expect(saved.game.signature.length).toBe(64);

    // Simulate a program restart with a brand new store object.
    const restarted = new GameStore(store.root);
    const reloaded = await restarted.get(saved.game.id);
    expect(reloaded).not.toBeNull();
    expect(reloaded?.pgn).toBe(saved.game.pgn);
    expect(reloaded?.fen).toBe(saved.game.fen);
    expect(reloaded?.moves.map((move) => move.uci)).toEqual(["e2e4", "e7e5"]);
    expect(reloaded?.white).toBe("آلیس");
    expect(reloaded?.headers.Result).toBe("1-0");
  } finally {
    await cleanup();
  }
});

test("multiple independent games are listed with move counts", async () => {
  const { store, cleanup } = await tempStore();
  try {
    const first = await store.save(draft(["d2d4"], "سفید۱"));
    const second = await store.save(draft(["e2e4", "e7e5", "g1f3"], "سفید۲"));
    expect(first.ok).toBe(true);
    expect(second.ok).toBe(true);
    if (!first.ok || !second.ok) throw new Error("save failed");
    expect(first.game.id).not.toBe(second.game.id);

    const list = await store.list();
    expect(list.length).toBe(2);
    expect(list.map((item) => item.moveCount).sort()).toEqual([1, 3]);
    expect(list.map((item) => item.id)).toContain(first.game.id);
    expect(list.map((item) => item.id)).toContain(second.game.id);

    const one = await store.get(first.game.id);
    const two = await store.get(second.game.id);
    expect(one?.pgn).not.toBe(two?.pgn);
    expect(one?.fen).not.toBe(two?.fen);
  } finally {
    await cleanup();
  }
});

test("duplicate saves are rejected unless explicitly allowed", async () => {
  const { store, cleanup } = await tempStore();
  try {
    const input = draft(["e2e4"], "آلیس");
    const first = await store.save(input);
    expect(first.ok).toBe(true);
    if (!first.ok) throw new Error("save failed");

    const second = await store.save(input);
    expect(second.ok).toBe(false);
    if (second.ok) throw new Error("duplicate was saved");
    expect(second.reason).toBe("duplicate");
    expect(second.existingId).toBe(first.game.id);
    expect((await store.list()).length).toBe(1);

    const forced = await store.save(input, { allowDuplicate: true });
    expect(forced.ok).toBe(true);
    if (forced.ok) expect(forced.game.id).not.toBe(first.game.id);
    expect((await store.list()).length).toBe(2);
  } finally {
    await cleanup();
  }
});

test("delete removes only the requested game", async () => {
  const { store, cleanup } = await tempStore();
  try {
    const first = await store.save(draft(["e2e4"], "الف"));
    const second = await store.save(draft(["d2d4"], "ب"));
    if (!first.ok || !second.ok) throw new Error("save failed");

    expect(await store.delete(first.game.id)).toBe(true);
    expect(await store.get(first.game.id)).toBeNull();
    expect(await store.delete(first.game.id)).toBe(false);
    expect(await store.get(second.game.id)).not.toBeNull();
    expect((await store.list()).length).toBe(1);
  } finally {
    await cleanup();
  }
});

test("unsafe ids are rejected before touching the filesystem", async () => {
  const { store, cleanup } = await tempStore();
  try {
    expect(await store.get("../outside")).toBeNull();
    expect(await store.delete("../../etc/passwd")).toBe(false);
    expect((await store.list()).length).toBe(0);
  } finally {
    await cleanup();
  }
});
