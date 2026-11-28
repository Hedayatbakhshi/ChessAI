import { expect, test } from "bun:test";
import { AnalysisService } from "../src/server/analysisService";
import type { UciEngine } from "../src/engine/UciEngine";
import { InvalidUciInputError } from "../src/shared/uciInput";

const FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

class RecordingEngine {
  commands: string[] = [];
  closed = false;
  private listeners: Array<(line: string) => void> = [];
  private waiters: Array<{ predicate: (line: string) => boolean; resolve: (line: string) => void }> = [];

  isRunning() { return !this.closed; }
  engineVersion() { return "Recording 19"; }
  get path() { return "recording"; }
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
    return new Promise<string>((resolve) => {
      this.waiters.push({ predicate, resolve });
      this.send(command);
    });
  }
  send(command: string): void {
    // This is exactly where a real UciEngine would write to stdin.
    this.commands.push(command);
    if (command === "uci") { this.emit("id name Recording 19"); this.emit("uciok"); }
    else if (command === "isready") this.emit("readyok");
    else if (command.startsWith("go ")) {
      queueMicrotask(() => {
        this.emit("info depth 4 multipv 1 score cp 12 pv e2e4 e7e5");
        this.emit("info depth 4 multipv 2 score cp 5 pv d2d4 e7e5");
        this.emit("info depth 4 multipv 3 score cp -3 pv g1f3 e7e5");
        this.emit("bestmove e2e4 ponder e7e5");
      });
    } else if (command === "stop") this.emit("bestmove e2e4");
  }
  async close(): Promise<void> { this.closed = true; }
}

test("malicious analyze input never sends an extra command and engine stays usable", async () => {
  const engine = new RecordingEngine();
  const service = new AnalysisService(() => engine as unknown as UciEngine);
  try {
    const attacks = [
      `position fen ${FEN}\nquit`,
      `position fen ${FEN} moves e2e4\r\nsetoption name Threads value 128`,
      "position startpos\nsetoption name Hash value 4096",
    ];
    for (const attack of attacks) {
      let rejected = false;
      try {
        await service.analyze({ positionCommand: attack, fen: FEN, movetime: 200 });
      } catch (error) {
        rejected = error instanceof InvalidUciInputError;
      }
      expect(rejected).toBe(true);
    }

    const dangerous = engine.commands.filter(
      (command) =>
        command.includes("\n") ||
        command.includes("\r") ||
        /Threads value 128/.test(command) ||
        /Hash value 4096/.test(command) ||
        command === "quit",
    );
    expect(dangerous).toEqual([]);

    const healthy = await service.analyze({
      positionCommand: `position fen ${FEN}`,
      fen: FEN,
      movetime: 200,
    });
    expect(healthy.ok).toBe(true);
    expect(healthy.lines.length).toBe(3);
    expect(healthy.bestmove).toBe("e2e4");
    expect(engine.closed).toBe(false);
  } finally {
    await service.close();
  }
});

test("malicious fen/moves payloads are rejected before reaching the engine", async () => {
  const engine = new RecordingEngine();
  const service = new AnalysisService(() => engine as unknown as UciEngine);
  try {
    await expect(
      service.analyze({ fen: `${FEN}\u0000quit`, movetime: 200 }),
    ).rejects.toBeInstanceOf(InvalidUciInputError);
    await expect(
      service.analyze({ fen: FEN, moves: ["e2e4\nquit"], movetime: 200 }),
    ).rejects.toBeInstanceOf(InvalidUciInputError);
    expect(engine.commands.filter((command) => command.includes("quit"))).toEqual([]);
  } finally {
    await service.close();
  }
});
