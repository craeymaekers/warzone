import { TAU, INK, ink, ell, poly, rrect, limb } from './util.js';

/*
 * Weapon data and art. Art is drawn along +x with the grip at (0,0).
 *
 * use:
 *   charge  hold to charge, release to launch `shot`
 *   gun     instant bullets
 *   melee   hits whatever is in front
 *   drop    leaves `shot` at your feet
 *   click   picks a spot on the map
 *   hold    runs for as long as fire is held (or `time` runs out)
 *   jet     flight pack; does not end the turn
 *   skip    ends the turn
 *
 * shot: r radius, g gravity, wind 0..1, bounce, fuse seconds (0 = explode on contact),
 *       blast crater radius, dmg damage at the centre, push knockback multiplier
 */

const wood = '#c98a4b';

const pebble = (c) => { ell(c, 0, 0, 5.5, 4.6); ink(c, '#a7adb8', 2); };
const rocket = (c) => {
  poly(c, [-10, -4, -16, -8, -14, 0, -16, 8, -10, 4]); ink(c, '#e8402c', 2);
  c.beginPath(); c.moveTo(-11, -5); c.lineTo(5, -5); c.quadraticCurveTo(14, -3, 15, 0); c.quadraticCurveTo(14, 3, 5, 5); c.lineTo(-11, 5); c.closePath(); ink(c, '#f4b41a', 2.2);
  c.fillStyle = '#e8402c'; c.fillRect(1, -4, 4, 8);
};
const acorn = (c) => {
  ell(c, 0, 2, 7.5, 8.5); ink(c, '#c98235', 2.2);
  c.beginPath(); c.moveTo(-9, -1); c.quadraticCurveTo(-8, -10, 0, -10); c.quadraticCurveTo(8, -10, 9, -1); c.closePath(); ink(c, '#6f4420', 2.2);
  c.beginPath(); c.moveTo(0, -10); c.lineTo(3, -15); c.lineWidth = 3; c.stroke();
};
const dandelion = (c, t) => {
  ell(c, 0, 0, 14); ink(c, 'rgba(190,225,240,.75)', 1.8);
  c.lineWidth = 1.6; c.strokeStyle = '#fff';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU + t; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * 11, Math.sin(a) * 11); c.stroke();
    ell(c, Math.cos(a) * 11, Math.sin(a) * 11, 2.4); c.fillStyle = '#fff'; c.fill();
  }
  ell(c, 0, 0, 5); ink(c, '#b7a26a', 2);
};
const seed = (c) => { ell(c, 0, 3, 2.4, 5); ink(c, '#b7a26a', 1.5); c.beginPath(); for (const x of [-6, -3, 0, 3, 6]) { c.moveTo(0, -2); c.lineTo(x, -10); } c.lineWidth = 1.4; c.strokeStyle = '#fff'; c.stroke(); };
const avocado = (c, t) => {
  c.save(); c.globalAlpha = 0.5 + 0.3 * Math.sin(t * 8);
  c.strokeStyle = '#ffe66b'; c.lineWidth = 2.5;
  for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU + t; c.beginPath(); c.moveTo(Math.cos(a) * 17, Math.sin(a) * 17); c.lineTo(Math.cos(a) * 23, Math.sin(a) * 23); c.stroke(); }
  c.restore();
  c.beginPath(); c.moveTo(0, -14); c.bezierCurveTo(8, -13, 7, -3, 11, 4); c.bezierCurveTo(13, 15, -13, 15, -11, 4); c.bezierCurveTo(-7, -3, -8, -13, 0, -14); ink(c, '#35602a', 2.4);
  c.beginPath(); c.moveTo(0, -10); c.bezierCurveTo(5, -9, 4, -2, 8, 5); c.bezierCurveTo(8, 12, -8, 12, -8, 5); c.bezierCurveTo(-4, -2, -5, -9, 0, -10); c.fillStyle = '#dbe88a'; c.fill();
  ell(c, 0, 5, 4.6); ink(c, '#8a5426', 1.8);
  ell(c, 0, -20, 8, 2.6); c.lineWidth = 2.4; c.strokeStyle = '#f7c52b'; c.stroke();
};
const cracker = (c, t) => {
  for (const x of [-7, 0, 7]) { rrect(c, x - 4, -13, 8, 23, 2); ink(c, '#e8402c', 2); c.fillStyle = '#f7c52b'; c.fillRect(x - 3, -6, 6, 3); }
  c.fillStyle = INK; c.fillRect(-12, 1, 24, 3);
  c.beginPath(); c.moveTo(0, -13); c.quadraticCurveTo(3, -20, 9, -21); c.lineWidth = 2; c.strokeStyle = INK; c.stroke();
  const f = 3 + Math.sin(t * 50) * 1.5; ell(c, 10, -21, f + 2); c.fillStyle = '#ff9d2e'; c.fill(); ell(c, 10, -21, f * 0.6); c.fillStyle = '#fff6b0'; c.fill();
};
export const trap = (c, armed = true) => {
  rrect(c, -17, -5, 34, 6, 1.5); ink(c, wood, 2);
  c.beginPath(); if (armed) c.arc(0, -5, 13, Math.PI * 1.05, Math.PI * 1.55); else c.rect(3, -8, 12, 3); c.lineWidth = 2.4; c.strokeStyle = '#6d7480'; c.stroke();
  poly(c, [4, -5, 14, -5, 12, -12]); ink(c, '#f7c52b', 1.8);
  c.beginPath(); c.arc(-3, -5, 3, 0, TAU); c.lineWidth = 2; c.strokeStyle = INK; c.stroke();
};
export const wasp = (c, t) => {
  for (const k of [0, 1]) { ell(c, -2, -10, 5, 11, -0.4 + Math.sin(t * 70 + k * 3) * 0.6); c.fillStyle = 'rgba(225,242,255,.8)'; c.fill(); c.lineWidth = 1.4; c.strokeStyle = INK; c.stroke(); }
  poly(c, [-13, -2, -21, 0, -13, 3]); ink(c, INK, 1);
  ell(c, -3, 0, 12, 7); ink(c, '#f7c52b', 2.2);
  c.save(); ell(c, -3, 0, 12, 7); c.clip(); c.fillStyle = INK; for (const x of [-11, -5, 1]) c.fillRect(x, -8, 3, 16); c.restore();
  ell(c, 10, -1, 6); ink(c, '#f7c52b', 2.2); ell(c, 12, -2, 2.4); c.fillStyle = '#fff'; c.fill(); ell(c, 12.7, -1.6, 1.2); c.fillStyle = INK; c.fill();
  c.beginPath(); c.moveTo(9, -6); c.lineTo(15, -3.5); c.lineWidth = 2; c.strokeStyle = INK; c.stroke();
};
const egg = (c) => { ell(c, 0, 0, 7, 9); ink(c, '#f4efdf', 2.2); c.fillStyle = '#9db4c0'; for (const [x, y] of [[-2, -3], [2, 1], [-1, 5]]) { ell(c, x, y, 1.2); c.fill(); } };
const bullet = (c) => { ell(c, 0, 0, 3); ink(c, '#fff6b0', 1.2); };

