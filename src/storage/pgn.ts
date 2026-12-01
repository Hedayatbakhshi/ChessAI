/**
 * PGN validation/normalization for saved games.
 *
 * chess.js remains the only chess-rules authority: this module never parses
 * SAN by hand. It only wraps errors with Persian messages and fills headers.
 */
import { ChessGame } from "../chess/game";
import type { MoveRecord } from "../chess/types";
import type { PgnPayload } from "../shared/types";

export class PgnValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PgnValidationError";
  }
}

const ALLOWED_RESULTS = new Set(["*", "1-0", "0-1", "1/2-1/2"]);

export type HeaderOverrides = {
  white?: unknown;
  black?: unknown;
  result?: unknown;
  event?: unknown;
  site?: unknown;
  date?: unknown;
};

function message(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function todayAsPgnDate(): string {
  return new Date().toISOString().slice(0, 10).replace(/-/g, ".");
}

function clean(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function normalizeResult(value: unknown, strict: boolean): string {
  const result = clean(value);
  if (!result || result === "?") return "*";
  if (ALLOWED_RESULTS.has(result)) return result;
  if (strict) {
    throw new PgnValidationError(
      "نتیجه بازی نامعتبر است. یکی از مقادیر 1-0، 0-1، 1/2-1/2 یا * انتخاب کنید.",
    );
  }
  return "*";
}

/** Parse and validate a PGN string. Rejects empty and move-less games. */
export function parsePgn(pgn: unknown): ChessGame {
  if (typeof pgn !== "string" || !pgn.trim()) {
    throw new PgnValidationError("فایل PGN خالی است.");
  }

  const game = new ChessGame();
  try {
    game.importPgn(pgn);
  } catch (error) {
    throw new PgnValidationError(
      `PGN نامعتبر است و قابل ثبت نیست. ${message(error)}`,
    );
  }

  if (game.getHistory().length === 0) {
    throw new PgnValidationError("PGN معتبر است اما هیچ حرکتی ندارد.");
  }

  return game;
}

/** Validate an untrusted result sent by the save form. */
export function validateResult(result: unknown): string {
  return normalizeResult(result, true);
}

/**
 * Normalize a validated game into a durable payload with all seven headers.
 * Overrides are applied before the final PGN is generated.
 */
export function payloadFromGame(
  game: ChessGame,
  overrides: HeaderOverrides = {},
  strictResult = false,
): PgnPayload {
  const original = game.getHeaders();
  const date = clean(overrides.date) || original.Date || todayAsPgnDate();
  const fields = {
    Event: clean(overrides.event) || original.Event || "ChessCraftix",
    Site: clean(overrides.site) || original.Site || "Offline",
    Date: date === "????.??.??" ? todayAsPgnDate() : date,
    White: clean(overrides.white) || original.White || "?",
    Black: clean(overrides.black) || original.Black || "?",
    Result: normalizeResult(
      overrides.result === undefined ? original.Result : overrides.result,
      strictResult,
    ),
  };

  for (const [key, value] of Object.entries(fields)) {
    game.setHeader(key, value);
  }

  const moves: MoveRecord[] = game.getHistory();
  return {
    pgn: game.exportFullPgn(),
    fen: game.getFen(),
    startFen: game.snapshot().startFen,
    moves,
    headers: game.getHeaders(),
    white: fields.White,
    black: fields.Black,
    result: fields.Result,
    moveCount: moves.length,
  };
}

/** Parse a PGN file and normalize it for preview/import into the live game. */
export function payloadFromPgn(pgn: unknown): PgnPayload {
  return payloadFromGame(parsePgn(pgn));
}

/** Compare client-supplied moves with the authoritative PGN moves. */
export function sameMoves(a: MoveRecord[], b: MoveRecord[]): boolean {
  if (a.length !== b.length) return false;
  return a.every((move, index) => {
    const other = b[index];
    return (
      other !== undefined &&
      move.uci === other.uci &&
      move.from === other.from &&
      move.to === other.to &&
      (move.promotion ?? "") === (other.promotion ?? "")
    );
  });
}
