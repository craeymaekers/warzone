import { clamp, dist, rnd } from './util.js';
import { WEAPONS, SHOTS } from './weapons.js';
import { stepShot, stepWalk, DT } from './game.js';
import { W } from './maps.js';

const LEVELS = {
  easy: { aim: 0.13, power: 0.12, spots: 1, think: 1.1 },
  normal: { aim: 0.045, power: 0.045, spots: 3, think: 0.8 },
  hard: { aim: 0.01, power: 0.01, spots: 5, think: 0.55 },
};

/**
 * A computer player. It fakes thousands of shots with the real physics, picks the
 * most hurtful one, then wobbles its aim depending on difficulty. It presses the
 * same controls a human does.
 */
export class Bot {
  constructor(game, team) { this.g = game; this.team = team; this.lv = LEVELS[team.ai] || LEVELS.normal; }
  reset() { this.state = 'think'; this.t = 0; this.job = null; this.best = null; this.fireT = 0; this.stuck = 0; }

  update(c) {
    const g = this.g;
    const b = g.active;
    this.t += DT;
    c.move = 0; c.jumpHeld = false; c.aimD = 0;
    if (g.phase === 'retreat') { c.fire = false; this.flee(c, b); return; }
    if (this.state === 'think') {
      this.job ||= this.plan(b);
      const end = performance.now() + 5;
      let r;
      do r = this.job.next(); while (!r.done && performance.now() < end);
      if (r.done && this.t > this.lv.think) { this.state = 'walk'; this.t = 0; this.decide(b); }
      return;
    }
    const p = this.best;
    if (this.state === 'walk') {
      if (Math.abs(b.x - p.x) <= 1.5 || this.t > 7 || this.stuck > 40) { if (b.ground) { this.state = 'aim'; this.t = 0; g.select(p.weapon); this.a0 = b.aim; if (Math.abs(b.x - p.x) > 12) this.salvage(b); } return; }
      const x = b.x;
      c.move = p.x > b.x ? 1 : -1;
      this.stuck = this.lastX === x ? this.stuck + 1 : 0;
      this.lastX = x;
      return;
    }
    if (this.state === 'aim') {
      b.face = p.face;
      const k = clamp(this.t / 0.75, 0, 1);
      b.aim = this.a0 + (p.angle - this.a0) * k * k * (3 - 2 * k) + Math.sin(this.t * 9) * 0.05 * (1 - k);
      c.aimTo = p.target ? { ...p.target } : null;
      if (k >= 1 && this.t > 0.95) { this.state = 'fire'; this.t = 0; }
      return;
    }
    // fire
    b.aim = p.angle; b.face = p.face;
    const use = WEAPONS[p.weapon].use;
    if (g.team.weapon !== p.weapon && !g.charging) { this.state = 'aim'; p.weapon = g.team.weapon; if (this.t > 1) g.finish(); return; }
    if (use === 'charge') c.fire = !(g.charging && g.charge >= p.power - 0.001);
    else if (use === 'hold') c.fire = true;
    else c.fire = this.t % 0.55 < 0.15;
    if (this.t > 5) g.finish();
  }

