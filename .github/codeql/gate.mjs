// CodeQL gate for a repository without code scanning.
//
// Reads every SARIF file in the directory given as the first argument, prints
// each finding, and exits 1 if any finding is not listed in
// accepted-findings.json next to this script. Runs on the plain Node that
// GitHub's runners ship with; no dependencies.
//
//   node .github/codeql/gate.mjs sarif-results

import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const sarifDir = process.argv[2] ?? 'sarif-results';
const here = dirname(fileURLToPath(import.meta.url));
const { accepted } = JSON.parse(
  readFileSync(join(here, 'accepted-findings.json'), 'utf8'),
);

const sourceLines = new Map();
function lineText(file, line) {
  if (!sourceLines.has(file)) {
    sourceLines.set(
      file,
      existsSync(file) ? readFileSync(file, 'utf8').split(/\r?\n/) : [],
    );
  }
  return (sourceLines.get(file)[line - 1] ?? '').trim();
}

const files = existsSync(sarifDir)
  ? readdirSync(sarifDir).filter((f) => f.endsWith('.sarif'))
  : [];
if (files.length === 0) {
  console.log(`::error::No SARIF file in ${sarifDir}`);
  process.exit(1);
}

const used = new Set();
const rulesRun = new Set();
let open = 0;
let waved = 0;
for (const name of files) {
  const sarif = JSON.parse(readFileSync(join(sarifDir, name), 'utf8'));
  for (const run of sarif.runs ?? []) {
    for (const component of [
      run.tool?.driver,
      ...(run.tool?.extensions ?? []),
    ]) {
      for (const rule of component?.rules ?? []) rulesRun.add(rule.id);
    }
    for (const result of run.results ?? []) {
      const loc = result.locations?.[0]?.physicalLocation;
      const file = loc?.artifactLocation?.uri ?? '?';
      const line = loc?.region?.startLine ?? 0;
      const text = lineText(file, line);
      const match = accepted.findIndex(
        (a) => a.rule === result.ruleId && a.file === file && a.line === text,
      );
      const summary = `${result.ruleId} [${result.level ?? 'warning'}] ${file}:${line} ${(result.message?.text ?? '').split('\n')[0]}`;
      if (match === -1) {
        open += 1;
        console.log(`::error file=${file},line=${line}::${summary}`);
      } else {
        waved += 1;
        used.add(match);
        console.log(`accepted: ${summary}`);
      }
    }
  }
}

accepted.forEach((a, i) => {
  // Only entries for rules this run checked; the other language's job owns the rest.
  if (rulesRun.has(a.rule) && !used.has(i)) {
    console.log(
      `::warning::accepted-findings.json entry for ${a.rule} in ${a.file} matched nothing in ${files.join(', ')}; remove it if the finding is gone for good`,
    );
  }
});

console.log(
  `CodeQL findings in ${files.join(', ')}: ${open} open, ${waved} accepted`,
);
process.exit(open > 0 ? 1 : 0);
