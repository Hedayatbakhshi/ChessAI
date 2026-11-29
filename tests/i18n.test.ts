import { expect, test } from "bun:test";
import { SIDE_TABS } from "../web/sideTabs";
import { statusView } from "../web/statusView";
import { toolbarView } from "../web/toolbarView";

test("status text follows the selected language", () => {
  const base = {
    preview: false,
    previewTitle: "",
    clockWinner: null,
    turn: "w" as const,
    status: "playing" as const,
  };
  expect(statusView({ ...base, lang: "fa" }).text).toBe("نوبت سفید");
  expect(statusView({ ...base, lang: "en" }).text).toBe("White to move");
  expect(statusView({ ...base, lang: "en", status: "check", turn: "b" }).text).toBe(
    "Check — Black to move",
  );
  expect(statusView({ ...base, lang: "en", status: "checkmate" }).text).toBe(
    "Checkmate — Black wins",
  );
});

test("toolbar clock action and side tabs are translated", () => {
  const view = toolbarView({
    cursor: 0,
    moveCount: 2,
    inPreview: false,
    locked: false,
    reviewing: false,
    clockWinner: false,
    gameOver: false,
    clockRunning: true,
    paused: false,
    showArrows: true,
    analysisActive: true,
    historyActive: false,
    lang: "en",
  });
  expect(view.clockAction).toBe("Pause");
  expect(SIDE_TABS.map((tab) => tab.labelEn)).toEqual([
    "Analysis",
    "Moves",
    "Review",
    "Games",
    "Settings",
  ]);
});
