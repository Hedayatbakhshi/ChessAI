import type { EngineLocation } from "../shared/types";

/**
 * Pure engine discovery: build the candidate list, ask the caller whether each
 * path is executable. No filesystem, no `process`, no Bun — so the same order
 * can be reused by the Bun server, the Tauri backend and tests.
 */
export type EngineLookup = {
  env: Record<string, string | undefined>;
  /** Platform check; the only impure part, injected. */
  isExecutable: (path: string) => boolean;
  /** PATH separator: ":" on POSIX, ";" on Windows. */
  pathSeparator?: string;
};

const joinPath = (dir: string, name: string): string =>
  `${dir.replace(/[\\/]+$/, "")}/${name}`;

export function engineCandidates(
  env: Record<string, string | undefined>,
): Array<[string | undefined, string]> {
  return [
    [env.CHESSAI_ENGINE_PATH, "CHESSAI_ENGINE_PATH"],
    [
      env.HOME ? joinPath(env.HOME, "ChessAI/data/engines/stockfish") : undefined,
      "vendored binary (data/engines/stockfish)",
    ],
    [env.PREFIX ? joinPath(env.PREFIX, "bin/stockfish") : undefined, "$PREFIX/bin"],
    ["/data/data/com.termux/files/usr/bin/stockfish", "Termux default prefix"],
    ["/usr/bin/stockfish", "/usr/bin"],
    ["/usr/local/bin/stockfish", "/usr/local/bin"],
  ];
}

export function locateEngine({
  env,
  isExecutable,
  pathSeparator = ":",
}: EngineLookup): EngineLocation | null {
  for (const [path, source] of engineCandidates(env)) {
    if (path && isExecutable(path)) return { path, source };
  }

  for (const dir of (env.PATH ?? "").split(pathSeparator)) {
    if (!dir) continue;
    const path = joinPath(dir, "stockfish");
    if (isExecutable(path)) return { path, source: `PATH (${dir})` };
  }

  return null;
}
