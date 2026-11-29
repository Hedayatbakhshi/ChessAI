/** Pure row model for the history panel; no DOM and no Preact. */
import type { GameSnapshot } from "../src/chess/browser";
import type { GameAnalysisResult, MoveQuality } from "../src/shared/types";

export type MoveItemView = {
  ply: number;
  san: string;
  current: boolean;
  /** Quality of the analysed move at this ply, when a result is attached. */
  marker: MoveQuality | null;
};

export type MoveRowView = {
  moveNumber: string;
  white: MoveItemView | null;
  black: MoveItemView | null;
};

function moveItem(
  move: GameSnapshot["moves"][number] | undefined,
  ply: number,
  cursor: number,
  analysis: GameAnalysisResult | null,
): MoveItemView | null {
  if (!move) return null;
  return {
    ply,
    san: move.san,
    current: cursor === ply,
    marker: analysis?.moves[ply - 1]?.quality ?? null,
  };
}

export function moveListRows(
  moves: GameSnapshot["moves"],
  cursor: number,
  analysis: GameAnalysisResult | null,
): MoveRowView[] {
  const rows: MoveRowView[] = [];
  for (let i = 0; i < moves.length; i += 2) {
    rows.push({
      moveNumber: String(i / 2 + 1),
      white: moveItem(moves[i], i + 1, cursor, analysis),
      black: moveItem(moves[i + 1], i + 2, cursor, analysis),
    });
  }
  return rows;
}
