import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const html = readFileSync("web/index.html", "utf8");
const css = readFileSync("web/styles.css", "utf8");

test("settings are grouped into labelled cards", () => {
  expect(html).toContain('class="settings-card"');
  expect(html).toContain('class="settings-card-head"');
  expect(html).toContain('class="settings-card-body"');
  expect(html).toContain('class="settings-card-note"');
  expect(css).toContain(".settings-card {");
  expect(css).toContain(".settings-card-head {");
  expect(css).toContain(".settings-card-body {");
});

test("checkbox settings render as switches, not native checkboxes", () => {
  expect(css).toContain(".checkbox-field input:checked");
  expect(css).toContain("appearance: none");
  expect(css).toContain("border-radius: 999px");
});

test("every settings control keeps its id after the redesign", () => {
  for (const id of [
    "setting-layout-mode",
    "setting-theme",
    "setting-player-color",
    "setting-target-color",
    "setting-board-skin",
    "setting-coordinates",
    "setting-last-move",
    "setting-piece-animations",
    "setting-wake-lock",
    "setting-move-sounds",
    "setting-play-enabled",
    "setting-play-mode",
    "setting-play-human-color",
    "setting-play-player-level",
    "setting-play-opponent-level",
    "setting-play-premoves",
  ]) {
    expect(html).toContain(`id="${id}"`);
  }
});
