/**
 * Play-mode orchestrator.
 *
 * There is exactly ONE Stockfish process in the whole application: it belongs
 * to AnalysisService. This class never creates or closes an engine; it only
 * submits full-power play searches to the same serialized queue.
 */
import { Chess } from "chess.js";
import { comparableForSide } from "../classification/scoring";
import type { PrincipalVariation } from "../shared/types";
import {
  validateFenInput,
  validateMoveListInput,
} from "../shared/uciInput";
import {
  isPlayLevel,
  PLAY_MULTIPV,
  selectPlayMove,
  type PlayCandidate,
  type PlayLevel,
  type PlaySelection,
} from "../shared/playStrength";
import { AnalysisService } from "./analysisService";

export type PlayStartInput = {
  fen: string;
  moves?: string[];
  level: PlayLevel;
  side?: "w" | "b";
  /** Optional clock-aware search budget; defaults to the device safety cap. */
  safetyMs?: number;
};

export type PlayResult = {
  chosen: string | null;
  arrows: string[];
  stable: boolean;
  pBestActual: number | null;
  temperature: number | null;
  level: PlayLevel;
  bestmove: string | null;
  iterations: number;
  error: string | null;
  safetyStopped: boolean;
};

export type PlayStatus = {
  jobId: string | null;
  active: boolean;
  processed: number;
  total: number;
  cancelled: boolean;
  done: boolean;
  stable: boolean;
  error: string | null;
  result: PlayResult | null;
};

const EMPTY_STATUS: PlayStatus = {
  jobId: null,
  active: false,
  processed: 0,
  total: 0,
  cancelled: false,
  done: false,
  stable: false,
  error: null,
  result: null,
};

const MIN_COMPLETE_BATCHES = 8;
const STABLE_BATCHES = 3;
const DEFAULT_SAFETY_MS = 10_000;

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function positionFrom(input: PlayStartInput): {
  currentFen: string;
  moves: string[];
  command: string;
  sideToMove: "w" | "b";
  legalCount: number;
} {
  const fen = validateFenInput(input.fen);
  const chess = new Chess(fen);
  const moves = validateMoveListInput(input.moves ?? [], fen);
  for (const uci of moves) {
    chess.move({
      from: uci.slice(0, 2),
      to: uci.slice(2, 4),
      promotion: uci.length === 5 ? uci[4] : undefined,
    });
  }
  const legalCount = chess.moves({ verbose: true }).length;
  if (legalCount === 0) {
    throw new Error("هیچ حرکت قانونی در این موقعیت وجود ندارد.");
  }
  const tail = moves.length > 0 ? ` moves ${moves.join(" ")}` : "";
  return {
    currentFen: chess.fen(),
    moves,
    command: `position fen ${fen}${tail}`,
    sideToMove: chess.turn() as "w" | "b",
    legalCount,
  };
}

export class PlayService {
  private status: PlayStatus = { ...EMPTY_STATUS };
  private jobId: string | null = null;
  private cancelled = false;
  /** The converged best move; lower ranks are allowed to reorder. */
  private lastBest: string | null = null;
  private stableStreak = 0;

  constructor(
    private readonly analysis: AnalysisService,
    private readonly safetyMs = DEFAULT_SAFETY_MS,
  ) {}

  getStatus(): PlayStatus {
    return { ...this.status };
  }

