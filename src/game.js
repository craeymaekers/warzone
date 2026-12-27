import { TAU, clamp, dist, makeRng, rnd } from './util.js';
import { buildMap, findSpots, W, H, WATER_Y } from './maps.js';
import { SPECIES, HATS, ANIM_LEN, EMOTES } from './bugs.js';
import { WEAPONS, WEAPON_IDS, SHOTS, stick } from './weapons.js';
import { quip, bugNames } from './quips.js';
import { Fx } from './fx.js';
import { Bot } from './ai.js';

export const DT = 1 / 60;
export const G = 900;
export const WIND = 230;
export const R = 14; // bug body radius
const CHARGE_STEPS = 75;
const FALL_SAFE = 640;

/** Advance one shot by a step. Shared with the bots so they aim with the real physics. */
export function stepShot(p, t, wind, bugs, dt = DT) {
  const s = p.s;
  p.age += dt;
  if (p.still) {
    if (t.solid(p.x, p.y + s.r + 2)) return null;
    p.still = false;
  }
  p.vy += G * s.g * dt;
  p.vx += wind * WIND * s.wind * dt;
  const n = Math.max(1, Math.ceil((Math.hypot(p.vx, p.vy) * dt) / 4));
  const q = s.r * 0.7;
  for (let i = 0; i < n; i++) {
    const nx = p.x + (p.vx * dt) / n;
    const ny = p.y + (p.vy * dt) / n;
    if (t.solid(nx, ny) || t.solid(nx, ny + q) || t.solid(nx + q, ny) || t.solid(nx - q, ny) || t.solid(nx, ny - q)) {
      if (!s.fuse) { p.x = nx; p.y = ny; return 'hit'; }
      const m = t.normal(nx, ny, s.r) || { x: 0, y: -1 };
      const vn = p.vx * m.x + p.vy * m.y;
      if (vn < 0) {
        const tx = p.vx - vn * m.x;
        const ty = p.vy - vn * m.y;
        p.vx = tx * 0.82 - vn * m.x * s.bounce;
        p.vy = ty * 0.82 - vn * m.y * s.bounce;
        if (-vn > 60) p.bounced = true;
        if (Math.hypot(p.vx, p.vy) < 34 && m.y < -0.5) { p.vx = p.vy = 0; p.still = true; return null; }
      }
      p.x += m.x; p.y += m.y;
      break;
    }
    p.x = nx;
    p.y = ny;
    if (!s.fuse) {
      for (const b of bugs) if (b.alive && !(b === p.owner && p.age < 0.25) && dist(b.x, b.y - 22, nx, ny) < 21 + s.r) return 'hit';
    }
  }
  return null;
}

/** Try to walk one pixel. 0 = blocked, 1 = moved, 2 = walked off an edge. */
export function stepWalk(t, b, dir, climb) {
  const nx = b.x + dir;
  let y = Math.round(b.y);
  if (t.solid(nx, y)) {
    let k = 1;
    while (k <= climb && t.solid(nx, y - k)) k++;
    if (k > climb) return 0;
    y -= k;
  } else {
    let k = 0;
    while (k <= 9 && !t.solid(nx, y + k + 1)) k++;
    if (k > 9) { b.x = nx; return 2; }
    y += k;
  }
  if (t.circleHits(nx, y - R - 5, R - 5)) return 0;
  b.x = nx;
  b.y = y;
  return 1;
}

export const muzzle = (b, d = 24) => ({ x: b.x + b.face * Math.cos(b.aim) * d, y: b.y - 27 - Math.sin(b.aim) * d });

export class Game {
  constructor(o) {
    this.o = { turnTime: 45, perks: true, crates: true, floodRound: 9, ...o };
    this.map = buildMap(o.mapId, o.seed, o.S);
    this.t = this.map.terrain;
    this.water = WATER_Y;
    this.waterShown = WATER_Y;
    this.now = 0;
    this.wind = 0;
    this.fx = new Fx(this);
    this.handlers = [];
    this.shots = [];
    this.crates = [];
    this.cans = [];
    this.traps = [];
    this.gas = [];
    this.tombs = [];
    this.special = null;
    this.queue = [];
    this.slow = 0;
    this.freeze = 0;
    this.beat = 0;
    this.quietT = 0;
    this.turn = 0;
    this.teamIdx = -1;
    this.sudden = false;
    this.phase = 'intro';
    this.ctl = { move: 0, jump: false, jumpHeld: false, fire: false, aimTo: null, aimD: 0 };
    this.firePrev = false;

    const r = makeRng(o.seed + 99);
    const total = o.teams.reduce((n, t) => n + t.count, 0);
    const spots = r.shuffle(findSpots(this.t, total + 8, r));
    const names = bugNames(total);
    const hats = r.shuffle(HATS.concat(HATS, HATS));
    this.teams = o.teams.map((t, i) => ({ ...t, i, bugs: [], next: 0, weapon: 'bazooka', fuse: 3, ammo: Object.fromEntries(WEAPON_IDS.map((w) => [w, WEAPONS[w].ammo])), stats: { dealt: 0, self: 0, kills: 0, misses: 0, shots: 0, drowned: 0, crates: 0 } }));
    this.bugs = [];
    for (let k = 0; k < 5; k++) {
      for (const t of this.teams) {
        if (k >= t.count) continue;
        const [x, y] = spots.pop();
        const b = { id: this.bugs.length, team: t, species: t.species, name: names[this.bugs.length], hat: hats[this.bugs.length], seed: r() * 10, x, y: y - 1, vx: 0, vy: 0, ground: false, air: 0, face: x > W / 2 ? -1 : 1, aim: 0.3, hp: 100, shown: 100, alive: true, rot: 0, rv: 0, tumble: false, anim: 'idle', animT: 0, say: null, poison: false, saved: false, idleT: rnd() * 8, dealt: 0, wx: 0 };
        t.bugs.push(b);
        this.bugs.push(b);
      }
    }
    for (const [x, y] of spots.splice(0, 5)) this.cans.push({ x, y: y - 1, vy: 0, t: -1 });
    for (const [x, y] of spots.splice(0, 3)) this.traps.push({ x, y: y - 1, vy: 0, arm: 0, snap: -1 });
    this.bots = this.teams.map((t) => (t.ai ? new Bot(this, t) : null));
    this.focus = { x: W / 2, y: H / 2, z: 0.6 };
  }

  on(fn) { this.handlers.push(fn); }
  emit(type, d = {}) { for (const h of this.handlers) h(type, d); }
  snd(name, arg, gap) { this.emit('sfx', { name, arg, gap }); }
  later(s, fn) { this.queue.push({ at: this.now + s, fn }); }
  get team() { return this.teams[this.teamIdx]; }
  perk(b, sp) { return this.o.perks && b.species === sp; }
  living(t) { return t.bugs.filter((b) => b.alive); }
  climb(b) { return this.perk(b, 'spider') ? 14 : 4; }
  speed(b) { return this.perk(b, 'beetle') ? 68 : b.species === 'snail' ? 72 : b.species === 'cockroach' ? 98 : 86; }

  // ---------------------------------------------------------------- acting & talking

