// Page-wide behaviour: paper (theme), registration physics, live numbers,
// the year tooltip and small reveals. The hero and the card toys have their
// own modules.
import { facts, totals, yearFacts, calendarSVG, num, plural, day, dayYear } from './data.js';
import { hero } from './hero.js';
import { toys } from './toys.js';

const root = document.documentElement;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(pointer: fine)').matches;
const boot = JSON.parse(document.getElementById('boot').textContent);
const store = {
  get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } },
};

/* ---------- paper ---------- */
const dark = () => (root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches);
document.querySelector('.paper').addEventListener('click', () => {
  const next = dark() ? 'light' : 'dark';
  root.dataset.theme = next;
  store.set('paper', next);
  document.dispatchEvent(new CustomEvent('inks'));
});
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => document.dispatchEvent(new CustomEvent('inks')));

/* ---------- registration ----------
   The drums swing on a damped spring: the pointer pulls them a little,
   scrolling shoves them, and a click on the hero kicks them. */
const reg = { x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0, run: false };
let lastY = scrollY;
function regTick() {
  const ax = (reg.tx - reg.x) * 0.055 - reg.vx * 0.16;
  const ay = (reg.ty - reg.y) * 0.055 - reg.vy * 0.16;
  reg.vx += ax; reg.vy += ay;
  reg.x = Math.max(-8, Math.min(8, reg.x + reg.vx));
  reg.y = Math.max(-8, Math.min(8, reg.y + reg.vy));
  root.style.setProperty('--rx', `${reg.x.toFixed(2)}px`);
  root.style.setProperty('--ry', `${reg.y.toFixed(2)}px`);
  const still = Math.abs(reg.vx) + Math.abs(reg.vy) < 0.004 && Math.abs(reg.tx - reg.x) + Math.abs(reg.ty - reg.y) < 0.01;
  if (still) reg.run = false;
  else requestAnimationFrame(regTick);
}
const wake = () => { if (!reg.run && !reduce) { reg.run = true; requestAnimationFrame(regTick); } };
export function kick(power = 6) {
  const a = Math.random() * Math.PI * 2;
  reg.vx += Math.cos(a) * power;
  reg.vy += Math.sin(a) * power;
  wake();
}
if (!reduce) {
  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    reg.tx = (e.clientX / innerWidth - 0.5) * 4.4;
    reg.ty = (e.clientY / innerHeight - 0.5) * 4.4;
    wake();
  }, { passive: true });
}

/* ---------- registration control in the colophon ---------- */
const range = document.getElementById('reg');
const saved = store.get('reg');
if (saved) range.value = saved;
range.addEventListener('input', () => {
  root.style.setProperty('--reg', range.value);
  store.set('reg', range.value);
  kick(1.5);
});

/* ---------- top bar and scroll ---------- */
const bar = document.querySelector('.bar');
const heroEl = document.querySelector('.hero');
let ticking = false;
addEventListener('scroll', () => {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(() => {
    ticking = false;
    bar.classList.toggle('solid', scrollY > heroEl.offsetHeight * 0.55);
    const dy = scrollY - lastY;
    lastY = scrollY;
    if (!reduce && Math.abs(dy) > 1) {
      reg.vy += Math.max(-1.6, Math.min(1.6, dy * 0.03));
      reg.vx += Math.max(-0.7, Math.min(0.7, dy * 0.01));
      wake();
    }
  });
}, { passive: true });
bar.classList.toggle('solid', scrollY > heroEl.offsetHeight * 0.55);

/* ---------- cards slide in once ---------- */
if (!reduce && 'IntersectionObserver' in window) {
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      e.target.classList.remove('pre');
      io.unobserve(e.target);
    }
  }, { rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('.card').forEach((c, i) => {
    if (c.getBoundingClientRect().top > innerHeight) {
      c.classList.add('pre');
      c.style.transitionDelay = `${(i % 3) * 70}ms`;
      c.addEventListener('transitionend', () => { c.style.transitionDelay = ''; }, { once: true });
      io.observe(c);
    }
  });
}

/* ---------- organisations move while on screen, for touch ---------- */
if (!fine && 'IntersectionObserver' in window) {
  const io = new IntersectionObserver((entries) => entries.forEach((e) => e.target.classList.toggle('live', e.isIntersecting)), { threshold: 0.6 });
  document.querySelectorAll('.org').forEach((o) => io.observe(o));
}

/* ---------- numbers count up when they come into view ---------- */
const bigs = [...document.querySelectorAll('.big')];
const setBig = (el, v) => el.querySelectorAll('.ink').forEach((s) => { s.textContent = num(v); });
const label = (el, v) => {
  const l = el.parentElement.querySelector('.num-label');
  l.textContent = plural(v, ...l.dataset.words.split('|'));
};
function countUp(el) {
  const to = +el.dataset.value;
  if (reduce) return setBig(el, to);
  const t0 = performance.now();
  const dur = 1500;
  const step = (t) => {
    const k = Math.min(1, (t - t0) / dur);
    setBig(el, Math.round(to * (1 - (1 - k) ** 4)));
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
if (!reduce && 'IntersectionObserver' in window) {
  const band = document.querySelector('.numbers');
  if (band.getBoundingClientRect().top > innerHeight * 0.9) {
    bigs.forEach((b) => setBig(b, 0));
    const io = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      io.disconnect();
      bigs.forEach((b, i) => setTimeout(() => countUp(b), i * 90));
    }, { threshold: 0.5 });
    io.observe(band);
  }
}

