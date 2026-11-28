/** Bounded collector for one complete, same-depth MultiPV candidate batch. */
import type { PrincipalVariation } from "../shared/types";

export class PlayBatchCollector {
  private batch: PrincipalVariation[] = [];
  /** Highest valid depth seen; lower depths are late replies from an old search. */
  private maxDepth = 0;

  constructor(readonly expected: number) {}

  /** Returns a snapshot only for a complete, coherent, exact batch. */
  push(info: PrincipalVariation): PrincipalVariation[] | null {
    if (
      !info ||
      !Number.isInteger(info.multipv) ||
      info.multipv < 1 ||
      info.multipv > this.expected ||
      !Number.isInteger(info.depth) ||
      info.depth < 1 ||
      // Bound scores are inequalities, never definitive candidates.
      info.exact === false ||
      info.bound !== undefined ||
      !info.score ||
      !Number.isFinite(info.score.value)
    ) {
      return null;
    }

    // A deeper line starts a fresh batch at the new depth. An older depth is
    // a late reply from a previous search and can never replace newer data.
    if (info.depth < this.maxDepth) return null;
    if (info.depth > this.maxDepth) {
      this.maxDepth = info.depth;
      this.batch = [];
    }

    // Bound the buffer even if the engine floods partial/duplicate indices.
    if (this.batch.length >= this.expected * 2) {
      this.batch = [];
      return null;
    }
    this.batch.push(info);
    if (info.multipv !== this.expected) return null;

    const seen = new Set(this.batch.map((item) => item.multipv));
    if (seen.size !== this.batch.length) {
      this.batch = [];
      return null;
    }
    for (let index = 1; index <= this.expected; index++) {
      if (!seen.has(index)) {
        this.batch = [];
        return null;
      }
    }
    const snapshot = [...this.batch].sort((a, b) => a.multipv - b.multipv);
    this.batch = [];
    return snapshot;
  }

  reset(): void {
    this.batch = [];
    this.maxDepth = 0;
  }

  get size(): number {
    return this.batch.length;
  }
}
