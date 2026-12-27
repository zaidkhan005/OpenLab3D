// Bundle-size budget and licence-notice gate (backlog B-20).
// Run after `npm run build` (which also runs scripts/build-notices.mjs).
// Prints every chunk and fails with exit code 1 when a budget is exceeded or
// a notice is missing. Budgets are limits checked in CI; they are not speed
// or memory measurements.

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const root = process.cwd();
const dist = path.join(root, 'dist');
const assets = path.join(dist, 'assets');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));

// Budgets, in bytes (gzip = zlib level 9 of the built file).
const BUDGET = {
  entryJsGzip: 300 * 1024, // JS loaded on first paint (the entry script in index.html)
  anyFileRaw: 6 * 1024 * 1024, // largest single file in dist/assets
  totalDistRaw: 9 * 1024 * 1024, // everything in dist/
  totalJsGzip: 2.5 * 1024 * 1024, // all JavaScript, compressed
};

function fail(messages) {
  console.error('dist check FAILED:');
  for (const m of messages) console.error(`  - ${m}`);
  process.exit(1);
}

const problems = [];
if (!fs.existsSync(path.join(dist, 'index.html'))) problems.push('dist/index.html is missing');
if (!fs.existsSync(assets)) problems.push('dist/assets is missing');
if (problems.length > 0) fail(problems);

const indexHtml = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
const entryMatch = indexHtml.match(/<script[^>]+src="\.?\/?assets\/([^"]+\.js)"/);
if (!entryMatch) fail(['dist/index.html does not reference an entry script in assets/']);
const entryName = entryMatch[1];

function walk(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

const files = walk(assets).map((full) => {
  const data = fs.readFileSync(full);
  const name = path.basename(full);
  return {
    name,
    raw: data.length,
    gzip: /\.(js|css|html|svg|json|txt)$/.test(name) ? zlib.gzipSync(data, { level: 9 }).length : null,
  };
});
files.sort((a, b) => (b.gzip ?? b.raw) - (a.gzip ?? a.raw));

const jsFiles = files.filter((f) => f.name.endsWith('.js'));
const entry = files.find((f) => f.name === entryName);
const totalDistRaw = walk(dist).reduce((sum, f) => sum + fs.statSync(f).size, 0);
const totalJsGzip = jsFiles.reduce((sum, f) => sum + (f.gzip ?? 0), 0);

const fmt = (n) => `${(n / 1024).toFixed(1)} KB`;
console.log('Largest built files (raw / gzip):');
for (const f of files.slice(0, 8)) console.log(`  ${f.name.padEnd(40)} ${fmt(f.raw).padStart(10)} / ${f.gzip === null ? '—' : fmt(f.gzip).padStart(10)}`);
console.log(`Entry script: ${entryName} — ${fmt(entry.raw)} raw, ${fmt(entry.gzip)} gzip (budget ${fmt(BUDGET.entryJsGzip)} gzip)`);
console.log(`All JavaScript: ${fmt(totalJsGzip)} gzip (budget ${fmt(BUDGET.totalJsGzip)} gzip)`);
console.log(`dist/ total: ${fmt(totalDistRaw)} raw (budget ${fmt(BUDGET.totalDistRaw)} raw)`);

if (entry.gzip > BUDGET.entryJsGzip) problems.push(`entry script gzip ${fmt(entry.gzip)} exceeds budget ${fmt(BUDGET.entryJsGzip)}`);
for (const f of files) {
  if (f.raw > BUDGET.anyFileRaw) problems.push(`${f.name} raw ${fmt(f.raw)} exceeds budget ${fmt(BUDGET.anyFileRaw)}`);
}
if (totalJsGzip > BUDGET.totalJsGzip) problems.push(`all JavaScript gzip ${fmt(totalJsGzip)} exceeds budget ${fmt(BUDGET.totalJsGzip)}`);
if (totalDistRaw > BUDGET.totalDistRaw) problems.push(`dist/ total ${fmt(totalDistRaw)} exceeds budget ${fmt(BUDGET.totalDistRaw)}`);

// Licence notices: every runtime dependency needs a notice with its version and licence.
const noticesFile = path.join(dist, 'THIRD-PARTY-NOTICES.txt');
const noticesJson = path.join(dist, 'third-party-notices.json');
if (!fs.existsSync(noticesFile)) {
  problems.push('dist/THIRD-PARTY-NOTICES.txt is missing (run scripts/build-notices.mjs)');
} else {
  const notices = fs.readFileSync(noticesFile, 'utf8');
  if (!notices.includes(`OpenLab 3D ${pkg.version}`)) problems.push('THIRD-PARTY-NOTICES.txt does not name the app version');
  for (const name of Object.keys(pkg.dependencies ?? {})) {
    const metaFile = path.join(root, 'node_modules', ...name.split('/'), 'package.json');
    const meta = JSON.parse(fs.readFileSync(metaFile, 'utf8'));
    if (!notices.includes(`=== ${name} ${meta.version} ===`)) problems.push(`THIRD-PARTY-NOTICES.txt has no entry for ${name} ${meta.version}`);
    if (!meta.license) problems.push(`${name} declares no licence in package.json`);
  }
}
if (!fs.existsSync(noticesJson)) problems.push('dist/third-party-notices.json is missing');
else {
  const listed = JSON.parse(fs.readFileSync(noticesJson, 'utf8')).dependencies ?? [];
  const listedNames = listed.map((d) => d.name).sort().join(',');
  const expected = Object.keys(pkg.dependencies ?? {}).sort().join(',');
  if (listedNames !== expected) problems.push('third-party-notices.json does not list every runtime dependency');
  for (const d of listed) if (!d.licence) problems.push(`${d.name} has no declared licence`);
}

if (problems.length > 0) fail(problems);
console.log('dist check passed: bundle budgets and licence notices are within limits.');
