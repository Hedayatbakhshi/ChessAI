import { Chess } from "chess.js";
import { moveToRecord, toUci, uciToDescriptor, isUci } from "./moveUtils";
import type { VerboseMoveLike } from "./moveUtils";
import type {
  BoardState,
  EnginePosition,
  GameSnapshot,
  GameStatus,
  MoveInput,
  MoveRecord,
  NavigationResult,
  MoveResult,
  Side,
} from "./types";

export const STANDARD_FEN =
  "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function validatePosition(fen: string): void {
  // chess.js validates FEN in the constructor; no hand-written chess rules.
  new Chess(fen);
}

/**
 * Game-state facade. chess.js is the ONLY source of chess legality.
 * This class adds navigation (undo/redo), snapshots and engine-position export.
 * It never imports or talks to the Stockfish layer.
 */
export class ChessGame {
  private chess: Chess;
  private moves: MoveRecord[] = [];
  private cursor = 0;
  private startFen = STANDARD_FEN;
  private headers: Record<string, string> = {};

  constructor(fen: string = STANDARD_FEN) {
    validatePosition(fen);
    this.startFen = fen;
    this.chess = new Chess(fen);
  }

  /** Start a brand new standard game (or from a custom legal FEN). */
  newGame(fen: string = STANDARD_FEN): GameSnapshot {
    validatePosition(fen);
    this.startFen = fen;
    this.headers = {};
    this.moves = [];
    this.cursor = 0;
    this.chess = new Chess(fen);
    return this.snapshot();
  }

  /** Load a position directly; history is cleared. */
  loadFen(fen: string): GameSnapshot {
    return this.newGame(fen);
  }

  getFen(): string {
    return this.chess.fen();
  }

  getTurn(): Side {
    return this.chess.turn() as Side;
  }

  getBoard(): BoardState {
    return this.chess.board().map((row) =>
      row.map((piece) =>
        piece
          ? {
              square: piece.square,
              type: piece.type as BoardPieceType,
              color: piece.color as Side,
            }
          : null,
      ),
    );
  }

  /** Legal moves from the current position, optionally for one square. */
  getLegalMoves(square?: string): string[] {
    const verbose = (
      square
        ? this.chess.moves({ verbose: true, square: square as never })
        : this.chess.moves({ verbose: true })
    ) as unknown as VerboseMoveLike[];

    return verbose.map((move) =>
      toUci({ from: move.from, to: move.to, promotion: move.promotion }),
    );
  }

  getHistory(): MoveRecord[] {
    return [...this.moves];
  }

  getHeaders(): Record<string, string> {
    return { ...this.headers };
  }

  setHeader(key: string, value: string): void {
    this.headers[key] = value;
  }

  /** Attempt a move. Illegal moves are rejected, never simulated. */
  playMove(input: MoveInput): MoveResult {
    try {
      const descriptor =
        typeof input === "string" && isUci(input) ? uciToDescriptor(input) : input;

      // Trust chess.js to validate legality against the current position.
      const played = this.chess.move(descriptor as never);

      // Only discard a previously undone branch AFTER the move succeeded.
      this.moves.length = this.cursor;
      const record = moveToRecord(played as unknown as VerboseMoveLike, this.cursor);
      this.moves.push(record);
      this.cursor++;

      return { ok: true, move: record, snapshot: this.snapshot() };
    } catch (error) {
      return { ok: false, error: errorMessage(error), snapshot: this.snapshot() };
    }
  }

  undo(): NavigationResult {
    if (this.cursor === 0) return { ok: false, snapshot: this.snapshot() };
    this.replayTo(this.cursor - 1);
    return { ok: true, snapshot: this.snapshot() };
  }

  redo(): NavigationResult {
    if (this.cursor >= this.moves.length) {
      return { ok: false, snapshot: this.snapshot() };
    }
    this.replayTo(this.cursor + 1);
    return { ok: true, snapshot: this.snapshot() };
  }

  /** Jump directly to a ply (0 = before the first move). */
  goToPly(ply: number): NavigationResult {
    if (!Number.isInteger(ply) || ply < 0 || ply > this.moves.length) {
      return { ok: false, snapshot: this.snapshot() };
    }
    this.replayTo(ply);
    return { ok: true, snapshot: this.snapshot() };
  }

