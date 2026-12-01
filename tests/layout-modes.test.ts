import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const app = readFileSync("web/app.ts", "utf8");
const html = readFileSync("web/index.html", "utf8");
const css = readFileSync("web/styles.css", "utf8");

test("standard, compact and theater layouts are selectable and persisted", () => {
  expect(html).toContain('id="layout-select"');
  expect(html).toContain('id="setting-layout-mode"');
  expect(html).toContain('value="standard"');
  expect(html).toContain('value="compact"');
  expect(html).toContain('value="theater"');
  expect(app).toContain('const LAYOUT_KEY = "chessai.layoutMode"');
  expect(app).toContain("function applyLayoutMode");
  expect(app).toContain("document.body.dataset.layout = mode");
  // A focused select must not trap arrow keys after a settings change.
  expect(app).toContain("layoutSelect.blur()");
  expect(app).toContain("settingLayoutMode.blur()");
  expect(app).toContain('target.closest(".topbar, .settings-panel")');
});

test("theater keeps the board and clocks and provides a floating exit", () => {
  expect(html).toContain('id="btn-exit-focus"');
  expect(css).toContain('body[data-layout="theater"] .topbar');
  expect(css).toContain('body[data-layout="theater"] .side-column');
  expect(css).toContain('body[data-layout="theater"] .toolbar');
  expect(css).toContain('body[data-layout="theater"] .board-column:not(.play-view) #player-black');
  expect(css).toContain('min(calc(100vh - 160px), calc(100vw - 24px), 1000px)');
  expect(app).toContain("layoutBeforeTheater");
  expect(app).toContain('event.key.toLowerCase() !== "f"');
});

test("compact removes the rail and side panel without hiding the board", () => {
  expect(css).toContain('body[data-layout="compact"] .app-sidebar');
  expect(css).toContain('body[data-layout="compact"] .side-column');
  expect(css).toContain('body[data-layout="compact"] .layout');
});
