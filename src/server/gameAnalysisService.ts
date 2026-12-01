/**
 * Real move-by-move game analysis.
 *
 * Every position is evaluated by the existing Stockfish process with
 * MultiPV=1. Results are persisted separately from the saved game, and stale
 * jobs can never overwrite a newer result.
 */
import { Chess } from "chess.js";
import { ChessGame } from "../chess/game";
import { openingBookSource } from "../chess/openings";
import type { Side } from "../chess/types";
import { FenCache, type CachedEvaluation } from "../classification/cache";
import { classifyMove } from "../classification/classify";
import { settingsForMode } from "../classification/config";
import { centipawnLoss, toWhiteScore } from "../classification/scoring";
import { summarizeMoves } from "../classification/summary";
import type {
  AnalysisProgress,
  GameAnalysisResult,
  GameAnalysisSettings,
  MoveAnalysis,
  StoredGameAnalysis,
} from "../shared/types";
import {
  AnalysisMismatchError,
  analysisMismatchReason,
} from "../storage/analysisRecord";
import type { AnalysisStorage } from "../storage/gameStorage";
import { MemoryAnalysisStore } from "../storage/memoryStorage";
import { parsePgn } from "../storage/pgn";
import { AnalysisService } from "./analysisService";
import { randomId } from "../shared/id";

export type StartGameAnalysisInput = {
  pgn: string;
  gameId?: string | null;
  gameSignature?: string;
  mode?: unknown;
  /** Test/advanced override; algorithm version is never taken from the client. */
  settings?: Partial<GameAnalysisSettings>;
};

export type StartGameAnalysisResult =
  | { ok: true; jobId: string; settings: GameAnalysisSettings }
  | { ok: false; error: string };

function clamp(value: unknown, fallback: number, min: number, max: number): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.round(n)));
}