  /**
   * Remove plies from the end of the recorded line (play-mode takeback).
   * Unlike `undo`, the moves are discarded, so neither `exportFullPgn()` nor a
   * later save can resurrect them. Requesting more plies than exist clears the
   * line instead of throwing.
   */
  takeBack(plies = 1): NavigationResult {
    const remove = Math.min(Math.max(0, Math.floor(plies)), this.moves.length);
    if (remove === 0) return { ok: false, snapshot: this.snapshot() };
    this.moves.length -= remove;
    this.replayTo(Math.min(this.cursor, this.moves.length));
    return { ok: true, snapshot: this.snapshot() };
  }

  /** Position payload for the UCI layer, including move history for repetition. */
  getEnginePosition(): EnginePosition {
    const uciMoves = this.moves
      .slice(0, this.cursor)
      .map((move) => move.uci);
    const tail = uciMoves.length > 0 ? ` moves ${uciMoves.join(" ")}` : "";

    return {
      fen: this.chess.fen(),
      uciMoves,
      uciPositionCommand: `position fen ${this.startFen}${tail}`,
    };
  }

  /** PGN of the currently visible line (undone moves are excluded). */
  exportPgn(): string {
    return this.buildPgn(this.cursor);
  }

  /**
   * PGN of the complete recorded line, including moves hidden by undo.
   * Used for saved games so no move is silently lost.
   */
  exportFullPgn(): string {
    return this.buildPgn(this.moves.length);
  }

  private buildPgn(plyCount: number): string {
    const temp = new Chess(this.startFen);
    for (const move of this.moves.slice(0, plyCount)) {
      temp.move({ from: move.from, to: move.to, promotion: move.promotion });
    }

    for (const [key, value] of Object.entries(this.headers)) {
      if (value) temp.setHeader(key, value);
    }
    if (this.startFen !== STANDARD_FEN) {
      temp.setHeader("SetUp", "1");
      temp.setHeader("FEN", this.startFen);
    }
    return temp.pgn();
  }

  /** Import a PGN mainline. Headers and a custom FEN are preserved. */
  importPgn(pgn: string): GameSnapshot {
    const temp = new Chess();
    temp.loadPgn(pgn);
    const headers = temp.getHeaders();
    const candidate = headers.SetUp === "1" && headers.FEN ? headers.FEN : STANDARD_FEN;
    validatePosition(candidate);

    const rawMoves = temp.history({ verbose: true }) as unknown as VerboseMoveLike[];

    this.startFen = candidate;
    this.headers = { ...headers };
    this.moves = [];
    this.cursor = 0;
    this.chess = new Chess(candidate);

    for (const move of rawMoves) {
      const played = this.chess.move({
        from: move.from,
        to: move.to,
        promotion: move.promotion,
      }) as unknown as VerboseMoveLike;
      this.moves.push(moveToRecord(played, this.moves.length));
      this.cursor++;
    }

    return this.snapshot();
  }

  /** Everything the UI needs after any state change. */
  snapshot(): GameSnapshot {
    const inCheck = this.chess.isCheck();
    const isCheckmate = this.chess.isCheckmate();
    const isStalemate = this.chess.isStalemate();
    const isDraw = this.chess.isDraw();

    let status: GameStatus = "playing";
    if (isCheckmate) status = "checkmate";
    else if (isStalemate) status = "stalemate";
    else if (isDraw) status = "draw";
    else if (inCheck) status = "check";

    return {
      fen: this.chess.fen(),
      startFen: this.startFen,
      board: this.getBoard(),
      turn: this.getTurn(),
      status,
      inCheck,
      isCheckmate,
      isStalemate,
      isDraw,
      isGameOver: this.chess.isGameOver(),
      legalMoves: this.getLegalMoves(),
      moves: [...this.moves],
      cursor: this.cursor,
      currentMoveIndex: this.cursor === 0 ? -1 : this.cursor - 1,
      canUndo: this.cursor > 0,
      canRedo: this.cursor < this.moves.length,
      pgn: this.exportPgn(),
    };
  }

  private replayTo(ply: number): void {
    this.chess = new Chess(this.startFen);
    for (let i = 0; i < ply; i++) {
      const move = this.moves[i]!;
      this.chess.move({
        from: move.from,
        to: move.to,
        promotion: move.promotion,
      });
    }
    this.cursor = ply;
  }
}

// Local alias keeps the board mapper readable without importing chess.js types.
type BoardPieceType = "p" | "n" | "b" | "r" | "q" | "k";
