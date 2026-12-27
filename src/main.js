import { Game, DT } from './game.js';
import { Camera, drawWorld } from './render.js';
import { Input } from './input.js';
import { $, COLORS, Setup, Hud, Memes, loadSetup, saveSetup, showHelp, showPause, showResults, closeModal } from './ui.js';
import { SPECIES, SPECIES_IDS } from './bugs.js';
import { WEAPONS } from './weapons.js';
import { MAP_IDS } from './maps.js';
import { initAudio, sfx, babble, chargeTone, playMusic, stopMusic, volumes, applyVolumes } from './audio.js';
import { rnd } from './util.js';

const canvas = $('#stage');
const ctx = canvas.getContext('2d', { alpha: false });
const setup = loadSetup();
const cam = new Camera();
const memes = new Memes();
let game = null;
let hud = null;
let setupUi = null;
let screen = 'title';
let paused = false;
let modalOpen = false;
let vw = 1; let vh = 1; let dpr = 1;
let muted = false;
const RES = () => (Math.min(devicePixelRatio || 1, 2) > 1.2 ? 2 : 1.5);

function resize() {
  vw = innerWidth; vh = innerHeight; dpr = Math.min(devicePixelRatio || 1, 2);
  if (vw * vh * dpr * dpr > 6e6) dpr = Math.max(1, Math.sqrt(6e6 / (vw * vh)));
  canvas.width = Math.round(vw * dpr); canvas.height = Math.round(vh * dpr);
}
addEventListener('resize', resize);
resize();

const input = new Input(canvas, {
  game: () => game,
  camera: () => cam,
  blocked: () => paused || modalOpen || screen !== 'game',
  fuse: (n) => { if (!game?.team || game.team.ai) return; if (WEAPONS[game.team.weapon].fusable) { game.team.fuse = n; sfx('tick'); hud.weapon(); } },
  toggleDrawer: () => hud?.toggleDrawer(),
  closeDrawer: () => { if (!$('#drawer').hidden) hud.closeDrawer(); },
  skipMeme,
  key(e) {
    if (e.code === 'Escape' && screen === 'game') { if (!$('#drawer').hidden) hud.closeDrawer(); else if (!modalOpen || paused) togglePause(); return true; }
    if (screen !== 'game' || modalOpen || paused) return false;
    if (skipMeme()) return true;
    if (e.code === 'KeyP') { togglePause(); return true; }
    if (e.code === 'KeyM') { toggleMute(); return true; }
    if (e.code === 'KeyC') { cam.panX = cam.panY = 0; cam.user = 1; return true; }
    if ((e.code === 'KeyQ' || e.code === 'Tab') && game.phase === 'play' && !game.team.ai) { if (!e.repeat) hud.toggleDrawer(); return true; }
    return false;
  },
});

function skipMeme() { if (!memes.active) return false; memes.clear(); if (game) game.freeze = 0; cam.punch = null; return true; }
function toggleMute() {
  muted = !muted;
  if (muted) { toggleMute.keep = { ...volumes }; volumes.sfx = volumes.music = volumes.voice = 0; } else Object.assign(volumes, toggleMute.keep);
  applyVolumes(); muteIcon();
}
function muteIcon() { $('#mute').innerHTML = `<svg viewBox="0 0 24 24"><path d="M3 9v6h4l6 5V4L7 9z"/>${muted ? '<path d="m16 9 6 6m0-6-6 6" stroke="currentColor" stroke-width="2.5"/>' : '<path d="M16 8a5 5 0 0 1 0 8m2.5-11a9 9 0 0 1 0 14" fill="none" stroke="currentColor" stroke-width="2.5"/>'}</svg>`; $('#mute').setAttribute('aria-label', muted ? 'Unmute sound' : 'Mute sound'); }
function togglePause() {
  if (paused) { paused = false; modalOpen = false; closeModal(); return; }
  paused = true; modalOpen = true; chargeTone(-1); input.reset();
  showPause({ resume: togglePause, quit: () => { paused = false; go('setup'); }, help: () => showHelp(() => { paused = false; togglePause(); }), saveVol: () => { if (!muted) saveSetup(setup); } });
}

// ------------------------------------------------------------------ screens

function go(to) {
  screen = to;
  modalOpen = paused = false;
  closeModal(); memes.clear(); chargeTone(-1);
  $('#title').hidden = to !== 'title'; $('#setup').hidden = to !== 'setup'; $('#hud').hidden = to !== 'game';
  if (to === 'title') attract();
  if (to === 'setup') { game = null; stopMusic(); setupUi ||= new Setup(setup); }
}

/** Bots battle behind the title screen. */
function attract() {
  const sp = rnd.shuffle(SPECIES_IDS).slice(0, 4);
  game = new Game({ mapId: rnd.pick(MAP_IDS), seed: rnd.int(1, 99999), S: 1.5, attract: true, turnTime: 30, floodRound: 7, teams: sp.map((s, i) => ({ species: s, name: SPECIES[s].team, ...COLORS[i], ai: 'normal', count: 3 })) });
  hud = null; cam.user = 1; cam.panX = cam.panY = 0; cam.punch = null;
  game.on((type) => { if (type === 'over') { const g = game; setTimeout(() => { if (game === g && screen === 'title') attract(); }, 7000); } });
}

