import { expect, test } from "bun:test";
import { mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import { join } from "node:path";
import { ChessGame } from "../src/chess/game";
import { GameStore } from "../src/storage/gameStore";
import type { SaveGameInput } from "../src/storage/gameStore";
import { payloadFromGame } from "../src/storage/pgn";

async function tempStore(): Promise<{
  store: GameStore;
  root: string;
  cleanup: () => Promise<void>;
}> {
  const root = await mkdtemp(join("data", "games", ".test-concurrent-"));
  return {
    store: new GameStore(root),
    root,
    cleanup: () => rm(root, { recursive: true, force: true }),
  };
}

function draft(moves: string[], white: string): SaveGameInput {
  const game = new ChessGame();
  for (const uci of moves) expect(game.playMove(uci).ok).toBe(true);
  const payload = payloadFromGame(game, { white, black: "ب", result: "*" }, true);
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

test("two simultaneous saves of the same game create exactly one record", async () => {
  const { store, cleanup } = await tempStore();
  try {
    const input = draft(["e2e4", "e7e5"], "آلیس");
    const [first, second] = await Promise.all([
      store.save(input),
      store.save(input),
    ]);
    expect(Number(first.ok) + Number(second.ok)).toBe(1);
    const rejected = first.ok ? second : first;
    expect(rejected.ok).toBe(false);
    if (!rejected.ok) expect(rejected.reason).toBe("duplicate");
    expect((await store.list()).length).toBe(1);
  } finally {
    await cleanup();
  }
});

test("two concurrent puts with the same token: one wins, one conflicts", async () => {
  const { store, cleanup } = await tempStore();
  try {
    const created = await store.save(draft(["e2e4"], "آلیس"));
    if (!created.ok) throw new Error("save failed");
    const id = created.game.id;
    const token = created.game.updatedAt;
    const shorter = draft(["e2e4", "e7e5"], "آلیس");
    const longer = draft(["e2e4", "e7e5", "g1f3"], "آلیس");

    const [a, b] = await Promise.all([
      store.update(id, shorter, { expectedUpdatedAt: token }),
      store.update(id, longer, { expectedUpdatedAt: token }),
    ]);
    expect(Number(a.ok) + Number(b.ok)).toBe(1);
    const loser = a.ok ? b : a;
    expect(loser.ok).toBe(false);
    if (!loser.ok) expect(loser.reason).toBe("conflict");

    const final = await store.get(id);
    expect(final?.pgn).toBe(a.ok ? shorter.pgn : longer.pgn);
    expect(final?.updatedAt).not.toBe(token);
  } finally {
    await cleanup();
  }
});

test("a concurrent rename and put keep both the new name and new content", async () => {
  const { store, cleanup } = await tempStore();
  try {
    const created = await store.save(draft(["e2e4"], "آلیس"));
    if (!created.ok) throw new Error("save failed");
    const id = created.game.id;
    const put = draft(["e2e4", "e7e5"], "بوب"); // no name: store must preserve it

    const [updated, renamed] = await Promise.all([
      store.update(id, put),
      store.rename(id, "نام-جدید"),
    ]);
    expect(updated.ok).toBe(true);
    expect(renamed.ok).toBe(true);

    const final = await store.get(id);
    expect(final?.name).toBe("نام-جدید");
    expect(final?.pgn).toBe(put.pgn);
    expect(final?.white).toBe("بوب");
    expect((await store.list()).length).toBe(1);
  } finally {
    await cleanup();
  }
});

test("a save racing with a delete never leaves a partial or resurrected file", async () => {
  const { store, root, cleanup } = await tempStore();
  try {
    const created = await store.save(draft(["e2e4"], "آلیس"));
    if (!created.ok) throw new Error("save failed");
    const incoming = draft(["d2d4"], "بوب");
    const [deleted, saved] = await Promise.all([
      store.delete(created.game.id),
      store.save(incoming),
    ]);
    expect(deleted).toBe(true);
    if (!saved.ok) throw new Error("save failed");

    expect(await store.get(created.game.id)).toBeNull();
    const list = await store.list();
    expect(list.length).toBe(1);
    expect((await store.get(saved.game.id))?.pgn).toBe(incoming.pgn);

    const names = await readdir(root);
    expect(names.every((name) => name.endsWith(".json"))).toBe(true);
    for (const name of names) {
      const parsed = JSON.parse(await readFile(join(root, name), "utf8"));
      expect(typeof parsed.pgn).toBe("string");
      expect(typeof parsed.signature).toBe("string");
    }
  } finally {
    await cleanup();
  }
});

test("a failed write is reported and leaves no temporary file behind", async () => {
  const { root, cleanup } = await tempStore();
  try {
    const blocked = join(root, "not-a-directory");
    await Bun.write(blocked, "x");
    const failing = new GameStore(blocked);
    await expect(failing.save(draft(["e2e4"], "آلیس"))).rejects.toThrow();
    expect((await readdir(root)).every((name) => !name.startsWith(".tmp-"))).toBe(
      true,
    );
  } finally {
    await cleanup();
  }
});
