/**
 * Tunable thresholds for phase 4.2. No magic numbers in the classifier.
 *
 * Centipawn loss is computed from the mover's perspective:
 *   max(0, bestPlayerValue - actualPlayerValue)
 * Mate scores are mapped to a large comparable scale (MATE_BASE - plies).
 */
import type { AnalysisMode, GameAnalysisSettings } from "../shared/types";

export const ANALYSIS_ALGORITHM_VERSION = "4.2.0";

export const CLASSIFICATION_CONFIG = {
  /** loss < bestMax → best/excellent; < goodMax → good; etc. */
  thresholds: {
    bestMax: 5,
    excellentMax: 20,
    goodMax: 50,
    inaccuracyMax: 100,
    mistakeMax: 200,
  },
  /** Mate is compared with this large scale; smaller mate distance is better. */
  mateBase: 100_000,
  /** A win is mate-for-player or at least this many centipawns. */
  winCp: 300,
  /** A position is no longer winning for the player below this cp value. */
  noWinCp: 50,
  /** Below this value the "win" became a lost position, so prefer blunder. */
  missedWinAfterMinCp: -300,
  /** Only call a best move Brilliant with a clear swing and enough depth. */
  brilliant: {
    beforeMaxCp: 50,
    beforeMinCp: -300,
    afterMinCp: 150,
    minSwingCp: 200,
  },
  /** Accuracy = 100 * exp(-averageClampedLoss / accuracyScale). */
  accuracyScale: 200,
  /** Per-move clamp before averaging; mate losses use this cap. */
  accuracyLossCap: 1000,
  /** Loss reported to the UI is capped so mate scores stay readable. */
  reportedLossCap: 2000,
  /** Below this depth relative to the request, classification is uncertain. */
  depthTolerance: 2,
  /** Do not keep more than this many FEN cache entries in RAM. */
  fenCacheLimit: 256,
} as const;

export const ANALYSIS_MODES: Record<
  AnalysisMode,
  Omit<GameAnalysisSettings, "mode" | "algorithmVersion">
> = {
  fast: { depth: 8, movetime: 350, threads: 1, hash: 32 },
  deep: { depth: 14, movetime: 1200, threads: 2, hash: 64 },
};

export function settingsForMode(mode: unknown): GameAnalysisSettings {
  const key = mode === "deep" ? "deep" : "fast";
  return {
    mode: key,
    ...ANALYSIS_MODES[key],
    algorithmVersion: ANALYSIS_ALGORITHM_VERSION,
  };
}

export function settingsKey(settings: GameAnalysisSettings): string {
  return [
    settings.algorithmVersion,
    settings.depth,
    settings.movetime,
    settings.threads,
    settings.hash,
  ].join("|");
}
