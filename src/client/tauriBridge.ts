/**
 * The whole Tauri IPC surface the app uses, as one injected object.
 *
 * No `@tauri-apps/api` dependency: the bridge is `window.__TAURI__` under
 * `withGlobalTauri`, and tests pass a fake. Engine and storage both consume it.
 */
export type UnlistenFn = () => void;

export type TauriBridge = {
  invoke<T>(command: string, args?: Record<string, unknown>): Promise<T>;
  listen(event: string, handler: (event: { payload: unknown }) => void): Promise<UnlistenFn>;
};

type TauriGlobals = {
  __TAURI__?: {
    core?: { invoke?: TauriBridge["invoke"] };
    event?: { listen?: TauriBridge["listen"] };
  };
};

/** Build a bridge from `window.__TAURI__`; null outside Tauri. */
function browserGlobal(): unknown {
  return typeof globalThis === "object" ? globalThis : window;
}

export function tauriBridgeFromWindow(scope: unknown = browserGlobal()): TauriBridge | null {
  const globals = scope as TauriGlobals;
  const invoke = globals.__TAURI__?.core?.invoke;
  const listen = globals.__TAURI__?.event?.listen;
  if (typeof invoke !== "function" || typeof listen !== "function") return null;

  return {
    invoke: <T>(command: string, args?: Record<string, unknown>) => invoke<T>(command, args),
    listen: (event, handler) => listen(event, handler),
  };
}
