import { TAU, INK, ink, ell, poly, rrect, limb, lerp, clamp, backOut } from './util.js';

/*
 * Every bug is drawn facing right with its feet at (0,0), about 58 units tall.
 * A species supplies body art plus anchor points (head, face, shoulder); poses,
 * faces, arms, hats and headbands are shared so every species can do every gag.
 */

const S = Math.sin;

function legs(c, xs, len, col, phase, w = 4) {
  xs.forEach((x, i) => {
    const s = S(phase + i * 2.4);
    const lift = Math.max(0, S(phase + i * 2.4 + 1.4)) * 5;
    limb(c, (g) => {
      g.moveTo(x, -len);
      g.quadraticCurveTo(x + 3 + s * 3, -len * 0.5, x + s * 7, -2 - lift);
      g.lineTo(x + s * 7 + 4, -2 - lift);
    }, w, col);
  });
}

function antenna(c, x, y, dx, dy, t, col = INK, w = 2.5, tip = 0) {
  const sway = S(t * 3 + x) * 3;
  c.beginPath();
  c.moveTo(x, y);
  c.quadraticCurveTo(x + dx * 0.2, y + dy, x + dx + sway, y + dy + sway * 0.4);
  c.lineWidth = w;
  c.strokeStyle = col;
  c.lineCap = 'round';
  c.stroke();
  if (tip) {
    ell(c, x + dx + sway, y + dy + sway * 0.4, tip);
    c.fillStyle = col;
    c.fill();
  }
}

