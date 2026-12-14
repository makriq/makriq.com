// Shapes for projects and organisations, the same geometry as the profile
// images (makriq/makriq, render/scenes/art.mjs). Each piece is printed in two
// inks, A and B; where they overprint a third colour appears. Motion lives in
// src/js/toys.js and style.css, so the markup here stays plain.

const r = (n, p = 2) => Math.round(n * 10 ** p) / 10 ** p;

export function polygon(cx, cy, R, n, rot = -90) {
  let d = '';
  for (let i = 0; i < n; i++) {
    const a = ((rot + (360 / n) * i) * Math.PI) / 180;
    d += `${i ? 'L' : 'M'}${r(cx + R * Math.cos(a))} ${r(cy + R * Math.sin(a))}`;
  }
  return `${d}Z`;
}

function sector(cx, cy, r0, r1, a0, a1) {
  const p = (R, a) => `${r(cx + R * Math.cos((a * Math.PI) / 180))} ${r(cy + R * Math.sin((a * Math.PI) / 180))}`;
  const big = a1 - a0 > 180 ? 1 : 0;
  return `M${p(r1, a0)}A${r1} ${r1} 0 ${big} 1 ${p(r1, a1)}L${p(r0, a1)}A${r0} ${r0} 0 ${big} 0 ${p(r0, a0)}Z`;
}

function burst(cx, cy, R, ri, n) {
  let d = '';
  for (let i = 0; i < n * 2; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / n;
    const rr = i % 2 ? ri : R;
    d += `${i ? 'L' : 'M'}${r(cx + rr * Math.cos(a))} ${r(cy + rr * Math.sin(a))}`;
  }
  return `${d}Z`;
}

// A stable misregistration for a layer, from a string: a couple of pixels.
function hash(str) {
  let h = 2166136261;
  for (const c of str) h = Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0;
  return h;
}
const off = (seed) => {
  const h = hash(seed);
  return `--ox:${r(((h & 0xff) / 255 - 0.5) * 4, 1)}px;--oy:${r((((h >> 8) & 0xff) / 255 - 0.5) * 4, 1)}px`;
};

/** One pass through the press. `k` is how far this drum swings when the page moves. */
export const layer = (ink, body, seed, k = 'a', cls = '', tag = 'g') => {
  const K = { a: '--kx:1;--ky:.6', b: '--kx:-.8;--ky:-1', c: '--kx:.5;--ky:-.9' }[k];
  return `<${tag} class="ink${cls ? ` ${cls}` : ''}" style="--i:var(--${ink});${off(seed + ink)};${K}">${body}</${tag}>`;
};

const circle = (cx, cy, R, cls = '') => `<circle${cls ? ` class="${cls}"` : ''} cx="${cx}" cy="${cy}" r="${R}"/>`;

// Project art, drawn in a 300 × 300 box. `a` and `b` are the two inks' parts.
const ART = {
  toggle: () => ({
    b: circle(222, 160, 92, 'knob'),
    a: '<rect x="0" y="92" width="300" height="136" rx="68"/>',
  }),
  call: () => ({
    b: circle(200, 112, 84, 'callee'),
    a: [[62, 98], [136, 172], [210, 246]].map(([r0, r1], i) => `<path class="arc" style="--n:${i}" d="${sector(30, 270, r0, r1, -90, 0)}"/>`).join(''),
  }),
  voice: () => ({
    b: circle(150, 150, 124),
    a: [90, 176, 252, 160, 104].map((h, i) => {
      const x = 150 + (i - 2) * 56 - 18;
      return `<rect class="bar" data-h="${h}" x="${x}" y="${150 - h / 2}" width="36" height="${h}" rx="18"/>`;
    }).join(''),
  }),
  print: () => ({
    b: circle(150, 118, 104),
    a: [280, 236, 192, 148, 104].map((w, i) => `<rect class="slab" style="--n:${i}" x="${150 - w / 2}" y="${256 - i * 44}" width="${w}" height="34" rx="6"/>`).join(''),
  }),
  iris: () => ({
    b: `<path class="blade" d="${polygon(150, 150, 104, 6, 0)}"/>`,
    a: '<path fill-rule="evenodd" d="M10 150a140 140 0 1 0 280 0a140 140 0 1 0-280 0ZM82 150a68 68 0 1 0 136 0a68 68 0 1 0-136 0Z"/>',
  }),
  keys: () => ({
    b: '<rect class="sel" x="90" y="90" width="196" height="196" rx="22"/>',
    a: [0, 1, 2].flatMap((row) => [0, 1, 2].map((col) => `<rect class="key" data-c="${col}" data-r="${row}" x="${8 + col * 98}" y="${8 + row * 98}" width="86" height="86" rx="14"/>`)).join(''),
  }),
  split: () => ({
    b: '<path class="half half-r" d="M162 38a132 132 0 0 1 0 264Z"/>',
    a: '<path class="half half-l" d="M138 18a132 132 0 0 0 0 264Z"/>',
  }),
};

