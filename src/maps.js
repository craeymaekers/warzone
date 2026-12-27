import { TAU, INK, ink, ell, poly, rrect, limb, makeRng, makeCanvas, noise1, clamp, lerp } from './util.js';
import { Terrain } from './terrain.js';
import { PROPS } from './scenery.js';

export const W = 2400;
export const H = 1250;
export const WATER_Y = H - 78;

export const MAPS = {
  garden: { name: 'The Garden', blurb: 'Sunny, breezy, guarded by a gnome.', water: ['#5cc8e8', '#2b86c4', '#175a94'], waterName: 'the pond', debris: ['#7a4a2c', '#5b3524', '#6fb63f'], props: ['pot', 'toadstool', 'gnome', 'can', 'rock', 'toadstool'], night: 0, ambient: 'petal', splat: '#4c8a2e' },
  cellar: { name: 'The Cellar', blurb: 'One bulb, too many jars, no exits.', water: ['#7fa86a', '#466f52', '#2a463e'], waterName: 'the flood', debris: ['#c08a4a', '#7e8094', '#5d5f76'], props: ['crate', 'jar', 'bottle', 'paint', 'barrel'], night: 0.42, ambient: 'dust', splat: '#5a6a3a' },
  kitchen: { name: 'Midnight Kitchen', blurb: 'All-you-can-destroy buffet.', water: ['#a8dcea', '#6fb2d6', '#4983b8'], waterName: 'the washing-up', debris: ['#f7c84a', '#e6a550', '#f7b0c4'], props: ['cake', 'cheese', 'burger', 'melon', 'mug', 'pancakes', 'toast'], night: 0.2, ambient: 'steam', splat: '#c2314f' },
  compost: { name: 'Compost Heap', blurb: 'Five-star dining, if you’re a bug.', water: ['#b07fc0', '#6f4488', '#45265c'], waterName: 'the bin juice', debris: ['#4e3a2a', '#6a5230', '#8f7a3a'], props: ['apple', 'banana', 'eggshell', 'tin', 'fishbone', 'pizza', 'oldboot'], night: 0, ambient: 'fly', splat: '#6a8f2e' },
};
export const MAP_IDS = Object.keys(MAPS);

// ------------------------------------------------------------------ ground shapes

function hillPath(c, n, base, amp, x0, x1, edge = 90) {
  c.beginPath();
  c.moveTo(x0 - 30, H + 5);
  for (let x = x0; x <= x1; x += 6) {
    const e = clamp(Math.min(x - x0, x1 - x) / edge, 0, 1);
    const y = base + n(x / 340) * amp + n(x / 120 + 40) * amp * 0.32 + n(x / 38 + 90) * 7;
    c.lineTo(x, lerp(H + 5, y, Math.sqrt(e)));
  }
  c.lineTo(x1 + 30, H + 5);
  c.closePath();
}

function soil(c, r, n, o) {
  c.fillStyle = '#fff';
  hillPath(c, n, o.base, o.amp, 110, W - 110);
  c.fill();
  // floating islands, so there is always something to climb onto
  for (let i = 0; i < o.islands; i++) {
    const cx = lerp(420, W - 420, (i + r.range(0.25, 0.75)) / o.islands);
    const cy = r.range(270, 430);
    const rw = r.range(110, 190);
    c.beginPath();
    for (let k = 0; k <= 40; k++) {
      const a = (k / 40) * TAU;
      const s = Math.sin(a);
      c.lineTo(cx + Math.cos(a) * rw * (1 + n(k * 0.7 + i * 50) * 0.1), cy + (s < 0 ? s * 26 : s * 74 * (1 + n(k * 0.9 + i * 90) * 0.28)));
    }
    c.closePath();
    c.fill();
  }
  // tunnels
  c.save();
  c.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < o.caves; i++) {
    let x = r.range(350, W - 350);
    let y = r.range(o.base + 50, H - 190);
    let a = r() < 0.5 ? 0 : Math.PI;
    for (let k = 0; k < 26; k++) {
      ell(c, x, y, r.range(32, 47));
      c.fill();
      a += r.range(-0.45, 0.45);
      x += Math.cos(a) * 21;
      y += Math.sin(a) * 15;
      if (y > H - 170) a = -Math.abs(a) * 0.5;
    }
  }
  c.restore();
}

