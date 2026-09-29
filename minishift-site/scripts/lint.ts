import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';

const SOURCE_ROOTS = ['src', 'scripts'];
const TYPESCRIPT_EXTENSIONS = new Set(['.ts', '.tsx']);
const explicitAny = new RegExp(String.raw`\bas\s+any\b|:\s*any\b|<${'an'}y>`);
const consoleLogging = /\bconsole\.(?:log|debug)\s*\(/;

async function collectFiles(directory: string): Promise<string[]> {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = await Promise.all(
    entries.map(async (entry) => {
      const entryPath = path.join(directory, entry.name);
      if (entry.isDirectory()) return collectFiles(entryPath);
      return TYPESCRIPT_EXTENSIONS.has(path.extname(entry.name))
        ? [entryPath]
        : [];
    }),
  );
  return files.flat();
}

const files = (await Promise.all(SOURCE_ROOTS.map(collectFiles))).flat();
const failures: string[] = [];

for (const file of files) {
  const source = await readFile(file, 'utf8');
  if (explicitAny.test(source))
    failures.push(`${file}: explicit any is not allowed`);
  if (consoleLogging.test(source))
    failures.push(`${file}: console logging is not allowed`);
}

if (failures.length > 0) {
  process.stderr.write(`${failures.join('\n')}\n`);
  process.exitCode = 1;
} else {
  process.stdout.write(`Lint passed for ${files.length} TypeScript files.\n`);
}
