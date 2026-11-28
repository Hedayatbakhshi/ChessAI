import type { SavedGameRecord, SavedGameSummary, StoredGameAnalysis } from "../shared/types";
import type { SaveGameInput, SaveGameResult, UpdateGameOptions, UpdateGameResult } from "./gameStore";

/**
 * Storage seam.
 *
 * The Bun server implements these with JSON files (`GameStore`, `AnalysisStore`).
 * The Tauri desktop build implements the same shapes with Rust commands writing
 * to the platform app-data directory, so services never import `node:fs`.
 */
export interface GameStorage {
  save(input: SaveGameInput, options?: { allowDuplicate?: boolean }): Promise<SaveGameResult>;
  update(id: string, input: SaveGameInput, options?: UpdateGameOptions): Promise<UpdateGameResult>;
  rename(id: string, name: unknown, options?: UpdateGameOptions): Promise<UpdateGameResult>;
  list(): Promise<SavedGameSummary[]>;
  get(id: string): Promise<SavedGameRecord | null>;
  delete(id: string): Promise<boolean>;
}

export interface AnalysisStorage {
  save(record: StoredGameAnalysis): Promise<StoredGameAnalysis>;
  get(gameId: string): Promise<StoredGameAnalysis | null>;
  delete(gameId: string): Promise<boolean>;
  clear(): Promise<void>;
}