export const SHOTS = {
  pebble: { r: 5, g: 1, wind: 0.15, bounce: 0.35, fuse: 0, blast: 17, dmg: 30, push: 1.0, art: pebble, spin: 1, speed: 1010 },
  rocket: { r: 5, g: 1, wind: 1, bounce: 0, fuse: 0, blast: 46, dmg: 46, push: 1, art: rocket, trail: 'smoke', speed: 960 },
  acorn: { r: 7, g: 1, wind: 0, bounce: 0.45, fuse: 3, blast: 48, dmg: 47, push: 1, art: acorn, spin: 1, speed: 860 },
  dandelion: { r: 8, g: 1, wind: 0.35, bounce: 0.35, fuse: 2.4, blast: 26, dmg: 18, push: 0.7, art: dandelion, spin: 0.5, speed: 860, split: ['seed', 6] },
  seed: { r: 4, g: 0.62, wind: 0.6, bounce: 0, fuse: 0, blast: 25, dmg: 19, push: 0.7, art: seed },
  avocado: { r: 10, g: 1, wind: 0, bounce: 0.25, fuse: 3.4, blast: 104, dmg: 92, push: 1.6, art: avocado, spin: 0.35, speed: 780, holy: true },
  cracker: { r: 9, g: 1, wind: 0, bounce: 0.15, fuse: 4.5, blast: 74, dmg: 72, push: 1.35, art: cracker, trail: 'spark' },
  wasp: { r: 6, g: 0, wind: 0, bounce: 0, fuse: 0, blast: 42, dmg: 44, push: 1, art: wasp, home: true, life: 7 },
  egg: { r: 7, g: 1, wind: 0.3, bounce: 0, fuse: 0, blast: 32, dmg: 23, push: 0.8, art: egg },
};

