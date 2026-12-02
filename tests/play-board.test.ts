import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { ChessGame, STANDARD_FEN } from "../src/chess";

const app = readFileSync("web/app.ts", "utf8");

test("play board renders the dedicated play game, not the analysis game", () => {
  const render = app.slice(
    app.indexOf("function renderBoard"),
    app.indexOf("function renderArrows"),
  );
  expect(render).toContain(
    "const displayGame = playEnabled ? playReviewGame ?? playGame ?? game : game",
  );
  expect(render).toContain("displayBoard(displayGame, boardSession.previewFen)");
  expect(render).toContain("boardViewModel(");
  const view = readFileSync("web/boardViewModel.ts", "utf8");
  expect(view).toContain("source.getBoard()");
});

test("tap path goes through chess.js legality and the play game", () => {
  const click = app.slice(
    app.indexOf("function handleSquareClick"),
    app.indexOf("function showPreview"),
  );
  expect(click).toContain("const activeGame = playEnabled && playGame ? playGame : game");
  expect(click).toContain("boardSession.select(square, activeGame.getLegalMoves(square))");
  expect(click).toContain("commitMove(`${selected}${square}`)");
  expect(click).toContain("if (playBusy && playAutoApply) return");
  const commit = app.slice(
    app.indexOf("function commitMove"),
    app.indexOf("function handleSquareClick"),
  );
  expect(commit).toContain("playCommitMove(uci)");
});

test("a real legal move updates the board and FEN through chess.js", () => {
  const game = new ChessGame();
  expect(game.getFen()).toBe(STANDARD_FEN);
  const e4 = game.playMove("e2e4");
  expect(e4.ok).toBe(true);
  expect(game.getFen()).not.toBe(STANDARD_FEN);
  expect(game.getTurn()).toBe("b");
  expect(game.getBoard()[4]![4]!.type).toBe("p");
});

test("knight move, capture and illegal move are handled by chess.js", () => {
  const game = new ChessGame();
  expect(game.playMove("g1f3").ok).toBe(true);
  expect(game.getBoard()[5]![5]!.type).toBe("n");

  const illegal = game.playMove("e2e5");
  expect(illegal.ok).toBe(false);
  expect(game.getFen()).not.toContain("4P3");

  const captureGame = new ChessGame();
  captureGame.playMove("e2e4");
  captureGame.playMove("d7d5");
  const capture = captureGame.playMove("e4d5");
  expect(capture.ok).toBe(true);
  expect(captureGame.getBoard()[3]![3]!.type).toBe("p");
});

test("castling, en passant, promotion, mate and stalemate use real rules", () => {
  const castling = new ChessGame("r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R3K2R w KQkq - 0 1");
  expect(castling.playMove("e1g1").ok).toBe(true);

  const enPassant = new ChessGame("4k3/ppp1p3/8/3pP3/8/8/PPP1PPPP/4K3 w - d6 0 1");
  expect(enPassant.playMove("e5d6").ok).toBe(true);

  const promotion = new ChessGame("4k3/P7/8/8/8/8/8/4K3 w - - 0 1");
  expect(promotion.playMove("a7a8q").ok).toBe(true);

  const mate = new ChessGame();
  for (const move of ["e2e4", "e7e5", "f1c4", "b8c6", "d1h5", "g8f6", "h5f7"]) {
    expect(mate.playMove(move).ok).toBe(true);
  }
  expect(mate.snapshot().isCheckmate).toBe(true);

  const stalemate = new ChessGame("7k/5Q2/6K1/8/8/8/8/8 b - - 0 1");
  expect(stalemate.snapshot().isStalemate).toBe(true);
});

test("engine move is applied to the play board and matches the green arrow", () => {
  const poll = app.slice(app.indexOf("async function pollPlay"), app.indexOf("function playCommitMove"));
  expect(poll).toContain("playGame.playMove(result.chosen)");
  expect(poll).toContain('playMode === "pvp" || playGame?.snapshot().turn === playHumanColor');
  const strength = readFileSync("src/shared/playStrength.ts", "utf8");
  expect(strength).toContain("arrows: [bestmove, ...rest.map");
  expect(strength).toContain("arrows: ordered.map((item) => item.uci)");
});

test("entering play mode lets Stockfish move first when the human is Black", () => {
  const enter = app.slice(
    app.indexOf("function activatePlayGame"),
    app.indexOf("async function enterPlayMode"),
  );
  expect(enter).toContain('playMode === "ai" && source.snapshot().turn !== playHumanColor');
});

test("play history is browsable through a read-only review clone", () => {
  expect(app).toContain("function enterPlayReview");
  expect(app).toContain("clone.importPgn(playGame.exportFullPgn())");
  expect(app).toContain("playReviewGame ?? enterPlayReview()");
  expect(app).toContain("function exitPlayReview");
  expect(app).toContain('"Return to live"');
  expect(app).toContain("void api.playStop()");
  expect(app).toContain(
    "if (!playEnabled || !playGame || playReviewGame || playOutcome) return;",
  );
  expect(app).toContain("playGame.playMove(uci)");
});

test("play result controls record resign, draw and rematch locally", () => {
  expect(app).toContain("function resignPlay");
  expect(app).toContain('saveResult.value = winner === "w" ? "1-0" : "0-1"');
  expect(app).toContain("function drawPlay");
  expect(app).toContain('saveResult.value = "1/2-1/2"');
  expect(app).toContain("function rematchPlay");
  expect(app).toContain("btnPlayResign?.addEventListener");
  expect(app).toContain("playOutcome");
});