function dirtTexture(c, r, pal, bits) {
  const g = c.createLinearGradient(0, 380, 0, H);
  pal.forEach((p, i) => g.addColorStop(i / (pal.length - 1), p));
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
  for (let i = 0; i < 260; i++) { // soft mottling
    ell(c, r() * W, r.range(220, H), r.range(16, 75), r.range(7, 24), r.range(-0.3, 0.3));
    c.fillStyle = r() < 0.5 ? 'rgba(20,0,20,.085)' : 'rgba(255,225,170,.075)';
    c.fill();
  }
  for (let i = 0; i < 330; i++) { // pebbles
    const q = r.range(3, 11);
    ell(c, r() * W, r.range(240, H), q, q * 0.72, r() * 3);
    ink(c, r.pick(bits), 1.8);
  }
}

function buried(c, r) { // little finds that show up when the ground gets blown open
  for (let i = 0; i < 24; i++) {
    c.save();
    c.translate(r.range(180, W - 180), r.range(690, H - 90));
    c.rotate(r.range(-1, 1));
    switch (r.int(0, 5)) {
      case 0: limb(c, (g) => { g.moveTo(-21, 0); g.lineTo(21, 0); }, 9, '#f3ead6', 2.5); for (const s of [-1, 1]) for (const q of [-1, 1]) { ell(c, s * 24, q * 5.5, 7); ink(c, '#f3ead6', 2.5); } c.fillStyle = '#f3ead6'; c.fillRect(-23, -4, 46, 8); break;
      case 1: ell(c, 0, 0, 14); ink(c, '#f7c52b', 2.5); ell(c, 0, 0, 9.5); ink(c, '#ffdf6b', 1.8); break;
      case 2: ell(c, 0, 0, 13); ink(c, r.pick(['#e8402c', '#3fa7d6', '#ff7fb0']), 2.5); c.fillStyle = INK; for (const [x, y] of [[-4, -4], [4, -4], [-4, 4], [4, 4]]) { ell(c, x, y, 2); c.fill(); } break;
      case 3: c.beginPath(); c.moveTo(-44, 0); c.bezierCurveTo(-18, -24, 14, 22, 44, -5); c.lineWidth = 5; c.strokeStyle = 'rgba(240,215,170,.75)'; c.stroke(); break;
      case 4: poly(c, [-9, -13, 10, -13, 12, -3, 5, 13, 1, 4, -4, 13, -11, -2]); ink(c, '#fff', 2.5); break;
      default: rrect(c, -20, -7, 40, 14, 3); ink(c, '#e8402c', 2.5); c.fillStyle = '#fff'; for (let k = 0; k < 6; k++) c.fillRect(-16 + k * 6, -5, 3, k % 2 ? 5 : 8); break;
    }
    c.restore();
  }
}

function grassTop(c, surf, r, dark, light, flowers) {
  c.save();
  c.globalCompositeOperation = 'source-atop';
  const band = (color, size, dy) => { c.fillStyle = color; for (const [x, y] of surf) { ell(c, x, y + dy, size + Math.sin(x * 0.21) * 2.5 + Math.sin(x * 0.083) * 2); c.fill(); } };
  band(dark, 13, 0);
  band(light, 8, -1);
  c.restore();
  for (const [x, y] of surf) {
    if (r() < 0.62) {
      const h = r.range(8, 19);
      const l = r.range(-6, 6);
      c.beginPath(); c.moveTo(x - 3, y + 4); c.quadraticCurveTo(x + l * 0.3, y - h * 0.5, x + l, y - h); c.quadraticCurveTo(x + l * 0.4 + 2, y - h * 0.4, x + 4, y + 4); c.closePath();
      ink(c, r() < 0.5 ? light : dark, 1.8);
    }
    if (flowers && r() < 0.045) {
      const h = r.range(22, 38);
      limb(c, (g) => { g.moveTo(x, y + 3); g.quadraticCurveTo(x + 4, y - h * 0.5, x + 1, y - h); }, 2.4, dark, 1.6);
      const col = r.pick(['#fff', '#ff8fc0', '#ffd23e', '#b98cff']);
      for (let k = 0; k < 6; k++) { ell(c, x + 1 + Math.cos(k * 1.047) * 6, y - h + Math.sin(k * 1.047) * 6, 4.4); ink(c, col, 1.5); }
      ell(c, x + 1, y - h, 4); ink(c, col === '#ffd23e' ? '#a85a20' : '#ffc02e', 1.5);
    }
  }
}

