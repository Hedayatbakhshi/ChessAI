/** Presentation labels for classified moves; the rules live in src/classification. */
import type { MoveQuality } from "../src/shared/types";
import type { Lang } from "./i18n";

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

export const QUALITY_LABELS_EN: Record<MoveQuality, string> = {
  brilliant: "Brilliant",
  best: "Best",
  excellent: "Excellent",
  good: "Good",
  inaccuracy: "Inaccuracy",
  mistake: "Mistake",
  blunder: "Blunder",
  "missed-win": "Missed win",
  book: "Book",
  forced: "Forced",
};

export function qualityLabel(quality: MoveQuality, lang: Lang = "fa"): string {
  return lang === "fa" ? QUALITY_LABELS[quality] : QUALITY_LABELS_EN[quality];
}

export function qualityClass(quality: MoveQuality): string {
  return `q-${quality}`;
}