  act(b, name) { if (b.alive) { b.anim = name; b.animT = 0; } }
  say(b, key, vars = {}, force = false) {
    if (!b || !b.alive && !force) return;
    if (!force && (this.bugs.filter((x) => x.say).length >= 2 || b.say)) return;
    const text = quip(key, { me: b.name, ...vars });
    b.say = { text, t: 0, dur: clamp(1.1 + text.length * 0.055, 1.7, 3.6) };
    this.emit('say', { b, text });
  }
  maybe(p, b, key, vars, delay = 0) { if (rnd() < p) this.later(delay, () => this.say(b, key, vars)); }

  /** What a bug looks like right now, in order of importance. */
  animOf(b) {
    if (b.dying) return ['dead', b.dyingT];
    if (b.anim !== 'idle') return [b.anim, b.animT];
    if (b.drill || b.jet > 0) return ['fly', 0];
    if (!b.ground) return [b.tumble ? 'fall' : 'jump', b.air];
    if (b.hp <= 0) return ['dizzy', 0];
    if (b === this.active && (this.phase === 'play' || this.phase === 'retreat')) {
      if (this.charging) return ['charge', 0];
      if (b.walking) return ['walk', 0];
      return [this.phase === 'play' ? 'aim' : 'idle', 0];
    }
    if (this.phase === 'over') return [this.winner === b.team ? 'dance' : 'sad', this.now + b.seed];
    if (b.panic > 0) return ['panic', 0];
    if (b.idleT > 26) return ['sleep', 0];
    return ['idle', 0];
  }

  // ---------------------------------------------------------------- main step

  step() {
    if (this.freeze > 0) { this.freeze -= DT; return; }
    this.now += DT;
    this.slow = Math.max(0, this.slow - DT);
    for (let i = this.queue.length - 1; i >= 0; i--) if (this.queue[i].at <= this.now) this.queue.splice(i, 1)[0].fn();

    const playing = this.phase === 'play' || this.phase === 'retreat';
    if (playing) {
      if (this.bots[this.teamIdx]) this.bots[this.teamIdx].update(this.ctl);
      this.control();
    }
    for (const b of this.bugs) this.stepBug(b);
    this.stepShots();
    this.stepThings();
    this.stepSpecial();
    this.fx.step(DT);
    this.waterShown += (this.water - this.waterShown) * 0.02;
    this.phaseStep();
    this.pickFocus();
  }

  phaseStep() {
    if (this.beat > 0) { this.beat -= DT; return; }
    switch (this.phase) {
      case 'intro': if (this.now > (this.o.attract ? 0.6 : 1.8) && this.bugs.every((b) => b.ground || !b.alive)) this.startTurn(); break;
      case 'ready': this.readyT -= DT; if (this.readyT <= 0) this.beginPlay(); break;
      case 'play': {
        const before = this.clock;
        if (!this.charging && !this.holdT) this.clock -= DT;
        if (this.clock < 5.05 && Math.ceil(before) !== Math.ceil(this.clock) && !this.team.ai) this.snd('tick');
        if (this.clock <= 0) { this.say(this.active, 'timeout'); this.act(this.active, 'shrug'); this.finish(); }
        break;
      }
      case 'retreat': this.clock -= DT; if (this.clock <= 0 || !this.active.alive || (this.active.hp <= 0)) this.finish(); break;
      case 'settle': {
        this.quietT = this.quiet() ? this.quietT + DT : 0;
        this.settleT += DT;
        if (this.quietT > 0.35 || this.settleT > 16) this.resolve();
        break;
      }
      case 'death': {
        const b = this.dying;
        b.dyingT += DT;
        if (b.dyingT > 2.1) { this.kill(b); this.phase = 'settle'; this.quietT = this.settleT = 0; this.dying = null; }
        break;
      }
      default: break;
    }
  }

  quiet() {
    return !this.shots.length && !this.special && !this.gas.length && this.crates.every((c) => c.land) && this.cans.every((c) => c.t < 0) && this.traps.every((c) => c.snap < 0)
      && this.bugs.every((b) => !b.alive || (b.ground && b.anim !== 'hurt' && b.anim !== 'squash'));
  }

  startTurn() {
    const n = this.teams.length;
    for (let k = 1; k <= n; k++) {
      const i = (this.teamIdx + k + n) % n;
      if (this.living(this.teams[i]).length) { if (i <= this.teamIdx || this.teamIdx < 0) this.round = (this.round || 0) + 1; this.teamIdx = i; break; }
    }
    const t = this.team;
    let b;
    do { b = t.bugs[t.next % t.bugs.length]; t.next++; } while (!b.alive);
    this.active = b;
    this.turn++;
    this.wind = Math.round(rnd.range(-1, 1) * 10) / 10;
    this.phase = 'ready';
    this.readyT = t.ai ? 1 : Infinity; // people need time to pass the mouse
    this.used = false;
    this.fired = null;
    this.turnDmg = 0;
    this.turnKills = 0;
    this.postDone = false;
    this.missChecked = false;
    this.shotsLeft = 0;
    this.holdT = 0;
    this.charging = false;
    this.idleNag = 11;
    this.ctl = { move: 0, jump: false, jumpHeld: false, fire: false, aimTo: null, aimD: 0 };
    if (!this.has(t, t.weapon)) t.weapon = 'bazooka';
    for (const x of this.living(t)) if (x.poison && x.hp > 1) { const d = Math.min(8, x.hp - 1); x.hp -= d; this.fx.number(x.x, x.y - 60, `-${d}`, '#8fe04a'); this.maybe(0.5, x, 'poison', {}, 0.3); }
    this.bots[this.teamIdx]?.reset();
    const live = this.living(t).length;
    this.later(0.35, () => this.say(b, live === 1 && t.bugs.length > 1 && rnd() < 0.5 ? 'turnLast' : b.hp < 35 ? 'turnLow' : 'turn', {}, true));
    this.snd('bell');
    this.emit('turn', { team: t, b });
  }

  beginPlay() {
    if (this.phase !== 'ready') return;
    this.phase = 'play';
    this.clock = this.o.turnTime;
    this.firePrev = true; // the click that says "ready" must not also shoot
    this.emit('play', {});
  }

  has(t, w) { return t.ammo[w] !== 0; }
  select(w) {
    if (this.phase !== 'play' || this.used || this.charging || this.holdT || this.shotsLeft || !this.has(this.team, w)) return false;
    this.team.weapon = w;
    this.stickRot = 0;
    this.emit('weapon', { w });
    return true;
  }
  emote(name) {
    const b = this.active;
    if (!b || this.charging || !b.ground || !['play', 'retreat'].includes(this.phase)) return;
    this.act(b, name || rnd.pick(EMOTES));
    this.say(b, 'taunt');
    const foe = rnd.pick(this.bugs.filter((x) => x.alive && x.team !== b.team));
    if (foe) this.later(0.7, () => { this.act(foe, rnd.pick(['clap', 'facepalm', 'shrug'])); });
  }

  // ---------------------------------------------------------------- the active bug

