import { rnd, clamp } from './util.js';
import { SPECIES, SPECIES_IDS, drawPortrait } from './bugs.js';
import { WEAPONS, WEAPON_IDS, weaponIcon } from './weapons.js';
import { MAPS, MAP_IDS, buildMap, drawBackdrop, W, H } from './maps.js';
import { MEMES } from './quips.js';
import { sfx, volumes, applyVolumes } from './audio.js';

export const $ = (s, r = document) => r.querySelector(s);
const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; };
const esc = (s) => String(s).replace(/[&<>"']/g, (m) => `&#${m.charCodeAt(0)};`);
const ARROW = (l) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${l ? 'M16 4v16L5 12z' : 'M8 4v16l11-8z'}"/></svg>`;

export const COLORS = [
  { color: '#e8402c', ink: '#fff' }, { color: '#2f8fe0', ink: '#fff' }, { color: '#f7c52b', ink: '#24132b' }, { color: '#9a5fdb', ink: '#fff' },
];

// ------------------------------------------------------------------ settings

const KEY = 'bug-warzone-setup';
const defaults = () => ({
  teams: [{ species: 'worm', name: '', ai: null }, { species: 'cockroach', name: '', ai: 'normal' }, null, null],
  map: 'garden', seed: rnd.int(1, 99999), count: 3, turnTime: 45, perks: true, memes: true, volumes: { ...volumes },
});
export function loadSetup() {
  const d = defaults();
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s && Array.isArray(s.teams) && s.teams.length === 4) {
      s.teams = s.teams.map((t) => (t && SPECIES[t.species] ? { species: t.species, name: String(t.name || '').slice(0, 16), ai: ['easy', 'normal', 'hard'].includes(t.ai) ? t.ai : null } : null));
      if (s.teams.filter(Boolean).length < 2) s.teams = d.teams;
      if (!MAPS[s.map]) s.map = 'garden';
      Object.assign(volumes, s.volumes);
      return { ...d, ...s, seed: d.seed, count: clamp(s.count | 0, 1, 5) };
    }
  } catch { /* private mode or old data: start fresh */ }
  return d;
}
export function saveSetup(s) { try { localStorage.setItem(KEY, JSON.stringify({ ...s, volumes })); } catch { /* fine */ } }

// ------------------------------------------------------------------ setup screen

export class Setup {
  constructor(state) {
    this.s = state;
    this.anims = ['idle', 'idle', 'idle', 'idle'];
    this.renderBoxes(); this.renderMaps(); this.renderRules();
    $('#reroll').onclick = () => { sfx('click'); this.s.seed = rnd.int(1, 99999); this.renderMaps(); };
  }
  save() { saveSetup(this.s); }

  renderBoxes(focus) {
    const root = $('#boxes');
    root.textContent = '';
    this.s.teams.forEach((t, i) => {
      if (!t) {
        const b = el('<div class="box empty"><button>Add a team<small>Friend or bot, we don’t judge</small></button></div>');
        $('button', b).onclick = () => { sfx('crate'); const used = this.s.teams.filter(Boolean).map((x) => x.species); this.s.teams[i] = { species: SPECIES_IDS.find((x) => !used.includes(x)), name: '', ai: null }; this.hop(i, 'wave'); this.renderBoxes(); this.save(); };
        root.append(b); return;
      }
      const sp = SPECIES[t.species];
      const b = el(`<article class="box" style="--c:${COLORS[i].color};--on:${COLORS[i].ink}">
        <div class="label"><input id="name-${i}" maxlength="16" aria-label="Team ${i + 1} name" placeholder="${esc(sp.team)}" value="${esc(t.name)}">
          <div class="art"><button class="arrow" data-d="-1" aria-label="Previous bug">${ARROW(1)}</button><canvas width="300" height="300"></canvas><button class="arrow" data-d="1" aria-label="Next bug">${ARROW()}</button></div>
          <h3>${sp.name}</h3><p class="motto">${sp.motto}</p><p class="perk"><span><b>${sp.perk}.</b> ${sp.perkDesc}</span></p></div>
        <div class="foot"><div class="seg">${[[null, 'Human'], ['easy', 'Easy bot'], ['normal', 'Bot'], ['hard', 'Hard bot']].map(([v, n]) => `<button data-ai="${v}" aria-pressed="${t.ai === v}">${n}</button>`).join('')}</div></div></article>`);
      $('input', b).oninput = (e) => { t.name = e.target.value; this.save(); };
      b.querySelectorAll('[data-d]').forEach((a) => { a.onclick = () => { sfx('jump'); t.species = SPECIES_IDS[(SPECIES_IDS.indexOf(t.species) + +a.dataset.d + SPECIES_IDS.length) % SPECIES_IDS.length]; this.hop(i, rnd.pick(['dance', 'dab', 'flex', 'wave', 'laugh'])); this.renderBoxes([i, a.dataset.d]); this.save(); }; });
      b.querySelectorAll('[data-ai]').forEach((a) => { a.onclick = () => { sfx('click'); t.ai = a.dataset.ai === 'null' ? null : a.dataset.ai; b.querySelectorAll('[data-ai]').forEach((x) => x.setAttribute('aria-pressed', x === a)); this.save(); }; });
      if (this.s.teams.filter(Boolean).length > 2) { const x = el('<button class="close" aria-label="Remove this team">×</button>'); x.onclick = () => { sfx('pop'); this.s.teams[i] = null; this.renderBoxes(); this.save(); }; b.append(x); }
      root.append(b);
      if (focus && focus[0] === i) $(`[data-d="${focus[1]}"]`, b).focus({ preventScroll: true });
    });
  }
  hop(i, a) { this.anims[i] = a; clearTimeout(this[`t${i}`]); this[`t${i}`] = setTimeout(() => { this.anims[i] = 'idle'; }, 1500); }

