import { TAU, INK, ink, ell, poly, rnd, clamp, lerp, backOut } from './util.js';

/** Cosmetic particles. Nothing in here affects who wins. */
export class Fx {
  constructor(game) {
    this.g = game;
    this.list = [];
    this.shake = 0;
    this.glow = 0;
    this.glowAt = [0, 0];
    this.ambient = [];
  }

  add(type, x, y, o) {
    if (this.list.length > 650) this.list.splice(0, 40);
    const p = { type, x, y, vx: 0, vy: 0, t: 0, life: 1, r: 5, rot: 0, rv: 0, g: 0, drag: 0, ...o };
    this.list.push(p);
    return p;
  }

  boom(x, y, r, removed) {
    this.shake = Math.max(this.shake, r * 0.32);
    this.glow = 1;
    this.glowAt = [x, y];
    this.add('flash', x, y, { life: 0.12, r: r * 1.5 });
    this.add('ring', x, y, { life: 0.42, r: r * 2.3 });
    const n = clamp(r / 4, 5, 26);
    for (let i = 0; i < n; i++) {
      const a = rnd() * TAU;
      const s = rnd.range(0.3, 1) * r * 4;
      this.add('fire', x, y, { vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: r * rnd.range(0.2, 0.46), life: rnd.range(0.25, 0.5), drag: 5 });
      this.add('smoke', x + Math.cos(a) * r * 0.4, y + Math.sin(a) * r * 0.4, { vx: Math.cos(a) * s * 0.4, vy: Math.sin(a) * s * 0.3 - 40, r: r * rnd.range(0.2, 0.42), life: rnd.range(0.7, 1.5), drag: 2, delay: 0.08 });
    }
    if (removed > 60) {
      const cols = this.g.map.theme.debris;
      for (let i = 0; i < clamp(removed / 130, 4, 40); i++) {
        const a = -Math.PI / 2 + rnd.range(-1.3, 1.3);
        const s = rnd.range(130, 480);
        this.add('chunk', x + rnd.range(-r, r) * 0.6, y, { vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: rnd.range(2.5, 7), color: rnd.pick(cols), life: rnd.range(0.9, 1.9), g: 900, rv: rnd.range(-12, 12), hit: true });
      }
    }
    if (r > 28) this.word(x, y - r * 0.5, r > 90 ? rnd.pick(['KABLAM!', 'GUACED!', 'YIKES!']) : rnd.pick(['BOOM!', 'KAPOW!', 'SPLAT!', 'BLAM!', 'KRUMP!']), r);
  }

  word(x, y, text, r) {
    this.add('word', x + rnd.range(-20, 20), y, { text, r: clamp(r * 0.62, 17, 50), life: 0.85, rot: rnd.range(-0.25, 0.25), vy: -40 });
  }
  number(x, y, text, color) { this.add('num', x + rnd.range(-8, 8), y, { text, color, life: 1.5, vy: -75, drag: 1.4, r: 21 }); }
  goo(x, y, color, n = 10) {
    for (let i = 0; i < n; i++) {
      const a = rnd() * TAU; const s = rnd.range(80, 340);
      this.add('goo', x, y, { vx: Math.cos(a) * s, vy: Math.sin(a) * s - 90, r: rnd.range(2, 5.5), color, g: 800, life: 2, hit: true, splat: true });
    }
  }
  stars(x, y, n = 5) { for (let i = 0; i < n; i++) { const a = rnd() * TAU; this.add('star', x, y, { vx: Math.cos(a) * 170, vy: Math.sin(a) * 170 - 40, r: rnd.range(4, 8), life: 0.6, drag: 2, rv: 8 }); } }
  splash(x, y) {
    const col = this.g.map.theme.water;
    for (let i = 0; i < 26; i++) { const a = -Math.PI / 2 + rnd.range(-0.7, 0.7); const s = rnd.range(150, 520); this.add('drop', x + rnd.range(-14, 14), y, { vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: rnd.range(2, 6), color: rnd.pick(col), g: 900, life: 1.2 }); }
    for (let i = 0; i < 9; i++) this.add('bubble', x + rnd.range(-16, 16), y + rnd.range(20, 80), { vy: rnd.range(-60, -25), r: rnd.range(2, 6), life: rnd.range(0.8, 1.8) });
  }
  dust(x, y, n = 3) { for (let i = 0; i < n; i++) this.add('smoke', x + rnd.range(-8, 8), y, { vx: rnd.range(-40, 40), vy: rnd.range(-30, -5), r: rnd.range(3, 6), life: 0.4, light: true }); }
  poof(x, y) { for (let i = 0; i < 16; i++) { const a = rnd() * TAU; this.add('smoke', x, y, { vx: Math.cos(a) * 130, vy: Math.sin(a) * 130, r: rnd.range(6, 13), life: 0.6, drag: 3, color: rnd.pick(['#ff9ce0', '#b05fe8', '#fff']) }); } }