export function projectArt(key, p) {
  const [A, B] = p.inks;
  const art = ART[p.art]();
  return `<svg class="art art-${p.art}" viewBox="-12 -12 324 324" aria-hidden="true" data-art="${p.art}">
${layer(B, art.b, `${key}b`, 'b')}
${layer(A, art.a, `${key}a`, 'a')}
</svg>`;
}

// Organisation motifs, drawn in a 560 × 560 box.
const MOTIF = {
  net: () => {
    let dots = '';
    for (let y = 35; y < 560; y += 70) {
      for (let x = 35 + ((y / 70) % 2) * 35; x < 560; x += 70) {
        if (Math.hypot(x - 280, y - 280) < 226) dots += `<circle class="node" style="--d:${r(((x + y) / 1120) * 1.6)}s" cx="${x}" cy="${y}" r="15"/>`;
      }
    }
    return { b: circle(280, 280, 250), a: dots };
  },
  burst: () => ({
    b: `<path class="rays" d="${burst(280, 280, 270, 205, 18)}"/>`,
    a: circle(280, 280, 118),
  }),
  hex: () => {
    const R = 74;
    const d = R * Math.sqrt(3);
    const ring = [0, 1, 2, 3, 4, 5].map((i) => [d * Math.cos(((i * 60 + 30) * Math.PI) / 180), d * Math.sin(((i * 60 + 30) * Math.PI) / 180)]);
    return {
      b: `<path d="${polygon(280, 280, 270, 6, 0)}"/>`,
      a: `<path d="${polygon(280, 280, R - 9, 6, 0)}"/>`
        + ring.map(([x, y], i) => `<path class="cell" style="--d:${r(i * 0.35)}s" d="${polygon(280 + x, 280 + y, R - 9, 6, 0)}"/>`).join(''),
    };
  },
  boxes: () => {
    // A drawer over a halftone block.
    let dots = '';
    const step = 16;
    const a = Math.PI / 4;
    const [x0, y0, w, h] = [30, 160, 380, 380];
    const cx = x0 + w / 2;
    const cy = y0 + h / 2;
    const R = Math.hypot(w, h) / 2;
    for (let u = -R; u <= R; u += step) {
      for (let v = -R; v <= R; v += step) {
        const px = cx + u * Math.cos(a) - v * Math.sin(a);
        const py = cy + u * Math.sin(a) + v * Math.cos(a);
        if (px < x0 || px > x0 + w || py < y0 || py > y0 + h) continue;
        const k = Math.min(1, 0.3 + ((px - x0) + (py - y0)) / 900);
        const rr = r((k * step) / 1.6, 1);
        dots += `M${r(px - rr, 1)} ${r(py, 1)}a${rr} ${rr} 0 1 0 ${r(rr * 2, 1)} 0a${rr} ${rr} 0 1 0 ${-r(rr * 2, 1)} 0`;
      }
    }
    return { b: `<rect class="drawer" x="150" y="40" width="380" height="380" rx="8"/><path d="${dots}"/>`, a: '' };
  },
};

export function orgArt(org, o) {
  const m = MOTIF[o.motif]();
  return `<svg class="motif motif-${o.motif}" viewBox="0 0 560 560" aria-hidden="true">
<g class="motif-b">${m.b}</g>${m.a ? `<g class="motif-a">${m.a}</g>` : ''}
</svg>`;
}
