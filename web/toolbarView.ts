/** Pure toolbar model: navigation, clock and toggle button state. */
import { navigationDisabled } from "../src/shared/navigation";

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
}): ToolbarView {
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
    clockAction: clockDisabled ? "غیرفعال" : clockRunning ? "توقف" : "ادامه",
    showArrows: input.showArrows,
    analysisActive: input.analysisActive,
    historyActive: input.historyActive,
  };
}
