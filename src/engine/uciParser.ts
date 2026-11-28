import type {
  AnalysisSnapshot,
  PrincipalVariation,
  Score,
} from "../shared/types";

function tokenAfter(tokens: string[], key: string): string | undefined {
  const i = tokens.indexOf(key);
  return i >= 0 ? tokens[i + 1] : undefined;
}

/** Parse one UCI `info` line that carries a principal variation. */
export function parseInfo(line: string): PrincipalVariation | null {
  if (!line.startsWith("info ")) return null;

  const tokens = line.split(/\s+/);
  const depth = Number(tokenAfter(tokens, "depth"));
  const multipvRaw = tokenAfter(tokens, "multipv") ?? "1";
  const multipv = Number(multipvRaw);

  const scoreIndex = tokens.indexOf("score");
  const scoreKind = scoreIndex >= 0 ? tokens[scoreIndex + 1] : undefined;
  const scoreValue = Number(scoreIndex >= 0 ? tokens[scoreIndex + 2] : NaN);

  let score: Score | null = null;
  if (scoreKind === "cp" && Number.isFinite(scoreValue)) {
    score = { kind: "cp", value: scoreValue };
  } else if (scoreKind === "mate" && Number.isFinite(scoreValue)) {
    score = { kind: "mate", value: scoreValue };
  }

  const pvIndex = tokens.indexOf("pv");
  const pv = pvIndex >= 0 ? tokens.slice(pvIndex + 1) : [];

  if (
    !Number.isInteger(depth) ||
    depth < 1 ||
    !Number.isInteger(multipv) ||
    !score ||
    pv.length === 0
  ) {
    return null;
  }

  // UCI lowerbound/upperbound are inequalities ("at least" / "at most"),
  // never exact scores. Preserve the marker so no consumer can silently rank
  // them as definitive values. Lines without a bound keep their exact shape.
  const lower = tokens.includes("lowerbound");
  const upper = tokens.includes("upperbound");
  const bound = lower ? "lower" : upper ? "upper" : undefined;

  return {
    multipv,
    depth,
    score,
    pv,
    raw: line,
    exact: bound === undefined,
    ...(bound ? { bound } : {}),
  };
}

/** Parse the final `bestmove` line. */
export function parseBestmove(line: string): string | null {
  if (!line.startsWith("bestmove ")) return null;
  return line.split(/\s+/)[1] ?? null;
}

/**
 * Reduce raw engine output to one coherent, definitive MultiPV batch.
 *
 * P1-08 policy:
 *  - lowerbound/upperbound lines are never accepted as scores;
 *  - only exact lines are stored, grouped by their own depth;
 *  - the newest line for a (depth, multipv) pair wins;
 *  - only the deepest COMPLETE set of `expected` indices is returned;
 *  - an incomplete set is never filled from an older depth and is never
 *    shown as definitive, so no partial result is returned at all.
 * Nothing here waits or loops: a bounded search simply yields fewer lines.
 */
export function collectAnalysis(
  lines: string[],
  expected = 3,
): AnalysisSnapshot {
  const byDepth = new Map<number, Map<number, PrincipalVariation>>();
  let bestmove: string | null = null;
  let infoLineCount = 0;

  for (const raw of lines) {
    const line = parseInfo(raw);
    if (line) {
      infoLineCount++;
      // AnalysisSnapshot keeps at most three MultiPV lines.
      if (!(line.multipv >= 1 && line.multipv <= 3)) continue;
      if (line.exact !== false && line.bound === undefined) {
        let byIndex = byDepth.get(line.depth);
        if (!byIndex) {
          byIndex = new Map<number, PrincipalVariation>();
          byDepth.set(line.depth, byIndex);
        }
        byIndex.set(line.multipv, line); // newest line at this depth/index wins
      }
    }

    const move = parseBestmove(raw);
    if (move) bestmove = move;
  }

  const count = Number.isInteger(expected) && expected >= 1 ? expected : 3;
  const depths = [...byDepth.keys()].sort((a, b) => b - a);
  let chosen: PrincipalVariation[] = [];

  for (const depth of depths) {
    const byIndex = byDepth.get(depth)!;
    const batch: PrincipalVariation[] = [];
    for (let index = 1; index <= count; index++) {
      const item = byIndex.get(index);
      if (!item) break;
      batch.push(item);
    }
    if (batch.length === count) {
      chosen = batch; // all indices exist at THIS depth, in index order
      break;
    }
  }

  return { lines: chosen, bestmove, infoLineCount };
}