  control() {
    const b = this.active;
    const c = this.ctl;
    if (!b || !b.alive || b.hp <= 0) return;
    const w = WEAPONS[this.team.weapon];
    const busy = this.charging || this.holdT > 0;
    b.walking = false;
    b.idleT = 0;

    // movement
    if (b.jet > 0) this.jet(b, c);
    else if (!busy && b.ground && b.anim !== 'hurt') {
      if (c.move) {
        b.face = c.move;
        if (EMOTES.includes(b.anim)) b.anim = 'idle';
        b.wx += this.speed(b) * DT;
        while (b.wx >= 1) {
          b.wx -= 1;
          const r = stepWalk(this.t, b, c.move, this.climb(b));
          if (r === 2) { b.ground = false; b.vx = c.move * 70; b.vy = 0; b.air = 0; break; }
          if (!r) break;
        }
        b.walking = true;
        this.snd('step', 0, 0.13);
        if (Math.floor(this.now * 6) !== Math.floor((this.now - DT) * 6)) this.fx.dust(b.x - c.move * 8, b.y, 1);
      }
      if (c.jump) { b.ground = false; b.air = 0; b.vx = b.face * 158; b.vy = -350; b.y -= 2; b.flutter = 0.85; b.flip = false; b.tumble = false; b.anim = 'idle'; this.snd('jump'); this.fx.dust(b.x, b.y, 4); }
    } else if (c.jump && !b.ground && !b.tumble && !b.flip && b.air < 0.4) {
      b.flip = true; b.vx = -b.face * 78; b.vy = -455; b.rv = -b.face * 9.5; b.rot = 0; this.snd('jump');
    }
    if (this.perk(b, 'ladybug') && c.jumpHeld && !b.ground && !b.tumble && b.flutter > 0 && b.air > 0.18) { b.flutter -= DT; b.vy = Math.max(b.vy - 2300 * DT, -150); b.vx = clamp(b.vx + c.move * 500 * DT, -170, 170); this.snd('jet', 0, 0.1); }
    c.jump = false;

    // aim
    if (c.aimTo && !c.move) {
      const dx = c.aimTo.x - b.x;
      if (Math.abs(dx) > 5) b.face = dx < 0 ? -1 : 1;
      b.aim = Math.atan2(b.y - 27 - c.aimTo.y, Math.max(1, Math.abs(dx)));
    }
    if (c.aimD) {
      if (this.team.weapon === 'stick') this.stickRot = (this.stickRot || 0) + c.aimD * 1.9 * DT;
      else b.aim = clamp(b.aim + c.aimD * 1.5 * DT, -1.5, 1.5);
    }

    // trigger
    const press = c.fire && !this.firePrev;
    const release = !c.fire && this.firePrev;
    this.firePrev = c.fire;
    if (this.phase !== 'play') return;
    if (this.charging) {
      this.charge = Math.min(1, this.charge + 1 / CHARGE_STEPS);
      this.emit('charge', { k: this.charge });
      if (release || this.charge >= 1) { this.charging = false; this.emit('charge', { k: -1 }); this.launch(b, w); }
      return;
    }
    if (this.holdT > 0) { this.runHold(b, w, c); return; }
    if (press && !this.used) this.trigger(b, w, c);

    this.idleNag -= DT;
    if (this.idleNag < 0) {
      this.idleNag = rnd.range(8, 14);
      const other = rnd.pick(this.bugs.filter((x) => x.alive && x !== b));
      if (other) { this.say(other, 'idle'); this.act(other, rnd.pick(['shrug', 'facepalm', 'wave'])); if (rnd() < 0.3) this.snd('crickets'); }
    }
  }

  spend(w) { const a = this.team.ammo; if (a[w] > 0) a[w]--; this.emit('ammo', {}); }

  trigger(b, w, c) {
    const id = this.team.weapon;
    if (!this.has(this.team, id)) return;
    if (!b.ground && !['jet', 'charge', 'drop', 'gun', 'click'].includes(w.use)) return;
    b.anim = 'idle';
    switch (w.use) {
      case 'charge': this.charging = true; this.charge = 0; break;
      case 'gun': {
        if (!this.shotsLeft) { this.shotsLeft = w.shots; this.spend(id); this.fire(b, id, 'gun'); }
        this.shotsLeft--;
        if (w.pellets > 1) for (let i = 0; i < w.pellets; i++) this.later(i * 0.065, () => this.bulletFrom(b, w, 'staple'));
        else this.bulletFrom(b, w, 'shot');
        if (!this.shotsLeft) { this.used = true; this.later(w.pellets * 0.065, () => this.retreat(3)); }
        break;
      }
      case 'melee': this.spend(id); this.fire(b, id, 'melee'); this.swing(b, w, id); this.retreat(3); break;
      case 'drop': {
        this.spend(id); this.fire(b, id, 'drop'); this.act(b, 'throw'); this.snd('throw');
        if (w.shot === 'trap') this.traps.push({ x: b.x + b.face * 18, y: b.y - 6, vy: 0, arm: 3.4, snap: -1, by: b });
        else this.spawn(w.shot, b.x + b.face * 14, b.y - 16, b.face * 55, -60, b, id);
        this.retreat(w.retreat);
        break;
      }
      case 'hold': this.spend(id); this.fire(b, id, id); this.holdT = w.time; if (id === 'drill') { b.drill = true; } break;
      case 'jet': this.spend(id); b.jet = 4.6; b.ground = false; b.tumble = false; b.y -= 3; b.vy = -140; this.say(b, 'jet', {}, true); this.team.weapon = 'bazooka'; this.emit('weapon', {}); break;
      case 'skip': this.fire(b, null, 'skip'); this.heal(b, 8); this.act(b, 'wave'); this.finish(); break;
      case 'click': this.clickUse(b, id, w, c); break;
      default: break;
    }
  }

  /** Book-keeping and a one-liner for every attack. */
  fire(b, id, key) {
    this.fired = id;
    if (id && id !== 'portal' && id !== 'drill') { b.team.stats.shots++; this.attacked = true; } else this.attacked = false;
    this.say(b, rnd() < 0.55 || ['skip', 'drill', 'spray'].includes(key) ? key : 'fire', { foe: 'you' }, rnd() < 0.7);
  }

  launch(b, w) {
    const id = this.team.weapon;
    const s = SHOTS[w.shot];
    const v = s.speed * (0.12 + 0.88 * this.charge) * (this.perk(b, 'ant') ? 1.1 : 1);
    this.spend(id);
    this.fire(b, id, id === 'sling' ? 'sling' : id === 'avocado' ? 'holy' : 'fire');
    const m = this.muzzleFree(b);
    this.spawn(w.shot, m.x, m.y, b.face * Math.cos(b.aim) * v, -Math.sin(b.aim) * v, b, id, w.fusable ? this.team.fuse : s.fuse);
    this.act(b, w.throws ? 'throw' : 'fire');
    this.snd(w.throws ? 'throw' : id === 'sling' ? 'twang' : 'launch');
    if (id === 'bazooka') this.fx.dust(b.x - b.face * 26, b.y - 26, 6);
    this.retreat(4);
  }
  muzzleFree(b) { const m = muzzle(b); return this.t.solid(m.x, m.y) ? { x: b.x, y: b.y - 27 } : m; }

  spawn(shot, x, y, vx, vy, owner, weapon, fuse) {
    const s = SHOTS[shot];
    const p = { shot, s, x, y, vx, vy, owner, weapon, age: 0, fuse: fuse ?? s.fuse, rot: 0, px: x, py: y };
    this.shots.push(p);
    return p;
  }