function sideToMove(fen: string): Side {
  return new Chess(fen).turn() as Side;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/** A position plus its full UCI history, so Stockfish keeps repetition context. */
type EvaluablePosition = { fen: string; uciPositionCommand: string };

function historyKeyOf(positionCommand: string): string {
  const marker = " moves ";
  const index = positionCommand.indexOf(marker);
  return index >= 0 ? positionCommand.slice(index + marker.length) : "";
}

/**
 * Cache identity includes game id and content signature. Two games (or two
 * versions of the same game) can reach the same FEN through the same history,
 * so FEN + history alone is not enough to reuse a deep evaluation safely.
 */
function analysisKeyOf(gameId: string | null, signature: string | undefined): string {
  return `${gameId ?? ""}\u0000${signature ?? ""}`;
}

const EMPTY_PROGRESS: AnalysisProgress = {
  jobId: null,
  active: false,
  processed: 0,
  total: 0,
  cancelled: false,
  done: false,
  saved: false,
  error: null,
  result: null,
};

export class GameAnalysisService {
  private progress: AnalysisProgress = { ...EMPTY_PROGRESS };
  private jobId: string | null = null;
  private cancelled = false;
  private currentGameId: string | null = null;
  /** Optional server-side guard: the saved game must still match the job. */
  private gameVerifier:
    | ((gameId: string, signature: string) => Promise<boolean>)
    | null = null;

  /** Wired by the server to GameStore; never supplied by a client. */
  setGameVerifier(
    verifier: (gameId: string, signature: string) => Promise<boolean>,
  ): void {
    this.gameVerifier = verifier;
  }

  constructor(
    private readonly analysis: AnalysisService,
    readonly store: AnalysisStorage = new MemoryAnalysisStore(),
    private readonly cache: FenCache = new FenCache(),
  ) {}

  status(): AnalysisProgress {
    return { ...this.progress };
  }

  async start(input: StartGameAnalysisInput): Promise<StartGameAnalysisResult> {
    // Validate first: a bad PGN must never cancel an already running job.
    let game: ChessGame;
    try {
      game = parsePgn(input.pgn);
    } catch (error) {
      return { ok: false, error: errorMessage(error) };
    }

    const moves = game.getHistory();
    if (moves.length === 0) {
      return { ok: false, error: "این بازی هیچ حرکتی برای تحلیل ندارد." };
    }

    let settings: GameAnalysisSettings;
    try {
      settings = this.resolveSettings(input);
    } catch (error) {
      return { ok: false, error: errorMessage(error) };
    }

    // Only now, with a validated replacement ready, cancel the previous job.
    if (this.progress.active) {
      this.cancelled = true;
      try {
        await this.analysis.stop();
      } catch {
        // A failing engine must not prevent the validated new job from starting.
      }
    }

    const jobId = randomId();
    this.jobId = jobId;
    this.cancelled = false;
    this.currentGameId = input.gameId ?? null;
    this.progress = {
      jobId,
      active: true,
      processed: 0,
      total: moves.length,
      cancelled: false,
      done: false,
      saved: false,
      error: null,
      result: null,
    };

    void this.run(jobId, game, moves, settings, input.gameId ?? null, input.gameSignature);
    return { ok: true, jobId, settings };
  }

  /** Cancel the active job. A gameId limits cancellation to that game. */
  async stop(gameId?: string | null): Promise<boolean> {
    if (gameId && this.currentGameId !== gameId) return false;
    if (!this.progress.active) return false;
    this.cancelled = true;
    this.cache.clear();
    this.progress = {
      ...this.progress,
      active: false,
      cancelled: true,
      done: false,
      saved: false,
      result: null,
    };
    try {
      await this.analysis.stop();
    } catch {
      // The client-facing state is already cancelled even if the engine is
      // unavailable at this moment.
    }
    return true;
  }

  /** Used when a saved game is deleted or the UI switches games. */
  clear(gameId?: string | null): void {
    if (gameId && this.currentGameId !== gameId) return;
    this.cancelled = true;
    this.jobId = null;
    this.currentGameId = null;
    this.cache.clear();
    this.progress = { ...EMPTY_PROGRESS };
  }

  async loadForGame(
    gameId: string,
    gameSignature: string,
    settings?: GameAnalysisSettings,
  ): Promise<StoredGameAnalysis> {
    const stored = await this.store.get(gameId);
    if (!stored) {
      throw new Error("تحلیل ذخیرهای برای این بازی یافت نشد.");
    }
    const version = await this.analysis.engineVersion();
    // Mismatch is reported as data. The stored file is NEVER deleted by a read.
    const reason = analysisMismatchReason(
      stored,
      gameSignature,
      settings ?? stored.settings,
      version,
    );
    if (reason) throw new AnalysisMismatchError(reason);
    return stored;
  }

  private resolveSettings(input: StartGameAnalysisInput): GameAnalysisSettings {
    const base = settingsForMode(input.mode);
    const override = input.settings ?? {};
    return {
      mode: base.mode,
      algorithmVersion: base.algorithmVersion,
      depth: clamp(override.depth, base.depth, 1, 40),
      movetime: clamp(override.movetime, base.movetime, 300, 3000),
      threads: clamp(override.threads, base.threads, 1, 4),
      hash: clamp(override.hash, base.hash, 16, 256),
    };
  }

  private isCurrent(jobId: string): boolean {
    return this.jobId === jobId && !this.cancelled;
  }

  private async evaluate(
    position: EvaluablePosition,
    settings: GameAnalysisSettings,
    engineVersion: string,
    gameKey: string,
  ): Promise<CachedEvaluation> {
    const historyKey = historyKeyOf(position.uciPositionCommand);
    const cached = this.cache.get(
      position.fen,
      settings,
      engineVersion,
      settings.depth,
      historyKey,
      gameKey,
    );
    if (cached) return cached;

    const result = await this.analysis.analyzeExact({
      positionCommand: position.uciPositionCommand,
      fen: position.fen,
      depth: settings.depth,
      movetime: settings.movetime,
      threads: settings.threads,
      hash: settings.hash,
    });
    const line = result.lines[0];
    if (!line) {
      throw new Error("موتور هیچ ارزیابی معتبری برای این موقعیت ارسال نکرد.");
    }

    const stored = this.cache.set(
      position.fen,
      settings,
      engineVersion,
      {
        score: line.score,
        bestmove: result.bestmove,
        pv: line.pv,
        depth: result.depth,
        elapsedMs: result.elapsedMs,
      },
      historyKey,
      gameKey,
    );
    if (!stored) {
      throw new Error("FEN تحلیل نامعتبر بود.");
    }
    return stored;
  }

  private async run(
    jobId: string,
    game: ChessGame,
    moves: ReturnType<ChessGame["getHistory"]>,
    settings: GameAnalysisSettings,
    gameId: string | null,
    gameSignature: string | undefined,
  ): Promise<void> {
    try {
      const engineVersion = await this.analysis.engineVersion();
      if (!this.isCurrent(jobId)) return;

      // Cache entries belong to this job only. A new job starts from scratch so
      // a result from another game can never leak into this one.
      this.cache.clear();
      let saved = false;
      let saveError: string | null = null;
      const gameKey = analysisKeyOf(gameId, gameSignature);

      const analyses: MoveAnalysis[] = [];
      for (let i = 0; i < moves.length; i++) {
        if (!this.isCurrent(jobId)) return;
        const move = moves[i]!;

        game.goToPly(i);
        const before = await this.evaluate(
          game.getEnginePosition(),
          settings,
          engineVersion,
          gameKey,
        );
        const beforeFen = before.fen;
        const legalMoveCount = game.snapshot().legalMoves.length;
        if (!this.isCurrent(jobId)) return;

        game.goToPly(i + 1);
        const after = await this.evaluate(
          game.getEnginePosition(),
          settings,
          engineVersion,
          gameKey,
        );
        if (!this.isCurrent(jobId)) return;

        const beforeWhite = toWhiteScore(
          before.score,
          sideToMove(beforeFen),
        );
        const afterWhite = toWhiteScore(after.score, sideToMove(after.fen));
        const loss = centipawnLoss(beforeWhite, afterWhite, move.color);
        const pv =
          before.bestmove && before.pv[0] !== before.bestmove
            ? [before.bestmove, ...before.pv]
            : before.pv;
        const depth = Math.min(before.depth, after.depth);
        const classification = classifyMove({
          color: move.color,
          beforeWhite,
          afterWhite,
          bestWhite: beforeWhite,
          cpLoss: loss,
          bestMove: before.bestmove,
          playedMove: move.uci,
          legalMoveCount,
          depth,
          requestedDepth: settings.depth,
          // A local named line only, never an invented ECO guess.
          bookSource: openingBookSource(moves.slice(0, i + 1)) ?? undefined,
        });

        analyses.push({
          ply: i + 1,
          moveNumber: Math.floor(i / 2) + 1,
          color: move.color,
          san: move.san,
          uci: move.uci,
          beforeFen,
          afterFen: move.fen,
          beforeWhite,
          afterWhite,
          bestWhite: beforeWhite,
          bestMove: before.bestmove,
          bestPv: pv,
          cpLoss: loss,
          quality: classification.quality,
          uncertain: classification.uncertain,
          depth,
          elapsedMs: before.elapsedMs + after.elapsedMs,
          explanation: classification.explanation,
          legalMoveCount,
        });

        this.progress = {
          ...this.progress,
          processed: i + 1,
        };
      }

      // A partial run is never persisted or presented as a complete result.
      if (analyses.length !== moves.length) {
        throw new Error("تحلیل بازی کامل نشد؛ نتیجهای ثبت نشد.");
      }

      const result: GameAnalysisResult = {
        gameId,
        settings,
        engineVersion,
        moves: analyses,
        summary: summarizeMoves(analyses),
        createdAt: new Date().toISOString(),
      };

      if (gameId && gameSignature) {
        const record: StoredGameAnalysis = {
          ...result,
          gameId,
          gameSignature,
        };
        // The game may have been edited or deleted while Stockfish was busy.
        // In that case the computed result is stale and must not overwrite the
        // analysis of the newer version.
        const stillCurrent = this.gameVerifier
          ? await this.gameVerifier(gameId, gameSignature)
          : true;
        if (!this.isCurrent(jobId)) return;
        if (!stillCurrent) {
          saveError = "بازی در حین تحلیل تغییر کرد؛ نتیجه قدیمی ذخیره نشد.";
        } else {
          try {
            // Last guard before the write: a stop/delete may have landed while
            // the verifier was running.
            if (!this.isCurrent(jobId)) return;
            await this.store.save(record);
            saved = true;
          } catch (error) {
            if (!this.isCurrent(jobId)) return;
            saveError = `نتیجه تحلیل ذخیره نشد: ${errorMessage(error)}`;
          }
        }
      }

      if (!this.isCurrent(jobId)) return;
      // `done` means the computation finished; `saved` reports persistence
      // independently, so a save failure is never presented as a saved result.
      this.progress = {
        ...this.progress,
        active: false,
        done: true,
        saved,
        error: saveError,
        result,
      };
    } catch (error) {
      if (!this.isCurrent(jobId)) return;
      this.progress = {
        ...this.progress,
        active: false,
        done: false,
        saved: false,
        error: errorMessage(error),
        result: null,
      };
    }
  }
}