  /** Generator so the search can be spread over frames. */
  * plan(b) {
    const g = this.g;
    const foes = g.bugs.filter((v) => v.alive && v.hp > 0 && v.team !== b.team);
    const spots = [{ x: b.x, y: b.y, bonus: 0 }];
    for (const dir of [-1, 1]) {
      const w = { x: b.x, y: b.y }; let bonus = 0;
      for (let i = 1; i <= 230; i++) {
        if (stepWalk(g.t, w, dir, g.climb(b)) !== 1) break;
        if (w.y > g.water - 40) break;
        if (g.traps.some((q) => Math.abs(q.x - w.x) < 30 && Math.abs(q.y - w.y) < 40)) break;
        if (g.crates.some((q) => q.land && dist(q.x, q.y, w.x, w.y) < 26)) bonus = 16;
        if (i % 46 === 0 && this.lv.spots > 1) spots.push({ x: w.x, y: w.y, bonus: bonus - i * 0.012 });
        if (bonus && i % 46 && !spots.some((s) => s.bonus > 10)) spots.push({ x: w.x, y: w.y, bonus });
      }
    }
    const opts = [];
    const add = (o) => { if (o.score > 0.5) opts.push(o); };
    const arsenal = ['bazooka', 'grenade', 'sling', 'cluster', 'avocado'].filter((w) => g.has(this.team, w));
    for (const s of spots.slice(0, 1 + this.lv.spots * 2)) {
      const me = { x: s.x, y: s.y };
      for (const id of arsenal) {
        const shot = SHOTS[WEAPONS[id].shot];
        for (let a = -0.5; a < 1.5; a += 0.105) {
          for (let f = -1; f <= 1; f += 2) {
            for (let k = 0.28; k <= 1; k += 0.12) { const e = this.sim(b, me, f, a, k, shot, id); add({ ...e, x: s.x, face: f, angle: a, power: k, weapon: id, score: e.score + s.bonus - (id === 'avocado' ? 12 : id === 'cluster' ? 3 : 0) }); }
            yield;
          }
        }
      }
      for (const v of foes) {
        const dx = v.x - me.x; const dy = me.y - 27 - (v.y - 24); const d = Math.hypot(dx, dy); const face = dx < 0 ? -1 : 1; const angle = Math.atan2(dy, Math.abs(dx));
        if (d < 47) for (const id of ['swatter', 'knife']) if (g.has(this.team, id)) add({ weapon: id, x: s.x, face, angle: id === 'swatter' ? 0.5 : angle, power: 1, score: (id === 'knife' ? 40 : 34) + (v.hp < 36 ? 30 : 0) + s.bonus });
        if (d > 40 && d < 700) {
          const self = { ...b, x: me.x, y: me.y };
          const tr = g.trace(me.x, me.y - 27, face * Math.cos(angle), -Math.sin(angle), b);
          if (tr.b && tr.b !== self && tr.b.team !== b.team) { add({ weapon: 'shotgun', x: s.x, face, angle, power: 1, score: 40 + (tr.b.hp <= 50 ? 24 : 0) - d * 0.018 + s.bonus }); if (g.has(this.team, 'minigun')) add({ weapon: 'minigun', x: s.x, face, angle, power: 1, score: 46 - d * 0.045 + s.bonus }); }
        }
        yield;
      }
    }
    for (const v of foes) { // things that fall out of the sky
      const top = g.t.groundBelow(v.x, 0);
      const open = Math.abs(top - v.y) < 30;
      const pals = g.bugs.filter((q) => q.alive && q.team === b.team && Math.abs(q.x - v.x) < 190).length;
      const crowd = foes.filter((q) => Math.abs(q.x - v.x) < 90).length;
      const face = v.x < b.x ? -1 : 1;
      if (open && !pals && g.has(this.team, 'boot')) add({ weapon: 'boot', x: b.x, face, angle: 0.8, target: { x: v.x, y: v.y - 20 }, score: 42 + crowd * 8 });
      if (open && !pals && g.has(this.team, 'pigeon')) add({ weapon: 'pigeon', x: b.x, face, angle: 0.8, target: { x: v.x, y: v.y - 20 }, score: 21 + crowd * 11 });
      if (g.has(this.team, 'wasp') && !pals) { let clear = true; for (let k = 0; k < 30; k++) { const q = k / 30; if (g.t.solid(b.x + face * 80 + (v.x - b.x - face * 80) * q, b.y - 150 + (v.y - 24 - b.y + 150) * q)) { clear = false; break; } } if (clear) add({ weapon: 'wasp', x: b.x, face, angle: 0.8, target: { x: v.x, y: v.y - 22 }, score: 36 + (v.hp < 44 ? 14 : 0) }); }
    }
    opts.sort((p, q) => q.score - p.score);
    this.opts = opts;
    // polish the best lob
    const top = opts[0];
    if (top && top.angle !== undefined && WEAPONS[top.weapon].use === 'charge' && this.team.ai !== 'easy') {
      const shot = SHOTS[WEAPONS[top.weapon].shot];
      const gy = spots.find((s) => s.x === top.x);
      for (let da = -0.05; da <= 0.051; da += 0.025) for (let dk = -0.06; dk <= 0.061; dk += 0.03) { const e = this.sim(b, gy, top.face, top.angle + da, clamp(top.power + dk, 0.1, 1), shot, top.weapon); if (e.score + gy.bonus > top.score) Object.assign(top, { angle: top.angle + da, power: clamp(top.power + dk, 0.1, 1), score: e.score + gy.bonus }); }
    }
  }

