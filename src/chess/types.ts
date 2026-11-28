/** Public types for the chess rules layer. No engine types are imported here. */

export type Side = "w" | "b";
export type PieceType = "p" | "n" | "b" | "r" | "q" | "k";

export type BoardPiece = {
  square: string;
  type: PieceType;
  color: Side;
};

/** 8 rows x 8 columns, row 0 is rank 8, column 0 is file a. */
export type BoardState = (BoardPiece | null)[][];

/** UCI (`e2e4`, `e7e8q`), SAN (`e4`, `O-O`), or an explicit descriptor. */
export type MoveInput =
  | string
  | { from: string; to: string; promotion?: string };

export type MoveRecord = {
  san: string;
  uci: string;
  from: string;
  to: string;
  promotion?: string;
  piece: PieceType;
  color: Side;
  captured?: PieceType;
  isCapture: boolean;
  isCastle: boolean;
  isKingsideCastle: boolean;
  isQueensideCastle: boolean;
  isEnPassant: boolean;
  isPromotion: boolean;
  /** FEN immediately after this move was played. */
  fen: string;
  /** Ply index in the game line, starting at 0. */
  index: number;
};

export type GameStatus =
  | "playing"
  | "check"
  | "checkmate"
  | "stalemate"
  | "draw";

/** The single object the future UI should render from. */
export type GameSnapshot = {
  fen: string;
  startFen: string;
  board: BoardState;
  turn: Side;
  status: GameStatus;
  inCheck: boolean;
  isCheckmate: boolean;
  isStalemate: boolean;
  isDraw: boolean;
  isGameOver: boolean;
  /** Legal moves from the current position, in UCI notation. */
  legalMoves: string[];
  /** Full game line, including moves hidden by undo (for redo). */
  moves: MoveRecord[];
  /** How many plies of `moves` are currently applied. */
  cursor: number;
  /** Index in `moves` of the last applied move; -1 at the start. */
  currentMoveIndex: number;
  canUndo: boolean;
  canRedo: boolean;
  pgn: string;
};

/** Ready-to-send position information for the Stockfish UCI wrapper. */
export type EnginePosition = {
  fen: string;
  uciMoves: string[];
  uciPositionCommand: string;
};

export type MoveResult =
  | { ok: true; move: MoveRecord; snapshot: GameSnapshot }
  | { ok: false; error: string; snapshot: GameSnapshot };

export type NavigationResult = {
  ok: boolean;
  snapshot: GameSnapshot;
};
