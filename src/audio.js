import { SPECIES } from './bugs.js';
import { clamp, rnd } from './util.js';

/* Every sound is synthesised, so the game ships without a single audio file. */

let ac, master, sfxBus, musicBus, voiceBus, noiseBuf;
export const volumes = { sfx: 0.8, music: 0.35, voice: 0.7 };

export function initAudio() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ac = new AC();
  master = ac.createDynamicsCompressor();
  master.connect(ac.destination);
  [sfxBus, musicBus, voiceBus] = [0, 0, 0].map(() => { const g = ac.createGain(); g.connect(master); return g; });
  noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  applyVolumes();
}
export function applyVolumes() {
  if (!ac) return;
  sfxBus.gain.value = volumes.sfx;
  musicBus.gain.value = volumes.music * 0.55;
  voiceBus.gain.value = volumes.voice * 0.6;
}

function env(node, bus, t, a, d, peak) {
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  node.connect(g).connect(bus);
}
function tone(type, f0, f1, d, vol, { at = 0, a = 0.005, bus = sfxBus } = {}) {
  const t = ac.currentTime + at;
  const o = ac.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + a + d);
  env(o, bus, t, a, d, vol);
  o.start(t);
  o.stop(t + a + d + 0.05);
}
function noise(type, f0, f1, d, vol, { at = 0, a = 0.004, q = 0.8, bus = sfxBus } = {}) {
  const t = ac.currentTime + at;
  const s = ac.createBufferSource();
  s.buffer = noiseBuf;
  s.loop = true;
  const f = ac.createBiquadFilter();
  f.type = type;
  f.Q.value = q;
  f.frequency.setValueAtTime(f0, t);
  f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + a + d);
  s.connect(f);
  env(f, bus, t, a, d, vol);
  s.start(t, Math.random());
  s.stop(t + a + d + 0.05);
}

