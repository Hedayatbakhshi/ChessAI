/**
 * Pure visual-board orientation helpers (phase 4.3).
 *
 * These functions only map REAL chess squares to display positions. FEN, PGN,
 * SAN, UCI moves, Stockfish scores and the chess rules layer are never touched.
 * White orientation: a8 top-left → h1 bottom-right.
 * Black orientation: the same board rotated 180°: h1 top-left → a8 bottom-right.
 */
import type { Side } from "../chess/types";

export const BOARD_FILES = "abcdefgh";

/** Only an explicit "b" selects Black; every old/missing value stays "w". */
export function normalizePlayerColor(value: unknown): Side {
  return value === "b" ? "b" : "w";
}

/** Real square string at a visual grid index (0 = top-left, 63 = bottom-right). */
export function squareFromViewIndex(index: number, playerColor: Side): string {
  const safe = Number.isFinite(index) ? Math.max(0, Math.min(63, Math.floor(index))) : 0;
  const row = Math.floor(safe / 8);
  const column = safe % 8;
  const rank = playerColor === "w" ? 8 - row : row + 1;
  const file = BOARD_FILES[playerColor === "w" ? column : 7 - column] ?? "a";
  return `${file}${rank}`;
}

/** The 64 real squares in the order they are painted on screen. */
export function orderedSquares(playerColor: Side): string[] {
  return Array.from({ length: 64 }, (_, index) =>
    squareFromViewIndex(index, playerColor),
  );
}

/** SVG viewBox (0 0 800 800) centre of a square for the current orientation. */
export function squareCenter(square: string, playerColor: Side): { x: number; y: number } {
  const file = BOARD_FILES.indexOf(square[0] ?? "a");
  const rank = Number(square[1] ?? "1");
  const column = playerColor === "w" ? file : 7 - file;
  const row = playerColor === "w" ? 8 - rank : rank - 1;
  return { x: column * 100 + 50, y: row * 100 + 50 };
}

/** Coordinate labels belong to the bottom rank and the leftmost file. */
export function coordinateFor(
  square: string,
  playerColor: Side,
): { file: string | null; rank: string | null } {
  const file = square[0] ?? "";
  const rank = Number(square[1]);
  return {
    file: rank === (playerColor === "w" ? 1 : 8) ? file : null,
    rank: file === (playerColor === "w" ? "a" : "h") ? String(rank) : null,
  };
}

/** Restore a saved board orientation; old records fall back to display colour. */
export function boardOrientationFromRecord(record: {
  boardOrientation?: unknown;
  playerColor?: unknown;
}): Side {
  if (record.boardOrientation === "w" || record.boardOrientation === "b") {
    return record.boardOrientation;
  }
  return record.playerColor === "b" ? "b" : "w";
}

export function bottomSide(playerColor: Side): Side {
  return playerColor;
}

export function topSide(playerColor: Side): Side {
  return playerColor === "w" ? "b" : "w";
}
