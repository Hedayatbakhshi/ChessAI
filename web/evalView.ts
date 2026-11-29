/**
 * Pure evaluation-bar model: White-perspective percent and label for the
 * reviewed move, the live engine line, or the empty state.
 */
import type { Side } from "../src/chess/browser";
import type { WhiteScore } from "../src/shared/types";

export type EngineScore = { kind: "cp" | "mate"; value: number };

export type EvalView = {
  /** White's share of the bar, clamped to the visible 6–94% range. */
  percent: number;
  label: string;
};

export const EMPTY_EVAL: EvalView = { percent: 50, label: "—" };

export function whiteScoreText(score: WhiteScore): string {
  if (score.kind === "mate") {
    return score.value > 0
      ? `+M${Math.abs(score.value)}`
      : `-M${Math.abs(score.value)}`;
  }
  return `${score.value > 0 ? "+" : ""}${(score.value / 100).toFixed(2)}`;
}

export function whiteScorePercent(score: WhiteScore): number {
  if (score.kind === "mate") return score.value > 0 ? 94 : 6;
  return Math.max(6, Math.min(94, 50 + score.value * 0.035));
}

export function scoreText(
  score: EngineScore,
  sideToMove: Side,
): { white: string; plain: string } {
  if (score.kind === "mate") {
    const whiteMate = sideToMove === "w" ? score.value : -score.value;
    return {
      white: whiteMate > 0 ? `+M${whiteMate}` : `-M${Math.abs(whiteMate)}`,
      plain: `M${score.value}`,
    };
  }
  const whiteCp = sideToMove === "w" ? score.value : -score.value;
  const sign = whiteCp > 0 ? "+" : "";
  return {
    white: `${sign}${(whiteCp / 100).toFixed(2)}`,
    plain: `${score.value > 0 ? "+" : ""}${(score.value / 100).toFixed(2)}`,
  };
}

export function evalPercent(score: EngineScore | undefined, sideToMove: Side): number {
  if (!score) return 50;
  if (score.kind === "mate") {
    const whiteMate = sideToMove === "w" ? score.value : -score.value;
    return whiteMate > 0 ? 94 : 6;
  }
  const whiteCp = sideToMove === "w" ? score.value : -score.value;
  return Math.max(6, Math.min(94, 50 + whiteCp * 0.035));
}

/** A stored analysis carries a White-perspective score already. */
export function reviewedEvalView(score: WhiteScore): EvalView {
  return { percent: whiteScorePercent(score), label: whiteScoreText(score) };
}

/** A live engine line is from the side to move; convert to White's view. */
export function engineEvalView(score: EngineScore, sideToMove: Side): EvalView {
  return {
    percent: evalPercent(score, sideToMove),
    label: scoreText(score, sideToMove).white,
  };
}