const FX = {
  boom(k = 1) { noise('lowpass', 1800, 60, 0.35 + k * 0.5, 0.9); tone('sine', 150, 32, 0.3 + k * 0.4, 0.9); noise('highpass', 3000, 1200, 0.12, 0.25); if (k > 1.4) { noise('lowpass', 500, 40, 1.8, 0.7, { at: 0.12 }); tone('triangle', 70, 24, 1.4, 0.7, { at: 0.05 }); } },
  launch() { noise('bandpass', 500, 2400, 0.28, 0.5, { q: 1.2 }); tone('square', 210, 70, 0.14, 0.2); },
  throw() { noise('bandpass', 700, 2200, 0.16, 0.35, { q: 2 }); },
  twang() { tone('sawtooth', 340, 130, 0.2, 0.25); tone('triangle', 680, 190, 0.28, 0.3); },
  shot() { noise('lowpass', 4500, 200, 0.2, 0.9); tone('square', 190, 45, 0.12, 0.4); },
  staple() { noise('highpass', 2500, 1500, 0.045, 0.45); tone('square', 420, 160, 0.04, 0.2); },
  stab() { noise('highpass', 5500, 2500, 0.1, 0.4); tone('triangle', 1600, 700, 0.1, 0.25); },
  bonk() { tone('sine', 520, 130, 0.22, 0.9); tone('square', 260, 90, 0.08, 0.25); noise('lowpass', 1600, 300, 0.07, 0.6); },
  hurt() { tone('square', 480, 150, 0.12, 0.13); },
  bounce() { tone('sine', 230, 120, 0.07, 0.3); },
  splash() { noise('bandpass', 900, 260, 0.6, 0.9, { q: 0.7 }); for (let i = 0; i < 5; i++) tone('sine', 280 + i * 90, 720 + i * 70, 0.08, 0.16, { at: 0.25 + i * 0.1 }); },
  jump() { tone('sine', 230, 540, 0.13, 0.25); },
  land() { noise('lowpass', 420, 120, 0.09, 0.4); },
  step() { noise('bandpass', 1500 + Math.random() * 900, 800, 0.025, 0.09, { q: 3 }); },
  click() { tone('triangle', 720, 520, 0.05, 0.25); },
  tick() { tone('square', 1100, 1000, 0.035, 0.16); },
  crate() { [523, 659, 784, 1047].forEach((f, i) => tone('triangle', f, f, 0.14, 0.28, { at: i * 0.07 })); },
  heal() { [440, 554, 659, 880].forEach((f, i) => tone('sine', f, f * 1.01, 0.25, 0.26, { at: i * 0.09 })); },
  trap() { noise('highpass', 3500, 900, 0.08, 0.8); tone('square', 900, 120, 0.1, 0.4); },
  spray() { noise('highpass', 4200, 3600, 0.13, 0.28); },
  drill() { tone('sawtooth', 130 + Math.random() * 25, 115, 0.1, 0.22); noise('bandpass', 900, 700, 0.09, 0.3); },
  jet() { noise('bandpass', 1300, 900, 0.1, 0.3, { q: 0.7 }); },
  portal() { tone('sine', 180, 1500, 0.4, 0.35); tone('triangle', 1500, 220, 0.45, 0.25, { at: 0.25 }); },
  wasp() { tone('sawtooth', 205 + Math.random() * 40, 230, 0.1, 0.13); },
  coo() { for (const at of [0, 0.34]) { tone('sine', 440, 510, 0.14, 0.35, { at, a: 0.04 }); tone('sine', 520, 390, 0.17, 0.35, { at: at + 0.14, a: 0.03 }); } },
  holy() { for (const [at, ch] of [[0, [523, 659, 784]], [0.55, [587, 740, 880]], [1.05, [659, 831, 988, 1319]]]) ch.forEach((f) => { tone('triangle', f, f, 0.65, 0.13, { at, a: 0.08 }); tone('sine', f * 2, f * 2, 0.6, 0.05, { at, a: 0.1 }); }); },
  whistle() { tone('sine', 1500, 260, 1.05, 0.28); },
  stomp() { FX.boom(1.8); tone('sine', 90, 25, 0.8, 1); },
  pop() { tone('sine', 300, 900, 0.09, 0.5); noise('bandpass', 1300, 500, 0.14, 0.6); },
  scratch() { noise('bandpass', 700, 3400, 0.13, 0.9, { q: 4 }); noise('bandpass', 3400, 500, 0.22, 0.9, { q: 4, at: 0.14 }); },
  trombone() { [[311, 0], [294, 0.32], [277, 0.64], [262, 0.96]].forEach(([f, at], i) => tone('sawtooth', f, i === 3 ? f * 0.88 : f * 0.98, i === 3 ? 0.9 : 0.26, 0.2, { at, a: 0.03 })); },
  airhorn() { for (const at of [0, 0.17, 0.32, 0.45]) for (const f of [466, 587, 698]) tone('sawtooth', f * 1.03, f, at > 0.4 ? 0.55 : 0.1, 0.11, { at }); },
  error() { for (const f of [262, 330]) tone('square', f, f * 0.99, 0.3, 0.13); },
  achieve() { [659, 784, 1319].forEach((f, i) => tone('square', f, f, 0.12, 0.1, { at: i * 0.09 })); },
  crickets() { for (let k = 0; k < 3; k++) for (let i = 0; i < 4; i++) tone('sine', 4300, 4400, 0.03, 0.12, { at: k * 0.5 + i * 0.055 }); },
  bell() { tone('triangle', 988, 988, 0.5, 0.25); tone('triangle', 1319, 1319, 0.7, 0.22, { at: 0.13 }); },
  fanfare() { [[523, 0], [523, 0.14], [523, 0.28], [698, 0.42], [880, 0.7], [784, 0.92], [1047, 1.1]].forEach(([f, at]) => { tone('square', f, f, at > 1 ? 0.9 : 0.16, 0.13, { at }); tone('triangle', f / 2, f / 2, at > 1 ? 0.9 : 0.16, 0.25, { at }); }); },
};
const last = {};
/** Play a named effect. `gap` stops the same sound stacking into mush. */
export function sfx(name, arg, gap = 0.03) {
  if (!ac || ac.state !== 'running' || !FX[name]) return;
  if (ac.currentTime - (last[name] ?? -9) < gap) return;
  last[name] = ac.currentTime;
  FX[name](arg);
}

let chargeOsc;
export function chargeTone(k) { // k<0 stops it
  if (!ac || ac.state !== 'running') return;
  if (k < 0) { if (chargeOsc) { chargeOsc.g.gain.setTargetAtTime(0, ac.currentTime, 0.02); chargeOsc.o.stop(ac.currentTime + 0.15); chargeOsc = null; } return; }
  if (!chargeOsc) { const o = ac.createOscillator(); const g = ac.createGain(); o.type = 'triangle'; g.gain.value = 0; o.connect(g).connect(sfxBus); o.start(); chargeOsc = { o, g }; }
  chargeOsc.o.frequency.setTargetAtTime(150 + k * 620, ac.currentTime, 0.02);
  chargeOsc.g.gain.setTargetAtTime(0.13, ac.currentTime, 0.03);
}

