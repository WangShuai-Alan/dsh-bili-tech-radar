// Read-only helper for inspecting the packaged DSH installation through Electron's ASAR-aware fs.
const fs = require('node:fs');
const path = require('node:path');

const needle = process.argv[2] || '';
const packageFilter = process.argv[3] ? new RegExp(process.argv[3], 'i') : /.*/;
const fileFilter = process.argv[4] ? new RegExp(process.argv[4], 'i') : /\.(?:js|mjs|cjs|ts|tsx|md)$/;
const rowLimit = Number(process.argv[5] || 80);
const packagesRoot = path.resolve(process.env.DSH_INSTALL_DIR, '..', '..', '@deepseek-ai');
const hits = [];

function visit(dir, file, context) {
  if (hits.length >= rowLimit) return;
  let stat;
  try { stat = fs.statSync(file); } catch { return; }
  if (!stat.isFile() || stat.size > 1400000 || !fileFilter.test(file)) return;
  let text;
  try { text = fs.readFileSync(file, 'utf8'); } catch { return; }
  const lines = text.split(/\r?\n/);
  for (let i = 0; i < lines.length && hits.length < rowLimit; i++) {
    if (!lines[i].includes(needle)) continue;
    hits.push({ package: context.pkg, file: path.relative(packagesRoot, file), line: i + 1, text: lines[i].trim().slice(0, 240) });
  }
}

function walk(dir, context) {
  if (hits.length >= rowLimit) return;
  let entries;
  try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
  for (const entry of entries) {
    if (hits.length >= rowLimit) break;
    if (['node_modules', '.git', 'dist', 'coverage'].includes(entry.name)) continue;
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(p, context);
    else visit(dir, p, context);
  }
}

for (const pkg of fs.readdirSync(packagesRoot).filter((name) => packageFilter.test(name)).sort()) {
  const packageDir = path.join(packagesRoot, pkg);
  if (!fs.statSync(packageDir).isDirectory()) continue;
  for (const sub of ['src', 'lib', 'README.md', 'README.zh.md']) {
    const p = path.join(packageDir, sub);
    if (!fs.existsSync(p)) continue;
    if (fs.statSync(p).isDirectory()) walk(p, { pkg });
    else visit(packageDir, p, { pkg });
  }
}

for (const hit of hits) {
  console.log(`${hit.package} | ${hit.file}:${hit.line} | ${hit.text}`);
}
console.log(`-- ${hits.length} hit(s); limit ${rowLimit}; needle: ${JSON.stringify(needle)}`);
