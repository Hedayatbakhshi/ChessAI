/**
 * Target-colour focus for live and saved analysis (simplified final design).
 *
 * This module does NOT change the engine, the UCI options, chess rules, FEN,
 * PGN, saved games or the classification algorithm. It only interprets the
 * evaluations Stockfish already produced from the chosen colour's point of
 * view, so the UI can focus on that colour without inventing results.
 */
import { CLASSIFICATION_CONFIG } from "../classification/config";
import { playerValue, toWhiteScore } from "../classification/scoring";
import type { MoveAnalysis, MoveQuality, Score, Side, WhiteScore } from "./types";

export type FocusVerdict =
  | "winning"
  | "advantage"
  | "balanced"
  | "hard"
  | "lost"
  | "mate-for"
  | "mate-against";

const MISTAKE_QUALITIES = new Set<MoveQuality>([
  "inaccuracy",
  "mistake",
  "blunder",
  "missed-win",
]);

/** Convert a side-to-move score into White's point of view (existing helper). */
export function toFocusWhite(score: Score, sideToMove: Side): WhiteScore {
  return toWhiteScore(score, sideToMove);
}

/** Numeric evaluation from the chosen target colour's point of view. */
export function focusValue(
  score: Score,
  sideToMove: Side,
  targetColor: Side,
): number {
  return playerValue(toFocusWhite(score, sideToMove), targetColor);
}

/** Short Persian label for a score, interpreted for the target colour. */
export function focusScoreText(
  score: Score,
  sideToMove: Side,
  targetColor: Side,
): string {
  const value = focusValue(score, sideToMove, targetColor);
  if (score.kind === "mate") {
    const plies = Math.max(1, Math.abs(score.value));
    return value > 0
      ? `مات در ${plies} پلای — به نفع هدف`
      : `مات در ${plies} پلای — علیه هدف`;
  }
  return `${value > 0 ? "+" : ""}${(value / 100).toFixed(2)}`;
}

/**
 * Honest verdict from the target colour's perspective. "winning" is only
 * used for a real engine score at or above the existing win threshold.
 */
export function focusVerdict(
  score: Score,
  sideToMove: Side,
  targetColor: Side,
): FocusVerdict {
  if (score.kind === "mate") {
    return focusValue(score, sideToMove, targetColor) > 0
      ? "mate-for"
      : "mate-against";
  }
  const value = focusValue(score, sideToMove, targetColor);
  const { winCp, noWinCp } = CLASSIFICATION_CONFIG;
  if (value >= winCp) return "winning";
  if (value >= noWinCp) return "advantage";
  if (value <= -winCp) return "lost";
  if (value <= -noWinCp) return "hard";
  return "balanced";
}

/** Simple, non-promissory Persian explanation for a verdict. */
export function focusAdvice(verdict: FocusVerdict): string {
  switch (verdict) {
    case "winning":
      return "مسیر برنده طبق ارزیابی Stockfish";
    case "advantage":
      return "برتری نسبی؛ بهترین ادامهٔ موجود";
    case "balanced":
      return "موقعیت مساوی؛ حفظ تعادل و تلاش برای فرصت";
    case "hard":
      return "موقعیت دشوار؛ بهترین تلاش برای بازگشت";
    case "lost":
      return "با بازی بهینهٔ موتور، پیروزی یافت نشد";
    case "mate-for":
      return "مات به نفع رنگ هدف";
    case "mate-against":
      return "خطر مات؛ بهترین دفاع لازم است";
  }
}

/** Only mistakes made by the chosen colour count as focused mistakes. */
export function isTargetMistake(
  move: Pick<MoveAnalysis, "color" | "quality">,
  targetColor: Side,
): boolean {
  return move.color === targetColor && MISTAKE_QUALITIES.has(move.quality);
}

export function focusColorLabel(color: Side): string {
  return color === "w" ? "سفید" : "سیاه";
}
