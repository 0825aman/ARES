#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();
const args = process.argv.slice(2);
const defaultTargets = ['src/components', 'src/app'];
const targets = args.length > 0 ? args : defaultTargets;

const EXTENSIONS = new Set(['.ts', '.tsx', '.css']);

const FORBIDDEN_PATTERNS = [
  {
    name: 'raw-bw-utility',
    regex: /\b(?:bg|text|border|ring|from|via|to|fill|stroke|divide|outline)-(?:white|black)(?:\/[0-9]{1,3})?\b/g,
  },
  {
    name: 'raw-palette-utility',
    regex: /\b(?:bg|text|border|ring|from|via|to|fill|stroke|divide|shadow|decoration|accent|caret|outline)-(?:slate|gray|zinc|neutral|stone|red|rose|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink)(?:-[0-9]{2,3})?(?:\/[0-9]{1,3})?\b/g,
  },
  {
    name: 'hex-literal',
    regex: /#[0-9a-fA-F]{3,8}\b/g,
  },
  {
    name: 'raw-rgb-or-hsl-call',
    regex: /\b(?:rgba?|hsla?)\((?!\s*var\(--)/g,
  },
];

function collectFiles(entryPath, out = []) {
  const abs = path.resolve(rootDir, entryPath);
  if (!fs.existsSync(abs)) {
    return out;
  }
  const stat = fs.statSync(abs);
  if (stat.isFile()) {
    if (EXTENSIONS.has(path.extname(abs))) {
      out.push(abs);
    }
    return out;
  }
  for (const name of fs.readdirSync(abs)) {
    if (name === 'node_modules' || name === '.next') continue;
    collectFiles(path.join(entryPath, name), out);
  }
  return out;
}

const files = targets.flatMap((t) => collectFiles(t));
const violations = [];

for (const file of files) {
  const content = fs.readFileSync(file, 'utf8');
  const lines = content.split(/\r?\n/);

  lines.forEach((line, idx) => {
    for (const { name, regex } of FORBIDDEN_PATTERNS) {
      regex.lastIndex = 0;
      let match;
      while ((match = regex.exec(line)) !== null) {
        violations.push({
          file: path.relative(rootDir, file),
          line: idx + 1,
          rule: name,
          token: match[0],
        });
      }
    }
  });
}

if (violations.length > 0) {
  const grouped = new Map();
  for (const v of violations) {
    if (!grouped.has(v.file)) grouped.set(v.file, []);
    grouped.get(v.file).push(v);
  }
  console.error(
    `check:colors failed: found ${violations.length} hardcoded color violation(s) across ${grouped.size} file(s):`
  );
  for (const [file, items] of grouped.entries()) {
    const sample = items
      .slice(0, 5)
      .map((i) => `L${i.line}:${i.token}`)
      .join(', ');
    const more = items.length > 5 ? ` (+${items.length - 5} more)` : '';
    console.error(`  - ${file} (${items.length}): ${sample}${more}`);
  }
  process.exit(1);
}

console.log(`check:colors passed: 0 violations across ${files.length} file(s).`);