  bulletFrom(b, w, sound) {
    if (!b.alive) return;
    const a = b.aim + rnd.range(-1, 1) * w.spread;
    const dx = b.face * Math.cos(a);
    const dy = -Math.sin(a);
    const x0 = b.x; const y0 = b.y - 27;
    this.snd(sound);
    this.act(b, 'fire');
    const m = { x: x0 + dx * 30, y: y0 + dy * 30 };
    this.fx.add('flash', m.x, m.y, { life: 0.07, r: w.pellets > 1 ? 9 : 17 });
    this.fx.shake = Math.max(this.fx.shake, w.pellets > 1 ? 2 : 6);
    const hit = this.trace(x0, y0, dx, dy, b);
    this.fx.add('tracer', m.x, m.y, { tx: hit.x - m.x, ty: hit.y - m.y, life: 0.13 });
    if (hit.x < -200 || hit.x > W + 200 || hit.y < -400 || hit.y > H) return;
    if (hit.can) { this.popCan(hit.can, b); return; }
    const removed = this.t.carve(hit.x, hit.y, w.blast);
    if (removed) for (let i = 0; i < 4; i++) this.fx.add('chunk', hit.x, hit.y, { vx: rnd.range(-140, 140), vy: rnd.range(-260, -60), r: rnd.range(2, 4), color: rnd.pick(this.map.theme.debris), life: 0.9, g: 900, rv: 9, hit: true });
    if (hit.b) {
      const v = hit.b;
      this.damage(v, w.dmg * (w.pellets > 1 ? 1 : rnd.range(0.94, 1.06)), b, this.fired);
      this.knock(v, dx * 300 * w.push, dy * 200 * w.push - 150 * w.push);
      this.fx.goo(hit.x, hit.y, SPECIES[v.species].skin, 4);
    }
  }
  trace(x, y, dx, dy, self) {
    for (let d = 0; d < 1900; d += 3) {
      const px = x + dx * d; const py = y + dy * d;
      if (d > 12 && this.t.solid(px, py)) return { x: px, y: py, d };
      for (const v of this.bugs) if (v.alive && v !== self && dist(v.x, v.y - 24, px, py) < 21) return { x: px, y: py, b: v, d };
      for (const can of this.cans) if (dist(can.x, can.y - 13, px, py) < 13) return { x: px, y: py, can, d };
    }
    return { x: x + dx * 1900, y: y + dy * 1900, d: 1900 };
  }

  swing(b, w, id) {
    this.act(b, 'swing');
    this.fx.add('slash', b.x + b.face * 8, b.y - 26, { face: b.face, ang: b.aim, r: w.reach * 0.8, life: 0.2 });
    const px = b.x + b.face * Math.cos(b.aim) * 26; const py = b.y - 24 - Math.sin(b.aim) * 26;
    let n = 0;
    for (const v of this.bugs) {
      if (!v.alive || v === b || dist(v.x, v.y - 24, px, py) > w.reach * 0.86) continue;
      n++;
      this.damage(v, w.dmg * (this.perk(b, 'mantis') ? 1.5 : 1), b, id);
      const a = id === 'swatter' ? clamp(b.aim, 0.25, 1.4) : 0.8;
      this.knock(v, b.face * Math.cos(a) * w.push, -Math.sin(a) * w.push);
      this.fx.stars(v.x, v.y - 28, 7);
      this.fx.word(v.x, v.y - 70, id === 'swatter' ? 'BONK!' : 'SHLICK!', 44);
      this.fx.goo(v.x, v.y - 24, SPECIES[v.species].skin, 7);
      if (id === 'swatter') { this.slow = 0.3; this.fx.shake = 14; }
    }
    for (const k of this.cans) if (dist(k.x, k.y - 13, px, py) < w.reach) this.popCan(k, b);
    this.snd(n ? (id === 'swatter' ? 'bonk' : 'stab') : 'throw');
  }

  clickUse(b, id, w, c) {
    const p = c.aimTo;
    if (!p) return;
    const nope = (msg) => { this.snd('error'); this.emit('hint', { msg }); };
    if (id === 'stick') {
      if (dist(p.x, p.y, b.x, b.y) > 420) return nope('Too far away. Click closer to your bug.');
      if (this.bugs.some((v) => v.alive && Math.abs(v.x - p.x) < 76 && Math.abs(v.y - 24 - p.y) < 40 + Math.abs(Math.sin(this.stickRot || 0)) * 40)) return nope('Somebody is standing there.');
      const rot = this.stickRot || 0;
      this.t.add(p.x, p.y, 84, (g) => { g.rotate(-rot); stick(g, 144, 17); });
      this.spend(id); this.say(b, 'stick'); this.snd('land'); this.fx.dust(p.x, p.y, 8);
      if (!this.has(this.team, id)) { this.team.weapon = 'bazooka'; this.emit('weapon', {}); }
      return undefined;
    }
    if (id === 'portal') {
      if (p.x < 0 || p.x > W || p.y > this.water - 20 || p.y < 30 || this.t.circleHits(p.x, p.y - R, R + 2)) return nope('No room there. Pick an empty spot.');
      this.spend(id); this.fire(b, id, 'portal'); this.fx.poof(b.x, b.y - 24); b.x = p.x; b.y = p.y; b.ground = false; b.vx = b.vy = 0; b.tumble = false; b.air = 0; this.fx.poof(b.x, b.y - 24); this.snd('portal'); this.retreat(2);
      return undefined;
    }
    this.spend(id);
    this.fire(b, id, id);
    this.act(b, 'point');
    if (id === 'wasp') { const m = muzzle(b, 30); const s = this.spawn('wasp', m.x, m.y - 14, b.face * 160, -330, b, id); s.target = { x: p.x, y: p.y }; }
    if (id === 'pigeon') { this.special = { kind: 'pigeon', x: p.x - b.face * 1250, y: clamp(p.y - 520, -120, 260), dir: b.face, tx: p.x, n: 0, by: b, t: 0 }; this.snd('coo'); }
    if (id === 'boot') { this.special = { kind: 'boot', x: clamp(p.x, 60, W - 60), y: -500, by: b, t: 0, hit: false }; this.snd('whistle'); }
    this.retreat(3);
    return undefined;
  }

  runHold(b, w, c) {
    const id = this.team.weapon;
    this.holdT -= DT;
    const dx = b.face * Math.cos(b.aim); const dy = -Math.sin(b.aim);
    if (id === 'spray') {
      this.snd('spray', 0, 0.09);
      if (Math.floor(this.holdT * 22) !== Math.floor((this.holdT + DT) * 22)) { const s = rnd.range(230, 340); const m = muzzle(b, 32); this.gas.push({ x: m.x, y: m.y, vx: dx * s + rnd.range(-30, 30), vy: dy * s + rnd.range(-30, 30), r: 9, t: 0, life: rnd.range(3.2, 4.6), by: b }); }
    } else {
      this.snd('drill', 0, 0.08);
      b.ground = false; b.vx = b.vy = 0;
      b.x = clamp(b.x + dx * 105 * DT, 20, W - 20); b.y += dy * 105 * DT;
      this.t.carve(b.x + dx * 9, b.y - 23 + dy * 9, 27);
      this.fx.shake = Math.max(this.fx.shake, 2.5);
      if (rnd() < 0.5) this.fx.add('chunk', b.x + dx * 26, b.y - 24 + dy * 26, { vx: -dx * 190 + rnd.range(-90, 90), vy: -dy * 120 - rnd.range(40, 180), r: rnd.range(2, 5), color: rnd.pick(this.map.theme.debris), life: 0.8, g: 900, rv: 10 });
      for (const v of this.bugs) if (v.alive && v !== b && !v.drilled && dist(v.x, v.y - 24, b.x + dx * 20, b.y - 24 + dy * 20) < 36) { v.drilled = true; this.damage(v, 18, b, 'drill'); this.knock(v, dx * 330, -260); }
    }
    if (this.holdT <= 0 || !c.fire) { this.holdT = 0; b.drill = false; for (const v of this.bugs) v.drilled = false; if (id === 'spray') this.act(b, 'deal'); this.retreat(3); }
  }

