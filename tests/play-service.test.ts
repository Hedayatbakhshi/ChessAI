import { expect, test } from "bun:test";
import { PlayService } from "../src/server/playService";
import type { AnalysisService, PlaySearchRequest } from "../src/server/analysisService";
import type { PrincipalVariation } from "../src/shared/types";
import { STANDARD_FEN } from "../src/chess";

const UCIS = ["e2e4", "d2d4", "g1f3", "c2c4"];

class FakeAnalysis {
  stopCalls = 0;
  searches = 0;
  lastRequest: PlaySearchRequest | null = null;
  lines: PrincipalVariation[] = [];
  bestmove: string | null = "e2e4";
  stable = true;
  waitForGate = false;
  private gateResolve: (() => void) | null = null;

  async stop(): Promise<void> {
    this.stopCalls++;
    if (this.gateResolve) {
      this.gateResolve();
      this.gateResolve = null;
    }
  }

  async playSearch(request: PlaySearchRequest) {
    this.searches++;
    if (this.waitForGate) {
      await new Promise<void>((resolve) => {
        this.gateResolve = resolve;
      });
    }
    this.lastRequest = request;
    let iterations = 0;
    if (this.lines.length > 0) {
      for (let depth = 1; depth <= 14; depth++) {
        const batch = this.lines.map((line, index) => ({
          ...line,
          depth: depth + line.depth,
          multipv: index + 1,
        }));
        iterations++;
        if (request.onCompleteBatch?.(batch) === true) break;
      }
    }
    return {
      ok: true as const,
      fen: request.fen,
      bestmove: this.bestmove,
      lines: this.lines,
      iterations,
      stable: this.stable,
      safetyStopped: false,
      enginePath: "fake",
      engineVersion: "Fake 19",
    };
  }
}

function batch(): PrincipalVariation[] {
  return UCIS.map((uci, index) => ({
    multipv: index + 1,
    depth: 8,
    score: { kind: "cp" as const, value: 100 - index * 10 },
    pv: [uci, "e7e5"],
    raw: "info",
  }));
}

/** Best move is stable; 2nd and 3rd place keep swapping at every depth. */
function churnedBatch(depth: number): PrincipalVariation[] {
  const second = depth % 2 === 0 ? "g1f3" : "d2d4";
  const third = depth % 2 === 0 ? "d2d4" : "g1f3";
  const moves: Array<[string, number]> = [
    ["e2e4", 100],
    [second, 90],
    [third, 80],
    ["c2c4", 70],
  ];
  return moves.map(([uci, value], index) => ({
    multipv: index + 1,
    depth,
    score: { kind: "cp" as const, value },
    pv: [uci, "e7e5"],
    raw: "info",
  }));
}

function fakeAnalysis(): { analysis: AnalysisService; fake: FakeAnalysis } {
  const fake = new FakeAnalysis();
  return { analysis: fake as unknown as AnalysisService, fake };
}

async function waitFor(predicate: () => boolean, timeoutMs = 3000): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (predicate()) return;
    await Bun.sleep(5);
  }
  throw new Error("timeout waiting for play job");
}

test("play uses the shared engine and never creates another one", async () => {
  const { analysis, fake } = fakeAnalysis();
  fake.lines = batch();
  const service = new PlayService(analysis, 5000);
  try {
    expect((await service.start({ fen: STANDARD_FEN, level: 2000 })).ok).toBe(true);
    await waitFor(() => service.getStatus().done);
    expect(fake.stopCalls).toBeGreaterThanOrEqual(1);
    expect(fake.searches).toBe(1);
    expect(fake.lastRequest?.positionCommand).toContain("position fen");
    expect(fake.lastRequest?.safetyMs).toBe(5000);
    const status = service.getStatus();
    expect(status.result?.chosen).toBeTruthy();
    expect(status.result?.arrows[0]).toBe(status.result?.chosen);
    expect(status.stable).toBe(true);
  } finally {
    await service.close();
  }
});

test("max mode uses engine bestmove without a policy", async () => {
  const { analysis, fake } = fakeAnalysis();
  fake.lines = batch();
  fake.bestmove = "g1f3";
  const service = new PlayService(analysis, 5000);
  try {
    expect((await service.start({ fen: STANDARD_FEN, level: "max" })).ok).toBe(true);
    await waitFor(() => service.getStatus().done);
    const result = service.getStatus().result!;
    expect(result.chosen).toBe("g1f3");
    expect(result.arrows[0]).toBe("g1f3");
    expect(result.temperature).toBeNull();
  } finally {
    await service.close();
  }
});

