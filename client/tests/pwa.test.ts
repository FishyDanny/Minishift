import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * The installable web app (#6): the manifest a browser reads to offer
 * "Install", the icons it points at, and the page and nginx rules that serve
 * them. These are files, not code, so the checks read the files themselves.
 */

const clientDir = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (relative: string): string =>
  readFileSync(join(clientDir, relative), 'utf8');

interface ManifestIcon {
  src: string;
  sizes: string;
  type: string;
  purpose?: string;
}

interface Manifest {
  id: string;
  name: string;
  short_name: string;
  start_url: string;
  scope: string;
  display: string;
  background_color: string;
  theme_color: string;
  icons: ManifestIcon[];
}

const manifest = JSON.parse(read('public/manifest.webmanifest')) as Manifest;

/** Width and height from a PNG's header, or null if it is not a PNG. */
function pngSize(file: string): { width: number; height: number } | null {
  const bytes = readFileSync(file);
  const signature = Buffer.from([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
  ]);
  if (!bytes.subarray(0, 8).equals(signature)) return null;
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

/** Every file under a folder, as paths relative to it. */
function filesUnder(folder: string, prefix = ''): string[] {
  return readdirSync(folder).flatMap((name) => {
    const full = join(folder, name);
    return statSync(full).isDirectory()
      ? filesUnder(full, `${prefix}${name}/`)
      : [`${prefix}${name}`];
  });
}

describe('web app manifest', () => {
  it('has what a browser needs to offer Install', () => {
    expect(manifest.name).toBe('Minishift');
    expect(manifest.short_name).toBe('Minishift');
    expect(manifest.display).toBe('standalone');
    expect(manifest.id).toBe('/');
    expect(manifest.scope).toBe('/');
    // Inside the scope, and a route that sends someone signed out to sign in.
    expect(manifest.start_url).toBe('/dashboard');
    expect(manifest.start_url.startsWith(manifest.scope)).toBe(true);
  });

  it('uses the same theme colour as the page, and the paper background', () => {
    const html = read('index.html');
    expect(html).toContain(
      `<meta name="theme-color" content="${manifest.theme_color}" />`,
    );
    expect(manifest.theme_color).toBe('#155e63');
    expect(manifest.background_color).toBe('#f7f5f0');
  });

  it('lists a 192 and a 512 icon, plus a maskable one, and each file is that size', () => {
    const find = (size: string, purpose: string) =>
      manifest.icons.find(
        (i) => i.sizes === size && (i.purpose ?? 'any') === purpose,
      );
    expect(find('192x192', 'any')).toBeDefined();
    expect(find('512x512', 'any')).toBeDefined();
    expect(find('512x512', 'maskable')).toBeDefined();
    for (const icon of manifest.icons) {
      expect(icon.type).toBe('image/png');
      const file = join(clientDir, 'public', icon.src);
      expect(existsSync(file)).toBe(true);
      const [width, height] = icon.sizes.split('x').map(Number);
      expect(pngSize(file)).toEqual({ width, height });
    }
  });

  it('has an apple-touch-icon of 180 pixels, which iOS asks for', () => {
    expect(
      pngSize(join(clientDir, 'public/icons/apple-touch-icon.png')),
    ).toEqual({
      width: 180,
      height: 180,
    });
  });
});

describe('the page and nginx', () => {
  it('links the manifest and the touch icon from index.html', () => {
    const html = read('index.html');
    expect(html).toContain(
      '<link rel="manifest" href="/manifest.webmanifest" />',
    );
    expect(html).toContain(
      '<link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" />',
    );
  });

  it('serves the manifest with its own type and never from a cache, and icons for a week', () => {
    const conf = read('nginx.conf');
    const manifestBlock = /location = \/manifest\.webmanifest \{([^}]*)\}/.exec(
      conf,
    );
    expect(manifestBlock).not.toBeNull();
    expect(manifestBlock?.[1]).toContain('application/manifest+json');
    expect(manifestBlock?.[1]).toContain('Cache-Control "no-cache"');
    const iconBlock = /location \^~ \/icons\/ \{([^}]*)\}/.exec(conf);
    expect(iconBlock).not.toBeNull();
    expect(iconBlock?.[1]).toContain('expires 7d');
    expect(iconBlock?.[1]).not.toContain('immutable');
  });
});

describe('no service worker', () => {
  // A decision, written down as a test so changing it is deliberate: the app
  // shell is served no-cache so a new build reaches people at once, and a
  // worker that cached it would serve a stale build after a rebuild on the Pi.
  // Roster data is personal and must never be served stale either.
  it('ships no worker script and registers none', () => {
    expect(existsSync(join(clientDir, 'public/sw.js'))).toBe(false);
    expect(read('index.html')).not.toMatch(/serviceWorker/);
    const registers = filesUnder(join(clientDir, 'src'))
      .filter((f) => /\.(ts|tsx)$/.test(f) && !f.endsWith('.test.ts'))
      .filter((f) => /serviceWorker\.register/.test(read(`src/${f}`)));
    expect(registers).toEqual([]);
  });
});
