/**
 * Single source of truth for every string that can reach Stockfish stdin.
 *
 * This module is deliberately dependency-light (only the existing chess.js)
 * and is used both by API validation and by UciEngine.send() as a last line
 * of defence. No raw user string is ever concatenated into a UCI command.
 */
import { Chess, validateFen } from "chess.js";

export const UCI_MAX_COMMAND_LENGTH = 8_192;
export const UCI_MAX_FEN_LENGTH = 256;
export const UCI_MAX_MOVES = 512;

export class InvalidUciInputError extends Error {
  constructor(message = "ورودی نامعتبر است.") {
    super(message);
    this.name = "InvalidUciInputError";
  }
}

function assertText(value: unknown, maxLength: number): string {
  if (typeof value !== "string" || value.length === 0) {
    throw new InvalidUciInputError();
  }
  if (value.length > maxLength) throw new InvalidUciInputError();
  for (const char of value) {
    const code = char.codePointAt(0) ?? 0;
    if (code < 32 || code === 127) throw new InvalidUciInputError();
  }
  return value;
}

/** chess.js validates squares, rows, pieces, turn, castling, e.p. and counters. */
export function validateFenInput(value: unknown): string {
  const raw = assertText(value, UCI_MAX_FEN_LENGTH).trim();
  const fields = raw.split(/\s+/);
  if (fields.length !== 6) throw new InvalidUciInputError();
  const fen = fields.join(" ");
  if (!validateFen(fen).ok) throw new InvalidUciInputError();
  try {
    new Chess(fen);
  } catch {
    throw new InvalidUciInputError();
  }
  return fen;
}

const UCI_MOVE = /^[a-h][1-8][a-h][1-8][qrbn]?$/;

export function validateUciMoveInput(value: unknown): string {
  const move = assertText(value, 8).toLowerCase();
  if (!UCI_MOVE.test(move)) throw new InvalidUciInputError();
  return move;
}

/** Validates format AND legality by replaying on the real chess.js board. */
export function validateMoveListInput(value: unknown, fen: string): string[] {
  if (!Array.isArray(value)) throw new InvalidUciInputError();
  if (value.length > UCI_MAX_MOVES) throw new InvalidUciInputError();
  const board = new Chess(validateFenInput(fen));
  const moves: string[] = [];
  for (const raw of value) {
    const uci = validateUciMoveInput(raw);
    const from = uci.slice(0, 2);
    const to = uci.slice(2, 4);
    const promotion = uci.length === 5 ? uci[4] : undefined;
    try {
      board.move({ from, to, promotion });
    } catch {
      throw new InvalidUciInputError();
    }
    moves.push(uci);
  }
  return moves;
}

export type ValidatedPosition = {
  fen: string;
  moves: string[];
  command: string;
};

/** Parses and rebuilds a `position fen ... [moves ...]` command canonically. */
export function validatePositionCommandInput(value: unknown): ValidatedPosition {
  const command = assertText(value, UCI_MAX_COMMAND_LENGTH).trim();
  if (!command.startsWith("position fen ")) throw new InvalidUciInputError();
  const rest = command.slice("position fen ".length);
  const marker = " moves ";
  const split = rest.indexOf(marker);
  const fenPart = split >= 0 ? rest.slice(0, split) : rest;
  const movesPart = split >= 0 ? rest.slice(split + marker.length) : "";
  const fen = validateFenInput(fenPart);
  if (split >= 0 && movesPart.length === 0) throw new InvalidUciInputError();
  const moves = movesPart
    ? validateMoveListInput(movesPart.split(" "), fen)
    : [];
  return {
    fen,
    moves,
    command: `position fen ${fen}${moves.length ? ` moves ${moves.join(" ")}` : ""}`,
  };
}

const ALLOWED_COMMANDS: RegExp[] = [
  /^uci$/,
  /^isready$/,
  /^stop$/,
  /^quit$/,
  /^ucinewgame$/,
  /^setoption name (MultiPV|Threads|Hash) value \d+$/,
  /^go (infinite|movetime \d+|depth \d+ movetime \d+)$/,
  // Legitimate internal/test command; user APIs only ever build `position fen`.
  /^position startpos(?: moves [a-h][1-8][a-h][1-8][qrbn]?(?: [a-h][1-8][a-h][1-8][qrbn]?)*)?$/,
];

/**
 * Last-line guard used inside UciEngine.send(). Only commands the application
 * itself needs are accepted; a user payload can never become `quit`,
 * `setoption`, `ucinewgame` or a second command on the same line.
 */
export function validateUciCommand(value: unknown): string {
  const command = assertText(value, UCI_MAX_COMMAND_LENGTH).trim();
  if (command.startsWith("position fen ")) {
    return validatePositionCommandInput(command).command;
  }
  if (!ALLOWED_COMMANDS.some((pattern) => pattern.test(command))) {
    throw new InvalidUciInputError();
  }
  return command;
}
