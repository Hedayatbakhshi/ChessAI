/**
 * Pure chess-clock state machine (phase 5).
 *
 * The browser only supplies `Date.now()` readings; elapsed time is always
 * derived from an absolute deadline, never by decrementing a number on each
 * interval tick. Background tabs therefore cannot slow the clock down.
 * Nothing here touches chess rules, FEN, PGN, Stockfish or classification.
 */
import type { Side } from "../chess/types";

export type ClockConfig = {
  /** Main time per player, in seconds. */
  initialSeconds: number;
  /** Fischer increment added to the mover after every legal move, in seconds. */
  incrementSeconds: number;
};

/** Frozen, durable representation stored inside a saved-game record. */
export type SavedClockSettings = ClockConfig & {
  whiteRemainingMs: number;
  blackRemainingMs: number;
  active: Side | null;
  winner: Side | null;
};

/** Live representation; `deadlineAt` is an epoch-ms timestamp from Date.now(). */
export type ClockState = SavedClockSettings & {
  running: boolean;
  deadlineAt: number | null;
};

export const CLOCK_PRESETS_SECONDS = [60, 180, 300, 600, 900] as const;
export const CLOCK_LIMITS = {
  minInitialSeconds: 10,
  maxInitialSeconds: 3 * 60 * 60,
  maxIncrementSeconds: 60,
} as const;

const DEFAULT_CONFIG: ClockConfig = {
  initialSeconds: 300,
  incrementSeconds: 0,
};

function clampInteger(
  value: unknown,
  min: number,
  max: number,
  fallback: number,
): number {
  const number = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.max(min, Math.min(max, Math.round(number)));
}

function side(value: unknown): Side | null {
  return value === "w" || value === "b" ? value : null;
}

export function otherSide(color: Side): Side {
  return color === "w" ? "b" : "w";
}

/** Accepts only safe, bounded values; anything old or malformed gets a sane default. */
export function normalizeClockConfig(value: unknown): ClockConfig {
  const source = (value ?? {}) as Record<string, unknown>;
  return {
    initialSeconds: clampInteger(
      source.initialSeconds,
      CLOCK_LIMITS.minInitialSeconds,
      CLOCK_LIMITS.maxInitialSeconds,
      DEFAULT_CONFIG.initialSeconds,
    ),
    incrementSeconds: clampInteger(
      source.incrementSeconds,
      0,
      CLOCK_LIMITS.maxIncrementSeconds,
      DEFAULT_CONFIG.incrementSeconds,
    ),
  };
}

export function defaultSavedClock(config: ClockConfig = DEFAULT_CONFIG): SavedClockSettings {
  const safe = normalizeClockConfig(config);
  const initialMs = safe.initialSeconds * 1000;
  return {
    ...safe,
    whiteRemainingMs: initialMs,
    blackRemainingMs: initialMs,
    active: "w",
    winner: null,
  };
}

export function normalizeSavedClock(value: unknown): SavedClockSettings | null {
  if (!value || typeof value !== "object") return null;
  const source = value as Record<string, unknown>;
  const config = normalizeClockConfig(source);
  return {
    ...config,
    whiteRemainingMs: clampInteger(
      source.whiteRemainingMs,
      0,
      CLOCK_LIMITS.maxInitialSeconds * 1000,
      config.initialSeconds * 1000,
    ),
    blackRemainingMs: clampInteger(
      source.blackRemainingMs,
      0,
      CLOCK_LIMITS.maxInitialSeconds * 1000,
      config.initialSeconds * 1000,
    ),
    active: side(source.active),
    winner: side(source.winner),
  };
}

/** New game: White moves first and the clock starts immediately. */
export function createClock(
  config: ClockConfig = DEFAULT_CONFIG,
  now: number = Date.now(),
): ClockState {
  const saved = defaultSavedClock(config);
  return {
    ...saved,
    running: true,
    deadlineAt: now + saved.whiteRemainingMs,
  };
}

/**
 * A live clock for a game that already has moves (e.g. an imported PGN): the
 * side to move is taken from the position, never assumed to be White.
 */
export function createClockForSide(
  config: ClockConfig = DEFAULT_CONFIG,
  activeSide: Side = "w",
  now: number = Date.now(),
): ClockState {
  const saved: SavedClockSettings = {
    ...defaultSavedClock(config),
    active: activeSide,
  };
  const left =
    activeSide === "w" ? saved.whiteRemainingMs : saved.blackRemainingMs;
  return {
    ...saved,
    running: true,
    deadlineAt: now + left,
  };
}

/** Loading a saved game always restores a frozen clock, never a running one. */
export function clockFromSaved(saved: SavedClockSettings): ClockState {
  return {
    ...(normalizeSavedClock(saved) ?? defaultSavedClock()),
    running: false,
    deadlineAt: null,
  };
}

/**
 * Restore a saved clock for a resumed game. Real remaining times, increment
 * and time control come from the record; the active side is aligned with the
 * position's actual turn. A flagged/finished clock stays frozen. Old records
 * without clock data fall back to a fresh clock for the side to move.
 */