/* ---------- year: tooltip ---------- */
const tip = document.querySelector('.tip');
const births = new Map(boot.births.map((b) => [b.date, b.title]));
let tipTimer = 0;
function showTip(rect, e) {
  const d = rect.dataset.d;
  const n = +rect.dataset.n;
  const born = births.get(d);
  tip.innerHTML = `<b>${dayYear(d)}</b><br>${n ? `${n}&nbsp;${plural(n, 'контрибуция', 'контрибуции', 'контрибуций')}` : 'без контрибуций'}${born ? `<br>первый коммит: ${born}` : ''}`;
  document.querySelectorAll('.cal-hit .on').forEach((x) => x.classList.remove('on'));
  rect.classList.add('on');
  const b = tip.getBoundingClientRect();
  const x = Math.min(innerWidth - b.width - 8, Math.max(8, e.clientX - b.width / 2));
  const y = e.clientY - b.height - 14 < 8 ? e.clientY + 18 : e.clientY - b.height - 14;
  tip.style.transform = `translate(${x}px, ${y}px)`;
  tip.classList.add('on');
}
function hideTip() {
  tip.classList.remove('on');
  document.querySelectorAll('.cal-hit .on').forEach((x) => x.classList.remove('on'));
}
const calBox = document.querySelector('.cal-box');
calBox.addEventListener('pointermove', (e) => {
  const rect = e.target.closest('.cal-hit rect');
  if (rect) showTip(rect, e);
  else if (e.pointerType === 'mouse') hideTip();
});
calBox.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') hideTip(); });
calBox.addEventListener('click', (e) => {
  const rect = e.target.closest('.cal-hit rect');
  if (!rect) return;
  showTip(rect, e);
  clearTimeout(tipTimer);
  tipTimer = setTimeout(hideTip, 2600);
});
addEventListener('scroll', () => { if (tip.classList.contains('on')) hideTip(); }, { passive: true });
// Phones show the most recent months first.
const calScroll = document.querySelector('.cal-scroll');
calScroll.scrollLeft = calScroll.scrollWidth;

/* ---------- live numbers ---------- */
function refreshFacts(snap) {
  const now = Date.now();
  document.querySelectorAll('[data-facts]').forEach((ul) => {
    const list = facts(snap.repos?.[ul.dataset.facts], now);
    const star = ul.querySelector('.star')?.outerHTML ?? STAR;
    ul.innerHTML = list.map((f) => `<li title="${f.title}">${f.star ? star : ''}${f.label}</li>`).join('');
  });
}
const STAR = '<svg class="star" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.6l3.1 7 7.6.7-5.8 5 1.8 7.5L12 17.8l-6.7 4 1.8-7.5-5.8-5 7.6-.7z"/></svg>';
function apply(snap) {
  refreshFacts(snap);
  const t = { ...totals(snap), projects: Object.keys(snap.repos || {}).length };
  bigs.forEach((b) => {
    const v = t[b.dataset.count];
    if (v == null || v === +b.dataset.value) return;
    b.dataset.value = v;
    setBig(b, v);
    label(b, v);
  });
  document.querySelectorAll('[data-org]').forEach((s) => {
    const v = snap.orgs?.[s.dataset.org]?.publicRepos;
    if (v) s.textContent = v;
  });
  if (snap.calendar?.days?.length) {
    calBox.innerHTML = calendarSVG(snap.calendar.days, boot.births);
    const f = yearFacts(snap.calendar.days);
    const p = document.querySelector('.year-facts');
    p.innerHTML = `Активных дней: <b>${f.active}</b> из ${snap.calendar.days.length}. `
      + (f.max.date ? `Самый плотный день: <b>${day(f.max.date)}</b>, ${f.max.n}&nbsp;${plural(f.max.n, 'контрибуция', 'контрибуции', 'контрибуций')}. ` : '')
      + `Самая длинная серия: <b>${f.longest}</b>&nbsp;${plural(f.longest, 'день', 'дня', 'дней')} подряд.`;
    calScroll.scrollLeft = calScroll.scrollWidth;
  }
  const at = document.querySelector('.snap-at');
  if (snap.at) { at.dateTime = snap.at; at.textContent = dayYear(snap.at); }
}
// "Updated N days ago" is counted from today, not from the build.
refreshFacts(boot.snap);
fetch('/api/stats').then((r) => (r.ok ? r.json() : null)).then((snap) => {
  if (snap?.at && snap.at > (boot.snap.at || '')) apply(snap);
}).catch(() => {});

hero({ reduce, kick });
toys({ reduce, fine });