const launcher = (c) => { // cardboard tube
  rrect(c, -20, -7, 42, 13, 3); ink(c, '#d9a866', 2.5); ell(c, 22, -0.5, 3.2, 7.5); ink(c, '#8a5a2c', 2.2);
  c.fillStyle = '#e8402c'; c.fillRect(-10, -5.5, 6, 10.5); poly(c, [-20, -7, -27, -10, -27, 9, -20, 6]); ink(c, '#b57f41', 2.2);
};

/** ammo: starting count, -1 = unlimited. drop: how often it turns up in crates. */
export const WEAPONS = {
  sling: { name: 'Slingshot', use: 'charge', shot: 'pebble', ammo: -1, how: 'Hold to pull back, release to shoot.', desc: 'A rock, a rubber band and unearned confidence.',
    art(c) { limb(c, (g) => { g.moveTo(-3, 12); g.lineTo(0, 0); g.lineTo(11, -11); g.moveTo(0, 0); g.lineTo(12, 7); }, 4, wood, 2.2); c.beginPath(); c.moveTo(11, -11); c.lineTo(-8, -1); c.lineTo(12, 7); c.lineWidth = 2.5; c.strokeStyle = '#d23b5e'; c.stroke(); c.save(); c.translate(-7, -1); pebble(c); c.restore(); } },
  bazooka: { name: 'Bug-zooka', use: 'charge', shot: 'rocket', ammo: -1, how: 'Hold to charge, release to fire. The wind will betray you.', desc: 'Toilet roll tube. Military grade.', art: launcher },
  grenade: { name: 'Acorn grenade', use: 'charge', shot: 'acorn', ammo: -1, fusable: true, throws: true, how: 'Hold to charge. Keys 1 to 5 set the fuse.', desc: 'Pull stem. Throw acorn. Not the other way round.', art: acorn },
  cluster: { name: 'Dandelion bomb', use: 'charge', shot: 'dandelion', ammo: 2, drop: 5, fusable: true, throws: true, how: 'Hold to charge. Bursts into six exploding seeds.', desc: 'Make a wish. Preferably from a distance.', art: dandelion },
  shotgun: { name: 'Pepper shotgun', use: 'gun', ammo: -1, shots: 2, pellets: 1, dmg: 25, blast: 14, push: 0.75, spread: 0, how: 'Aim and shoot. You get two shots.', desc: 'Freshly ground.',
    art(c) { poly(c, [-22, 2, -8, -4, -8, 6, -20, 13]); ink(c, wood, 2.4); rrect(c, -9, -6, 34, 5.5, 2); ink(c, '#6d7480', 2.2); rrect(c, -9, -1, 34, 5, 2); ink(c, '#565d69', 2.2); rrect(c, 2, 2.5, 13, 5, 2); ink(c, wood, 2); } },
  minigun: { name: 'Staple gun', use: 'gun', ammo: 3, drop: 4, shots: 1, pellets: 13, dmg: 5, blast: 7, push: 0.3, spread: 0.055, how: 'Aim and shoot. Sprays 13 staples.', desc: 'HR has been notified.',
    art(c) { poly(c, [-10, 0, -14, 15, -5, 15, -1, 2]); ink(c, '#33404d', 2.2); rrect(c, -14, -9, 38, 12, 4); ink(c, '#2f9fd0', 2.4); c.fillStyle = '#c9d2dc'; c.fillRect(13, -3, 9, 4); c.beginPath(); c.moveTo(-12, -10); c.lineTo(12, -15); c.lineWidth = 4; c.strokeStyle = INK; c.stroke(); } },
  knife: { name: 'Butter knife', use: 'melee', ammo: -1, dmg: 36, push: 230, reach: 50, how: 'Get close, then press fire.', desc: 'Spreads butter. Also panic.',
    art(c) { rrect(c, -10, -3.5, 15, 7, 3); ink(c, '#e8402c', 2.2); c.beginPath(); c.moveTo(5, -4); c.lineTo(27, -5); c.quadraticCurveTo(35, -2, 31, 4); c.lineTo(5, 4); c.closePath(); ink(c, '#dfe6ee', 2.4); c.beginPath(); c.moveTo(9, 0); c.lineTo(26, 0); c.lineWidth = 1.5; c.strokeStyle = '#a7b2be'; c.stroke(); } },
  swatter: { name: 'Fly swatter', use: 'melee', ammo: 2, drop: 5, dmg: 18, push: 830, reach: 58, how: 'Get close, aim the launch direction, press fire.', desc: 'Low damage. Superb distance. Think golf.',
    art(c) { limb(c, (g) => { g.moveTo(-10, 0); g.lineTo(16, 0); }, 3, '#c9d2dc', 2); rrect(c, 14, -12, 24, 24, 5); ink(c, '#ff5fa2', 2.4); c.beginPath(); for (let i = 1; i < 4; i++) { c.moveTo(14 + i * 6, -10); c.lineTo(14 + i * 6, 10); c.moveTo(16, -12 + i * 6); c.lineTo(36, -12 + i * 6); } c.lineWidth = 1.4; c.strokeStyle = 'rgba(36,19,43,.6)'; c.stroke(); } },
  cracker: { name: 'Firecracker', use: 'drop', shot: 'cracker', ammo: 1, drop: 4, retreat: 5, how: 'Press fire to drop it. Then run.', desc: 'Drop it. Leg it. Don’t look back, it’s cooler.', art(c, t) { c.save(); c.scale(0.8, 0.8); c.translate(6, 0); cracker(c, t); c.restore(); } },
  trap: { name: 'Mousetrap', use: 'drop', shot: 'trap', ammo: 1, drop: 4, retreat: 4, how: 'Press fire to set it. Anything that walks past is launched.', desc: 'Includes cheese, for the ambience.', art(c) { c.save(); c.translate(6, 3); c.scale(0.8, 0.8); trap(c); c.restore(); } },
  spray: { name: 'Bug spray', use: 'hold', ammo: 1, drop: 4, time: 1.5, how: 'Hold fire. The gas drifts with the wind and poisons whoever breathes it.', desc: 'Banned by the Geneva Convention for insects.',
    art(c) { rrect(c, -7, -7, 13, 24, 3); ink(c, '#58b947', 2.4); c.fillStyle = '#fff'; c.fillRect(-6, 0, 11, 8); ell(c, -0.5, 4, 2.6); c.fillStyle = INK; c.fill(); rrect(c, -4, -13, 8, 6, 1.5); ink(c, '#c9d2dc', 2); c.beginPath(); c.moveTo(4, -10); c.lineTo(9, -10); c.lineWidth = 3; c.strokeStyle = INK; c.stroke(); } },
  wasp: { name: 'Angry wasp', use: 'click', shot: 'wasp', ammo: 1, drop: 4, how: 'Click a target. The wasp takes it personally.', desc: 'No training needed. It was already like this.', art(c, t) { c.save(); c.translate(10, 0); wasp(c, t); c.restore(); } },
  pigeon: { name: 'Pigeon strike', use: 'click', ammo: 1, drop: 3, how: 'Click where the eggs should land.', desc: 'Paid for with half a chip.',
    art(c) { ell(c, 4, 2, 14, 9, -0.1); ink(c, '#8f9db0', 2.4); poly(c, [-8, 0, -22, -3, -20, 7, -8, 7]); ink(c, '#6c788b', 2.2); ell(c, 17, -8, 7); ink(c, '#5d8f8a', 2.2); poly(c, [23, -9, 30, -6, 23, -5]); ink(c, '#f4b41a', 1.8); ell(c, 19, -9, 1.8); c.fillStyle = '#ff7b2e'; c.fill(); } },
  avocado: { name: 'Holy avocado', use: 'charge', shot: 'avocado', ammo: 0, drop: 2, throws: true, how: 'Hold to charge. Do not be anywhere near it.', desc: 'Costs a house deposit. Removes a house.', art(c, t) { c.save(); c.translate(6, 0); avocado(c, t); c.restore(); } },
  boot: { name: 'The boot', use: 'click', ammo: 0, drop: 2, how: 'Click a column. Something large will arrive.', desc: 'The natural predator.',
    art(c) { c.save(); c.scale(0.75, 0.75); c.translate(2, 4); boot(c); c.restore(); } },
  drill: { name: 'Power drill', use: 'hold', ammo: 1, drop: 3, time: 2.6, how: 'Hold fire and steer with your aim to dig a tunnel.', desc: 'It’s 7 a.m. on a Sunday somewhere.',
    art(c, t) { poly(c, [-9, 2, -13, 17, -3, 17, 0, 2]); ink(c, '#33404d', 2.2); rrect(c, -14, -8, 27, 12, 4); ink(c, '#f4b41a', 2.4); poly(c, [13, -5, 31, -2 + Math.sin(t * 60), 13, 2]); ink(c, '#c9d2dc', 2); } },
  jet: { name: 'Soda jetpack', use: 'jet', ammo: 1, drop: 4, how: 'Press fire to strap in. Jump thrusts, left and right steer. You can still attack after.', desc: 'Shake well. Regret mid-air.',
    art(c) { rrect(c, -6, -14, 14, 26, 3); ink(c, '#e8402c', 2.4); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-5, 2); c.quadraticCurveTo(1, -7, 7, 0); c.lineTo(7, 4); c.quadraticCurveTo(1, -2, -5, 7); c.fill(); ell(c, 1, -14, 7, 2.2); ink(c, '#c9d2dc', 1.8); } },
  portal: { name: 'Teleport', use: 'click', ammo: 1, drop: 3, how: 'Click an empty spot. Ends your turn.', desc: 'Running away, but with physics.',
    art(c, t) { for (let i = 3; i > 0; i--) { ell(c, 6, 0, i * 4.5, i * 5.5, t); c.fillStyle = ['#fff', '#ff9ce0', '#b05fe8', '#5a2fa8'][i]; c.fill(); c.lineWidth = 1.6; c.strokeStyle = INK; c.stroke(); } } },
  stick: { name: 'Popsicle bridge', use: 'click', ammo: 2, drop: 3, free: true, how: 'Click to place. Up and down rotate it. You can still attack after.', desc: 'Structural engineering, licked clean.', art(c) { c.save(); c.translate(4, 0); c.rotate(-0.4); stick(c, 44, 9); c.restore(); } },
  skip: { name: 'Touch grass', use: 'skip', ammo: -1, how: 'Press fire to skip your turn and heal 8 HP.', desc: 'Log off. Heal a bit. Become insufferable about it.', art(c) { for (const [x, a] of [[-8, -0.4], [-3, -0.1], [3, 0.15], [9, 0.45]]) { c.beginPath(); c.moveTo(x - 3, 11); c.quadraticCurveTo(x + a * 6, -4, x + a * 26, -14); c.quadraticCurveTo(x + a * 18, 0, x + 4, 11); c.closePath(); ink(c, '#5fae3c', 2); } } },
};
export const WEAPON_IDS = Object.keys(WEAPONS);

