export const TAU = Math.PI * 2;
export const INK = '#24132b';
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
export const ease = (t) => t * t * (3 - 2 * t);
export const backOut = (t) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;

/** Seeded random generator (mulberry32) with a few helpers hung off it. */
export function makeRng(seed) {
  let a = seed >>> 0;
  const r = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  r.range = (lo, hi) => lo + (hi - lo) * r();
  r.int = (lo, hi) => Math.floor(r.range(lo, hi + 1));
  r.pick = (arr) => arr[Math.floor(r() * arr.length)];
  r.shuffle = (arr) => {
    const out = arr.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  };
  return r;
}

/** Unseeded randomness for cosmetics only. */
export const rnd = makeRng((Math.random() * 2 ** 32) >>> 0);

/** Smooth 1D value noise, roughly -1..1. */
export function noise1(seed) {
  const h = (i) => {
    let n = Math.imul(i ^ seed, 0x27d4eb2d);
    n = Math.imul(n ^ (n >>> 15), 0x85ebca6b);
    return ((n ^ (n >>> 13)) >>> 0) / 2147483648 - 1;
  };
  return (x) => {
    const i = Math.floor(x);
    return lerp(h(i), h(i + 1), ease(x - i));
  };
}

export function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.ceil(w);
  c.height = Math.ceil(h);
  return c;
}

// ---- drawing helpers shared by bugs, weapons and scenery ----

export function ink(c, fill, lw = 3) {
  if (fill) {
    c.fillStyle = fill;
    c.fill();
  }
  if (lw) {
    c.lineWidth = lw;
    c.strokeStyle = INK;
    c.lineJoin = c.lineCap = 'round';
    c.stroke();
  }
}

export function ell(c, x, y, rx, ry = rx, rot = 0, a0 = 0, a1 = TAU) {
  c.beginPath();
  c.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), rot, a0, a1);
}

export function poly(c, pts, close = true) {
  c.beginPath();
  c.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
  if (close) c.closePath();
}

export function rrect(c, x, y, w, h, r) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
}

/** A stroked line with an ink outline: used for arms, legs, stems and handles. */
export function limb(c, path, width, color, outline = 2.5) {
  c.lineJoin = c.lineCap = 'round';
  c.beginPath();
  path(c);
  c.strokeStyle = INK;
  c.lineWidth = width + outline * 2;
  c.stroke();
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}
