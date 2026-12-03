import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const html = readFileSync("web/index.html", "utf8");
const css = readFileSync("web/styles.css", "utf8");
const app = readFileSync("web/app.ts", "utf8");
const i18n = readFileSync("web/i18n.ts", "utf8");

test("a theme control offers system, light and dark", () => {
  const control = html.slice(html.indexOf('id="setting-theme"'), html.indexOf("</select>", html.indexOf('id="setting-theme"')));
  for (const value of ["system", "light", "dark"]) {
    expect(control).toContain(`value="${value}"`);
  }
  expect(control).toContain("پیروی از سیستم");
});

test("the saved palette is applied before the stylesheet loads", () => {
  const script = html.slice(html.indexOf("<script>"), html.indexOf("</script>"));
  expect(script).toContain('chessai.theme');
  expect(script).toContain("prefers-color-scheme: light");
  expect(script).toContain("dataset.theme");
  expect(script.indexOf("dataset.theme")).toBeLessThan(html.indexOf("/styles.css"));
});

test("light mode is a full palette, not a board skin", () => {
  expect(css).toContain(':root[data-theme="light"]');
  expect(css).toContain("color-scheme: light");
  expect(css).toContain("--surface: #ffffff");
  expect(css).toContain("--text: #1a2136");
  expect(css).toContain(':root[data-theme="light"] .app-sidebar');
  expect(css).toContain(':root[data-theme="light"] .toolbar');
  expect(css).toContain(':root[data-theme="light"] .modal-card');
  // The dark palette remains the fallback when no preference is saved.
  expect(css.slice(0, css.indexOf(':root[data-theme="light"]'))).toContain("color-scheme: dark");
  // Board grains stay owned by data-skin in both modes.
  expect(css).toContain('body[data-skin="wooden"] .square.dark.grain-1');
});

test("theme preference is persisted and follows the OS in system mode", () => {
  expect(app).toContain('const THEME_KEY = "chessai.theme"');
  expect(app).toContain('window.matchMedia(LIGHT_THEME_QUERY)');
  expect(app).toContain('localStorage.setItem(THEME_KEY, mode)');
  expect(app).toContain("applyTheme(themeMode, false)");
  expect(app).toContain('meta[name="theme-color"]');
  expect(app).toContain("settingTheme?.addEventListener");
});

test("theme labels are translated in both languages", () => {
  for (const label of ["حالت رنگی", "پیروی از سیستم", "روشن", "تاریک"]) {
    expect(i18n).toContain(`"${label}"`);
  }
  expect(i18n).toContain('"Colour theme"');
  expect(i18n).toContain('"Follow system"');
});
