/** Shared types used by both the Node/Bun side and (later) the web UI. */

import type { MoveRecord, Side } from "../chess/types";
import type { SavedClockSettings } from "./clock";

/** Strength level used by play mode: a 400..3150 step-50 target, or full Stockfish. */
export type PlayLevel = number | "max";

export type EngineLocation = {
  /** Absolute path to the executable. */
  path: string;
  /** How it was discovered (env override, vendored copy, $PREFIX, PATH, ...). */
  source: string;
};

/**
 * Raw UCI score, ALWAYS from the side-to-move's point of view.
 * A positive value means the side to move is better; mate keeps its sign
 * (+M1 is a mate for the mover, -M1 is a mate against them) and its distance.
 * Convert once with `toWhiteScore` for storage or `comparableForSide` for
 * ranking; never take `Math.abs` of a mate value for comparison.
 */
export type Score =
  | { kind: "cp"; value: number }
  | { kind: "mate"; value: number };

export type PrincipalVariation = {
  /** UCI MultiPV index: 1 = best, 2 = second, 3 = third. */
  multipv: number;
  /** Search depth of this info line. */
  depth: number;
  /** Raw UCI score from the side-to-move's perspective; see `Score`. */
  score: Score;
  /** Full principal variation as UCI moves. */
  pv: string[];
  /** Original engine line, kept for debugging/transparency. */
  raw: string;
  /** False when the UCI line was lowerbound/upperbound, never an exact score. */
  exact?: boolean;
  /** Present only for a bound score. */
  bound?: "lower" | "upper";
};

export type AnalysisSnapshot = {
  /** Up to three distinct PV lines, sorted by multipv. */
  lines: PrincipalVariation[];
  /** The engine's final bestmove (UCI), or null if not seen. */
  bestmove: string | null;
  /** Number of `info` lines that contained a usable PV. */
  infoLineCount: number;
};

/** One durable saved game. Stored as JSON on disk; PGN is kept verbatim. */
export type SavedGameRecord = {
  id: string;
  /** ISO date/time of the original save. */
  createdAt: string;
  /** ISO date/time of the last update (currently the save time). */
  updatedAt: string;
  /** Content hash used to detect accidental double saves. */
  signature: string;
  white: string;
  black: string;
  result: string;
  /** FEN after the complete recorded line. */
  fen: string;
  /** Starting FEN (usually the standard position). */
  startFen: string;
  /** Full move list, including any moves hidden by undo. */
  moves: MoveRecord[];
  /** Full PGN including all seven standard headers. */
  pgn: string;
  headers: Record<string, string>;
  /** Optional display preference: which colour sits at the bottom. Absent = white. */
  playerColor?: Side;
  /** Board orientation at save time; independent of player colour and turn. */
  boardOrientation?: Side;
  /** Optional frozen clock state. Absent = an old game with no clock data. */
  clock?: SavedClockSettings;
  /** Optional display name. Absent = an old game; a default name is derived. */
  name?: string;
  /** Optional play-mode metadata. Absent = an old game saved before play mode. */
  playMode?: "pvp" | "ai";
  /** Human colour for PvE; absent = use the current UI preference. */
  playHumanColor?: Side;
  /** Strength targets; absent = use the current UI preferences. */
  playPlayerLevel?: PlayLevel;
  playOpponentLevel?: PlayLevel;
};

/** Lightweight list item returned by GET /api/games. */
export type SavedGameSummary = Omit<SavedGameRecord, "moves" | "pgn"> & {
  moveCount: number;
};

/** Normalized, validated PGN payload returned before a game is saved. */
export type PgnPayload = {
  pgn: string;
  fen: string;
  startFen: string;
  moves: MoveRecord[];
  headers: Record<string, string>;
  white: string;
  black: string;
  result: string;
  moveCount: number;
};

export type MoveQuality =
  | "brilliant"
  | "best"
  | "excellent"
  | "good"
  | "inaccuracy"
  | "mistake"
  | "blunder"
  | "missed-win"
  | "book"
  | "forced";

export type AnalysisMode = "fast" | "deep";

/** Effective settings recorded with every saved game analysis. */
export type GameAnalysisSettings = {
  mode: AnalysisMode;
  depth: number;
  movetime: number;
  threads: number;
  hash: number;
  algorithmVersion: string;
};

/** A normalized evaluation from White's point of view. */
export type WhiteScore = Score;

export type MoveAnalysis = {
  ply: number;
  moveNumber: number;
  color: Side;
  san: string;
  uci: string;
  beforeFen: string;
  afterFen: string;
  beforeWhite: WhiteScore;
  afterWhite: WhiteScore;
  bestWhite: WhiteScore;
  bestMove: string | null;
  bestPv: string[];
  /** Centipawn loss from the mover's point of view, clamped for reporting. */
  cpLoss: number;
  quality: MoveQuality;
  uncertain: boolean;
  depth: number;
  elapsedMs: number;
  explanation: string;
  legalMoveCount: number;
};

export type GameAnalysisSummary = {
  analyzedMoves: number;
  bestOrExcellent: number;
  good: number;
  inaccuracies: number;
  mistakes: number;
  blunders: number;
  missedWins: number;
  /** Fixed formula: 100 * exp(-averageClampedLoss / 200). */
  accuracyWhite: number;
  accuracyBlack: number;
};

export type GameAnalysisResult = {
  gameId: string | null;
  settings: GameAnalysisSettings;
  engineVersion: string;
  moves: MoveAnalysis[];
  summary: GameAnalysisSummary;
  createdAt: string;
};

export type StoredGameAnalysis = GameAnalysisResult & {
  gameId: string;
  /** Saved-game signature this result was computed for. */
  gameSignature: string;
};

export type AnalysisProgress = {
  jobId: string | null;
  active: boolean;
  processed: number;
  total: number;
  cancelled: boolean;
  done: boolean;
  /** True only when the result was actually written to disk. */
  saved: boolean;
  error: string | null;
  result: GameAnalysisResult | null;
};
