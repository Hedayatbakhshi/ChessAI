import { validateUciCommand } from "../shared/uciInput";
import { pushStderrLine } from "./stderrBuffer";
import { bunEngineTransportFactory } from "./bunEngineTransport";
import type { EngineTransport, EngineTransportFactory } from "./EngineTransport";

type Waiter = {
  predicate: (line: string) => boolean;
  resolve: (line: string) => void;
  reject: (error: Error) => void;
  timer: ReturnType<typeof setTimeout>;
  label: string;
};

/**
 * Real UCI client for a persistent Stockfish process.
 * No simulation: every line comes from the engine's stdout.
 *
 * The process itself is owned by an {@link EngineTransport}; this class owns
 * only UCI semantics (waiters, identifiers, stderr buffer). Swapping the
 * transport is what lets the same tested logic run under Tauri or Android.
 */
export class UciEngine {
  readonly path: string;
  private readonly transport: EngineTransport;
  private readonly waiters: Waiter[] = [];
  private readonly subscribers: Array<(line: string) => void> = [];
  private readonly stderrLines: string[] = [];
  private readonly idLines: string[] = [];
  private closed = false;
  private exited = false;

  constructor(path: string, transportFactory: EngineTransportFactory = bunEngineTransportFactory) {
    this.path = path;
    this.transport = transportFactory(path, {
      onLine: (line) => this.onLine(line),
      onStderrLine: (line) => pushStderrLine(this.stderrLines, line),
      onError: (error) => this.rejectAll(error),
    });

    void this.transport.waitForExit().then(() => {
      this.exited = true;
      this.rejectAll(new Error("Stockfish process exited unexpectedly"));
    });
  }

  /** Subscribe to every stdout line. Returns an unsubscribe function. */
  subscribe(listener: (line: string) => void): () => void {
    this.subscribers.push(listener);
    return () => {
      const i = this.subscribers.indexOf(listener);
      if (i >= 0) this.subscribers.splice(i, 1);
    };
  }

  /** Send a raw UCI command (a trailing newline is added when missing). */
  send(command: string): void {
    if (this.closed) throw new Error("UCI engine is already closed");
    this.transport.write(validateUciCommand(command));
  }

  /** Register a waiter BEFORE writing, then send the command. Avoids races. */
  async request(
    command: string,
    predicate: (line: string) => boolean,
    timeoutMs = 10_000,
    label = "response",
  ): Promise<string> {
    const pending = this.waitFor(predicate, timeoutMs, label);
    this.send(command);
    return pending;
  }

  waitFor(
    predicate: (line: string) => boolean,
    timeoutMs = 10_000,
    label = "response",
  ): Promise<string> {
    if (this.closed) {
      return Promise.reject(new Error("UCI engine is already closed"));
    }
    return new Promise<string>((resolve, reject) => {
      const timer = setTimeout(() => {
        const i = this.waiters.findIndex((w) => w.timer === timer);
        if (i >= 0) this.waiters.splice(i, 1);
        const tail = this.stderrLines.slice(-3).join(" | ");
        reject(
          new Error(
            `Timeout after ${timeoutMs}ms waiting for ${label}` +
              (tail ? ` — stderr: ${tail}` : ""),
          ),
        );
      }, timeoutMs);

      this.waiters.push({ predicate, resolve, reject, timer, label });
    });
  }

  getStderr(): string {
    return this.stderrLines.join("\n");
  }

  /** Real UCI identification string, e.g. "Stockfish 19". */
  engineVersion(): string {
    const name = this.idLines.find((line) => line.startsWith("id name "));
    return name ? name.slice("id name ".length).trim() : "unknown";
  }

  isRunning(): boolean {
    return !this.exited && !this.closed;
  }

  async close(): Promise<void> {
    if (this.closed) return;
    this.closed = true;
    try {
      this.transport.write("quit");
    } catch {
      // Engine may already be gone; cleanup below still runs.
    }

    const killer = setTimeout(() => {
      if (!this.exited) this.transport.kill();
    }, 2_000);

    try {
      await this.transport.waitForExit();
    } finally {
      clearTimeout(killer);
      if (!this.exited) this.transport.kill();
      this.rejectAll(new Error("UCI engine closed"));
    }
  }

  private onLine(line: string): void {
    if (line.startsWith("id name ") || line.startsWith("id author ")) {
      this.idLines.push(line);
    }

    for (const listener of this.subscribers) {
      try {
        listener(line);
      } catch {
        // A broken subscriber must not break the UCI reader.
      }
    }

    for (let i = this.waiters.length - 1; i >= 0; i--) {
      const waiter = this.waiters[i]!;
      if (waiter.predicate(line)) {
        clearTimeout(waiter.timer);
        this.waiters.splice(i, 1);
        waiter.resolve(line);
      }
    }
  }

  private rejectAll(error: Error): void {
    while (this.waiters.length > 0) {
      const waiter = this.waiters.pop()!;
      clearTimeout(waiter.timer);
      waiter.reject(error);
    }
  }
}
