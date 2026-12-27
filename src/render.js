import { TAU, INK, ink, ell, poly, rrect, limb, clamp, lerp, backOut, rnd } from './util.js';
import { drawBackdrop, W, H } from './maps.js';
import { drawBug, poseFor, EMOTES } from './bugs.js';
import { WEAPONS, SHOTS, trap, stick, boot } from './weapons.js';
import { stepShot, muzzle, DT } from './game.js';

export class Camera {
  constructor() { this.x = W / 2; this.y = H / 2; this.z = 0.5; this.user = 1; this.panX = 0; this.panY = 0; this.punch = null; }
  base(vw, vh) { return Math.max(Math.min(vw / 1330, vh / 610), vw / (W + 260), 0.42); }
  update(dt, f, vw, vh, snap) {
    let { x, y, z } = f;
    let k = 3.6;
    if (this.punch) { this.punch.t -= dt; ({ x, y, z } = this.punch); k = 9; if (this.punch.t <= 0) this.punch = null; } else { x += this.panX; y += this.panY; z *= this.user; }
    z *= this.base(vw, vh);
    z = Math.max(z, vw / (W + 260), vh / (H + 420));
    const a = snap ? 1 : 1 - Math.exp(-k * dt);
    this.z += (z - this.z) * a * (snap ? 1 : 0.8);
    this.x += (x - this.x) * a;
    this.y += (y - this.y) * a;
    const hw = vw / 2 / this.z; const hh = vh / 2 / this.z;
    this.x = hw * 2 > W + 260 ? W / 2 : clamp(this.x, hw - 130, W + 130 - hw);
    this.y = Math.min(this.y, H - 4 - hh + (f.low || 0));
  }
  toWorld(sx, sy, vw, vh) { return { x: (sx - vw / 2) / this.z + this.x, y: (sy - vh / 2) / this.z + this.y }; }
  toScreen(x, y, vw, vh) { return { x: (x - this.x) * this.z + vw / 2, y: (y - this.y) * this.z + vh / 2 }; }
}

function water(c, g, x0, x1, y, back) {
  const col = g.map.theme.water;
  const wave = (yy, amp, sp, off) => { c.beginPath(); c.moveTo(x0, H + 600); for (let x = Math.floor(x0 / 24) * 24; x <= x1 + 24; x += 24) c.lineTo(x, yy + Math.sin(x / 85 + g.now * sp + off) * amp + Math.sin(x / 37 - g.now * sp * 1.4) * amp * 0.35); c.lineTo(x1 + 24, H + 600); c.closePath(); };
  if (back) { wave(y - 9, 5, 1.1, 2); c.fillStyle = col[1]; c.fill(); return; }
  c.save();
  wave(y, 5, 1.5, 0); c.globalAlpha = 0.86; const gr = c.createLinearGradient(0, y, 0, H + 20); gr.addColorStop(0, col[1]); gr.addColorStop(1, col[2]); c.fillStyle = gr; c.fill(); c.globalAlpha = 1;
  c.beginPath(); for (let x = Math.floor(x0 / 24) * 24; x <= x1 + 24; x += 24) c.lineTo(x, y + Math.sin(x / 85 + g.now * 1.5) * 5 + Math.sin(x / 37 - g.now * 2.1) * 1.75); c.lineWidth = 5; c.strokeStyle = col[0]; c.lineCap = 'round'; c.stroke();
  c.fillStyle = 'rgba(255,255,255,.35)'; for (let x = Math.floor(x0 / 170) * 170; x < x1; x += 170) { const q = Math.sin(x * 12.9) * 40; rrect(c, x + q + Math.sin(g.now + x) * 9, y + 17 + Math.abs(q) * 0.5, 38, 3.5, 2); c.fill(); }
  c.restore();
}