  sim(b, at, face, angle, power, s, id) {
    const g = this.g;
    const v = s.speed * (0.12 + 0.88 * power) * (g.perk(b, 'ant') ? 1.1 : 1);
    const cx = Math.cos(angle); const sy = Math.sin(angle);
    const p = { s, x: at.x + face * cx * 24, y: at.y - 27 - sy * 24, vx: face * cx * v, vy: -sy * v, age: 0, owner: b };
    if (g.t.solid(p.x, p.y)) return { score: -9 };
    const fuse = s.fuse ? (WEAPONS[id].fusable ? this.team.fuse : s.fuse) : 9;
    for (let i = 0; i < 420; i++) {
      const hit = stepShot(p, g.t, g.wind, g.bugs, DT * 1.5);
      if (p.y > g.water || p.x < -100 || p.x > W + 100) return { score: -5 };
      if (hit || p.age >= fuse) {
        let score = 0;
        const blast = s.blast * (s.split ? 2 : 1); const reach = blast * 1.35 + 24;
        for (const q of g.bugs) {
          if (!q.alive || q.hp <= 0) continue;
          const d = q === b ? dist(at.x, at.y - 22, p.x, p.y) : dist(q.x, q.y - 22, p.x, p.y);
          if (d > reach) continue;
          const dmg = s.dmg * (s.split ? 1.8 : 1) * clamp(1.12 - (d - 12) / reach, 0.12, 1);
          if (q === b) score -= dmg * 2; else if (q.team === b.team) score -= dmg * 1.4;
          else { score += Math.min(dmg, q.hp + 5) + (dmg >= q.hp ? 28 : 0); if (q.y > g.water - 130 || q.x < 260 || q.x > W - 260) score += 9; }
        }
        for (const q of g.cans) if (dist(q.x, q.y, p.x, p.y) < reach && g.bugs.some((z) => z.alive && z.team !== b.team && dist(z.x, z.y, q.x, q.y) < 75)) score += 18;
        return { score };
      }
    }
    return { score: -5 };
  }

  decide(b) {
    const g = this.g;
    const top = this.opts || [];
    let p = top[0];
    if (this.team.ai === 'easy' && top.length > 6) p = top[rnd.int(0, Math.min(5, top.length - 1))];
    if (!p) { // nothing in range: move, or fling something hopeful
      const foe = g.bugs.filter((v) => v.alive && v.team !== b.team).sort((q, w) => dist(q.x, q.y, b.x, b.y) - dist(w.x, w.y, b.x, b.y))[0];
      const face = foe && foe.x < b.x ? -1 : 1;
      const spot = foe && g.has(this.team, 'portal') && this.hop(foe);
      p = spot ? { weapon: 'portal', x: b.x, face, angle: 0.4, target: spot } : { weapon: b.hp < 40 && rnd() < 0.5 ? 'skip' : 'bazooka', x: b.x, face, angle: 0.95, power: 0.95 };
    }
    p.power = clamp((p.power ?? 1) + rnd.range(-1, 1) * this.lv.power, 0.05, 1);
    if (!['knife', 'swatter'].includes(p.weapon)) p.angle += rnd.range(-1, 1) * this.lv.aim * (p.weapon === 'shotgun' || p.weapon === 'minigun' ? 0.6 : 1);
    if (p.target && p.weapon !== 'portal') p.target.x += rnd.range(-1, 1) * this.lv.aim * 500;
    this.best = p;
  }
  hop(foe) {
    const g = this.g;
    for (let i = 0; i < 40; i++) { const x = clamp(foe.x + rnd.range(-420, 420), 150, W - 150); const y = g.t.groundBelow(x, 0) - 6; if (y > 60 && y < g.water - 60 && Math.abs(x - foe.x) > 130 && !g.t.circleHits(x, y - 16, 17)) return { x, y }; }
    return null;
  }
  /** Could not reach the planned spot: re-aim quickly from here. */
  salvage(b) {
    let best = null;
    const s = SHOTS.rocket;
    for (let a = -0.4; a < 1.45; a += 0.09) for (const f of [-1, 1]) for (let k = 0.3; k <= 1; k += 0.14) { const e = this.sim(b, b, f, a, k, s, 'bazooka'); if (!best || e.score > best.score) best = { score: e.score, face: f, angle: a, power: k, weapon: 'bazooka', x: b.x }; }
    this.best = best; this.g.select('bazooka');
  }

  /** After attacking: put some distance between us and whatever is about to go off. */
  flee(c, b) {
    const g = this.g;
    if (!b.ground) return;
    const p = g.shots.find((q) => dist(q.x, q.y, b.x, b.y) < q.s.blast * 1.35 + 60);
    if (!p) return;
    const dir = b.x >= p.x ? 1 : -1;
    const w = { x: b.x, y: b.y };
    for (let i = 0; i < 24; i++) { const r = stepWalk(g.t, w, dir, g.climb(b)); if (r === 0) { if (i < 4) c.jump = true; break; } if (r === 2 && g.t.groundBelow(w.x + dir * 16, w.y) < 0) return; }
    c.move = dir;
  }
}