  jet(b, c) {
    b.ground = false;
    b.jet -= DT * (c.jumpHeld || c.move ? 1 : 0.35);
    if (c.jumpHeld) b.vy = Math.max(b.vy - 1750 * DT, -270);
    b.vx = clamp(b.vx * 0.985 + c.move * 620 * DT, -230, 230);
    if (c.move) b.face = c.move;
    if (c.jumpHeld || c.move) { this.snd('jet', 0, 0.09); this.fx.add('bubble', b.x - b.face * 12, b.y - 8, { vx: rnd.range(-50, 50) - c.move * 60, vy: rnd.range(120, 260), r: rnd.range(2, 6), life: 0.5 }); this.fx.add('smoke', b.x - b.face * 12, b.y - 6, { vx: rnd.range(-30, 30), vy: 180, r: 5, life: 0.35, light: true }); }
    if (b.jet <= 0) { b.jet = 0; b.tumble = false; }
  }

  retreat(sec) {
    if (this.phase !== 'play') return;
    this.phase = 'retreat';
    this.clock = this.team.ai ? Math.min(sec, 3) : sec;
    this.emit('retreat', { sec });
  }
  finish() {
    if (this.phase === 'settle' || this.phase === 'death' || this.phase === 'over') return;
    if (this.charging) { this.charging = false; this.emit('charge', { k: -1 }); }
    this.phase = 'settle';
    this.holdT = 0; this.shotsLeft = 0;
    if (this.active) { this.active.walking = false; this.active.jet = 0; this.active.drill = false; }
    this.quietT = this.settleT = 0;
  }

  // ---------------------------------------------------------------- hurting

  heal(b, n) { b.hp = Math.min(150, b.hp + n); b.poison = false; this.fx.number(b.x, b.y - 62, `+${n}`, '#7dea6a'); this.snd('heal'); }

  damage(v, amount, by, weapon) {
    if (!v.alive || v.dying) return;
    let d = Math.max(1, Math.round(amount * (this.perk(v, 'beetle') ? 0.8 : 1)));
    const was = v.hp;
    if (this.perk(v, 'cockroach') && !v.saved && was > 0 && was - d <= 0) { v.saved = true; d = Math.max(0, was - 1); this.later(1, () => { this.say(v, 'survive', {}, true); this.act(v, 'deal'); }); this.emit('achieve', { title: 'Unkillable', text: `${v.name} survived out of spite` }); }
    v.hp = Math.max(0, was - d);
    v.idleT = 0;
    this.fx.number(v.x, v.y - 62, `-${d}`, d >= 40 ? '#ff5a3c' : '#fff');
    const real = was - v.hp;
    const foe = by && by.team !== v.team;
    if (by) {
      if (foe) { by.team.stats.dealt += real; by.dealt += real; this.turnDmg += real; } else by.team.stats.self += real;
    }
    if (v.anim !== 'squash') this.act(v, 'hurt');
    this.snd('hurt', 0, 0.08);
    // reactions
    if (by === v) this.maybe(0.8, v, 'selfHurt', {}, 0.5);
    else if (by && !foe) { this.maybe(0.85, v, 'hitFriend', { foe: by.name }, 0.45); if (!this.friendlyDone) { this.friendlyDone = true; this.emit('achieve', { title: 'Friendly fire', text: `${by.name} shot their own team. Bold.` }); } if (d > 20) this.later(0.9, () => this.emit('meme', { kind: 'friendly', me: by.name, foe: v.name, x: v.x, y: v.y })); }
    else this.maybe(v.hp > 0 ? 0.5 : 0.3, v, d < 14 ? 'hitSmall' : 'hit', {}, 0.45);
    if (was > 0 && v.hp <= 0) {
      if (foe) { v.counted = true; by.team.stats.kills++; this.turnKills++; this.slow = 0.55; if (by.alive) this.later(1.3, () => { if (by.alive && by.hp > 0 && by.ground) { this.act(by, 'deal'); this.say(by, 'kill', { foe: v.name }, true); } }); }
      else if (by === v) this.selfOwn = v;
    }
    if (foe && d >= 45) { const pal = rnd.pick(this.living(by.team).filter((x) => x !== by)); if (pal) { this.act(pal, 'laugh'); this.maybe(0.5, pal, 'cheer', {}, 0.6); } const mate = rnd.pick(this.living(v.team).filter((x) => x !== v)); if (mate) { this.act(mate, 'facepalm'); this.maybe(0.35, mate, 'boo', {}, 1); } }
    if (v === this.active && this.phase === 'play') { this.act(v, 'hurt'); this.finish(); }
    this.emit('hp', {});
    if (weapon) v.lastWeapon = weapon;
  }

  knock(v, vx, vy) {
    const k = this.perk(v, 'snail') ? 0.5 : 1;
    v.vx = v.vx * 0.3 + vx * k; v.vy = Math.min(v.vy, 0) * 0.3 + vy * k;
    v.ground = false; v.tumble = true; v.air = 0; v.jet = 0;
    v.rv = clamp(vx * 0.022, -13, 13);
    for (let i = 0; i < 12 && this.t.circleHits(v.x, v.y - R, R); i++) v.y -= 1;
  }

  explode(x, y, { blast, dmg, push = 1, by, weapon }) {
    const removed = this.t.carve(x, y, blast);
    this.fx.boom(x, y, blast, removed);
    this.snd('boom', blast / 48, 0.02);
    const reach = blast * 1.35 + 24;
    let foes = 0;
    for (const v of this.bugs) {
      if (!v.alive || v.dying) continue;
      const d = dist(v.x, v.y - 22, x, y);
      if (d > reach) { if (d < reach + 70 && v.ground && v !== by && v !== this.active) { this.act(v, rnd.pick(['shrug', 'laugh', 'point'])); this.maybe(0.4, v, 'near', {}, 0.4); } continue; }
      const k = clamp(1.12 - (d - 12) / reach, 0.12, 1);
      if (by && v.team !== by.team) foes++;
      this.damage(v, dmg * k, by, weapon);
      let ax = (v.x - x) / (d || 1); let ay = (v.y - 34 - y) / (d || 1);
      ay = Math.min(ay, -0.25);
      const l = Math.hypot(ax, ay); ax /= l; ay /= l;
      const f = (250 + 260 * k) * push;
      this.knock(v, ax * f, ay * f);
      if (dmg * k > 18) this.fx.goo(v.x, v.y - 22, SPECIES[v.species].skin, 8);
    }
    if (foes >= 2) this.later(0.9, () => this.emit('meme', { kind: 'multi', me: by.name, x, y }));
    else if (foes && dmg >= 60) this.later(0.8, () => this.emit('meme', { kind: 'big', me: by.name, x, y }));
    for (const c of this.cans) if (dist(c.x, c.y - 12, x, y) < reach) this.popCan(c, by, 0.12 + rnd() * 0.2);
    for (const c of this.traps) if (dist(c.x, c.y, x, y) < blast + 14 && c.snap < 0) c.snap = 0.15;
    for (const c of this.crates) if (dist(c.x, c.y - 14, x, y) < blast + 16 && !c.gone) { c.gone = true; if (c.kind === 'weapon') this.later(0.1, () => this.explode(c.x, c.y - 12, { blast: 34, dmg: 30, by })); }
    if (y + blast > this.waterShown) this.fx.splash(x, this.waterShown);
  }
  popCan(c, by, delay = 0.05) { if (c.t < 0) { c.t = delay; c.by = by; } }

