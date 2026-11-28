import { expect, test } from "bun:test";
import { STANDARD_FEN } from "../src/chess";
import { CLASSIFICATION_CONFIG } from "../src/classification/config";
import {
  comparableForSide,
  comparableWhite,
  playerValue,
  toWhiteScore,
} from "../src/classification/scoring";
import type { AnalysisService, PlaySearchRequest } from "../src/server/analysisService";
import { PlayService } from "../src/server/playService";
import {
  candidateValue,
  selectPlayMove,
  type PlayCandidate,
} from "../src/shared/playStrength";
import type { PrincipalVariation, Score } from "../src/shared/types";

const cp = (value: number): Score => ({ kind: "cp", value });
const mate = (value: number): Score => ({ kind: "mate", value });
const MATE_BASE = CLASSIFICATION_CONFIG.mateBase;

function line(score: Score, uci = "e2e4"): PrincipalVariation {
  return { multipv: 1, depth: 12, score, pv: [uci], raw: "info" };
}

function candidates(scores: Score[]): PlayCandidate[] {
  const ucis = ["e2e4", "d2d4", "g1f3", "c2c4", "e2e3", "d2d3"];
  return scores.map((score, index) => ({
    uci: ucis[index] ?? `a${index}a${index}`,
    score,
    pv: [ucis[index] ?? "a1a1"],
    multipv: index + 1,
  }));
}

test("cp sign survives the conversion and colour change is applied once", () => {
  expect(comparableForSide(cp(120), "w")).toBe(120);
  expect(comparableForSide(cp(-120), "w")).toBe(-120);
  // UCI is side-to-move based: +120 is good for whichever side moves.
  expect(comparableForSide(cp(120), "b")).toBe(120);
  expect(comparableForSide(cp(-120), "b")).toBe(-120);
  expect(toWhiteScore(cp(120), "b")).toEqual(cp(-120));
  expect(playerValue(toWhiteScore(cp(120), "b"), "b")).toBe(120);
  // The mover's value and the play-strength conversion are the same helper.
  expect(candidateValue(cp(-120), "b")).toBe(comparableForSide(cp(-120), "b"));
});

test("mate sign is preserved and mapped relative to the configured MATE_BASE", () => {
  expect(comparableForSide(mate(1), "w")).toBe(MATE_BASE - 1);
  expect(comparableForSide(mate(-1), "w")).toBe(-(MATE_BASE - 1));
  expect(comparableForSide(mate(5), "w")).toBe(MATE_BASE - 5);
  expect(comparableForSide(mate(-5), "w")).toBe(-(MATE_BASE - 5));
  // A black-to-move mate is flipped to White's view, then back for ranking.
  expect(comparableWhite(toWhiteScore(mate(5), "b"))).toBe(-(MATE_BASE - 5));
  expect(comparableForSide(mate(-5), "b")).toBe(-(MATE_BASE - 5));
});

test("ranking: +M1 > +M5 > cp and -M1 < -M5 < cp, for White and Black", () => {
  const list = candidates([
    cp(900),
    mate(-1),
    mate(1),
    mate(5),
    mate(-5),
    cp(-900),
  ]);
  const order = (side: "w" | "b") =>
    [...list]
      .sort(
        (a, b) =>
          comparableForSide(b.score, side) - comparableForSide(a.score, side),
      )
      .map((item) => item.uci);

  const expected = ["g1f3", "c2c4", "e2e4", "d2d3", "e2e3", "d2d4"];
  expect(order("w")).toEqual(expected);
  // Same UCI scores with Black to move must not invert the ranking.
  expect(order("b")).toEqual(expected);
});

