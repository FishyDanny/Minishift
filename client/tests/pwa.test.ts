import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * The install icons (#6): the files the web app manifest will point at. They
 * are binaries made by scripts/make-pwa-icons.mjs, so the checks read their
 * PNG headers rather than trusting the file names.
 */

const clientDir = join(dirname(fileURLToPath(import.meta.url)), '..');

/** Width and height from a PNG's header, or null if it is not a PNG. */
function pngSize(file: string): { width: number; height: number } | null {
  const bytes = readFileSync(file);
  const signature = Buffer.from([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
  ]);
  if (!bytes.subarray(0, 8).equals(signature)) return null;
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

describe('install icons', () => {
  it.each([
    ['icon-192.png', 192],
    ['icon-512.png', 512],
    ['icon-maskable-512.png', 512],
    // iOS asks for a 180 pixel touch icon.
    ['apple-touch-icon.png', 180],
  ])('%s is a %d pixel square PNG', (name, size) => {
    const file = join(clientDir, 'public', 'icons', name);
    expect(existsSync(file)).toBe(true);
    expect(pngSize(file)).toEqual({ width: size, height: size });
  });
});
