/**
 * Pure arrow selection for the normal analysis panel.
 *
 * Rules: at most three arrows, one per top MultiPV line, first move only,
 * belonging to the side to move in the CURRENT position and legal there.
 * No continuation moves and no stale lines from a previous position.
 */
import { Chess } from "chess.js";
import type { PrincipalVariation } from "./types";

function uciOf(move: { from: string; to: string; promotion?: string }): string {
  return `${move.from}${move.to}${move.promotion ?? ""}`;
}

export function analysisArrowMoves(
  lines: readonly PrincipalVariation[],
  fen: string,
  analysedFen: string | null | undefined,
): string[] {
  // A response for a different position must never be drawn.
  if (!analysedFen || analysedFen !== fen) return [];

  let chess: Chess;
  try {
    chess = new Chess(fen);
  } catch {
    return [];
  }
  const legal = new Set(
    chess.moves({ verbose: true }).map((move) => uciOf(move)),
  );

  const result: string[] = [];
  for (const line of lines.slice(0, 3)) {
    const uci = line.pv[0];
    if (!uci || typeof uci !== "string") continue;
    if (!/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(uci)) continue;
    if (!legal.has(uci)) continue;
    if (!result.includes(uci)) result.push(uci);
    if (result.length === 3) break;
  }
  return result;
}