  renderMaps() {
    const root = $('#maps');
    root.textContent = '';
    for (const id of MAP_IDS) {
      const b = el(`<button class="map" aria-pressed="${this.s.map === id}" title="${esc(MAPS[id].blurb)}"><canvas width="320" height="200"></canvas><span>${MAPS[id].name}</span></button>`);
      b.onclick = () => { sfx('click'); this.s.map = id; root.querySelectorAll('.map').forEach((x) => x.setAttribute('aria-pressed', x === b)); this.save(); };
      root.append(b);
      const cv = $('canvas', b); const seed = this.s.seed;
      setTimeout(() => { // the thumbnail is the actual layout you will play
        if (seed !== this.s.seed) return;
        const m = buildMap(id, seed, 0.3); const c = cv.getContext('2d'); const z = 320 / W;
        drawBackdrop(c, m, { x: W / 2, y: H / 2, z }, 320, 200); c.drawImage(m.terrain.canvas, 0, 30, 320, H * z); c.fillStyle = m.theme.water[1]; c.fillRect(0, 186, 320, 14);
      }, 30);
    }
  }

  renderRules() {
    const root = $('#rules');
    root.textContent = '';
    const row = (label, key, opts) => { const r = el(`<div class="rule"><span>${label}</span><div class="seg">${opts.map(([v, n]) => `<button aria-pressed="${this.s[key] === v}">${n}</button>`).join('')}</div></div>`); r.querySelectorAll('button').forEach((b, i) => { b.onclick = () => { sfx('click'); this.s[key] = opts[i][0]; r.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x === b)); this.save(); }; }); root.append(r); };
    row('Bugs per team', 'count', [1, 2, 3, 4, 5].map((n) => [n, n]));
    row('Turn length', 'turnTime', [[30, '30 s'], [45, '45 s'], [60, '60 s']]);
    row('Bug abilities', 'perks', [[true, 'On'], [false, 'Off']]);
    row('Meme cut-ins', 'memes', [[true, 'On'], [false, 'Off']]);
  }

  draw(t) { let i = 0; document.querySelectorAll('#boxes .box').forEach((b, k) => { const cv = $('.art canvas', b); if (cv) drawPortrait(cv, this.s.teams[k].species, COLORS[k].color, this.anims[k], t + k * 1.7, ['cap', 'party', 'crown', 'propeller'][k], 0.98); i++; }); return i; }
}

// ------------------------------------------------------------------ in-game HUD

