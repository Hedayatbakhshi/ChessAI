import { expect, test } from "bun:test";
import { AnalysisService } from "../src/server/analysisService";
import type { UciEngine } from "../src/engine/UciEngine";
import { STANDARD_FEN } from "../src/chess";

const AFTER_E4 = "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1";

test(
  "analysis service uses the real engine and serializes/cancels searches",
  async () => {
    const service = new AnalysisService();

    try {
      const status = await service.status();
      expect(status.connected).toBe(true);
      expect(status.engine?.path).toContain("stockfish");

      const first = await service.analyze({
        positionCommand: `position fen ${STANDARD_FEN}`,
        fen: STANDARD_FEN,
        movetime: 500,
      });
      expect(first.ok).toBe(true);
      expect(first.lines.length).toBeGreaterThanOrEqual(3);
      expect(first.lines.map((l) => l.multipv).sort()).toEqual([1, 2, 3]);
      expect(first.bestmove).toBeTruthy();
      expect(first.enginePath).toBe(status.engine?.path);

      // Two overlapping requests must be serialized; the newer one cancels the older.
      const [second, third] = await Promise.all([
        service.analyze({
          positionCommand: `position fen ${STANDARD_FEN} moves e2e4`,
          fen: AFTER_E4,
          movetime: 400,
        }),
        service.analyze({
          positionCommand: `position fen ${AFTER_E4} moves e7e5`,
          fen: "rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq e6 0 2",
          movetime: 400,
        }),
      ]);

      expect(second.ok).toBe(true);
      expect(third.ok).toBe(true);
      expect(second.fen).toBe(AFTER_E4);
      expect(third.fen).toBe("rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq e6 0 2");
      expect(third.lines.length).toBeGreaterThanOrEqual(3);
      expect(third.bestmove).toBeTruthy();

      await service.stop();
      const afterStop = await service.analyze({
        positionCommand: `position fen ${STANDARD_FEN}`,
        fen: STANDARD_FEN,
        movetime: 400,
      });
      expect(afterStop.ok).toBe(true);
      expect(afterStop.lines.length).toBeGreaterThanOrEqual(3);
    } finally {
      await service.close();
    }
  },
  40_000,
);
