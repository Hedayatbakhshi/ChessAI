/**
 * Pure board view model. Decides which position is displayed and which
 * per-square markers the renderer should paint; it never touches the DOM.
 */
import { Chess, type ChessGame } from "../src/chess/browser";
import type { BoardPiece, BoardState, Side } from "../src/chess/browser";
import { coordinateFor, orderedSquares } from "../src/shared/orientation";
import { grainClass, isLightSquare } from "./boardPattern";

const FILES = "abcdefgh";

export function pieceAt(board: BoardState, square: string): BoardPiece | null {
  const file = FILES.indexOf(square[0] ?? "a");
  const rank = Number(square[1] ?? "1");
  return board[8 - rank]?.[file] ?? null;
}

/** The engine-preview position when one is active, otherwise the live board. */
export function displayBoard(source: ChessGame, previewFen: string | null): BoardState {
  if (!previewFen) return source.getBoard();
  const temp = new Chess(previewFen);
  return temp.board().map((row) =>
    row.map((piece) =>
      piece
        ? { square: piece.square, type: piece.type as BoardPiece["type"], color: piece.color as Side }
        : null,
    ),
  );
}

export function displayFen(source: ChessGame, previewFen: string | null): string {
  return previewFen ?? source.getFen();
}

export type BoardSquareView = {
  square: string;
  light: boolean;
  grain: string;
  piece: BoardPiece | null;
  selected: boolean;
  target: boolean;
  lastMove: boolean;
  check: boolean;
  coordinates: { file: string | null; rank: string | null };
};

export type BoardViewModelInput = {
  board: BoardState;
  playerColor: Side;
  selected: string | null;
  /** UCI moves; only the destination square is marked. */
  targets: readonly string[];
  /** A preview suppresses live-position markers that no longer apply. */
  preview: boolean;
  currentMove: { from: string; to: string } | null;
  inCheck: boolean;
  turn: Side;
};

function kingSquare(board: BoardState, side: Side): string | null {
  for (const row of board) {
    for (const piece of row) {
      if (piece?.type === "k" && piece.color === side) return piece.square;
    }
  }
  return null;
}

export function boardViewModel(input: BoardViewModelInput): BoardSquareView[] {
  const targetSquares = new Set(input.targets.map((move) => move.slice(2, 4)));
  const last = input.preview ? null : input.currentMove;
  const checkSquare = input.preview || !input.inCheck ? null : kingSquare(input.board, input.turn);

  return orderedSquares(input.playerColor).map((square) => {
    const fileIndex = FILES.indexOf(square[0] ?? "a");
    const rank = Number(square[1] ?? "1");
    return {
      square,
      light: isLightSquare(fileIndex, rank),
      grain: grainClass(fileIndex, rank),
      piece: pieceAt(input.board, square),
      selected: input.selected === square,
      target: targetSquares.has(square),
      lastMove: Boolean(last && (last.from === square || last.to === square)),
      check: checkSquare === square,
      // Ordered REAL squares; data-square stays the chess square, never a
      // screen position, so touch handling and FEN remain orientation-independent.
      coordinates: coordinateFor(square, input.playerColor),
    };
  });
}
