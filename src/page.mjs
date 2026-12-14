// The whole page as one HTML string. Numbers come from the snapshot baked in
// at build time; the page asks /api/stats for fresher ones after load.
import { SITE, PROFILE, PROJECTS, ORGS, INK } from './content.mjs';
import { projectArt, orgArt, layer } from './art.mjs';
import { facts, totals, yearFacts, calendarSVG, num, plural, day, dayYear } from './js/data.js';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const ARROW = '<svg class="arr" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 9 9 3M4 3h5v5"/></svg>';
const STAR = '<svg class="star" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.6l3.1 7 7.6.7-5.8 5 1.8 7.5L12 17.8l-6.7 4 1.8-7.5-5.8-5 7.6-.7z"/></svg>';

export const factsHTML = (list) => list.map((f) => `<li title="${esc(f.title)}">${f.star ? STAR : ''}${esc(f.label)}</li>`).join('');

function langs(list, [A, B]) {
  if (!list?.length) return '';
  const tone = [A, B, 'mix', 'grey'];
  const bar = list.map((l, i) => `<span style="flex:${l.share};--i:var(--${tone[i] === 'mix' ? A : tone[i]})" class="${tone[i] === 'mix' ? 'mix' : ''}"></span>`).join('');
  const names = list.map((l) => `<li>${esc(l.name)} <span>${Math.max(1, Math.round(l.share * 100))}%</span></li>`).join('');
  return `<div class="langs"><div class="langs-bar" aria-hidden="true">${bar}</div><ul>${names}</ul></div>`;
}

function card(key, p, d, meta, now) {
  const [A, B] = p.inks;
  const org = p.repo.split('/')[0];
  const url = `https://github.com/${p.repo}`;
  return `<article class="card span-${p.span}" style="--a:var(--${A});--b:var(--${B})" data-key="${key}" data-art="${p.art}">
  <div class="card-art">${projectArt(key, p)}</div>
  <div class="card-head">
    <p class="meta">${esc(org)} · ${esc(p.kind)}</p>
    <h3><a href="${url}" rel="noopener">${esc(p.title)}</a></h3>
  </div>
  <p class="line">${esc(p.line)}</p>
  <div class="card-foot">
    <ul class="facts" data-facts="${key}">${factsHTML(facts(d, now))}</ul>
    ${langs(meta?.languages, p.inks)}
    <p class="since">Первый коммит ${dayYear(meta?.created ?? d?.pushed ?? new Date().toISOString())}</p>
  </div>
  <p class="hint"><span class="hint-dot"></span>${esc(p.hint)}</p>
</article>`;
}

// Blocks print the same on both papers: coloured stock, one ink on top.
const ON = { blue: '#F7F3EA', red: '#FFF6EE', teal: '#F3F1EA', grey: '#1E1C1A' };

function orgBlock(org, o, count) {
  const [stock, ink] = o.inks;
  return `<a class="org org-${o.motif}" href="https://github.com/${org}" rel="noopener" style="--stock:${INK[stock].hex};--on:${ON[stock]};--oink:${stock === 'grey' ? '#6F6A63' : INK[ink].hex}">
  ${orgArt(org, o)}
  <span class="org-name">${esc(org)}</span>
  <span class="org-word">${esc(o.word)}</span>
  <span class="org-line">${esc(o.short)}${count ? ` · <span data-org="${org}">${count}</span>&nbsp;${plural(count, 'репозиторий', 'репозитория', 'репозиториев')}` : ''}</span>
  ${ARROW}
</a>`;
}

const NUMBERS = [
  { key: 'downloads', inks: ['blue', 'pink'], words: ['загрузка релизов', 'загрузки релизов', 'загрузок релизов'] },
  { key: 'stars', inks: ['red', 'yellow'], words: ['звезда на GitHub', 'звезды на GitHub', 'звёзд на GitHub'] },
  { key: 'contributions', inks: ['teal', 'sunflower'], words: ['контрибуция за год', 'контрибуции за год', 'контрибуций за год'] },
  { key: 'projects', inks: ['violet', 'aqua'], words: ['проект в работе', 'проекта в работе', 'проектов в работе'] },
];