test("no complete batch produces no automatic move", async () => {
  const { analysis, fake } = fakeAnalysis();
  fake.lines = [];
  fake.bestmove = null;
  const service = new PlayService(analysis, 5000);
  try {
    expect((await service.start({ fen: STANDARD_FEN, level: 1000 })).ok).toBe(true);
    await waitFor(() => service.getStatus().done);
    const status = service.getStatus();
    expect(status.result!.chosen).toBeNull();
    expect(status.error).toBeTruthy();
  } finally {
    await service.close();
  }
});

test("stop cancels the shared search and marks the job cancelled", async () => {
  const { analysis, fake } = fakeAnalysis();
  fake.lines = batch();
  fake.waitForGate = true;
  const service = new PlayService(analysis, 5000);
  try {
    expect((await service.start({ fen: STANDARD_FEN, level: 400 })).ok).toBe(true);
    expect(await service.stop()).toBe(true);
    await waitFor(() => service.getStatus().done);
    expect(fake.stopCalls).toBeGreaterThanOrEqual(2);
    expect(service.getStatus().cancelled).toBe(true);
    expect(await service.stop()).toBe(false);
  } finally {
    await service.close();
  }
});

test("invalid level and illegal history are rejected before any search", async () => {
  const { analysis, fake } = fakeAnalysis();
  const service = new PlayService(analysis, 5000);
  try {
    expect((await service.start({ fen: STANDARD_FEN, level: 425 })).ok).toBe(false);
    expect(fake.searches).toBe(0);
    expect((await service.start({ fen: STANDARD_FEN, moves: ["e2e5"], level: 400 })).ok).toBe(false);
    expect(fake.searches).toBe(0);
  } finally {
    await service.close();
  }
});

class ChurnAnalysis {
  stopCalls = 0;
  batches = 0;

  async stop(): Promise<void> {
    this.stopCalls++;
  }

  async playSearch(request: PlaySearchRequest) {
    for (let depth = 1; depth <= 14; depth++) {
      this.batches = depth;
      if (request.onCompleteBatch?.(churnedBatch(depth)) === true) break;
    }
    return {
      ok: true as const,
      fen: request.fen,
      bestmove: "e2e4",
      lines: churnedBatch(14),
      iterations: this.batches,
      stable: true,
      safetyStopped: false,
      enginePath: "fake",
      engineVersion: "Fake 19",
    };
  }
}

test("lower-rank churn never forces the search to its safety cap", async () => {
  const fake = new ChurnAnalysis();
  const service = new PlayService(fake as unknown as AnalysisService, 5000);
  try {
    expect((await service.start({ fen: STANDARD_FEN, level: "max" })).ok).toBe(true);
    await waitFor(() => service.getStatus().done);
    const status = service.getStatus();
    expect(status.stable).toBe(true);
    // The best move never changed, so the 8-batch floor ends the search even
    // though 2nd/3rd place swapped at every depth.
    expect(fake.batches).toBe(8);
    expect(status.result?.arrows[0]).toBe("e2e4");
  } finally {
    await service.close();
  }
});

class PausedAnalysis {
  stopCalls = 0;
  resume: (() => void) | null = null;

  async stop(): Promise<void> {
    this.stopCalls++;
  }

  async playSearch(request: PlaySearchRequest) {
    for (let depth = 1; depth <= 8; depth++) {
      const stop = request.onCompleteBatch?.(batch());
      if (depth === 1) {
        await new Promise<void>((resolve) => {
          this.resume = resolve;
        });
      }
      if (stop === true) break;
    }
    return {
      ok: true as const,
      fen: request.fen,
      bestmove: "e2e4",
      lines: batch(),
      iterations: 8,
      stable: true,
      safetyStopped: false,
      enginePath: "fake",
      engineVersion: "Fake 19",
    };
  }
}

test("leading arrows are published while the search is still running", async () => {
  const fake = new PausedAnalysis();
  const service = new PlayService(fake as unknown as AnalysisService, 5000);
  try {
    expect((await service.start({ fen: STANDARD_FEN, level: "max" })).ok).toBe(true);
    await waitFor(() => service.getStatus().processed >= 1);
    const active = service.getStatus();
    expect(active.active).toBe(true);
    expect(active.result?.chosen).toBeNull();
    expect(active.result?.arrows).toEqual(["e2e4", "d2d4", "g1f3"]);
    fake.resume?.();
    await waitFor(() => service.getStatus().done);
    expect(service.getStatus().result?.chosen).toBe("e2e4");
  } finally {
    await service.close();
  }
});
