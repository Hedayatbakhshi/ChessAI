import { expect, test } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { join } from "node:path";
import { readFileSync } from "node:fs";
import { ChessGame } from "../src/chess/game";
import { GameStore } from "../src/storage/gameStore";
import type { SaveGameInput } from "../src/storage/gameStore";
import { payloadFromGame } from "../src/storage/pgn";

const app = readFileSync("web/app.ts", "utf8");
const html = readFileSync("web/index.html", "utf8");
const css = readFileSync("web/styles.css", "utf8");
const server = readFileSync("src/server/index.ts", "utf8");
const apiClient = readFileSync("src/client/api.ts", "utf8");

function inputFor(ucis: string[], name?: string): SaveGameInput {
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
    ...(name ? { name } : {}),
    playMode: "pvp",
    playHumanColor: "w",
    playPlayerLevel: 1000,
    playOpponentLevel: 2000,
  };
}

test("re-saving an unchanged continued game does not rewrite the record", async () => {
  const root = await mkdtemp(join("data", "games", ".test-name-"));
  const store = new GameStore(root);
  try {
    const saved = await store.save(inputFor(["e2e4"], "بازی دوستانه"));
    expect(saved.ok).toBe(true);
    if (!saved.ok) throw new Error("save failed");
    const again = await store.update(saved.game.id, inputFor(["e2e4"], "بازی دوستانه"));
    expect(again.ok).toBe(true);
    if (!again.ok) throw new Error("update failed");
    expect(again.unchanged).toBe(true);
    expect(again.game.updatedAt).toBe(saved.game.updatedAt);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("renaming keeps chess content and signature while updating the name", async () => {
  const root = await mkdtemp(join("data", "games", ".test-name-"));
  const store = new GameStore(root);
  try {
    const saved = await store.save(inputFor(["e2e4", "e7e5"], "name-one"));
    if (!saved.ok) throw new Error("save failed");
    const renamed = await store.rename(saved.game.id, "  نام  new بازی  ");
    expect(renamed.ok).toBe(true);
    if (!renamed.ok) throw new Error("rename failed");
    expect(renamed.game.name).toBe("نام new بازی");
    expect(renamed.game.pgn).toBe(saved.game.pgn);
    expect(renamed.game.signature).toBe(saved.game.signature);
    const invalid = await store.rename(saved.game.id, "x".repeat(200));
    expect(invalid.ok).toBe(false);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("save name field is present in the modal and board button opens it", () => {
  expect(html).toContain('id="btn-save-board"');
  expect(html).toContain('class="save-icon"');
  expect(html).toContain('id="save-name"');
  expect(html).toContain('id="rename-modal"');
  expect(html).toContain('id="rename-input"');
  expect(app).toContain("btnSaveBoard.addEventListener(\"click\", openSaveModal)");
  expect(app).toContain("saveName.value = currentSavedName ?? \"\"");
  expect(css).toContain(".board-actions");
});

test("renaming is wired to the server PATCH endpoint", () => {
  expect(server).toContain('req.method === "PATCH"');
  expect(server).toContain("games.rename(gameId, body.name)");
  expect(server).toContain("renamed.reason === \"invalid-name\"");
  expect(app).toContain('data-action="rename"');
  expect(app).toContain("void confirmRename()");
  // The PATCH method now lives in the API facade; the UI must go through it.
  expect(app).toContain("api.renameGame(");
  expect(apiClient).toContain('method: "PATCH"');
});

test("save payload includes the chosen name and reports unchanged writes", () => {
  const save = app.slice(
    app.indexOf("async function saveCurrentGame"),
    app.indexOf("function requestDelete"),
  );
  expect(save).toContain("name: saveName.value");
  expect(save).toContain("data.unchanged");
  expect(app).toContain("displayGameName(data.game.name, data.game.createdAt)");
});
