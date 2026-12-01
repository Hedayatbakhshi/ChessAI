/**
 * Versioned snapshot of the ACTIVE UI session.
 *
 * The app has no router and its game/clock/play state lives in module memory,
 * so a reload used to discard an unsaved game. This module turns that state
 * into a small, validated `localStorage` document. It deliberately does not
 * store engine output: analysis is cheap to re-request, while a move, cursor,
 * clock deadline and session mode are not.
 *
 * Validation is intentionally strict about the pieces that would corrupt the
 * UI (mode/session mismatch, invalid PGN, unsafe clock deadline) and tolerant
 * about optional cosmetic fields.
 */
import type { Side } from "../src/chess/types";
import {
  normalizeSavedClock,
  type SavedClockSettings,
} from "../src/shared/clock";
import { normalizePlayerColor } from "../src/shared/orientation";
import { isPlayLevel, type PlayLevel } from "../src/shared/playStrength";
import { isSideTab, type SideTab } from "./sideTabs";

export const SESSION_STORAGE_KEY = "chessai.session.v1";
export const SESSION_VERSION = 1;

const MAX_PGN_CHARS = 200_000;
const MAX_TEXT_CHARS = 200;
const MAX_ID_CHARS = 100;
const MAX_CURSOR = 10_000;
const MAX_SNAPSHOT_CHARS = 512_000;

export type SessionMode = "analysis" | "review" | "play";

/** A live clock, not only the frozen shape saved next to a game. */
export type SessionClock = SavedClockSettings & {
  running: boolean;
  deadlineAt: number | null;
};

export type SessionReviewReturn = {
  pgn: string;
  color: Side;
  savedClock: SavedClockSettings;
  paused: boolean;
  winner: Side | null;
  white: string;
  black: string;
  result: string;
};

export type SessionPlay = {
  pgn: string;
  playGameId: string | null;
  playMode: "pvp" | "ai";
  playHumanColor: Side;
  playPlayerLevel: PlayLevel;
  playOpponentLevel: PlayLevel;
  /** Frozen record clock reused when re-saving without new moves. */
  resumeClock: SavedClockSettings | null;
  resumeMoveCount: number;
};

export type SessionSnapshot = {
  version: typeof SESSION_VERSION;
  mode: SessionMode;
  /** Full mainline of the analysis/review game; null means a fresh game. */
  pgn: string | null;
  cursor: number;
  activeGameId: string | null;
  playGameId: string | null;
  playEnabled: boolean;
  playerColor: Side;
  savedBoardOrientation: Side | null;
  activeSideTab: SideTab;
  currentSavedName: string | null;
  whiteName: string;
  blackName: string;
  result: string;
  clock: SessionClock | null;
  clockPausedByUser: boolean;
  clockWinner: Side | null;
  clockPausedBeforePlay: boolean;
  reviewReturn: SessionReviewReturn | null;
  play: SessionPlay | null;
};

export type SessionStorage = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
};

const RESULTS = new Set(["*", "1-0", "0-1", "1/2-1/2"]);

