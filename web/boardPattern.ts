/**
 * Standard chessboard orientation, shared by the renderer and the tests.
 *
 * fileIndex: 0=a .. 7=h, rank: 1..8 (white at the bottom).
 * Required: a1 dark, b1 light, a2 light, b2 dark, a8 light, h8 dark.
 */
export function isLightSquare(fileIndex: number, rank: number): boolean {
  return (fileIndex + rank) % 2 === 0;
}

/** Deterministic, subtle per-square tint so the wood is not perfectly flat. */
export function grainClass(fileIndex: number, rank: number): string {
  return `grain-${(fileIndex * 3 + rank * 5) % 4}`;
}
