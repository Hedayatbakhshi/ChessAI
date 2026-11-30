import { UciEngine } from "../engine/UciEngine";
import { collectAnalysis, parseInfo, parseBestmove } from "../engine/uciParser";
import { PlayBatchCollector } from "./playBatch";
import type {
  AnalysisSnapshot,
  EngineLocation,
  PrincipalVariation,
} from "../shared/types";
import {
  validateFenInput,
  validateMoveListInput,
  validatePositionCommandInput,
} from "../shared/uciInput";

/** At most one active search + three waiting jobs on a phone with limited RAM. */
export const MAX_PENDING_JOBS = 4;

/**
 * Host-provided engine discovery. The Bun server and the test preload install
 * `findEngine`; a Tauri webview installs a locator backed by the Rust
 * `engine_location` command. Null means "no engine", never a filesystem probe.
 */
let defaultLocateEngine: () => EngineLocation | null = () => null;

export function setDefaultEngineLocator(locator: () => EngineLocation | null): void {
  defaultLocateEngine = locator;
}

export class AnalysisQueueFullError extends Error {
  constructor() {
    super("صف تحلیل پر است.");
    this.name = "AnalysisQueueFullError";
  }
}

export class AnalysisServiceClosedError extends Error {
  constructor() {
    super("سرویس تحلیل بسته شده است.");
    this.name = "AnalysisServiceClosedError";
  }
}

export type AnalyzeRequest = {
  /** Ready-made UCI position command from ChessGame.getEnginePosition(). */
  positionCommand?: string;
  fen?: string;
  moves?: string[];
  movetime?: number;
};

/** Exact single-PV search used by phase 4.2 game analysis. */
export type ExactAnalyzeRequest = AnalyzeRequest & {
  depth: number;
  threads?: number;
  hash?: number;
};

export type SearchOptions = {
  multipv: number;
  depth: number | null;
  movetime: number;
  threads: number;
  hash: number;
};

/** Defaults restored after every game-analysis job so live MultiPV=3 is safe. */
export const LIVE_ANALYSIS_OPTIONS: SearchOptions = {
  multipv: 3,
  depth: null,
  movetime: 1200,
  threads: 2,
  hash: 64,
};

export type AnalyzeResponse = {
  ok: true;
  fen: string | null;
  bestmove: string | null;
  depth: number;
  lines: AnalysisSnapshot["lines"];
  enginePath: string;
  engineVersion: string;
  elapsedMs: number;
};

export type StatusResponse = {
  ok: true;
  connected: boolean;
  engine: EngineLocation | null;
  error: string | null;
  bun: string;
  engineVersion: string | null;
};

/** Full-power play search on the SAME engine instance as normal analysis. */
export type PlaySearchRequest = {
  positionCommand: string;
  fen: string;
  /** Expected multipv count (min(16, legal moves)). */
  multipv: number;
  /** Device safety ceiling; never used to weaken the engine. */
  safetyMs?: number;
  /** Called with each complete candidate batch; return true to stop searching. */
  onCompleteBatch?: (batch: PrincipalVariation[]) => boolean | void;
};

export type PlaySearchResponse = {
  ok: true;
  fen: string;
  bestmove: string | null;
  lines: PrincipalVariation[];
  iterations: number;
  stable: boolean;
  safetyStopped: boolean;
  enginePath: string;
  engineVersion: string;
};

function clamp(value: unknown, fallback: number, min: number, max: number): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.round(n)));
}

function clampMovetime(value: unknown): number {
  return clamp(value, 1200, 300, 3000);
}

const CANCELLED_MESSAGE = "تحلیل توسط کاربر متوقف شد.";
/** Generous enough for a loaded phone where several test files start engines. */
const HANDSHAKE_TIMEOUT_MS = 20_000;

function buildPositionCommand(request: AnalyzeRequest): string {
  if (request.positionCommand !== undefined) {
    return validatePositionCommandInput(request.positionCommand).command;
  }
  const fen = validateFenInput(request.fen);
  const moves = validateMoveListInput(request.moves ?? [], fen);
  return `position fen ${fen}${moves.length ? ` moves ${moves.join(" ")}` : ""}`;
}

/**
 * One persistent Stockfish process for the whole app.
 *
 * Live analysis and game analysis share the same serialized tail, so two
 * `go` commands can never overlap. Game analysis temporarily switches to
 * MultiPV=1 and its own depth/threads/hash, then restores live defaults.
 */
/** Injectable for tests; production always uses the real UCI process. */
export type EngineFactory = (path: string) => UciEngine;

