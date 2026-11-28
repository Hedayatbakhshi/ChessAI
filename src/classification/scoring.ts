/**
 * Score normalization and centipawn-loss math.
 *
 * UCI scores are always from the side-to-move's point of view. Every value
 * stored in a game analysis is first converted to White's point of view,
 * then converted again to the mover's point of view only for loss checks.
 */
import type { Score, Side, WhiteScore } from "../shared/types";
import { CLASSIFICATION_CONFIG } from "./config";

export function toWhiteScore(score: Score, sideToMove: Side): WhiteScore {
  const sign = sideToMove === "w" ? 1 : -1;
  return { kind: score.kind, value: score.value * sign };
}

/**
 * Single comparable number. Positive always means White is better.
 * Mate distances use MATE_BASE - plies, so +M1 > +M3 and -M1 < -M3.
 */
export function comparableWhite(score: WhiteScore): number {
  if (score.kind === "cp") return score.value;
  const magnitude = CLASSIFICATION_CONFIG.mateBase - Math.abs(score.value);
  return score.value > 0 ? magnitude : -magnitude;
}

/** Value from the perspective of the player who made the move. */
export function playerValue(score: WhiteScore, color: Side): number {
  return comparableWhite(score) * (color === "w" ? 1 : -1);
}

/**
 * ONLY conversion point from a raw UCI score to one comparable number.
 *
 * UCI always reports scores from the side-to-move's point of view, so the
 * perspective flip happens exactly once here (`toWhiteScore`) and the result
 * is immediately expressed from that same mover's point of view
 * (`playerValue`). Positive/negative mate signs are preserved:
 *   +M1 > +M5 > cp, and -M1 < -M5 < cp.
 * The display score keeps its own sign; this number is for ranking only.
 */
export function comparableForSide(score: Score, sideToMove: Side): number {
  return playerValue(toWhiteScore(score, sideToMove), sideToMove);
}

/**
 * Loss of the player's advantage: best continuation before the move versus
 * the real position after the move. Never negative; clamped for reporting.
 */
export function centipawnLoss(
  bestWhite: WhiteScore,
  actualWhite: WhiteScore,
  color: Side,
): number {
  const best = playerValue(bestWhite, color);
  const actual = playerValue(actualWhite, color);
  const loss = Math.max(0, best - actual);
  if (!Number.isFinite(loss)) return CLASSIFICATION_CONFIG.reportedLossCap;
  return Math.min(CLASSIFICATION_CONFIG.reportedLossCap, Math.round(loss));
}

export function isWinningValue(value: number): boolean {
  return value >= CLASSIFICATION_CONFIG.winCp;
}

export function isNoLongerWinning(value: number): boolean {
  return value <= CLASSIFICATION_CONFIG.noWinCp;
}

export function sameMove(uci: string | null, expected: string | null): boolean {
  if (!uci || !expected) return false;
  const normalize = (move: string) => move.trim().toLowerCase();
  return normalize(uci) === normalize(expected);
}
