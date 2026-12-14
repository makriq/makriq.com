// node build.mjs → dist/
// One HTML page with inline CSS, plain ES modules, fonts and icons.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { page } from './src/page.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const src = (...p) => path.join(here, 'src', ...p);
const OUT = path.join(here, 'dist');
const read = (p) => fs.readFileSync(p, 'utf8');

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(path.join(OUT, 'js'), { recursive: true });
fs.mkdirSync(path.join(OUT, 'fonts'), { recursive: true });

// Speckle tiles, one per paper colour, the same recipe as the profile images.
function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}
function speckle(color, seed = 7) {
  const rand = rng(seed * 7919 + 17);
  const S = 260;
  const r = (n) => Math.round(n * 100) / 100;
  let d = '';
  for (let i = 0; i < 150; i++) {
    const x = r(rand() * S);
    const y = r(rand() * S);
    const rr = r(0.5 + rand() * rand() * 1.4);
    d += `M${r(x - rr)} ${y}a${rr} ${rr} 0 1 0 ${r(rr * 2)} 0a${rr} ${rr} 0 1 0 ${-r(rr * 2)} 0`;
  }
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${S}' height='${S}'><path d='${d}' fill='${color}'/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

const css = `:root{--speckle-light:${speckle('#F4F0E8')};--speckle-dark:${speckle('#17181B')}}\n${read(src('style.css'))}`;
const snap = JSON.parse(read(src('data', 'snapshot.json')));
const repos = JSON.parse(read(src('data', 'repos.json')));
const now = Date.parse(snap.at) || Date.now();

fs.writeFileSync(path.join(OUT, 'index.html'), page({ snap, repos, css, now }));
for (const f of fs.readdirSync(src('js'))) fs.copyFileSync(src('js', f), path.join(OUT, 'js', f));

const font = (pkg, file, name) => fs.copyFileSync(path.join(here, 'node_modules', '@fontsource-variable', pkg, 'files', file), path.join(OUT, 'fonts', name));
font('unbounded', 'unbounded-latin-wght-normal.woff2', 'unbounded-latin.woff2');
font('unbounded', 'unbounded-cyrillic-wght-normal.woff2', 'unbounded-cyrillic.woff2');
font('onest', 'onest-latin-wght-normal.woff2', 'onest-latin.woff2');
font('onest', 'onest-cyrillic-wght-normal.woff2', 'onest-cyrillic.woff2');

for (const f of fs.readdirSync(path.join(here, 'static'))) fs.copyFileSync(path.join(here, 'static', f), path.join(OUT, f));

const size = (p) => fs.statSync(path.join(OUT, p)).size;
console.log(`dist/index.html ${(size('index.html') / 1024).toFixed(1)} KB`);
