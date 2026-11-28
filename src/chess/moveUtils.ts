import type { MoveRecord, PieceType, Side } from "./types";

const UCI_PATTERN = /^[a-h][1-8][a-h][1-8][qrbn]?$/i;

/** Minimal shape of a verbose chess.js Move (avoids leaking library types). */
export type VerboseMoveLike = {
  color: string;
  from: string;
  to: string;
  piece: string;
  captured?: string;
  promotion?: string;
  san: string;
  flags: string;
  after: string;
  isCapture(): boolean;
  isPromotion(): boolean;
  isEnPassant(): boolean;
  isKingsideCastle(): boolean;
  isQueensideCastle(): boolean;
};

export function isUci(value: string): boolean {
  return UCI_PATTERN.test(value);
}

export function uciToDescriptor(value: string): {
  from: string;
  to: string;
  promotion?: string;
} {
  if (!isUci(value)) {
    throw new Error(`Not a UCI move: ${value}`);
  }
  const promotion = value.length === 5 ? value[4]!.toLowerCase() : undefined;
  return {
    from: value.slice(0, 2).toLowerCase(),
    to: value.slice(2, 4).toLowerCase(),
    ...(promotion ? { promotion } : {}),
  };
}

export function toUci(move: {
  from: string;
  to: string;
  promotion?: string;
}): string {
  return `${move.from}${move.to}${move.promotion ?? ""}`;
}

export function moveToRecord(move: VerboseMoveLike, index: number): MoveRecord {
  const isKingsideCastle = move.isKingsideCastle() || move.flags.includes("k");
  const isQueensideCastle = move.isQueensideCastle() || move.flags.includes("q");
  const isCastle = isKingsideCastle || isQueensideCastle;
  const isEnPassant = move.isEnPassant();

  // chess.js does not report a captured piece for en passant; normalise metadata only.
  const captured = move.captured ?? (isEnPassant ? "p" : undefined);

  return {
    san: move.san,
    uci: toUci({ from: move.from, to: move.to, promotion: move.promotion }),
    from: move.from,
    to: move.to,
    ...(move.promotion ? { promotion: move.promotion } : {}),
    piece: move.piece as PieceType,
    color: move.color as Side,
    ...(captured ? { captured: captured as PieceType } : {}),
    isCapture: move.isCapture() || isEnPassant,
    isCastle,
    isKingsideCastle,
    isQueensideCastle,
    isEnPassant,
    isPromotion: move.isPromotion(),
    fen: move.after,
    index,
  };
}
