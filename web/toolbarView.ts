/** Pure toolbar model: navigation, clock and toggle button state. */
import { navigationDisabled } from "../src/shared/navigation";
import { T, type Lang } from "./i18n";

export type ToolbarView = {
  nav: { first: boolean; prev: boolean; next: boolean; last: boolean };
  clockDisabled: boolean;
  clockRunning: boolean;
  clockIcon: string;
  clockAction: string;
  showArrows: boolean;
  analysisActive: boolean;
  historyActive: boolean;
};

export function toolbarView(input: {
  cursor: number;
  moveCount: number;
  inPreview: boolean;
  /** Play mode locks navigation without changing the stored game. */
  locked: boolean;
  /** Saved-game review and preview freeze the clock for a non-user reason. */
  reviewing: boolean;
  clockWinner: boolean;
  gameOver: boolean;
  clockRunning: boolean;
  paused: boolean;
  showArrows: boolean;
  analysisActive: boolean;
  historyActive: boolean;
  lang?: Lang;
}): ToolbarView {
  const lang = input.lang ?? "fa";
  const nav = navigationDisabled({
    cursor: input.cursor,
    moveCount: input.moveCount,
    inPreview: input.inPreview,
    locked: input.locked,
  });
  const clockDisabled =
    input.reviewing || input.inPreview || input.clockWinner || input.gameOver;
  const clockRunning =
    input.clockRunning && !input.paused && !input.clockWinner && !clockDisabled;

  return {
    nav,
    clockDisabled,
    clockRunning,
    clockIcon: clockRunning ? "⏸" : "▶",
    clockAction: clockDisabled
      ? T(lang, "غیرفعال", "Disabled")
      : clockRunning
        ? T(lang, "توقف", "Pause")
        : T(lang, "ادامه", "Resume"),
    showArrows: input.showArrows,
    analysisActive: input.analysisActive,
    historyActive: input.historyActive,
  };
}
