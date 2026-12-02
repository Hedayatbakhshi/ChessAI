import { expect, test } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { join } from "node:path";
import { ChessGame } from "../src/chess/game";
import { GameStore } from "../src/storage/gameStore";
import { payloadFromGame } from "../src/storage/pgn";
import {
  alignClockSide,
  applyMoveClock,
  clockFromSaved,
  clockToSaved,
  clockView,
  createClock,
  createClockForSide,
  defaultSavedClock,
  flagClock,
  formatClock,
  normalizeClockConfig,
  normalizeSavedClock,
  pauseClock,
  resumeClock,
  CLOCK_PRESETS_SECONDS,
} from "../src/shared/clock";

const T0 = 1_000_000;

test("presets include 1/3/5/10/15 minutes", () => {
  expect([...CLOCK_PRESETS_SECONDS]).toEqual([60, 180, 300, 600, 900]);
});

test("config normalization clamps unsafe values and supports 3+2 and 5+3", () => {
  expect(normalizeClockConfig({ initialSeconds: 180, incrementSeconds: 2 })).toEqual({
    initialSeconds: 180,
    incrementSeconds: 2,
  });
  expect(normalizeClockConfig({ initialSeconds: 300, incrementSeconds: 3 })).toEqual({
    initialSeconds: 300,
    incrementSeconds: 3,
  });
  expect(normalizeClockConfig({ initialSeconds: -5, incrementSeconds: 999 })).toEqual({
    initialSeconds: 10,
    incrementSeconds: 60,
  });
  expect(normalizeClockConfig(null).initialSeconds).toBe(300);
});

test("new game starts White's clock immediately with the configured time", () => {
  const clock = createClock({ initialSeconds: 180, incrementSeconds: 0 }, T0);
  expect(clock.running).toBe(true);
  expect(clock.active).toBe("w");
  expect(clock.deadlineAt).toBe(T0 + 180_000);
  expect(clockView(clock, T0).whiteMs).toBe(180_000);
  expect(clockView(clock, T0).blackMs).toBe(180_000);
});

test("pause freezes both clocks; resume shifts the deadline by real elapsed time", () => {
  const clock = createClock({ initialSeconds: 300, incrementSeconds: 0 }, T0);
  const paused = pauseClock(clock, T0 + 30_000);
  expect(paused.running).toBe(false);
  expect(paused.deadlineAt).toBeNull();
  expect(paused.whiteRemainingMs).toBe(270_000);

  // No time passes in the label while paused.
  expect(clockView(paused, T0 + 600_000).whiteMs).toBe(270_000);

  const resumed = resumeClock(paused, T0 + 900_000);
  expect(resumed.running).toBe(true);
  expect(resumed.deadlineAt).toBe(T0 + 900_000 + 270_000);
  expect(clockView(resumed, T0 + 900_000).whiteMs).toBe(270_000);
});

test("a legal move switches the clock and applies the increment to the mover", () => {
  // 3+2: White spent 10s, gains 2s; Black's 180s clock starts at move time.
  const clock = createClock({ initialSeconds: 180, incrementSeconds: 2 }, T0);
  const moved = applyMoveClock(clock, "w", T0 + 10_000);
  expect(moved.active).toBe("b");
  expect(moved.running).toBe(true);
  expect(moved.deadlineAt).toBe(T0 + 10_000 + 180_000);
  expect(moved.whiteRemainingMs).toBe(172_000); // (180-10)+2
  expect(moved.blackRemainingMs).toBe(180_000);

  const back = applyMoveClock(moved, "b", T0 + 15_000);
  expect(back.active).toBe("w");
  expect(back.whiteRemainingMs).toBe(172_000); // untouched while Black moved
  expect(back.blackRemainingMs).toBe(177_000); // (180-5)+2 to the mover
});

