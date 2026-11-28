/**
 * Durable saved-game storage using plain JSON files in the project directory.
 *
 * Safety: each write goes to a unique temp file in the same directory, is
 * flushed with fsync, then atomically renamed over the destination. The
 * directory is flushed afterwards where the filesystem supports it.
 */
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { open } from "node:fs/promises";
import { mkdir, readdir, readFile, rename, unlink } from "node:fs/promises";
import { dirname, join } from "node:path";
import type { SavedGameRecord, SavedGameSummary } from "../shared/types";
import { normalizeGameName } from "../shared/gameName";
import type { GameStorage } from "./gameStorage";

export const DEFAULT_GAMES_DIR = join(import.meta.dir, "..", "..", "data", "games");

const ID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type SaveGameInput = Omit<
  SavedGameRecord,
  "id" | "createdAt" | "updatedAt" | "signature"
>;

export type SaveGameResult =
  | { ok: true; game: SavedGameRecord }
  | { ok: false; reason: "duplicate"; existingId: string };

export type UpdateGameOptions = {
  /** Optimistic guard from the client; a stale token is a controlled 409. */
  expectedUpdatedAt?: string | null;
};

export type UpdateGameResult =
  | { ok: true; game: SavedGameRecord; unchanged: boolean }
  | { ok: false; reason: "not-found" | "invalid-name" | "conflict" };

/** Content hash shared by saved games and their attached analyses. */
export function gameSignature(input: SaveGameInput): string {
  return createHash("sha256")
    .update(
      JSON.stringify({
        pgn: input.pgn,
        fen: input.fen,
        startFen: input.startFen,
        white: input.white,
        black: input.black,
        result: input.result,
        moves: input.moves.map((move) => move.uci),
      }),
    )
    .digest("hex");
}

async function syncFile(path: string): Promise<void> {
  const handle = await open(path, "r");
  try {
    await handle.sync();
  } finally {
    await handle.close();
  }
}

async function syncDirectory(path: string): Promise<void> {
  try {
    const handle = await open(path, "r");
    try {
      await handle.sync();
    } finally {
      await handle.close();
    }
  } catch {
    // Some Android filesystems do not allow syncing directory handles.
    // The file itself was already synced before the atomic rename.
  }
}

/** Bun/Node adapter for {@link GameStorage}: plain JSON files + atomic rename. */
export class GameStore implements GameStorage {
  /**
   * Single-process mutex. Every check-then-write (duplicate check, read of the
   * previous record, rename) runs inside one serialized tail, so two racing
   * requests cannot both pass the same check before either writes.
   */
  private tail: Promise<unknown> = Promise.resolve();

  constructor(readonly root: string = DEFAULT_GAMES_DIR) {}

  private serialize<T>(work: () => Promise<T>): Promise<T> {
    const result = this.tail.then(work, work);
    this.tail = result.then(
      () => undefined,
      () => undefined,
    );
    return result;
  }

  async save(
    input: SaveGameInput,
    options: { allowDuplicate?: boolean } = {},
  ): Promise<SaveGameResult> {
    return this.serialize(async () => {
      await mkdir(this.root, { recursive: true });
      const signature = gameSignature(input);

      if (!options.allowDuplicate) {
        for (const game of await this.all()) {
          if (game.signature === signature) {
            return { ok: false, reason: "duplicate", existingId: game.id };
          }
        }
      }

      const now = new Date().toISOString();
      const game: SavedGameRecord = {
        ...input,
        id: randomUUID(),
        createdAt: now,
        updatedAt: now,
        signature,
      };
      await this.writeAtomic(game);
      return { ok: true, game };
    });
  }

