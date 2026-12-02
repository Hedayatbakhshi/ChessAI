/**
 * Strength policy for the separate play mode (final approved design).
 *
 * Stockfish always searches at full power. Strength is created only by
 * choosing among the moves Stockfish already analysed. No UCI strength option,
 * depth cap, movetime cap or thread restriction is used here.
 */
import { CLASSIFICATION_CONFIG } from "../classification/config";
import { comparableForSide } from "../classification/scoring";
import type { PlayLevel, Score, Side } from "./types";

export type { PlayLevel };

export const PLAY_LEVEL_MIN = 400;
export const PLAY_LEVEL_MAX = 3150;
export const PLAY_LEVEL_STEP = 50;
export const PLAY_MULTIPV = 16;
export const PLAY_LEVELS: readonly number[] = Array.from(
  { length: (PLAY_LEVEL_MAX - PLAY_LEVEL_MIN) / PLAY_LEVEL_STEP + 1 },
  (_, index) => PLAY_LEVEL_MIN + index * PLAY_LEVEL_STEP,
);

export type PlayCandidate = {
  uci: string;
  score: Score;
  pv: string[];
  multipv: number;
};

export type RankedCandidate = PlayCandidate & {
  value: number;
  weight: number;
};

export type PlaySelection = {
  chosen: string;
  ranked: RankedCandidate[];
  /** Top three moves in the exact order used for the green/yellow/blue arrows. */
  arrows: string[];
  /** Actual probability of the engine's best move under this policy. */
  pBestActual: number;
  temperature: number | null;
};

export function isPlayLevel(value: unknown): value is PlayLevel {
  return (
    value === "max" ||
    (typeof value === "number" &&
      Number.isInteger(value) &&
      value >= PLAY_LEVEL_MIN &&
      value <= PLAY_LEVEL_MAX &&
      (value - PLAY_LEVEL_MIN) % PLAY_LEVEL_STEP === 0)
  );
}

/** Design target, never presented as an official or guaranteed Elo. */
export function targetProbability(level: number): number {
  return 0.08 + 0.90 / (1 + 10 ** ((1800 - level) / 500));
}

/** Rescale the target into [1/N, 1] so fewer candidates cannot break it. */
export function normalizedTarget(level: number, candidateCount = PLAY_MULTIPV): number {
  const n = Math.max(2, candidateCount);
  const uniform = 1 / n;
  const canonicalUniform = 1 / PLAY_MULTIPV;
  const q = Math.max(
    0,
    Math.min(1, (targetProbability(level) - canonicalUniform) / (1 - canonicalUniform)),
  );
  return uniform + q * (1 - uniform);
}

function probabilityOfBest(deltas: number[], temperature: number): number {
  let total = 0;
  for (const delta of deltas) total += Math.exp(-delta / temperature);
  return 1 / total;
}

function solveTemperatureForDeltas(deltas: number[], wanted: number): number {
  let low = 0.01;
  let high = 100_000;
  for (let iteration = 0; iteration < 200; iteration++) {
    const middle = (low + high) / 2;
    if (probabilityOfBest(deltas, middle) > wanted) low = middle;
    else high = middle;
  }
  return Math.sqrt(low * high);
}

function canonicalProbability(temperature: number): number {
  const deltas = Array.from({ length: PLAY_MULTIPV }, (_, index) => 25 * index);
  return probabilityOfBest(deltas, temperature);
}

/** Solve T so the canonical candidate set matches the level's target. */
export function solveTemperature(level: number): number {
  const wanted = normalizedTarget(level);
  let low = 0.01;
  let high = 100_000;
  for (let iteration = 0; iteration < 200; iteration++) {
    const middle = (low + high) / 2;
    if (canonicalProbability(middle) > wanted) low = middle;
    else high = middle;
  }
  return Math.sqrt(low * high);
}

/**
 * Convert a real UCI score into one comparable number from the mover's view.
 * Mate scores keep their MATE_BASE scale; they are never treated as centipawns.
 */
export function candidateValue(score: Score, sideToMove: Side): number {
  return comparableForSide(score, sideToMove);
}

