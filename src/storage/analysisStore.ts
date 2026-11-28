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
import { settingsKey } from "../classification/config";
import type {
  GameAnalysisSettings,
  StoredGameAnalysis,
} from "../shared/types";
import type { AnalysisStorage } from "./gameStorage";

export const DEFAULT_ANALYSIS_DIR = join(
  import.meta.dir,
  "..",
  "..",
  "data",
  "analysis",
);

const ID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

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

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

function validSettings(value: unknown): value is GameAnalysisSettings {
  if (!isRecord(value)) return false;
  return (
    (value.mode === "fast" || value.mode === "deep") &&
    Number.isFinite(value.depth) &&
    Number.isFinite(value.movetime) &&
    Number.isFinite(value.threads) &&
    Number.isFinite(value.hash) &&
    typeof value.algorithmVersion === "string"
  );
}

/** Reject damaged or forged analysis files instead of showing them as real. */
export function isValidStoredAnalysis(value: unknown): value is StoredGameAnalysis {
  if (!isRecord(value)) return false;
  if (typeof value.gameId !== "string" || !ID_PATTERN.test(value.gameId)) return false;
  if (typeof value.gameSignature !== "string" || value.gameSignature.length !== 64) return false;
  if (typeof value.engineVersion !== "string" || !value.engineVersion) return false;
  if (!validSettings(value.settings)) return false;
  if (typeof value.createdAt !== "string" || Number.isNaN(Date.parse(value.createdAt))) return false;
  if (!Array.isArray(value.moves)) return false;

  const movesValid = value.moves.every((move, index) => {
    if (!isRecord(move)) return false;
    return (
      move.ply === index + 1 &&
      move.moveNumber === Math.floor(index / 2) + 1 &&
      Number.isFinite(move.moveNumber) &&
      (move.color === "w" || move.color === "b") &&
      typeof move.san === "string" &&
      typeof move.uci === "string" &&
      typeof move.beforeFen === "string" &&
      typeof move.afterFen === "string" &&
      isRecord(move.beforeWhite) &&
      isRecord(move.afterWhite) &&
      isRecord(move.bestWhite) &&
      Number.isFinite(move.cpLoss) &&
      typeof move.quality === "string" &&
      typeof move.explanation === "string" &&
      Number.isFinite(move.depth)
    );
  });
  if (!movesValid) return false;

  // A truncated result must never be loaded as a complete analysis.
  const scoresValid = value.moves.every((move) => {
    const scores = [move.beforeWhite, move.afterWhite, move.bestWhite];
    return scores.every(
      (score) =>
        isRecord(score) &&
        (score.kind === "cp" || score.kind === "mate") &&
        Number.isFinite(score.value),
    );
  });
  if (!scoresValid) return false;

  const summary = value.summary;
  return (
    isRecord(summary) &&
    summary.analyzedMoves === value.moves.length &&
    Number.isFinite(summary.accuracyWhite) &&
    Number.isFinite(summary.accuracyBlack)
  );
}

/** A newer stored result must not be overwritten by an older job. */
export class AnalysisConflictError extends Error {
  constructor() {
    super("تحلیل جدیدتر دیگری برای این بازی ذخیره شده است.");
    this.name = "AnalysisConflictError";
  }
}

export type AnalysisMismatchReason =
  | "signature"
  | "settings"
  | "engineVersion";

const MISMATCH_MESSAGES: Record<AnalysisMismatchReason, string> = {
  signature: "نتیجه تحلیل مربوط به محتوای دیگری از این بازی است.",
  settings: "نتیجه تحلیل با تنظیمات دیگری ایجاد شده است.",
  engineVersion: "نتیجه تحلیل با نسخه دیگری از موتور ایجاد شده است.",
};

/**
 * A mismatch is reported as data, never by deleting the stored file.
 * Reading an analysis must be side-effect free.
 */
export class AnalysisMismatchError extends Error {
  constructor(
    readonly reason: AnalysisMismatchReason,
    message: string = MISMATCH_MESSAGES[reason],
  ) {
    super(message);
    this.name = "AnalysisMismatchError";
  }
}

/** Which part of an analysis is out of date, or null when it is current. */
export function analysisMismatchReason(
  stored: StoredGameAnalysis,
  expectedSignature: string,
  expectedSettings: GameAnalysisSettings,
  expectedEngineVersion: string,
): AnalysisMismatchReason | null {
  if (stored.gameSignature !== expectedSignature) return "signature";
  if (settingsKey(stored.settings) !== settingsKey(expectedSettings)) return "settings";
  if (stored.engineVersion !== expectedEngineVersion) return "engineVersion";
  return null;
}

/** An analysis is only current for the exact game content and settings. */
export function analysisIsCurrent(
  stored: StoredGameAnalysis,
  expectedSignature: string,
  expectedSettings: GameAnalysisSettings,
  expectedEngineVersion: string,
): boolean {
  return (
    analysisMismatchReason(
      stored,
      expectedSignature,
      expectedSettings,
      expectedEngineVersion,
    ) === null
  );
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
