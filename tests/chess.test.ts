import { describe, expect, test } from "bun:test";
import { ChessGame, STANDARD_FEN } from "../src/chess";

describe("chess rules core", () => {
  test("starts a standard game", () => {
    const game = new ChessGame();
    const state = game.snapshot();

    expect(state.fen).toBe(STANDARD_FEN);
    expect(state.turn).toBe("w");
    expect(state.status).toBe("playing");
    expect(state.legalMoves).toHaveLength(20);
    expect(state.legalMoves).toContain("e2e4");
    expect(state.moves).toHaveLength(0);
    expect(state.canUndo).toBe(false);
    expect(state.canRedo).toBe(false);
  });

  test("accepts legal UCI moves, stores SAN/UCI and alternates turns", () => {
    const game = new ChessGame();

    const first = game.playMove("e2e4");
    expect(first.ok).toBe(true);
    if (first.ok) {
      expect(first.move.san).toBe("e4");
      expect(first.move.uci).toBe("e2e4");
      expect(first.move.color).toBe("w");
    }
    expect(game.getTurn()).toBe("b");

    const second = game.playMove("e7e5");
    expect(second.ok).toBe(true);
    if (second.ok) {
      expect(second.move.san).toBe("e5");
      expect(second.move.uci).toBe("e7e5");
      expect(second.move.color).toBe("b");
    }
    expect(game.getTurn()).toBe("w");
    expect(game.snapshot().cursor).toBe(2);
  });

  test("rejects illegal moves without changing position", () => {
    const game = new ChessGame();
    const before = game.getFen();

    const wrongSquare = game.playMove("e2e5");
    expect(wrongSquare.ok).toBe(false);
    expect(wrongSquare.snapshot.fen).toBe(before);

    expect(game.playMove("e2e4").ok).toBe(true);
    const afterWhite = game.getFen();

    const wrongTurn = game.playMove("e2e4");
    expect(wrongTurn.ok).toBe(false);
    expect(game.getFen()).toBe(afterWhite);

    const malformed = game.playMove("e9e5");
    expect(malformed.ok).toBe(false);
    expect(game.getFen()).toBe(afterWhite);
  });

  test("detects check, checkmate and stalemate", () => {
    const mate = new ChessGame();
    for (const move of [
      "e2e4", "e7e5", "f1c4", "b8c6",
      "d1h5", "g8f6", "h5f7",
    ]) {
      expect(mate.playMove(move).ok).toBe(true);
    }
    const mateState = mate.snapshot();
    expect(mateState.inCheck).toBe(true);
    expect(mateState.isCheckmate).toBe(true);
    expect(mateState.status).toBe("checkmate");
    expect(mateState.isGameOver).toBe(true);
    expect(mateState.legalMoves).toHaveLength(0);

    const check = new ChessGame("7k/8/8/8/8/8/8/6RK w - - 0 1");
    const checkMove = check.playMove("g1g8");
    expect(checkMove.ok).toBe(true);
    expect(check.snapshot().inCheck).toBe(true);
    expect(check.snapshot().status).toBe("check");

    const stalemate = new ChessGame("7k/5Q2/6K1/8/8/8/8/8 b - - 0 1");
    const state = stalemate.snapshot();
    expect(state.isStalemate).toBe(true);
    expect(state.status).toBe("stalemate");
    expect(state.isGameOver).toBe(true);
    expect(state.legalMoves).toHaveLength(0);
  });

  test("detects kingside and queenside castling", () => {
    const fen = "r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R3K2R w KQkq - 0 1";

    const kingside = new ChessGame(fen);
    const short = kingside.playMove("e1g1");
    expect(short.ok).toBe(true);
    if (short.ok) {
      expect(short.move.san).toBe("O-O");
      expect(short.move.uci).toBe("e1g1");
      expect(short.move.isCastle).toBe(true);
      expect(short.move.isKingsideCastle).toBe(true);
    }
    expect(kingside.getBoard()[7]![6]!.type).toBe("k");
    expect(kingside.getBoard()[7]![5]!.type).toBe("r");

    const queenside = new ChessGame(fen);
    const long = queenside.playMove("e1c1");
    expect(long.ok).toBe(true);
    if (long.ok) {
      expect(long.move.san).toBe("O-O-O");
      expect(long.move.isQueensideCastle).toBe(true);
    }
    expect(queenside.getBoard()[7]![2]!.type).toBe("k");
    expect(queenside.getBoard()[7]![3]!.type).toBe("r");
  });

  test("detects en passant", () => {
    const game = new ChessGame(
      "4k3/ppp1p3/8/3pP3/8/8/PPP1PPPP/4K3 w - d6 0 1",
    );
    const result = game.playMove("e5d6");

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.move.san).toBe("exd6");
      expect(result.move.uci).toBe("e5d6");
      expect(result.move.isEnPassant).toBe(true);
      expect(result.move.isCapture).toBe(true);
    }
    expect(game.getBoard()[3]![3]).toBeNull(); // d5 pawn removed
    expect(game.getBoard()[2]![3]!.type).toBe("p"); // white pawn on d6
  });

  test("detects promotion including underpromotion", () => {
    const fen = "4k3/P7/8/8/8/8/8/4K3 w - - 0 1";

    const queen = new ChessGame(fen);
    const promoted = queen.playMove("a7a8q");
    expect(promoted.ok).toBe(true);
    if (promoted.ok) {
      expect(promoted.move.uci).toBe("a7a8q");
      expect(promoted.move.isPromotion).toBe(true);
      expect(promoted.move.san).toContain("a8=Q");
    }
    expect(queen.getBoard()[0]![0]!.type).toBe("q");

    const knight = new ChessGame(fen);
    expect(knight.playMove("a7a8n").ok).toBe(true);
    expect(knight.getBoard()[0]![0]!.type).toBe("n");
  });

  test("undo, redo and branching", () => {
    const game = new ChessGame();
    expect(game.playMove("e2e4").ok).toBe(true);
    const afterE4 = game.getFen();
    expect(game.playMove("e7e5").ok).toBe(true);

    const undone = game.undo();
    expect(undone.ok).toBe(true);
    expect(game.getFen()).toBe(afterE4);
    expect(game.getTurn()).toBe("b");
    expect(game.snapshot().canRedo).toBe(true);

    const redone = game.redo();
    expect(redone.ok).toBe(true);
    expect(game.getFen()).not.toBe(afterE4);
    expect(game.getTurn()).toBe("w");

    expect(game.undo().ok).toBe(true);
    expect(game.undo().ok).toBe(true);
    expect(game.snapshot().cursor).toBe(0);
    expect(game.snapshot().canRedo).toBe(true);
    expect(game.redo().ok).toBe(true);
    expect(game.redo().ok).toBe(true);
    expect(game.snapshot().cursor).toBe(2);

    expect(game.undo().ok).toBe(true);
    const alternative = game.playMove("e7e6");
    expect(alternative.ok).toBe(true);
    expect(game.getHistory().map((m) => m.uci)).toEqual(["e2e4", "e7e6"]);
    expect(game.snapshot().canRedo).toBe(false);
  });

  test("legal moves can be filtered per piece square", () => {
    const game = new ChessGame();
    expect(game.getLegalMoves("e2").sort()).toEqual(["e2e3", "e2e4"].sort());
    expect(game.getLegalMoves("d2").sort()).toEqual(["d2d3", "d2d4"].sort());
    expect(game.getLegalMoves("e4")).toEqual([]);
  });

  test("PGN export/import round-trip, headers and undo-aware output", () => {
    const game = new ChessGame();
    game.setHeader("Event", "Test Match");
    for (const move of ["e2e4", "e7e5", "g1f3"]) {
      expect(game.playMove(move).ok).toBe(true);
    }

    const pgn = game.exportPgn();
    expect(pgn).toContain("e4 e5");
    expect(pgn).toContain("Nf3");
    expect(pgn).toContain('[Event "Test Match"]');

    const imported = new ChessGame();
    imported.importPgn(pgn);
    expect(imported.getFen()).toBe(game.getFen());
    expect(imported.getHistory().map((m) => m.uci)).toEqual([
      "e2e4", "e7e5", "g1f3",
    ]);
    expect(imported.getHeaders().Event).toBe("Test Match");
    expect(imported.exportPgn()).toBe(pgn);

    game.undo();
    expect(game.exportPgn()).not.toContain("Nf3");
  });

  test("provides an engine-ready position after each move", () => {
    const game = new ChessGame();
    game.playMove("e2e4");
    game.playMove("e7e5");

    const position = game.getEnginePosition();
    expect(position.fen).toBe(game.getFen());
    expect(position.uciMoves).toEqual(["e2e4", "e7e5"]);
    expect(position.uciPositionCommand).toBe(
      `position fen ${STANDARD_FEN} moves e2e4 e7e5`,
    );
  });
});

