// Shared by the build (Node) and the page (browser): number formatting,
// project facts and the contribution year. No DOM in here.

export function plural(n, one, few, many) {
  const a = Math.abs(n) % 100;
  const b = a % 10;
  if (a > 10 && a < 20) return many;
  if (b > 1 && b < 5) return few;
  if (b === 1) return one;
  return many;
}

/** 2253 → "2 253" with a no-break space. */
export const num = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

const MONTHS = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
const MONTHS_SHORT = ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];

const parse = (iso) => new Date(`${iso.slice(0, 10)}T12:00:00Z`);
export const day = (iso) => {
  const d = parse(iso);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
};
export const dayYear = (iso) => `${day(iso)} ${parse(iso).getUTCFullYear()}`;

export function ago(iso, now = Date.now()) {
  const days = Math.floor((now - new Date(iso)) / 86400000);
  if (days <= 0) return 'сегодня';
  if (days === 1) return 'вчера';
  if (days < 30) return `${days} ${plural(days, 'день', 'дня', 'дней')} назад`;
  const m = Math.floor(days / 30);
  if (m < 12) return `${m} ${plural(m, 'месяц', 'месяца', 'месяцев')} назад`;
  const y = Math.floor(days / 365);
  return `${y} ${plural(y, 'год', 'года', 'лет')} назад`;
}

/** Up to three short facts for a project card, like the profile tiles. */
export function facts(d, now) {
  if (!d) return [];
  const out = [];
  if (d.stars > 0) out.push({ star: true, label: num(d.stars), title: `${d.stars} ${plural(d.stars, 'звезда', 'звезды', 'звёзд')} на GitHub` });
  if (d.release) out.push({ label: d.release, title: 'последний релиз' });
  if (d.downloads >= 50) out.push({ label: `${num(d.downloads)} ${plural(d.downloads, 'загрузка', 'загрузки', 'загрузок')}`, title: 'загрузки файлов из всех релизов' });
  if (out.length < 3 && d.pushed) out.push({ label: `обновлён ${ago(d.pushed, now)}`, title: 'последний push' });
  return out.slice(0, 3);
}

export function totals(snap) {
  const repos = Object.values(snap.repos || {}).filter(Boolean);
  return {
    downloads: repos.reduce((s, r) => s + (r.downloads || 0), 0),
    stars: repos.reduce((s, r) => s + (r.stars || 0), 0),
    contributions: snap.calendar?.total ?? 0,
    orgs: Object.keys(snap.orgs || {}).length,
  };
}

/** Facts about the year: busiest day, streaks, active days. */
export function yearFacts(days) {
  let max = { n: 0, date: null };
  let active = 0;
  let run = 0;
  let longest = 0;
  for (const d of days) {
    if (d.n > max.n) max = d;
    if (d.n > 0) {
      active++;
      run++;
      longest = Math.max(longest, run);
    } else run = 0;
  }
  // The current streak may include today with nothing pushed yet.
  let current = 0;
  for (let i = days.length - 1; i >= 0; i--) {
    if (days[i].n > 0) current++;
    else if (i === days.length - 1) continue;
    else break;
  }
  return { max, active, longest, current };
}

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const r1 = (n) => Math.round(n * 10) / 10;

/**
 * The contribution year as a halftone: one dot per day, its size by the
 * count. Blue prints every day, pink overprints the busiest quarter, and a
 * yellow disc marks the day a project got its first commit.
 */