function record(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function text(value: unknown, maxLength: number): string | null {
  return typeof value === "string" && value.length <= maxLength ? value : null;
}

function optionalText(value: unknown, maxLength: number): string | null {
  if (value === null || value === undefined) return null;
  const parsed = text(value, maxLength);
  return parsed && parsed.length > 0 ? parsed : null;
}

function idValue(value: unknown): string | null {
  if (typeof value !== "string" || value.length === 0 || value.length > MAX_ID_CHARS) {
    return null;
  }
  return value;
}

function sideValue(value: unknown): Side | null {
  return value === "w" || value === "b" ? value : null;
}

function booleanValue(value: unknown, fallback = false): boolean {
  return typeof value === "boolean" ? value : fallback;
}

function integerValue(value: unknown, fallback: number, max: number): number {
  return typeof value === "number" && Number.isInteger(value)
    ? Math.max(0, Math.min(max, value))
    : fallback;
}

function resultValue(value: unknown): string {
  return typeof value === "string" && RESULTS.has(value) ? value : "*";
}

function playLevelValue(value: unknown): PlayLevel | null {
  if (value === "max") return "max";
  return typeof value === "number" && isPlayLevel(value) ? value : null;
}

function clockValue(value: unknown): SessionClock | null {
  const saved = normalizeSavedClock(value);
  const source = record(value);
  if (!saved || !source) return null;
  const deadlineAt =
    typeof source.deadlineAt === "number" && Number.isFinite(source.deadlineAt)
      ? source.deadlineAt
      : null;
  // A running clock without a deadline is not safe to resume.
  const running = source.running === true && deadlineAt !== null;
  return {
    ...saved,
    running,
    deadlineAt: running ? deadlineAt : null,
  };
}

function reviewValue(value: unknown): SessionReviewReturn | null {
  const source = record(value);
  if (!source) return null;
  const pgn = text(source.pgn, MAX_PGN_CHARS);
  const color = sideValue(source.color);
  const savedClock = normalizeSavedClock(source.savedClock);
  if (!pgn || !color || !savedClock) return null;
  return {
    pgn,
    color,
    savedClock,
    paused: booleanValue(source.paused),
    winner: sideValue(source.winner),
    white: text(source.white, MAX_TEXT_CHARS) ?? "",
    black: text(source.black, MAX_TEXT_CHARS) ?? "",
    result: resultValue(source.result),
  };
}

function playValue(value: unknown): SessionPlay | null {
  const source = record(value);
  if (!source) return null;
  const pgn = text(source.pgn, MAX_PGN_CHARS);
  const playMode =
    source.playMode === "pvp" ? "pvp" : source.playMode === "ai" ? "ai" : null;
  const playHumanColor = sideValue(source.playHumanColor);
  const playPlayerLevel = playLevelValue(source.playPlayerLevel);
  const playOpponentLevel = playLevelValue(source.playOpponentLevel);
  if (!pgn || !playMode || !playHumanColor || playPlayerLevel === null || playOpponentLevel === null) {
    return null;
  }
  return {
    pgn,
    playGameId: idValue(source.playGameId),
    playMode,
    playHumanColor,
    playPlayerLevel,
    playOpponentLevel,
    resumeClock: normalizeSavedClock(source.resumeClock),
    resumeMoveCount: integerValue(source.resumeMoveCount, 0, MAX_CURSOR),
  };
}

/**
 * Parse untrusted storage. Any inconsistency between the declared mode and its
 * identity fields rejects the snapshot instead of restoring a half-session.
 */
export function decodeSessionSnapshot(value: unknown): SessionSnapshot | null {
  const source = record(value);
  if (!source || source.version !== SESSION_VERSION) return null;
  const mode = source.mode;
  if (mode !== "analysis" && mode !== "review" && mode !== "play") return null;

  const pgn =
    source.pgn === null || source.pgn === undefined
      ? null
      : text(source.pgn, MAX_PGN_CHARS);
  if (source.pgn !== null && source.pgn !== undefined && pgn === null) return null;

  const activeGameId = idValue(source.activeGameId);
  const play = playValue(source.play);
  const activeSideTab =
    typeof source.activeSideTab === "string" && isSideTab(source.activeSideTab)
      ? source.activeSideTab
      : "analysis";

  if (mode === "play") {
    if (!play || activeGameId !== null) return null;
  } else if (mode === "review") {
    if (!activeGameId || !pgn || play !== null) return null;
  } else if (activeGameId !== null || play !== null) {
    return null;
  }

  return {
    version: SESSION_VERSION,
    mode,
    pgn,
    cursor: integerValue(source.cursor, 0, MAX_CURSOR),
    activeGameId,
    playGameId: mode === "play" ? play?.playGameId ?? null : null,
    playEnabled: mode === "play",
    playerColor: normalizePlayerColor(source.playerColor),
    savedBoardOrientation: sideValue(source.savedBoardOrientation),
    activeSideTab,
    currentSavedName: optionalText(source.currentSavedName, MAX_TEXT_CHARS),
    whiteName: text(source.whiteName, MAX_TEXT_CHARS) ?? "",
    blackName: text(source.blackName, MAX_TEXT_CHARS) ?? "",
    result: resultValue(source.result),
    clock: clockValue(source.clock),
    clockPausedByUser: booleanValue(source.clockPausedByUser),
    clockWinner: sideValue(source.clockWinner),
    clockPausedBeforePlay: booleanValue(source.clockPausedBeforePlay),
    reviewReturn: mode === "review" ? reviewValue(source.reviewReturn) : null,
    play,
  };
}

export function readSessionSnapshot(
  storage: SessionStorage | null,
): SessionSnapshot | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    return decodeSessionSnapshot(JSON.parse(raw) as unknown);
  } catch {
    return null;
  }
}

/** False means "not persisted" (quota, private mode, oversized payload). */
export function writeSessionSnapshot(
  storage: SessionStorage | null,
  snapshot: SessionSnapshot,
): boolean {
  if (!storage || snapshot.version !== SESSION_VERSION) return false;
  try {
    const raw = JSON.stringify(snapshot);
    if (raw.length > MAX_SNAPSHOT_CHARS) return false;
    storage.setItem(SESSION_STORAGE_KEY, raw);
    return true;
  } catch {
    return false;
  }
}

export function clearSessionSnapshot(storage: SessionStorage | null): void {
  if (!storage) return;
  try {
    storage.removeItem(SESSION_STORAGE_KEY);
  } catch {
    // Storage may be blocked; nothing else to do.
  }
}