export function resumeSavedClockForPlay(
  saved: unknown,
  sideToMove: Side,
  fallback: ClockConfig = DEFAULT_CONFIG,
  now: number = Date.now(),
): ClockState {
  const normalized = normalizeSavedClock(saved);
  if (!normalized) return createClockForSide(fallback, sideToMove, now);
  if (normalized.winner) return clockFromSaved(normalized);
  const aligned: ClockState = {
    ...clockFromSaved(normalized),
    active: sideToMove,
    winner: null,
  };
  return resumeClock(aligned, now);
}

function remainingFor(state: ClockState, color: Side): number {
  return color === "w" ? state.whiteRemainingMs : state.blackRemainingMs;
}

function withRemaining(state: ClockState, color: Side, ms: number): ClockState {
  const safe = Math.max(0, Math.round(ms));
  return color === "w"
    ? { ...state, whiteRemainingMs: safe }
    : { ...state, blackRemainingMs: safe };
}

/** Remaining milliseconds of the side to move at a given real timestamp. */
export function remainingMs(state: ClockState, now: number = Date.now()): number {
  if (!state.running || !state.active || state.deadlineAt === null) {
    return state.active ? remainingFor(state, state.active) : 0;
  }
  return Math.max(0, state.deadlineAt - now);
}

export function clockView(
  state: ClockState,
  now: number = Date.now(),
): {
  whiteMs: number;
  blackMs: number;
  active: Side | null;
  running: boolean;
  winner: Side | null;
} {
  const activeMs = remainingMs(state, now);
  return {
    whiteMs: state.active === "w" ? activeMs : state.whiteRemainingMs,
    blackMs: state.active === "b" ? activeMs : state.blackRemainingMs,
    active: state.active,
    running: state.running,
    winner: state.winner,
  };
}

function freeze(state: ClockState, now: number): ClockState {
  if (!state.running || !state.active || state.deadlineAt === null) return state;
  return {
    ...withRemaining(state, state.active, remainingMs(state, now)),
    running: false,
    deadlineAt: null,
  };
}

export function pauseClock(
  state: ClockState,
  now: number = Date.now(),
): ClockState {
  return freeze(state, now);
}

/** Flag the side to move; the opponent wins. Idempotent. */
export function flagClock(
  state: ClockState,
  now: number = Date.now(),
): ClockState {
  const stopped = freeze(state, now);
  if (!stopped.active) return stopped;
  return {
    ...withRemaining(stopped, stopped.active, 0),
    active: null,
    running: false,
    deadlineAt: null,
    winner: otherSide(stopped.active),
  };
}

export function resumeClock(
  state: ClockState,
  now: number = Date.now(),
): ClockState {
  if (state.running || state.winner || !state.active) return state;
  const left = remainingFor(state, state.active);
  if (left <= 0) return flagClock(state, now);
  return { ...state, running: true, deadlineAt: now + left };
}

/**
 * Align the running side with a position that changed without a new move, e.g.
 * a play-mode takeback. Time already spent is frozen as-is and never refunded,
 * and no increment is granted. A paused clock stays paused.
 */
export function alignClockSide(
  state: ClockState,
  side: Side,
  now: number = Date.now(),
): ClockState {
  if (state.winner || state.active === side) return state;
  const wasRunning = state.running;
  const stopped = freeze(state, now);
  const left = remainingFor(stopped, side);
  if (left <= 0) return flagClock({ ...stopped, active: side }, now);
  return {
    ...stopped,
    active: side,
    running: wasRunning,
    deadlineAt: wasRunning ? now + left : null,
  };
}

/**
 * Called only after chess.js confirms a legal move. The mover receives the
 * increment and the opponent's clock starts at `now`. A wrong-side (illegal)
 * request is a strict no-op so the clocks never react to illegal moves.
 * If the game was paused, the opponent's clock stays paused after the move.
 */
export function applyMoveClock(
  state: ClockState,
  mover: Side,
  now: number = Date.now(),
): ClockState {
  if (state.winner || state.active !== mover) return state;

  const wasRunning = state.running;
  const stopped = freeze(state, now);
  const moverMs = remainingFor(stopped, mover);
  if (moverMs <= 0) return flagClock(stopped, now);

  const incremented = withRemaining(
    stopped,
    mover,
    moverMs + state.incrementSeconds * 1000,
  );
  const next = otherSide(mover);
  const nextMs = remainingFor(incremented, next);
  if (nextMs <= 0) return flagClock(incremented, now);

  return {
    ...incremented,
    active: next,
    running: wasRunning,
    deadlineAt: wasRunning ? now + nextMs : null,
  };
}

/** Frozen snapshot written to a saved game; never includes a live deadline. */
export function clockToSaved(
  state: ClockState,
  now: number = Date.now(),
): SavedClockSettings {
  const stopped = freeze(state, now);
  return {
    initialSeconds: stopped.initialSeconds,
    incrementSeconds: stopped.incrementSeconds,
    whiteRemainingMs: stopped.whiteRemainingMs,
    blackRemainingMs: stopped.blackRemainingMs,
    active: stopped.active,
    winner: stopped.winner,
  };
}

/** Ceiling display, as used by physical chess clocks. Formatted in ASCII. */
export function formatClock(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}
