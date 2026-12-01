import { expect, test } from "bun:test";
import { existsSync, readFileSync } from "node:fs";

const SIDES = ["w", "b"] as const;
const PIECES = ["p", "n", "b", "r", "q", "k"] as const;
const app = readFileSync("web/app.ts", "utf8");
const html = readFileSync("web/index.html", "utf8");
const css = readFileSync("web/styles.css", "utf8");

test("all generated skins contain 12 valid, text-free SVG pieces", () => {
  for (const skin of ["classic", "wooden", "outline"] as const) {
    for (const side of SIDES) {
      for (const piece of PIECES) {
        const path = `web/assets/skins/${skin}/${side}${piece}.svg`;
        expect(existsSync(path)).toBe(true);
        const svg = readFileSync(path, "utf8");
        expect(svg).toContain('viewBox="0 0 100 100"');
        expect(svg).toContain("<linearGradient");
        expect(svg).toContain("<filter");
        expect(svg).not.toMatch(/<text\b/i);
        expect(svg).not.toMatch(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}]/u);
      }
    }
  }
});

test("classic and wooden pieces are genuinely different drawings", () => {
  for (const name of ["wn", "bk", "wq"]) {
    const classic = readFileSync(`web/assets/skins/classic/${name}.svg`, "utf8");
    const wooden = readFileSync(`web/assets/skins/wooden/${name}.svg`, "utf8");
    expect(classic).not.toBe(wooden);
    expect(wooden).toContain("url(#grain)");
    expect(classic).not.toContain("url(#grain)");
  }
});

test("the legacy piece set is preserved untouched", () => {
  for (const side of SIDES) {
    for (const piece of PIECES) {
      expect(existsSync(`web/assets/pieces/${side}${piece}.svg`)).toBe(true);
    }
  }
  expect(app).toContain('boardSkin === "legacy" ? "pieces"');
});

test("skin selection is a persisted setting with a real preview", () => {
  expect(html).toContain('id="setting-board-skin"');
  expect(html).toContain('value="classic"');
  expect(html).toContain('value="wooden"');
  expect(html).toContain('value="legacy"');
  expect(html).toContain('id="board-skin-preview"');
  expect(app).toContain('const BOARD_SKIN_KEY = "chessai.boardSkin"');
  expect(app).toContain('return "classic"');
  expect(app).toContain("function renderBoardSkinPreview");
  expect(app).toContain("function applyBoardSkin");
  expect(app).toContain("boardSkinPreview.innerHTML");
});

test("additional colour-only themes reuse the classic pieces", () => {
  expect(html).toContain('value="tournament"');
  expect(html).toContain('value="ocean"');
  expect(html).toContain('value="slate"');
  expect(app).toContain('boardSkin === "tournament"');
  expect(app).toContain('boardSkin === "ocean"');
  expect(app).toContain('boardSkin === "slate"');
  expect(app).toContain('"skins/outline"');
  expect(css).toContain('body[data-skin="tournament"] .square.dark.grain-0');
  expect(css).toContain('body[data-skin="ocean"] .square.dark.grain-0');
  expect(css).toContain('body[data-skin="slate"] .square.dark.grain-0');
  expect(css).toContain('body[data-skin="tournament"] .preview-square.dark');
  expect(css).toContain('body[data-skin="ocean"] .preview-square.dark');
  expect(css).toContain('body[data-skin="slate"] .preview-square.dark');
});

test("changing a skin only changes images and CSS, never game logic", () => {
  const board = readFileSync("web/components/Board.tsx", "utf8");
  expect(app).toContain("document.body.dataset.skin = boardSkin");
  expect(board).toContain("src={pieceSrc(view.piece.color, view.piece.type)}");
  expect(app).toContain("applyBoardSkin();");
  expect(css).toContain('body[data-skin="classic"] .square.light.grain-0');
  expect(css).toContain('body[data-skin="wooden"] .square.dark.grain-0');
  // Board squares keep their real data-square values and arrow renderer is separate.
  expect(board).toContain("data-square={view.square}");
  expect(app).toContain("function renderArrows(snapshot: GameSnapshot)");
});
