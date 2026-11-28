/**
 * Test preload (see bunfig.toml).
 *
 * `AnalysisService` no longer imports `node:fs`; it asks the host for a locator.
 * Under `bun test` the host is Bun, so install the real filesystem locator here.
 * Individual tests that need a different engine still inject one explicitly.
 */
import { setDefaultEngineLocator } from "../src/server/analysisService";
import { findEngine } from "../src/engine/enginePath";

setDefaultEngineLocator(findEngine);