function matchbox(c, k, now) {
  c.save(); c.translate(k.x, k.y);
  if (!k.land) {
    c.rotate(Math.sin(now * 2) * 0.12);
    c.lineWidth = 1.6; c.strokeStyle = INK; c.beginPath(); for (const x of [-34, -12, 12, 34]) { c.moveTo(x, -72); c.lineTo(clamp(x, -14, 14), -26); } c.stroke();
    c.beginPath(); c.moveTo(-42, -68); c.quadraticCurveTo(-36, -112, 0, -112); c.quadraticCurveTo(36, -112, 42, -68); c.quadraticCurveTo(21, -80, 0, -70); c.quadraticCurveTo(-21, -80, -42, -68); ink(c, '#fff', 3);
    c.save(); c.clip(); c.fillStyle = '#e8402c'; for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) if ((i + j) % 2) c.fillRect(-42 + i * 22, -114 + j * 16, 22, 16); c.restore();
  }
  if (k.kind === 'health') {
    rrect(c, -17, -26, 34, 26, 5); ink(c, '#fff', 3); rrect(c, -18, -29, 36, 9, 3); ink(c, '#dfe6ee', 3); c.fillStyle = '#e8402c'; c.fillRect(-3, -18, 6, 15); c.fillRect(-7.5, -13.5, 15, 6);
  } else {
    rrect(c, -20, -27, 40, 27, 2); ink(c, '#f4b41a', 3); c.fillStyle = '#6b3b2a'; c.fillRect(-18.5, -7, 37, 5.5); ell(c, 0, -16, 8); ink(c, '#fff3d0', 2);
    c.fillStyle = INK; c.font = '13px "Bowlby One",Impact,sans-serif'; c.textAlign = 'center'; c.fillText('?', 0, -11.5);
  }
  c.restore();
}

function soda(c, k, now) {
  c.save(); c.translate(k.x + (k.t >= 0 ? Math.sin(now * 90) * 2 : 0), k.y);
  rrect(c, -10, -27, 20, 27, 3); ink(c, '#e8402c', 2.8); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-9, -8); c.quadraticCurveTo(0, -20, 9, -13); c.lineTo(9, -8); c.quadraticCurveTo(0, -14, -9, -2); c.fill();
  ell(c, 0, -27, 9.5, 2.8); ink(c, '#c9d2dc', 2.2); poly(c, [-5, -20, 0, -27, 5, -20], false); c.restore();
}

function tomb(c, k) {
  c.save(); c.translate(k.x, k.y); c.rotate(0.06);
  rrect(c, -4.5, -42, 9, 46, 4); ink(c, '#e9c48b', 2.4); rrect(c, -17, -34, 34, 9, 4); ink(c, '#e9c48b', 2.4);
  c.beginPath(); c.moveTo(-4, -24); c.quadraticCurveTo(-14, -20, -11, -12); c.lineWidth = 4; c.strokeStyle = k.color; c.lineCap = 'round'; c.stroke(); c.restore();
}

function pigeon(c, s) {
  c.save(); c.translate(s.x, s.y); c.scale(s.dir * 3, 3); const f = Math.sin(s.t * 17);
  poly(c, [-10, 0, -26, -5, -24, 7, -10, 6]); ink(c, '#6c788b', 1.6); ell(c, 2, 1, 15, 9, -0.12); ink(c, '#8f9db0', 1.6); ell(c, 15, -8, 7); ink(c, '#5d8f8a', 1.6); poly(c, [21, -9, 28, -6, 21, -5]); ink(c, '#f4b41a', 1.3);
  ell(c, 17, -9, 2.6); ink(c, '#fff', 1.2); ell(c, 18, -9, 1.2); c.fillStyle = INK; c.fill(); c.beginPath(); c.moveTo(13, -13); c.lineTo(20, -11.5); c.lineWidth = 1.8; c.stroke();
  c.beginPath(); c.moveTo(-6, -3); c.quadraticCurveTo(-8, -3 - 26 * f, -18, -2 - 32 * f); c.quadraticCurveTo(4, -6 - 26 * f, 9, -2); c.closePath(); ink(c, '#aebccb', 1.6);
  c.restore();
}

