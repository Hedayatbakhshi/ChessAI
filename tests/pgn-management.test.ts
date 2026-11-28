import { expect, test } from "bun:test";
import { ChessGame, STANDARD_FEN } from "../src/chess/game";
import {
  PgnValidationError,
  parsePgn,
  payloadFromGame,
  payloadFromPgn,
  sameMoves,
  validateResult,
} from "../src/storage/pgn";

function buildPgn(
  moves: string[],
  options: { fen?: string; headers?: Record<string, string> } = {},
): string {
  const game = new ChessGame(options.fen ?? STANDARD_FEN);
  for (const move of moves) {
    const result = game.playMove(move);
    expect(result.ok).toBe(true);
  }
  for (const [key, value] of Object.entries(options.headers ?? {})) {
    game.setHeader(key, value);
  }
  return game.exportFullPgn();
}

test("valid PGN is accepted and rejected input gets a Persian error", () => {
  const pgn = buildPgn(["e2e4", "e7e5"], { headers: { Event: "Test" } });
  expect(payloadFromPgn(pgn).moveCount).toBe(2);

  expect(() => parsePgn("")).toThrow(PgnValidationError);
  expect(() => parsePgn("   ")).toThrow("فایل PGN خالی است.");
  expect(() => parsePgn("this is not pgn")).toThrow(PgnValidationError);
  expect(() => parsePgn("this is not pgn")).toThrow("PGN نامعتبر");
  expect(() => parsePgn("[Event \"x\"]\n")).toThrow("هیچ حرکتی ندارد");
  expect(() => validateResult("2-0")).toThrow("نتیجه بازی نامعتبر است");
  expect(validateResult("1/2-1/2")).toBe("1/2-1/2");
});

test("standard headers are preserved through export and re-import", () => {
  const headers = {
    Event: "دوستانه",
    Site: "ChessAI Offline",
    Date: "2026.11.25",
    White: "آلیس",
    Black: "بوب",
    Result: "1-0",
  };
  const pgn = buildPgn(["e2e4", "e7e5", "g1f3"], { headers });
  const first = payloadFromPgn(pgn);

  for (const [key, value] of Object.entries(headers)) {
    expect(first.headers[key]).toBe(value);
  }
  expect(first.white).toBe("آلیس");
  expect(first.black).toBe("بوب");
  expect(first.result).toBe("1-0");

  const second = payloadFromPgn(first.pgn);
  for (const [key, value] of Object.entries(headers)) {
    expect(second.headers[key]).toBe(value);
  }
  expect(second.moves.map((move) => move.uci)).toEqual(first.moves.map((move) => move.uci));
  expect(second.fen).toBe(first.fen);
  expect(sameMoves(second.moves, first.moves)).toBe(true);
});

test("castling, en passant and promotion survive PGN round-trips", () => {
  const castle = payloadFromPgn(
    buildPgn(["e2e4", "e7e5", "g1f3", "b8c6", "f1c4", "g8f6", "e1g1"]),
  );
  expect(castle.moves.at(-1)?.san).toBe("O-O");
  expect(castle.moves.at(-1)?.isCastle).toBe(true);

  const enPassant = payloadFromPgn(
    buildPgn(["e2e4", "a7a6", "e4e5", "d7d5", "e5d6"]),
  );
  expect(enPassant.moves.at(-1)?.isEnPassant).toBe(true);
  expect(enPassant.pgn).toContain("exd6");

  const promotionFen = "4k3/6P1/8/8/8/8/8/4K3 w - - 0 1";
  const promotion = payloadFromPgn(
    buildPgn(["g7g8q"], { fen: promotionFen }),
  );
  expect(promotion.moves.at(-1)?.isPromotion).toBe(true);
  expect(promotion.moves.at(-1)?.promotion).toBe("q");
  expect(promotion.pgn).toContain("g8=Q");
  expect(payloadFromPgn(promotion.pgn).fen).toBe(promotion.fen);
});

test("save form headers override imported defaults", () => {
  const pgn = buildPgn(["e2e4"], {
    headers: { White: "?", Black: "?", Result: "*" },
  });
  const parsed = parsePgn(pgn);
  const payload = payloadFromGame(
    parsed,
    { white: "سفید", black: "سیاه", result: "0-1" },
    true,
  );

  expect(payload.headers.White).toBe("سفید");
  expect(payload.headers.Black).toBe("سیاه");
  expect(payload.headers.Result).toBe("0-1");
  expect(payload.headers.Event).toBeTruthy();
  expect(payload.headers.Site).toBeTruthy();
  expect(payload.headers.Date).toMatch(/^\d{4}\.\d{2}\.\d{2}$/);
  expect(payload.pgn).toContain('[White "سفید"]');
});

test("full PGN keeps undone moves while normal export follows the cursor", () => {
  const game = new ChessGame();
  game.playMove("e2e4");
  game.playMove("e7e5");
  game.undo();

  expect(game.exportPgn()).toContain("e4");
  expect(game.exportPgn()).not.toContain("e5");
  expect(game.exportFullPgn()).toContain("e4 e5");
  expect(game.getHistory().length).toBe(2);
});

test("review can visit any ply and imported games stay isolated", () => {
  const pgn = buildPgn(["e2e4", "e7e5", "g1f3", "b8c6"]);
  const review = new ChessGame();
  review.importPgn(pgn);

  expect(review.goToPly(0).ok).toBe(true);
  expect(review.getFen()).toBe(STANDARD_FEN);
  expect(review.goToPly(1).snapshot.moves[0]?.san).toBe("e4");
  expect(review.goToPly(2).snapshot.moves[1]?.san).toBe("e5");
  expect(review.goToPly(4).snapshot.cursor).toBe(4);
  expect(review.goToPly(4).snapshot.fen).toBe(review.snapshot().fen);
  expect(review.goToPly(99).ok).toBe(false);

  const other = new ChessGame();
  other.importPgn(buildPgn(["d2d4"]));
  expect(other.getHistory().map((move) => move.uci)).toEqual(["d2d4"]);
  expect(review.getHistory().map((move) => move.uci)).toEqual([
    "e2e4",
    "e7e5",
    "g1f3",
    "b8c6",
  ]);
});