  drown(b) {
    b.hp = 0; b.alive = false; b.ground = false;
    this.fx.splash(b.x, this.waterShown); this.snd('splash');
    this.fx.add('ghost', b.x, this.waterShown - 30, { vy: -46, life: 3.4 });
    b.team.stats.drowned++;
    b.sink = 0; b.say = null;
    this.say(b, 'drown', {}, true);
    const by = this.active;
    if (by && by !== b && this.attacked && by.team !== b.team) { if (!b.counted) by.team.stats.kills++; this.turnDmg += 50; this.later(0.8, () => { if (by.ground && by.hp > 0) this.act(by, 'dance'); this.say(by, 'kill', { foe: b.name }); }); }
    this.emit('hp', {});
    this.emit('drown', { b });
    if (b === this.active) this.finish();
    this.beat = Math.max(this.beat, 1.1);
  }

  kill(b) {
    b.alive = false; b.dying = false;
    this.fx.goo(b.x, b.y - 22, SPECIES[b.species].skin, 24);
    this.fx.add('ghost', b.x, b.y - 34, { vy: -48, life: 3.4 });
    this.tombs.push({ x: b.x, y: b.y - 2, vy: 0, name: b.name, color: b.team.color });
    this.snd('pop');
    this.explode(b.x, b.y - 14, { blast: 26, dmg: 14, push: 0.6, by: null });
    this.emit('hp', {});
  }

  // ---------------------------------------------------------------- physics

  supported(b) {
    for (const dx of [0, -4, 4]) if (this.t.solid(b.x + dx, b.y + 1) || this.t.solid(b.x + dx, b.y + 2)) return true;
    return b.wedged && this.t.circleHits(b.x, b.y - R + 2, R);
  }

  stepBug(b) {
    b.animT += DT; b.idleT += DT * 0.8; b.panic = Math.max(0, (b.panic || 0) - DT);
    if (b.say) { b.say.t += DT; if (b.say.t > b.say.dur) b.say = null; }
    if (b.dying) return;
    if (ANIM_LEN[b.anim] && b.animT > ANIM_LEN[b.anim]) b.anim = 'idle';
    b.shown += clamp(b.hp - b.shown, -1.4, 1.4);
    if (!b.alive) { if (b.sink !== undefined) { b.sink += DT; b.y += 26 * DT; } return; }
    if (b.y - 16 > this.waterShown) { this.drown(b); return; }
    if (b.drill) return;
    if (b.ground) {
      if (this.supported(b)) { b.rot *= 0.7; return; }
      b.ground = false; b.wedged = false; b.air = 0; b.vx = 0; b.vy = 0;
    }
    b.air += DT;
    b.vy = Math.min(b.vy + G * DT, 1300);
    if (b.tumble || b.flip) b.rot += b.rv * DT; else b.rot *= 0.85;
    const t = this.t;
    const n = Math.max(1, Math.ceil((Math.hypot(b.vx, b.vy) * DT) / 3));
    for (let i = 0; i < n; i++) {
      const nx = b.x + (b.vx * DT) / n; const ny = b.y + (b.vy * DT) / n;
      if (!t.circleHits(nx, ny - R, R)) { b.x = nx; b.y = ny; continue; }
      const m = t.normal(nx, ny - R, R) || { x: 0, y: -1 };
      const vn = b.vx * m.x + b.vy * m.y;
      if (vn < 0) {
        const hit = -vn;
        if (hit > FALL_SAFE && m.y < -0.3 && !this.perk(b, 'worm') && this.phase !== 'intro') { const d = Math.min(30, 4 + (hit - FALL_SAFE) * 0.085); this.damage(b, d, null, 'fall'); this.maybe(0.7, b, 'fall', {}, 0.5); }
        if (b.tumble && hit > 125) {
          b.vx = (b.vx - vn * m.x) * 0.74 - vn * m.x * 0.4; b.vy = (b.vy - vn * m.y) * 0.74 - vn * m.y * 0.4; b.rv *= -0.6;
          this.snd('bounce', 0, 0.08); this.fx.dust(b.x, b.y, 3);
        } else if (m.y < -0.35 && this.land(b)) return;
        else { b.vx -= vn * m.x; b.vy -= vn * m.y; }
      }
      b.x += m.x * 0.9; b.y += m.y * 0.9;
      break;
    }
    if (b.air > 7) { b.wedged = true; b.ground = true; b.tumble = false; }
  }
  land(b) {
    for (let k = -9; k <= 15; k++) {
      if (!this.t.solid(b.x, b.y + k) && (this.t.solid(b.x, b.y + k + 1))) {
        b.y = Math.round(b.y + k); b.ground = true; b.tumble = b.flip = false; b.vx = b.vy = 0; b.wx = 0;
        b.rot = Math.atan2(Math.sin(b.rot), Math.cos(b.rot));
        if (b.air > 0.3) { this.snd('land', 0, 0.06); this.fx.dust(b.x, b.y, 4); }
        return true;
      }
    }
    return false;
  }

