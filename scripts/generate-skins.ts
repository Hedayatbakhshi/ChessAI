/**
 * Generates two complete, distinct chess-piece sets as lightweight SVGs.
 *   classic → Professional Classic (ivory/charcoal on green & cream)
 *   wooden  → 3D Wooden (light maple / dark walnut, bevels and grain)
 *
 * The existing web/assets/pieces set is never touched: it stays available as
 * the "legacy" skin. Run: bun scripts/generate-skins.ts
 */
import { mkdir } from "node:fs/promises";
import { join } from "node:path";

type Side = "w" | "b";
type Piece = "p" | "n" | "b" | "r" | "q" | "k";
type SkinId = "classic" | "wooden" | "outline";

type Palette = {
  stroke: string;
  body: [string, string, string];
  side: [string, string, string];
  head: [string, string];
  detail: string;
  shine: string;
  grain: string;
  shadow: number;
};

const SKINS: Record<SkinId, Record<Side, Palette>> = {
  classic: {
    w: {
      stroke: "#4b5a42", body: ["#ffffff", "#f2efe0", "#d6d2bd"],
      side: ["#c9c6b2", "#fbf9ec", "#b9b6a2"], head: ["#ffffff", "#dcd8c4"],
      detail: "#8b937d", shine: "#ffffff", grain: "none", shadow: 0.22,
    },
    b: {
      stroke: "#1d2720", body: ["#5c6a5a", "#2e382e", "#171f19"],
      side: ["#101710", "#4a5949", "#0c120d"], head: ["#71806d", "#273026"],
      detail: "#aebaa6", shine: "#c9d6c3", grain: "none", shadow: 0.32,
    },
  },
  wooden: {
    // Cream boxwood and dark walnut, like a real tournament set. The grain is
    // a whisper, not an orange tint over the whole piece.
    w: {
      stroke: "#6f4d2e", body: ["#fff8e7", "#ead7b4", "#c9a97a"],
      side: ["#a98456", "#f6e7c9", "#8c6a42"], head: ["#fffaf0", "#dfc59a"],
      detail: "#7b5a37", shine: "#fffdf6", grain: "rgba(96,64,34,0.10)", shadow: 0.26,
    },
    b: {
      stroke: "#1c110a", body: ["#5c4634", "#32241a", "#17100b"],
      side: ["#120c08", "#4b3727", "#0b0705"], head: ["#806954", "#241a12"],
      detail: "#b99d80", shine: "#a98f72", grain: "rgba(0,0,0,0.14)", shadow: 0.4,
    },
  },
  // Flat chess.com-inspired set: no gradients, crisp dark/light outlines.
  outline: {
    w: {
      stroke: "#111111", body: ["#ffffff", "#ffffff", "#ffffff"],
      side: ["#ffffff", "#ffffff", "#ffffff"], head: ["#ffffff", "#ffffff"],
      detail: "#111111", shine: "#ffffff", grain: "none", shadow: 0.22,
    },
    b: {
      stroke: "#f4f4f4", body: ["#111111", "#111111", "#111111"],
      side: ["#111111", "#111111", "#111111"], head: ["#111111", "#111111"],
      detail: "#f4f4f4", shine: "#333333", grain: "none", shadow: 0.28,
    },
  },
};

function defs(p: Palette, skin: SkinId): string {
  const grain =
    skin === "wooden"
      ? `<pattern id="grain" width="9" height="9" patternUnits="userSpaceOnUse">
           <path d="M0 2 Q4 0 9 2 M0 7 Q5 9 9 6" fill="none" stroke="${p.grain}" stroke-width="0.8"/>
         </pattern>`
      : "";
  const bevel =
    skin === "wooden"
      ? `<linearGradient id="bevel" x1="0%" y1="0%" x2="0%" y2="100%">
           <stop offset="0" stop-color="${p.shine}" stop-opacity="0.55"/>
           <stop offset="0.35" stop-color="${p.shine}" stop-opacity="0"/>
           <stop offset="1" stop-color="#000000" stop-opacity="0.22"/>
         </linearGradient>`
      : "";
  return `<defs>
    <linearGradient id="body" x1="20%" y1="0%" x2="80%" y2="100%">
      <stop offset="0" stop-color="${p.body[0]}"/>
      <stop offset="0.5" stop-color="${p.body[1]}"/>
      <stop offset="1" stop-color="${p.body[2]}"/>
    </linearGradient>
    <linearGradient id="side" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0" stop-color="${p.side[0]}"/>
      <stop offset="0.45" stop-color="${p.side[1]}"/>
      <stop offset="1" stop-color="${p.side[2]}"/>
    </linearGradient>
    <radialGradient id="head" cx="34%" cy="26%" r="70%">
      <stop offset="0" stop-color="${p.head[0]}"/>
      <stop offset="1" stop-color="${p.head[1]}"/>
    </radialGradient>
    ${bevel}${grain}
    <filter id="shadow" x="-35%" y="-35%" width="170%" height="175%">
      <feDropShadow dx="0" dy="2.6" stdDeviation="2.4" flood-color="#000000" flood-opacity="${p.shadow}"/>
    </filter>
  </defs>`;
}

