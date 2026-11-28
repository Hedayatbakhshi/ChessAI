/**
 * Regenerates the 12 local Staunton-style chess piece SVGs.
 * Run: bun scripts/generate-pieces.ts
 * Filenames, viewBox and the rendering logic in web/app.ts stay unchanged.
 */

type Side = "w" | "b";
type Piece = "p" | "n" | "b" | "r" | "q" | "k";

type Palette = {
  stroke: string;
  detail: string;
  highlight: string;
  eye: string;
  shadowOpacity: string;
  defs: string;
};

function palette(side: Side): Palette {
  if (side === "w") {
    return {
      stroke: "#7a5c34",
      detail: "#8a6a40",
      highlight: "#ffffff",
      eye: "#4a3520",
      shadowOpacity: "0.20",
      defs: `<defs>
    <linearGradient id="body" x1="18%" y1="0%" x2="82%" y2="100%">
      <stop offset="0" stop-color="#fffdf5"/>
      <stop offset="0.48" stop-color="#f3e6ca"/>
      <stop offset="1" stop-color="#d4b685"/>
    </linearGradient>
    <linearGradient id="side" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0" stop-color="#c4a570"/>
      <stop offset="0.45" stop-color="#fffaf0"/>
      <stop offset="1" stop-color="#b2915f"/>
    </linearGradient>
    <radialGradient id="head" cx="32%" cy="26%" r="72%">
      <stop offset="0" stop-color="#ffffff"/>
      <stop offset="0.6" stop-color="#f1e1c0"/>
      <stop offset="1" stop-color="#c2a271"/>
    </radialGradient>
    <filter id="shadow" x="-30%" y="-30%" width="160%" height="160%">
      <feDropShadow dx="0" dy="2" stdDeviation="2.1" flood-color="#000000" flood-opacity="0.38"/>
    </filter>
  </defs>`,
    };
  }

  return {
    stroke: "#050506",
    detail: "#b9b9c1",
    highlight: "#d8d8e0",
    eye: "#d9d9e2",
    shadowOpacity: "0.34",
    defs: `<defs>
    <linearGradient id="body" x1="18%" y1="0%" x2="82%" y2="100%">
      <stop offset="0" stop-color="#71717a"/>
      <stop offset="0.45" stop-color="#34343a"/>
      <stop offset="1" stop-color="#111114"/>
    </linearGradient>
    <linearGradient id="side" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0" stop-color="#0b0b0d"/>
      <stop offset="0.45" stop-color="#5a5a63"/>
      <stop offset="1" stop-color="#0a0a0c"/>
    </linearGradient>
    <radialGradient id="head" cx="32%" cy="24%" r="72%">
      <stop offset="0" stop-color="#8e8e97"/>
      <stop offset="0.55" stop-color="#3c3c44"/>
      <stop offset="1" stop-color="#0d0d10"/>
    </radialGradient>
    <filter id="shadow" x="-30%" y="-30%" width="160%" height="160%">
      <feDropShadow dx="0" dy="2" stdDeviation="2.1" flood-color="#000000" flood-opacity="0.55"/>
    </filter>
  </defs>`,
  };
}

function base(c: Palette, rx: number): string {
  return `
    <path d="M${50 - rx} 83 Q50 77 ${50 + rx} 83 L${50 + rx + 4} 90 Q50 96 ${50 - rx - 4} 90 Z"
          fill="url(#side)" stroke="${c.stroke}" stroke-width="1.1" stroke-linejoin="round"/>
    <ellipse cx="50" cy="82" rx="${rx - 2}" ry="4.2" fill="url(#body)" stroke="${c.stroke}" stroke-width="1"/>`;
}

function collar(c: Palette, cy: number, rx: number): string {
  return `<ellipse cx="50" cy="${cy}" rx="${rx}" ry="4.4"
          fill="url(#side)" stroke="${c.stroke}" stroke-width="1"/>`;
}

function pawn(c: Palette): string {
  return `${base(c, 22)}
    <path d="M36 68 Q50 64 64 68 L66 80 Q50 85 34 80 Z" fill="url(#body)" stroke="${c.stroke}" stroke-width="1.1"/>
    ${collar(c, 67, 15)}
    <path d="M43 43 Q50 48 57 43 L59 65 Q50 69 41 65 Z" fill="url(#body)" stroke="${c.stroke}" stroke-width="1.1"/>
    <path d="M44 38 Q50 41 56 38 L57 45 Q50 48 43 45 Z" fill="url(#side)" stroke="${c.stroke}" stroke-width="1"/>
    <circle cx="50" cy="27" r="12" fill="url(#head)" stroke="${c.stroke}" stroke-width="1.2"/>
    <ellipse cx="45.5" cy="23" rx="3.1" ry="2" fill="${c.highlight}" opacity="0.55" transform="rotate(-25 45.5 23)"/>`;
}

function rook(c: Palette): string {
  return `${base(c, 28)}
    <path d="M32 30 L34 74 Q50 79 66 74 L68 30 Z" fill="url(#body)" stroke="${c.stroke}" stroke-width="1.2"/>
    <path d="M30 27 Q50 32 70 27 L70 34 Q50 39 30 34 Z" fill="url(#side)" stroke="${c.stroke}" stroke-width="1.1"/>
    <path d="M29 14 h11 v9 h8 v-9 h9 v9 h8 v-9 h11 v17 l-7 7 H36 l-7-7 Z"
          fill="url(#body)" stroke="${c.stroke}" stroke-width="1.2" stroke-linejoin="round"/>
    <path d="M31 19 h38" stroke="${c.detail}" stroke-width="1" opacity="0.45" fill="none"/>
    <path d="M39 39 L40 69" stroke="${c.highlight}" stroke-width="2" opacity="0.28" fill="none" stroke-linecap="round"/>`;
}

