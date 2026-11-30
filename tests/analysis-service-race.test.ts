import { expect, test } from "bun:test";
import { AnalysisService } from "../src/server/analysisService";
import type { UciEngine } from "../src/engine/UciEngine";
import { STANDARD_FEN } from "../src/chess";

/** Deterministic fake UCI process: no real engine is needed for race tests. */
class FakeEngine {
  path = "fake-stockfish";
  commands: string[] = [];
  closed = false;
  failOptions = false;
  pendingGo = false;
  private listeners: Array<(line: string) => void> = [];
  private waiters: Array<{
    predicate: (line: string) => boolean;
    resolve: (value: string) => void;
    reject: (error: Error) => void;
  }> = [];

  isRunning(): boolean {
    return !this.closed;
  }

  engineVersion(): string {
    return "Fake 1";
  }

  subscribe(listener: (line: string) => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((item) => item !== listener);
    };
  }

  private emit(line: string): void {
    for (const listener of [...this.listeners]) listener(line);
    for (const waiter of [...this.waiters]) {
      if (waiter.predicate(line)) {
        this.waiters = this.waiters.filter((item) => item !== waiter);
        waiter.resolve(line);
      }
    }
  }

  send(command: string): void {
    this.commands.push(command);
    if (command === "stop") {
      this.emit("bestmove e2e4");
      return;
    }
    if (command === "uci") {
      this.emit("id name Fake 1");
      this.emit("uciok");
      return;
    }
    if (command === "isready") {
      const optionCount = this.commands.filter((item) =>
        item.startsWith("setoption"),
      ).length;
      if (this.failOptions && optionCount >= 3) {
        const waiter = this.waiters.shift();
        waiter?.reject(new Error("engine not ready after options"));
      } else {
        this.emit("readyok");
      }
      return;
    }
    if (command.startsWith("go ")) {
      // Live analysis is MultiPV=3: a complete, same-depth batch is required
      // before any line may be treated as a definitive result.
      this.emit("info depth 8 multipv 1 score cp 0 pv e2e4");
      this.emit("info depth 8 multipv 2 score cp -20 pv d2d4");
      this.emit("info depth 8 multipv 3 score cp -40 pv g1f3");
      if (!this.pendingGo) this.emit("bestmove e2e4");
    }
  }

  request(
    command: string,
    predicate: (line: string) => boolean,
  ): Promise<string> {
    return new Promise<string>((resolve, reject) => {
      this.waiters.push({ predicate, resolve, reject });
      this.send(command);
    });
  }

  async close(): Promise<void> {
    this.closed = true;
  }
}

async function waitFor(predicate: () => boolean, timeoutMs = 3000): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (predicate()) return;
    await Bun.sleep(5);
  }
  throw new Error("زمان انتظار موتور تمام شد.");
}

test("a stopped search never remains as an active search", async () => {
  const engines: FakeEngine[] = [];
  const service = new AnalysisService(() => {
    const engine = new FakeEngine();
    engine.pendingGo = true;
    engines.push(engine);
    return engine as unknown as UciEngine;
  });

  try {
    const stopped = service.analyze({ fen: STANDARD_FEN, movetime: 500 });
    await waitFor(() =>
      engines.some((engine) => engine.commands.some((cmd) => cmd.startsWith("go "))),
    );
    await service.stop();

    let rejected = false;
    try {
      await stopped;
    } catch {
      rejected = true;
    }
    expect(rejected).toBe(true);

    // The failed search left no active search behind; the queue still works.
    engines[0]!.pendingGo = false;
    const next = await service.analyze({ fen: STANDARD_FEN, movetime: 300 });
    expect(next.ok).toBe(true);
    expect(next.lines.length).toBe(3);
    expect(next.lines.map((item) => item.multipv)).toEqual([1, 2, 3]);
  } finally {
    await service.close();
  }
});

test("an engine that exited is replaced on the next analysis", async () => {
  const engines: FakeEngine[] = [];
  const service = new AnalysisService(() => {
    const engine = new FakeEngine();
    engines.push(engine);
    return engine as unknown as UciEngine;
  });

  try {
    const first = await service.analyze({ fen: STANDARD_FEN, movetime: 300 });
    expect(first.ok).toBe(true);
    expect(engines.length).toBe(1);

    // Simulate the Stockfish process exiting between searches.
    engines[0]!.closed = true;

    const second = await service.analyze({ fen: STANDARD_FEN, movetime: 300 });
    expect(second.ok).toBe(true);
    expect(engines.length).toBe(2);
  } finally {
    await service.close();
  }
});

test("a failed live-option restore discards the engine instead of reusing it", async () => {
  const engines: FakeEngine[] = [];
  const service = new AnalysisService(() => {
    const engine = new FakeEngine();
    engines.push(engine);
    return engine as unknown as UciEngine;
  });

  try {
    // Warm up a healthy engine with live defaults.
    const warmup = await service.analyze({ fen: STANDARD_FEN, movetime: 300 });
    expect(warmup.ok).toBe(true);
    expect(engines.length).toBe(1);

    // Make the restore-to-live step fail after the exact search.
    engines[0]!.failOptions = true;
    let rejected = false;
    try {
      await service.analyzeExact({
        fen: STANDARD_FEN,
        depth: 8,
        movetime: 300,
        threads: 1,
        hash: 32,
      });
    } catch {
      rejected = true;
    }
    expect(rejected).toBe(true);
    expect(engines[0]!.closed).toBe(true);

    // The next search gets a fresh process with MultiPV=3, not stale options.
    const next = await service.analyze({ fen: STANDARD_FEN, movetime: 300 });
    expect(next.ok).toBe(true);
    expect(engines.length).toBe(2);
    expect(engines[1]!.commands).toContain("setoption name MultiPV value 3");
    const go = engines[1]!.commands.find((cmd) => cmd.startsWith("go "));
    expect(go).toBe("go movetime 300");
  } finally {
    await service.close();
  }
});
