/**
 * Pure model for the game-review evaluation graph.
 *
 * Scores are stored from White's point of view. Centipawns are clamped to a
 * readable ±8 pawns; mate values pin to ±10 so a forced mate never disappears
 * off the chart. SVG coordinates use a 0..100 viewBox with vertical padding.
 */
import type { MoveAnalysis, WhiteScore } from "../src/shared/types";

const MAX_CP_PAWNS = 8;
const MATE_VALUE = 10;
const PAD = 6;

export type EvalGraphPoint = {
  ply: number;
  x: number;
  y: number;
  /** White-perspective pawns, clamped for display. */
  value: number;
};

export type EvalGraphModel = {
  points: EvalGraphPoint[];
  polyline: string;
  area: string;
  min: number;
  max: number;
};

export function evalToPawns(score: WhiteScore): number {
  if (score.kind === "mate") {
    return score.value === 0 ? 0 : Math.sign(score.value) * MATE_VALUE;
  }
  return Math.max(-MAX_CP_PAWNS, Math.min(MAX_CP_PAWNS, score.value / 100));
}

function yFor(value: number): number {
  return 100 - PAD - ((value + MATE_VALUE) / (MATE_VALUE * 2)) * (100 - PAD * 2);
}

export function buildEvalGraph(moves: MoveAnalysis[]): EvalGraphModel | null {
  if (moves.length === 0) return null;
  const values = [0, ...moves.map((move) => evalToPawns(move.afterWhite))];
  const points = values.map((value, index) => ({
    ply: index,
    x: (index / (values.length - 1)) * 100,
    y: yFor(value),
    value,
  }));
  const polyline = points
    .map((point) => `${point.x.toFixed(2)},${point.y.toFixed(2)}`)
    .join(" ");
  const baseline = yFor(0).toFixed(2);
  const area = [
    `M${points[0]!.x.toFixed(2)},${baseline}`,
    ...points.map((point) => `L${point.x.toFixed(2)},${point.y.toFixed(2)}`),
    `L${points[points.length - 1]!.x.toFixed(2)},${baseline}`,
    "Z",
  ].join(" ");
  return {
    points,
    polyline,
    area,
    min: Math.min(...values),
    max: Math.max(...values),
  };
}