export class AnalysisService {
  private engine: UciEngine | null = null;
  private location: EngineLocation | null = null;
  private initPromise: Promise<UciEngine> | null = null;
  private activeSearch: Promise<string> | null = null;
  private tail: Promise<unknown> = Promise.resolve();
  private pending = 0;
  private closed = false;
  private closing: Promise<void> | null = null;
  private closeGeneration = 0;
  private lastError: string | null = null;
  private stopToken = 0;

  private readonly locateEngine: () => EngineLocation | null;

  constructor(
    private readonly engineFactory: EngineFactory = (path) => new UciEngine(path),
    /**
     * Engine discovery is injected so this module stays free of `node:fs` and can
     * run inside the Tauri webview. The Bun server passes `findEngine`; a
     * webview passes a locator backed by the Rust `engine_location` command.
     * A missing locator falls back to the host default, which is "no engine"
     * (surfacing as `connected: false`) rather than a crash.
     */
    locateEngine?: () => EngineLocation | null,
  ) {
    // Guard against non-function arguments from older positional callers.
    this.locateEngine =
      typeof locateEngine === "function" ? locateEngine : () => defaultLocateEngine();
  }

  async status(): Promise<StatusResponse> {
    const location = this.location ?? this.locateEngine();
    let connected = false;
    let engineVersion: string | null = null;
    if (location) {
      try {
        const engine = await this.getEngine();
        connected = true;
        engineVersion = engine.engineVersion();
      } catch {
        connected = false;
      }
    }
    return {
      ok: true,
      connected,
      engine: location,
      error: this.lastError,
      // Bun is absent in the Tauri webview; report the runtime honestly.
      bun: typeof Bun === "undefined" ? "webview" : Bun.version,
      engineVersion,
    };
  }

  async engineVersion(): Promise<string> {
    const engine = await this.getEngine();
    return engine.engineVersion();
  }

  /** Live MultiPV=3 analysis (phase 3 behaviour, preserved). */
  async analyze(request: AnalyzeRequest): Promise<AnalyzeResponse> {
    const token = this.stopToken;
    return this.enqueue(() =>
      this.runSearch(
        request,
        {
          ...LIVE_ANALYSIS_OPTIONS,
          movetime: clampMovetime(request.movetime),
        },
        token,
      ),
    );
  }

  /** Game analysis: MultiPV=1 with explicit depth and mobile-friendly limits. */
  async analyzeExact(request: ExactAnalyzeRequest): Promise<AnalyzeResponse> {
    const options: SearchOptions = {
      multipv: 1,
      depth: clamp(request.depth, 8, 1, 40),
      movetime: clampMovetime(request.movetime),
      threads: clamp(request.threads, 1, 1, 4),
      hash: clamp(request.hash, 32, 16, 256),
    };

    const token = this.stopToken;
    return this.enqueue(async () => {
      try {
        return await this.runSearch(request, options, token);
      } finally {
        await this.restoreLiveOptions();
      }
    });
  }