test("takeBack discards moves so they cannot be saved or redone", () => {
  const game = new ChessGame();
  game.playMove("e2e4");
  game.playMove("e7e5");
  game.playMove("g1f3");

  const afterE4 = new ChessGame();
  afterE4.playMove("e2e4");
  const takeback = game.takeBack(2);

  expect(takeback.ok).toBe(true);
  expect(game.getHistory().map((move) => move.uci)).toEqual(["e2e4"]);
  expect(takeback.snapshot.cursor).toBe(1);
  expect(takeback.snapshot.canRedo).toBe(false);
  expect(game.getFen()).toBe(afterE4.getFen());
  expect(game.exportFullPgn()).toContain("e4");
  expect(game.exportFullPgn()).not.toContain("Nf3");

  // The shortened line continues normally, with no hidden branch.
  expect(game.playMove("e7e5").ok).toBe(true);
  expect(game.getHistory().map((move) => move.uci)).toEqual(["e2e4", "e7e5"]);

  // More plies than exist clears the game without throwing.
  expect(game.takeBack(99).ok).toBe(true);
  expect(game.getHistory()).toHaveLength(0);
  expect(game.snapshot().cursor).toBe(0);
  expect(game.getFen()).toBe(STANDARD_FEN);

  // Nothing to take back is a no-op, not an error state.
  expect(game.takeBack().ok).toBe(false);
  expect(game.snapshot().cursor).toBe(0);
});
