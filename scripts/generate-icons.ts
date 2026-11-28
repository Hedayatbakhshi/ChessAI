/**
 * Generates the two local PWA icons with no image library or network access.
 * Output: web/assets/icons/icon-192.png and icon-512.png (RGBA PNG).
 */
import { deflateSync } from "node:zlib";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";

type Rgba = readonly [number, number, number, number];
type Point = readonly [number, number];

const BACKGROUND: Rgba = [11, 11, 13, 255];
const BORDER: Rgba = [42, 42, 48, 255];
const LIGHT: Rgba = [191, 148, 90, 255];
const DARK: Rgba = [109, 59, 40, 255];
const CREAM: Rgba = [231, 224, 207, 255];
const INK: Rgba = [30, 24, 18, 255];

const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  CRC_TABLE[n] = c >>> 0;
}

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (const byte of bytes) {
    c = CRC_TABLE[(c ^ byte) & 0xff]! ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length);
  const view = new DataView(out.buffer);
  view.setUint32(0, data.length, false);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  view.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)), false);
  return out;
}

function encodePng(width: number, height: number, pixels: Uint8Array): Uint8Array {
  const ihdr = new Uint8Array(13);
  const ihdrView = new DataView(ihdr.buffer);
  ihdrView.setUint32(0, width, false);
  ihdrView.setUint32(4, height, false);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const raw = new Uint8Array(height * (1 + width * 4));
  for (let y = 0; y < height; y++) {
    const rowStart = y * (1 + width * 4);
    raw[rowStart] = 0; // filter: none
    raw.set(pixels.subarray(y * width * 4, (y + 1) * width * 4), rowStart + 1);
  }
  const idat = deflateSync(raw, { level: 9 });

  const parts = [
    new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", idat),
    chunk("IEND", new Uint8Array(0)),
  ];
  const total = parts.reduce((sum, part) => sum + part.length, 0);
  const png = new Uint8Array(total);
  let offset = 0;
  for (const part of parts) {
    png.set(part, offset);
    offset += part.length;
  }
  return png;
}

function makeIcon(size: number): Uint8Array {
  const pixels = new Uint8Array(size * size * 4);
  const setPixel = (x: number, y: number, color: Rgba): void => {
    if (x < 0 || y < 0 || x >= size || y >= size) return;
    const index = (y * size + x) * 4;
    pixels[index] = color[0];
    pixels[index + 1] = color[1];
    pixels[index + 2] = color[2];
    pixels[index + 3] = color[3];
  };
  const fillRect = (x: number, y: number, w: number, h: number, color: Rgba): void => {
    for (let py = y; py < y + h; py++) {
      for (let px = x; px < x + w; px++) setPixel(px, py, color);
    }
  };
  const pointInPolygon = (x: number, y: number, polygon: readonly Point[]): boolean => {
    let inside = false;
    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
      const [xi, yi] = polygon[i]!;
      const [xj, yj] = polygon[j]!;
      const intersects =
        yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi;
      if (intersects) inside = !inside;
    }
    return inside;
  };

  fillRect(0, 0, size, size, BACKGROUND);
  const cell = Math.floor((size * 0.76) / 8);
  const board = cell * 8;
  const origin = Math.floor((size - board) / 2);
  fillRect(origin - 3, origin - 3, board + 6, board + 6, BORDER);
  for (let rank = 0; rank < 8; rank++) {
    for (let file = 0; file < 8; file++) {
      const light = (file + rank) % 2 === 0;
      fillRect(
        origin + file * cell,
        origin + rank * cell,
        cell,
        cell,
        light ? LIGHT : DARK,
      );
    }
  }

  const scale = (point: Point): Point => [
    Math.round(origin + (point[0] / 100) * board),
    Math.round(origin + (point[1] / 100) * board),
  ];
  const fillPolygon = (polygon: readonly Point[], color: Rgba): void => {
    const scaled = polygon.map(scale);
    const xs = scaled.map(([x]) => x);
    const ys = scaled.map(([, y]) => y);
    const minX = Math.max(0, Math.min(...xs));
    const maxX = Math.min(size - 1, Math.max(...xs));
    const minY = Math.max(0, Math.min(...ys));
    const maxY = Math.min(size - 1, Math.max(...ys));
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        if (pointInPolygon(x, y, scaled)) setPixel(x, y, color);
      }
    }
  };

  // Stylised Staunton knight, drawn locally from polygons (no font or SVG import).
  fillPolygon([[34, 80], [28, 58], [34, 38], [46, 22], [60, 16], [70, 24], [66, 38], [78, 48], [84, 66], [74, 80], [52, 84]], CREAM);
  fillPolygon([[52, 20], [58, 7], [64, 23]], CREAM);
  fillPolygon([[66, 36], [79, 46], [72, 57], [61, 48]], CREAM);
  fillPolygon([[30, 80], [82, 80], [78, 87], [34, 87]], CREAM);
  fillPolygon([[36, 42], [46, 24], [49, 46], [40, 58]], INK);
  const eye = scale([57, 31]);
  const eyeSize = Math.max(2, Math.floor(cell / 6));
  fillRect(eye[0], eye[1], eyeSize, eyeSize, INK);

  return encodePng(size, size, pixels);
}

const outputDir = join(import.meta.dir, "..", "web", "assets", "icons");
await mkdir(outputDir, { recursive: true });
for (const size of [192, 512]) {
  const path = join(outputDir, `icon-${size}.png`);
  await Bun.write(path, makeIcon(size));
  console.log(`wrote ${path}`);
}