function numbers(t) {
  return NUMBERS.map((n, i) => {
    const v = t[n.key];
    const [A, B] = n.inks;
    return `<li style="--a:var(--${A});--b:var(--${B})">
    <span class="big" data-count="${n.key}" data-value="${v}">
      ${layer(B, num(v), `n${i}b`, 'b', 'big-b', 'span')}
      ${layer(A, num(v), `n${i}a`, 'a', 'big-a', 'span')}
    </span>
    <span class="num-label" data-words="${n.words.join('|')}">${plural(v, ...n.words)}</span>
  </li>`;
  }).join('');
}

function yearText(days) {
  const f = yearFacts(days);
  const parts = [
    `Активных дней: <b>${f.active}</b> из ${days.length}.`,
    f.max.date ? `Самый плотный день: <b>${day(f.max.date)}</b>, ${f.max.n}&nbsp;${plural(f.max.n, 'контрибуция', 'контрибуции', 'контрибуций')}.` : '',
    `Самая длинная серия: <b>${f.longest}</b>&nbsp;${plural(f.longest, 'день', 'дня', 'дней')} подряд.`,
  ];
  return parts.filter(Boolean).join(' ');
}

export function page({ snap, repos, css, now }) {
  const t = { ...totals(snap), projects: Object.keys(PROJECTS).length };
  const births = Object.entries(PROJECTS).map(([key, p]) => ({ key, title: p.title, date: repos[key]?.created?.slice(0, 10) })).filter((b) => b.date);
  const days = snap.calendar?.days ?? [];
  const usedInks = [...new Set([...PROFILE.inks, ...Object.values(PROJECTS).flatMap((p) => p.inks), ...Object.values(ORGS).flatMap((o) => o.inks)])];
  const desc = `${PROFILE.kicker}. ${PROFILE.sub}`;
  const boot = { snap, births, repos };

  return `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>makriq</title>
<meta name="description" content="${esc(desc)}">
<meta name="color-scheme" content="light dark">
<meta name="theme-color" content="#F4F0E8" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#17181B" media="(prefers-color-scheme: dark)">
<link rel="canonical" href="${SITE.url}/">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<meta property="og:type" content="website">
<meta property="og:url" content="${SITE.url}/">
<meta property="og:title" content="makriq">
<meta property="og:description" content="${esc(PROFILE.sub)}">
<meta property="og:image" content="${SITE.url}/og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="preload" href="/fonts/unbounded-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/fonts/onest-cyrillic.woff2" as="font" type="font/woff2" crossorigin>
<script>try{var s=localStorage.getItem('paper');if(s)document.documentElement.dataset.theme=s;var g=localStorage.getItem('reg');if(g)document.documentElement.style.setProperty('--reg',g)}catch(e){}</script>
<style>${css}</style>
</head>
<body>
<a class="skip" href="#projects">К проектам</a>
<header class="bar">
  <a class="logo" href="#top" aria-label="makriq, наверх">makriq</a>
  <nav aria-label="Разделы">
    <a href="#projects">Проекты</a>
    <a href="#year">Год</a>
    <a href="#orgs">Организации</a>
    <a href="#colophon">Выходные данные</a>
  </nav>
  <button class="paper" type="button" aria-label="Сменить бумагу: светлая или тёмная"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 3.5a8.5 8.5 0 0 1 0 17Z"/></svg></button>
</header>

<main>
<section class="hero" id="top">
  <div class="hero-art" aria-hidden="true">
    <div class="ink halo-wrap" style="--i:var(--h2);--ox:1.2px;--oy:-.6px;--kx:-.8;--ky:-1"><canvas class="halo"></canvas></div>
    <svg class="hero-svg" viewBox="0 0 560 560">
      <g class="ink" style="--i:var(--h2);--ox:1.2px;--oy:-.6px;--kx:-.8;--ky:-1"><circle class="disc" cx="280" cy="280" r="250"/></g>
      <g class="ink" style="--i:var(--h3);--ox:-1.4px;--oy:1px;--kx:.5;--ky:-.9"><circle class="sun" cx="448.5" cy="421.4" r="76"/></g>
    </svg>
  </div>
  <p class="kicker">${esc(PROFILE.kicker)}</p>
  <h1 class="word ink" style="--i:var(--h1);--ox:-.8px;--oy:.6px;--kx:1;--ky:.6">${esc(PROFILE.name)}</h1>
  <p class="sub">${esc(PROFILE.sub)}</p>
  <div class="hero-foot">
    <ul class="stack" aria-label="Языки">${PROFILE.stack.map((s) => `<li>${s}</li>`).join('')}</ul>
    <div class="drums" role="group" aria-label="Краски шапки">
      ${PROFILE.inks.map((k, i) => `<button type="button" class="drum" data-layer="h${i + 1}" data-ink="${k}" style="--i:var(--${k})" aria-label="Сменить краску: ${INK[k].name}"><span></span><em>${INK[k].name}</em></button>`).join('')}
    </div>
  </div>
</section>

<section class="numbers" aria-label="В цифрах">
  <ul>${numbers(t)}</ul>
</section>

<section class="projects" id="projects">
  <div class="sec-head">
    <h2>Проекты</h2>
    <p>Всё открыто на GitHub. Фигуры на карточках можно трогать.</p>
  </div>
  <div class="grid">
${Object.entries(PROJECTS).map(([k, p]) => card(k, p, snap.repos?.[k], repos[k], now)).join('\n')}
  </div>
</section>

<section class="year" id="year">
  <div class="sec-head">
    <h2>Год на GitHub</h2>
    <p class="year-facts">${yearText(days)}</p>
  </div>
  <div class="cal-scroll"><div class="cal-box">${calendarSVG(days, births)}</div></div>
  <div class="cal-legend" aria-hidden="true">
    <span><i class="lg lg-s"></i><i class="lg lg-m"></i><i class="lg lg-l"></i>больше точка, больше контрибуций</span>
    <span><i class="lg lg-p"></i>самая плотная четверть дней</span>
    <span><i class="lg lg-y"></i>первый коммит проекта</span>
  </div>
  <div class="tip" role="status" aria-live="polite"></div>
</section>

<section class="orgs" id="orgs">
  <div class="sec-head">
    <h2>Организации</h2>
    <p>Репозитории разложены по четырём организациям.</p>
  </div>
  <div class="org-grid">
${Object.entries(ORGS).map(([org, o]) => orgBlock(org, o, snap.orgs?.[org]?.publicRepos)).join('\n')}
  </div>
</section>

<section class="colophon" id="colophon">
  <div class="sec-head"><h2>Выходные данные</h2></div>
  <div class="colo">
    <dl>
      <div><dt>Печать</dt><dd>Плоские краски внахлёст, как на ризографе: multiply на светлой бумаге, screen на тёмной. Каждый барабан чуть сбит с&nbsp;приводки и сдвигается, когда страница движется.</dd></div>
      <div><dt>Краски</dt><dd><ul class="inks">${usedInks.map((k) => `<li><i style="background:var(--${k})"></i>${INK[k].name} <span>${INK[k].hex}</span></li>`).join('')}</ul></dd></div>
      <div><dt>Шрифты</dt><dd>Unbounded и Onest, обе под SIL Open Font License.</dd></div>
      <div><dt>Цифры</dt><dd>Звёзды, релизы, загрузки и контрибуции приходят из GitHub API раз в сутки. Последний снимок: <time class="snap-at" datetime="${snap.at}">${snap.at ? dayYear(snap.at) : '—'}</time>.</dd></div>
      <div><dt>Исходники</dt><dd><a href="${SITE.source}" rel="noopener">github.com/makriq/makriq.com</a>${ARROW}</dd></div>
    </dl>
    <div class="reg">
      <svg class="reg-mark" viewBox="-60 -60 120 120" aria-hidden="true">
        ${['blue', 'pink', 'yellow'].map((k, i) => layer(k, '<circle r="34"/><circle r="18"/><path d="M-56 0H56M0-56V56"/>', `reg${i}`, ['a', 'b', 'c'][i], 'reg-ink')).join('')}
      </svg>
      <label for="reg">Приводка</label>
      <input id="reg" type="range" min="0" max="4" step="0.05" value="1" aria-describedby="reg-note">
      <p id="reg-note" class="reg-note">0 — как в типографии, 1 — как на ризографе, дальше барабаны разбалтываются.</p>
    </div>
  </div>
</section>
</main>

<footer class="foot">
  <span>makriq · ${new Date(now).getFullYear()}</span>
  <span class="foot-links"><a href="${PROFILE.github}" rel="noopener">GitHub</a>${Object.keys(ORGS).map((o) => `<a href="https://github.com/${o}" rel="noopener">${o}</a>`).join('')}</span>
</footer>

<script type="application/json" id="boot">${JSON.stringify(boot).replace(/</g, '\\u003c')}</script>
<script type="module" src="/js/main.js"></script>
</body>
</html>
`;
}
