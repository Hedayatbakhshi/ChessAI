import { expect, test } from "bun:test";
import { moveKeyAction } from "../web/moveKeys";

test("arrow keys map to move history navigation", () => {
  expect(moveKeyAction("ArrowLeft")).toBe("prev");
  expect(moveKeyAction("ArrowUp")).toBe("prev");
  expect(moveKeyAction("ArrowRight")).toBe("next");
  expect(moveKeyAction("ArrowDown")).toBe("next");
  expect(moveKeyAction("Enter")).toBeNull();
  expect(moveKeyAction("a")).toBeNull();
});
