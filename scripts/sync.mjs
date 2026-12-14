// node scripts/sync.mjs
// Refreshes what the build bakes into the page: repo descriptions, creation
// dates and languages (src/data/repos.json) and the last stats snapshot from
// the profile repo (src/data/snapshot.json). The live site asks /api/stats
// for fresh numbers anyway; these files are the fallback and the first paint.
import fs from 'node:fs';
import { execSync } from 'node:child_process';
import { PROJECTS } from '../src/content.mjs';

const token = process.env.GITHUB_TOKEN || execSync('gh auth token').toString().trim();
const api = async (p) => {
  const res = await fetch(`https://api.github.com/${p}`, {
    headers: { authorization: `Bearer ${token}`, accept: 'application/vnd.github+json', 'user-agent': 'makriq.com-sync' },
  });
  if (!res.ok) throw new Error(`${res.status} ${p}`);
  return res.json();
};

const out = {};
for (const [key, p] of Object.entries(PROJECTS)) {
  const [info, langs] = await Promise.all([api(`repos/${p.repo}`), api(`repos/${p.repo}/languages`)]);
  const total = Object.values(langs).reduce((a, b) => a + b, 0) || 1;
  out[key] = {
    created: info.created_at,
    languages: Object.entries(langs)
      .map(([name, bytes]) => ({ name, share: Math.round((bytes / total) * 1000) / 1000 }))
      .filter((l) => l.share >= 0.02)
      .slice(0, 4),
  };
  console.log(key, out[key].created.slice(0, 10), out[key].languages.map((l) => l.name).join(' '));
}
fs.writeFileSync('src/data/repos.json', `${JSON.stringify(out, null, 1)}\n`);

const snap = await fetch('https://raw.githubusercontent.com/makriq/makriq/main/render/snapshot.json');
if (snap.ok) fs.writeFileSync('src/data/snapshot.json', await snap.text());
console.log('snapshot', snap.status);