const surfaces = (t, minAir = 60, step = 5, maxPer = 2) => {
  const out = [];
  for (let x = 20; x < W - 20; x += step) {
    let air = 999;
    let n = 0;
    for (let y = 0; y < WATER_Y; y++) {
      if (t.solid(x, y)) {
        if (air >= minAir) { out.push([x, y, n]); if (++n >= maxPer) break; }
        air = 0;
      } else air++;
    }
  }
  return out;
};
const topAt = (t, x) => t.groundBelow(x, 0);

function placeProps(t, r, ids, count, o = {}) {
  const c = t.ctx;
  const spots = [];
  for (let i = 0; i < count; i++) {
    const x = lerp(230, W - 230, (i + r.range(0.2, 0.8)) / count);
    const ys = [-30, 0, 30].map((d) => topAt(t, x + d)).filter((y) => y > 0);
    if (!ys.length) continue;
    const y = Math.max(...ys);
    if (y > WATER_Y - 40 || Math.max(...ys) - Math.min(...ys) > 46) continue;
    spots.push([x, y, ids[i % ids.length]]);
  }
  for (const [x, y, id] of spots) {
    c.save();
    c.translate(x, y + (o.sink ?? 9));
    if (r() < 0.5 && !['mug', 'crate', 'jar', 'paint', 'tin', 'bottle'].includes(id)) c.scale(-1, 1);
    const k = o.scale ? o.scale(r) : 1;
    c.scale(k, k);
    PROPS[id](c, r);
    c.restore();
  }
}

/** Silhouette -> inked outline + texture, straight onto the terrain canvas. */
function paintMass(t, shape, texture) {
  const S = t.S;
  const mk = () => { const cv = makeCanvas(W * S, H * S); const g = cv.getContext('2d'); g.scale(S, S); return [cv, g]; };
  const [A, a] = mk();
  shape(a);
  const [B, b] = mk();
  b.setTransform(1, 0, 0, 1, 0, 0);
  for (let i = 0; i < 10; i++) b.drawImage(A, Math.cos((i / 10) * TAU) * 3.6 * S, Math.sin((i / 10) * TAU) * 3.6 * S);
  b.globalCompositeOperation = 'source-in';
  b.fillStyle = INK;
  b.fillRect(0, 0, B.width, B.height);
  a.globalCompositeOperation = 'source-atop';
  texture(a);
  b.globalCompositeOperation = 'source-over';
  b.drawImage(A, 0, 0);
  t.ctx.drawImage(B, 0, 0, W, H);
}

