/**
 * The exact byte sequence hashed into a saved game's signature.
 *
 * Kept in its own module, free of `node:fs` and `node:crypto`, because both the
 * Bun store and the Tauri (webview) store must hash *identical* input — the
 * signature is written into files and compared against old records.
 *
 * Field order is part of the contract: changing it invalidates every stored
 * signature and is reported as an analysis mismatch.
 */
export type SignatureInput = {
  pgn: string;
  fen: string;
  startFen: string;
  white: string;
  black: string;
  result: string;
  moves: Array<{ uci: string }>;
};

export function signaturePayload(input: SignatureInput): string {
  return JSON.stringify({
    pgn: input.pgn,
    fen: input.fen,
    startFen: input.startFen,
    white: input.white,
    black: input.black,
    result: input.result,
    moves: input.moves.map((move) => move.uci),
  });
}