export const SPECIES = {
  worm: {
    name: 'Worm', team: 'Squirm & Sons', latin: 'Lumbricus sarcasticus', motto: 'Spineless, and proud of it.',
    perk: 'No bones', perkDesc: 'Takes no fall damage.',
    skin: '#f28a9b', dark: '#c95f78', limb: '#f28a9b', pitch: 1.0, voice: 'sine',
    head: { x: 5, y: -45, rx: 15, ry: 14 }, face: { x: 9, y: -46, s: 1 }, sh: { x: 3, y: -27 },
    body(c, p) {
      const q = S(p.leg) * 5;
      const path = (g) => {
        g.moveTo(-30 + q, -11);
        g.quadraticCurveTo(-18, -15 - Math.abs(q), -9, -12);
        g.bezierCurveTo(6, -8, 6, -22, 4, -42);
      };
      limb(c, path, 21, this.skin, 3);
      c.strokeStyle = this.dark;
      c.lineWidth = 2;
      for (const [x, y, a] of [[-26 + q, -11, 1.5], [-19, -13, 1.3], [-11, -13, 1.6], [-3, -12.5, 1.1], [3, -19, 0.4], [4.5, -26, 0.1], [4, -33, 0]]) {
        c.beginPath();
        c.moveTo(x - Math.cos(a) * 9, y - S(a) * 9);
        c.quadraticCurveTo(x + S(a) * 2.5, y + 2.5 * Math.cos(a), x + Math.cos(a) * 9, y + S(a) * 9);
        c.stroke();
      }
      ell(c, 5, -45, 15, 14);
      ink(c, this.skin);
      ell(c, 0, -52, 5, 3, -0.5);
      c.fillStyle = 'rgba(255,255,255,.45)';
      c.fill();
    },
  },

  cockroach: {
    name: 'Cockroach', team: 'Roach Motel', latin: 'Periplaneta smugness', motto: 'Outlived the dinosaurs. Will outlive you.',
    perk: 'Unkillable', perkDesc: 'Survives one fatal hit with 1 HP.',
    skin: '#a9582c', dark: '#6b3018', limb: '#7a3a1c', pitch: 0.72, voice: 'sawtooth',
    head: { x: 6, y: -47, rx: 13, ry: 11 }, face: { x: 9, y: -47, s: 0.95 }, sh: { x: 3, y: -32 },
    body(c, p) {
      antenna(c, 3, -56, -34, -14, p.t);
      antenna(c, 9, -57, -20, -24, p.t + 1);
      legs(c, [-8, 1, 8], 16, this.limb, p.leg, 3.5);
      for (const y of [-20, -28]) {
        limb(c, (g) => { g.moveTo(-10, y); g.lineTo(-20, y - 3 + S(p.t * 4 + y) * 1.5); g.lineTo(-22, y + 6); }, 2.5, this.limb, 2);
      }
      ell(c, -1, -25, 15, 21, 0.14);
      ink(c, this.skin);
      c.save();
      ell(c, -1, -25, 15, 21, 0.14);
      c.clip();
      ell(c, 9, -22, 9, 17, 0.1);
      c.fillStyle = '#d99a5b';
      c.fill();
      c.strokeStyle = this.dark;
      c.lineWidth = 2;
      for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(1, -31 + i * 6); c.lineTo(20, -29 + i * 6); c.stroke(); }
      c.restore();
      c.beginPath(); c.moveTo(-5, -43); c.quadraticCurveTo(-13, -25, -4, -6); c.lineWidth = 2; c.strokeStyle = this.dark; c.stroke();
      ell(c, 6, -47, 13, 11);
      ink(c, '#8a4523');
      ell(c, 0, -53, 4, 2.5, -0.5); c.fillStyle = 'rgba(255,255,255,.3)'; c.fill();
    },
  },

  beetle: {
    name: 'Rhino beetle', team: 'Heavy Duty', latin: 'Dynastes gainsmaximus', motto: 'Skipped leg day. All six of them.',
    perk: 'Armour plated', perkDesc: 'Takes 20% less damage, walks slower.',
    skin: '#2f8f83', dark: '#1a5a5c', limb: '#1f6b68', pitch: 0.5, voice: 'square',
    head: { x: 12, y: -36, rx: 14, ry: 12 }, face: { x: 14, y: -35, s: 1 }, sh: { x: 6, y: -23 },
    body(c, p) {
      legs(c, [-14, -3, 9], 13, this.limb, p.leg, 6);
      ell(c, -5, -26, 23, 22);
      ink(c, this.dark);
      c.beginPath(); c.ellipse(-7, -27, 21, 21, 0, 2.2, 5.6); c.quadraticCurveTo(-4, -26, -20, -9); c.closePath();
      c.fillStyle = this.skin; c.fill();
      c.beginPath(); c.moveTo(10, -43); c.quadraticCurveTo(-10, -32, -22, -11); c.lineWidth = 2.5; c.strokeStyle = INK; c.stroke();
      ell(c, -15, -37, 7, 3.5, -0.75); c.fillStyle = 'rgba(255,255,255,.4)'; c.fill();
      ell(c, 12, -36, 14, 12);
      ink(c, '#3aa598');
      c.beginPath(); c.moveTo(12, -47); c.quadraticCurveTo(16, -66, 33, -68); c.quadraticCurveTo(25, -58, 23, -45); c.closePath();
      ink(c, '#f3dfa8');
      c.beginPath(); c.moveTo(25, -40); c.quadraticCurveTo(32, -43, 34, -51); c.quadraticCurveTo(37, -39, 26, -34); c.closePath();
      ink(c, '#f3dfa8', 2.5);
    },
  },

  ladybug: {
    name: 'Ladybug', team: 'Dot Army', latin: 'Coccinella passivoaggressiva', motto: 'Considered lucky. By other people.',
    perk: 'Flutter', perkDesc: 'Hold jump in the air to hover upwards.',
    skin: '#e8402c', dark: '#a02020', limb: '#33203a', pitch: 1.5, voice: 'triangle', mouthInk: '#ff9d8c',
    head: { x: 14, y: -31, rx: 13, ry: 12 }, face: { x: 17, y: -31, s: 0.95 }, sh: { x: 8, y: -20 },
    body(c, p) {
      antenna(c, 12, -42, 4, -14, p.t, INK, 2.5, 3);
      antenna(c, 18, -41, 12, -11, p.t + 1, INK, 2.5, 3);
      if (p.flutter) {
        for (const k of [0, 1]) {
          ell(c, -14, -44, 20, 7, -0.7 + S(p.t * 60 + k * 3) * 0.5);
          c.fillStyle = 'rgba(220,240,255,.65)'; c.fill(); c.lineWidth = 1.5; c.strokeStyle = INK; c.stroke();
        }
      }
      legs(c, [-15, -3, 9], 10, this.limb, p.leg, 4.5);
      c.beginPath(); c.ellipse(-4, -9, 25, 32, 0, Math.PI, TAU); c.quadraticCurveTo(-4, -2, -29, -9); c.closePath();
      ink(c, this.skin);
      c.save(); c.clip();
      c.fillStyle = INK;
      for (const [x, y, r] of [[-17, -17, 5], [-8, -31, 5], [2, -16, 5.5], [-25, -11, 4], [7, -31, 4.5]]) { ell(c, x, y, r); c.fill(); }
      c.beginPath(); c.moveTo(6, -44); c.quadraticCurveTo(-10, -30, -13, 0); c.lineWidth = 2; c.strokeStyle = INK; c.stroke();
      ell(c, -15, -32, 6, 3, -0.8); c.fillStyle = 'rgba(255,255,255,.5)'; c.fill();
      c.restore();
      ell(c, 14, -31, 13, 12);
      ink(c, '#4a3350');
    },
  },

  spider: {
    name: 'Spider', team: 'Web Support', latin: 'Arachne ofcourseisawthat', motto: 'Have you tried turning it off and biting it?',
    perk: 'Sticky feet', perkDesc: 'Walks up nearly vertical walls.',
    skin: '#8559b8', dark: '#573685', limb: '#6a4599', pitch: 0.85, voice: 'triangle',
    head: { x: 6, y: -34, rx: 18, ry: 16 }, face: { x: 9, y: -36, s: 1.05 }, sh: { x: 7, y: -20 },
    body(c, p) {
      for (let i = 0; i < 3; i++) {
        for (const s of [-1, 1]) {
          const k = S(p.leg + i * 2 + (s > 0 ? 1.5 : 0)) * 4;
          limb(c, (g) => {
            g.moveTo(s * 6, -24);
            g.lineTo(s * (17 + i * 5) + k * 0.3, -36 + i * 9);
            g.lineTo(s * (15 + i * 8) + k, -2 - Math.max(0, k * 0.8));
          }, 3.5, this.limb, 2.2);
        }
      }
      ell(c, -14, -28, 16, 14, -0.3); ink(c, this.dark);
      ell(c, -18, -32, 6, 4, -0.6); c.fillStyle = 'rgba(255,255,255,.25)'; c.fill();
      c.beginPath();
      for (let i = 0; i <= 40; i++) {
        const a = (i / 40) * TAU; const r = i % 2 ? 1.07 : 0.97;
        c.lineTo(6 + Math.cos(a) * 18 * r, -34 + S(a) * 16 * r);
      }
      c.closePath(); ink(c, this.skin);
      for (const [x, y, r] of [[-3, -44, 2.6], [4, -47, 3], [13, -47, 3], [20, -44, 2.4]]) {
        ell(c, x, y, r); ink(c, '#fff', 1.8); ell(c, x + 0.8, y, r * 0.45); c.fillStyle = INK; c.fill();
      }
    },
  },

  mantis: {
    name: 'Mantis', team: 'Pray First', latin: 'Mantis judgementalis', motto: 'Dated. Dined. In that order.',
    perk: 'Black belt', perkDesc: 'Melee weapons hit 50% harder.',
    skin: '#8cc63f', dark: '#4f8a2a', limb: '#74b030', pitch: 1.2, voice: 'sawtooth',
    head: { x: 8, y: -56, rx: 15, ry: 10 }, face: { x: 10, y: -57, s: 1.05 }, sh: { x: 5, y: -37 },
    body(c, p) {
      antenna(c, 4, -64, -12, -16, p.t); antenna(c, 11, -64, 10, -17, p.t + 1);
      legs(c, [-15, -6, 3], 17, this.limb, p.leg, 3.2);
      c.beginPath(); c.moveTo(-34, -13); c.quadraticCurveTo(-16, -31, 4, -23); c.quadraticCurveTo(0, -9, -18, -9); c.closePath(); ink(c, this.dark);
      c.beginPath(); c.moveTo(-31, -16); c.quadraticCurveTo(-14, -32, 3, -26); c.quadraticCurveTo(-8, -16, -31, -16); ink(c, this.skin, 2);
      limb(c, (g) => { g.moveTo(-1, -21); g.quadraticCurveTo(8, -34, 7, -48); }, 9, this.skin, 3);
      c.beginPath(); c.moveTo(-9, -61); c.quadraticCurveTo(8, -72, 26, -61); c.quadraticCurveTo(22, -48, 10, -44); c.quadraticCurveTo(-3, -47, -9, -61); c.closePath();
      ink(c, '#a3d955');
    },
  },

  ant: {
    name: 'Ant', team: 'Union Rules', latin: 'Formica overtimea', motto: 'Lifts 50× their weight. Never lets it go.',
    perk: 'Strong arm', perkDesc: 'Throws and shoots 20% further.',
    skin: '#c8452f', dark: '#7f2219', limb: '#7f2219', pitch: 1.35, voice: 'square',
    head: { x: 10, y: -42, rx: 16, ry: 13 }, face: { x: 13, y: -42, s: 1 }, sh: { x: 3, y: -26 },
    body(c, p) {
      for (const k of [0, 8]) {
        limb(c, (g) => { g.moveTo(5 + k, -52); g.lineTo(7 + k * 1.5, -65 + S(p.t * 4 + k) * 2); g.lineTo(17 + k * 1.5, -67 + S(p.t * 5 + k) * 3); }, 2, '#7f2219', 1.6);
      }
      legs(c, [-8, 0, 8], 17, this.limb, p.leg, 3.5);
      ell(c, -19, -18, 15, 12, 0.35); ink(c, this.dark);
      c.beginPath(); c.moveTo(-22, -29); c.quadraticCurveTo(-26, -18, -21, -8); c.moveTo(-14, -28); c.quadraticCurveTo(-17, -18, -13, -8); c.lineWidth = 2; c.strokeStyle = INK; c.stroke();
      ell(c, 0, -24, 9.5, 10); ink(c, this.skin);
      ell(c, 10, -42, 16, 13); ink(c, this.skin);
      c.beginPath(); c.moveTo(18, -33); c.quadraticCurveTo(30, -33, 27, -25); c.quadraticCurveTo(23, -29, 15, -30); c.closePath(); ink(c, '#f3dfa8', 2.2);
      ell(c, 3, -49, 5, 3, -0.5); c.fillStyle = 'rgba(255,255,255,.35)'; c.fill();
    },
  },

  snail: {
    name: 'Snail', team: 'Not A Bug', latin: 'Helix technicallyamollusc', motto: 'Not technically a bug. Don’t bring it up.',
    perk: 'Home owner', perkDesc: 'Explosions fling it half as far.',
    skin: '#d8c24a', dark: '#8f7a22', limb: '#d8c24a', pitch: 0.62, voice: 'sine',
    head: { x: 17, y: -30, rx: 12, ry: 11 }, face: { x: 20, y: -31, s: 0.95, stalk: 20 }, sh: { x: 11, y: -18 },
    body(c, p) {
      const q = S(p.leg) * 3;
      c.beginPath(); c.moveTo(-33 - q, -1); c.quadraticCurveTo(-18, -14, 4, -13); c.quadraticCurveTo(6, -28, 10, -34); c.lineTo(26, -30);
      c.quadraticCurveTo(22, -10, 26 + q, -1); c.closePath(); ink(c, this.skin);
      ell(c, 17, -30, 12, 11); c.fillStyle = this.skin; c.fill();
      ell(c, 17, -30, 12, 11, 0, -2.6, 1.2); ink(c, null);
      ell(c, -9, -28, 21, 21); ink(c, '#e07b39');
      c.beginPath();
      for (let i = 0; i < 44; i++) { const a = i * 0.32 + 0.6; const r = 19 - i * 0.42; c.lineTo(-9 + Math.cos(a) * r, -28 + S(a) * r); }
      c.lineWidth = 3; c.strokeStyle = '#9c4a1c'; c.stroke();
      ell(c, -16, -40, 6, 3, -0.6); c.fillStyle = 'rgba(255,255,255,.5)'; c.fill();
    },
  },
};
export const SPECIES_IDS = Object.keys(SPECIES);