function reticle(c, g, cam, mouse) {
  const b = g.active;
  if (g.phase !== 'play' || !b || !b.alive || b.hp <= 0 || g.team.ai) return;
  const id = g.team.weapon; const w = WEAPONS[id];
  if (w.use === 'click') {
    if (!mouse) return;
    c.save(); c.translate(mouse.x, mouse.y);
    if (id === 'stick') { c.rotate(-(g.stickRot || 0)); c.globalAlpha = 0.65; stick(c, 144, 17); } else {
      c.rotate(g.now); c.lineWidth = 7; c.strokeStyle = INK; for (const q of [7, 3.5]) { c.lineWidth = q; c.strokeStyle = q > 4 ? INK : '#fff'; c.beginPath(); for (let i = 0; i < 4; i++) { c.moveTo(Math.cos(i * 1.571) * 11, Math.sin(i * 1.571) * 11); c.lineTo(Math.cos(i * 1.571) * 25, Math.sin(i * 1.571) * 25); } c.stroke(); ell(c, 0, 0, 18); c.stroke(); }
    }
    c.restore(); return;
  }
  if (w.use === 'skip' || w.use === 'drop' || w.use === 'jet' || b.jet > 0 || b.walking) return;
  const ca = b.face * Math.cos(b.aim); const sa = -Math.sin(b.aim); const x0 = b.x; const y0 = b.y - 27;
  if (g.charging) { // growing power cone
    c.save(); c.translate(x0, y0); c.rotate(Math.atan2(sa, ca)); const n = Math.ceil(g.charge * 13);
    for (let i = 0; i < n; i++) { const k = i / 13; ell(c, 30 + i * 9.5, 0, 4 + k * 8.5); ink(c, `hsl(${lerp(52, 4, k)} 95% ${lerp(62, 53, k)}%)`, 2.2); } c.restore();
    if (id !== 'avocado') { // first stretch of the flight path only: aiming is still on you
      const s = SHOTS[w.shot]; const v = s.speed * (0.12 + 0.88 * g.charge) * (g.perk(b, 'ant') ? 1.1 : 1); const m = muzzle(b); const p = { s, x: m.x, y: m.y, vx: ca * v, vy: sa * v, age: 0, owner: b };
      for (let i = 0; i < 34; i++) { if (stepShot(p, g.t, g.wind, []) || p.bounced) break; if (i % 4 === 3 && i > 8) { ell(c, p.x, p.y, 3.6 - i * 0.055); c.fillStyle = `rgba(255,255,255,${1 - i / 40})`; c.fill(); c.lineWidth = 1.2; c.strokeStyle = 'rgba(36,19,43,.6)'; c.stroke(); } }
    }
  }
  const d = w.use === 'melee' ? 62 : 112; c.save(); c.translate(x0 + ca * d, y0 + sa * d);
  for (const [lw, col] of [[6.5, INK], [3, '#fff']]) { c.lineWidth = lw; c.strokeStyle = col; c.lineCap = 'round'; ell(c, 0, 0, 10); c.stroke(); c.beginPath(); for (let i = 0; i < 4; i++) { const a = i * 1.571; c.moveTo(Math.cos(a) * 6, Math.sin(a) * 6); c.lineTo(Math.cos(a) * 15, Math.sin(a) * 15); } c.stroke(); }
  ell(c, 0, 0, 2.2); c.fillStyle = '#e8402c'; c.fill(); c.restore();
}

function wrap(c, text, max) {
  const out = ['']; for (const w of text.split(' ')) { const t = out[out.length - 1] ? `${out[out.length - 1]} ${w}` : w; if (c.measureText(t).width > max && out[out.length - 1]) out.push(w); else out[out.length - 1] = t; } return out;
}

function bubble(c, b, cam, vw, vh) {
  const s = b.say; const p = cam.toScreen(b.x, b.y - 78, vw, vh);
  if (p.x < -60 || p.x > vw + 60 || p.y < -80 || p.y > vh + 90) return;
  const k = backOut(clamp(s.t * 7, 0, 1)) * clamp((s.dur - s.t) * 9, 0, 1); if (k <= 0.02) return;
  const fs = clamp(vw / 62, 15, 21); c.font = `700 ${fs}px "Comic Neue","Comic Sans MS",cursive`; const lines = wrap(c, s.text, fs * 11.5);
  const w = Math.max(...lines.map((l) => c.measureText(l).width)) + fs * 1.3; const h = lines.length * fs * 1.16 + fs * 0.85;
  const x = clamp(p.x, w / 2 + 8, vw - w / 2 - 8); const y = clamp(p.y - 20 - h / 2, h / 2 + 8, vh - h / 2 - 8);
  c.save(); c.translate(x, y); c.scale(k, k);
  c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, Math.min(20, h / 2)); const tx = clamp(p.x - x, -w / 2 + 22, w / 2 - 22); c.lineWidth = 6; c.strokeStyle = INK; c.lineJoin = 'round'; c.stroke();
  poly(c, [tx - 10, h / 2 - 3, tx + 12, h / 2 - 3, tx + (p.x - x - tx) * 0.5, h / 2 + 17]); c.stroke(); c.fillStyle = '#fff'; c.fill(); c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, Math.min(20, h / 2)); c.fill();
  c.fillStyle = INK; c.textAlign = 'center'; c.textBaseline = 'middle'; lines.forEach((l, i) => c.fillText(l, 0, (i - (lines.length - 1) / 2) * fs * 1.16 + 1)); c.restore();
}

