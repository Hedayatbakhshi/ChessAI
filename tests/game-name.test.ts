import { expect, test } from "bun:test";
import {
  GAME_NAME_MAX,
  defaultGameName,
  displayGameName,
  normalizeGameName,
} from "../src/shared/gameName";

test("custom names are trimmed and whitespace-normalized", () => {
  expect(normalizeGameName("  بازی   دوستانه  ")).toBe("بازی دوستانه");
  expect(normalizeGameName("   ")).toBeNull();
  expect(normalizeGameName(null)).toBeNull();
});

test("names are bounded and control characters are rejected", () => {
  expect(normalizeGameName("x".repeat(GAME_NAME_MAX))).not.toBeNull();
  expect(normalizeGameName("x".repeat(GAME_NAME_MAX + 1))).toBeNull();
  expect(normalizeGameName("bad\u0000name")).toBeNull();
  expect(normalizeGameName("bad\nname")).toBeNull();
});

test("default name uses the creation date in Persian", () => {
  expect(defaultGameName("2026-11-26T10:00:00.000Z")).toBe(
    "بازی 26 نوامبر 2026",
  );
  expect(defaultGameName("not-a-date")).toBe("بازی بدون نام");
});

test("old records get a safe display fallback", () => {
  expect(displayGameName(undefined, "2026-11-26T10:00:00.000Z")).toBe(
    "بازی 26 نوامبر 2026",
  );
  expect(displayGameName("named game", "2026-11-26T10:00:00.000Z")).toBe(
    "named game",
  );
});
