import { expect, test } from "bun:test";
import type { TauriBridge } from "../src/engine/tauriEngineTransport";
import {
  createTauriEngineTransport,
  EVENTS,
  tauriBridgeFromWindow,
} from "../src/engine/tauriEngineTransport";
import type { EngineTransportHandlers } from "../src/engine/EngineTransport";

type Deferred<T> = {
  promise: Promise<T>;
  resolve: (value: T) => void;
  reject: (error: unknown) => void;
};

/** Let every pending promise callback run (spawn is async, so microtasks are not enough). */
const tick = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

function deferred<T>(): Deferred<T> {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

/** Fake Rust side: records commands, lets the test emit engine events. */
function fakeBridge() {
  const calls: Array<{ command: string; args?: Record<string, unknown> }> = [];
  const listeners = new Map<string, Array<(event: { payload: unknown }) => void>>();
  const spawn = deferred<number>();

  const bridge: TauriBridge = {
    invoke<T>(command: string, args?: Record<string, unknown>): Promise<T> {
      calls.push({ command, args });
      if (command === "engine_spawn") return spawn.promise as Promise<T>;
      if (command === "engine_kill") return Promise.resolve(true as T);
      return Promise.resolve(undefined as T);
    },
    listen(event, handler) {
      const list = listeners.get(event) ?? [];
      list.push(handler);
      listeners.set(event, list);
      return Promise.resolve(() => {
        listeners.set(
          event,
          (listeners.get(event) ?? []).filter((item) => item !== handler),
        );
      });
    },
  };

  const emit = (event: string, payload: unknown): void => {
    for (const handler of [...(listeners.get(event) ?? [])]) handler({ payload });
  };

  return { bridge, calls, emit, spawn };
}

function collectors() {
  const lines: string[] = [];
  const stderr: string[] = [];
  const errors: Error[] = [];
  const handlers: EngineTransportHandlers = {
    onLine: (line) => lines.push(line),
    onStderrLine: (line) => stderr.push(line),
    onError: (error) => errors.push(error),
  };
  return { lines, stderr, errors, handlers };
}

const writes = (calls: Array<{ command: string; args?: Record<string, unknown> }>) =>
  calls
    .filter((call) => call.command === "engine_write")
    .map((call) => String(call.args?.command));

test("commands are queued until engine_spawn resolves, then flushed in order", async () => {
  const { bridge, calls, spawn } = fakeBridge();
  const { handlers } = collectors();
  const transport = createTauriEngineTransport("/engines/stockfish", handlers, bridge);

  transport.write("uci");
  transport.write("isready");
  await tick();
  expect(writes(calls)).toEqual([]);

  spawn.resolve(7);
  await tick();
  expect(writes(calls)).toEqual(["uci", "isready"]);
});

test("only this engine's lines reach the handlers", async () => {
  const { bridge, emit, spawn } = fakeBridge();
  const { handlers, lines, stderr } = collectors();
  const transport = createTauriEngineTransport("/engines/stockfish", handlers, bridge);
  spawn.resolve(3);
  await tick();

  emit(EVENTS.line, { id: 3, line: "uciok" });
  emit(EVENTS.line, { id: 99, line: "someone else" });
  emit(EVENTS.line, "garbage payload");
  emit(EVENTS.stderr, { id: 3, line: "NNUE loaded" });

  expect(lines).toEqual(["uciok"]);
  expect(stderr).toEqual(["NNUE loaded"]);
  transport.kill();
});

test("kill reaps the engine and resolves waitForExit", async () => {
  const { bridge, calls, spawn } = fakeBridge();
  const { handlers } = collectors();
  const transport = createTauriEngineTransport("/engines/stockfish", handlers, bridge);
  spawn.resolve(11);
  await tick();

  transport.kill();
  await transport.waitForExit();

  expect(calls.some((call) => call.command === "engine_kill")).toBe(true);
});

test("engine://exit resolves waitForExit exactly once without killing", async () => {
  const { bridge, emit, spawn, calls } = fakeBridge();
  const { handlers } = collectors();
  const transport = createTauriEngineTransport("/engines/stockfish", handlers, bridge);
  spawn.resolve(5);
  await tick();

  emit(EVENTS.exit, { id: 5 });
  await transport.waitForExit();

  expect(calls.some((call) => call.command === "engine_kill")).toBe(false);
});

test("a failed spawn reports the error and does not hang waitForExit", async () => {
  const { bridge, spawn } = fakeBridge();
  const { handlers, errors } = collectors();
  const transport = createTauriEngineTransport("/missing/stockfish", handlers, bridge);

  spawn.reject(new Error("failed to start engine"));
  await transport.waitForExit();

  expect(errors).toHaveLength(1);
  expect(errors[0]!.message).toContain("failed to start engine");
});

test("bridge is absent outside Tauri, so the Bun build keeps using Bun.spawn", () => {
  expect(tauriBridgeFromWindow({})).toBeNull();
  expect(
    tauriBridgeFromWindow({
      __TAURI__: { core: { invoke: () => Promise.resolve() }, event: { listen: () => Promise.resolve(() => {}) } },
    }),
  ).not.toBeNull();
});
