/**
 * In-memory storage implementations.
 *
 * Used where no filesystem exists yet (the webview default, tests) and as the
 * reference for how the storage seams behave. Conflict semantics mirror
 * `AnalysisStore`: an older result can never replace a newer one.
 */
import type { StoredGameAnalysis } from "../shared/types";
import { AnalysisConflictError } from "./analysisRecord";
import type { AnalysisStorage } from "./gameStorage";

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export class MemoryAnalysisStore implements AnalysisStorage {
  private readonly records = new Map<string, StoredGameAnalysis>();

  async save(record: StoredGameAnalysis): Promise<StoredGameAnalysis> {
    const existing = this.records.get(record.gameId);
    if (existing && Date.parse(existing.createdAt) > Date.parse(record.createdAt)) {
      throw new AnalysisConflictError();
    }
    this.records.set(record.gameId, clone(record));
    return clone(record);
  }

  async get(gameId: string): Promise<StoredGameAnalysis | null> {
    const record = this.records.get(gameId);
    return record ? clone(record) : null;
  }

  async delete(gameId: string): Promise<boolean> {
    return this.records.delete(gameId);
  }

  async clear(): Promise<void> {
    this.records.clear();
  }
}
