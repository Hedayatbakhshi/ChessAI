import { expect, test } from "bun:test";
import { Chess } from "chess.js";
import {
  OPENINGS,
  detectOpening,
  openingBookSource,
} from "../src/chess/openings";

function moves(sans: string[]): Array<{ san: string }> {
  return sans.map((san) => ({ san }));
}

test("every bundled opening line is legal", () => {
  for (const opening of OPENINGS) {
    const board = new Chess();
    for (const san of opening.moves) {
      expect(() => board.move(san)).not.toThrow();
    }
  }
});

test("the longest matching opening name is detected", () => {
  expect(detectOpening(moves(["e4", "e5", "Nf3", "Nc6", "Bc4"]))).toEqual({
    eco: "C50",
    name: "Italian Game",
    moves: ["e4", "e5", "Nf3", "Nc6", "Bc4"],
    plies: 5,
  });
  const najdorf = detectOpening(
    moves(["e4", "c5", "Nf3", "d6", "d4", "cxd4", "Nxd4", "Nf6", "Nc3", "a6"]),
  );
  expect(najdorf?.name).toBe("Sicilian Defence: Najdorf");
  expect(detectOpening(moves(["e4", "a6"]))).toBeNull();
});

test("book quality is only named once the full line was played", () => {
  expect(openingBookSource(moves(["e4"]))).toBeNull();
  expect(openingBookSource(moves(["e4", "e5", "Nf3", "Nc6", "Bc4"]))).toBe(
    "C50 Italian Game",
  );
  // Deviating after the named line is no longer that book line.
  expect(openingBookSource(moves(["e4", "e5", "Nf3", "Nc6", "Bc4", "h6"]))).toBeNull();
});
