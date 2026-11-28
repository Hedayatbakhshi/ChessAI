import { expect, test } from "bun:test";
import {
  EMPTY_SESSION,
  enterPlay,
  enterReview,
  exitPlay,
  exitReview,
  resumeGame,
  saveRequest,
  saveTargetId,
  type GameSession,
} from "../src/shared/gameSession";

test("a new game has no identity and is saved with POST", () => {
  expect(saveTargetId(EMPTY_SESSION)).toBeNull();
  expect(saveRequest(EMPTY_SESSION)).toEqual({
    method: "POST",
    url: "/api/games",
  });
});

test("review identity drives PUT, never a duplicate POST", () => {
  const review = enterReview(EMPTY_SESSION, "review-id");
  expect(review.activeGameId).toBe("review-id");
  expect(review.playEnabled).toBe(false);
  expect(saveTargetId(review)).toBe("review-id");
  expect(saveRequest(review)).toEqual({
    method: "PUT",
    url: "/api/games/review-id",
  });
});

test("play identity wins over a stale review id", () => {
  const mixed: GameSession = {
    activeGameId: "old-review",
    playGameId: "play-id",
    playEnabled: true,
  };
  expect(saveTargetId(mixed)).toBe("play-id");
  expect(saveRequest(mixed).url).toBe("/api/games/play-id");
});

test("review -> play -> review transitions clear the other side's identity", () => {
  const review = enterReview(EMPTY_SESSION, "game-a");
  const play = enterPlay(review);
  expect(play.activeGameId).toBeNull();
  expect(play.playGameId).toBeNull();
  expect(play.playEnabled).toBe(true);

  const backToReview = enterReview(exitPlay(play), "game-b");
  expect(backToReview.playEnabled).toBe(false);
  expect(backToReview.playGameId).toBeNull();
  expect(backToReview.activeGameId).toBe("game-b");

  const normal = exitReview(backToReview);
  expect(normal.activeGameId).toBeNull();
  expect(saveRequest(normal).method).toBe("POST");
});

test("resume keeps the recorded id as a play session", () => {
  const resumed = resumeGame(enterReview(EMPTY_SESSION, "old"), "resumed-id");
  expect(resumed).toEqual({
    activeGameId: null,
    playGameId: "resumed-id",
    playEnabled: true,
  });
  expect(saveRequest(resumed).method).toBe("PUT");
});

test("switching between two saved games does not leak the previous id", () => {
  const first = enterReview(EMPTY_SESSION, "first-id");
  const second = enterReview(first, "second-id");
  expect(second.activeGameId).toBe("second-id");
  expect(saveTargetId(second)).toBe("second-id");
});