test("play selection never prefers a losing mate over a winning one", () => {
  const list = candidates([mate(1), mate(-1), cp(0), cp(-50), cp(-100), cp(-900)]);
  for (const side of ["w", "b"] as const) {
    const selection = selectPlayMove(list, 3150, side, "e2e4", () => 0)!;
    expect(selection.chosen).toBe("e2e4"); // the mate-in-one candidate
    expect(selection.ranked[0]!.score).toEqual(mate(1));
    expect(selection.arrows).not.toContain("d2d4"); // mate-in-one against us
    expect(selection.ranked).toHaveLength(3);
    expect(
      selection.ranked.some((item) => item.score.kind === "mate" && item.score.value === -1),
    ).toBe(false);
  }

  const doomed = candidates([mate(-1), cp(-800), cp(-900), cp(-1000), cp(-1100)]);
  const defence = selectPlayMove(doomed, 3150, "w", "e2e4", () => 0)!;
  expect(defence.ranked[0]!.score.kind).toBe("cp");
});

class FakeAnalysis {
  searches = 0;
  lines: PrincipalVariation[] = [];
  bestmove: string | null = null;

  async stop(): Promise<void> {}
  async playSearch(request: PlaySearchRequest) {
    this.searches++;
    for (let depth = 1; depth <= 14; depth++) {
      const batch = this.lines.map((item, index) => ({
        ...item,
        depth: depth + item.depth,
        multipv: index + 1,
      }));
      if (request.onCompleteBatch?.(batch) === true) break;
    }
    return {
      ok: true as const,
      fen: request.fen,
      bestmove: this.bestmove,
      lines: this.lines,
      iterations: 14,
      stable: true,
      safetyStopped: false,
      enginePath: "fake",
      engineVersion: "Fake 19",
    };
  }
}

async function waitDone(service: PlayService): Promise<void> {
  const deadline = Date.now() + 3000;
  while (Date.now() < deadline) {
    if (service.getStatus().done) return;
    await Bun.sleep(5);
  }
  throw new Error("timeout waiting for play job");
}

test("PlayService ranking helper keeps mate signs (regression for Math.abs)", async () => {
  const fake = new FakeAnalysis();
  const service = new PlayService(fake as unknown as AnalysisService, 5000);
  // The ranking method is private at the type level; exercise its real
  // implementation directly so a Math.abs regression is caught here.
  const scorer = service as unknown as {
    scoreNumber(item: PrincipalVariation, sideToMove: "w" | "b"): number;
  };
  try {
    expect(scorer.scoreNumber(line(mate(-1)), "w")).toBeLessThan(
      scorer.scoreNumber(line(cp(-900)), "w"),
    );
    expect(scorer.scoreNumber(line(mate(1)), "w")).toBeGreaterThan(
      scorer.scoreNumber(line(mate(-1)), "w"),
    );
    expect(scorer.scoreNumber(line(mate(1)), "w")).toBeGreaterThan(
      scorer.scoreNumber(line(mate(5)), "w"),
    );
    expect(scorer.scoreNumber(line(mate(-1)), "w")).toBeLessThan(
      scorer.scoreNumber(line(mate(-5)), "w"),
    );
    expect(scorer.scoreNumber(line(cp(100), "b"), "b")).toBe(100);
  } finally {
    await service.close();
  }
});

test("PlayService arrows exclude a losing mate even when forced bestmove is a cp move", async () => {
  const fake = new FakeAnalysis();
  fake.lines = [
    line(cp(0), "e2e4"),
    line(mate(1), "d2d4"),
    line(cp(-50), "g1f3"),
    line(mate(-1), "c2c4"),
  ];
  fake.bestmove = "e2e4";
  const service = new PlayService(fake as unknown as AnalysisService, 5000);
  try {
    expect((await service.start({ fen: STANDARD_FEN, level: "max" })).ok).toBe(true);
    await waitDone(service);
    const result = service.getStatus().result!;
    expect(result.chosen).toBe("e2e4");
    expect(result.arrows).toEqual(["e2e4", "d2d4", "g1f3"]);
    expect(result.arrows).not.toContain("c2c4");
  } finally {
    await service.close();
  }
});