/** Gibberish speech: one filtered chirp per syllable, shaped by the text itself. */
export function babble(text, species, seed = 0) {
  if (!ac || ac.state !== 'running') return;
  const sp = SPECIES[species];
  const base = 235 * sp.pitch * (1 + ((seed % 7) - 3) * 0.035);
  const syl = text.toLowerCase().match(/[aeiouy]+|[!?.…,]/g) || [];
  let at = 0;
  const FORM = { a: [800, 1250], e: [520, 1850], i: [330, 2250], o: [480, 880], u: [340, 720], y: [370, 2050] };
  syl.slice(0, 16).forEach((s, i) => {
    if (/[.…,]/.test(s)) { at += 0.09; return; }
    if (/[!?]/.test(s)) return;
    const f = FORM[s[0]] || FORM.a;
    const up = text.endsWith('?') ? 1 + i * 0.035 : text.endsWith('!') ? 1.15 : 1 - i * 0.012;
    const f0 = base * up * rnd.range(0.88, 1.14);
    const t = ac.currentTime + at;
    const d = 0.075 + Math.min(2, s.length) * 0.02;
    const o = ac.createOscillator();
    o.type = sp.voice === 'sine' ? 'triangle' : sp.voice;
    o.frequency.setValueAtTime(f0 * 1.08, t);
    o.frequency.linearRampToValueAtTime(f0 * 0.92, t + d);
    f.forEach((fr, k) => {
      const b = ac.createBiquadFilter();
      b.type = 'bandpass'; b.frequency.value = fr * clamp(sp.pitch, 0.8, 1.25); b.Q.value = 5;
      o.connect(b);
      env(b, voiceBus, t, 0.012, d, k ? 0.5 : 0.9);
    });
    o.start(t);
    o.stop(t + d + 0.08);
    at += d + 0.022;
  });
}

// ------------------------------------------------------------------ music

const TUNES = {
  garden: { bpm: 112, root: 48, scale: [0, 2, 4, 7, 9, 12, 14, 16], chords: [0, 5, 7, 0, 9, 5, 7, 7], lead: 'triangle', seed: 7 },
  cellar: { bpm: 92, root: 45, scale: [0, 3, 5, 6, 7, 10, 12, 15], chords: [0, 0, 5, 0, 3, 5, 7, 7], lead: 'square', seed: 21 },
  kitchen: { bpm: 126, root: 50, scale: [0, 2, 3, 5, 7, 9, 10, 12], chords: [0, 5, 0, 7, 0, 5, 10, 7], lead: 'triangle', seed: 33 },
  compost: { bpm: 100, root: 43, scale: [0, 3, 5, 7, 10, 12, 15, 17], chords: [0, 3, 5, 0, 0, 3, 7, 5], lead: 'sawtooth', seed: 58 },
};
let music = null;
export function playMusic(id) {
  if (!ac) return;
  stopMusic();
  const T = TUNES[id] || TUNES.garden;
  let n = 0;
  let next = ac.currentTime + 0.1;
  const h = (i) => { const x = Math.sin((i + T.seed) * 127.1) * 43758.5; return x - Math.floor(x); };
  const hz = (m) => 440 * 2 ** ((m - 69) / 12);
  const step = 60 / T.bpm / 4;
  const timer = setInterval(() => {
    if (ac.state !== 'running') { next = ac.currentTime + 0.1; return; }
    if (next < ac.currentTime - 0.3) next = ac.currentTime + 0.05; // tab was asleep
    while (next < ac.currentTime + 0.25) {
      const bar = Math.floor(n / 16);
      const s = n % 16;
      const ch = T.chords[bar % 8];
      const at = next - ac.currentTime;
      const o = { at, bus: musicBus };
      if (s === 0 || s === 6 || s === 8 || (s === 14 && bar % 2)) tone('triangle', hz(T.root - 12 + ch + (s === 8 ? 7 : 0)), hz(T.root - 12 + ch), 0.2, 0.55, o);
      if (s % 4 === 2) for (const k of [0, 4, 7]) tone('triangle', hz(T.root + 12 + ch + (T.scale[1] === 3 && k === 4 ? 3 : k)), hz(T.root + 12 + ch), 0.06, 0.12, o);
      const phrase = (bar % 4 === 3 ? 100 : 0) + (bar % 2) * 16 + s;
      if (bar % 8 > 1 && h(phrase) > (s % 2 ? 0.82 : 0.46)) { const m = T.root + 24 + T.scale[Math.floor(h(phrase + 50) * 8)]; tone(T.lead, hz(m), hz(m) * 0.995, 0.13, T.lead === 'triangle' ? 0.22 : 0.07, o); }
      if (s % 2 === 0) noise('highpass', 7000, 6000, 0.02, s % 4 === 2 ? 0.12 : 0.05, o);
      if (s === 4 || s === 12) noise('bandpass', 1900, 1200, 0.05, 0.2, o);
      n++;
      next += step;
    }
  }, 80);
  music = { timer };
}
export function stopMusic() { if (music) clearInterval(music.timer); music = null; }