function nameTag(c, g, b, cam, vw, vh) {
  const p = cam.toScreen(b.x, b.y - (b.species === 'mantis' || b.species === 'cockroach' ? 88 : 80), vw, vh); if (p.x < -80 || p.x > vw + 80 || p.y < -30 || p.y > vh + 30) return;
  const fs = clamp(17 * cam.z, 12, 18); c.font = `700 ${fs}px "Barlow Condensed","Arial Narrow",sans-serif`; c.textBaseline = 'middle'; c.textAlign = 'left';
  const hp = String(Math.ceil(b.shown)); const w1 = c.measureText(b.name).width; const w2 = c.measureText(hp).width; const pad = fs * 0.42; const w = w1 + w2 + pad * 4; const h = fs * 1.36; const x = p.x - w / 2; const y = p.y - h / 2 + (b === g.active && g.phase !== 'over' ? Math.sin(g.now * 5) * 2.5 - 3 : 0);
  c.fillStyle = INK; c.beginPath(); c.roundRect(x - 2, y - 2, w + 4, h + 4, 5); c.fill(); c.fillStyle = b.team.color; c.beginPath(); c.roundRect(x, y, w1 + pad * 2, h, [4, 0, 0, 4]); c.fill(); c.fillStyle = b.poison ? '#a9ee6b' : '#fff'; c.beginPath(); c.roundRect(x + w1 + pad * 2, y, w2 + pad * 2, h, [0, 4, 4, 0]); c.fill();
  c.fillStyle = b.team.ink; c.fillText(b.name, x + pad, y + h / 2 + 1); c.fillStyle = b.shown < 30 ? '#d42a1a' : INK; c.fillText(hp, x + w1 + pad * 3, y + h / 2 + 1);
  if (b === g.active && ['ready', 'play'].includes(g.phase)) { const q = y - 15 + Math.sin(g.now * 5) * 3; poly(c, [p.x - 11, q - 7, p.x + 11, q - 7, p.x, q + 7]); ink(c, b.team.color, 3); }
}

