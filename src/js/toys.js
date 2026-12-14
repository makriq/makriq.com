// Each project figure is a small toy. They idle with the motion from the
// profile images and answer to the pointer, taps and, for Vimium C, keys.
// Frame-by-frame work only runs for cards that are on screen.

const svgPoint = (svg, e) => {
  const b = svg.getBoundingClientRect();
  return { x: ((e.clientX - b.left) / b.width) * 324 - 12, y: ((e.clientY - b.top) / b.height) * 324 - 12 };
};
const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2);

const TOYS = {
  toggle(svg, { reduce }) {
    let touched = 0;
    const flip = () => { svg.dataset.on = svg.dataset.on === 'false' ? 'true' : 'false'; };
    svg.addEventListener('click', () => { flip(); touched = performance.now(); });
    let next = 3500;
    return (t) => {
      if (reduce || t - touched < 9000) return;
      if (t > next) { flip(); next = t + 3500; }
    };
  },

  call(svg) {
    let timer = 0;
    svg.addEventListener('click', () => {
      svg.classList.add('ringing');
      clearTimeout(timer);
      timer = setTimeout(() => svg.classList.remove('ringing'), 2400);
    });
  },

  voice(svg, { reduce }) {
    const bars = [...svg.querySelectorAll('.bar')].map((el, i) => ({
      el, base: +el.dataset.h, h: +el.dataset.h, x: 150 + (i - 2) * 56, dur: [2.1, 1.7, 2.4, 1.9, 2.2][i], ph: i * 1.3,
    }));
    const ptr = { x: 0, on: false };
    let talk = 0;
    svg.closest('.card').addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      ptr.x = svgPoint(svg, e).x;
      ptr.on = true;
    });
    svg.closest('.card').addEventListener('pointerleave', () => { ptr.on = false; });
    svg.addEventListener('click', () => { talk = performance.now() + 2600; });
    return (t) => {
      const s = t / 1000;
      const talking = t < talk;
      for (const b of bars) {
        let k;
        if (talking) {
          // Speech: fast, uneven syllables.
          k = 0.3 + 0.7 * Math.abs(Math.sin(s * 9.1 + b.ph * 2.3) * Math.sin(s * 3.7 + b.ph));
        } else if (ptr.on) {
          k = 0.5 + 0.66 * Math.exp(-(((ptr.x - b.x) / 62) ** 2)) + 0.04 * Math.sin(s * 8 + b.ph);
        } else if (reduce) {
          k = 1;
        } else {
          k = 0.72 + 0.28 * Math.sin((2 * Math.PI * s) / b.dur + b.ph);
        }
        const target = Math.max(36, Math.min(276, b.base * k));
        b.h += (target - b.h) * (talking ? 0.35 : 0.14);
        b.el.setAttribute('height', b.h.toFixed(1));
        b.el.setAttribute('y', (150 - b.h / 2).toFixed(1));
      }
    };
  },

  print(svg, { reduce }) {
    const slabs = [...svg.querySelectorAll('.slab')];
    const DUR = 7000;
    let t0 = performance.now();
    svg.addEventListener('click', () => { t0 = performance.now() - DUR * 0.34; });
    return (t) => {
      if (reduce) return;
      const u = ((t - t0) % DUR) / DUR;
      slabs.forEach((el, i) => {
        const on = 0.45 + i * 0.09;
        el.style.opacity = u > 0.33 && u < on ? '0' : '1';
      });
    };
  },

  iris(svg, { reduce }) {
    const blade = svg.querySelector('.blade');
    let rot = 0;
    let from = 0;
    let to = 0;
    let t0 = 0;
    let hover = null;
    let next = 3200;
    svg.closest('.card').addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const p = svgPoint(svg, e);
      hover = (Math.atan2(p.y - 150, p.x - 150) * 180) / Math.PI;
    });
    svg.closest('.card').addEventListener('pointerleave', () => {
      hover = null;
      from = to = rot;
    });
    svg.addEventListener('click', () => {
      blade.animate([{ scale: 1 }, { scale: 0.12, offset: 0.35 }, { scale: 1 }], { duration: 520, easing: 'cubic-bezier(.65,0,.35,1)' });
      const card = svg.closest('.card');
      card.animate([{ backgroundColor: 'var(--sheet)' }, { backgroundColor: 'color-mix(in srgb, var(--b) 22%, var(--sheet))', offset: 0.3 }, { backgroundColor: 'var(--sheet)' }], { duration: 600 });
    });
    return (t) => {
      if (hover != null) {
        // Follow the pointer, the short way round a sixth of a turn.
        const want = hover + Math.round((rot - hover) / 60) * 60;
        rot += (want - rot) * 0.12;
      } else if (!reduce) {
        if (t > next) { from = rot; to = Math.round(rot / 60) * 60 + 60; t0 = t; next = t + 3200; }
        const k = Math.min(1, (t - t0) / 1400);
        rot = from + (to - from) * ease(k);
      }
      blade.style.rotate = `${rot.toFixed(2)}deg`;
    };
  },

  keys(svg, { reduce }) {
    const sel = svg.querySelector('.sel');
    const card = svg.closest('.card');
    const pos = { c: 1, r: 1 };
    let touched = 0;
    let over = false;
    const place = () => { sel.style.translate = `${(pos.c - 1) * 98}px ${(pos.r - 1) * 98}px`; };
    const hit = (c, r) => {
      const key = svg.querySelector(`.key[data-c="${c}"][data-r="${r}"]`);
      key?.animate([{ opacity: 0.35 }, { opacity: 1 }], { duration: 380 });
    };
    const move = (dc, dr) => {
      pos.c = Math.max(0, Math.min(1, pos.c + dc));
      pos.r = Math.max(0, Math.min(1, pos.r + dr));
      touched = performance.now();
      place();
    };
    svg.querySelectorAll('.key').forEach((k) => {
      const go = () => {
        const c = +k.dataset.c;
        const r = +k.dataset.r;
        // Cover the key, keeping the selection where it is if it already does.
        if (!(c >= pos.c && c <= pos.c + 1)) pos.c = Math.min(1, c);
        if (!(r >= pos.r && r <= pos.r + 1)) pos.r = Math.min(1, r);
        touched = performance.now();
        place();
      };
      k.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') go(); });
      k.addEventListener('click', () => { go(); hit(+k.dataset.c, +k.dataset.r); });
    });
    card.addEventListener('pointerenter', () => { over = true; });
    card.addEventListener('pointerleave', () => { over = false; });
    // Keys work while the card is on screen; arrows only with the pointer over it.
    let inView = false;
    new IntersectionObserver(([e]) => { inView = e.intersectionRatio > 0.5; }, { threshold: [0, 0.5, 1] }).observe(card);
    addEventListener('keydown', (e) => {
      if (!inView || e.metaKey || e.ctrlKey || e.altKey || /input|textarea|select/i.test(document.activeElement?.tagName)) return;
      const map = { h: [-1, 0], l: [1, 0], k: [0, -1], j: [0, 1], р: [-1, 0], д: [1, 0], л: [0, -1], о: [0, 1] };
      const arrows = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
      const d = map[e.key.toLowerCase()] ?? (over ? arrows[e.key] : null);
      if (!d) return;
      if (arrows[e.key]) e.preventDefault();
      move(...d);
      hit(pos.c + (d[0] > 0 ? 1 : 0), pos.r + (d[1] > 0 ? 1 : 0));
    });
    const LOOP = [[0, 1], [0, 0], [1, 0], [1, 1]];
    let step = 0;
    let next = 2000;
    return (t) => {
      if (reduce || t - touched < 8000 || over) return;
      if (t > next) {
        [pos.c, pos.r] = LOOP[step++ % 4];
        place();
        next = t + 2000;
      }
    };
  },

  split(svg, { reduce }) {
    const l = svg.querySelector('.half-l');
    const r = svg.querySelector('.half-r');
    const card = svg.closest('.card');
    let joined = 0;
    let ptr = null;
    const set = (d) => {
      // d < 0 pulls the halves into each other; d > 0 pushes them apart.
      l.style.translate = `${(-d * 1.1).toFixed(1)}px ${(-d * 0.9).toFixed(1)}px`;
      r.style.translate = `${(d * 1.1).toFixed(1)}px ${(d * 0.9).toFixed(1)}px`;
    };
    card.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const p = svgPoint(svg, e);
      ptr = Math.hypot(p.x - 150, p.y - 160);
    });
    card.addEventListener('pointerleave', () => { ptr = null; });
    svg.addEventListener('click', () => { joined = performance.now() + 1800; });
    return (t) => {
      if (t < joined) return set(-16);
      if (ptr != null) return set(Math.max(0, 26 * (1 - ptr / 220)));
      if (reduce) return set(0);
      const u = (t % 5000) / 5000;
      set(u > 0.2 && u < 0.7 ? -11 : 0);
    };
  },
};

export function toys(opts) {
  const live = new Set();
  const ticks = new Map();
  document.querySelectorAll('.art[data-art]').forEach((svg) => {
    const tick = TOYS[svg.dataset.art]?.(svg, opts);
    if (tick) ticks.set(svg, tick);
  });
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (e.isIntersecting) live.add(e.target);
      else live.delete(e.target);
    }
  });
  ticks.forEach((_, svg) => io.observe(svg));
  const frame = (t) => {
    for (const svg of live) ticks.get(svg)(t);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
