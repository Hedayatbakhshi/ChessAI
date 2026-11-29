import { afterAll, expect, test } from "bun:test";
import { ChessGame } from "../src/chess/browser";
import type { GameAnalysisResult, MoveQuality } from "../src/shared/types";
import { moveListRows } from "../web/moveListView";
import { installDom, removeDom } from "./dom";

const page = installDom();
const { cleanup, render } = await import("@testing-library/preact");
const { MoveList } = await import("../web/components/MoveList");

afterAll(() => {
  cleanup();
  removeDom(page);
});

function analysed(qualities: MoveQuality[]): GameAnalysisResult {
  return {
    moves: qualities.map((quality, index) => ({ ply: index + 1, quality })),
  } as unknown as GameAnalysisResult;
}

test("an empty history has no rows and shows the empty state", () => {
  expect(moveListRows([], 0, null)).toEqual([]);

  const { container } = render(<MoveList rows={[]} />);
  expect(container.querySelector(".empty")?.textContent).toBe("هنوز حرکتی ثبت نشده است.");
  expect(container.querySelector(".move-row")).toBeNull();
});

test("moves are paired by move number and the cursor marks one ply", () => {
  const game = new ChessGame();
  for (const uci of ["e2e4", "e7e5", "g1f3"]) expect(game.playMove(uci).ok).toBe(true);
  const snapshot = game.snapshot();

  const rows = moveListRows(snapshot.moves, snapshot.cursor, null);
  expect(rows).toHaveLength(2);
  expect(rows[0]!.moveNumber).toBe("1");
  expect(rows[0]!.white).toMatchObject({ ply: 1, san: "e4", current: false, marker: null });
  expect(rows[0]!.black).toMatchObject({ ply: 2, san: "e5", current: false });
  expect(rows[1]!.white).toMatchObject({ ply: 3, san: "Nf3", current: true });
  expect(rows[1]!.black).toBeNull();

  const { container } = render(<MoveList rows={rows} />);
  const buttons = [...container.querySelectorAll("button.move")];
  expect(buttons.map((button) => button.getAttribute("data-ply"))).toEqual(["1", "2", "3"]);
  expect(buttons[2]!.classList.contains("current")).toBe(true);
  expect(buttons[1]!.classList.contains("current")).toBe(false);
});

test("analysis markers use the quality label and class for that ply", () => {
  const game = new ChessGame();
  for (const uci of ["e2e4", "e7e5", "g1f3"]) expect(game.playMove(uci).ok).toBe(true);
  const snapshot = game.snapshot();
  const rows = moveListRows(snapshot.moves, snapshot.cursor, analysed(["best", "blunder"]));

  const { container } = render(<MoveList rows={rows} />);
  const best = container.querySelector(".move-marker.q-best");
  const blunder = container.querySelector(".move-marker.q-blunder");
  expect(best?.textContent).toBe("●");
  expect(best?.getAttribute("title")).toBe("بهترین");
  expect(blunder?.getAttribute("title")).toBe("اشتباه بزرگ");
  expect(container.querySelectorAll(".move-marker")).toHaveLength(2);
});

test("SAN is rendered as text, never as HTML", () => {
  const { container } = render(
    <MoveList
      rows={[
        {
          moveNumber: "1",
          white: { ply: 1, san: "<b>e4</b>", current: false, marker: null },
          black: null,
        },
      ]}
    />,
  );

  expect(container.querySelector("button.move")?.textContent).toContain("<b>e4</b>");
  expect(container.querySelector("button.move b")).toBeNull();
});
