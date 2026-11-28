import { expect, test } from "bun:test";
import {
  InvalidUciInputError,
  UCI_MAX_COMMAND_LENGTH,
  validateFenInput,
  validateMoveListInput,
  validatePositionCommandInput,
  validateUciCommand,
  validateUciMoveInput,
} from "../src/shared/uciInput";

const FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

function rejects(fn: () => unknown): void {
  expect(fn).toThrow(InvalidUciInputError);
}

test("valid FEN and position commands are accepted and normalized", () => {
  expect(validateFenInput(FEN)).toBe(FEN);
  const parsed = validatePositionCommandInput(`position fen ${FEN} moves e2e4 e7e5`);
  expect(parsed.fen).toBe(FEN);
  expect(parsed.moves).toEqual(["e2e4", "e7e5"]);
  expect(parsed.command).toBe(`position fen ${FEN} moves e2e4 e7e5`);
});

test("FEN with newline, CR, NUL or extra command is rejected", () => {
  rejects(() => validateFenInput(`${FEN}\nquit`));
  rejects(() => validateFenInput(`${FEN}\r\nsetoption name Threads value 128`));
  rejects(() => validateFenInput(`${FEN}\u0000go infinite`));
  rejects(() => validateFenInput(`${FEN} extra`));
  rejects(() => validateFenInput("8/8/8/8/8/8/8/8 w - - 0 1"));
});

test("incomplete or structurally invalid FEN is rejected", () => {
  rejects(() => validateFenInput("8/8/8/8/8/8/8/8 w - -"));
  rejects(() => validateFenInput("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR x KQkq - 0 1"));
  rejects(() => validateFenInput("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQxq - 0 1"));
  rejects(() => validateFenInput("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq e3 0 1"));
});

test("UCI moves are format-checked and legality-checked by chess.js", () => {
  expect(validateUciMoveInput("E2E4")).toBe("e2e4");
  expect(validateUciMoveInput("a7a8q")).toBe("a7a8q");
  rejects(() => validateUciMoveInput("e2e9"));
  rejects(() => validateUciMoveInput("a7a8x"));
  rejects(() => validateUciMoveInput("e2e4\nquit"));
  expect(validateMoveListInput(["e2e4", "e7e5"], FEN)).toEqual(["e2e4", "e7e5"]);
  rejects(() => validateMoveListInput(["e2e4", "e2e5"], FEN));
});

test("position command with injected commands is rejected", () => {
  rejects(() => validatePositionCommandInput(`position fen ${FEN}\nquit`));
  rejects(() => validatePositionCommandInput(`position fen ${FEN} moves e2e4\nsetoption name Threads value 128`));
  rejects(() => validatePositionCommandInput("position fen"));
  rejects(() => validatePositionCommandInput("position startpos"));
});

test("UciEngine guard allows only the commands the application needs", () => {
  expect(validateUciCommand("uci")).toBe("uci");
  expect(validateUciCommand("isready")).toBe("isready");
  expect(validateUciCommand("stop")).toBe("stop");
  expect(validateUciCommand("setoption name MultiPV value 16")).toContain("MultiPV");
  expect(validateUciCommand("go infinite")).toBe("go infinite");
  expect(validateUciCommand("go depth 8 movetime 350")).toBe("go depth 8 movetime 350");
  expect(validateUciCommand(`position fen ${FEN} moves e2e4`)).toContain("position fen");
  rejects(() => validateUciCommand("quit\nquit"));
  rejects(() => validateUciCommand("d"));
  rejects(() => validateUciCommand("eval"));
  rejects(() => validateUciCommand(""));
  rejects(() => validateUciCommand("x".repeat(UCI_MAX_COMMAND_LENGTH + 1)));
});