export class Hud {
  constructor(game, api) {
    this.g = game; this.api = api; this.lastClock = '';
    $('#toasts').textContent = ''; $('#ready').hidden = true; $('#drawer').hidden = true;
    const root = $('#teams'); root.textContent = '';
    this.max = game.teams.map((t) => t.count * 100);
    this.rows = game.teams.map((t) => { const r = el(`<div class="team" style="--c:${t.color}"><canvas width="68" height="64"></canvas><div><u></u><span><b>${esc(t.name)}</b><em style="font-style:normal"></em></span></div></div>`); drawPortrait($('canvas', r), t.species, t.color, 'idle', 0.5, 'none', 1.05); root.append(r); return r; });
    this.buildDrawer(); this.refresh(); this.weapon(); this.wind();
  }
  refresh() { this.g.teams.forEach((t, i) => { const hp = t.bugs.reduce((n, b) => n + (b.alive ? b.hp : 0), 0); const n = this.g.living(t).length; $('u', this.rows[i]).style.transform = `scaleX(${clamp(hp / this.max[i], 0, 1)})`; $('em', this.rows[i]).textContent = n ? `${n} left` : 'Squished'; this.rows[i].classList.toggle('out', !n); this.rows[i].classList.toggle('on', t === this.g.team && this.g.phase !== 'over'); }); }
  wind() { const w = this.g.wind; const u = $('#wind u'); const k = Math.abs(w) * 50; u.style.left = w < 0 ? `${50 - k}%` : '50%'; u.style.width = `${k}%`; $('#wind b').textContent = Math.abs(w) < 0.05 ? 'none' : `${Math.round(Math.abs(w) * 10)} ${w < 0 ? 'left' : 'right'}`; }
  turn() {
    const g = this.g; const r = $('#ready');
    this.refresh(); this.weapon(); this.wind();
    $('#weapon').hidden = !!g.team.ai; this.closeDrawer();
    if (g.team.ai) { r.hidden = true; return; }
    r.hidden = true; void r.offsetWidth; r.hidden = false;
    r.style.setProperty('--c', g.team.color); r.style.setProperty('--on', g.team.ink);
    r.innerHTML = `<b>${esc(g.team.name)}, you’re up</b><span>${document.body.classList.contains('touch') ? 'Tap to start' : 'Click or press any key to start'} with ${esc(g.active.name)}</span>`;
  }
  play() { $('#ready').hidden = true; }
  weapon() {
    const t = this.g.team; if (!t) return; const w = WEAPONS[t.weapon]; const n = t.ammo[t.weapon];
    const root = $('#weapon'); weaponIcon($('canvas', root), t.weapon, 0.4); $('b', root).textContent = w.name; $('em', root).textContent = n < 0 ? '' : `${n} left`; $('small', root).textContent = w.how;
    const f = $('#fuse'); f.hidden = !w.fusable || !!t.ai || this.g.phase === 'over'; f.querySelectorAll('button').forEach((b) => b.remove());
    if (w.fusable) for (let i = 1; i <= 5; i++) { const b = el(`<button aria-pressed="${t.fuse === i}" aria-label="${i} second fuse">${i}</button>`); b.onclick = () => this.api.fuse(i); f.append(b); }
    this.syncDrawer();
  }
  buildDrawer() {
    const grid = $('#drawer .grid'); grid.textContent = ''; this.slots = {};
    for (const id of WEAPON_IDS) {
      const w = WEAPONS[id]; const b = el(`<button class="w" aria-label="${esc(w.name)}"><canvas width="116" height="104"></canvas><i></i></button>`); weaponIcon($('canvas', b), id, 0.4);
      const info = () => { $('#drawer .info').innerHTML = `<b>${esc(w.name)}</b> ${esc(w.desc)}<br>${esc(w.how)}`; };
      b.onpointerenter = info; b.onfocus = info;
      b.onclick = () => { if (this.g.select(id)) { sfx('click'); this.closeDrawer(); } };
      grid.append(b); this.slots[id] = b;
    }
  }
  syncDrawer() { const t = this.g.team; if (!t) return; for (const id of WEAPON_IDS) { const b = this.slots[id]; const n = t.ammo[id]; b.disabled = n === 0; $('i', b).textContent = n < 0 ? '∞' : n; b.setAttribute('aria-pressed', t.weapon === id); } }
  toggleDrawer() { const d = $('#drawer'); if (!d.hidden) { this.closeDrawer(); return; } if (this.g.phase !== 'play' || this.g.team.ai) return; this.syncDrawer(); d.hidden = false; const w = WEAPONS[this.g.team.weapon]; $('#drawer .info').innerHTML = `<b>${esc(w.name)}</b> ${esc(w.desc)}<br>${esc(w.how)}`; sfx('click'); }
  closeDrawer() { $('#drawer').hidden = true; document.activeElement?.blur?.(); }
  tick() {
    const g = this.g; const c = $('#clock');
    const show = g.phase === 'play' ? Math.ceil(g.clock) : g.phase === 'retreat' ? Math.max(0, Math.ceil(g.clock)) : g.phase === 'ready' ? g.o.turnTime : '';
    const sub = g.phase === 'retreat' ? 'run!' : g.sudden ? 'flooding' : `round ${g.round || 1}`;
    const key = `${show}|${sub}`;
    if (key !== this.lastClock) { this.lastClock = key; $('b', c).textContent = show === '' ? '…' : show; $('span', c).textContent = sub; c.classList.toggle('hot', g.phase === 'play' && g.clock <= 5 && !g.team.ai); }
    $('#weapon').hidden = !!g.team?.ai || !['ready', 'play'].includes(g.phase); $('#clock').hidden = g.phase === 'over' || g.phase === 'intro';
    if ($('#weapon').hidden) $('#fuse').hidden = true;
    const f = $('#fuel'); const j = g.active?.jet > 0; if (f.hidden === !!j) f.hidden = !j; if (j) $('u', f).style.transform = `scaleX(${g.active.jet / 4.6})`;
    if (g.phase !== 'play' && !$('#drawer').hidden) this.closeDrawer();
  }
  toast(text, color) { const t = el(`<div class="toast" ${color ? `style="--c:${color}"` : ''}>${esc(text)}</div>`); $('#toasts').append(t); setTimeout(() => t.remove(), 3600); while ($('#toasts').children.length > 4) $('#toasts').firstChild.remove(); }
  achieve(title, text) { sfx('achieve'); const t = el(`<div class="toast ach"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="#5fae3c"/><path fill="#fff" d="M7 5h10v2h3c0 4-2 5-4 5a5 5 0 0 1-3 2v2h3v2H8v-2h3v-2a5 5 0 0 1-3-2C6 12 4 11 4 7h3z"/></svg><span>Achievement unlocked: ${esc(title)}</span><small>${esc(text)}</small></div>`); $('#toasts').append(t); setTimeout(() => t.remove(), 4600); }
}