const BUILD = {
  garden(t, r, n) {
    paintMass(t, (c) => soil(c, r, n, { base: 760, amp: 210, islands: 2, caves: 3 }), (c) => { dirtTexture(c, r, ['#a4673c', '#7a4a2c', '#4f2d28'], ['#b98a62', '#8f6248', '#c9a37a']); buried(c, r); });
    t.readMask();
    const surf = surfaces(t);
    placeProps(t, r, r.shuffle(MAPS.garden.props), 6);
    t.readMask();
    grassTop(t.ctx, surf, r, '#4c9a35', '#8bcf4a', true);
  },
  compost(t, r, n) {
    paintMass(t, (c) => soil(c, r, n, { base: 730, amp: 250, islands: 2, caves: 4 }), (c) => { dirtTexture(c, r, ['#7a5f35', '#54402c', '#33242a'], ['#8f7a3a', '#5d7a35', '#9a6a3c', '#c9b98a']); buried(c, r); });
    t.readMask();
    const surf = surfaces(t);
    placeProps(t, r, r.shuffle(MAPS.compost.props), 8, { scale: (q) => q.range(0.95, 1.3), sink: 14 });
    t.readMask();
    grassTop(t.ctx, surf, r, '#5e6b2a', '#93a13c', false);
  },
  cellar(t, r, n) {
    paintMass(t, (c) => soil(c, r, n, { base: 945, amp: 70, islands: 0, caves: 2 }), (c) => {
      dirtTexture(c, r, ['#8587a0', '#5d5f76', '#3b3a52'], ['#9d9fb5', '#6d6f88', '#77798f']);
      c.lineWidth = 3; c.strokeStyle = 'rgba(30,20,50,.4)';
      for (let y = 700, k = 0; y < H; y += 46, k++) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); for (let x = (k % 2) * 48; x < W; x += 96) { c.moveTo(x, y); c.lineTo(x, y + 46); } c.stroke(); }
      buried(c, r);
    });
    t.readMask();
    placeProps(t, r, r.shuffle(['crate', 'barrel', 'paint', 'crate', 'barrel']), 6, { scale: (q) => q.range(1, 1.35) });
    // shelving: three staggered levels with stock on top
    const c = t.ctx;
    const shelf = (x, y, w) => {
      for (const bx of [x + 34, x + w - 34]) { c.beginPath(); c.moveTo(bx - 9, y + 12); c.lineTo(bx - 9, y + 58); c.lineTo(bx + 34 * (bx < x + w / 2 ? 1 : -1), y + 12); c.closePath(); ink(c, '#555d6b', 3.5); }
      rrect(c, x, y, w, 24, 4); ink(c, '#a56a38', 4);
      c.lineWidth = 1.8; c.strokeStyle = 'rgba(60,20,20,.5)'; c.beginPath(); for (let i = 0; i < 3; i++) { const a = x + r.range(8, w * 0.4); c.moveTo(a, y + 6 + i * 6); c.lineTo(a + r.range(40, w * 0.5), y + 6 + i * 6); } c.stroke();
      let px = x + 46;
      while (px < x + w - 40) { if (r() < 0.5) { c.save(); c.translate(px, y + 2); PROPS[r.pick(['jar', 'jar', 'bottle', 'paint'])](c, r); c.restore(); px += 104; } else px += 78; }
    };
    [[790, 3], [600, 3], [400, 2]].forEach(([y, k], row) => {
      for (let i = 0; i < k; i++) { const w = r.range(300, 460); const x = lerp(170, W - 170, (i + 0.5 + (row % 2 ? 0.22 : -0.12)) / k) - w / 2 + r.range(-50, 50); shelf(clamp(x, 130, W - 130 - w), y + r.range(-34, 34), w); }
    });
    t.readMask();
  },
  kitchen(t, r) {
    const gaps = r() < 0.5 ? [[820, 960]] : [[1480, 1620]];
    const top = 905;
    paintMass(t, (c) => { rrect(c, 110, top, W - 220, H - top + 40, 14); c.fillStyle = '#fff'; c.fill(); c.globalCompositeOperation = 'destination-out'; for (const [a, b] of gaps) c.fillRect(a, top - 10, b - a, 500); c.globalCompositeOperation = 'source-over'; }, (c) => {
      c.fillStyle = '#e5e0ec'; c.fillRect(0, 0, W, H);
      for (let y = top + 56, k = 0; y < H; y += 74, k++) for (let x = 110; x < W; x += 74) { rrect(c, x + 3, y + 3, 68, 68, 5); ink(c, (k + Math.round(x / 74)) % 2 ? '#58a9b8' : '#f3eee2', 2); }
      c.fillStyle = '#c98a4b'; c.fillRect(0, top - 5, W, 58);
      for (let x = 110; x < W; x += 150) { c.fillStyle = r.pick(['#d99a58', '#bd7c3e', '#cf9050']); c.fillRect(x, top - 5, 150, 58); c.fillStyle = 'rgba(60,20,20,.5)'; c.fillRect(x, top, 2.5, 52); }
      c.strokeStyle = 'rgba(90,40,20,.35)'; c.lineWidth = 2; for (let i = 0; i < 60; i++) { const x = r() * W; const y = top + r.range(6, 48); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 40, y + r.range(-5, 5), x + 90, y); c.stroke(); }
      c.fillStyle = INK; c.fillRect(0, top + 53, W, 4);
    });
    t.readMask();
    const big = r.shuffle(['cake', 'cheese', 'burger', 'melon', 'pancakes', 'toast', 'mug']);
    placeProps(t, r, big, 7, { scale: (q) => q.range(1.05, 1.35), sink: 4 });
    const c = t.ctx; // hanging spice racks
    for (const [x, y, w] of [[r.range(330, 560), r.range(410, 470), 300], [r.range(1060, 1200), r.range(330, 390), 330], [r.range(1620, 1800), r.range(410, 470), 300]]) {
      for (const bx of [x + 20, x + w - 20]) { c.beginPath(); c.moveTo(bx, -10); c.lineTo(bx, y); c.lineWidth = 7; c.strokeStyle = 'rgba(36,19,43,.9)'; c.stroke(); c.lineWidth = 2.5; c.strokeStyle = '#c9d2dc'; c.stroke(); }
      rrect(c, x, y, w, 24, 5); ink(c, '#e8402c', 4); rrect(c, x + 7, y + 5, w - 60, 5, 2.5); c.fillStyle = 'rgba(255,255,255,.35)'; c.fill();
      for (let px = x + 58; px < x + w - 40; px += 92) if (r() < 0.6) { c.save(); c.translate(px, y + 2); c.scale(0.8, 0.8); PROPS[r.pick(['jar', 'bottle', 'mug'])](c, r); c.restore(); }
    }
    t.readMask();
  },
};