function knight(c: Palette): string {
  return `${base(c, 27)}
    <path d="M36 71 Q50 66 64 71 L66 82 Q50 87 34 82 Z" fill="url(#body)" stroke="${c.stroke}" stroke-width="1.1"/>
    <path d="M31 68 Q33 56 43 50 L34 34 Q47 21 60 26 L71 20 Q69 35 60 42 Q74 49 70 64 L63 72 Q50 76 37 72 Z"
          fill="url(#body)" stroke="${c.stroke}" stroke-width="1.2" stroke-linejoin="round"/>
    <path d="M58 27 L63 17 L68 27 Z" fill="url(#side)" stroke="${c.stroke}" stroke-width="1"/>
    <path d="M34 34 Q44 27 52 31 Q43 38 41 51" fill="none" stroke="${c.detail}" stroke-width="3"
          stroke-linecap="round" opacity="0.6"/>
    <path d="M59 53 Q71 52 72 62 Q71 69 62 67 L58 60 Z" fill="url(#side)" stroke="${c.stroke}" stroke-width="1"/>
    <circle cx="57" cy="40" r="2.6" fill="${c.eye}"/>
    <ellipse cx="67" cy="60" rx="1.8" ry="1.2" fill="${c.eye}"/>
    <path d="M40 70 Q50 74 60 70" stroke="${c.detail}" stroke-width="1" opacity="0.5" fill="none"/>`;
}

function bishop(c: Palette): string {
  return `${base(c, 25)}
    <path d="M37 68 Q50 64 63 68 L66 80 Q50 85 34 80 Z" fill="url(#body)" stroke="${c.stroke}" stroke-width="1.1"/>
    ${collar(c, 66, 16)}
    <path d="M50 16 C61 25 60 37 55 45 C67 51 69 63 63 66 H37 C31 63 33 51 45 45 C40 37 39 25 50 16 Z"
          fill="url(#body)" stroke="${c.stroke}" stroke-width="1.2"/>
    <path d="M45 31 L57 43" stroke="${c.detail}" stroke-width="2" fill="none" stroke-linecap="round" opacity="0.8"/>
    <circle cx="50" cy="15" r="4" fill="url(#head)" stroke="${c.stroke}" stroke-width="1"/>
    <path d="M43 53 Q50 57 57 53" stroke="${c.highlight}" stroke-width="1.5" opacity="0.3" fill="none"/>`;
}

function queen(c: Palette): string {
  return `${base(c, 29)}
    <path d="M36 44 Q50 49 64 44 L70 74 Q50 80 30 74 Z" fill="url(#body)" stroke="${c.stroke}" stroke-width="1.2"/>
    ${collar(c, 43, 18)}
    <path d="M20 32 L31 48 L40 22 L50 44 L60 22 L69 48 L80 32 L74 41 Q50 50 26 41 Z"
          fill="url(#body)" stroke="${c.stroke}" stroke-width="1.2" stroke-linejoin="round"/>
    <circle cx="20" cy="30" r="4" fill="url(#head)" stroke="${c.stroke}" stroke-width="1"/>
    <circle cx="40" cy="20" r="4" fill="url(#head)" stroke="${c.stroke}" stroke-width="1"/>
    <circle cx="50" cy="43" r="4" fill="url(#head)" stroke="${c.stroke}" stroke-width="1"/>
    <circle cx="60" cy="20" r="4" fill="url(#head)" stroke="${c.stroke}" stroke-width="1"/>
    <circle cx="80" cy="30" r="4" fill="url(#head)" stroke="${c.stroke}" stroke-width="1"/>
    <path d="M38 56 Q50 60 62 56" stroke="${c.highlight}" stroke-width="1.5" opacity="0.3" fill="none"/>`;
}

function king(c: Palette): string {
  return `${base(c, 30)}
    <path d="M36 40 Q50 46 64 40 L70 74 Q50 80 30 74 Z" fill="url(#body)" stroke="${c.stroke}" stroke-width="1.2"/>
    ${collar(c, 40, 19)}
    <path d="M28 33 Q50 41 72 33 L70 42 Q50 50 30 42 Z" fill="url(#body)" stroke="${c.stroke}" stroke-width="1.2"/>
    <path d="M40 27 Q50 19 60 27 Z" fill="url(#side)" stroke="${c.stroke}" stroke-width="1"/>
    <path d="M46 7 h8 v7 h7 v7 h-7 v7 h-8 v-7 h-7 v-7 h7 Z"
          fill="url(#body)" stroke="${c.stroke}" stroke-width="1.2" stroke-linejoin="round"/>
    <path d="M43 56 Q50 60 57 56" stroke="${c.highlight}" stroke-width="1.5" opacity="0.3" fill="none"/>`;
}

const shapes: Record<Piece, (c: Palette) => string> = {
  p: pawn,
  n: knight,
  b: bishop,
  r: rook,
  q: queen,
  k: king,
};

for (const side of ["w", "b"] as Side[]) {
  const c = palette(side);
  for (const piece of Object.keys(shapes) as Piece[]) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  ${c.defs}
  <ellipse cx="50" cy="91" rx="29" ry="4.5" fill="#000000" opacity="${c.shadowOpacity}"/>
  <g filter="url(#shadow)">${shapes[piece](c)}
  </g>
</svg>
`;
    await Bun.write(`web/assets/pieces/${side}${piece}.svg`, svg);
  }
}

console.log("12 Staunton-style SVGs regenerated.");