// ------------------------------------------------------------------ meme cut-ins

export class Memes {
  constructor() { this.root = $('#meme'); this.last = -99; this.until = 0; }
  get active() { return !this.root.hidden; }
  clear() { this.root.hidden = true; document.body.classList.remove('memeing'); this.root.textContent = ''; $('#stage').classList.remove('grey', 'sepia'); }
  /** Returns { dur, zoom } if a gag fires, otherwise null. */
  play(d, now) {
    const odds = { miss: 0.42, friendly: 0.9, multi: 0.9, big: 0.6, self: 1, squash: 0.85, drown: 0.35 }[d.kind] || 0.5;
    if (this.active || now - this.last < (d.kind === 'self' ? 1 : 9) || rnd() > odds) return null;
    this.last = now;
    const fill = (s) => esc(s).replace(/\{(\w+)\}/g, (_, k) => esc(d[k] || ''));
    this.root.textContent = ''; this.root.hidden = false; document.body.classList.add('memeing');
    if (d.kind === 'drown') { $('#stage').classList.add('sepia'); sfx('bell'); this.root.append(el('<svg class="tbc" viewBox="0 0 520 110"><path d="M8 55 74 6v24h438v50H74v24z" fill="#3a2a1c" stroke="#f2dfae" stroke-width="5"/><text x="290" y="69" text-anchor="middle" font-family="Anton,Impact" font-size="39" fill="#f2dfae">To be continued</text></svg>')); return { dur: 2, zoom: 1.5 }; }
    if (d.kind === 'miss' && rnd() < 0.5) {
      const [a, b, x, y] = rnd.pick([['aim.exe has stopped responding', 'Windows is searching for a target. It found some dirt.', 'Blame wind', 'Cry'], ['Skill not found', `${esc(d.me)} tried to access a talent that does not exist.`, 'Retry', 'Give up'], ['Low accuracy warning', 'You have 0% aim remaining. Plug in a better player?', 'Later', 'Later']]);
      sfx('error'); this.root.append(el(`<div class="dialog"><h4><span>${a}</span><span>×</span></h4><div><svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="20" fill="#e00000" stroke="#500"/><path d="m13 13 18 18M31 13 13 31" stroke="#fff" stroke-width="5"/></svg><section><p>${b}</p></section></div><footer><span>${x}</span><span>${y}</span></footer></div>`)); return { dur: 2.3, zoom: 1.35 };
    }
    const [top, bot] = rnd.pick(MEMES[d.kind] || MEMES.miss);
    if (d.kind === 'self') { $('#stage').classList.add('grey'); sfx('scratch'); } else sfx(d.kind === 'multi' ? 'airhorn' : d.kind === 'miss' ? 'trombone' : 'bonk');
    this.root.append(el(`<div class="cap top">${fill(top)}</div>`)); if (bot) this.root.append(el(`<div class="cap bot ${bot.length > 34 ? 'long' : ''}">${fill(bot)}</div>`));
    return { dur: d.kind === 'self' ? 3.6 : 2.1, zoom: d.kind === 'self' ? 2.1 : 1.6 };
  }
}