  /**
   * Full-power play search on the shared engine. Threads/Hash/depth/movetime
   * are never touched; only MultiPV is widened for candidate generation.
   */
  async playSearch(request: PlaySearchRequest): Promise<PlaySearchResponse> {
    const token = this.stopToken;
    return this.enqueue(async () => {
      const engine = await this.getEngine();
      if (token !== this.stopToken) throw new Error(CANCELLED_MESSAGE);

      let safetyTimer: ReturnType<typeof setTimeout> | null = null;
      let safetyStopped = false;
      let stable = false;
      let iterations = 0;
      const collector = new PlayBatchCollector(request.multipv);
      let lastComplete: PrincipalVariation[] = [];
      let unsubscribe: (() => void) | null = null;
      let stopSent = false;
      const requestStop = (): void => {
        if (stopSent) return;
        stopSent = true;
        try {
          engine.send("stop");
        } catch {
          // The active waiter will reject and finish this job.
        }
      };

      try {
        if (this.activeSearch) {
          engine.send("stop");
          try {
            await this.activeSearch;
          } catch {
            // expected when stopping
          }
          this.activeSearch = null;
        }
        if (token !== this.stopToken) throw new Error(CANCELLED_MESSAGE);

        engine.send(
          `setoption name MultiPV value ${clamp(request.multipv, 4, 1, 256)}`,
        );
        await engine.request(
          "isready",
          (line) => line === "readyok",
          HANDSHAKE_TIMEOUT_MS,
          "readyok-after-options",
        );
        if (token !== this.stopToken) throw new Error(CANCELLED_MESSAGE);

        unsubscribe = engine.subscribe((line) => {
          const info = parseInfo(line);
          if (!info) return;
          const completed = collector.push(info);
          if (!completed) return;
          lastComplete = completed;
          iterations++;
          if (request.onCompleteBatch?.(lastComplete) === true) {
            stable = true;
            requestStop();
          }
        });

        engine.send(request.positionCommand);
        collector.reset();
        lastComplete = [];
        const search = engine.request(
          "go infinite",
          (line) => line.startsWith("bestmove "),
          300_000,
          "bestmove",
        );
        this.activeSearch = search;
        safetyTimer = setTimeout(() => {
          if (token !== this.stopToken) return;
          safetyStopped = true;
          requestStop();
        }, request.safetyMs ?? 10_000);

        if (token !== this.stopToken) {
          requestStop();
          try {
            await search;
          } catch {
            // expected
          }
          throw new Error(CANCELLED_MESSAGE);
        }

        let bestmoveLine: string;
        try {
          bestmoveLine = await search;
        } finally {
          if (this.activeSearch === search) this.activeSearch = null;
          if (safetyTimer !== null) clearTimeout(safetyTimer);
          if (unsubscribe !== null) unsubscribe();
          unsubscribe = null;
        }

        if (token !== this.stopToken) throw new Error(CANCELLED_MESSAGE);
        return {
          ok: true,
          fen: request.fen,
          bestmove: parseBestmove(bestmoveLine),
          lines: lastComplete,
          iterations,
          stable: stable && !safetyStopped,
          safetyStopped,
          enginePath: engine.path,
          engineVersion: engine.engineVersion(),
        };
      } finally {
        collector.reset();
        if (unsubscribe !== null) unsubscribe();
        if (safetyTimer !== null) clearTimeout(safetyTimer);
        // Live MultiPV=3 is restored after every play search.
        await this.restoreLiveOptions();
      }
    });
  }

  /** Stop the current search and invalidate queued searches from this token. */
  async stop(): Promise<void> {
    this.stopToken++;
    if (!this.engine || !this.activeSearch) return;
    try {
      this.engine.send("stop");
    } catch {
      // The engine may be closing already; the waiter still settles on timeout.
    }
    try {
      await this.activeSearch;
    } catch {
      // A stopped search can reject; that is expected.
    }
    this.activeSearch = null;
  }

  /** Idempotent, concurrency-safe shutdown; no job may spawn after it. */
  async close(): Promise<void> {
    if (this.closing) return this.closing;
    this.closed = true;
    this.closeGeneration++;
    this.stopToken++;
    this.closing = (async () => {
      await this.stop();
      const engine = this.engine;
      this.engine = null;
      this.initPromise = null;
      if (engine) await engine.close().catch(() => undefined);
    })();
    return this.closing;
  }

  private enqueue<T>(run: () => Promise<T>): Promise<T> {
    if (this.closed) return Promise.reject(new AnalysisServiceClosedError());
    if (this.pending >= MAX_PENDING_JOBS) {
      return Promise.reject(new AnalysisQueueFullError());
    }
    this.pending++;
    const guardedRun = (): Promise<T> => {
      if (this.closed) throw new AnalysisServiceClosedError();
      return run();
    };
    const result = this.tail.then(guardedRun, guardedRun);
    this.tail = result.then(
      () => {
        this.pending--;
      },
      () => {
        this.pending--;
      },
    );
    return result;
  }

  private async getEngine(): Promise<UciEngine> {
    if (this.closed) throw new AnalysisServiceClosedError();
    if (this.engine?.isRunning()) return this.engine;
    if (this.initPromise) return this.initPromise;

    const generation = this.closeGeneration;
    const alive = (): boolean =>
      !this.closed && generation === this.closeGeneration;

    const pending = (this.initPromise = (async () => {
      const location = this.locateEngine();
      if (!location) {
        throw new Error(
          "Stockfish یافت نشد. ابتدا نصب کنید: pkg install stockfish " +
            "یا مسیر را با CHESSAI_ENGINE_PATH مشخص کنید.",
        );
      }
      if (!alive()) throw new AnalysisServiceClosedError();
      this.location = location;

      const engine = this.engineFactory(location.path);
      try {
        await engine.request("uci", (l) => l === "uciok", HANDSHAKE_TIMEOUT_MS, "uciok");
        if (!alive()) {
          await engine.close().catch(() => undefined);
          throw new AnalysisServiceClosedError();
        }
        await engine.request("isready", (l) => l === "readyok", HANDSHAKE_TIMEOUT_MS, "readyok");
        if (!alive()) {
          await engine.close().catch(() => undefined);
          throw new AnalysisServiceClosedError();
        }
        this.lastError = null;
        await this.applyOptions(engine, LIVE_ANALYSIS_OPTIONS);
        if (!alive()) {
          await engine.close().catch(() => undefined);
          throw new AnalysisServiceClosedError();
        }
        this.engine = engine;
      } catch (error) {
        if (error instanceof AnalysisServiceClosedError) throw error;
        await engine.close().catch(() => undefined);
        throw error;
      }
      return engine;
    })());

    try {
      return await pending;
    } catch (error) {
      this.lastError = error instanceof Error ? error.message : String(error);
      throw error;
    } finally {
      // A resolved promise must not be mistaken for a still-running engine:
      // after a crash, getEngine() has to spawn a fresh process.
      if (this.initPromise === pending) this.initPromise = null;
    }
  }