function foot(p: Palette, rx: number, skin: SkinId): string {
  return `<path d="M${50 - rx} 84 Q50 79 ${50 + rx} 84 L${50 + rx + 5} 91 Q50 97 ${50 - rx - 5} 91 Z"
      fill="url(#side)" stroke="${p.stroke}" stroke-width="1.2" stroke-linejoin="round"/>
    <ellipse cx="50" cy="84" rx="${rx - 2}" ry="4" fill="url(#body)" stroke="${p.stroke}" stroke-width="1"/>
    ${skin === "wooden" ? `<path d="M${50 - rx + 3} 88 Q50 91 ${50 + rx - 3} 88" fill="none" stroke="${p.detail}" stroke-width="0.9" opacity="0.7"/>` : ""}`;
}

function band(p: Palette, y: number, rx: number, skin: SkinId): string {
  return `<ellipse cx="50" cy="${y}" rx="${rx}" ry="4.6" fill="url(#side)" stroke="${p.stroke}" stroke-width="1"/>
    ${skin === "wooden" ? `<path d="M${50 - rx + 3} ${y} Q50 ${y + 2} ${50 + rx - 3} ${y}" fill="none" stroke="${p.shine}" stroke-width="1" opacity="0.4"/>` : ""}`;
}

function pawn(p: Palette, skin: SkinId): string {
  return `${foot(p, 21, skin)}
    <path d="M38 68 Q50 63 62 68 L65 80 Q50 85 35 80 Z" fill="url(#body)" stroke="${p.stroke}" stroke-width="1.1"/>
    ${band(p, 67, 14, skin)}
    <path d="M44 42 Q50 47 56 42 L58 65 Q50 69 42 65 Z" fill="url(#body)" stroke="${p.stroke}" stroke-width="1.1"/>
    <circle cx="50" cy="29" r="12" fill="url(#head)" stroke="${p.stroke}" stroke-width="1.2"/>
    <ellipse cx="45" cy="25" rx="3" ry="2" fill="${p.shine}" opacity="0.5" transform="rotate(-25 45 25)"/>
    ${skin === "wooden" ? `<path d="M41 57 Q50 60 59 57" fill="none" stroke="${p.detail}" stroke-width="0.9" opacity="0.6"/>` : ""}`;
}

function rook(p: Palette, skin: SkinId): string {
  return `${foot(p, 27, skin)}
    <path d="M33 31 Q50 36 67 31 L69 74 Q50 80 31 74 Z" fill="url(#body)" stroke="${p.stroke}" stroke-width="1.2"/>
    ${band(p, 31, 18, skin)}
    <path d="M28 13 h12 v9 h8 v-9 h8 v9 h8 v-9 h12 v19 l-8 7 H36 l-8-7 Z"
      fill="url(#body)" stroke="${p.stroke}" stroke-width="1.2" stroke-linejoin="round"/>
    <path d="M38 41 L39 70" stroke="${p.shine}" stroke-width="2" opacity="0.3" fill="none" stroke-linecap="round"/>
    ${skin === "wooden" ? `<path d="M45 47 Q50 49 55 47 M45 56 Q50 58 55 56" fill="none" stroke="${p.detail}" stroke-width="0.9" opacity="0.55"/>` : ""}`;
}

function knight(p: Palette, skin: SkinId): string {
  return `${foot(p, 27, skin)}
    <path d="M35 72 Q50 67 65 72 L67 83 Q50 88 33 83 Z" fill="url(#body)" stroke="${p.stroke}" stroke-width="1.1"/>
    <path d="M31 68 Q34 55 43 49 L34 33 Q47 19 60 25 L72 19 Q69 35 60 42 Q75 50 70 65 L62 73 Q49 77 36 72 Z"
      fill="url(#body)" stroke="${p.stroke}" stroke-width="1.3" stroke-linejoin="round"/>
    <path d="M58 26 L64 16 L68 27 Z" fill="url(#side)" stroke="${p.stroke}" stroke-width="1"/>
    <path d="M35 35 Q45 28 52 32 Q43 39 41 52" fill="none" stroke="${p.detail}" stroke-width="3" stroke-linecap="round" opacity="0.65"/>
    <circle cx="57" cy="40" r="2.7" fill="${p.stroke}"/>
    <path d="M59 55 Q70 53 71 62 Q70 69 61 67 L57 60 Z" fill="url(#side)" stroke="${p.stroke}" stroke-width="1"/>
    ${skin === "wooden" ? `<path d="M40 63 Q50 67 60 63" fill="none" stroke="${p.shine}" stroke-width="1" opacity="0.5"/>` : ""}`;
}