  stepShots() {
    for (const p of this.shots.slice()) {
      p.px = p.x; p.py = p.y;
      let hit = null;
      if (p.s.home) hit = this.stepWasp(p);
      else hit = stepShot(p, this.t, this.wind, this.bugs);
      if (p.bounced) { p.bounced = false; this.snd('bounce', 0, 0.06); }
      p.rot += p.s.spin ? p.vx * 0.012 * p.s.spin : 0;
      if (p.s.trail === 'smoke' || (p.s.trail === 'spark' && rnd() < 0.6)) this.fx.add(p.s.trail, p.x - p.vx * 0.014, p.y - p.vy * 0.014 - (p.s.trail === 'spark' ? 22 : 0), { r: rnd.range(3, 6), life: 0.5, vy: p.s.trail === 'spark' ? -60 : -8, vx: p.s.trail === 'spark' ? rnd.range(-60, 60) : 0, light: true });
      if (p.s.fuse) {
        const was = p.fuse;
        p.fuse -= DT;
        if (p.s.holy && was > 1.7 && p.fuse <= 1.7) this.snd('holy');
        else if (Math.ceil(was) !== Math.ceil(p.fuse)) this.snd('tick');
        if (p.fuse <= 0) hit = 'fuse';
      }
      for (const b of this.bugs) if (b.alive && b.ground && b !== this.active && !(b.panic > 0) && dist(b.x, b.y - 20, p.x, p.y) < 175 && (p.vx * (b.x - p.x) > -4000 || p.still)) { b.panic = 0.6; b.idleT = 0; this.maybe(0.1, b, 'panic'); }
      if (p.y > this.waterShown + 6) { this.fx.splash(p.x, this.waterShown); this.snd('splash'); this.remove(p); continue; }
      if (p.x < -500 || p.x > W + 500) { this.remove(p); continue; }
      if (hit) {
        this.remove(p);
        this.explode(p.x, p.y, { blast: p.s.blast, dmg: p.s.dmg, push: p.s.push, by: p.owner, weapon: p.weapon });
        if (p.s.split) for (let i = 0; i < p.s.split[1]; i++) { const a = -Math.PI / 2 + (i / (p.s.split[1] - 1) - 0.5) * 1.9; const v = rnd.range(270, 390); this.spawn(p.s.split[0], p.x, p.y - 14, Math.cos(a) * v, Math.sin(a) * v, p.owner, p.weapon); }
      }
    }
  }
  remove(p) { const i = this.shots.indexOf(p); if (i >= 0) this.shots.splice(i, 1); }
  stepWasp(p) {
    p.age += DT;
    this.snd('wasp', 0, 0.09);
    if (p.age > 0.45) {
      const want = Math.atan2(p.target.y - p.y, p.target.x - p.x);
      const cur = Math.atan2(p.vy, p.vx);
      const d = Math.atan2(Math.sin(want - cur), Math.cos(want - cur));
      const a = cur + clamp(d, -5.2 * DT, 5.2 * DT);
      const v = Math.min(520, Math.hypot(p.vx, p.vy) + 420 * DT);
      p.vx = Math.cos(a) * v; p.vy = Math.sin(a) * v;
    }
    p.x += p.vx * DT; p.y += p.vy * DT;
    if (this.t.solid(p.x, p.y) || p.age > p.s.life || dist(p.x, p.y, p.target.x, p.target.y) < 9) return 'hit';
    for (const b of this.bugs) if (b.alive && !(b === p.owner && p.age < 0.8) && dist(b.x, b.y - 22, p.x, p.y) < 26) return 'hit';
    return null;
  }

  fallThing(o, r = 0) {
    if (this.t.solid(o.x, o.y + 1 + r)) { o.vy = 0; while (this.t.solid(o.x, o.y + r)) o.y--; return true; }
    o.vy = Math.min(o.vy + G * DT, 700);
    const n = Math.ceil((o.vy * DT) / 3);
    for (let i = 0; i < n; i++) { o.y += (o.vy * DT) / n; if (this.t.solid(o.x, o.y + 1 + r)) { o.vy = 0; return true; } }
    return false;
  }

  stepThings() {
    const wet = (o) => { if (o.y > this.waterShown + 10) { this.fx.splash(o.x, this.waterShown); return true; } return false; };
    for (const c of this.cans) {
      this.fallThing(c);
      if (c.t >= 0) { c.t -= DT; if (c.t < 0) { c.gone = true; this.explode(c.x, c.y - 12, { blast: 46, dmg: 38, push: 1.15, by: c.by }); for (let i = 0; i < 14; i++) this.fx.add('drop', c.x, c.y - 14, { vx: rnd.range(-300, 300), vy: rnd.range(-520, -100), r: rnd.range(3, 7), color: '#8a3b22', g: 900, life: 1.1 }); } }
      if (wet(c)) c.gone = true;
    }
    this.cans = this.cans.filter((c) => !c.gone);
    for (const c of this.traps) {
      this.fallThing(c);
      c.arm -= DT;
      if (c.snap < 0 && c.arm <= 0) for (const b of this.bugs) if (b.alive && Math.abs(b.x - c.x) < 24 && Math.abs(b.y - c.y) < 34 && (!b.ground || b.walking)) { c.snap = 0.22; this.snd('trap'); this.fx.word(c.x, c.y - 60, 'SNAP!', 40); break; }
      if (c.snap >= 0) { c.snap -= DT; if (c.snap < 0) { c.gone = true; this.explode(c.x, c.y + 2, { blast: 26, dmg: 34, push: 1.5, by: c.by && this.phase === 'retreat' ? c.by : null }); } }
      if (wet(c)) c.gone = true;
    }
    this.traps = this.traps.filter((c) => !c.gone);
    for (const c of this.tombs) { this.fallThing(c); if (wet(c)) c.gone = true; }
    this.tombs = this.tombs.filter((c) => !c.gone);
    for (const c of this.crates) {
      if (!c.land) { c.y += 135 * DT; c.x += Math.sin(this.now * 2) * 14 * DT; if (this.t.solid(c.x, c.y + 1) || this.t.solid(c.x - 10, c.y + 1) || this.t.solid(c.x + 10, c.y + 1)) { c.land = true; c.vy = 0; this.snd('land'); this.fx.dust(c.x, c.y, 6); } } else this.fallThing(c);
      for (const b of this.bugs) if (b.alive && b.hp > 0 && !c.gone && dist(b.x, b.y - 18, c.x, c.y - 16) < 33) this.collect(b, c);
      if (wet(c)) c.gone = true;
    }
    this.crates = this.crates.filter((c) => !c.gone);
    for (const p of this.gas) {
      p.t += DT; p.vx = p.vx * 0.965 + this.wind * 1.5; p.vy = p.vy * 0.96 - 0.1; p.r = Math.min(27, p.r + 26 * DT);
      const nx = p.x + p.vx * DT; const ny = p.y + p.vy * DT;
      if (this.t.solid(nx, ny)) { p.vx *= -0.3; p.vy = -Math.abs(p.vy) * 0.4 - 12; } else { p.x = nx; p.y = ny; }
      if (p.t > 0.25) for (const b of this.bugs) if (b.alive && !b.poison && b !== p.by && dist(b.x, b.y - 22, p.x, p.y) < p.r + 12) { b.poison = true; this.damage(b, 12, p.by, 'spray'); this.maybe(0.7, b, 'poison', {}, 0.6); }
    }
    this.gas = this.gas.filter((p) => p.t < p.life);
  }

  collect(b, c) {
    c.gone = true;
    b.team.stats.crates++;
    if (c.kind === 'health') { this.heal(b, 25); this.say(b, 'heal'); this.emit('toast', { text: `${b.name} found a plaster. +25 HP`, color: b.team.color }); } else {
      const w = WEAPONS[c.weapon];
      if (b.team.ammo[c.weapon] >= 0) b.team.ammo[c.weapon]++;
      this.snd('crate'); this.say(b, 'crate'); this.emit('toast', { text: `${b.name} unboxed: ${w.name}`, color: b.team.color, weapon: c.weapon }); this.emit('ammo', {});
    }
    if (b.ground && b !== this.active) this.act(b, 'dance');
    this.fx.stars(c.x, c.y - 16, 8);
  }

