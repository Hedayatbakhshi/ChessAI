import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const SIDES = ["w", "b"] as const;
const PIECES = ["p", "n", "b", "r", "q", "k"] as const;
const DIR = "web/assets/pieces";

test("all 12 local piece SVGs share a square, transparent, text-free design", () => {
  for (const side of SIDES) {
    for (const piece of PIECES) {
      const name = `${side}${piece}`;
      const svg = readFileSync(`${DIR}/${name}.svg`, "utf8");

      expect(svg).toContain('viewBox="0 0 100 100"');
      expect(svg).not.toMatch(/<text\b/i);
      expect(svg).not.toMatch(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}]/u);
      expect(svg).not.toMatch(/<rect[^>]*width="100%"?[^>]*height="100%"?/i);

      // A single visual language for both colours: gradients + drop shadow.
      expect(svg).toContain("<linearGradient");
      expect(svg).toContain("<radialGradient");
      expect(svg).toContain("feDropShadow");
      expect(svg).toContain("url(#body)");
      expect(svg).toContain("url(#side)");

      // Absolute drawing coordinates stay inside the viewBox.
      const paths = [...svg.matchAll(/ d="([^"]+)"/g)].map((m) => m[1] ?? "");
      const absolute = paths.flatMap((p) =>
        [...p.matchAll(/[MLHVQCSAT]\s*(-?\d+(?:\.\d+)?)/g)].map((m) => Number(m[1])),
      );
      for (const value of absolute) {
        expect(value).toBeGreaterThanOrEqual(0);
        expect(value).toBeLessThanOrEqual(100);
      }
    }
  }
});
