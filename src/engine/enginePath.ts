import { accessSync, constants } from "node:fs";
import { join } from "node:path";
import type { EngineLocation } from "../shared/types";

function isExecutable(path: string): boolean {
  try {
    accessSync(path, constants.X_OK);
    return true;
  } catch {
    return false;
  }
}

/**
 * Find Stockfish without relying on `which` (not guaranteed in Termux).
 * Detection order: env override -> vendored binary -> Termux $PREFIX -> PATH.
 */
export function findEngine(): EngineLocation | null {
  const candidates: Array<[string | undefined, string]> = [
    [process.env.CHESSAI_ENGINE_PATH, "CHESSAI_ENGINE_PATH"],
    [
      process.env.HOME
        ? join(process.env.HOME, "ChessAI", "data", "engines", "stockfish")
        : undefined,
      "vendored binary (data/engines/stockfish)",
    ],
    [
      process.env.PREFIX ? join(process.env.PREFIX, "bin", "stockfish") : undefined,
      "$PREFIX/bin",
    ],
    ["/data/data/com.termux/files/usr/bin/stockfish", "Termux default prefix"],
    ["/usr/bin/stockfish", "/usr/bin"],
    ["/usr/local/bin/stockfish", "/usr/local/bin"],
  ];

  for (const [path, source] of candidates) {
    if (path && isExecutable(path)) return { path, source };
  }

  for (const dir of (process.env.PATH ?? "").split(":")) {
    if (!dir) continue;
    const path = join(dir, "stockfish");
    if (isExecutable(path)) return { path, source: `PATH (${dir})` };
  }

  return null;
}
