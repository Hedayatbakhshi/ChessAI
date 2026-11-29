import { expect, test } from "bun:test";
import { Chess, ChessGame } from "../src/chess/browser";
import {
  boardViewModel,
  displayBoard,
  pieceAt,
  type BoardSquareView,
} from "../web/boardViewModel";
import { createBoardSession, sessionOrientation } from "../web/session";

function squareView(squares: BoardSquareView[], square: string): BoardSquareView {
  const found = squares.find((view) => view.square === square);
  if (!found) throw new Error(`missing square ${square}`);
  return found;
}

test("selecting a piece marks it and the legal destinations from chess.js", () => {
  const game = new ChessGame();
  const session = createBoardSession();
  session.select("e2", game.getLegalMoves("e2"));

  const squares = boardViewModel({
    board: game.getBoard(),
    playerColor: "w",
    selected: session.selected,
    targets: session.targets,
    preview: false,
    currentMove: null,
    inCheck: false,
    turn: "w",
  });

  expect(squareView(squares, "e2").selected).toBe(true);
  expect(squareView(squares, "e2").piece).toMatchObject({ type: "p", color: "w" });
  expect(squareView(squares, "e3").target).toBe(true);
  expect(squareView(squares, "e4").target).toBe(true);
  expect(squareView(squares, "d2").selected).toBe(false);
  expect(squareView(squares, "d2").target).toBe(false);

  expect(session.targets).toContain("e2e4");
  expect(session.targets).not.toContain("e2e5");
});

test("illegal and empty selections produce no targets", () => {
  const game = new ChessGame();
  expect(pieceAt(game.getBoard(), "e5")).toBeNull();
  expect(game.getLegalMoves("e5")).toEqual([]);

  const session = createBoardSession();
  session.select("e2", game.getLegalMoves("e2"));
  session.clearSelection();
  expect(session.selected).toBeNull();
  expect(session.targets).toEqual([]);

  const squares = boardViewModel({
    board: game.getBoard(),
    playerColor: "w",
    selected: session.selected,
    targets: session.targets,
    preview: false,
    currentMove: null,
    inCheck: false,
    turn: "w",
  });
  expect(squares.some((view) => view.selected || view.target)).toBe(false);
});

test("orientation orders the same 64 real squares for both sides", () => {
  const game = new ChessGame();
  const white = boardViewModel({
    board: game.getBoard(),
    playerColor: "w",
    selected: null,
    targets: [],
    preview: false,
    currentMove: null,
    inCheck: false,
    turn: "w",
  });
  const black = boardViewModel({
    board: game.getBoard(),
    playerColor: "b",
    selected: null,
    targets: [],
    preview: false,
    currentMove: null,
    inCheck: false,
    turn: "w",
  });

  expect(white).toHaveLength(64);
  expect(white[0]!.square).toBe("a8");
  expect(white[63]!.square).toBe("h1");
  expect(black[0]!.square).toBe("h1");
  expect(black[63]!.square).toBe("a8");

  expect(squareView(white, "a1").coordinates).toEqual({ file: "a", rank: "1" });
  expect(squareView(black, "a8").coordinates).toEqual({ file: "a", rank: null });
  expect(squareView(white, "a8").piece).toMatchObject({ type: "r", color: "b" });
});

test("a saved game keeps its own orientation; other views follow the player colour", () => {
  expect(
    sessionOrientation({ activeGameId: "game-1", savedBoardOrientation: "b", playerColor: "w" }),
  ).toBe("b");
  expect(
    sessionOrientation({ activeGameId: "game-1", savedBoardOrientation: null, playerColor: "w" }),
  ).toBe("w");
  expect(
    sessionOrientation({ activeGameId: null, savedBoardOrientation: "b", playerColor: "w" }),
  ).toBe("w");
  expect(
    sessionOrientation({ activeGameId: null, savedBoardOrientation: null, playerColor: "b" }),
  ).toBe("b");
});

test("the last move and an in-check king are marked on the live position", () => {
  const game = new ChessGame();
  expect(game.playMove("e2e4").ok).toBe(true);
  const snapshot = game.snapshot();
  const squares = boardViewModel({
    board: snapshot.board,
    playerColor: "w",
    selected: null,
    targets: [],
    preview: false,
    currentMove: snapshot.moves[0]!,
    inCheck: snapshot.inCheck,
    turn: snapshot.turn,
  });
  expect(squareView(squares, "e2").lastMove).toBe(true);
  expect(squareView(squares, "e4").lastMove).toBe(true);
  expect(squareView(squares, "d2").lastMove).toBe(false);

  const checked = new ChessGame("4k3/8/8/8/8/8/8/4R1K1 b - - 0 1").snapshot();
  const checkedSquares = boardViewModel({
    board: checked.board,
    playerColor: "w",
    selected: null,
    targets: [],
    preview: false,
    currentMove: null,
    inCheck: checked.inCheck,
    turn: checked.turn,
  });
  expect(checked.inCheck).toBe(true);
  expect(squareView(checkedSquares, "e8").check).toBe(true);
});

test("an engine preview shows its own board and suppresses live-position markers", () => {
  const game = new ChessGame();
  expect(game.playMove("e2e4").ok).toBe(true);
  const preview = new Chess();
  preview.move("e2e4");
  preview.move("e7e5");
  const previewFen = preview.fen();

  const board = displayBoard(game, previewFen);
  expect(pieceAt(board, "e4")).toMatchObject({ type: "p", color: "w" });
  expect(pieceAt(board, "e5")).toMatchObject({ type: "p", color: "b" });
  expect(pieceAt(game.getBoard(), "e5")).toBeNull();
  expect(displayBoard(game, null)).toEqual(game.getBoard());

  const session = createBoardSession();
  session.showPreview({ fen: previewFen, pv: ["e7e5"], title: "خط پیشنهادی" });
  expect(session.previewFen).toBe(previewFen);
  expect(session.previewTitle).toBe("خط پیشنهادی");
  expect(session.selected).toBeNull();

  const squares = boardViewModel({
    board,
    playerColor: "w",
    selected: null,
    targets: ["e7e5"],
    preview: true,
    currentMove: { from: "e2", to: "e4" },
    inCheck: true,
    turn: "w",
  });
  expect(squares.some((view) => view.lastMove)).toBe(false);
  expect(squares.some((view) => view.check)).toBe(false);
  expect(squareView(squares, "e5").piece).toMatchObject({ type: "p", color: "b" });

  session.exitPreview();
  expect(session.previewFen).toBeNull();
  expect(session.previewTitle).toBe("");
});
