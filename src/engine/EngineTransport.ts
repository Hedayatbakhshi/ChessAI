/**
 * Transport seam for a UCI engine process.
 *
 * `UciEngine` speaks UCI; it must not know *how* the process is launched.
 * Today the only implementation is `createBunTransport` (Bun.spawn). The Tauri
 * desktop build and the Android build will supply their own implementations
 * (sidecar process, JNI bridge, wasm) behind this same interface, which is why
 * the interface deals in lines, not in streams.
 */
export type EngineTransportHandlers = {
  /** One complete stdout line, CRLF stripped. */
  onLine: (line: string) => void;
  /** One complete stderr line, CRLF stripped. */
  onStderrLine: (line: string) => void;
  /** I/O failed before the process exited; pending waiters must fail fast. */
  onError: (error: Error) => void;
};

export interface EngineTransport {
  /** Path or identifier of the engine, for display only. */
  readonly path: string;
  /** Write one command. A trailing newline is added when missing. */
  write(command: string): void;
  /** Force the engine to stop (SIGKILL on desktop). */
  kill(): void;
  /** Resolves once the engine process has exited. Never rejects. */
  waitForExit(): Promise<void>;
}

export type EngineTransportFactory = (
  path: string,
  handlers: EngineTransportHandlers,
) => EngineTransport;
