import { afterAll, expect, test } from "bun:test";
import { SIDE_PANEL_IDS, SIDE_TABS, isSideTab } from "../web/sideTabs";
import { installDom, removeDom } from "./dom";

const page = installDom();
const { cleanup, render } = await import("@testing-library/preact");
const { SideTabs } = await import("../web/components/SideTabs");

afterAll(() => {
  cleanup();
  removeDom(page);
});

test("the sidebar exposes exactly five panes in a fixed order", () => {
  expect(SIDE_TABS.map((tab) => tab.id)).toEqual([
    "analysis",
    "history",
    "review",
    "saved",
    "settings",
  ]);
  expect(SIDE_TABS.map((tab) => tab.label)).toEqual([
    "تحلیل",
    "حرکت‌ها",
    "مرور",
    "بازی‌ها",
    "تنظیمات",
  ]);
  expect(SIDE_PANEL_IDS.review).toBe("game-analysis-panel");
  expect(isSideTab("history")).toBe(true);
  expect(isSideTab("nope")).toBe(false);
});

test("one tab is selected and owns the matching panel", () => {
  const { container } = render(<SideTabs active="analysis" onSelect={() => {}} />);
  const tabs = [...container.querySelectorAll("[role='tab']")];

  expect(tabs).toHaveLength(5);
  expect(tabs.map((tab) => tab.id)).toEqual([
    "side-tab-analysis",
    "side-tab-history",
    "side-tab-review",
    "side-tab-saved",
    "side-tab-settings",
  ]);
  expect(tabs[0]!.getAttribute("aria-selected")).toBe("true");
  expect(tabs[0]!.getAttribute("aria-controls")).toBe("analysis-panel");
  expect(tabs[0]!.getAttribute("tabindex")).toBe("0");
  expect(tabs[1]!.getAttribute("aria-selected")).toBe("false");
  expect(tabs[1]!.getAttribute("tabindex")).toBe("-1");
  expect(container.querySelectorAll(".side-tab.active")).toHaveLength(1);
});

test("clicking a tab reports its pane and rerendering moves the selection", () => {
  const selected: string[] = [];
  const { container, rerender } = render(
    <SideTabs active="analysis" onSelect={(tab) => selected.push(tab)} />,
  );

  (container.querySelector("#side-tab-history") as HTMLButtonElement).click();
  (container.querySelector("#side-tab-settings") as HTMLButtonElement).click();
  expect(selected).toEqual(["history", "settings"]);

  rerender(<SideTabs active="history" onSelect={() => {}} />);
  expect(container.querySelector("#side-tab-history")?.getAttribute("aria-selected")).toBe("true");
  expect(container.querySelector("#side-tab-analysis")?.getAttribute("aria-selected")).toBe("false");
  expect(container.querySelector(".side-tab.active")?.id).toBe("side-tab-history");
});
