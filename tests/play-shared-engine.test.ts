import { expect, test } from "bun:test";
import { AnalysisService } from "../src/server/analysisService";
import type { UciEngine } from "../src/engine/UciEngine";

class SharedEngine {
  commands: string[] = [];
  closed = false;
  batches = 14;
  private listeners: Array<(line: string) => void> = [];
  private waiters: Array<{
    predicate: (line: string) => boolean;
    resolve: (line: string) => void;
    reject: (error: Error) => void;
  }> = [];

  isRunning() { return !this.closed; }
  engineVersion() { return "Fake 19"; }
  get path() { return "fake-shared"; }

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

  send(command: string): void {
    this.commands.push(command);
    if (command === "uci") { this.emit("id name Fake 19"); this.emit("uciok"); return; }
    if (command === "isready") { this.emit("readyok"); return; }
    if (command.startsWith("go infinite")) {
      queueMicrotask(() => {
        for (let depth = 1; depth <= this.batches; depth++) {
          for (let index = 1; index <= 4; index++) {
            this.emit(`info depth ${depth} multipv ${index} score cp ${100 - index * 10} pv e2e4 e7e5`);
          }
        }
      });
      return;
    }
    if (command === "stop") this.emit("bestmove e2e4 ponder e7e5");
  }

  async close(): Promise<void> { this.closed = true; }
}

test("one shared engine serves repeated full-power play searches", async () => {
  let created = 0;
  const engines: SharedEngine[] = [];
  const service = new AnalysisService((_path) => {
    created++;
    const engine = new SharedEngine();
    engines.push(engine);
    return engine as unknown as UciEngine;
  }, 5000);

  try {
    for (let round = 0; round < 3; round++) {
      let batches = 0;
      const response = await service.playSearch({
        positionCommand: "position fen rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
        fen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
        multipv: 4,
        safetyMs: 5000,
        onCompleteBatch: () => {
          batches++;
          return batches >= 10;
        },
      });
      expect(response.ok).toBe(true);
      expect(response.iterations).toBeGreaterThanOrEqual(10);
      expect(response.bestmove).toBe("e2e4");
      expect(response.lines.length).toBe(4);
    }

    expect(created).toBe(1);
    expect(engines[0]!.closed).toBe(false);
    const commands = engines[0]!.commands;
    expect(commands).toContain("setoption name MultiPV value 4");
    // Threads/Hash are only touched by the normal live defaults (handshake and
    // restore), never by the play search itself.
    const searchStart = commands.indexOf("position fen rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1");
    const searchCommands = commands.slice(searchStart, searchStart + 3);
    expect(searchCommands.some((item) => item.includes("setoption name Threads"))).toBe(false);
    expect(searchCommands.some((item) => item.includes("setoption name Hash"))).toBe(false);
    expect(commands.some((item) => item.includes("movetime"))).toBe(false);
  } finally {
    await service.close();
    expect(created).toBe(1);
    expect(engines[0]!.closed).toBe(true);
  }
});
