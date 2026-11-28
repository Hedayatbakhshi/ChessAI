/**
 * Fields compared to decide whether an update actually changes anything.
 * Shared so the Bun store and the Tauri store cannot drift apart: a field
 * missing from one list would make an identical save look "changed".
 */
export const UPDATE_COMPARE_KEYS = [
  "white",
  "black",
  "result",
  "fen",
  "startFen",
  "moves",
  "pgn",
  "headers",
  "playerColor",
  "boardOrientation",
  "clock",
  "name",
  "playMode",
  "playHumanColor",
  "playPlayerLevel",
  "playOpponentLevel",
] as const;
