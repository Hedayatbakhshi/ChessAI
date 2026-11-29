import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { mkdir, mkdtemp, rm } from "node:fs/promises";
import { join } from "node:path";
import { ChessGame } from "../src/chess/game";
import {
  coordinateFor,
  normalizePlayerColor,
  orderedSquares,
  squareCenter,
  squareFromViewIndex,
} from "../src/shared/orientation";
import { GameStore, gameSignature, type SaveGameInput } from "../src/storage/gameStore";
import { payloadFromGame } from "../src/storage/pgn";
import { isLightSquare } from "../web/boardPattern";

const FILES = "abcdefgh";

function draft(playerColor?: "w" | "b"): SaveGameInput {
  const game = new ChessGame();
  for (const uci of ["e2e4", "e7e5", "g1f3", "b8c6"]) {
    expect(game.playMove(uci).ok).toBe(true);
  }
  const payload = payloadFromGame(game, {
    white: "آلیس",
    black: "بوب",
    result: "*",
  });
  return {
    white: payload.white,
    black: payload.black,
    result: payload.result,
    fen: payload.fen,
    startFen: payload.startFen,
    moves: payload.moves,
    pgn: payload.pgn,
    headers: payload.headers,
    playerColor,
  };
}

async function tempStore(): Promise<{ root: string; cleanup: () => Promise<void> }> {
  await mkdir("data/games", { recursive: true });
  const root = await mkdtemp(join("data", "games", ".test-orientation-"));
  return { root, cleanup: () => rm(root, { recursive: true, force: true }) };
}

test("white player: white stays at the bottom with standard coordinates", () => {
  const squares = orderedSquares("w");
  expect(squares[0]).toBe("a8");
  expect(squares[7]).toBe("h8");
  expect(squares[56]).toBe("a1");
  expect(squares[63]).toBe("h1");

  expect(squareCenter("a1", "w")).toEqual({ x: 50, y: 750 });
  expect(squareCenter("h1", "w")).toEqual({ x: 750, y: 750 });
  expect(coordinateFor("a1", "w")).toEqual({ file: "a", rank: "1" });
  expect(coordinateFor("h1", "w")).toEqual({ file: "h", rank: null });
  expect(coordinateFor("a8", "w")).toEqual({ file: null, rank: "8" });
});

test("black player: the board is rotated exactly 180 degrees", () => {
  const squares = orderedSquares("b");
  expect(squares[0]).toBe("h1");
  expect(squares[7]).toBe("a1");
  expect(squares[56]).toBe("h8");
  expect(squares[63]).toBe("a8");

  // A true 180° rotation puts a8 at bottom-right and h8 at bottom-left.
  expect(squareCenter("a8", "b")).toEqual({ x: 750, y: 750 });
  expect(squareCenter("h8", "b")).toEqual({ x: 50, y: 750 });
  expect(squareCenter("h1", "b")).toEqual({ x: 50, y: 50 });
  expect(coordinateFor("a8", "b")).toEqual({ file: "a", rank: null });
  expect(coordinateFor("h8", "b")).toEqual({ file: "h", rank: "8" });
});

test("all 64 real squares map one-to-one in both orientations", () => {
  for (const color of ["w", "b"] as const) {
    const squares = orderedSquares(color);
    expect(squares).toHaveLength(64);
    expect(new Set(squares).size).toBe(64);
    for (let index = 0; index < 64; index++) {
      expect(squares[index]).toBe(squareFromViewIndex(index, color));
      const file = FILES.indexOf(squares[index]![0]!);
      const rank = Number(squares[index]![1]);
      expect(isLightSquare(file, rank)).toBe((file + rank) % 2 === 0);
    }
  }
});

test("touch mapping uses real data-square values in both orientations", () => {
  const app = readApp();
  const board = readFileSync("web/components/Board.tsx", "utf8");
  const view = readFileSync("web/boardViewModel.ts", "utf8");
  expect(view).toContain("orderedSquares(input.playerColor)");
  expect(board).toContain("data-square={view.square}");
  expect(app).toContain("handleSquareClick(squareEl.dataset.square)");
  expect(app).not.toContain("style.transform = \"rotate(180deg)\"");

  // Visual index 63 is h1 for White and a8 for Black; the click still carries
  // that real square, so chess.js receives the same move in both orientations.
  expect(squareFromViewIndex(63, "w")).toBe("h1");
  expect(squareFromViewIndex(63, "b")).toBe("a8");
});

