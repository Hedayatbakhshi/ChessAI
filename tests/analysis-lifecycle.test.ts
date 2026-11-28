import { expect, test } from "bun:test";
import {
  AnalysisQueueFullError,
  AnalysisService,
  AnalysisServiceClosedError,
  MAX_PENDING_JOBS,
} from "../src/server/analysisService";
import type { UciEngine } from "../src/engine/UciEngine";
import { PlayBatchCollector } from "../src/server/playBatch";
import {
  STDERR_MAX_LINES,
  STDERR_MAX_LINE_LENGTH,
  pushStderrLine,
} from "../src/engine/stderrBuffer";
import type { PrincipalVariation } from "../src/shared/types";

const FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

class GateEngine {
  commands: string[] = [];
  closeCount = 0;
  resolveOnStop: boolean;
  autoBestmove: boolean;
  private listeners: Array<(line: string) => void> = [];
  private waiters: Array<{ predicate: (line: string) => boolean; resolve: (line: string) => void; reject: (e: Error) => void }> = [];
  private searchResolve: (() => void) | null = null;

  constructor(resolveOnStop = true, autoBestmove = false) {
    this.resolveOnStop = resolveOnStop;
    this.autoBestmove = autoBestmove;
  }

  isRunning() { return this.closeCount === 0; }
  engineVersion() { return "Gate 19"; }
  get path() { return "gate"; }
  subscribe(listener: (line: string) => void) {
    this.listeners.push(listener);
    return () => { this.listeners = this.listeners.filter((item) => item !== listener); };
  }
  private emit(line: string) {
    for (const listener of [...this.listeners]) listener(line);
    for (const waiter of [...this.waiters]) {
      if (waiter.predicate(line)) {
        this.waiters = this.waiters.filter((item) => item !== waiter);
        waiter.resolve(line);
      }
    }
  }
  request(command: string, predicate: (line: string) => boolean): Promise<string> {
    return new Promise<string>((resolve, reject) => {
      this.waiters.push({ predicate, resolve, reject });
      this.send(command);
    });
  }
  release(): void {
    if (this.searchResolve) {
      const resolve = this.searchResolve;
      this.searchResolve = null;
      resolve();
    }
  }
  send(command: string): void {
    this.commands.push(command);
    if (command === "uci") { this.emit("id name Gate 19"); this.emit("uciok"); }
    else if (command === "isready") this.emit("readyok");
    else if (command.startsWith("go ")) {
      this.emit("info depth 4 multipv 1 score cp 10 pv e2e4 e7e5");
      const promise = new Promise<void>((resolve) => { this.searchResolve = resolve; });
      void promise.then(() => this.emit("bestmove e2e4 ponder e7e5"));
      if (this.autoBestmove) queueMicrotask(() => this.release());
    } else if (command === "stop") {
      if (this.resolveOnStop) this.release();
    }
  }
  async close(): Promise<void> { this.closeCount++; this.release(); }
}

async function waitUntil(predicate: () => boolean, timeoutMs = 3000): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (predicate()) return;
    await Bun.sleep(5);
  }
  throw new Error("timeout");
}

function makeService(resolveOnStop = true, autoBestmove = false) {
  const engines: GateEngine[] = [];
  const service = new AnalysisService(() => {
    const engine = new GateEngine(resolveOnStop, autoBestmove);
    engines.push(engine);
    return engine as unknown as UciEngine;
  });
  return { service, engines };
}

const analyzeRequest = { positionCommand: `position fen ${FEN}`, fen: FEN, movetime: 200 };

test("concurrent close is idempotent and no engine is created after close", async () => {
  const { service, engines } = makeService();
  const job = service.analyze(analyzeRequest).catch(() => undefined);
  await waitUntil(() => engines.length === 1);
  await Promise.all([service.close(), service.close(), service.close()]);

  expect(engines.length).toBe(1);
  expect(engines[0]!.closeCount).toBe(1);
  await expect(service.analyze(analyzeRequest)).rejects.toBeInstanceOf(AnalysisServiceClosedError);
  expect(engines.length).toBe(1);
  await job.catch(() => undefined);
});

test("enqueue racing with close is rejected and queued jobs never respawn the engine", async () => {
  const { service, engines } = makeService();
  const active = service.analyze(analyzeRequest).catch(() => undefined);
  await waitUntil(() => engines.length === 1);
  const queued = service.analyze(analyzeRequest).catch((error) => error);
  const closing = service.close();
  const late = service.analyze(analyzeRequest).catch((error) => error);

  expect(await late).toBeInstanceOf(AnalysisServiceClosedError);
  expect(await queued).toBeInstanceOf(AnalysisServiceClosedError);
  await closing;
  expect(engines.length).toBe(1);
  expect(engines[0]!.closeCount).toBe(1);
  await active;
});

test("queue is bounded, rejects excess jobs and recovers capacity", async () => {
  const { service, engines } = makeService(true);
  const jobs: Promise<unknown>[] = [];
  for (let index = 0; index < MAX_PENDING_JOBS; index++) {
    jobs.push(service.analyze(analyzeRequest).catch((error) => error));
  }
  await waitUntil(() => engines.length === 1);
  const rejected = await service.analyze(analyzeRequest).catch((error) => error);
  expect(rejected).toBeInstanceOf(AnalysisQueueFullError);

  await service.stop();
  await Promise.all(jobs);
  engines[0]!.autoBestmove = true;
  const healthy = await service.analyze(analyzeRequest);
  expect(healthy.ok).toBe(true);
  await service.close();
  expect(engines.length).toBe(1);
});

test("stop releases pending capacity and a later valid request succeeds", async () => {
  const { service, engines } = makeService(true);
  const first = service.analyze(analyzeRequest).catch((error) => error);
  // (gate resolves on stop; auto response is enabled after cancellation)
  const second = service.analyze(analyzeRequest).catch((error) => error);
  await waitUntil(() => engines[0]?.commands.some((command) => command.startsWith("go ")) === true);
  await service.stop();
  await Promise.all([first, second]);
  engines[0]!.autoBestmove = true;
  const healthy = await service.analyze(analyzeRequest);
  expect(healthy.ok).toBe(true);
  await service.close();
});

function pv(multipv: number, depth = 5): PrincipalVariation {
  return { multipv, depth, score: { kind: "cp", value: 10 }, pv: ["e2e4"], raw: "info" };
}

test("play batches are complete, bounded and resettable", () => {
  const collector = new PlayBatchCollector(4);
  expect(collector.push(pv(1))).toBeNull();
  collector.reset();
  let completed: PrincipalVariation[] | null = null;
  for (let index = 1; index <= 4; index++) {
    completed = collector.push(pv(index));
  }
  expect(completed).not.toBeNull();
  expect(completed!.length).toBe(4);
  expect(collector.size).toBe(0);

  // Duplicate indices and flooding cannot grow the batch without bound.
  for (let index = 0; index < 9; index++) {
    expect(collector.push(pv(1))).toBeNull();
  }
  expect(collector.size).toBe(0);
  collector.reset();
  expect(collector.size).toBe(0);
});

test("stderr buffer stays bounded but keeps the newest lines", () => {
  const lines: string[] = [];
  for (let index = 0; index < 1_000; index++) {
    pushStderrLine(lines, `error ${index} ${"x".repeat(1_000)}`);
  }
  expect(lines.length).toBe(STDERR_MAX_LINES);
  expect(lines.every((line) => line.length <= STDERR_MAX_LINE_LENGTH)).toBe(true);
  expect(lines[lines.length - 1]!.startsWith(`error 999`)).toBe(true);
});