function startMatch() {
  saveSetup(setup);
  const seen = {};
  const teams = setup.teams.flatMap((t, i) => {
    if (!t) return [];
    let name = t.name.trim() || SPECIES[t.species].team;
    seen[name] = (seen[name] || 0) + 1;
    if (seen[name] > 1) name += ` ${seen[name]}`;
    return [{ species: t.species, name, ai: t.ai, ...COLORS[i], count: setup.count }];
  });
  go('game');
  game = new Game({ mapId: setup.map, seed: setup.seed, S: RES(), turnTime: setup.turnTime, perks: setup.perks, teams });
  hud = new Hud(game, { fuse: (n) => { game.team.fuse = n; sfx('tick'); hud.weapon(); } });
  memes.last = -99; cam.user = 1; cam.panX = cam.panY = 0; cam.punch = null;
  cam.update(1, { ...game.focus, z: 0.55 }, vw, vh, true);
  playMusic(setup.map); sfx('airhorn');
  const g = game;
  g.on((type, d) => {
    if (g !== game) return;
    switch (type) {
      case 'sfx': sfx(d.name, d.arg, d.gap); break;
      case 'say': babble(d.text, d.b.species, d.b.id); break;
      case 'charge': chargeTone(d.k); break;
      case 'turn': cam.panX = cam.panY = 0; input.reset(); hud.turn(); break;
      case 'play': hud.play(); break;
      case 'hp': hud.refresh(); break;
      case 'weapon': case 'ammo': hud.weapon(); break;
      case 'toast': hud.toast(d.text, d.color); break;
      case 'hint': hud.toast(d.msg); break;
      case 'flood': hud.toast('Somebody left the tap on. The water rises every turn!'); break;
      case 'achieve': hud.achieve(d.title, d.text); break;
      case 'drown': meme({ kind: 'drown', me: d.b.name, x: d.b.x, y: g.waterShown - 60 }); break;
      case 'meme': meme(d); break;
      case 'over': hud.refresh(); $('#weapon').hidden = true; $('#fuse').hidden = true; stopMusic(); setTimeout(() => { if (g === game && screen === 'game') { modalOpen = true; showResults(g, d.team, { again: () => { setup.seed = rnd.int(1, 99999); setupUi?.renderMaps(); startMatch(); }, quit: () => go('setup') }); } }, 2600); break;
      default: break;
    }
  });
}
function meme(d) {
  if (!setup.memes || game.phase === 'over') return;
  const m = memes.play(d, game.now);
  if (!m) return;
  game.freeze = m.dur;
  cam.punch = { x: d.x, y: d.y - 30, z: m.zoom, t: m.dur };
}

// ------------------------------------------------------------------ loop

let last = performance.now();
let acc = 0;
function frame(now) {
  requestAnimationFrame(frame);
  let dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (Math.abs(dt - DT) < 0.003) dt = DT; // steady stepping on 60 Hz screens
  if (screen === 'setup') { setupUi.draw(now / 1000); return; }
  if (!game) return;
  const mouse = cam.toWorld(input.mouse.x, input.mouse.y, vw, vh);
  if (!paused) {
    acc += dt * (game.slow > 0 ? 0.35 : 1);
    let n = 0;
    while (acc >= DT && n++ < 6) {
      acc -= DT;
      if (game.team && !game.team.ai && !game.o.attract) input.apply(game.ctl, mouse, WEAPONS[game.team.weapon].use === 'click');
      game.step();
    }
    if (n >= 6) acc = 0;
    if (memes.active && game.freeze <= 0) memes.clear();
    if (game.o.attract) { const f = { x: game.focus.x - vw * 0.12, y: game.focus.y, z: 1.0 }; cam.update(dt, f, vw, vh); } else cam.update(dt, game.focus, vw, vh);
  }
  drawWorld(ctx, game, cam, vw, vh, dpr, mouse);
  hud?.tick();
}

// ------------------------------------------------------------------ boot

$('#go-setup').onclick = () => { initAudio(); sfx('crate'); go('setup'); };
$('#go-help').onclick = () => { initAudio(); sfx('click'); modalOpen = true; showHelp(() => { modalOpen = false; closeModal(); }); };
$('#start').onclick = () => { initAudio(); startMatch(); };
$('#back').onclick = () => { sfx('click'); go('title'); };
$('#pause').onclick = () => { if (!modalOpen) togglePause(); };
$('#mute').onclick = toggleMute;
$('#weapon').onclick = () => hud?.toggleDrawer();
addEventListener('pointerdown', (e) => { initAudio(); if (e.pointerType === 'touch') document.body.classList.add('touch'); }, true);
addEventListener('keydown', initAudio, true);
document.addEventListener('visibilitychange', () => { if (document.hidden && screen === 'game' && !paused && !modalOpen) togglePause(); });
if (matchMedia('(pointer: coarse)').matches) document.body.classList.add('touch');
muteIcon();

const fonts = ['20px "Bowlby One"', '700 16px "Barlow Condensed"', '700 18px "Comic Neue"', '40px Anton'].map((f) => document.fonts.load(f));
Promise.race([Promise.allSettled(fonts), new Promise((r) => { setTimeout(r, 1500); })]).then(() => { go('title'); requestAnimationFrame(frame); });

// Handy for tests and tinkering in the console.
window.bugWarzone = { sfx, get game() { return game; }, setup, cam, go, startMatch, Game };