test("Stockfish arrow endpoints follow the orientation, PV strings do not", () => {
  const app = readApp();
  expect(app).toContain("squareCenter(move.slice(0, 2), playerColor)");
  expect(app).toContain("squareCenter(move.slice(2, 4), playerColor)");

  const pv = ["e2e4", "e2e4", "g1f3"];
  expect(squareCenter(pv[0]!.slice(0, 2), "w")).toEqual({ x: 450, y: 650 });
  expect(squareCenter(pv[0]!.slice(2, 4), "w")).toEqual({ x: 450, y: 450 });
  expect(squareCenter(pv[0]!.slice(0, 2), "b")).toEqual({ x: 350, y: 150 });
  expect(squareCenter(pv[0]!.slice(2, 4), "b")).toEqual({ x: 350, y: 350 });
});

test("castling and en passant keep real squares while display centers rotate", () => {
  const castle = new ChessGame();
  for (const uci of ["e2e4", "e7e5", "g1f3", "b8c6", "f1c4", "g8f6", "e1g1"]) {
    expect(castle.playMove(uci).ok).toBe(true);
  }
  const castleMove = castle.getHistory().at(-1)!;
  expect(castleMove.uci).toBe("e1g1");
  expect(squareCenter("e1", "w")).toEqual({ x: 450, y: 750 });
  expect(squareCenter("g1", "w")).toEqual({ x: 650, y: 750 });
  expect(squareCenter("e1", "b")).toEqual({ x: 350, y: 50 });
  expect(squareCenter("g1", "b")).toEqual({ x: 150, y: 50 });

  const enPassant = new ChessGame();
  for (const uci of ["e2e4", "a7a6", "e4e5", "d7d5", "e5d6"]) {
    expect(enPassant.playMove(uci).ok).toBe(true);
  }
  const epMove = enPassant.getHistory().at(-1)!;
  expect(epMove.isEnPassant).toBe(true);
  expect(epMove.uci).toBe("e5d6");
  expect(squareCenter("e5", "w")).toEqual({ x: 450, y: 350 });
  expect(squareCenter("d6", "w")).toEqual({ x: 350, y: 250 });
  expect(squareCenter("e5", "b")).toEqual({ x: 350, y: 450 });
  expect(squareCenter("d6", "b")).toEqual({ x: 450, y: 550 });
});

test("saved games keep player colour; old games default to white", async () => {
  const { root, cleanup } = await tempStore();
  try {
    const store = new GameStore(root);
    const saved = await store.save({ ...draft("b"), playerColor: "b" });
    const old = await store.save(draft(), { allowDuplicate: true });
    expect(saved.ok).toBe(true);
    expect(old.ok).toBe(true);
    if (!saved.ok || !old.ok) throw new Error("save failed");

    expect(saved.game.playerColor).toBe("b");
    expect(old.game.playerColor).toBeUndefined();
    expect(normalizePlayerColor(saved.game.playerColor)).toBe("b");
    expect(normalizePlayerColor(old.game.playerColor)).toBe("w");
    expect(normalizePlayerColor(undefined)).toBe("w");

    // Colour is display-only: it must not invalidate an attached analysis.
    expect(gameSignature(draft("b"))).toBe(gameSignature(draft()));
    const app = readApp();
    expect(app).toContain("playerColor,");
  } finally {
    await cleanup();
  }
});

test("saved-game review produces the same FEN in either orientation", async () => {
  const { root, cleanup } = await tempStore();
  try {
    const store = new GameStore(root);
    for (const color of ["w", "b"] as const) {
      const saved = await store.save({ ...draft(color), playerColor: color }, {
        allowDuplicate: true,
      });
      expect(saved.ok).toBe(true);
      if (!saved.ok) continue;

      const record = await store.get(saved.game.id);
      expect(record).not.toBeNull();
      const viewedColor = normalizePlayerColor(record!.playerColor);
      expect(viewedColor).toBe(color);

      const snapshot = new ChessGame().importPgn(record!.pgn);
      expect(snapshot.fen).toBe(record!.fen);
      const last = orderedSquares(viewedColor).at(-1)!;
      expect(squareFromViewIndex(63, viewedColor)).toBe(last);
    }
  } finally {
    await cleanup();
  }
});

test("orientation helpers never mutate FEN or PGN", () => {
  const game = new ChessGame();
  for (const uci of ["e2e4", "e7e5", "g1f3", "b8c6", "f1c4", "g8f6", "e1g1"]) {
    expect(game.playMove(uci).ok).toBe(true);
  }
  const fen = game.getFen();
  const pgn = game.exportFullPgn();
  const moves = game.getHistory().map((move) => move.uci);

  for (const color of ["w", "b"] as const) {
    orderedSquares(color);
    for (const square of orderedSquares(color)) {
      squareCenter(square, color);
      coordinateFor(square, color);
    }
  }

  expect(game.getFen()).toBe(fen);
  expect(game.exportFullPgn()).toBe(pgn);
  expect(game.getHistory().map((move) => move.uci)).toEqual(moves);
  expect(pgn).toContain("O-O");
});

function readApp(): string {
  return readFileSync("web/app.ts", "utf8");
}