  async start(input: PlayStartInput): Promise<{ ok: true; jobId: string } | { ok: false; error: string }> {
    if (!isPlayLevel(input.level)) {
      return { ok: false, error: "سطح قدرت نامعتبر است." };
    }
    if (this.status.active) await this.stop();

    let position;
    try {
      position = positionFrom(input);
    } catch (error) {
      return { ok: false, error: errorMessage(error) };
    }

    // Stop any search before starting a new one; the shared engine then runs
    // this search on its existing serialized tail.
    await this.analysis.stop();

    const jobId = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    this.jobId = jobId;
    this.cancelled = false;
    this.lastBest = null;
    this.stableStreak = 0;
    this.status = {
      jobId,
      active: true,
      processed: 0,
      total: MIN_COMPLETE_BATCHES,
      cancelled: false,
      done: false,
      stable: false,
      error: null,
      result: null,
    };

    const multipv = Math.min(PLAY_MULTIPV, position.legalCount);
    const search = this.analysis.playSearch({
      positionCommand: position.command,
      fen: position.currentFen,
      multipv,
      safetyMs: input.safetyMs ?? this.safetyMs,
      onCompleteBatch: (batch) => {
        if (this.jobId !== jobId || this.cancelled) return false;
        const processed = this.status.processed + 1;
        const top = [...batch]
          .sort(
            (a, b) =>
              this.scoreNumber(b, position.sideToMove) -
                this.scoreNumber(a, position.sideToMove) ||
              b.depth - a.depth,
          )
          .slice(0, 3)
          .map((item) => item.pv[0] ?? "")
          .filter((uci) => uci.length > 0);
        // Only the best move decides convergence. A near-equal 2nd/3rd place
        // swaps ranks at almost every depth, which used to reset the streak
        // and force every search to its safety cap (up to 10s per move).
        const best = top[0] ?? "";
        if (best && best === this.lastBest) {
          this.stableStreak++;
        } else {
          this.stableStreak = 1;
          this.lastBest = best || null;
        }
        // Publish the leading batch immediately: the board can draw live
        // suggestion arrows while the search keeps deepening. `chosen` stays
        // null until the final search result is known.
        this.status = {
          ...this.status,
          processed,
          result: {
            chosen: null,
            arrows: top,
            stable: false,
            pBestActual: null,
            temperature: null,
            level: input.level,
            bestmove: null,
            iterations: processed,
            error: null,
            safetyStopped: false,
          },
        };
        return (
          processed >= MIN_COMPLETE_BATCHES &&
          this.stableStreak >= STABLE_BATCHES
        );
      },
    });

    void search.then(
      (response) => {
        if (this.jobId === jobId) void this.finish(position, input.level, response);
      },
      (error) => {
        if (this.jobId === jobId) this.fail(errorMessage(error));
      },
    );

    return { ok: true, jobId };
  }

  /**
   * Ranking-only number, never a displayed score. Delegates to the single
   * sign-preserving conversion so a losing mate cannot outrank a winning one.
   */
  private scoreNumber(
    line: PrincipalVariation,
    sideToMove: "w" | "b",
  ): number {
    return comparableForSide(line.score, sideToMove);
  }

  async stop(): Promise<boolean> {
    if (!this.status.active) return false;
    this.cancelled = true;
    this.status = {
      ...this.status,
      active: false,
      cancelled: true,
      done: false,
      stable: false,
      result: null,
    };
    await this.analysis.stop();
    return true;
  }

  private fail(message: string): void {
    this.status = {
      ...this.status,
      active: false,
      done: true,
      stable: false,
      error: message,
      result: {
        chosen: null,
        arrows: [],
        stable: false,
        pBestActual: null,
        temperature: null,
        level: "max",
        bestmove: null,
        iterations: this.status.processed,
        error: message,
        safetyStopped: false,
      },
    };
  }

  private async finish(
    position: { currentFen: string; sideToMove: "w" | "b" },
    level: PlayLevel,
    response: Awaited<ReturnType<AnalysisService["playSearch"]>>,
  ): Promise<void> {
    let selection: PlaySelection | null = null;
    let finalError = response.lines.length > 0 ? null : "هیچ بستهٔ کامل تحلیل یافت نشد.";

    if (!finalError) {
      const candidates: PlayCandidate[] = response.lines.map((item) => ({
        uci: item.pv[0] ?? "",
        score: item.score,
        pv: item.pv,
        multipv: item.multipv,
      }));
      selection = selectPlayMove(
        candidates,
        level,
        position.sideToMove,
        response.bestmove,
      );
      if (!selection) finalError = "هیچ کاندیدای قانونی معتبری یافت نشد.";
    }

    if (selection) {
      try {
        const chess = new Chess(position.currentFen);
        const uci = selection.chosen;
        chess.move({
          from: uci.slice(0, 2),
          to: uci.slice(2, 4),
          promotion: uci.length === 5 ? uci[4] : undefined,
        });
      } catch {
        finalError = "حرکت انتخابشده قانونی نبود؛ اجرا نشد.";
        selection = null;
      }
    }

    this.status = {
      ...this.status,
      active: false,
      done: true,
      stable: response.stable && !this.cancelled,
      error: finalError,
      result: {
        chosen: selection?.chosen ?? null,
        arrows: selection?.arrows ?? [],
        stable: response.stable && !this.cancelled,
        pBestActual: selection?.pBestActual ?? null,
        temperature: selection?.temperature ?? null,
        level,
        bestmove: response.bestmove,
        iterations: response.iterations,
        error: finalError,
        safetyStopped: response.safetyStopped,
      },
    };
  }

  /** No engine to close: the shared AnalysisService owns it. */
  async close(): Promise<void> {
    if (this.status.active) await this.stop();
    this.status = { ...EMPTY_STATUS };
    this.jobId = null;
    this.cancelled = false;
    this.lastBest = null;
    this.stableStreak = 0;
  }
}
