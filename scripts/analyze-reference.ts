/**
 * Objective pixel analysis tool for the two reference screenshots.
 * Decodes 8-bit RGB PNGs with node:zlib only — no external dependency.
 * This does NOT claim visual inspection; it reports measured RGB values.
 *
 * Run: bun scripts/analyze-reference.ts
 */
import { readFileSync } from "node:fs";
import { inflateSync } from "node:zlib";

type RGB = { r: number; g: number; b: number };

function paeth(a: number, b: number, c: number): number {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

function decodePng(path: string): { width: number; height: number; data: Uint8Array } {
  const file = readFileSync(path);
  if (file.subarray(0, 8).toString("hex") !== "89504e470d0a1a0a") throw new Error("Not a PNG");

  let offset = 8;
  let width = 0;
  let height = 0;
  let colorType = -1;
  let bitDepth = -1;
  const idat: Buffer[] = [];

  while (offset + 12 <= file.length) {
    const length = file.readUInt32BE(offset);
    const type = file.subarray(offset + 4, offset + 8).toString("ascii");
    const chunk = file.subarray(offset + 8, offset + 8 + length);
    if (type === "IHDR") {
      width = chunk.readUInt32BE(0);
      height = chunk.readUInt32BE(4);
      bitDepth = chunk[8] ?? -1;
      colorType = chunk[9] ?? -1;
      if (chunk[12] !== 0) throw new Error("Interlaced PNG is not supported");
    } else if (type === "IDAT") {
      idat.push(Buffer.from(chunk));
    } else if (type === "IEND") {
      break;
    }
    offset += 12 + length;
  }

  if (bitDepth !== 8 || (colorType !== 2 && colorType !== 6)) {
    throw new Error(`Unsupported PNG depth=${bitDepth} colorType=${colorType}`);
  }

  const bpp = colorType === 6 ? 4 : 3;
  const raw = inflateSync(Buffer.concat(idat));
  const stride = width * bpp;
  const out = new Uint8Array(width * height * bpp);

  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)] ?? 0;
    const line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let i = 0; i < stride; i++) {
      const left = i >= bpp ? out[y * stride + i - bpp]! : 0;
      const above = y > 0 ? out[(y - 1) * stride + i]! : 0;
      const upLeft = y > 0 && i >= bpp ? out[(y - 1) * stride + i - bpp]! : 0;
      let v = line[i]!;
      if (filter === 1) v += left;
      else if (filter === 2) v += above;
      else if (filter === 3) v += Math.floor((left + above) / 2);
      else if (filter === 4) v += paeth(left, above, upLeft);
      else if (filter !== 0) throw new Error(`Unknown filter ${filter}`);
      out[y * stride + i] = v & 0xff;
    }
  }
  return { width, height, data: out };
}

function pixel(img: { width: number; height: number; data: Uint8Array }, x: number, y: number): RGB {
  const bpp = img.data.length / (img.width * img.height);
  const i = (y * img.width + x) * bpp;
  return { r: img.data[i]!, g: img.data[i + 1]!, b: img.data[i + 2]! };
}

/** Strict filter used only for locating the board rectangle. */
function isWoodStrict(c: RGB): boolean {
  return c.r > 85 && c.g > 45 && c.b < 130 && c.r > c.g + 18 && c.g > c.b + 8;
}

/** Broader filter for sampling the actual square colour, including pale wood. */
function isWood(c: RGB): boolean {
  return c.r > 85 && c.g > 45 && c.b < 195 && c.r > c.g + 15 && c.g > c.b + 15;
}

