import { afterAll, expect, test } from "bun:test";
import { toolbarView, type ToolbarView } from "../web/toolbarView";
import { installDom, removeDom } from "./dom";

const page = installDom();
const { cleanup, render } = await import("@testing-library/preact");
const { Toolbar } = await import("../web/components/Toolbar");

afterAll(() => {
  cleanup();
  removeDom(page);
});

const base = {
  cursor: 4,
  moveCount: 8,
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
};

function view(overrides: Partial<Parameters<typeof toolbarView>[0]> = {}): ToolbarView {
  return toolbarView({ ...base, ...overrides });
}

function actions() {
  const calls: string[] = [];
  return {
    calls,
    value: {
      newGame: () => calls.push("new"),
      first: () => calls.push("first"),
      prev: () => calls.push("prev"),
      next: () => calls.push("next"),
      last: () => calls.push("last"),
      toggleClock: () => calls.push("clock"),
      toggleArrows: () => calls.push("arrows"),
      openAnalysis: () => calls.push("analysis"),
      openHistory: () => calls.push("history"),
    },
  };
}

test("navigation disables only the unavailable directions", () => {
  expect(view({ cursor: 0 }).nav).toEqual({
    first: true,
    prev: true,
    next: false,
    last: false,
  });
  expect(view({ cursor: 8 }).nav).toEqual({
    first: false,
    prev: false,
    next: true,
    last: true,
  });
});

test("play mode locks navigation and review freezes the clock", () => {
  expect(view({ locked: true }).nav).toEqual({
    first: true,
    prev: true,
    next: true,
    last: true,
  });
  expect(view({ reviewing: true }).clockDisabled).toBe(true);
  expect(view({ inPreview: true }).clockDisabled).toBe(true);
  expect(view({ clockWinner: true }).clockDisabled).toBe(true);
  expect(view({ gameOver: true }).clockDisabled).toBe(true);
});

test("the clock label distinguishes pause, running and a frozen clock", () => {
  expect(view().clockRunning).toBe(true);
  expect(view()).toMatchObject({ clockIcon: "⏸", clockAction: "توقف" });
  expect(view({ clockRunning: false })).toMatchObject({
    clockIcon: "▶",
    clockAction: "ادامه",
  });
  expect(view({ clockRunning: false, reviewing: true })).toMatchObject({
    clockDisabled: true,
    clockIcon: "▶",
    clockAction: "غیرفعال",
  });
  // A frozen view must never offer "Resume" for a merely paused clock.
  expect(view({ clockRunning: true, clockWinner: true }).clockRunning).toBe(false);
});

test("the analysis and history buttons reflect the active sidebar pane", () => {
  const { container, rerender } = render(
    <Toolbar view={view({ analysisActive: true, historyActive: false })} actions={actions().value} />,
  );

  expect(container.querySelector("#btn-analysis")?.getAttribute("aria-pressed")).toBe("true");
  expect(container.querySelector("#btn-analysis")?.classList.contains("on")).toBe(true);
  expect(container.querySelector("#btn-history")?.getAttribute("aria-pressed")).toBe("false");

  rerender(
    <Toolbar view={view({ analysisActive: false, historyActive: true })} actions={actions().value} />,
  );
  expect(container.querySelector("#btn-analysis")?.getAttribute("aria-pressed")).toBe("false");
  expect(container.querySelector("#btn-history")?.getAttribute("aria-pressed")).toBe("true");
});

test("the toolbar renders disabled state and pressed toggles", () => {
  const { container } = render(<Toolbar view={view({ cursor: 0 })} actions={actions().value} />);

  expect((container.querySelector("#btn-start") as HTMLButtonElement).disabled).toBe(true);
  expect((container.querySelector("#btn-prev") as HTMLButtonElement).disabled).toBe(true);
  expect((container.querySelector("#btn-next") as HTMLButtonElement).disabled).toBe(false);
  expect((container.querySelector("#btn-current") as HTMLButtonElement).disabled).toBe(false);
  expect(container.querySelector("#btn-arrows")?.getAttribute("aria-pressed")).toBe("true");
  expect(container.querySelector("#btn-arrows")?.classList.contains("on")).toBe(true);
  expect(container.querySelector("#clock-icon")?.textContent).toBe("⏸");
  expect(container.querySelector("#clock-action")?.textContent).toBe("توقف");
});

test("each toolbar button calls its own action", () => {
  const { calls, value } = actions();
  const { container } = render(<Toolbar view={view()} actions={value} />);

  for (const id of [
    "btn-new",
    "btn-start",
    "btn-prev",
    "btn-next",
    "btn-current",
    "btn-clock",
    "btn-arrows",
    "btn-analysis",
    "btn-history",
  ]) {
    (container.querySelector(`#${id}`) as HTMLButtonElement).click();
  }

  expect(calls).toEqual([
    "new",
    "first",
    "prev",
    "next",
    "last",
    "clock",
    "arrows",
    "analysis",
    "history",
  ]);
});
