/**
 * Conservative, config-driven move classification.
 *
 * This module never invents tactics. It only uses real engine evaluations
 * (already normalized to White), the played/best moves, legal move count and
 * search depth. Book and Brilliant are deliberately hard to earn.
 */
import type { MoveQuality, Side, WhiteScore } from "../shared/types";
import { CLASSIFICATION_CONFIG } from "./config";
import {
  centipawnLoss,
  isNoLongerWinning,
  isWinningValue,
  playerValue,
  sameMove,
} from "./scoring";

export type ClassificationInput = {
  color: Side;
  beforeWhite: WhiteScore;
  afterWhite: WhiteScore;
  bestWhite: WhiteScore;
  /** Already computed with the shared scoring helper; kept for transparency. */
  cpLoss: number;
  bestMove: string | null;
  playedMove: string;
  /** chess.js legal move count in the position BEFORE the move. */
  legalMoveCount: number;
  depth: number;
  requestedDepth: number;
  /** Only supply this when a real local opening source proves the book move. */
  bookSource?: string;
};

export type Classification = {
  quality: MoveQuality;
  uncertain: boolean;
  explanation: string;
};

function round(value: number): number {
  return Math.round(value);
}

export function classifyMove(input: ClassificationInput): Classification {
  const config = CLASSIFICATION_CONFIG;
  const beforePlayer = playerValue(input.beforeWhite, input.color);
  const afterPlayer = playerValue(input.afterWhite, input.color);
  const loss = Number.isFinite(input.cpLoss)
    ? input.cpLoss
    : centipawnLoss(input.bestWhite, input.afterWhite, input.color);
  const isBest = sameMove(input.playedMove, input.bestMove);
  const isForced = input.legalMoveCount === 1;
  const depthOk =
    Number.isFinite(input.depth) &&
    input.depth >= input.requestedDepth - config.depthTolerance;
  const uncertain = (!depthOk || !input.bestMove) && !isForced;

  let quality: MoveQuality;
  let explanation: string;

  if (isForced) {
    quality = "forced";
    explanation =
      "تنها حرکت قانونی در این موقعیت بود؛ هیچ پیشنهاد دیگری وجود نداشت.";
  } else if (typeof input.bookSource === "string" && input.bookSource.trim()) {
    quality = "book";
    explanation = `این حرکت مطابق منبع افتتاحیهٔ ${input.bookSource.trim()} است.`;
  } else if (
    isWinningValue(beforePlayer) &&
    isNoLongerWinning(afterPlayer) &&
    afterPlayer >= config.missedWinAfterMinCp
  ) {
    quality = "missed-win";
    explanation =
      `با این حرکت فرصت برد از دست رفت؛ ارزیابی بازیکن از ${round(beforePlayer)} ` +
      `به ${round(afterPlayer)} سانتیپاون تغییر کرد.`;
  } else if (
    isBest &&
    depthOk &&
    beforePlayer >= config.brilliant.beforeMinCp &&
    beforePlayer <= config.brilliant.beforeMaxCp &&
    afterPlayer >= config.brilliant.afterMinCp &&
    afterPlayer - beforePlayer >= config.brilliant.minSwingCp
  ) {
    quality = "brilliant";
    explanation =
      `حرکت با بهترین پیشنهاد موتور مطابقت داشت و ارزیابی بازیکن ` +
      `${round(afterPlayer - beforePlayer)} سانتیپاون بهبود یافت؛ ` +
      "بهصورت محافظهکارانه «درخشان» ثبت شد.";
  } else if (loss < config.thresholds.bestMax && isBest) {
    quality = "best";
    explanation = "این حرکت بهترین انتخاب موتور بود.";
  } else if (loss < config.thresholds.excellentMax) {
    quality = "excellent";
    explanation =
      `این حرکت عالی بود و تنها ${round(loss)} سانتیپاون با بهترین ادامه فاصله داشت.`;
  } else if (loss < config.thresholds.goodMax) {
    quality = "good";
    explanation =
      `این حرکت خوب بود (${round(loss)} سانتیپاون فاصله از بهترین ادامه).`;
  } else if (loss < config.thresholds.inaccuracyMax) {
    quality = "inaccuracy";
    explanation =
      `این حرکت نادقیق بود و ${round(loss)} سانتیپاون از برتری بازیکن کاست.`;
  } else if (loss < config.thresholds.mistakeMax) {
    quality = "mistake";
    explanation =
      `این حرکت اشتباه بود و ${round(loss)} سانتیپاون از دید بازیکن از دست رفت.`;
  } else {
    quality = "blunder";
    explanation =
      `این حرکت اشتباه بزرگ بود و ${round(loss)} سانتیپاون از برتری بازیکن از دست رفت.`;
  }

  const notes: string[] = [];
  if (!depthOk && !isForced) {
    notes.push("عمق تحلیل کمتر از حد انتظار بود؛ دستهبندی موقت است.");
  }
  if (!input.bestMove && !isForced) {
    notes.push("پاسخ bestmove از موتور دریافت نشد؛ دستهبندی فقط براساس ارزیابی موجود است.");
  }
  if (notes.length > 0) explanation = `${notes.join(" ")} ${explanation}`;

  return { quality, uncertain, explanation };
}
