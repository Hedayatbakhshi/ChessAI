import type { TauriBridge } from "../client/tauriBridge";
import type { SavedGameRecord, SavedGameSummary, StoredGameAnalysis } from "../shared/types";
import { normalizeGameName } from "../shared/gameName";
import type { GameStorage, AnalysisStorage } from "./gameStorage";
import type {
  SaveGameInput,
  SaveGameResult,
  UpdateGameOptions,
  UpdateGameResult,
} from "./gameStore";
import { signaturePayload } from "./signaturePayload";
import { UPDATE_COMPARE_KEYS } from "./gameFields";
import { randomId } from "../shared/id";

/**
 * Webview implementations of the storage seams.
 *
 * The domain rules (duplicate detection, unchanged updates, conflict guards,
 * name normalisation) stay in TypeScript here — the same rules the Bun store
 * enforces — while Rust only reads and writes opaque JSON documents in the
 * platform app-data directory.
 *
 * Hashing uses WebCrypto instead of `node:crypto`; `signaturePayload` is shared
 * with the Bun store so both produce the same signature for the same game.
 */

const ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Kind = "games" | "analysis";

async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

function newId(): string {
  return randomId();
}

function parseRecord(contents: string): SavedGameRecord | null {
  try {
    const value = JSON.parse(contents) as SavedGameRecord;
    if (typeof value?.id !== "string" || typeof value?.pgn !== "string") return null;
    return value;
  } catch {
    return null;
  }
}

/** Single-file mutex mirroring GameStore: no check-then-write race. */
function createSerializer() {
  let tail: Promise<unknown> = Promise.resolve();
  return function serialize<T>(work: () => Promise<T>): Promise<T> {
    const result = tail.then(work, work);
    tail = result.then(
      () => undefined,
      () => undefined,
    );
    return result;
  };
}

export class TauriGameStore implements GameStorage {
  private readonly serialize = createSerializer();

  constructor(private readonly bridge: TauriBridge) {}

  private read(id: string): Promise<string | null> {
    return this.bridge.invoke<string | null>("storage_read", { kind: "games", id });
  }

  private write(id: string, record: SavedGameRecord): Promise<void> {
    const contents = JSON.stringify(record, null, 2);
    return this.bridge.invoke<void>("storage_write", { kind: "games", id, contents });
  }

  private async all(): Promise<SavedGameRecord[]> {
    const documents = await this.bridge.invoke<string[]>("storage_list", { kind: "games" });
    const games: SavedGameRecord[] = [];
    for (const contents of documents) {
      const record = parseRecord(contents);
      if (record) games.push(record);
    }
    return games;
  }

  async save(
    input: SaveGameInput,
    options: { allowDuplicate?: boolean } = {},
  ): Promise<SaveGameResult> {
    return this.serialize(async () => {
      const signature = await sha256Hex(signaturePayload(input));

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
        id: newId(),
        createdAt: now,
        updatedAt: now,
        signature,
      };
      await this.write(game.id, game);
      return { ok: true, game };
    });
  }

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

      const nextInput: SaveGameInput =
        input.name === undefined ? { ...input, name: existing.name } : input;

      const keys = UPDATE_COMPARE_KEYS as readonly (keyof SaveGameInput)[];
      const unchanged = keys.every(
        (key) =>
          JSON.stringify(existing[key] ?? null) === JSON.stringify(nextInput[key] ?? null),
      );
      if (unchanged) return { ok: true, game: existing, unchanged: true };

      const game: SavedGameRecord = {
        ...nextInput,
        id,
        createdAt: existing.createdAt,
        updatedAt: new Date().toISOString(),
        signature: await sha256Hex(signaturePayload(nextInput)),
      };
      await this.write(id, game);
      return { ok: true, game, unchanged: false };
    });
  }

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
      if (existing.name === clean) return { ok: true, game: existing, unchanged: true };

      const game: SavedGameRecord = {
        ...existing,
        name: clean,
        updatedAt: new Date().toISOString(),
      };
      await this.write(id, game);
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
    if (!ID_PATTERN.test(id)) return null;
    const contents = await this.read(id);
    return contents ? parseRecord(contents) : null;
  }

  async delete(id: string): Promise<boolean> {
    return this.serialize(async () => {
      if (!ID_PATTERN.test(id)) return false;
      return this.bridge.invoke<boolean>("storage_delete", { kind: "games", id });
    });
  }
}

export class TauriAnalysisStore implements AnalysisStorage {
  constructor(private readonly bridge: TauriBridge) {}

  async save(record: StoredGameAnalysis): Promise<StoredGameAnalysis> {
    if (!ID_PATTERN.test(record.gameId)) throw new Error("invalid game id");
    await this.bridge.invoke<void>("storage_write", {
      kind: "analysis",
      id: record.gameId,
      contents: JSON.stringify(record, null, 2),
    });
    return record;
  }

  async get(gameId: string): Promise<StoredGameAnalysis | null> {
    if (!ID_PATTERN.test(gameId)) return null;
    const contents = await this.bridge.invoke<string | null>("storage_read", {
      kind: "analysis",
      id: gameId,
    });
    if (!contents) return null;
    try {
      const value = JSON.parse(contents) as StoredGameAnalysis;
      return typeof value?.gameId === "string" ? value : null;
    } catch {
      return null;
    }
  }

  async delete(gameId: string): Promise<boolean> {
    if (!ID_PATTERN.test(gameId)) return false;
    return this.bridge.invoke<boolean>("storage_delete", { kind: "analysis", id: gameId });
  }

  async clear(): Promise<void> {
    const documents = await this.bridge.invoke<string[]>("storage_list", { kind: "analysis" });
    for (const contents of documents) {
      try {
        const value = JSON.parse(contents) as { gameId?: unknown };
        if (typeof value?.gameId === "string") {
          await this.bridge.invoke<boolean>("storage_delete", {
            kind: "analysis",
            id: value.gameId,
          });
        }
      } catch {
        // A damaged analysis is not a reason to abort the clear.
      }
    }
  }
}

/** Storage root as reported by Rust, for diagnostics. */
export function tauriStorageRoot(bridge: TauriBridge): Promise<string> {
  return bridge.invoke<string>("storage_root");
}
