import type {
  EngineTransport,
  EngineTransportFactory,
  EngineTransportHandlers,
} from "./EngineTransport";

/**
 * Third `EngineTransport` implementation: Stockfish compiled to WebAssembly,
 * running in a Worker inside the WebView.
 *
 * Why this exists: Android cannot execute a binary from app-writable storage
 * (W^X, API 29+), and a native JNI bridge is weeks of work. A single-threaded
 * wasm engine needs no NDK, no SharedArrayBuffer and no cross-origin isolation —
 * so it is the shortest path to an APK that really analyses.
 *
 * Trade-off, stated plainly: wasm is roughly 5–10× slower than a native ARM64
 * build and adds ~40–80 MB to the app. The native library remains the goal;
 * this is what makes Android usable before that lands.
 *
 * Everything is injected (worker factory, handlers), so this is testable under
 * Bun with a fake worker — no wasm binary needed.
 */

/** The subset of `Worker` we use; keeps the module free of DOM types. */
export type EngineWorker = {
  postMessage(message: string): void;
  addEventListener(type: string, listener: (event: WorkerEvent) => void): void;
  removeEventListener(type: string, listener: (event: WorkerEvent) => void): void;
  terminate(): void;
};

export type WorkerEvent = {
  /** Worker `message` payload: a line, a chunk of lines, or `{ line }`. */
  data?: unknown;
  /** Worker `error` payload. */
  message?: unknown;
};

function textFromPayload(payload: unknown): string | null {
  if (typeof payload === "string") return payload;
  if (payload && typeof payload === "object" && "line" in payload) {
    const line = (payload as { line?: unknown }).line;
    return typeof line === "string" ? line : null;
  }
  return null;
}

export function createWasmEngineTransport(
  path: string,
  handlers: EngineTransportHandlers,
  createWorker: (path: string) => EngineWorker,
): EngineTransport {
  let worker: EngineWorker | null = null;
  let settled = false;
  let settleExit: () => void = () => {};
  const exited = new Promise<void>((resolve) => {
    settleExit = resolve;
  });

  const finish = (): void => {
    if (settled) return;
    settled = true;
    settleExit();
  };

  const onMessage = (event: WorkerEvent): void => {
    const text = textFromPayload(event.data);
    if (text === null) return;
    // A worker may deliver several UCI lines in one message.
    for (const raw of text.split("\n")) {
      const line = raw.replace(/\r$/, "");
      if (line.length === 0) continue;
      handlers.onLine(line);
    }
  };

  const onError = (event: WorkerEvent): void => {
    const detail =
      typeof event.message === "string" ? event.message : "wasm engine worker failed";
    handlers.onError(new Error(detail));
    finish();
  };

  try {
    worker = createWorker(path);
    worker.addEventListener("message", onMessage);
    worker.addEventListener("error", onError);
  } catch (error) {
    handlers.onError(error instanceof Error ? error : new Error(String(error)));
    finish();
  }

  return {
    path,

    write(command: string): void {
      if (!worker) {
        handlers.onError(new Error("wasm engine worker is not running"));
        return;
      }
      try {
        // stockfish.js expects newline-terminated commands.
        worker.postMessage(command.endsWith("\n") ? command : `${command}\n`);
      } catch (error) {
        handlers.onError(error instanceof Error ? error : new Error(String(error)));
      }
    },

    kill(): void {
      if (worker) {
        try {
          worker.removeEventListener("message", onMessage);
          worker.removeEventListener("error", onError);
          worker.terminate();
        } catch {
          // Terminating an already-dead worker must not throw into the caller.
        }
        worker = null;
      }
      finish();
    },

    waitForExit(): Promise<void> {
      return exited;
    },
  };
}

/** Factory shaped for `UciEngine`'s transport parameter. */
export function wasmEngineTransportFactory(
  createWorker: (path: string) => EngineWorker,
): EngineTransportFactory {
  return (path, handlers) => createWasmEngineTransport(path, handlers, createWorker);
}
