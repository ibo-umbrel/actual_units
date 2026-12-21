// Generate the extension icons into src/icons/ without any image dependency.
// Usage: node scripts/icons.ts
// The icon is drawn from signed distance functions, supersampled, and written as RGBA PNGs:
// a blue rounded tile, four white "fit to screen" corner brackets, and a white play triangle.
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { deflateSync } from "node:zlib";

const SIZES = [16, 32, 48, 64, 128] as const;
const SUPERSAMPLE = 8;

// Brand colors from src/ui.css (--accent and --accent-strong, light theme).
const TILE_TOP: Rgb = [0x2b, 0x7b, 0xff];
const TILE_BOTTOM: Rgb = [0x08, 0x4f, 0xd0];
const GLYPH: Rgb = [0xff, 0xff, 0xff];

type Rgb = [number, number, number];
type Point = [number, number];

const outDir = resolve(import.meta.dirname, "..", "src", "icons");

// ---------- geometry (unit space: 0..1, y down) ----------

function roundedRectDistance(x: number, y: number, cx: number, cy: number, halfW: number, halfH: number, radius: number): number {
  const qx = Math.abs(x - cx) - halfW + radius;
  const qy = Math.abs(y - cy) - halfH + radius;
  const outside = Math.hypot(Math.max(qx, 0), Math.max(qy, 0));
  return outside + Math.min(Math.max(qx, qy), 0) - radius;
}

function segmentDistance(x: number, y: number, [ax, ay]: Point, [bx, by]: Point): number {
  const abx = bx - ax;
  const aby = by - ay;
  const t = Math.min(Math.max(((x - ax) * abx + (y - ay) * aby) / (abx * abx + aby * aby), 0), 1);
  return Math.hypot(x - (ax + abx * t), y - (ay + aby * t));
}

/** Signed distance to a triangle, negative inside. */
function triangleDistance(x: number, y: number, a: Point, b: Point, c: Point): number {
  const edge = Math.min(segmentDistance(x, y, a, b), segmentDistance(x, y, b, c), segmentDistance(x, y, c, a));
  const side = (p: Point, q: Point): number => (q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0]);
  const s1 = side(a, b);
  const s2 = side(b, c);
  const s3 = side(c, a);
  const inside = (s1 >= 0 && s2 >= 0 && s3 >= 0) || (s1 <= 0 && s2 <= 0 && s3 <= 0);
  return inside ? -edge : edge;
}

interface IconShape {
  tile(x: number, y: number): boolean;
  glyph(x: number, y: number): boolean;
}

/** Small sizes get thicker strokes and a bigger triangle so they stay readable at 16px. */
function shapeFor(size: number): IconShape {
  const pixel = 1 / size;
  const tileRadius = 0.22;
  const inset = size <= 16 ? 0.17 : 0.2;
  const armLength = size <= 16 ? 0.22 : 0.2;
  const stroke = Math.max(size <= 16 ? 1.6 * pixel : 1.4 * pixel, 0.075);
  const halfStroke = stroke / 2;

  // Corner brackets: each is an L made of two capsules, centered on the stroke line.
  const lo = inset + halfStroke;
  const hi = 1 - inset - halfStroke;
  const brackets: [Point, Point][] = [];
  for (const [cx, dx] of [[lo, 1], [hi, -1]] as const) {
    for (const [cy, dy] of [[lo, 1], [hi, -1]] as const) {
      brackets.push([[cx, cy], [cx + dx * armLength, cy]]);
      brackets.push([[cx, cy], [cx, cy + dy * armLength]]);
    }
  }

  // Play triangle, nudged right so it looks optically centered.
  const triangleHalf = size <= 16 ? 0.17 : 0.15;
  const shift = triangleHalf * 0.18;
  const a: Point = [0.5 - triangleHalf * 0.9 + shift, 0.5 - triangleHalf];
  const b: Point = [0.5 - triangleHalf * 0.9 + shift, 0.5 + triangleHalf];
  const c: Point = [0.5 + triangleHalf * 0.9 + shift, 0.5];

  return {
    tile: (x, y) => roundedRectDistance(x, y, 0.5, 0.5, 0.5, 0.5, tileRadius) <= 0,
    glyph: (x, y) => {
      if (triangleDistance(x, y, a, b, c) <= 0) return true;
      return brackets.some(([p, q]) => segmentDistance(x, y, p, q) <= halfStroke);
    },
  };
}

// ---------- rasterizer ----------

function mix(from: Rgb, to: Rgb, t: number): Rgb {
  return [0, 1, 2].map((i) => from[i]! + (to[i]! - from[i]!) * t) as Rgb;
}

function renderIcon(size: number): Uint8Array {
  const shape = shapeFor(size);
  const pixels = new Uint8Array(size * size * 4);
  const samples = SUPERSAMPLE * SUPERSAMPLE;

  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      let tileCoverage = 0;
      let glyphCoverage = 0;
      for (let sy = 0; sy < SUPERSAMPLE; sy++) {
        for (let sx = 0; sx < SUPERSAMPLE; sx++) {
          const x = (px + (sx + 0.5) / SUPERSAMPLE) / size;
          const y = (py + (sy + 0.5) / SUPERSAMPLE) / size;
          if (!shape.tile(x, y)) continue;
          tileCoverage++;
          if (shape.glyph(x, y)) glyphCoverage++;
        }
      }

      const offset = (py * size + px) * 4;
      if (tileCoverage === 0) continue;
      const background = mix(TILE_TOP, TILE_BOTTOM, (py + 0.5) / size);
      const color = mix(background, GLYPH, glyphCoverage / tileCoverage);
      pixels[offset] = Math.round(color[0]);
      pixels[offset + 1] = Math.round(color[1]);
      pixels[offset + 2] = Math.round(color[2]);
      pixels[offset + 3] = Math.round((tileCoverage / samples) * 255);
    }
  }
  return pixels;
}

// ---------- PNG encoder ----------

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (const byte of bytes) crc = CRC_TABLE[(crc ^ byte) & 0xff]! ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Uint8Array): Buffer {
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, crc]);
}

function encodePng(size: number, rgba: Uint8Array): Buffer {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header[8] = 8; // bit depth
  header[9] = 6; // color type: RGBA

  // Each scanline starts with filter type 0 (none).
  const raw = Buffer.alloc(size * (size * 4 + 1));
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0;
    Buffer.from(rgba.buffer, y * size * 4, size * 4).copy(raw, y * (size * 4 + 1) + 1);
  }

  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", new Uint8Array(0)),
  ]);
}

for (const size of SIZES) {
  const file = resolve(outDir, `icon${size}x${size}.png`);
  writeFileSync(file, encodePng(size, renderIcon(size)));
  console.log(`wrote ${file}`);
}