// ------------------------------------------------------------------ backdrops

const BGW = 3000;
const BGH = 1500;
function layer(p, paint, k = 0.5) {
  const cv = makeCanvas(BGW * k, BGH * k);
  const c = cv.getContext('2d');
  c.scale(k, k);
  paint(c);
  return { p, canvas: cv, w: BGW, h: BGH };
}
const grad = (c, y0, y1, stops) => { const g = c.createLinearGradient(0, y0, 0, y1); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g; };

const BG = {
  garden: (r) => [
    layer(0, (c) => {
      c.fillStyle = grad(c, 0, 1300, ['#3fb4d8', '#8fdcdc', '#fff0b8']); c.fillRect(0, 0, BGW, BGH);
      ell(c, 2150, 330, 125); c.fillStyle = '#fff7c9'; c.fill(); ell(c, 2150, 330, 96); c.fillStyle = '#ffe26b'; c.fill();
    }),
    layer(0.14, (c) => {
      c.fillStyle = '#74c3b4'; c.beginPath(); c.moveTo(0, BGH); for (let x = 0; x <= BGW; x += 60) c.lineTo(x, 800 + Math.sin(x / 170) * 60 + Math.sin(x / 71) * 26); c.lineTo(BGW, BGH); c.fill();
      c.fillStyle = '#f3dfc0'; c.fillRect(620, 520, 470, 500); poly(c, [580, 530, 855, 330, 1130, 530]); c.fillStyle = '#d9735a'; c.fill();
      for (const [x, y] of [[690, 590], [900, 590], [690, 770]]) { c.fillStyle = '#8fd4e0'; c.fillRect(x, y, 110, 110); c.fillStyle = '#fff'; c.fillRect(x + 51, y, 8, 110); c.fillRect(x, y + 51, 110, 8); }
      c.fillStyle = '#5fae9a'; for (const [x, y, q] of [[1500, 740, 190], [1700, 690, 160], [280, 740, 200], [2500, 720, 230]]) { ell(c, x, y, q); c.fill(); }
    }),
    layer(0.3, (c) => { // picket fence
      c.fillStyle = '#e9f3dc'; c.fillRect(0, 880, BGW, 30); c.fillRect(0, 1060, BGW, 30);
      for (let x = 10; x < BGW; x += 92) { poly(c, [x, 1500, x, 830, x + 32, 782, x + 64, 830, x + 64, 1500]); c.fillStyle = '#fbfff0'; c.fill(); c.fillStyle = 'rgba(80,140,130,.22)'; c.fillRect(x + 46, 830, 18, 700); }
      c.fillStyle = '#5da94e'; c.beginPath(); c.moveTo(0, BGH); for (let x = 0; x <= BGW; x += 40) c.lineTo(x, 1120 + Math.sin(x / 130) * 46 + r() * 20); c.lineTo(BGW, BGH); c.fill();
    }),
    layer(0.55, (c) => { // giant blades and daisies: you are very small
      for (let i = 0; i < 46; i++) { const x = r() * BGW; const h = r.range(380, 880); const l = r.range(-150, 150); c.beginPath(); c.moveTo(x - 24, BGH); c.quadraticCurveTo(x, BGH - h * 0.6, x + l, BGH - h); c.quadraticCurveTo(x + 26, BGH - h * 0.5, x + 28, BGH); c.fillStyle = r.pick(['#3f9447', '#4ea64a', '#358345']); c.fill(); }
      for (const [x, y, q, col] of [[350, 700, 92, '#fff'], [1130, 610, 105, '#ffd0e2'], [1890, 730, 88, '#fff'], [2660, 640, 100, '#ffe08a']]) {
        c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 46, y + 400, x - 20, BGH); c.lineWidth = 22; c.strokeStyle = '#2f7a40'; c.stroke();
        for (let k = 0; k < 13; k++) { const a = (k / 13) * TAU; ell(c, x + Math.cos(a) * q * 0.75, y + Math.sin(a) * q * 0.75, q * 0.52, q * 0.21, a); c.fillStyle = col; c.fill(); c.lineWidth = 3; c.strokeStyle = 'rgba(60,110,110,.25)'; c.stroke(); }
        ell(c, x, y, q * 0.36); c.fillStyle = '#f5a623'; c.fill();
      }
    }),
  ],
  cellar: (r) => [
    layer(0, (c) => {
      c.fillStyle = '#4a4266'; c.fillRect(0, 0, BGW, BGH);
      for (let y = 0, k = 0; y < BGH; y += 58, k++) for (let x = -(k % 2) * 70; x < BGW; x += 140) { rrect(c, x + 4, y + 4, 132, 50, 7); c.fillStyle = r.pick(['#5a5079', '#544a72', '#625783', '#5a5079', '#6b5a80']); c.fill(); }
      c.fillStyle = grad(c, 0, BGH, ['rgba(20,10,45,.45)', 'rgba(20,10,45,0)', 'rgba(20,10,45,.6)']); c.fillRect(0, 0, BGW, BGH);
    }),
    layer(0.14, (c) => {
      for (const x of [520, 2280]) { // barred windows with moonlight
        c.beginPath(); c.moveTo(x - 160, 380); c.lineTo(x - 160, 250); c.arc(x, 250, 160, Math.PI, 0); c.lineTo(x + 160, 380); c.closePath(); c.fillStyle = '#2a2444'; c.fill();
        c.beginPath(); c.moveTo(x - 136, 362); c.lineTo(x - 136, 250); c.arc(x, 250, 136, Math.PI, 0); c.lineTo(x + 136, 362); c.closePath(); c.fillStyle = '#9fd0ea'; c.fill(); ell(c, x + 50, 210, 36); c.fillStyle = '#fffbe0'; c.fill();
        c.fillStyle = '#2a2444'; for (const b of [-78, -4, 70]) c.fillRect(x + b, 100, 11, 270);
        poly(c, [x - 136, 362, x + 136, 362, x + 560, 1500, x - 20, 1500]); c.fillStyle = 'rgba(160,210,240,.09)'; c.fill();
      }
      c.lineWidth = 44; c.strokeStyle = '#38305a'; c.beginPath(); c.moveTo(0, 88); c.lineTo(1450, 88); c.lineTo(1450, 1500); c.stroke(); c.lineWidth = 10; c.strokeStyle = '#7b70a5'; c.beginPath(); c.moveTo(0, 77); c.lineTo(1439, 77); c.stroke();
    }),
    layer(0.36, (c) => { // wine racks and webs in shadow
      c.fillStyle = '#332a52'; c.strokeStyle = '#40366380';
      for (const x of [60, 1000, 1960]) { c.fillStyle = '#332a52'; c.fillRect(x, 560, 640, 940); for (let j = 0; j < 7; j++) for (let i = 0; i < 6; i++) { ell(c, x + 58 + i * 105, 630 + j * 120, 42); c.fillStyle = '#251d40'; c.fill(); if (r() < 0.65) { ell(c, x + 58 + i * 105, 630 + j * 120, 29); c.fillStyle = r.pick(['#4d7a62', '#7a4860', '#4a688f']); c.fill(); ell(c, x + 48 + i * 105, 620 + j * 120, 8); c.fillStyle = 'rgba(255,255,255,.25)'; c.fill(); } } }
      c.strokeStyle = 'rgba(230,225,255,.28)'; c.lineWidth = 3; for (const [x, s] of [[0, 1], [BGW, -1]]) { for (let i = 0; i < 6; i++) { const a = (i / 5) * 1.57; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + s * Math.cos(a) * 440, Math.sin(a) * 440); c.stroke(); } for (let q = 90; q < 440; q += 70) { c.beginPath(); for (let i = 0; i < 6; i++) { const a = (i / 5) * 1.57; c.lineTo(x + s * Math.cos(a) * q, Math.sin(a) * q); } c.stroke(); } }
    }),
  ],
  kitchen: (r) => [
    layer(0, (c) => {
      c.fillStyle = grad(c, 0, BGH, ['#23406e', '#3b6c96', '#6d9fb0']); c.fillRect(0, 0, BGW, BGH);
      for (let y = 420; y < BGH; y += 104) for (let x = 0; x < BGW; x += 104) { rrect(c, x + 4, y + 4, 96, 96, 8); c.fillStyle = r.pick(['rgba(255,255,255,.11)', 'rgba(255,255,255,.15)', 'rgba(255,255,255,.08)']); c.fill(); }
    }),
    layer(0.14, (c) => { // window over the sink
      const x = 960; c.fillStyle = '#e9e3f0'; rrect(c, x - 30, 70, 860, 620, 14); c.fill(); c.fillStyle = grad(c, 90, 680, ['#141a44', '#3f3c80', '#a45f8f']); c.fillRect(x, 100, 800, 560);
      c.fillStyle = '#fff'; for (let i = 0; i < 40; i++) { ell(c, x + r() * 800, 100 + r() * 330, r.range(1.5, 4)); c.fill(); } ell(c, x + 590, 240, 72); c.fillStyle = '#fff3c4'; c.fill(); ell(c, x + 566, 222, 13); c.fillStyle = 'rgba(200,170,120,.4)'; c.fill(); ell(c, x + 614, 262, 19); c.fill();
      c.fillStyle = '#1b1a3a'; for (let i = 0; i < 9; i++) { const h = r.range(100, 240); c.fillRect(x + i * 90, 660 - h, 80, h); c.fillStyle = '#ffd66b'; for (let k = 0; k < 5; k++) if (r() < 0.6) c.fillRect(x + i * 90 + 14 + (k % 2) * 32, 660 - h + 20 + k * 24, 15, 13); c.fillStyle = '#1b1a3a'; }
      c.fillStyle = '#e9e3f0'; c.fillRect(x + 390, 90, 22, 580); c.fillRect(x, 370, 800, 20);
      c.fillStyle = '#d9d3e6'; rrect(c, 80, 130, 620, 1400, 40); c.fill(); c.fillStyle = 'rgba(60,40,110,.16)'; c.fillRect(80, 560, 620, 10); rrect(c, 610, 300, 24, 180, 10); c.fill(); rrect(c, 610, 640, 24, 260, 10); c.fill();
      for (const [a, b, col] of [[200, 260, '#f7c52b'], [330, 340, '#ff7fb0'], [240, 700, '#7cc242']]) { c.save(); c.translate(a, b); c.rotate(r.range(-0.2, 0.2)); c.fillStyle = col; c.fillRect(0, 0, 100, 100); c.restore(); }
    }),
    layer(0.36, (c) => { // hanging pans
      c.fillStyle = '#26365c'; c.fillRect(1950, 180, 950, 20);
      [[2050, 95], [2290, 120], [2560, 80], [2760, 105]].forEach(([x, q]) => { c.fillRect(x - 7, 190, 14, 230); ell(c, x, 420 + q, q); c.fill(); ell(c, x - q * 0.2, 420 + q * 0.8, q * 0.7); c.fillStyle = 'rgba(255,255,255,.08)'; c.fill(); c.fillStyle = '#26365c'; });
      c.fillStyle = '#2b3f6b'; c.fillRect(0, 1130, BGW, 400); c.fillStyle = '#344c7e'; for (let x = 40; x < BGW; x += 420) { rrect(c, x, 1170, 380, 360, 14); c.fill(); } c.fillStyle = '#f7c52b'; for (let x = 200; x < BGW; x += 420) { rrect(c, x, 1190, 60, 13, 6); c.fill(); }
    }),
  ],
  compost: (r) => [
    layer(0, (c) => {
      c.fillStyle = grad(c, 0, 1250, ['#4a2f6e', '#c4577a', '#ff9b5a', '#ffd98a']); c.fillRect(0, 0, BGW, BGH); ell(c, 840, 800, 190); c.fillStyle = '#ffe9a0'; c.fill(); ell(c, 840, 800, 240); c.fillStyle = 'rgba(255,233,160,.25)'; c.fill();
      c.fillStyle = 'rgba(255,190,150,.35)'; for (let i = 0; i < 9; i++) { rrect(c, r() * BGW, r.range(150, 700), r.range(200, 600), r.range(12, 30), 15); c.fill(); }
    }),
    layer(0.14, (c) => {
      c.fillStyle = '#8a3f68'; c.beginPath(); c.moveTo(0, BGH); for (let x = 0; x <= BGW; x += 50) c.lineTo(x, 900 + Math.sin(x / 210) * 90 + Math.sin(x / 67) * 30); c.lineTo(BGW, BGH); c.fill();
      c.fillStyle = '#6d2f5c'; c.fillRect(1980, 560, 420, 700); poly(c, [1930, 570, 2190, 380, 2450, 570]); c.fill(); c.fillStyle = '#ffcf6b'; c.fillRect(2110, 700, 130, 130);
    }),
    layer(0.34, (c) => { // slatted bin
      for (let y = 560; y < BGH; y += 150) { c.fillStyle = '#5a2f3f'; c.fillRect(0, y, BGW, 104); c.fillStyle = 'rgba(255,170,110,.22)'; c.fillRect(0, y, BGW, 10); c.strokeStyle = 'rgba(30,8,30,.35)'; c.lineWidth = 4; for (let i = 0; i < 12; i++) { const x = r() * BGW; c.beginPath(); c.moveTo(x, y + r.range(24, 90)); c.lineTo(x + r.range(80, 260), y + r.range(24, 90)); c.stroke(); } }
      for (const x of [250, 1430, 2620]) { c.fillStyle = '#472235'; c.fillRect(x, 470, 100, BGH); c.fillStyle = '#9c8a8a'; for (let y = 610; y < BGH; y += 150) { ell(c, x + 50, y, 12); c.fill(); } }
    }),
    layer(0.58, (c) => { // leaf litter
      for (let i = 0; i < 40; i++) { const x = r() * BGW; const y = r.range(1130, 1480); const q = r.range(80, 200); c.save(); c.translate(x, y); c.rotate(r.range(-1.6, 1.6)); c.beginPath(); c.moveTo(-q, 0); c.quadraticCurveTo(0, -q * 0.7, q, 0); c.quadraticCurveTo(0, q * 0.7, -q, 0); c.fillStyle = r.pick(['#6a3a34', '#8a4a30', '#5a3a2c', '#7a5a2c', '#4a4a2c']); c.fill(); c.beginPath(); c.moveTo(-q, 0); c.lineTo(q, 0); c.lineWidth = 4; c.strokeStyle = 'rgba(30,10,20,.3)'; c.stroke(); c.restore(); }
    }),
  ],
};

