/**
 * Premove helpers for engine play.
 *
 * A premove is queued while the opponent (Stockfish) is thinking. Targets are
 * computed from the board as it stands with the human to move: that is a
 * speculative view, so it is only used to guide the click. The queued move is
 * re-validated with chess.js against the real position once it is the human's
 * turn again, and discarded if the opponent's move made it illegal.
 */
import { Chess } from "chess.js";
import type { Side } from "../src/chess/types";

export type Premove = { from: string; to: string };

type RawMove = {
  from: string;
  to: string;
  promotion?: string;
};

/**
 * The same position with `side` to move and no en-passant target. Clearing the
 * en-passant square is required: the opponent has not made the double push
 * that a premove might otherwise try to answer.
 */
export function withSideToMove(fen: string, side: Side): string | null {
  const parts = fen.trim().split(/\s+/);
  if (parts.length < 4) return null;
  parts[1] = side;
  parts[3] = "-";
  const view = parts.join(" ");
  try {
    new Chess(view);
    return view;
  } catch {
    return null;
  }
}

function legalUcis(fen: string, from: string): string[] {
  try {
    const probe = new Chess(fen);
    // chess.js will list a piece's moves even on the opponent's turn; the
    // square must belong to the side that is actually to move.
    const piece = probe.get(from as never);
    if (!piece || piece.color !== probe.turn()) return [];
    const moves = probe.moves({
      square: from as never,
      verbose: true,
    }) as unknown as RawMove[];
    return moves.map((move) => `${move.from}${move.to}${move.promotion ?? ""}`);
  } catch {
    return [];
  }
}

/** Legal UCI moves from `from` once it is the human's turn. */
export function premoveMoves(fen: string, side: Side, from: string): string[] {
  const view = withSideToMove(fen, side);
  return view ? legalUcis(view, from) : [];
}

/**
 * Resolve a queued from/to pair in a position that already has the human to
 * move. Promotions default to a queen so a premove never opens a dialog while
 * the opponent is still thinking.
 */
export function premoveUci(
  fen: string,
  from: string,
  to: string,
): string | null {
  const matches = legalUcis(fen, from).filter(
    (uci) => uci.slice(0, 4) === `${from}${to}`,
  );
  if (matches.length === 0) return null;
  return (
    matches.find((uci) => uci.endsWith("q")) ??
    matches.find((uci) => uci.length === 4) ??
    matches[0]!
  );
}
