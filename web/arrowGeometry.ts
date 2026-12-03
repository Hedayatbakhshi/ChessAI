/**
 * Board-space geometry for analysis/user arrows.
 *
 * Arrows are a solid shaft plus a fixed-size triangular head, both in the
 * board's 0..800 SVG space (100 units per square). The tip stops just short of
 * the target centre so it reads as pointing at that square, and knight moves
 * are a hard L: one straight leg along the long axis, one along the short.
 */
import type { Side } from "../src/chess/types";
import { BOARD_FILES, squareCenter } from "../src/shared/orientation";

export type ArrowGeometry = {
  /** Raw source/target centres (offset applied); kept for callers and tests. */
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  /** Present only for knight arrows: the L corner the shaft turns around. */
  via?: { x: number; y: number };
  /** SVG path for the shaft, already shortened at both ends. */
  path: string;
  /** SVG polygon points for the arrowhead, tip first. */
  head: string;
  /** Arrowhead direction in degrees (0 = right, -90 = up). */
  angle: number;
};

/** Gap between the source centre and the start of the shaft. */
const TAIL_GAP = 10;
/** Gap between the target centre and the arrowhead tip. */
const TIP_GAP = 6;
/** Arrowhead length and half-width, in board units. */
const HEAD_LENGTH = 40;
const HEAD_HALF_WIDTH = 17;
type Point = { x: number; y: number };

function round(value: number): number {
  return Math.round(value * 100) / 100;
}

function at(point: Point): string {
  return `${round(point.x)},${round(point.y)}`;
}

/** Point `distance` units from `from` towards `to`. */
function pointFrom(from: Point, to: Point, distance: number): Point {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const length = Math.hypot(dx, dy) || 1;
  return {
    x: from.x + (dx / length) * distance,
    y: from.y + (dy / length) * distance,
  };
}

function headPolygon(tip: Point, ux: number, uy: number): string {
  const baseX = tip.x - ux * HEAD_LENGTH;
  const baseY = tip.y - uy * HEAD_LENGTH;
  const px = -uy * HEAD_HALF_WIDTH;
  const py = ux * HEAD_HALF_WIDTH;
  return [
    at(tip),
    at({ x: baseX + px, y: baseY + py }),
    at({ x: baseX - px, y: baseY - py }),
  ].join(" ");
}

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
  const a0 = squareCenter(from, playerColor);
  const b0 = squareCenter(to, playerColor);
  const dx = b0.x - a0.x;
  const dy = b0.y - a0.y;
  const length = Math.hypot(dx, dy) || 1;
  const ox = (-dy / length) * offset;
  const oy = (dx / length) * offset;

  const a = { x: a0.x + ox, y: a0.y + oy };
  const b = { x: b0.x + ox, y: b0.y + oy };

  let via: Point | undefined;
  if (isKnightVector(from, to)) {
    // Vertical-first when the rank displacement is the long axis.
    via = Math.abs(dy) > Math.abs(dx)
      ? { x: a.x, y: b.y }
      : { x: b.x, y: a.y };
  }

  // The last leg decides the head direction: the full line for a straight
  // move, the short leg for a knight.
  const finalFrom = via ?? a;
  const fdx = b.x - finalFrom.x;
  const fdy = b.y - finalFrom.y;
  const finalLength = Math.hypot(fdx, fdy) || 1;
  const ux = fdx / finalLength;
  const uy = fdy / finalLength;

  const tip = { x: b.x - ux * TIP_GAP, y: b.y - uy * TIP_GAP };
  const headBase = {
    x: tip.x - ux * HEAD_LENGTH,
    y: tip.y - uy * HEAD_LENGTH,
  };
  const tail = via ? pointFrom(a, via, TAIL_GAP) : pointFrom(a, b, TAIL_GAP);

  // A knight arrow is the L itself: long leg, hard corner, short leg.
  const path = via
    ? `M${at(tail)} L${at(via)} L${at(headBase)}`
    : `M${at(tail)} L${at(headBase)}`;

  return {
    x1: a.x,
    y1: a.y,
    x2: b.x,
    y2: b.y,
    ...(via ? { via } : {}),
    path,
    head: headPolygon(tip, ux, uy),
    angle: Math.round((Math.atan2(uy, ux) * 180) / Math.PI),
  };
}

/** Sideways spread between arrows that share a square and a line. */
const SPREAD_STEP = 12;

/**
 * Offsets only for arrows that can actually cover each other: same source
 * square and same direction. A lone arrow (or arrows fanning out from one
 * piece) stays exactly on the square centres; collinear ones are spread
 * symmetrically around the centre.
 */
export function spreadArrowOffsets(
  moves: readonly string[],
  playerColor: Side,
): number[] {
  const groups = new Map<string, number[]>();
  moves.forEach((uci, index) => {
    const from = uci.slice(0, 2);
    const to = uci.slice(2, 4);
    if (from.length !== 2 || to.length !== 2) return;
    const { angle } = arrowGeometry(from, to, playerColor);
    const key = `${from}:${angle}`;
    const list = groups.get(key);
    if (list) list.push(index);
    else groups.set(key, [index]);
  });

  const offsets = moves.map(() => 0);
  for (const list of groups.values()) {
    if (list.length < 2) continue;
    list.forEach((index, position) => {
      offsets[index] = (position - (list.length - 1) / 2) * SPREAD_STEP;
    });
  }
  return offsets;
}
