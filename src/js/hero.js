// The hero: a pink disc with a halftone halo, a yellow circle that rides its
// edge and can be thrown, and three drum buttons that re-ink the print.
// Geometry is in the SVG's 560 × 560 box, the same as the profile header.

const INKS = ['blue', 'pink', 'yellow', 'red', 'orange', 'green', 'teal', 'aqua', 'violet', 'sunflower', 'grey', 'black'];
const NAMES = { blue: 'Blue', pink: 'Fluorescent Pink', yellow: 'Yellow', red: 'Bright Red', orange: 'Orange', green: 'Green', teal: 'Teal', aqua: 'Aqua', violet: 'Violet', sunflower: 'Sunflower', grey: 'Light Gray', black: 'Black' };

const C = 280; // disc centre
const R = 250; // disc radius
const SUN_D = 220; // distance from centre to the yellow circle
const SUN_A0 = Math.atan2(421.4 - C, 448.5 - C); // where it sits in the profile
const RINGS = { gap: 26, step: 17, count: 6 };
const HALO = 1.36; // the canvas box is this much larger than the SVG box

export function hero({ reduce, kick }) {
  const art = document.querySelector('.hero-art');
  const svg = art.querySelector('.hero-svg');
  const sun = art.querySelector('.sun');
  const disc = art.querySelector('.disc');
  const wrap = art.querySelector('.halo-wrap');
  const canvas = art.querySelector('.halo');
  const ctx = canvas.getContext('2d');

  /* ---------- halo dots ---------- */
  const dots = [];
  for (let k = 0; k < RINGS.count; k++) {
    const rad = R + RINGS.gap + k * RINGS.step;
    const n = Math.round((2 * Math.PI * rad) / RINGS.step);
    const size = Math.max(1.2, (RINGS.step / 2.3) * (1 - k / RINGS.count));
    for (let i = 0; i < n; i++) {
      const a = ((i + (k % 2) * 0.5) / n) * 2 * Math.PI;
      dots.push({ x: C + rad * Math.cos(a), y: C + rad * Math.sin(a), k, size });
    }
  }

  let color = '';
  let scale = 1;
  let dpr = 1;
  const readInk = () => { color = getComputedStyle(wrap).color; };
  function resize() {
    dpr = Math.min(2, devicePixelRatio || 1);
    const box = canvas.getBoundingClientRect();
    canvas.width = Math.round(box.width * dpr);
    canvas.height = Math.round(box.height * dpr);
    scale = (box.width * dpr) / (560 * HALO);
  }

  // Pointer in SVG units, and ripples started by clicks on the disc.
  const ptr = { x: -1e4, y: -1e4, on: false };
  const ripples = [];

  function draw(t) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const off = (560 * (HALO - 1)) / 2;
    ctx.setTransform(scale, 0, 0, scale, off * scale, off * scale);
    ctx.fillStyle = color;
    const sec = t / 1000;
    for (const d of dots) {
      // The wave from the profile: each ring dims and recovers in turn.
      const phase = (((sec - d.k * 0.12) % 4) + 4) % 4 / 4;
      let o = 1;
      if (phase < 0.08) o = 1 - (phase / 0.08) * 0.8;
      else if (phase < 0.24) o = 0.2 + ((phase - 0.08) / 0.16) * 0.8;
      if (reduce) o = 1;
      let s = 1;
      if (ptr.on) {
        const dist = Math.hypot(d.x - ptr.x, d.y - ptr.y);
        s += 0.95 * Math.exp(-((dist / 70) ** 2));
      }
      for (const rp of ripples) {
        const front = (sec - rp.t) * 420;
        const dist = Math.hypot(d.x - rp.x, d.y - rp.y);
        s += 1.1 * Math.exp(-(((dist - front) / 26) ** 2)) * Math.max(0, 1 - (sec - rp.t) / 1.2);
      }
      ctx.globalAlpha = o;
      ctx.beginPath();
      ctx.arc(d.x, d.y, Math.min(d.size * s, RINGS.step * 0.62), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    while (ripples.length && sec - ripples[0].t > 1.3) ripples.shift();
  }

  /* ---------- the yellow circle ---------- */
  const st = { free: 0, w: 0, held: false, last: 0, lastA: 0 };
  const idle = (sec) => (reduce ? 0 : -(75 * Math.PI) / 180 * 0.5 * (1 - Math.cos((2 * Math.PI * sec) / 16)));
  const toSvg = (e) => {
    const b = svg.getBoundingClientRect();
    return { x: ((e.clientX - b.left) / b.width) * 560, y: ((e.clientY - b.top) / b.height) * 560 };
  };
  const angleAt = (e) => {
    const p = toSvg(e);
    return Math.atan2(p.y - C, p.x - C);
  };
  const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  // On phones the word sits under the disc's lower edge, so the circle
  // starts at the upper left instead of covering the "q".
  const a0 = matchMedia('(max-width: 760px)').matches ? (-130 * Math.PI) / 180 : SUN_A0;
  function placeSun(sec) {
    const a = a0 + idle(sec) + st.free;
    sun.setAttribute('cx', (C + SUN_D * Math.cos(a)).toFixed(1));
    sun.setAttribute('cy', (C + SUN_D * Math.sin(a)).toFixed(1));
  }

  sun.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    sun.setPointerCapture(e.pointerId);
    sun.classList.add('held');
    st.held = true;
    st.w = 0;
    st.lastA = angleAt(e);
    st.last = performance.now();
  });
  sun.addEventListener('pointermove', (e) => {
    if (!st.held) return;
    const a = angleAt(e);
    const now = performance.now();
    const da = wrapA(a - st.lastA);
    st.free += da;
    const dt = Math.max(1, now - st.last) / 1000;
    st.w = st.w * 0.5 + (da / dt) * 0.5;
    st.lastA = a;
    st.last = now;
  });
  const release = () => {
    if (!st.held) return;
    st.held = false;
    sun.classList.remove('held');
    st.w = Math.max(-14, Math.min(14, st.w));
  };
  sun.addEventListener('pointerup', release);
  sun.addEventListener('pointercancel', release);

  disc.addEventListener('click', (e) => {
    const p = toSvg(e);
    ripples.push({ x: p.x, y: p.y, t: performance.now() / 1000 });
    kick(7);
  });
  art.parentElement.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const p = toSvg(e);
    ptr.x = p.x; ptr.y = p.y; ptr.on = true;
  });
  art.parentElement.addEventListener('pointerleave', () => { ptr.on = false; });

  /* ---------- loop, only while the hero is on screen ---------- */
  let visible = true;
  let prev = performance.now();
  function frame(t) {
    const dt = Math.min(0.05, (t - prev) / 1000);
    prev = t;
    if (!st.held && st.w) {
      st.free += st.w * dt;
      st.w *= 0.985 ** (dt * 60);
      if (Math.abs(st.w) < 0.02) st.w = 0;
    }
    placeSun(t / 1000);
    draw(t);
    if (visible && !reduce) requestAnimationFrame(frame);
  }
  const start = () => { prev = performance.now(); requestAnimationFrame(frame); };
  new IntersectionObserver(([e]) => {
    const was = visible;
    visible = e.isIntersecting;
    if (visible && !was && !reduce) start();
  }).observe(art.parentElement);

  readInk();
  resize();
  addEventListener('resize', () => { resize(); draw(performance.now()); });
  document.addEventListener('inks', () => requestAnimationFrame(() => { readInk(); draw(performance.now()); }));
  document.fonts?.ready.then(() => { resize(); draw(performance.now()); });
  start();

  /* ---------- drums: re-ink a layer ---------- */
  const root = document.documentElement;
  document.querySelectorAll('.drum').forEach((btn) => {
    btn.addEventListener('click', () => {
      const taken = new Set([...document.querySelectorAll('.drum')].map((b) => b.dataset.ink));
      let i = INKS.indexOf(btn.dataset.ink);
      do i = (i + 1) % INKS.length; while (taken.has(INKS[i]));
      const ink = INKS[i];
      btn.dataset.ink = ink;
      btn.style.setProperty('--i', `var(--${ink})`);
      btn.querySelector('em').textContent = NAMES[ink];
      btn.setAttribute('aria-label', `Сменить краску: ${NAMES[ink]}`);
      root.style.setProperty(`--${btn.dataset.layer}`, `var(--${ink})`);
      requestAnimationFrame(() => { readInk(); draw(performance.now()); });
      kick(3);
    });
  });
}
