/**
 * Game-analysis counters and the documented accuracy formula.
 *
 * accuracy(side) = 100 * exp(-averageClampedLoss / 200)
 * A move with no losing evaluation contributes 0; mate losses are capped at
 * accuracyLossCap before averaging. If a side played no moves, accuracy is
 * 100 because no loss was observed.
 */
import type {
  GameAnalysisSummary,
  MoveAnalysis,
  MoveQuality,
  Side,
} from "../shared/types";
import { CLASSIFICATION_CONFIG } from "./config";

function count(moves: MoveAnalysis[], qualities: MoveQuality[]): number {
  const wanted = new Set(qualities);
  return moves.filter((move) => wanted.has(move.quality)).length;
}

function accuracyFor(moves: MoveAnalysis[], color: Side): number {
  const own = moves.filter((move) => move.color === color);
  if (own.length === 0) return 100;

  const total = own.reduce((sum, move) => {
    const loss = Number.isFinite(move.cpLoss)
      ? Math.max(0, move.cpLoss)
      : CLASSIFICATION_CONFIG.reportedLossCap;
    return sum + Math.min(CLASSIFICATION_CONFIG.accuracyLossCap, loss);
  }, 0);
  const average = total / own.length;
  const accuracy =
    100 * Math.exp(-average / CLASSIFICATION_CONFIG.accuracyScale);
  return Math.round(Math.max(0, Math.min(100, accuracy)) * 10) / 10;
}

export function summarizeMoves(moves: MoveAnalysis[]): GameAnalysisSummary {
  return {
    analyzedMoves: moves.length,
    bestOrExcellent: count(moves, ["brilliant", "best", "excellent"]),
    good: count(moves, ["good"]),
    inaccuracies: count(moves, ["inaccuracy"]),
    mistakes: count(moves, ["mistake"]),
    blunders: count(moves, ["blunder"]),
    missedWins: count(moves, ["missed-win"]),
    accuracyWhite: accuracyFor(moves, "w"),
    accuracyBlack: accuracyFor(moves, "b"),
  };
}