test("5+3 keeps a paused clock paused after a legal move", () => {
  const clock = pauseClock(
    createClock({ initialSeconds: 300, incrementSeconds: 3 }, T0),
    T0 + 20_000,
  );
  const moved = applyMoveClock(clock, "w", T0 + 40_000);
  expect(moved.active).toBe("b");
  expect(moved.running).toBe(false);
  expect(moved.deadlineAt).toBeNull();
  expect(moved.whiteRemainingMs).toBe(283_000); // (300-20)+3
  expect(moved.blackRemainingMs).toBe(300_000);
});

test("an illegal/wrong-side move never changes the clock", () => {
  const clock = createClock({ initialSeconds: 60, incrementSeconds: 5 }, T0);
  // The UI only calls applyMoveClock after chess.js confirms legality; if the
  // wrong side is supplied, the state machine is a no-op (except freezing).
  const before = clockView(clock, T0 + 3_000);
  const unchanged = applyMoveClock(clock, "b", T0 + 3_000);
  expect(unchanged.active).toBe(before.active);
  expect(unchanged.winner).toBeNull();
  expect(unchanged.deadlineAt).toBe(clock.deadlineAt);
  expect(unchanged.whiteRemainingMs).toBe(clock.whiteRemainingMs);
  expect(unchanged.blackRemainingMs).toBe(clock.blackRemainingMs);
});

test("flag ends the game with the opponent as winner and idempotently stops", () => {
  const clock = createClock({ initialSeconds: 60, incrementSeconds: 0 }, T0);
  const flagged = flagClock(clock, T0 + 70_000);
  expect(flagged.winner).toBe("b");
  expect(flagged.active).toBeNull();
  expect(flagged.running).toBe(false);
  expect(flagged.deadlineAt).toBeNull();
  expect(flagged.whiteRemainingMs).toBe(0);
  // Flagging again does not change the winner.
  expect(flagClock(flagged, T0 + 80_000).winner).toBe("b");
});

test("background time counts: a large Date.now() jump flags the side to move", () => {
  const clock = createClock({ initialSeconds: 60, incrementSeconds: 0 }, T0);
  // Simulate the tab being in the background and returning after 2 minutes.
  const after = clockView(clock, T0 + 120_000);
  expect(after.whiteMs).toBe(0);
  expect(after.running).toBe(true); // still authoritative until tick flags it
  const flagged = flagClock(clock, T0 + 120_000);
  expect(flagged.winner).toBe("b");
});

test("a clock for an imported game starts with the actual side to move", () => {
  const white = createClockForSide({ initialSeconds: 300, incrementSeconds: 0 }, "w", T0);
  expect(white.active).toBe("w");
  expect(white.deadlineAt).toBe(T0 + 300_000);

  const black = createClockForSide({ initialSeconds: 180, incrementSeconds: 2 }, "b", T0);
  expect(black.active).toBe("b");
  expect(black.deadlineAt).toBe(T0 + 180_000);
  expect(clockView(black, T0).whiteMs).toBe(180_000);
  expect(clockView(black, T0).blackMs).toBe(180_000);
  expect(clockView(black, T0).running).toBe(true);
});

test("saved clock is frozen and reloads without a running deadline", () => {
  const clock = createClock({ initialSeconds: 300, incrementSeconds: 3 }, T0);
  const moved = applyMoveClock(clock, "w", T0 + 12_000);
  const saved = clockToSaved(moved, T0 + 15_000);
  expect(saved.running).toBeUndefined(); // frozen representation has no live fields
  expect(saved.active).toBe("b");
  expect(saved.whiteRemainingMs).toBe(291_000); // (300-12)+3
  expect(saved.winner).toBeNull();

  const reloaded = clockFromSaved(saved);
  expect(reloaded.running).toBe(false);
  expect(reloaded.deadlineAt).toBeNull();
  // Review mode: the clock does not move regardless of wall-clock time.
  expect(clockView(reloaded, T0 + 999_999).blackMs).toBe(saved.blackRemainingMs);
  expect(clockView(reloaded, T0 + 999_999).whiteMs).toBe(saved.whiteRemainingMs);
});

