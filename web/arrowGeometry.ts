/**
 * Board-space geometry for analysis/user arrows.
 *
 * Straight moves are one segment. Knight moves use an L-shaped path: travel
 * along the long axis first, then the short axis, like chess.com's knight
 * arrows. Coordinates are in the board's 0..800 SVG space.
 */
import type { Side } from "../src/chess/types";
import { BOARD_FILES, squareCenter } from "../src/shared/orientation";

export type ArrowGeometry = {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  /** Present only for knight arrows. */
  via?: { x: number; y: number };
};

export function isKnightVector(from: string, to: string): boolean {
  const fileDelta = Math.abs(
    BOARD_FILES.indexOf(to[0] ?? "a") - BOARD_FILES.indexOf(from[0] ?? "a"),
  );
  const rankDelta = Math.abs(Number(to[1]) - Number(from[1]));
  return (
    (fileDelta === 1 && rankDelta === 2) ||
    (fileDelta === 2 && rankDelta === 1)
  );
}

export function arrowGeometry(
  from: string,
  to: string,
  playerColor: Side,
  offset = 0,
): ArrowGeometry {
  const a = squareCenter(from, playerColor);
  const b = squareCenter(to, playerColor);
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const length = Math.hypot(dx, dy) || 1;
  const ox = (-dy / length) * offset;
  const oy = (dx / length) * offset;

  let via: { x: number; y: number } | undefined;
  if (isKnightVector(from, to)) {
    // Vertical-first when the rank displacement is the long axis.
    via =
      Math.abs(dy) > Math.abs(dx)
        ? { x: a.x, y: b.y }
        : { x: b.x, y: a.y };
  }

  return {
    x1: a.x + ox,
    y1: a.y + oy,
    x2: b.x + ox,
    y2: b.y + oy,
    ...(via ? { via: { x: via.x + ox, y: via.y + oy } } : {}),
  };
}
