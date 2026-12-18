// Performance budget: the JS the home page loads at startup (the entry script plus the chunks
// it preloads) must stay under the gzip limit. Counting only the entry file would let the
// result swing with how the bundler happens to split shared code.
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const LIMIT_KB = Number(process.env['BUNDLE_LIMIT_KB'] ?? 160);
const dist = new URL('../dist/', import.meta.url);

let html = '';
try {
  html = readFileSync(new URL('index.html', dist), 'utf8');
} catch {
  // Reported below, together with an index.html that references no scripts.
}
const files = [...new Set(Array.from(html.matchAll(/assets\/([\w.-]+\.js)"/g), (m) => m[1] ?? ''))];
if (files.length === 0) {
  console.error('check-bundle-size: no startup JS in dist/index.html; run the build first');
  process.exit(1);
}

let total = 0;
for (const file of files) {
  const kb = gzipSync(readFileSync(new URL(`assets/${file}`, dist))).length / 1024;
  total += kb;
  console.log(`     ${file} ${kb.toFixed(1)} KB gzip`);
}
const ok = total <= LIMIT_KB;
console.log(
  `${ok ? 'ok  ' : 'FAIL'} startup JS ${total.toFixed(1)} KB gzip (limit ${LIMIT_KB} KB)`,
);
process.exit(ok ? 0 : 1);