test("an old game without clock data gets a sane default, frozen in review", () => {
  const fallback = defaultSavedClock();
  const reloaded = clockFromSaved(normalizeSavedClock(null) ?? fallback);
  expect(reloaded.initialSeconds).toBe(300);
  expect(reloaded.incrementSeconds).toBe(0);
  expect(reloaded.running).toBe(false);
  expect(clockView(reloaded, T0 + 10_000).whiteMs).toBe(300_000);
});

test("formatClock renders ceiling seconds as mm:ss", () => {
  expect(formatClock(300_000)).toBe("05:00");
  expect(formatClock(59_400)).toBe("01:00");
  expect(formatClock(0)).toBe("00:00");
});

test("GameStore round-trips a frozen clock without changing the signature", async () => {
  const root = await mkdtemp(join("data", "games", ".test-clock-"));
  const store = new GameStore(root);
  try {
    const chess = new ChessGame();
    expect(chess.playMove("e2e4").ok).toBe(true);
    expect(chess.playMove("e7e5").ok).toBe(true);
    const payload = payloadFromGame(
      chess,
      { white: "سفید", black: "سیاه", result: "*" },
      true,
    );

    const clock = applyMoveClock(
      createClock({ initialSeconds: 300, incrementSeconds: 3 }, T0),
      "w",
      T0 + 10_000,
    );
    const savedClock = clockToSaved(clock, T0 + 12_000);
    const saved = await store.save({
      white: payload.white,
      black: payload.black,
      result: payload.result,
      fen: payload.fen,
      startFen: payload.startFen,
      moves: payload.moves,
      pgn: payload.pgn,
      headers: payload.headers,
      clock: savedClock,
    });
    expect(saved.ok).toBe(true);
    if (!saved.ok) throw new Error("save failed");

    const reloaded = await new GameStore(root).get(saved.game.id);
    expect(reloaded?.clock).toEqual(savedClock);
    expect(reloaded?.signature).toBe(saved.game.signature);

    // A duplicate save with only a different clock is still a duplicate.
    const duplicate = await store.save({
      white: payload.white,
      black: payload.black,
      result: payload.result,
      fen: payload.fen,
      startFen: payload.startFen,
      moves: payload.moves,
      pgn: payload.pgn,
      headers: payload.headers,
      clock: { ...savedClock, whiteRemainingMs: 1 },
    });
    expect(duplicate.ok).toBe(false);

    // Old records without a clock file still load normally.
    const plain = await store.save({
      white: payload.white,
      black: "سیاه۱",
      result: payload.result,
      fen: payload.fen,
      startFen: payload.startFen,
      moves: payload.moves,
      pgn: payload.pgn,
      headers: payload.headers,
    });
    expect(plain.ok).toBe(true);
    if (plain.ok) {
      const old = await store.get(plain.game.id);
      expect(old?.clock).toBeUndefined();
      expect(clockFromSaved(normalizeSavedClock(old?.clock) ?? defaultSavedClock()).running).toBe(false);
    }
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("takeback realigns the active side without refunding or adding time", () => {
  let clock = createClock({ initialSeconds: 300, incrementSeconds: 0 }, T0);
  clock = applyMoveClock(clock, "w", T0 + 10_000);
  expect(clock.active).toBe("b");

  const aligned = alignClockSide(clock, "w", T0 + 14_000);
  expect(aligned.active).toBe("w");
  expect(aligned.whiteRemainingMs).toBe(290_000);
  // Black was on the clock for 4s before the takeback; that time is kept.
  expect(aligned.blackRemainingMs).toBe(296_000);
  expect(aligned.running).toBe(true);
  expect(aligned.deadlineAt).toBe(T0 + 14_000 + 290_000);

  // A user-paused clock stays paused after the takeback.
  const paused = alignClockSide(pauseClock(clock, T0 + 10_000), "w", T0 + 12_000);
  expect(paused.active).toBe("w");
  expect(paused.running).toBe(false);
  expect(paused.deadlineAt).toBeNull();
  expect(paused.whiteRemainingMs).toBe(290_000);

  // Already aligned: the same object is returned, so no deadline is restarted.
  expect(alignClockSide(aligned, "w", T0 + 20_000)).toBe(aligned);
});
