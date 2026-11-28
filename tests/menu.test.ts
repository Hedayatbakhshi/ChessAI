import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const html = readFileSync("web/index.html", "utf8");
const css = readFileSync("web/styles.css", "utf8");
const app = readFileSync("web/app.ts", "utf8");
const bundle = readFileSync("web/app.js", "utf8");

test("hamburger button lives in the top bar with touch-sized styling", () => {
  const header = html.slice(html.indexOf("<header"), html.indexOf("</header>"));
  expect(header).toContain('id="btn-menu"');
  expect(header).toContain("☰");
  expect(header).toContain('aria-controls="app-menu"');
  expect(header).toContain('aria-expanded="false"');
  expect(css).toContain(".menu-toggle {");
  expect(css).toContain("width: 46px; height: 46px");
});

test("menu is in document flow so it never covers the chess board", () => {
  expect(css).toContain(".app-menu {");
  expect(css).toContain("flex-basis: 100%");
  expect(css).toContain("max-height: 0; opacity: 0");
  expect(css).toContain(".app-menu.open {");
  expect(css).toContain("transition: max-height");
  expect(css).not.toContain(".app-menu { position: absolute");
});

test("exactly the three approved menu items exist", () => {
  const menu = html.slice(html.indexOf('id="app-menu"'), html.indexOf("</nav>"));
  expect(menu).toContain('data-menu-item="analysis"');
  expect(menu).toContain('data-menu-item="play"');
  expect(menu).toContain('data-menu-item="settings"');
  expect((menu.match(/data-menu-item=/g) ?? []).length).toBe(3);
  expect(html).toContain('id="settings-panel"');
});

test("menu closes on toggle, outside click, option and Escape", () => {
  expect(app).toContain('btnMenu.addEventListener("click"');
  expect(app).toContain('setMenuOpen(!appMenu.classList.contains("open"))');
  expect(app).toContain('document.addEventListener("click"');
  expect(app).toContain('closest(".topbar")');
  expect(app).toContain('document.addEventListener("keydown"');
  expect(app).toContain('event.key === "Escape"');
  expect(app).toContain("setMenuOpen(false)");
});

test("menu connects directly to existing play and analysis modes", () => {
  expect(app).toContain('if (item === "analysis")');
  expect(app).toContain("if (playEnabled) void exitPlayMode()");
  expect(app).toContain('if (item === "play")');
  expect(app).toContain("void enterPlayMode()");
  expect(app).toContain('el<HTMLElement>("settings-panel").scrollIntoView');
  expect(bundle).toContain('[data-menu-item]');
});

test("existing history toolbar button and board are untouched", () => {
  expect(html).toContain('id="btn-history"');
  expect(html).toContain("تاریخچه");
  expect(html).toContain('id="board"');
  expect(app).toContain("function renderBoard(snapshot: GameSnapshot");
});