  /**
   * Replace an existing record with a continued game. The id and original
   * creation time are preserved; only the content hash follows the new PGN.
   */
  async update(
    id: string,
    input: SaveGameInput,
    options: UpdateGameOptions = {},
  ): Promise<UpdateGameResult> {
    return this.serialize(async () => {
      const existing = await this.get(id);
      if (!existing) return { ok: false, reason: "not-found" };
      if (
        options.expectedUpdatedAt !== undefined &&
        options.expectedUpdatedAt !== existing.updatedAt
      ) {
        return { ok: false, reason: "conflict" };
      }

      // A concurrent PATCH must not be silently lost by a PUT that omitted the
      // name. The authoritative value is read inside the same lock.
      const nextInput: SaveGameInput =
        input.name === undefined ? { ...input, name: existing.name } : input;

      const keys: Array<keyof SaveGameInput> = [
        "white", "black", "result", "fen", "startFen", "moves", "pgn", "headers",
        "playerColor", "boardOrientation", "clock", "name", "playMode", "playHumanColor",
        "playPlayerLevel", "playOpponentLevel",
      ];
      const unchanged = keys.every(
        (key) =>
          JSON.stringify(existing[key] ?? null) ===
          JSON.stringify(nextInput[key] ?? null),
      );
      if (unchanged) return { ok: true, game: existing, unchanged: true };

      const game: SavedGameRecord = {
        ...nextInput,
        id,
        createdAt: existing.createdAt,
        updatedAt: new Date().toISOString(),
        signature: gameSignature(nextInput),
      };
      await this.writeAtomic(game);
      return { ok: true, game, unchanged: false };
    });
  }

  /** Change only the display name; chess content and signature stay intact. */
  async rename(
    id: string,
    name: unknown,
    options: UpdateGameOptions = {},
  ): Promise<UpdateGameResult> {
    return this.serialize(async () => {
      const existing = await this.get(id);
      if (!existing) return { ok: false, reason: "not-found" };
      if (
        options.expectedUpdatedAt !== undefined &&
        options.expectedUpdatedAt !== existing.updatedAt
      ) {
        return { ok: false, reason: "conflict" };
      }
      const clean = normalizeGameName(name);
      if (!clean) return { ok: false, reason: "invalid-name" };
      if (existing.name === clean) {
        return { ok: true, game: existing, unchanged: true };
      }
      const game: SavedGameRecord = {
        ...existing,
        name: clean,
        updatedAt: new Date().toISOString(),
      };
      await this.writeAtomic(game);
      return { ok: true, game, unchanged: false };
    });
  }

  async list(): Promise<SavedGameSummary[]> {
    const games = await this.all();
    games.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return games.map((game) => {
      const { moves, pgn, ...summary } = game;
      return { ...summary, moveCount: moves.length };
    });
  }

  async get(id: string): Promise<SavedGameRecord | null> {
    const path = this.pathFor(id);
    if (!path) return null;
    try {
      return JSON.parse(await readFile(path, "utf8")) as SavedGameRecord;
    } catch {
      return null;
    }
  }

  async delete(id: string): Promise<boolean> {
    return this.serialize(async () => {
      const path = this.pathFor(id);
      if (!path) return false;
      try {
        await unlink(path);
        await syncDirectory(this.root);
        return true;
      } catch {
        return false;
      }
    });
  }

  private pathFor(id: string): string | null {
    if (typeof id !== "string" || !ID_PATTERN.test(id)) return null;
    return join(this.root, `${id}.json`);
  }

  private async writeAtomic(game: SavedGameRecord): Promise<void> {
    const destination = this.pathFor(game.id);
    if (!destination) throw new Error("شناسه بازی نامعتبر است.");

    const temp = join(
      this.root,
      `.tmp-${game.id}-${process.pid}-${randomBytes(4).toString("hex")}`,
    );
    try {
      await Bun.write(temp, `${JSON.stringify(game, null, 2)}\n`);
      await syncFile(temp);
      await rename(temp, destination);
      await syncDirectory(this.root);
    } catch (error) {
      await unlink(temp).catch(() => undefined);
      throw error;
    }
  }

  private async all(): Promise<SavedGameRecord[]> {
    await mkdir(this.root, { recursive: true });
    const names = await readdir(this.root);
    const games: SavedGameRecord[] = [];
    for (const name of names) {
      if (!/^[0-9a-f-]{36}\.json$/i.test(name)) continue;
      try {
        const record = JSON.parse(
          await readFile(join(this.root, name), "utf8"),
        ) as SavedGameRecord;
        if (typeof record.id === "string" && typeof record.pgn === "string") {
          games.push(record);
        }
      } catch {
        // A damaged single game must not break the whole saved-games list.
      }
    }
    return games;
  }
}
