/**
 * Browser entry point. Bundled by scripts/build-web.ts so the UI uses the
 * exact same rules layer as the server/tests — no duplicated chess logic.
 */
export { ChessGame, STANDARD_FEN } from "./game";
export { isUci, moveToRecord, toUci, uciToDescriptor } from "./moveUtils";
export type {
  BoardPiece,
  BoardState,
  EnginePosition,
  GameSnapshot,
  MoveInput,
  MoveRecord,
  NavigationResult,
  MoveResult,
  PieceType,
  Side,
} from "./types";
export { Chess } from "chess.js";
