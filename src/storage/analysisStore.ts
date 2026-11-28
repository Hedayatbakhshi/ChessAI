/**
 * Durable per-game analysis results.
 *
 * Results live beside saved games in `data/analysis/<gameId>.json` and never
 * touch the saved game's PGN or move history. Writes are atomic, as in 4.1.
 */
import { randomBytes } from "node:crypto";
import { open } from "node:fs/promises";
import { mkdir, readdir, readFile, rename, unlink } from "node:fs/promises";
import { join } from "node:path";
import type { StoredGameAnalysis } from "../shared/types";
import type { AnalysisStorage } from "./gameStorage";
import {
  AnalysisConflictError,
  ID_PATTERN,
  isValidStoredAnalysis,
} from "./analysisRecord";

// Kept as re-exports so existing callers keep importing from this module.
export {
  AnalysisConflictError,
  AnalysisMismatchError,
  analysisIsCurrent,
  analysisMismatchReason,
  isValidStoredAnalysis,
} from "./analysisRecord";
export type { AnalysisMismatchReason } from "./analysisRecord";

export const DEFAULT_ANALYSIS_DIR = join(
  import.meta.dir,
  "..",
  "..",
  "data",
  "analysis",
);

function pathFor(root: string, gameId: string): string | null {
  if (typeof gameId !== "string" || !ID_PATTERN.test(gameId)) return null;
  return join(root, `${gameId}.json`);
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
    // Some Android filesystems do not permit syncing a directory handle.
  }
}

/** Bun/Node adapter for {@link AnalysisStorage}: atomic JSON per game. */
export class AnalysisStore implements AnalysisStorage {
  /** Serializes check-then-write so two jobs cannot overwrite each other. */
  private tail: Promise<unknown> = Promise.resolve();

  constructor(readonly root: string = DEFAULT_ANALYSIS_DIR) {}

  private serialize<T>(work: () => Promise<T>): Promise<T> {
    const result = this.tail.then(work, work);
    this.tail = result.then(
      () => undefined,
      () => undefined,
    );
    return result;
  }

  async save(record: StoredGameAnalysis): Promise<StoredGameAnalysis> {
    if (!isValidStoredAnalysis(record)) {
      throw new Error("نتیجه تحلیل نامعتبر است و ذخیره نشد.");
    }
    const destination = pathFor(this.root, record.gameId);
    if (!destination) throw new Error("شناسه بازی نامعتبر است.");
    return this.serialize(async () => {
      const existing = await this.get(record.gameId);
      if (existing && existing.createdAt > record.createdAt) {
        throw new AnalysisConflictError();
      }
      await mkdir(this.root, { recursive: true });

      const temp = join(
        this.root,
        `.tmp-${record.gameId}-${process.pid}-${randomBytes(4).toString("hex")}`,
      );
      try {
        await Bun.write(temp, `${JSON.stringify(record, null, 2)}\n`);
        await syncFile(temp);
        await rename(temp, destination);
        await syncDirectory(this.root);
        return record;
      } catch (error) {
        await unlink(temp).catch(() => undefined);
        throw error;
      }
    });
  }

  async get(gameId: string): Promise<StoredGameAnalysis | null> {
    const path = pathFor(this.root, gameId);
    if (!path) return null;
    try {
      const parsed: unknown = JSON.parse(await readFile(path, "utf8"));
      return isValidStoredAnalysis(parsed) ? parsed : null;
    } catch {
      return null;
    }
  }

  async delete(gameId: string): Promise<boolean> {
    return this.serialize(async () => {
      const path = pathFor(this.root, gameId);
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

  async clear(): Promise<void> {
    await mkdir(this.root, { recursive: true });
    for (const name of await readdir(this.root)) {
      if (/^[0-9a-f-]{36}\.json$/i.test(name)) {
        await unlink(join(this.root, name)).catch(() => undefined);
      }
    }
  }
}
