/**
 * Small in-memory cache for repeated FENs during one game analysis.
 *
 * A cached line is only accepted when the FEN, settings and engine version
 * match and the measured depth is close enough to the requested depth.
 */
import { Chess } from "chess.js";
import type { GameAnalysisSettings, Score } from "../shared/types";
import { CLASSIFICATION_CONFIG, settingsKey } from "./config";

export type CachedEvaluation = {
  fen: string;
  /** Game id + content signature: entries never cross game versions. */
  gameKey: string;
  /** UCI move history; the same FEN can evaluate differently with repetition. */
  historyKey: string;
  settingsKey: string;
  engineVersion: string;
  score: Score;
  bestmove: string | null;
  pv: string[];
  depth: number;
  elapsedMs: number;
  createdAt: number;
};

function isValidFen(fen: string): boolean {
  try {
    new Chess(fen);
    return true;
  } catch {
    return false;
  }
}

function keyFor(
  fen: string,
  settings: GameAnalysisSettings,
  engineVersion: string,
  historyKey: string,
  gameKey: string,
): string {
  return `${engineVersion}\u0000${settingsKey(settings)}\u0000${gameKey}\u0000${historyKey}\u0000${fen}`;
}

export class FenCache {
  private readonly entries = new Map<string, CachedEvaluation>();

  constructor(
    private readonly limit: number = CLASSIFICATION_CONFIG.fenCacheLimit,
  ) {}

  get(
    fen: string,
    settings: GameAnalysisSettings,
    engineVersion: string,
    requestedDepth: number,
    historyKey = "",
    gameKey = "",
  ): CachedEvaluation | null {
    if (!isValidFen(fen)) return null;
    const key = keyFor(fen, settings, engineVersion, historyKey, gameKey);
    const entry = this.entries.get(key);
    if (!entry) return null;

    const usable =
      entry.fen === fen &&
      entry.gameKey === gameKey &&
      entry.historyKey === historyKey &&
      entry.settingsKey === settingsKey(settings) &&
      entry.engineVersion === engineVersion &&
      Number.isFinite(entry.depth) &&
      entry.depth >=
        requestedDepth - CLASSIFICATION_CONFIG.depthTolerance;

    if (!usable) {
      this.entries.delete(key);
      return null;
    }

    // Refresh insertion order for simple LRU eviction.
    this.entries.delete(key);
    this.entries.set(key, entry);
    return entry;
  }

  set(
    fen: string,
    settings: GameAnalysisSettings,
    engineVersion: string,
    value: Omit<
      CachedEvaluation,
      | "fen"
      | "gameKey"
      | "historyKey"
      | "settingsKey"
      | "engineVersion"
      | "createdAt"
    >,
    historyKey = "",
    gameKey = "",
  ): CachedEvaluation | null {
    if (!isValidFen(fen) || !Number.isFinite(value.depth)) return null;

    const entry: CachedEvaluation = {
      ...value,
      fen,
      gameKey,
      historyKey,
      settingsKey: settingsKey(settings),
      engineVersion,
      createdAt: Date.now(),
    };
    const key = keyFor(fen, settings, engineVersion, historyKey, gameKey);
    this.entries.delete(key);
    this.entries.set(key, entry);

    while (this.entries.size > this.limit) {
      const oldest = this.entries.keys().next();
      if (oldest.done) break;
      this.entries.delete(oldest.value);
    }
    return entry;
  }

  clear(): void {
    this.entries.clear();
  }

  get size(): number {
    return this.entries.size;
  }
}