function bishop(p: Palette, skin: SkinId): string {
  return `${foot(p, 24, skin)}
    <path d="M38 68 Q50 64 62 68 L65 80 Q50 85 35 80 Z" fill="url(#body)" stroke="${p.stroke}" stroke-width="1.1"/>
    ${band(p, 66, 15, skin)}
    <path d="M50 16 C61 26 60 37 55 45 C67 52 68 63 62 66 H38 C32 63 33 52 45 45 C40 37 39 26 50 16 Z"
      fill="url(#body)" stroke="${p.stroke}" stroke-width="1.3"/>
    <path d="M45 31 L57 43" stroke="${p.detail}" stroke-width="2.2" fill="none" stroke-linecap="round" opacity="0.8"/>
    <circle cx="50" cy="15" r="4.5" fill="url(#head)" stroke="${p.stroke}" stroke-width="1"/>
    ${skin === "wooden" ? `<path d="M43 54 Q50 58 57 54" fill="none" stroke="${p.detail}" stroke-width="1" opacity="0.6"/>` : ""}`;
}

function queen(p: Palette, skin: SkinId): string {
  return `${foot(p, 29, skin)}
    <path d="M36 44 Q50 49 64 44 L70 74 Q50 80 30 74 Z" fill="url(#body)" stroke="${p.stroke}" stroke-width="1.2"/>
    ${band(p, 43, 18, skin)}
    <path d="M20 32 L31 48 L40 22 L50 44 L60 22 L69 48 L80 32 L74 41 Q50 51 26 41 Z"
      fill="url(#body)" stroke="${p.stroke}" stroke-width="1.2" stroke-linejoin="round"/>
    ${[20, 40, 50, 60, 80].map((x, i) => `<circle cx="${x}" cy="${i === 2 ? 43 : i === 1 || i === 3 ? 20 : 30}" r="4" fill="url(#head)" stroke="${p.stroke}" stroke-width="1"/>`).join("")}
    <path d="M38 57 Q50 61 62 57" stroke="${p.shine}" stroke-width="1.5" opacity="0.35" fill="none"/>
    ${skin === "wooden" ? `<path d="M35 65 Q50 69 65 65" fill="none" stroke="${p.detail}" stroke-width="0.9" opacity="0.55"/>` : ""}`;
}

function king(p: Palette, skin: SkinId): string {
  return `${foot(p, 30, skin)}
    <path d="M36 40 Q50 46 64 40 L70 74 Q50 80 30 74 Z" fill="url(#body)" stroke="${p.stroke}" stroke-width="1.2"/>
    ${band(p, 40, 19, skin)}
    <path d="M28 33 Q50 41 72 33 L70 43 Q50 51 30 43 Z" fill="url(#body)" stroke="${p.stroke}" stroke-width="1.2"/>
    <path d="M40 27 Q50 19 60 27 Z" fill="url(#side)" stroke="${p.stroke}" stroke-width="1"/>
    <path d="M46 6 h8 v7 h7 v7 h-7 v7 h-8 v-7 h-7 v-7 h7 Z"
      fill="url(#body)" stroke="${p.stroke}" stroke-width="1.2" stroke-linejoin="round"/>
    <path d="M43 57 Q50 61 57 57" stroke="${p.shine}" stroke-width="1.5" opacity="0.35" fill="none"/>
    ${skin === "wooden" ? `<path d="M35 66 Q50 70 65 66" fill="none" stroke="${p.detail}" stroke-width="0.9" opacity="0.55"/>` : ""}`;
}

const SHAPES: Record<Piece, (p: Palette, skin: SkinId) => string> = {
  p: pawn, n: knight, b: bishop, r: rook, q: queen, k: king,
};

for (const skin of ["classic", "wooden", "outline"] as SkinId[]) {
  const dir = join(import.meta.dir, "..", "web", "assets", "skins", skin);
  await mkdir(dir, { recursive: true });
  for (const side of ["w", "b"] as Side[]) {
    const palette = SKINS[skin][side];
    for (const piece of Object.keys(SHAPES) as Piece[]) {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  ${defs(palette, skin)}
  <ellipse cx="50" cy="92" rx="30" ry="4.5" fill="#000000" opacity="${palette.shadow}"/>
  <g filter="url(#shadow)">${SHAPES[piece](palette, skin)}
  </g>
  ${skin === "wooden" ? `<rect x="0" y="0" width="100" height="100" fill="url(#grain)" opacity="0.22" style="mix-blend-mode:multiply"/>` : ""}
</svg>
`;
      await Bun.write(join(dir, `${side}${piece}.svg`), svg);
    }
  }
}

console.log("36 skin SVGs regenerated (classic + wooden + outline).");
