import { expect, test } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { join } from "node:path";
import { readFileSync } from "node:fs";
import {
  applyMoveClock,
  clockToSaved,
  createClockForSide,
  pauseClock,
  resumeSavedClockForPlay,
  type ClockConfig,
} from "../src/shared/clock";
import { ChessGame } from "../src/chess/game";
import { GameStore } from "../src/storage/gameStore";
import type { SaveGameInput } from "../src/storage/gameStore";
import { payloadFromGame } from "../src/storage/pgn";

const config: ClockConfig = { initialSeconds: 180, incrementSeconds: 2 };
const app = readFileSync("web/app.ts", "utf8");

test("PvP: each successful move switches the clock and adds increment once", () => {
  const game = new ChessGame();
  let clock = createClockForSide(config, game.snapshot().turn, 1_000);

  // Human White: 10s elapsed, then +2s increment exactly once.
  expect(game.playMove("e2e4").ok).toBe(true);
  clock = applyMoveClock(clock, "w", 11_000);
  expect(clock.active).toBe("b");
  expect(clock.whiteRemainingMs).toBe(172_000);
  expect(clock.deadlineAt).toBe(11_000 + 180_000);

  // Human Black: 5s elapsed on Black's clock, then +2s.
  expect(game.playMove("e7e5").ok).toBe(true);
  clock = applyMoveClock(clock, "b", 16_000);
  expect(clock.active).toBe("w");
  expect(clock.blackRemainingMs).toBe(177_000);
  expect(clock.deadlineAt).toBe(16_000 + 172_000);
});

test("PvE: engine reply switches the clock exactly like a human move", () => {
  const game = new ChessGame();
  game.playMove("e2e4");
  let clock = createClockForSide(config, "b", 1_000);
  game.playMove("e7e5");
  clock = applyMoveClock(clock, "b", 3_000);
  expect(clock.active).toBe("w");
  expect(clock.blackRemainingMs).toBe(180_000); // (180-2)+2
  expect(clock.deadlineAt).toBe(3_000 + 180_000);
});

test("an illegal move cannot be applied to the clock", () => {
  const clock = createClockForSide(config, "w", 1_000);
  const unchanged = applyMoveClock(clock, "b", 1_000);
  expect(unchanged).toBe(clock);
  expect(unchanged.active).toBe("w");
  expect(unchanged.whiteRemainingMs).toBe(180_000);
  expect(unchanged.incrementSeconds).toBe(2);
});

test("a paused play clock stays paused after a successful move", () => {
  const paused = pauseClock(createClockForSide(config, "w", 1_000), 3_000);
  const after = applyMoveClock(paused, "w", 5_000);
  expect(after.running).toBe(false);
  expect(after.deadlineAt).toBeNull();
  expect(after.active).toBe("b");
  expect(after.whiteRemainingMs).toBe(180_000); // 178 frozen + 2 increment
});

test("Resume restores remaining time, config, active side and increment", () => {
  const saved = {
    initialSeconds: 180,
    incrementSeconds: 2,
    whiteRemainingMs: 65_000,
    blackRemainingMs: 90_000,
    active: "w",
    winner: null,
  };
  const resumed = resumeSavedClockForPlay(saved, "b", { initialSeconds: 300, incrementSeconds: 0 }, 10_000);
  expect(resumed.running).toBe(true);
  expect(resumed.active).toBe("b");
  expect(resumed.whiteRemainingMs).toBe(65_000);
  expect(resumed.blackRemainingMs).toBe(90_000);
  expect(resumed.initialSeconds).toBe(180);
  expect(resumed.incrementSeconds).toBe(2);
  expect(resumed.deadlineAt).toBe(10_000 + 90_000);
});

test("old records without clock keep the previous fresh-clock behaviour", () => {
  const resumed = resumeSavedClockForPlay(null, "b", { initialSeconds: 300, incrementSeconds: 0 }, 10_000);
  expect(resumed.running).toBe(true);
  expect(resumed.active).toBe("b");
  expect(resumed.whiteRemainingMs).toBe(300_000);
  expect(resumed.blackRemainingMs).toBe(300_000);
  expect(resumed.deadlineAt).toBe(310_000);
});

test("a flagged saved clock remains frozen on resume", () => {
  const saved = {
    initialSeconds: 60,
    incrementSeconds: 0,
    whiteRemainingMs: 0,
    blackRemainingMs: 40_000,
    active: null,
    winner: "b",
  };
  const resumed = resumeSavedClockForPlay(saved, "w", config, 10_000);
  expect(resumed.running).toBe(false);
  expect(resumed.winner).toBe("b");
  expect(resumed.deadlineAt).toBeNull();
});

function inputWithClock(clock: ReturnType<typeof clockToSaved>): SaveGameInput {
  const chess = new ChessGame();
  chess.playMove("e2e4");
  const payload = payloadFromGame(chess, { white: "A", black: "B", result: "*" }, true);
  return {
    white: payload.white,
    black: payload.black,
    result: payload.result,
    fen: payload.fen,
    startFen: payload.startFen,
    moves: payload.moves,
    pgn: payload.pgn,
    headers: payload.headers,
    clock,
  };
}

test("re-saving a resumed game with the same frozen clock is reported unchanged", async () => {
  const root = await mkdtemp(join("data", "games", ".test-playclock-"));
  const store = new GameStore(root);
  try {
    const savedClock = clockToSaved(createClockForSide(config, "b", 1_000), 2_000);
    const saved = await store.save(inputWithClock(savedClock));
    expect(saved.ok).toBe(true);
    if (!saved.ok) throw new Error("save failed");
    const updated = await store.update(saved.game.id, inputWithClock(savedClock));
    expect(updated.ok).toBe(true);
    if (!updated.ok) throw new Error("update failed");
    expect(updated.unchanged).toBe(true);
    expect(updated.game.clock).toEqual(savedClock);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("play-mode clock wiring applies after successful human and engine moves", () => {
  expect(app).toContain("applyPlayClockForMove(mover)");
  expect(app).toContain("resumeSavedClockForPlay(");
  expect(app).toContain("clock: savedClockValue");
  expect(app).toContain("playResumeClock !== null");
});
