import { readFile, readdir, stat } from 'node:fs/promises';
import path from 'node:path';

interface Finding {
  file: string;
  rule: string;
}

const bannedCopy = [
  "here's the kicker",
  'the best part?',
  "but here's the thing",
  'revolutionize',
  'supercharge',
  'seamless',
  'effortless',
  'next-generation',
  'powered by ai',
  'unlock the power of',
  "in today's fast-paced world",
];

const bannedPatterns: readonly [string, RegExp][] = [
  [
    'purple-to-blue gradient',
    /(?:from-(?:purple|violet|indigo).{0,120}to-(?:blue|indigo|violet)|#[4-8][0-9a-f]{4}.{0,120}#[2-6][0-9a-f]{4})/i,
  ],
  ['glassmorphism blur', /backdrop-filter\s*:\s*blur/i],
  ['gradient heading text', /background-clip\s*:\s*text/i],
  ['generator metadata', /<meta[^>]+name=["']generator["']/i],
  ['console logging', /\bconsole\.(?:log|debug)\s*\(/],
  ['heading emoji', /<h[12][^>]*>[^<]*(?:✨|🚀|⚡|💫)/u],
];

async function walk(directory: string): Promise<string[]> {
  try {
    const entries = await readdir(directory, { withFileTypes: true });
    const nested = await Promise.all(
      entries.map((entry) => {
        const entryPath = path.join(directory, entry.name);
        return entry.isDirectory()
          ? walk(entryPath)
          : Promise.resolve([entryPath]);
      }),
    );
    return nested.flat();
  } catch {
    return [];
  }
}

const requestedRoots = process.argv.slice(2);
const roots =
  requestedRoots.length > 0
    ? requestedRoots
    : ['src', 'public', 'dist', 'index.html'];
const candidates: string[] = [];

for (const root of roots) {
  try {
    const rootStat = await stat(root);
    candidates.push(...(rootStat.isDirectory() ? await walk(root) : [root]));
  } catch {
    // A missing optional build directory is ignored; the build command creates it before release checks.
  }
}

const findings: Finding[] = [];
for (const file of candidates) {
  const normalised = file.replaceAll('\\', '/');
  if (/\.(?:png|jpg|jpeg|gif|ico|woff2?)$/i.test(file)) continue;
  if (/\.(?:map)$/i.test(file))
    findings.push({ file: normalised, rule: 'production source map' });
  if (
    /(?:^|\/)(?:AGENTS|CLAUDE)\.md$/i.test(normalised) ||
    /\.cursorrules$/i.test(normalised)
  ) {
    findings.push({ file: normalised, rule: 'served agent instruction file' });
  }

  const isBundledJavaScript = /^dist\/assets\/.*\.js$/i.test(normalised);
  if (isBundledJavaScript) continue;

  const source = await readFile(file, 'utf8');
  const lowerSource = source.toLowerCase();
  for (const phrase of bannedCopy) {
    if (lowerSource.includes(phrase))
      findings.push({ file: normalised, rule: `banned copy: ${phrase}` });
  }
  for (const [rule, pattern] of bannedPatterns) {
    if (pattern.test(source)) findings.push({ file: normalised, rule });
  }
}

if (findings.length > 0) {
  process.stderr.write(
    `${findings.map((finding) => `${finding.file}: ${finding.rule}`).join('\n')}\n`,
  );
  process.exitCode = 1;
} else {
  process.stdout.write(
    `Anti-generic check passed for ${candidates.length} files.\n`,
  );
}
