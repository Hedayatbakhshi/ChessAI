import type { EngineTransport, EngineTransportHandlers } from "./EngineTransport";

/**
 * Tauri implementation of the engine transport.
 *
 * The process lives in Rust (`src-tauri/src/commands/engine.rs`); this module
 * only forwards commands and receives line events. That keeps `UciEngine`, and
 * therefore all analysis logic, identical to the Bun build.
 *
 * No npm dependency is required: the bridge is injected, defaulting to Tauri's
 * `withGlobalTauri` globals, which also makes it testable with a fake bridge.
 */

type UnlistenFn = () => void;

export type TauriBridge = {
  invoke<T>(command: string, args?: Record<string, unknown>): Promise<T>;
  listen(event: string, handler: (event: { payload: unknown }) => void): Promise<UnlistenFn>;
};

export const EVENTS = {
  line: "engine://line",
  stderr: "engine://stderr",
  exit: "engine://exit",
} as const;

type LinePayload = { id: number; line: string };

function isLinePayload(value: unknown): value is LinePayload {
  if (typeof value !== "object" || value === null) return false;
  const payload = value as Partial<LinePayload>;
  return typeof payload.id === "number" && typeof payload.line === "string";
}

function isSameEngine(value: unknown, id: number): boolean {
  return (
    typeof value === "object" &&
    value !== null &&
    (value as { id?: unknown }).id === id
  );
}

type TauriGlobals = {
  __TAURI__?: {
    core?: { invoke?: TauriBridge["invoke"] };
    event?: { listen?: TauriBridge["listen"] };
  };
};

/** Build a bridge from `window.__TAURI__` (requires `withGlobalTauri: true`). */
export function tauriBridgeFromWindow(scope: unknown = globalThis): TauriBridge | null {
  const globals = scope as TauriGlobals;
  const invoke = globals.__TAURI__?.core?.invoke;
  const listen = globals.__TAURI__?.event?.listen;
  if (typeof invoke !== "function" || typeof listen !== "function") return null;

  return {
    invoke: <T>(command: string, args?: Record<string, unknown>) => invoke<T>(command, args),
    listen: (event, handler) => listen(event, handler),
  };
}

export function createTauriEngineTransport(
  path: string,
  handlers: EngineTransportHandlers,
  bridge: TauriBridge,
): EngineTransport {
  let id: number | null = null;
  let killed = false;
  const pending: string[] = [];
  const unlisteners: UnlistenFn[] = [];

  let settleExit: () => void = () => {};
  const exited = new Promise<void>((resolve) => {
    settleExit = resolve;
  });

  const cleanup = (): void => {
    while (unlisteners.length > 0) {
      const unlisten = unlisteners.pop();
      try {
        unlisten?.();
      } catch {
        // Unlisten failures must not mask the exit.
      }
    }
    settleExit();
  };

  const writeNow = (command: string): Promise<void> =>
    bridge.invoke<void>("engine_write", { id, command }).catch((error: unknown) => {
      handlers.onError(error instanceof Error ? error : new Error(String(error)));
    });

  // Commands sent before `engine_spawn` returns are queued, so `UciEngine` can
  // write immediately after construction without knowing that spawning is async.
  const ready = (async (): Promise<void> => {
    try {
      unlisteners.push(
        await bridge.listen(EVENTS.line, (event) => {
          if (id !== null && isSameEngine(event.payload, id) && isLinePayload(event.payload)) {
            handlers.onLine(event.payload.line);
          }
        }),
      );
      unlisteners.push(
        await bridge.listen(EVENTS.stderr, (event) => {
          if (id !== null && isSameEngine(event.payload, id) && isLinePayload(event.payload)) {
            handlers.onStderrLine(event.payload.line);
          }
        }),
      );
      unlisteners.push(
        await bridge.listen(EVENTS.exit, (event) => {
          if (id !== null && isSameEngine(event.payload, id)) cleanup();
        }),
      );

      id = await bridge.invoke<number>("engine_spawn", { path });
    } catch (error) {
      handlers.onError(error instanceof Error ? error : new Error(String(error)));
      cleanup();
      return;
    }

    for (const command of pending.splice(0)) void writeNow(command);
    // A kill that arrived before the id was known still has to reap the
    // process, otherwise waitForExit would never settle.
    if (killed) {
      void bridge
        .invoke<boolean>("engine_kill", { id })
        .catch(() => {})
        .then(() => cleanup());
    }
  })();

  return {
    path,

    write(command: string): void {
      if (id === null) {
        pending.push(command);
        return;
      }
      void writeNow(command);
    },

    kill(): void {
      killed = true;
      // Spawn still in flight: `ready` reaps as soon as it has an id.
      if (id === null) return;
      void bridge
        .invoke<boolean>("engine_kill", { id })
        .catch(() => {
          // Already gone; exit still settles below.
        })
        .then(() => cleanup());
    },

    waitForExit(): Promise<void> {
      return ready.then(() => exited);
    },
  };
}
