import { expect, test } from "bun:test";
import { premoveMoves, premoveUci, withSideToMove } from "../web/premove";

const START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
const AFTER_E4 =
  "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1";

test("premove view gives the human the move and drops en passant", () => {
  const view = withSideToMove(START, "b");
  expect(view?.split(" ")[1]).toBe("b");
  expect(view?.split(" ")[3]).toBe("-");
  expect(withSideToMove("not a fen", "w")).toBeNull();
});

test("premove moves come from the human's pieces, not the side to move", () => {
  expect(premoveMoves(START, "w", "g1").sort()).toEqual(["g1f3", "g1h3"]);
  // Black is to move after 1.e4, so White has no premove targets as-is.
  expect(premoveMoves(AFTER_E4, "b", "g1")).toEqual([]);
  expect(premoveUci(AFTER_E4, "g1", "f3")).toBeNull();
  // The speculative view is what makes the white knight premovable.
  const view = withSideToMove(AFTER_E4, "w")!;
  expect(premoveUci(view, "g1", "f3")).toBe("g1f3");
});

test("premove promotions auto-queen and illegal moves are rejected", () => {
  const promotion = "4k3/P7/8/8/8/8/8/4K3 w - - 0 1";
  expect(premoveUci(promotion, "a7", "a8")).toBe("a7a8q");
  expect(premoveUci(START, "e2", "e5")).toBeNull();
});