  private async applyOptions(
    engine: UciEngine,
    options: SearchOptions,
  ): Promise<void> {
    engine.send(`setoption name MultiPV value ${options.multipv}`);
    engine.send(`setoption name Threads value ${options.threads}`);
    engine.send(`setoption name Hash value ${options.hash}`);
    await engine.request(
      "isready",
      (l) => l === "readyok",
      HANDSHAKE_TIMEOUT_MS,
      "readyok-after-options",
    );
  }

  private async restoreLiveOptions(): Promise<void> {
    if (!this.engine?.isRunning()) return;
    try {
      await this.applyOptions(this.engine, LIVE_ANALYSIS_OPTIONS);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.lastError = message;
      // The engine may still hold exact-search options. Discard it so the next
      // request starts a fresh process with the documented live defaults.
      const engine = this.engine;
      this.engine = null;
      this.initPromise = null;
      await engine.close().catch(() => undefined);
      throw new Error(`تنظیمات تحلیل زنده بازگردانده نشد: ${message}`);
    }
  }

  private async runSearch(
    request: AnalyzeRequest,
    options: SearchOptions,
    token: number,
  ): Promise<AnalyzeResponse> {
    const started = Date.now();
    // The token is captured at enqueue time, so jobs cancelled while queued
    // stay cancelled even if the queue drains much later.
    const engine = await this.getEngine();
    if (token !== this.stopToken) throw new Error(CANCELLED_MESSAGE);
    const positionCommand = buildPositionCommand(request);

    try {
      if (this.activeSearch) {
        engine.send("stop");
        try {
          await this.activeSearch;
        } catch {
          // expected when stopping
        }
        this.activeSearch = null;
      }

      if (token !== this.stopToken) {
        throw new Error(CANCELLED_MESSAGE);
      }

      await this.applyOptions(engine, options);
      if (token !== this.stopToken) {
        throw new Error(CANCELLED_MESSAGE);
      }

      const captured: string[] = [];
      const unsubscribe = engine.subscribe((line) => captured.push(line));

      let search: Promise<string>;
      try {
        engine.send(positionCommand);
        captured.length = 0; // ignore leftovers from the cancelled search
        const go =
          options.depth === null
            ? `go movetime ${options.movetime}`
            : `go depth ${options.depth} movetime ${options.movetime}`;
        search = engine.request(
          go,
          (line) => line.startsWith("bestmove "),
          options.movetime + 15_000,
          "bestmove",
        );
        this.activeSearch = search;
      } catch (error) {
        unsubscribe();
        throw error;
      }

      // Close the race between the previous token check and registering the
      // search. A stop in this window must still abort this request.
      if (token !== this.stopToken) {
        engine.send("stop");
        try {
          await search;
        } catch {
          // expected when stopping
        }
        if (this.activeSearch === search) this.activeSearch = null;
        unsubscribe();
        throw new Error(CANCELLED_MESSAGE);
      }

      try {
        await search;
      } finally {
        if (this.activeSearch === search) this.activeSearch = null;
        unsubscribe();
      }

      if (token !== this.stopToken) {
        throw new Error(CANCELLED_MESSAGE);
      }

      const snapshot = collectAnalysis(captured, options.multipv);
      const depth = snapshot.lines.reduce(
        (max, line) => Math.max(max, line.depth),
        0,
      );

      return {
        ok: true,
        fen: request.fen ?? null,
        bestmove: snapshot.bestmove,
        depth,
        lines: snapshot.lines,
        enginePath: engine.path,
        engineVersion: engine.engineVersion(),
        elapsedMs: Date.now() - started,
      };
    } catch (error) {
      this.lastError = error instanceof Error ? error.message : String(error);
      throw error;
    }
  }
}