function isPlayCandidate(candidate: PlayCandidate): boolean {
  return (
    typeof candidate.uci === "string" &&
    /^[a-h][1-8][a-h][1-8][qrbn]?$/.test(candidate.uci) &&
    Array.isArray(candidate.pv) &&
    candidate.pv.length > 0 &&
    Number.isFinite(candidateValue(candidate.score, "w")) &&
    Number.isInteger(candidate.multipv)
  );
}

/**
 * Rank analysed moves for the chosen level and sample the move to play.
 * `random` is injectable so tests are deterministic.
 */
export function selectPlayMove(
  candidates: PlayCandidate[],
  level: PlayLevel,
  sideToMove: Side,
  bestmove: string | null,
  random: () => number = Math.random,
): PlaySelection | null {
  const clean = candidates.filter(isPlayCandidate);
  if (clean.length === 0) return null;

  if (level === "max") {
    if (!bestmove) return null;
    const byUci = new Map(clean.map((item) => [item.uci, item]));
    const chosenCandidate = byUci.get(bestmove);
    const ranked: RankedCandidate[] = clean
      .map((item) => ({
        ...item,
        value: candidateValue(item.score, sideToMove),
        weight: 0,
      }))
      .sort((a, b) => b.value - a.value);
    const rest = ranked.filter((item) => item.uci !== bestmove);
    const first: RankedCandidate[] = chosenCandidate
      ? [
          {
            ...chosenCandidate,
            value: candidateValue(chosenCandidate.score, sideToMove),
            weight: 1,
          },
        ]
      : [];
    const ordered = [...first, ...rest].slice(0, 3);
    return {
      chosen: bestmove,
      ranked: ordered,
      arrows: [bestmove, ...rest.map((item) => item.uci)].slice(0, 3),
      pBestActual: chosenCandidate ? 1 : 0,
      temperature: null,
    };
  }

  const valued = clean
    .map((item) => ({
      ...item,
      value: candidateValue(item.score, sideToMove),
      weight: 0,
    }))
    .sort((a, b) => b.value - a.value);

  const top = valued[0]!.value;
  const deltas = valued.map((item) =>
    Math.max(0, Math.min(2000, top - item.value)),
  );
  // Solve the temperature against the ACTUAL candidate scores so the target
  // probability is honoured even when a position has a tight score spread.
  const effectiveTemperature = solveTemperatureForDeltas(
    deltas,
    normalizedTarget(level, clean.length),
  );
  const weights = deltas.map((delta) => Math.exp(-delta / effectiveTemperature));
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  valued.forEach((item, index) => {
    item.weight = weights[index]! / total;
  });

  let roll = Math.min(0.999999, Math.max(0, random())) * total;
  let chosenIndex = valued.length - 1;
  for (let index = 0; index < valued.length; index++) {
    roll -= weights[index]!;
    if (roll <= 0) {
      chosenIndex = index;
      break;
    }
  }

  const chosen = valued[chosenIndex]!;
  const rest = valued.filter((item) => item.uci !== chosen.uci);
  const ordered = [chosen, ...rest].slice(0, 3);
  return {
    chosen: chosen.uci,
    ranked: ordered,
    arrows: ordered.map((item) => item.uci),
    pBestActual: valued[0]!.weight,
    temperature: effectiveTemperature,
  };
}

/**
 * Arrows belong ONLY to the human player's turn. Never show arrows produced
 * while Stockfish is thinking about (or playing) the opponent's move.
 */
export function shouldShowPlayArrows(options: {
  playEnabled: boolean;
  showArrows: boolean;
  turn: Side;
  humanColor: Side;
  mode: "pvp" | "ai";
  autoApply: boolean;
  hasArrows: boolean;
  /** An explicit hint shows its arrows even when the suggestion toggle is off. */
  hint?: boolean;
}): boolean {
  if (
    !options.playEnabled ||
    (!options.showArrows && !options.hint) ||
    options.autoApply ||
    !options.hasArrows
  ) {
    return false;
  }
  // In PvP both colours are human, so both sides' suggestions are shown.
  return options.mode === "pvp" || options.turn === options.humanColor;
}

export function materialCapForSelection(): number {
  return CLASSIFICATION_CONFIG.mateBase;
}