  step(dt) {
    this.shake *= 0.9;
    this.glow *= 0.9;
    const t = this.g.t;
    for (let i = this.list.length - 1; i >= 0; i--) {
      const p = this.list[i];
      if (p.delay > 0) { p.delay -= dt; continue; }
      p.t += dt;
      if (p.t >= p.life) { this.list.splice(i, 1); continue; }
      p.vy += p.g * dt;
      if (p.drag) { const k = Math.exp(-p.drag * dt); p.vx *= k; p.vy *= k; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.rv * dt;
      if (p.hit && p.t > 0.08 && t.solid(p.x, p.y)) {
        if (p.splat) { t.splat(p.x, p.y, p.r * 1.25, p.color); this.list.splice(i, 1); } else { p.vy *= -0.35; p.vx *= 0.6; p.y -= 3; }
      }
    }
    this.stepAmbient(dt);
  }

  stepAmbient(dt) {
    const kind = this.g.map.theme.ambient;
    if (!this.ambient.length) for (let i = 0; i < (kind === 'fly' ? 14 : 34); i++) this.ambient.push({ x: rnd() * 2400, y: rnd() * 1150, s: rnd(), p: rnd() * TAU });
    const w = this.g.wind;
    for (const a of this.ambient) {
      a.p += dt * (1 + a.s);
      if (kind === 'petal') { a.x += (w * 170 + 12) * (0.5 + a.s) * dt; a.y += (18 + a.s * 22 + Math.sin(a.p * 2) * 18) * dt; }
      else if (kind === 'fly') { a.x += Math.cos(a.p * 2.3 + a.s * 9) * 95 * dt; a.y += Math.sin(a.p * 3.1 + a.s * 5) * 75 * dt; }
      else { a.x += (w * 40 + Math.sin(a.p) * 9) * dt; a.y += (kind === 'steam' ? -16 : 6) * dt; }
      a.x = (a.x + 2500) % 2500; a.y = (a.y + 1200) % 1200;
    }
  }

  drawAmbient(c) {
    const kind = this.g.map.theme.ambient;
    for (const a of this.ambient) {
      if (kind === 'petal') { c.save(); c.translate(a.x, a.y); c.rotate(a.p); ell(c, 0, 0, 6, 3.2 * Math.abs(Math.cos(a.p * 1.7)) + 0.6); c.fillStyle = a.s < 0.5 ? '#ffd0e2' : '#fff'; c.fill(); c.restore(); }
      else if (kind === 'fly') { c.fillStyle = INK; ell(c, a.x, a.y, 2.6); c.fill(); c.fillStyle = 'rgba(255,255,255,.6)'; ell(c, a.x - 2, a.y - 3 + Math.sin(a.p * 60) * 1.5, 2.8, 1.5); c.fill(); ell(c, a.x + 2, a.y - 3 - Math.sin(a.p * 60) * 1.5, 2.8, 1.5); c.fill(); }
      else { ell(c, a.x, a.y, 1.5 + a.s * 2); c.fillStyle = `rgba(255,240,200,${0.12 + 0.2 * Math.abs(Math.sin(a.p))})`; c.fill(); }
    }
  }

  draw(c) {
    for (const p of this.list) {
      if (p.delay > 0) continue;
      const k = p.t / p.life;
      c.save();
      c.translate(p.x, p.y);
      if (p.rot) c.rotate(p.rot);
      switch (p.type) {
        case 'flash': ell(c, 0, 0, p.r * (0.7 + k * 0.5)); c.fillStyle = `rgba(255,253,225,${1 - k})`; c.fill(); break;
        case 'ring': ell(c, 0, 0, p.r * (1 - (1 - k) ** 3)); c.lineWidth = 10 * (1 - k) + 0.5; c.strokeStyle = `rgba(255,255,255,${0.8 * (1 - k)})`; c.stroke(); break;
        case 'fire': ell(c, 0, 0, p.r * (1 - k * 0.7)); ink(c, k < 0.25 ? '#fff6b0' : k < 0.55 ? '#ffb52e' : '#ef5a24', 2); break;
        case 'smoke': c.globalAlpha = (1 - k) * (p.light ? 0.5 : 0.75); ell(c, 0, 0, p.r * (0.6 + k * 0.9)); c.fillStyle = p.color || (p.light ? '#fff3dc' : k < 0.3 ? '#8b7f94' : '#c8c0cf'); c.fill(); break;
        case 'chunk': c.globalAlpha = Math.min(1, (1 - k) * 4); poly(c, [-p.r, -p.r * 0.6, p.r * 0.5, -p.r, p.r, p.r * 0.5, -p.r * 0.4, p.r]); ink(c, p.color, 1.8); break;
        case 'goo': case 'drop': ell(c, 0, 0, p.r); ink(c, p.color, p.type === 'goo' ? 1.5 : 0); break;
        case 'bubble': ell(c, 0, 0, p.r); c.lineWidth = 1.5; c.strokeStyle = `rgba(255,255,255,${0.8 * (1 - k)})`; c.stroke(); break;
        case 'spark': ell(c, 0, 0, p.r * (1 - k)); c.fillStyle = k < 0.4 ? '#fff6b0' : '#ff9d2e'; c.fill(); break;
        case 'star': { c.beginPath(); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; const r = i % 2 ? p.r * 0.45 : p.r; c.lineTo(Math.cos(a) * r * (1 - k * 0.5), Math.sin(a) * r * (1 - k * 0.5)); } c.closePath(); ink(c, '#ffe26b', 1.8); break; }
        case 'tracer': c.beginPath(); c.moveTo(0, 0); c.lineTo(p.tx, p.ty); c.lineWidth = 3 * (1 - k); c.strokeStyle = `rgba(255,246,190,${1 - k})`; c.stroke(); break;
        case 'slash': c.scale(p.face, 1); c.rotate(-p.ang); c.beginPath(); c.arc(0, 0, p.r, -1 + k * 0.7, 0.3 + k * 0.9); c.lineWidth = 13 * (1 - k); c.strokeStyle = `rgba(255,255,255,${0.9 * (1 - k)})`; c.lineCap = 'round'; c.stroke(); break;
        case 'ghost': {
          c.globalAlpha = clamp((1 - k) * 1.5, 0, 0.8); c.translate(Math.sin(p.t * 3) * 9, 0);
          c.beginPath(); c.moveTo(-13, 14); c.lineTo(-13, -5); c.arc(0, -5, 13, Math.PI, 0); c.lineTo(13, 14); c.quadraticCurveTo(8, 8, 4.5, 14); c.quadraticCurveTo(0, 8, -4.5, 14); c.quadraticCurveTo(-8, 8, -13, 14); ink(c, '#fff', 2.4);
          c.fillStyle = INK; for (const x of [-4.5, 4.5]) { ell(c, x, -6, 2, 3); c.fill(); } c.beginPath(); c.moveTo(-3, 2); c.lineTo(3, 2); c.lineWidth = 2; c.stroke();
          ell(c, 0, -26, 9, 2.8); c.lineWidth = 2.6; c.strokeStyle = '#f7c52b'; c.stroke(); break;
        }
        case 'word': {
          const s = backOut(clamp(k * 5, 0, 1)); c.scale(s, s); c.globalAlpha = clamp((1 - k) * 4, 0, 1);
          c.font = `${p.r}px "Bowlby One",Impact,sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
          const w = c.measureText(p.text).width / 2 + p.r * 0.55;
          c.beginPath(); for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU; const q = i % 2 ? 0.86 : 1.18; c.lineTo(Math.cos(a) * w * q, Math.sin(a) * p.r * 1.15 * q); } c.closePath(); ink(c, '#ffd23e', 3.5);
          c.lineWidth = p.r * 0.2; c.strokeStyle = INK; c.strokeText(p.text, 0, 1); c.fillStyle = '#e8402c'; c.fillText(p.text, 0, 1); break;
        }
        case 'num': {
          const s = backOut(clamp(k * 6, 0, 1)); c.scale(s, s); c.globalAlpha = clamp((1 - k) * 3, 0, 1); c.font = `${p.r}px "Bowlby One",Impact,sans-serif`; c.textAlign = 'center';
          c.lineWidth = 6; c.lineJoin = 'round'; c.strokeStyle = INK; c.strokeText(p.text, 0, 0); c.fillStyle = p.color || '#fff'; c.fillText(p.text, 0, 0); break;
        }
        default: break;
      }
      c.restore();
    }
  }
}
export { lerp };
