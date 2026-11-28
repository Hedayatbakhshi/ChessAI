import { expect, test } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { join } from "node:path";
import { ChessGame } from "../src/chess/game";
import { GameStore } from "../src/storage/gameStore";
import type { SaveGameInput } from "../src/storage/gameStore";
import { payloadFromGame } from "../src/storage/pgn";
import { enterReview, saveRequest, saveTargetId } from "../src/shared/gameSession";
import { EMPTY_SESSION } from "../src/shared/gameSession";

function input(result: string, name: string): SaveGameInput {
  const game = new ChessGame();
  game.playMove("e2e4");
  game.playMove("e7e5");
  const payload = payloadFromGame(
    game,
    { white: "آلیس", black: "بوب", result, name },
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
    name,
  };
}

test("saving a reviewed game updates the same record instead of creating a second one", async () => {
  const root = await mkdtemp(join("data", "games", ".test-review-save-"));
  const store = new GameStore(root);
  try {
    const firstRequest = saveRequest(EMPTY_SESSION);
    expect(firstRequest.method).toBe("POST");
    const created = await store.save(input("*", "name-one"));
    expect(created.ok).toBe(true);
    if (!created.ok) throw new Error("save failed");

    const review = enterReview(EMPTY_SESSION, created.game.id);
    const secondRequest = saveRequest(review);
    expect(secondRequest.method).toBe("PUT");
    expect(secondRequest.url).toBe(`/api/games/${created.game.id}`);

    const renamed = await store.update(saveTargetId(review)!, input("*", "name-two"));
    expect(renamed.ok).toBe(true);
    if (!renamed.ok) throw new Error("update failed");
    expect(renamed.game.id).toBe(created.game.id);
    expect(renamed.game.name).toBe("name-two");

    const resultChanged = await store.update(
      saveTargetId(review)!,
      input("1-0", "name-two"),
    );
    expect(resultChanged.ok).toBe(true);
    expect((await store.list()).length).toBe(1);
    expect((await store.get(created.game.id))?.result).toBe("1-0");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("a failed update keeps the review identity intact", async () => {
  const review = enterReview(EMPTY_SESSION, "keep-this-id");
  const missing = await new GameStore(
    join("data", "games", ".test-review-save-missing-"),
  ).update("does-not-exist", input("*", "x"));
  expect(missing.ok).toBe(false);
  expect(saveTargetId(review)).toBe("keep-this-id");
  expect(saveRequest(review).method).toBe("PUT");
});