function hex(c: RGB): string {
  return `#${[c.r, c.g, c.b].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}

function span(counts: Uint32Array, minRatio: number): [number, number] {
  const max = Math.max(...counts);
  const threshold = max * minRatio;
  let start = 0;
  let end = counts.length - 1;
  while (start < counts.length && (counts[start] ?? 0) < threshold) start++;
  while (end > start && (counts[end] ?? 0) < threshold) end--;
  return [start, end];
}

function analyzeBoard(path: string): void {
  const img = decodePng(path);
  const { width, height } = img;
  const col = new Uint32Array(width);
  const row = new Uint32Array(height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (isWoodStrict(pixel(img, x, y))) {
        col[x]! += 1;
        row[y]! += 1;
      }
    }
  }
  const [x0, x1] = span(col, 0.55);
  const [yTop] = span(row, 0.55);
  const size = Math.min(x1 - x0 + 1, row.length - yTop);
  const y0 = yTop;
  const y1 = y0 + size - 1;
  const cw = size / 8;
  const ch = size / 8;
  console.log(`\n=== ${path} ===`);
  console.log(`board bbox x=${x0}..${x0 + size - 1} y=${y0}..${y1} cell=${cw.toFixed(1)}x${ch.toFixed(1)}`);

  const FILES = "abcdefgh";
  /** Median wood colour in the four corners of a square, clear of any piece. */
  const squareColor = (f: number, r: number) => {
    const left = Math.round(x0 + f * cw);
    const top = Math.round(y0 + r * ch);
    const rs: number[] = [];
    const gs: number[] = [];
    const bs: number[] = [];
    for (const [ox, oy] of [
      [0.06, 0.06],
      [0.74, 0.06],
      [0.06, 0.74],
      [0.74, 0.74],
    ]) {
      for (let dy = Math.round(ch * oy); dy < ch * (oy + 0.18); dy += 2) {
        for (let dx = Math.round(cw * ox); dx < cw * (ox + 0.18); dx += 2) {
          const c = pixel(img, left + dx, top + dy);
          if (isWood(c)) {
            rs.push(c.r);
            gs.push(c.g);
            bs.push(c.b);
          }
        }
      }
    }
    const median = (a: number[]) => {
      if (a.length === 0) return -1;
      a.sort((p, q) => p - q);
      return a[Math.floor(a.length / 2)]!;
    };
    const c = { r: median(rs), g: median(gs), b: median(bs) };
    const spread = (a: number[]) => (a.length ? Math.max(...a) - Math.min(...a) : 0);
    return { c, count: rs.length, spread: [spread(rs), spread(gs), spread(bs)] as [number, number, number] };
  };

  const grid: string[] = [];
  const lum = (c: RGB) => c.r;
  for (let rank = 8; rank >= 1; rank--) {
    const r = 8 - rank;
    const cells: string[] = [];
    for (let f = 0; f < 8; f++) {
      const { c, count } = squareColor(f, r);
      cells.push(`${hex(c)}${count < 20 ? "!" : " "}`);
    }
    grid.push(`${rank} ${cells.join(" ")}`);
  }
  console.log(grid.join("\n"));
  console.log("light/dark pattern (L=brighter, D=darker):");
  for (let rank = 8; rank >= 1; rank--) {
    const r = 8 - rank;
    const row = FILES.split("")
      .map((_, f) => (lum(squareColor(f, r).c) > 175 ? "L" : "D"))
      .join("");
    console.log(` ${rank} ${row}`);
  }

  for (const sq of ["a1", "b1", "a2", "b2", "a8", "h8"]) {
    const f = FILES.indexOf(sq[0]!);
    const rank = Number(sq[1]);
    const { c, count, spread } = squareColor(f, 8 - rank);
    const kind = lum(c) > 175 ? "light" : "dark";
    console.log(`${sq}: ${hex(c)} rgb(${c.r},${c.g},${c.b}) ${kind} n=${count} spread=(${spread.join(",")})`);
  }

  const a1 = squareColor(0, 7).c;
  const b1 = squareColor(1, 7).c;
  const a2 = squareColor(0, 6).c;
  const contrast = Math.abs(lum(a1) - lum(b1));
  console.log(`contrast a1/b1 sum-diff=${contrast}; a1(${hex(a1)}) b1(${hex(b1)}) a2(${hex(a2)})`);
}

for (const path of ["reference/chesscom-reference.png", "reference/chessai-current.png"]) {
  analyzeBoard(path);
}