// ------------------------------------------------------------------ faces

function drawFace(c, sp, p) {
  const f = sp.face;
  c.save();
  c.translate(f.x, f.y);
  c.scale(f.s, f.s);
  const up = f.stalk || 0;
  if (up) {
    for (const x of [-6, 6]) limb(c, (g) => { g.moveTo(x * 0.6 - 2, -4); g.lineTo(x, -up + 4); }, 4, sp.skin, 2);
  }
  for (const side of [-1, 1]) {
    const x = side * 6.2;
    const y = -3 - up;
    const rx = 6 + (p.wide || 0) * 1.5;
    const ry = 7.2 + (p.wide || 0) * 2.2;
    if (p.eye === 'x') {
      c.beginPath(); c.moveTo(x - 4, y - 4); c.lineTo(x + 4, y + 4); c.moveTo(x + 4, y - 4); c.lineTo(x - 4, y + 4);
      c.lineWidth = 5.5; c.strokeStyle = '#fff'; c.lineCap = 'round'; c.stroke(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke();
      continue;
    }
    ell(c, x, y, rx, ry);
    ink(c, '#fff', 2.2);
    if (p.eye === 'spiral') {
      c.beginPath();
      for (let i = 0; i < 26; i++) { const a = i * 0.5 + p.t * 9 * side; c.lineTo(x + Math.cos(a) * i * 0.2, y + S(a) * i * 0.23); }
      c.lineWidth = 1.5; c.strokeStyle = INK; c.stroke();
    } else if (p.eye === 'happy' || p.eye === 'shut') {
      ell(c, x, y, rx, ry); c.fillStyle = sp.skin; c.fill(); c.lineWidth = 2; c.strokeStyle = INK; c.stroke();
      const d = p.eye === 'happy' ? -1 : 1;
      c.beginPath(); c.moveTo(x - 4.5, y - d); c.quadraticCurveTo(x, y + 5 * d, x + 4.5, y - d); c.lineWidth = 2.8; c.stroke();
    } else {
      const lx = clamp(p.look.x, -1, 1) * 2.8;
      const ly = clamp(p.look.y, -1, 1) * 3.2;
      const pr = p.wide ? 1.9 : 3;
      ell(c, x + lx, y + ly, pr, pr * 1.2); c.fillStyle = INK; c.fill();
      if (!p.wide) { ell(c, x + lx - 1, y + ly - 1.2, 1); c.fillStyle = '#fff'; c.fill(); }
      const lid = clamp(p.lid, 0, 1);
      if (lid > 0.02) {
        c.save(); ell(c, x, y, rx, ry); c.clip();
        c.fillStyle = sp.skin; c.fillRect(x - 9, y - ry - 1, 18, (ry * 2 + 2) * lid);
        c.beginPath(); c.moveTo(x - 9, y - ry - 1 + (ry * 2 + 2) * lid); c.lineTo(x + 9, y - ry - 1 + (ry * 2 + 2) * lid); c.lineWidth = 2; c.strokeStyle = INK; c.stroke();
        c.restore(); ell(c, x, y, rx, ry); c.lineWidth = 2.2; c.stroke();
      }
    }
    // brow: positive = angry, negative = worried
    const b = p.brow + (p.browSplit ? side * p.browSplit : 0);
    c.beginPath(); c.moveTo(x - 5.5, y - ry - 2.5 + b * side * -4); c.lineTo(x + 5.5, y - ry - 2.5 + b * side * 4);
    c.lineWidth = 3.4; c.strokeStyle = INK; c.lineCap = 'round'; c.stroke();
  }
  // mouth
  const my = up ? 0 : 7.5;
  const mi = sp.mouthInk || INK;
  c.lineWidth = 2.6; c.strokeStyle = mi; c.lineCap = c.lineJoin = 'round';
  const open = p.talk > 0 ? (0.35 + 0.65 * Math.abs(S(p.t * 21))) * p.talk : 0;
  const shape = open ? 'talk' : p.mouth;
  c.beginPath();
  if (shape === 'talk' || shape === 'o' || shape === 'grin' || shape === 'scream') {
    if (shape === 'grin') { c.moveTo(-6, my - 1); c.quadraticCurveTo(0, my, 7, my - 2); c.quadraticCurveTo(4, my + 8, -1, my + 7); c.quadraticCurveTo(-6, my + 5, -6, my - 1); }
    else c.ellipse(0.5, my + 2, shape === 'scream' ? 5.5 : 4, shape === 'talk' ? 1 + open * 4 : shape === 'scream' ? 5.5 + S(p.t * 40) : 3.4, 0, 0, TAU);
    c.fillStyle = '#5b1526'; c.fill(); c.lineWidth = 2.2; c.stroke();
    if (shape !== 'o') { c.save(); c.clip(); ell(c, 1, my + 7, 4, 2.6); c.fillStyle = '#ff6f7d'; c.fill(); c.restore(); }
  } else if (shape === 'grit') {
    c.roundRect(-6, my - 1, 12, 6, 2); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 2; c.stroke();
    c.beginPath(); for (const x of [-3, 0, 3]) { c.moveTo(x, my - 1); c.lineTo(x, my + 5); } c.moveTo(-6, my + 2); c.lineTo(6, my + 2); c.lineWidth = 1; c.stroke();
  } else if (shape === 'smirk') { c.moveTo(-4, my + 2); c.quadraticCurveTo(3, my + 4, 7, my - 2); c.stroke(); }
  else if (shape === 'sad') { c.moveTo(-5, my + 4); c.quadraticCurveTo(0, my - 2, 6, my + 4); c.stroke(); }
  else if (shape === 'flat') { c.moveTo(-5, my + 2); c.lineTo(6, my + 2); c.stroke(); }
  else if (shape === 'wobble') { c.moveTo(-6, my + 2); c.quadraticCurveTo(-3, my - 2, 0, my + 2); c.quadraticCurveTo(3, my + 6, 6, my + 2); c.stroke(); }
  else { c.moveTo(-5, my); c.quadraticCurveTo(1, my + 5, 6, my - 1); c.stroke(); }

  if (p.sweat) {
    for (const k of [0, 1]) {
      const q = (p.t * 1.6 + k * 0.5) % 1;
      ell(c, -13 - q * 6, -8 - up + q * 14 - k * 5, 2, 3.2, 0.4); c.globalAlpha = 1 - q; ink(c, '#8fd8ff', 1.4); c.globalAlpha = 1;
    }
  }
  if (p.glasses > 0) {
    const g = clamp(p.glasses, 0, 1);
    const gy = Math.round(lerp(-90, -7 - up, 1 - (1 - g) ** 2));
    c.fillStyle = '#0c0c12';
    c.fillRect(-15, gy, 30, 3);
    for (const ox of [-13, 2]) { c.fillRect(ox, gy, 12, 7); c.fillRect(ox + 2, gy + 7, 8, 2); }
    c.fillStyle = '#fff';
    for (const ox of [-11, 4]) { c.fillRect(ox, gy + 2, 2, 2); c.fillRect(ox + 2, gy + 4, 2, 2); }
  }
  c.restore();
}

function headband(c, sp, color, t) {
  const h = sp.head;
  const y = h.y - h.ry * 0.62;
  for (const k of [0, 1]) {
    c.beginPath(); c.moveTo(h.x - h.rx * 0.75, y + 1);
    c.quadraticCurveTo(h.x - h.rx - 6, y - 3 + k * 6, h.x - h.rx - 13, y + 2 + k * 7 + S(t * 6 + k) * 3);
    c.lineWidth = 7; c.strokeStyle = INK; c.lineCap = 'round'; c.stroke(); c.lineWidth = 4; c.strokeStyle = color; c.stroke();
  }
  c.beginPath();
  const w = h.rx * 0.86;
  c.moveTo(h.x - w, y - 2); c.quadraticCurveTo(h.x, y - 7, h.x + w, y - 2); c.lineTo(h.x + w + 1, y + 3.5); c.quadraticCurveTo(h.x, y - 1, h.x - w - 1, y + 3.5); c.closePath();
  ink(c, color, 2.2);
}

export const HATS = ['none', 'cap', 'thimble', 'party', 'propeller', 'crown', 'none', 'leaf'];
function drawHat(c, sp, hat, color, t) {
  if (!hat || hat === 'none' || sp === SPECIES.beetle || sp === SPECIES.snail) return;
  const h = sp.head;
  c.save();
  c.translate(h.x - 1, h.y - h.ry * 0.86);
  if (sp === SPECIES.mantis) c.translate(0, -3);
  c.rotate(-0.1);
  if (hat === 'cap') { // bottle-cap helmet
    c.beginPath(); c.moveTo(-14, 1); c.quadraticCurveTo(-13, -10, 0, -10); c.quadraticCurveTo(13, -10, 14, 1);
    for (let i = 0; i < 7; i++) c.lineTo(14 - (i + 0.5) * 4, i % 2 ? 1 : 4);
    c.closePath(); ink(c, color, 2.5);
    ell(c, 0, -5, 3); c.fillStyle = 'rgba(255,255,255,.7)'; c.fill();
  } else if (hat === 'thimble') {
    poly(c, [-10, 1, -7, -16, 7, -16, 10, 1]); ink(c, '#c9d2dc', 2.5);
    c.fillStyle = 'rgba(36,19,43,.4)'; for (let i = 0; i < 9; i++) { ell(c, -4.5 + (i % 3) * 4.5, -12 + Math.floor(i / 3) * 4, 1); c.fill(); }
  } else if (hat === 'party') {
    poly(c, [-9, 1, 1, -23, 10, 1]); ink(c, color, 2.5);
    c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(-5, -7); c.lineTo(6, -4); c.moveTo(-2, -14); c.lineTo(3, -12); c.stroke();
    ell(c, 1, -23, 4); ink(c, '#fff', 2);
  } else if (hat === 'propeller') {
    c.beginPath(); c.arc(0, 1, 11, Math.PI, TAU); c.closePath(); ink(c, color, 2.5);
    c.beginPath(); c.moveTo(0, -10); c.lineTo(0, -15); c.lineWidth = 2.5; c.stroke();
    ell(c, 0, -15, 12 * Math.abs(S(t * 7)) + 2, 2.5); ink(c, '#f4c430', 1.8);
  } else if (hat === 'crown') {
    poly(c, [-10, 1, -12, -12, -5, -6, 0, -15, 5, -6, 12, -12, 10, 1]); ink(c, '#f7c52b', 2.5);
  } else if (hat === 'leaf') {
    c.beginPath(); c.moveTo(-15, 1); c.quadraticCurveTo(-4, -19, 18, -5); c.quadraticCurveTo(4, 5, -15, 1); ink(c, '#5fae3c', 2.5);
    c.beginPath(); c.moveTo(-13, 0); c.quadraticCurveTo(0, -8, 14, -5); c.lineWidth = 1.5; c.stroke();
  }
  c.restore();
}

// ------------------------------------------------------------------ poses

/** Durations of one-shot gestures. Anything missing loops until replaced. */
export const ANIM_LEN = {
  fire: 0.45, swing: 0.4, throw: 0.4, hurt: 0.9, facepalm: 2.1, laugh: 2, shrug: 1.7, clap: 2.2, dance: 3, dab: 1.6, deal: 2.8, sad: 2, flex: 1.8, point: 1.6, wave: 1.5, squash: 1.8,
};
export const EMOTES = ['dance', 'dab', 'laugh', 'flex', 'shrug', 'wave'];

/** Turn an animation name and clock into body transforms, hands and expression. */
export function poseFor(name, t, now, o = {}) {
  const p = {
    t: now, leg: 0, dy: 0, sx: 1, sy: 1, rot: 0, hR: [11, 13], hL: [-9, 13],
    look: o.look || { x: 0.6, y: 0 }, eye: 'open', lid: 0.12, brow: 0, browSplit: 0, wide: 0, mouth: 'smile', talk: 0, sweat: 0, glasses: 0,
  };
  const br = S(now * 2.6 + (o.seed || 0));
  p.sy = 1 + br * 0.022;
  p.sx = 1 - br * 0.018;
  if ((now * 0.37 + (o.seed || 0)) % 1 < 0.035) p.lid = 1; // blink
  switch (name) {
    case 'walk': p.leg = now * 17; p.dy = -Math.abs(S(now * 17)) * 2.5; p.rot = 0.05; p.hR = [9 + S(now * 17) * 6, 11]; p.hL = [-7 - S(now * 17) * 6, 11]; break;
    case 'jump': p.sy = 1.1; p.sx = 0.93; p.hR = [15, -9]; p.hL = [-13, -7]; p.wide = 0.5; p.mouth = 'o'; p.leg = 1.2; break;
    case 'fall': p.leg = now * 25; p.hR = [15 + S(now * 28) * 4, -14 + S(now * 31) * 5]; p.hL = [-15 + S(now * 30) * 4, -14 + S(now * 26) * 5]; p.wide = 1; p.mouth = 'scream'; p.brow = -0.8; break;
    case 'aim': p.brow = 0.7; p.lid = 0.25; p.mouth = 'smirk'; break;
    case 'charge': p.brow = 1; p.lid = 0.3; p.mouth = 'grit'; p.sweat = 1; p.dy = S(now * 60) * (0.5 + (o.k || 0) * 1.4); p.rot = -0.12 * (o.k || 0); p.sy = 1 - 0.1 * (o.k || 0); p.sx = 1 + 0.08 * (o.k || 0); break;
    case 'fire': { const k = 1 - clamp(t / 0.45, 0, 1); p.rot = -0.35 * k; p.sx = 1 + 0.18 * k; p.sy = 1 - 0.15 * k; p.brow = 1; p.mouth = 'scream'; p.wide = k * 0.6; break; }
    case 'throw': case 'swing': { const k = clamp(t / 0.35, 0, 1); p.rot = lerp(-0.4, 0.35, backOut(k)); p.brow = 1; p.mouth = 'grit'; p.hR = [lerp(-10, 22, k), lerp(-16, 2, k)]; break; }
    case 'hurt': { const k = clamp(t / 0.9, 0, 1); p.eye = k < 0.7 ? 'spiral' : 'open'; p.mouth = 'wobble'; p.brow = -1; p.sx = 1 + S(t * 34) * 0.14 * (1 - k); p.sy = 1 - S(t * 34) * 0.14 * (1 - k); p.hR = [15, -7 + S(t * 28) * 5]; p.hL = [-14, -7 - S(t * 28) * 5]; break; }
    case 'dizzy': p.eye = 'spiral'; p.mouth = 'wobble'; p.rot = S(now * 3.2) * 0.16; p.brow = -0.7; p.hR = [10, 15]; p.hL = [-10, 15]; break;
    case 'panic': p.wide = 1; p.mouth = 'scream'; p.brow = -1; p.dy = -Math.abs(S(now * 14)) * 4; p.hR = [23 + S(now * 24) * 4, -18]; p.hL = [-19 - S(now * 24) * 4, -18]; p.sweat = 1; break;
    case 'dance': { const s = S(t * 9); p.rot = s * 0.16; p.dy = -Math.abs(S(t * 9)) * 5; p.leg = t * 9; p.eye = 'happy'; p.mouth = 'grin'; const f = Math.floor(t * 2.86) % 2 ? 1 : -1; p.hR = [-s * 18 + 2, f > 0 ? 8 : 3]; p.hL = [-s * 18 - 2, f > 0 ? 3 : 8]; break; }
    case 'dab': { const k = backOut(clamp(t * 5, 0, 1)); p.rot = 0.22 * k; p.hR = [lerp(10, -24, k), lerp(12, -24, k)]; p.hL = [lerp(-9, 8, k), lerp(12, -15, k)]; p.eye = 'shut'; p.mouth = 'smirk'; p.brow = 0.6; break; }
    case 'laugh': p.eye = 'happy'; p.mouth = 'grin'; p.dy = -Math.abs(S(t * 13)) * 4; p.rot = -0.13 + S(t * 13) * 0.05; p.hR = [22, 2 + S(t * 13) * 3]; p.hL = [3, 9]; break;
    case 'facepalm': { const k = clamp(t * 4, 0, 1); p.eye = 'shut'; p.mouth = 'sad'; p.brow = -0.4; p.rot = 0.12 * k + S(t * 7) * 0.05 * k; p.hR = [lerp(11, 9, k), lerp(13, -17, k)]; break; }
    case 'shrug': { const k = backOut(clamp(t * 4, 0, 1)); p.hR = [11 + 9 * k, 13 - 15 * k]; p.hL = [-9 - 9 * k, 13 - 15 * k]; p.browSplit = 0.8; p.lid = 0.4; p.mouth = 'flat'; p.dy = 1.5 * k; break; }
    case 'clap': { const s = Math.abs(S(t * 5)); p.hR = [13 + s * 8, 0]; p.hL = [9 - s * 6, 0]; p.lid = 0.5; p.mouth = 'flat'; p.brow = 0.2; break; } // slow, sarcastic
    case 'deal': p.glasses = t * 1.6; p.mouth = 'smirk'; p.brow = 0.3; p.lid = 0.3; p.hR = [8, 7]; p.hL = [-3, 6]; p.rot = -0.06; break;
    case 'flex': { const s = S(t * 8); p.hR = [24, -13 + s * 2]; p.hL = [-21, -13 + s * 2]; p.brow = 0.9; p.mouth = 'grit'; p.sx = 1.07 + s * 0.03; break; }
    case 'point': p.hR = [27, -5]; p.mouth = 'grin'; p.eye = 'happy'; p.rot = 0.05; break;
    case 'wave': p.hR = [15 + S(t * 15) * 6, -19]; p.mouth = 'grin'; break;
    case 'sad': p.brow = -1; p.lid = 0.4; p.mouth = 'sad'; p.look = { x: 0, y: 1 }; p.sy = 0.94; break;
    case 'sleep': p.eye = 'shut'; p.mouth = 'o'; p.rot = 0.08 + S(now * 1.5) * 0.04; p.sy = 1 + S(now * 1.5) * 0.05; break;
    case 'squash': { const k = clamp(t / 1.8, 0, 1); const q = k < 0.6 ? 0.22 : lerp(0.22, 1, backOut((k - 0.6) / 0.4)); p.sy = q; p.sx = 1 + (1 - q) * 0.75; p.eye = 'x'; p.mouth = 'flat'; break; }
    case 'dead': p.eye = 'x'; p.mouth = 'wobble'; p.rot = S(now * 40) * 0.05; p.sx = p.sy = 1 + clamp(t, 0, 1) * 0.25; break;
    case 'fly': p.rot = 0.12; p.hR = [12, 4]; p.hL = [-10, 6]; p.mouth = 'grin'; p.leg = 1 + S(now * 9) * 0.6; break;
    default: break;
  }
  Object.assign(p, o.set);
  if (o.talk) p.talk = o.talk;
  return p;
}

/**
 * o: { face:±1, color, hat, rot, weapon:{ art, angle, kick }, flutter, green, alpha }
 */
export function drawBug(c, species, p, o = {}) {
  const sp = SPECIES[species];
  c.save();
  c.scale(o.face || 1, 1);
  if (o.rot) { c.translate(0, -24); c.rotate(o.rot); c.translate(0, 24); }
  c.translate(0, p.dy);
  c.rotate(p.rot);
  c.scale(p.sx, p.sy);
  p.flutter = o.flutter;
  const sh = sp.sh;
  const arm = (hx, hy, back) => {
    const ox = back ? -5 : 2;
    limb(c, (g) => { g.moveTo(sh.x + ox, sh.y); g.quadraticCurveTo(sh.x + ox + (hx - ox) * 0.4 + (back ? -4 : 4), sh.y + hy * 0.5 + 4, sh.x + hx, sh.y + hy); }, 3.6, sp.limb, 2);
    ell(c, sh.x + hx, sh.y + hy, 4.6); ink(c, sp.limb, 2.2);
  };
  if (!o.weapon) arm(p.hL[0], p.hL[1], true);
  sp.body(c, p);
  if (o.color) headband(c, sp, o.color, p.t);
  drawHat(c, sp, o.hat, o.color || '#e8402c', p.t);
  if (o.jet) { c.save(); c.translate(sh.x - 17, sh.y - 2); o.jet(c, p.t); c.restore(); }
  drawFace(c, sp, p);
  if (o.hurt) { c.save(); c.translate(sp.head.x - sp.head.rx * 0.55, sp.head.y + 1); c.rotate(-0.7); rrect(c, -7, -2.6, 14, 5.2, 2.4); ink(c, '#f6c9a0', 1.6); c.fillStyle = '#e59f77'; c.fillRect(-2.4, -1.8, 4.8, 3.6); c.restore(); }
  if (o.weapon) {
    const w = o.weapon;
    c.save();
    c.translate(sh.x + 4, sh.y + 2);
    c.rotate(-w.angle);
    c.translate(12 - (w.kick || 0) * 9, 0);
    w.art(c, p.t);
    c.restore();
    const ca = Math.cos(w.angle); const sa = -S(w.angle); const k = 13 - (w.kick || 0) * 9;
    arm(4 + ca * k, 2 + sa * k + 1, false);
  } else arm(p.hR[0], p.hR[1], false);
  c.restore();
}

/** Small standalone portrait, used for icons and menus. */
export function drawPortrait(canvas, species, color, anim, t, hat = 'none', size = 1) {
  const c = canvas.getContext('2d');
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, canvas.width, canvas.height);
  const k = (canvas.height / 92) * size;
  c.translate(canvas.width / 2, canvas.height * 0.93);
  c.scale(k, k);
  drawBug(c, species, poseFor(anim, t % (ANIM_LEN[anim] || 1e9), t), { color, hat });
}