  stepSpecial() {
    const s = this.special;
    if (!s) return;
    s.t += DT;
    if (s.kind === 'pigeon') {
      s.x += s.dir * 560 * DT;
      const at = s.tx - s.dir * (150 - s.n * 58 + 60);
      if (s.n < 5 && (s.x - at) * s.dir > 0) { s.n++; this.spawn('egg', s.x, s.y + 26, s.dir * 210, 40, s.by, 'pigeon'); this.snd('pop'); }
      if (Math.abs(s.x - s.tx) > 1300 && s.n >= 5) this.special = null;
      if (s.t > 9) this.special = null;
    } else {
      if (s.t < 0.95) return;
      if (!s.hit) {
        s.y += 2100 * DT;
        let top = this.waterShown + 30;
        for (let dx = -70; dx <= 70; dx += 10) { const g = this.t.groundBelow(s.x + dx, 0); if (g >= 0) top = Math.min(top, g); }
        for (const b of this.bugs) if (b.alive && Math.abs(b.x - s.x) < 72) top = Math.min(top, b.y - 6);
        if (s.y >= top) {
          s.y = top + 26; s.hit = true; s.hitT = s.t;
          for (const dx of [-52, -18, 18, 52]) this.t.carve(s.x + dx, top + 16, 34);
          this.snd('stomp'); this.fx.shake = 40; this.fx.word(s.x, top - 150, 'STOMP!', 95);
          for (let i = 0; i < 30; i++) this.fx.add('smoke', s.x + rnd.range(-90, 90), top + 10, { vx: rnd.range(-330, 330), vy: rnd.range(-110, 0), r: rnd.range(9, 22), life: rnd.range(0.5, 1.2), drag: 3, light: true });
          let n = 0;
          for (const b of this.bugs) {
            if (!b.alive) continue;
            const dx = Math.abs(b.x - s.x);
            if (dx < 84 && b.y > top - 20 && b.y < top + 130) { this.act(b, 'squash'); this.damage(b, 78, s.by, 'boot'); b.vy = 0; n += 1; } else if (dx < 330 && b.ground) this.knock(b, Math.sign(b.x - s.x) * 90, -260);
          }
          for (const c of this.cans) if (Math.abs(c.x - s.x) < 95) this.popCan(c, s.by, 0.3);
          if (n) this.later(1.1, () => this.emit('meme', { kind: 'squash', me: s.by.name, x: s.x, y: top }));
        }
      } else if (s.t - s.hitT > 0.9) { s.y -= 900 * DT; if (s.y < -600) this.special = null; }
    }
  }

  // ---------------------------------------------------------------- between turns

  resolve() {
    this.quietT = 0;
    const dead = this.bugs.find((b) => b.alive && b.hp <= 0);
    if (dead) {
      this.dying = dead; dead.dying = true; dead.dyingT = 0; dead.say = null; this.phase = 'death';
      this.say(dead, 'death', {}, true);
      if (this.selfOwn === dead) { this.selfOwn = null; this.emit('meme', { kind: 'self', me: dead.name, x: dead.x, y: dead.y }); } else if (rnd() < 0.3) this.snd('trombone');
      return;
    }
    const left = this.teams.filter((t) => this.living(t).length);
    if (left.length <= 1) { this.over(left[0] || null); return; }
    if (!this.missChecked) {
      this.missChecked = true;
      if (this.attacked && this.fired && this.turnDmg <= 0 && this.fired !== 'trap') {
        const b = this.active; b.team.stats.misses++;
        if (b.alive && b.hp > 0) { this.act(b, rnd.pick(['shrug', 'facepalm', 'sad'])); this.say(b, 'miss', {}, true); }
        const near = this.bugs.filter((x) => x.alive && x.team !== b.team).sort((p, q) => dist(p.x, p.y, b.x, b.y) - dist(q.x, q.y, b.x, b.y)).slice(0, 4);
        const v = rnd.pick(near);
        if (v) this.later(1, () => { this.act(v, rnd.pick(['clap', 'laugh', 'point', 'dab'])); this.say(v, 'missTaunt', {}, true); });
        this.beat = this.o.attract ? 1.4 : 2.7;
        this.emit('meme', { kind: 'miss', me: b.name, x: b.x, y: b.y });
        this.fired = null;
        return;
      }
    }
    this.fired = null;
    if (!this.postDone) {
      this.postDone = true;
      if (this.round >= this.o.floodRound) {
        if (!this.sudden) { this.sudden = true; this.emit('flood', {}); this.snd('airhorn'); }
        this.water -= 34; this.snd('splash'); this.maybe(0.5, rnd.pick(this.bugs.filter((b) => b.alive)), 'flood');
        this.beat = 0.9;
      }
      if (this.o.crates && rnd() < 0.5 && this.crates.length < 6) this.dropCrate();
      return;
    }
    this.startTurn();
  }

  dropCrate() {
    let x = 0;
    for (let i = 0; i < 20; i++) { x = rnd.range(200, W - 200); const g = this.t.groundBelow(x, 0); if (g > 0 && g < this.water - 40) break; }
    const pool = WEAPON_IDS.flatMap((w) => Array(WEAPONS[w].drop || 0).fill(w));
    const kind = rnd() < 0.33 ? 'health' : 'weapon';
    this.crates.push({ x, y: -60, vy: 0, kind, weapon: rnd.pick(pool), land: false });
    this.emit('toast', { text: kind === 'health' ? 'First aid incoming' : 'A matchbox of dubious weapons is falling' });
  }

  over(team) {
    this.phase = 'over'; this.winner = team;
    if (team) { const b = this.living(team).sort((p, q) => p.y - q.y)[0]; this.active = b; this.say(b, 'win', {}, true); for (const x of team.bugs) x.anim = 'idle'; }
    this.snd('fanfare');
    this.emit('over', { team });
  }

  /** Where the camera would like to look. */
  pickFocus() {
    const f = this.focus;
    const set = (x, y, z) => { f.x = x; f.y = y; f.z = z; };
    const s = this.special;
    if (this.phase === 'intro') return set(W / 2, H * 0.52, 0.62);
    if (s) return set(s.kind === 'pigeon' ? (this.shots.length ? this.shots[0].x : clamp(s.x, 0, W)) : s.x, s.kind === 'pigeon' ? (this.shots.length ? this.shots[0].y : s.y + 260) : s.hit ? s.y - 60 : this.t.groundBelow(s.x, 0) - 120, 0.85);
    if (this.dying) return set(this.dying.x, this.dying.y - 30, 1.65);
    if (this.shots.length) { const p = this.shots[this.shots.length - 1]; if (!(p.s.trail === 'spark' && this.phase === 'retreat')) return set(p.x + p.vx * 0.16, p.y + p.vy * 0.06, 0.92); }
    const c = this.crates.find((k) => !k.land);
    if (c && this.phase === 'settle') return set(c.x, c.y + 120, 0.9);
    if (this.phase !== 'play') { const flying = this.bugs.filter((b) => b.alive && b.tumble && !b.ground).sort((p, q) => Math.hypot(q.vx, q.vy) - Math.hypot(p.vx, p.vy))[0]; if (flying) return set(flying.x, flying.y - 30, 1.1); if (this.phase === 'settle' && this.settleT < 1.4) return undefined; }
    const b = this.active;
    f.low = this.phase === 'over' ? 230 : 0; // leave room for the results card
    if (b && b.alive && this.phase === 'over') return set(b.x, b.y + 95, 1.2);
    if (b && b.alive) return set(b.x + b.face * 70, b.y - 60, this.phase === 'ready' ? 1.22 : 1.02);
    return undefined;
  }
}
export { TAU };