// ------------------------------------------------------------------ modals

const modal = $('#modal');
export const closeModal = () => { modal.hidden = true; modal.className = ''; modal.textContent = ''; };
export function showHelp(onClose) {
  const rows = [['A D or ← →', 'Walk'], ['Space or W', 'Jump. Press again mid-air to backflip'], ['Mouse or ↑ ↓', 'Aim'], ['Hold click or F', 'Charge, release to fire'], ['Q or right-click', 'Open the arsenal'], ['1 to 5', 'Set grenade fuse'], ['T', 'Taunt'], ['Wheel, right-drag', 'Zoom and look around'], ['C', 'Re-centre camera'], ['Esc', 'Pause']];
  modal.innerHTML = `<div class="card"><h2>How to play</h2><div class="keys">${rows.map(([k, v]) => `<div><b>${k}</b><span>${v}</span></div>`).join('')}</div>
  <ul><li>Teams take turns. One bug moves and attacks, then the next player takes the mouse.</li><li>Last team with a living bug wins. Everything else is rubble.</li><li>Hurting your own active bug ends the turn. So does falling off things.</li><li>Grab matchboxes for weapons and first-aid tins for 25 HP. Soda cans and mousetraps are exactly as safe as they look.</li><li>From round 9 the water rises every turn. Get high.</li></ul>
  <div class="row"><button class="btn" id="m-ok">Got it</button></div></div>`;
  modal.className = ''; modal.hidden = false; $('#m-ok').onclick = () => { sfx('click'); onClose(); }; $('#m-ok').focus();
}
export function showPause(api) {
  modal.innerHTML = `<div class="card slim"><h2>Paused</h2>${[['sfx', 'Effects'], ['voice', 'Voices'], ['music', 'Music']].map(([k, n]) => `<label class="slider">${n}<input type="range" min="0" max="1" step="0.05" value="${volumes[k]}" data-v="${k}" id="vol-${k}"></label>`).join('')}
  <div class="row"><button class="btn" id="m-go">Keep fighting</button><button class="btn plain small" id="m-help">How to play</button><button class="btn plain small" id="m-quit">Quit to setup</button></div></div>`;
  modal.className = ''; modal.hidden = false;
  modal.querySelectorAll('[data-v]').forEach((i) => { i.oninput = () => { volumes[i.dataset.v] = +i.value; applyVolumes(); api.saveVol(); }; });
  $('#m-go').onclick = api.resume; $('#m-help').onclick = api.help; $('#m-quit').onclick = api.quit; $('#m-go').focus();
}
export function showResults(g, team, api) {
  const best = (f, min = 1) => { const s = [...g.teams].sort((a, b) => f(b.stats) - f(a.stats))[0]; return f(s.stats) >= min ? s : null; };
  const mvp = [...g.bugs].sort((a, b) => b.dealt - a.dealt)[0]; const out = [];
  if (mvp.dealt > 0) out.push(['Employee of the month', `${mvp.name} dealt ${mvp.dealt} damage. Reward: none.`]);
  let t = best((s) => s.misses); if (t) out.push(['Dirt’s worst enemy', `${t.name} missed everyone ${t.stats.misses} time${t.stats.misses > 1 ? 's' : ''}.`]);
  t = best((s) => s.self); if (t) out.push(['Own worst enemy', `${t.name} did ${t.stats.self} damage to themselves.`]);
  t = best((s) => s.drowned); if (t) out.push(['Synchronised drowning', `${t.name} donated ${t.stats.drowned} to ${g.map.theme.waterName}.`]);
  t = best((s) => s.kills); if (t) out.push(['Pest control', `${t.name} squished ${t.stats.kills}.`]);
  t = best((s) => s.crates); if (t) out.push(['Unboxing channel', `${t.name} opened ${t.stats.crates} crate${t.stats.crates > 1 ? 's' : ''}.`]);
  modal.innerHTML = `<div class="card win" style="--c:${team ? team.color : '#5a5563'};--on:${team ? team.ink : '#fff'}"><h2>${team ? `${esc(team.name)} win!` : 'Everybody lost. Impressive.'}</h2><div class="awards">${out.slice(0, 4).map(([a, b]) => `<div><b>${a}</b>${esc(b)}</div>`).join('')}</div>
  <div class="row"><button class="btn" id="m-again">Rematch</button><button class="btn plain" id="m-quit">Change teams</button></div></div>`;
  modal.className = 'clear'; modal.hidden = false; $('#m-again').onclick = api.again; $('#m-quit').onclick = api.quit; $('#m-again').focus();
}
