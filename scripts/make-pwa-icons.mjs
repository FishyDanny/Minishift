// Draws the app icons the web app manifest points at, from the brand mark
// (the two bars in client/src/components/ui/icons.ts) and the design tokens in
// client/src/theme/colors.ts, with no dependencies: it writes PNG files
// itself. Kept as a script, like make-og-image.py, so the icons can be
// regenerated when the brand changes instead of being binaries nobody dares
// touch. Run from the repo root: node scripts/make-pwa-icons.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateSync } from 'node:zlib';

const OUT = join(
  dirname(fileURLToPath(import.meta.url)),
  '..',
  'client',
  'public',
  'icons',
);

// eucalypt behind paper-coloured bars, matching theme-color in index.html
const BACKGROUND = [0x15, 0x5e, 0x63];
const MARK = [0xf7, 0xf5, 0xf0];

// The brand mark on its 24 x 24 grid: x, y, width, height, corner radius.
const BARS = [
  [4, 6, 16, 3.4, 1],
  [4, 13, 10, 3.4, 1],
];
const MARK_WIDTH = 16;
const MARK_CENTRE = { x: 12, y: 11.2 };

const ICONS = [
  // "any" icons: the mark takes a little over half the width.
  { name: 'icon-192.png', size: 192, markShare: 0.58 },
  { name: 'icon-512.png', size: 512, markShare: 0.58 },
  // Maskable icons are cropped to a circle by some launchers; everything
  // that matters must sit inside the central 80%, so the mark is smaller.
  { name: 'icon-maskable-512.png', size: 512, markShare: 0.44 },
  // iOS rounds the corners itself and wants a full-bleed square.
  { name: 'apple-touch-icon.png', size: 180, markShare: 0.58 },
];

const SAMPLES = 4;

/** Is the point inside a rounded rectangle? */
function inside(px, py, [x, y, w, h, r]) {
  if (px < x || px > x + w || py < y || py > y + h) return false;
  const cx = Math.min(Math.max(px, x + r), x + w - r);
  const cy = Math.min(Math.max(py, y + r), y + h - r);
  return (px - cx) ** 2 + (py - cy) ** 2 <= r * r;
}

/** RGB pixels for one icon, with the edges smoothed by supersampling. */
function render(size, markShare) {
  const scale = (markShare * size) / MARK_WIDTH;
  const pixels = Buffer.alloc(size * size * 3);
  for (let py = 0; py < size; py += 1) {
    for (let px = 0; px < size; px += 1) {
      let covered = 0;
      for (let sy = 0; sy < SAMPLES; sy += 1) {
        for (let sx = 0; sx < SAMPLES; sx += 1) {
          // Back to the 24-unit grid, with the mark centred on the icon.
          const gx =
            (px + (sx + 0.5) / SAMPLES - size / 2) / scale + MARK_CENTRE.x;
          const gy =
            (py + (sy + 0.5) / SAMPLES - size / 2) / scale + MARK_CENTRE.y;
          if (BARS.some((bar) => inside(gx, gy, bar))) covered += 1;
        }
      }
      const t = covered / (SAMPLES * SAMPLES);
      const at = (py * size + px) * 3;
      for (let c = 0; c < 3; c += 1) {
        pixels[at + c] = Math.round(BACKGROUND[c] * (1 - t) + MARK[c] * t);
      }
    }
  }
  return pixels;
}

const CRC_TABLE = Array.from({ length: 256 }, (_v, n) => {
  let c = n;
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, crc]);
}

/** A PNG file for square 8-bit RGB pixels. */
function png(size, pixels) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header[8] = 8; // bit depth
  header[9] = 2; // colour type: truecolour
  const stride = size * 3;
  const raw = Buffer.alloc((stride + 1) * size);
  for (let row = 0; row < size; row += 1) {
    // Filter type 0 (none) at the start of every scanline.
    pixels.copy(raw, row * (stride + 1) + 1, row * stride, (row + 1) * stride);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

mkdirSync(OUT, { recursive: true });
for (const { name, size, markShare } of ICONS) {
  const file = join(OUT, name);
  writeFileSync(file, png(size, render(size, markShare)));
  console.log(`wrote ${file}`);
}
