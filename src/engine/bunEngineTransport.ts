import type {
  EngineTransport,
  EngineTransportFactory,
  EngineTransportHandlers,
} from "./EngineTransport";

type SpawnedProcess = ReturnType<typeof Bun.spawn>;

/**
 * Line-framing reader for a piped stream: splits on "\n", strips a trailing
 * "\r" (Stockfish on Windows emits CRLF), and flushes any final partial line
 * when the stream ends.
 */
async function pumpLines(
  stream: ReadableStream<Uint8Array>,
  onLine: (line: string) => void,
): Promise<void> {
  const reader = stream.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      let index: number;
      while ((index = buffer.indexOf("\n")) >= 0) {
        onLine(buffer.slice(0, index).replace(/\r$/, ""));
        buffer = buffer.slice(index + 1);
      }
    }
    if (buffer.length > 0) onLine(buffer.replace(/\r$/, ""));
  } finally {
    reader.releaseLock();
  }
}

/** Bun.spawn implementation: the engine is a real child process. */
export function createBunTransport(
  path: string,
  handlers: EngineTransportHandlers,
): EngineTransport {
  const proc: SpawnedProcess = Bun.spawn({
    cmd: [path],
    stdin: "pipe",
    stdout: "pipe",
    stderr: "pipe",
  });

  void pumpLines(proc.stdout, handlers.onLine).catch((error: unknown) => {
    handlers.onError(error instanceof Error ? error : new Error(String(error)));
  });
  void pumpLines(proc.stderr, handlers.onStderrLine).catch(() => {
    // stderr is diagnostic only; a read failure there must not kill analysis.
  });

  return {
    path,
    write(command: string): void {
      proc.stdin.write(command.endsWith("\n") ? command : `${command}\n`);
    },
    kill(): void {
      proc.kill();
    },
    waitForExit(): Promise<void> {
      return proc.exited.then(() => undefined);
    },
  };
}

export const bunEngineTransportFactory: EngineTransportFactory = createBunTransport;