// ------------------------------------------------------------------

/** Generate a whole arena. Same id + seed always gives the same map. */
export function buildMap(id, seed, S = 1.5) {
  const r = makeRng(seed * 2654435761 + id.length * 977);
  const terrain = new Terrain(W, H, S);
  BUILD[id](terrain, r, noise1(seed * 31 + 7));
  return { id, seed, theme: MAPS[id], terrain, layers: BG[id](makeRng(seed + 5)) };
}

/** Pick spread-out standing spots with headroom. */
export function findSpots(t, count, r) {
  const all = surfaces(t, 74, 7, 3).filter(([x, y]) => x > 170 && x < W - 170 && y > 90 && y < WATER_Y - 45 && Math.abs(topDiff(t, x, y)) < 26 && !t.circleHits(x, y - 26, 20));
  const out = [];
  let guard = 0;
  while (out.length < count && all.length && guard++ < 400) {
    let best = null;
    let bd = -1;
    for (let k = 0; k < 9; k++) {
      const s = r.pick(all);
      const d = out.length ? Math.min(...out.map((o) => Math.hypot(o[0] - s[0], (o[1] - s[1]) * 0.8))) : 1;
      if (d > bd) { bd = d; best = s; }
    }
    if (bd < 34 && out.length && guard < 300) continue;
    out.push(best);
  }
  while (out.length < count) out.push([r.range(400, W - 400), 40, 0]); // parachute in from the top
  return out;
}
function topDiff(t, x, y) {
  let a = y; let b = y;
  while (a > y - 40 && t.solid(x - 9, a)) a--;
  while (a < y + 40 && !t.solid(x - 9, a)) a++;
  while (b > y - 40 && t.solid(x + 9, b)) b--;
  while (b < y + 40 && !t.solid(x + 9, b)) b++;
  return a - b;
}

export function drawBackdrop(c, map, cam, vw, vh) {
  const z = 0.62 + cam.z * 0.38 * Math.max(1, vw / 1500);
  for (const l of map.layers) {
    const zz = lerp(Math.max(vw / l.w, vh / l.h) * 1.02, z, Math.min(1, l.p * 1.6));
    let x = vw / 2 - (l.w / 2 + (cam.x - W / 2) * l.p) * zz;
    let y = vh / 2 - (l.h / 2 + (cam.y - H / 2) * l.p * 0.8) * zz;
    x = clamp(x, vw - l.w * zz, 0);
    if (l.p === 0) y = clamp(y, vh - l.h * zz, 0); else y = Math.max(y, vh - l.h * zz);
    c.drawImage(l.canvas, x, y, l.w * zz, l.h * zz);
  }
}
