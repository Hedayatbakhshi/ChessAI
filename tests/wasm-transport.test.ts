import { expect, test } from "bun:test";
import type { EngineTransportHandlers } from "../src/engine/EngineTransport";
import type { EngineWorker } from "../src/engine/wasmEngineTransport";
import {
  createWasmEngineTransport,
  wasmEngineTransportFactory,
} from "../src/engine/wasmEngineTransport";

type Listener = (event: { data?: unknown; message?: unknown }) => void;

/** Stand-in for a Web Worker running stockfish.wasm. */
function fakeWorker() {
  const listeners = new Map<string, Listener[]>();
  const posted: string[] = [];
  let terminated = false;

  const worker: EngineWorker = {
    postMessage(message: string) {
      posted.push(message);
    },
    addEventListener(type: string, listener: Listener) {
      listeners.set(type, [...(listeners.get(type) ?? []), listener]);
    },
    removeEventListener(type: string, listener: Listener) {
      listeners.set(
        type,
        (listeners.get(type) ?? []).filter((item) => item !== listener),
      );
    },
    terminate() {
      terminated = true;
    },
  };

  const emit = (type: string, event: { data?: unknown; message?: unknown }): void => {
    for (const listener of [...(listeners.get(type) ?? [])]) listener(event);
  };

  return {
    worker,
    posted,
    emit,
    get terminated() {
      return terminated;
    },
    get listenerCount() {
      return ["message", "error"].reduce((sum, key) => sum + (listeners.get(key)?.length ?? 0), 0);
    },
  };
}

function collectors() {
  const lines: string[] = [];
  const errors: Error[] = [];
  const handlers: EngineTransportHandlers = {
    onLine: (line) => lines.push(line),
    onStderrLine: () => {},
    onError: (error) => errors.push(error),
  };
  return { lines, errors, handlers };
}

test("commands are newline-terminated before reaching the worker", () => {
  const fake = fakeWorker();
  const { handlers } = collectors();
  const transport = createWasmEngineTransport("stockfish.wasm", handlers, () => fake.worker);

  transport.write("uci");
  transport.write("go depth 5\n");

  expect(fake.posted).toEqual(["uci\n", "go depth 5\n"]);
  transport.kill();
});

test("one worker message containing several lines is split", () => {
  const fake = fakeWorker();
  const { handlers, lines } = collectors();
  createWasmEngineTransport("stockfish.wasm", handlers, () => fake.worker);

  fake.emit("message", { data: "id name Stockfish 19\r\nuciok\r\n" });
  fake.emit("message", { data: { line: "readyok" } });
  fake.emit("message", { data: "" });
  fake.emit("message", { data: 42 });

  expect(lines).toEqual(["id name Stockfish 19", "uciok", "readyok"]);
});

test("kill terminates the worker once and resolves waitForExit", async () => {
  const fake = fakeWorker();
  const { handlers } = collectors();
  const transport = createWasmEngineTransport("stockfish.wasm", handlers, () => fake.worker);

  transport.kill();
  await transport.waitForExit();
  transport.kill();
  await transport.waitForExit();

  expect(fake.terminated).toBe(true);
  expect(fake.listenerCount).toBe(0);
});

test("writing after kill reports an error instead of throwing", () => {
  const fake = fakeWorker();
  const { handlers, errors } = collectors();
  const transport = createWasmEngineTransport("stockfish.wasm", handlers, () => fake.worker);

  transport.kill();
  transport.write("uci");

  expect(errors).toHaveLength(1);
  expect(errors[0]!.message).toContain("not running");
});

test("a worker error surface is reported and ends the transport", async () => {
  const fake = fakeWorker();
  const { handlers, errors } = collectors();
  const transport = createWasmEngineTransport("stockfish.wasm", handlers, () => fake.worker);

  fake.emit("error", { message: "wasm out of memory" });
  await transport.waitForExit();

  expect(errors[0]!.message).toContain("out of memory");
});

test("a worker that cannot start fails fast without hanging", async () => {
  const { handlers, errors } = collectors();
  const transport = createWasmEngineTransport("missing.wasm", handlers, () => {
    throw new Error("cannot load worker");
  });

  await transport.waitForExit();
  expect(errors).toHaveLength(1);
  expect(errors[0]!.message).toContain("cannot load worker");
});

test("the factory is shaped for UciEngine's transport parameter", () => {
  const fake = fakeWorker();
  const { handlers } = collectors();
  const factory = wasmEngineTransportFactory(() => fake.worker);
  const transport = factory("stockfish.wasm", handlers);

  expect(transport.path).toBe("stockfish.wasm");
  expect(typeof transport.write).toBe("function");
  expect(typeof transport.waitForExit).toBe("function");
  transport.kill();
});