export function calendarSVG(days, births = []) {
  const C = 20;
  const top = 26;
  const left = 34;
  const cells = [];
  let col = 0;
  days.forEach((d, i) => {
    const row = (d.wd + 6) % 7; // Monday first
    if (i > 0 && row === 0) col++;
    cells.push({ ...d, col, row });
  });
  const cols = col + 1;
  const W = left + cols * C + 6;
  const counts = days.map((d) => d.n).filter((n) => n > 0).sort((a, b) => a - b);
  const max = counts.at(-1) || 1;
  const q3 = counts[Math.floor(counts.length * 0.75)] || max;
  const at = (c) => ({ x: left + c.col * C + C / 2, y: top + c.row * C + C / 2 });
  const rad = (n) => (n ? r1(2.6 + 6.4 * Math.sqrt(n / max)) : 1.3);

  // Month labels over the first column that starts in that month.
  let months = '';
  let last = -1;
  for (const c of cells) {
    const m = parse(c.date).getUTCMonth();
    if (c.row === 0 && m !== last && parse(c.date).getUTCDate() <= 7) {
      if (c.col < cols - 1) months += `<text x="${left + c.col * C + 2}" y="14">${MONTHS_SHORT[m]}</text>`;
      last = m;
    }
  }
  const wd = ['пн', '', 'ср', '', 'пт', '', ''].map((t, i) => (t ? `<text x="0" y="${top + i * C + C / 2 + 4}">${t}</text>` : '')).join('');

  const byDate = new Map(cells.map((c) => [c.date, c]));
  const marks = births.map((b) => ({ ...b, cell: byDate.get(b.date) })).filter((b) => b.cell);

  let zero = '';
  let blue = '';
  let pink = '';
  let hit = '';
  for (const c of cells) {
    const { x, y } = at(c);
    const rr = rad(c.n);
    const p = `M${r1(x - rr)} ${y}a${rr} ${rr} 0 1 0 ${r1(rr * 2)} 0a${rr} ${rr} 0 1 0 ${-r1(rr * 2)} 0`;
    if (!c.n) zero += p;
    else blue += p;
    if (c.n >= q3) {
      const pr = r1(rr * 0.62);
      pink += `M${r1(x + 1.6 - pr)} ${r1(y - 1.2)}a${pr} ${pr} 0 1 0 ${r1(pr * 2)} 0a${pr} ${pr} 0 1 0 ${-r1(pr * 2)} 0`;
    }
    hit += `<rect x="${x - C / 2}" y="${y - C / 2}" width="${C}" height="${C}" data-d="${c.date}" data-n="${c.n}"/>`;
  }
  const yellow = marks.map((b) => {
    const { x, y } = at(b.cell);
    return `<circle cx="${x}" cy="${y}" r="10.5"/>`;
  }).join('');

  // Labels for project births under the grid, packed into rows.
  const gridBottom = top + 7 * C;
  const rows = [];
  let labels = '';
  for (const b of [...marks].sort((a, z) => a.cell.col - z.cell.col)) {
    const { x } = at(b.cell);
    const w = b.title.length * 7.6 + 10;
    const end = b.cell.col > cols * 0.62;
    const x0 = end ? x - w : x;
    let row = 0;
    while ((rows[row] || []).some(([a, z]) => x0 < z + 8 && x0 + w > a - 8)) row++;
    (rows[row] ||= []).push([x0, x0 + w]);
    const ly = gridBottom + 22 + row * 19;
    labels += `<path d="M${x} ${at(b.cell).y + 11}V${ly - 4}"/>`
      + `<text x="${end ? x - 5 : x + 5}" y="${ly}" text-anchor="${end ? 'end' : 'start'}" data-d="${b.date}">${esc(b.title)}</text>`;
  }
  const H = gridBottom + 14 + rows.length * 19 + 8;

  return `<svg class="cal" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Контрибуции на GitHub за год: ${days.reduce((s, d) => s + d.n, 0)}">
<g class="cal-txt">${months}${wd}</g>
<g class="cal-zero"><path d="${zero}"/></g>
<g class="ink" style="--i:var(--yellow);--ox:.6px;--oy:-.4px;--kx:.5;--ky:-.9"><g class="cal-birth">${yellow}</g></g>
<g class="ink" style="--i:var(--blue);--ox:-.5px;--oy:.4px;--kx:1;--ky:.6"><path d="${blue}"/></g>
<g class="ink" style="--i:var(--pink);--ox:.8px;--oy:-.3px;--kx:-.8;--ky:-1"><path d="${pink}"/></g>
<g class="cal-lab">${labels}</g>
<g class="cal-hit">${hit}</g>
</svg>`;
}
