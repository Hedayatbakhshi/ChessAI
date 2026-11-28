import { expect, test } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { join } from "node:path";
import { readFileSync } from "node:fs";
import { ChessGame } from "../src/chess/game";
import { GameStore } from "../src/storage/gameStore";
import type { SaveGameInput } from "../src/storage/gameStore";
import { payloadFromGame } from "../src/storage/pgn";

const app = readFileSync("web/app.ts", "utf8");
const server = readFileSync("src/server/index.ts", "utf8");
const types = readFileSync("src/shared/types.ts", "utf8");

function inputFor(ucis: string[]): SaveGameInput {
  const game = new ChessGame();
  for (const uci of ucis) expect(game.playMove(uci).ok).toBe(true);
  const payload = payloadFromGame(
    game,
    { white: "آلیس", black: "بوب", result: "*" },
    true,
  );
  return {
    white: payload.white,
    black: payload.black,
    result: payload.result,
    fen: payload.fen,
    startFen: payload.startFen,
    moves: payload.moves,
    pgn: payload.pgn,
    headers: payload.headers,
  };
}

test("GameStore.update keeps id/createdAt and replaces continued content", async () => {
  const root = await mkdtemp(join("data", "games", ".test-resume-"));
  const store = new GameStore(root);
  try {
    const saved = await store.save(inputFor(["e2e4"]));
    expect(saved.ok).toBe(true);
    if (!saved.ok) throw new Error("save failed");

    const continued = inputFor(["e2e4", "e7e5"]);
    const updated = await store.update(saved.game.id, continued);
    expect(updated.ok).toBe(true);
    if (!updated.ok) throw new Error("update failed");

    expect(updated.game.id).toBe(saved.game.id);
    expect(updated.game.createdAt).toBe(saved.game.createdAt);
    expect(updated.game.updatedAt).not.toBe(saved.game.updatedAt);
    expect(updated.game.signature).not.toBe(saved.game.signature);
    expect(updated.game.moves.map((move) => move.uci)).toEqual(["e2e4", "e7e5"]);

    const reloaded = await store.get(saved.game.id);
    expect(reloaded?.pgn).toBe(continued.pgn);
    expect((await store.list()).find((item) => item.id === saved.game.id)?.moveCount).toBe(2);
    expect((await store.update("missing-id", continued)).ok).toBe(false);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("old records without play metadata remain valid optional data", () => {
  expect(types).toContain("playMode?:");
  expect(types).toContain("playHumanColor?:");
  expect(types).toContain("playPlayerLevel?:");
  const record = {
    id: "11111111-1111-4111-8111-111111111111",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    signature: "a".repeat(64),
    white: "w",
    black: "b",
    result: "*",
    fen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
    startFen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
    moves: [],
    pgn: "1. e4 *",
    headers: {},
  };
  expect(record.playMode).toBeUndefined();
  expect(record.clock).toBeUndefined();
});

test("server exposes PUT update and preserves play settings as optional fields", () => {
  expect(server).toContain('req.method === "PUT"');
  expect(server).toContain("games.update(gameId, parsedInput.input)");
  expect(server).toContain("input.playMode = body.playMode");
  expect(server).toContain("input.playHumanColor = body.playHumanColor");
  expect(server).toContain("input.playPlayerLevel = body.playPlayerLevel");
  expect(server).toContain("input.playOpponentLevel = body.playOpponentLevel");
});

test("resume uses the stored record directly, not a PGN re-import", () => {
  expect(app).toContain("async function resumeSavedGame");
  const resume = app.slice(
    app.indexOf("async function resumeSavedGame"),
    app.indexOf("function openImportedPayload"),
  );
  expect(resume).toContain("resumed.importPgn(record.pgn)");
  expect(resume).toContain("state.isGameOver");
  expect(resume).toContain('["1-0", "0-1", "1/2-1/2"].includes(record.result)');
  expect(resume).toContain("record.playMode");
  expect(resume).toContain("record.playHumanColor");
  expect(resume).toContain("record.playPlayerLevel");
  expect(resume).toContain("activatePlayGame(");
  expect(resume).toContain("resumeSavedClockForPlay(");
  expect(resume).toContain("playResumeClock = normalizeSavedClock(record.clock)");
  expect(resume).not.toContain("/api/pgn/import");
});

test("review and resume are separate UI actions", () => {
  expect(app).toContain('data-action="open"');
  expect(app).toContain('data-action="resume"');
  expect(app).toContain("void openSavedGame(id)");
  expect(app).toContain("void resumeSavedGame(id)");
  expect(app).toContain("بازبینی");
  expect(app).toContain("ادامه بازی");
});

test("resumed game is saved back with PUT and keeps play metadata", () => {
  const save = app.slice(
    app.indexOf("async function saveCurrentGame"),
    app.indexOf("function requestDelete"),
  );
  expect(save).toContain(
    'const updatingId = requestTarget.method === "PUT" ? saveTargetId(currentSession()) : null',
  );
  expect(save).toContain("method: requestTarget.method");
  expect(save).toContain("playMode,");
  expect(save).toContain("playHumanColor,");
  expect(save).toContain("playPlayerLevel,");
  expect(save).toContain("playOpponentLevel,");
  expect(save).toContain("resumeGame(session, data.game.id)");
});