export function drawWorld(c, g, cam, vw, vh, dpr, mouse) {
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  drawBackdrop(c, g.map, cam, vw, vh);
  const sh = g.freeze > 0 ? 0 : g.fx.shake;
  const sx = sh > 0.4 ? rnd.range(-sh, sh) : 0; const sy = sh > 0.4 ? rnd.range(-sh, sh) : 0;
  c.save(); c.translate(vw / 2 + sx * 0.6, vh / 2 + sy * 0.6); c.scale(cam.z, cam.z); c.translate(-cam.x, -cam.y);
  const x0 = cam.x - vw / 2 / cam.z - 30; const x1 = cam.x + vw / 2 / cam.z + 30; const y0 = cam.y - vh / 2 / cam.z - 30; const y1 = cam.y + vh / 2 / cam.z + 30;

  if (g.map.id === 'cellar') { // swinging bulb
    const a = Math.sin(g.now * 0.9) * 0.16; c.save(); c.translate(W / 2, -260); c.rotate(a); c.beginPath(); c.moveTo(0, -500); c.lineTo(0, 450); c.lineWidth = 5; c.strokeStyle = '#1c1630'; c.stroke();
    c.globalCompositeOperation = 'lighter'; const lg = c.createRadialGradient(0, 480, 10, 0, 480, 760); lg.addColorStop(0, 'rgba(255,205,110,.5)'); lg.addColorStop(0.25, 'rgba(255,180,90,.2)'); lg.addColorStop(1, 'rgba(255,170,80,0)'); c.fillStyle = lg; c.fillRect(-800, -300, 1600, 1600); c.globalCompositeOperation = 'source-over';
    poly(c, [-13, 442, 13, 442, 10, 462, -10, 462]); ink(c, '#555d6b', 3); ell(c, 0, 482, 19, 22); ink(c, '#fff0b0', 3); c.restore();
  }
  water(c, g, x0, x1, g.waterShown, true);
  g.fx.drawAmbient(c);

  const t = g.t; const S = t.S; const tx = clamp(Math.floor(x0), 0, W); const ty = clamp(Math.floor(y0), 0, H); const tw = clamp(Math.ceil(x1), 0, W) - tx; const th = clamp(Math.ceil(y1), 0, H) - ty;
  if (tw > 0 && th > 0) c.drawImage(t.canvas, tx * S, ty * S, tw * S, th * S, tx, ty, tw, th);

  for (const k of g.tombs) tomb(c, k);
  for (const k of g.cans) soda(c, k, g.now);
  for (const k of g.traps) { c.save(); c.translate(k.x, k.y + 1); trap(c, k.snap < 0); c.restore(); }
  for (const k of g.crates) matchbox(c, k, g.now);

  // bugs, with everybody watching whatever is most interesting
  const star = g.shots[g.shots.length - 1] || g.special || (g.dying ? g.dying : null) || g.active;
  for (const b of g.bugs) {
    if (!b.alive && !(b.sink < 2.5)) continue;
    if (b.x < x0 - 60 || b.x > x1 + 60) continue;
    const [an, at] = b.alive ? g.animOf(b) : ['panic', 0];
    let look = { x: 0.6, y: 0 };
    if (b === g.active && g.phase === 'play') look = { x: 0.9, y: -b.aim * 0.8 }; else if (star && star !== b) { const dx = (star.x - b.x) * b.face; const dy = star.y - b.y; const l = Math.hypot(dx, dy) || 1; look = { x: dx / l, y: dy / l }; }
    const p = poseFor(an, at, g.now + b.seed, { look, seed: b.seed, k: g.charge, talk: b.say && b.say.t < b.say.dur * 0.62 ? 1 : 0 });
    let weapon = null;
    if (b === g.active && b.alive && b.hp > 0 && !g.team.hideWeapon && !(b.jet > 0) && !EMOTES.includes(an) && !['deal', 'throw', 'point', 'hurt', 'squash', 'facepalm', 'sad'].includes(an) && (g.phase === 'play' || (g.phase === 'retreat' && (an === 'fire' || an === 'swing')))) { const w = WEAPONS[g.team.weapon]; weapon = { art: w.art, angle: b.aim, kick: an === 'fire' ? 1 - clamp(b.animT / 0.3, 0, 1) : an === 'swing' ? -1.4 * Math.sin(clamp(b.animT / 0.3, 0, 1) * Math.PI) : g.charging ? g.charge * 0.7 : 0 }; }
    c.save(); c.translate(b.x, b.y + 1); if (!b.alive) c.globalAlpha = clamp(2.5 - b.sink, 0, 1);
    drawBug(c, b.species, p, { face: b.face, color: b.team.color, hat: b.hat, rot: b.rot * b.face, weapon, flutter: b === g.active && b.flutter < 0.85 && !b.ground && b.species === 'ladybug', jet: b.jet > 0 ? WEAPONS.jet.art : null, hurt: b.hp < 45 });
    if (an === 'sleep') { c.font = '16px "Bowlby One",Impact,sans-serif'; for (let i = 0; i < 3; i++) { const q = (g.now * 0.5 + i / 3) % 1; c.globalAlpha = 1 - q; c.fillStyle = '#fff'; c.strokeStyle = INK; c.lineWidth = 4; c.strokeText('z', 18 + q * 22, -58 - q * 34); c.fillText('z', 18 + q * 22, -58 - q * 34); } c.globalAlpha = 1; }
    if (b.poison && b.alive) for (let i = 0; i < 3; i++) { const q = (g.now * 0.7 + i / 3) % 1; ell(c, Math.sin(i * 4 + g.now * 2) * 14, -30 - q * 40, 4 * (1 - q) + 1); ink(c, '#8fe04a', 1.5); }
    if (b.walking === false && b.alive && an === 'dizzy') for (let i = 0; i < 3; i++) { const q = g.now * 4 + i * 2.1; ell(c, Math.cos(q) * 22, -66 + Math.sin(q) * 6, 4); ink(c, '#ffe26b', 1.8); }
    c.restore();
  }
  if (g.special?.kind === 'boot') { const s = g.special; if (!s.hit) { const gy = Math.max(200, t.groundBelow(s.x, 0)); c.save(); c.globalAlpha = 0.35 * clamp(s.t, 0, 1); ell(c, s.x, gy, 90 * clamp(s.t, 0.2, 1), 12); c.fillStyle = '#000'; c.fill(); c.restore(); } c.save(); c.translate(s.x - 16, s.y - 78); c.scale(4.2, 4.2); limb(c, (q) => { q.moveTo(-6, -300); q.lineTo(-6, -22); }, 17, '#3f5fa8', 1.8); boot(c); c.restore(); }
  if (g.special?.kind === 'pigeon') pigeon(c, g.special);

  for (const p of g.shots) {
    c.save(); c.translate(p.x, p.y); if (!p.s.spin && p.shot !== 'cracker' && p.shot !== 'seed') { const a = Math.atan2(p.vy, p.vx); if (p.shot === 'wasp' && Math.abs(a) > 1.571) { c.scale(-1, 1); c.rotate(Math.PI - a); } else if (p.shot !== 'egg') c.rotate(a); } else if (p.s.spin) c.rotate(p.rot); p.s.art(c, g.now); c.restore();
    if (p.s.fuse && p.shot !== 'pebble') { const n = Math.ceil(p.fuse); c.font = '19px "Bowlby One",Impact,sans-serif'; c.textAlign = 'center'; c.lineWidth = 5; c.strokeStyle = INK; c.lineJoin = 'round'; c.strokeText(n, p.x, p.y - 24); c.fillStyle = p.fuse < 1.2 ? '#ff5a3c' : '#fff'; c.fillText(n, p.x, p.y - 24); }
  }
  for (const p of g.gas) { const k = p.t / p.life; ell(c, p.x, p.y, p.r); c.fillStyle = `rgba(150,215,70,${0.3 * (1 - k)})`; c.fill(); ell(c, p.x - p.r * 0.2, p.y - p.r * 0.2, p.r * 0.6); c.fillStyle = `rgba(205,245,120,${0.25 * (1 - k)})`; c.fill(); }
  g.fx.draw(c);
  water(c, g, x0, x1, g.waterShown, false);
  reticle(c, g, cam, mouse);
  if (g.fx.glow > 0.03) { c.globalCompositeOperation = 'lighter'; const [gx, gy] = g.fx.glowAt; const q = c.createRadialGradient(gx, gy, 5, gx, gy, 430); q.addColorStop(0, `rgba(255,190,90,${0.42 * g.fx.glow})`); q.addColorStop(1, 'rgba(255,150,60,0)'); c.fillStyle = q; c.fillRect(gx - 430, gy - 430, 860, 860); c.globalCompositeOperation = 'source-over'; }
  c.restore();

  // mood: darkness with a pool of light around the action, plus a soft vignette
  const n = g.map.theme.night; const m = cam.toScreen(g.focus.x, g.focus.y, vw, vh); const rr = Math.max(vw, vh);
  const v = c.createRadialGradient(lerp(vw / 2, m.x, n ? 0.8 : 0), lerp(vh / 2, m.y, n ? 0.8 : 0), rr * 0.2, vw / 2, vh / 2, rr * 0.75); v.addColorStop(0, 'rgba(24,10,50,0)'); v.addColorStop(1, `rgba(24,10,50,${0.24 + n * 0.85})`); c.fillStyle = v; c.fillRect(0, 0, vw, vh);

  if (!g.o.attract || g.phase === 'over') for (const b of g.bugs) if (b.alive && !b.dying && !(b === g.active && (g.charging || b.walking))) nameTag(c, g, b, cam, vw, vh);
  for (const b of g.bugs) if (b.say) bubble(c, b, cam, vw, vh);
}
export { DT, TAU };