export function stick(c, len, th) {
  rrect(c, -len / 2, -th / 2, len, th, th / 2); ink(c, '#e9c48b', 2.4);
  c.beginPath(); c.moveTo(-len * 0.35, -th * 0.1); c.lineTo(len * 0.2, -th * 0.12); c.moveTo(-len * 0.1, th * 0.2); c.lineTo(len * 0.36, th * 0.18); c.lineWidth = 1.2; c.strokeStyle = '#b98d50'; c.stroke();
}
export function boot(c) {
  c.beginPath(); c.moveTo(-17, -24); c.lineTo(4, -24); c.lineTo(5, -3); c.quadraticCurveTo(26, -2, 26, 12); c.lineTo(-17, 12); c.closePath(); ink(c, '#8a5a2c', 2.6);
  rrect(c, -20, 11, 48, 7, 2); ink(c, '#3b2b3a', 2.4); rrect(c, -19, -28, 25, 7, 3); ink(c, '#b57f41', 2.2);
  c.beginPath(); for (const y of [-16, -10, -4]) { c.moveTo(-4, y); c.lineTo(5, y - 2); } c.lineWidth = 2; c.strokeStyle = '#f3dfa8'; c.stroke();
}
export { bullet };

export function weaponIcon(canvas, id, t = 0) {
  const c = canvas.getContext('2d');
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, canvas.width, canvas.height);
  c.translate(canvas.width / 2, canvas.height / 2);
  const k = canvas.width / 58;
  c.scale(k, k);
  const long = ['shotgun', 'knife', 'swatter', 'bazooka', 'minigun', 'drill'].includes(id);
  c.translate(id === 'swatter' ? -13 : id === 'knife' ? -11 : id === 'shotgun' ? -2 : ['wasp', 'avocado', 'trap', 'cracker', 'portal'].includes(id) ? -7 : -3, id === 'avocado' ? 3 : 0);
  if (long) c.rotate(-0.35);
  WEAPONS[id].art(c, t);
}
