import { accessSync, constants } from "node:fs";
import { locateEngine } from "./engineLocator";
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
 * Bun/Node adapter: the only filesystem-aware part of engine discovery.
 * Webview code must inject a locator (or the Rust `engine_location` command)
 * instead of importing this module.
 *
 * Detection order: env override -> vendored binary -> Termux $PREFIX -> PATH.
 */
export function findEngine(): EngineLocation | null {
  return locateEngine({
    env: process.env,
    isExecutable,
    pathSeparator: process.platform === "win32" ? ";" : ":",
  });
}
