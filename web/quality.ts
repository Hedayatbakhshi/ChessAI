/** Presentation labels for classified moves; the rules live in src/classification. */
import type { MoveQuality } from "../src/shared/types";

export const QUALITY_LABELS: Record<MoveQuality, string> = {
  brilliant: "درخشان",
  best: "بهترین",
  excellent: "عالی",
  good: "خوب",
  inaccuracy: "نادقیق",
  mistake: "اشتباه",
  blunder: "اشتباه بزرگ",
  "missed-win": "فرصت برد ازدسترفته",
  book: "تئوری",
  forced: "اجباری",
};

export function qualityClass(quality: MoveQuality): string {
  return `q-${quality}`;
}
