// Plays the real game in a headless browser: bot matches on every map, every weapon once.
// Needs Playwright with Chromium. Run `npm run build` first.
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const { chromium } = createRequire(import.meta.url)('playwright');
const url = pathToFileURL(resolve('dist/bug-warzone.html')).href;
const browser = await chromium.launch();
let failed = 0;
const ok = (cond, msg) => { console.log(`${cond ? 'ok  ' : 'FAIL'} ${msg}`); if (!cond) failed++; };

async function open(name) {
  const page = await browser.newPage({ viewport: { width: 640, height: 400 } });
  page.on('pageerror', (e) => ok(false, `${name}: ${e.stack}`));
  await page.addInitScript(() => { window.requestAnimationFrame = () => 0; }); // no drawing, we step by hand
  await page.goto(url);
  await page.waitForFunction(() => window.bugWarzone?.game);
  return page;
}

// Whole matches, bots only
async function match(map, seed, sizes) {
  const page = await open(map);
  const r = await page.evaluate(async ([mapId, sd, counts]) => {
    const sp = [['worm', 'cockroach', 'beetle', 'ladybug'], ['spider', 'mantis', 'ant', 'snail']][sd % 2];
    const lv = ['hard', 'normal', 'easy', 'hard'];
    const g = new window.bugWarzone.Game({ mapId, seed: sd, S: 0.5, turnTime: 30, teams: counts.map((count, i) => ({ species: sp[i], name: `T${i}`, ai: lv[i], count, color: '#f00', ink: '#fff' })) });
    const used = {}; let bad = ''; let steps = 0; let phase = ''; let same = 0; let longest = 0; const t0 = performance.now();
    g.on((type) => { if (type === 'retreat' && g.fired) used[g.fired] = (used[g.fired] || 0) + 1; });
    while (g.phase !== 'over' && performance.now() - t0 < 42000) {
      g.step(); steps++;
      const key = `${g.turn}${g.phase}`; same = key === phase ? same + 1 : 0; phase = key; longest = Math.max(longest, same);
      for (const b of g.bugs) if (!Number.isFinite(b.x + b.y + b.vx + b.vy + b.hp)) bad = `NaN on ${b.name}`;
      if (bad) break;
      if (steps % 2000 === 0) await new Promise((q) => { setTimeout(q); });
    }
    return { over: g.phase === 'over', turns: g.turn, round: g.round, mins: g.now / 60, bad, longest: longest / 60, used, win: g.winner?.name, miss: g.teams.map((t) => `${t.stats.misses}/${t.stats.shots}`).join(' '), drowned: g.teams.reduce((n, t) => n + t.stats.drowned, 0), secs: (performance.now() - t0) / 1000 };
  }, [map, seed, sizes]);
  ok(r.over && !r.bad && r.longest < 40, `${map}#${seed} ${sizes.join('v')}: winner ${r.win}, ${r.turns} turns, ${r.mins.toFixed(1)} min, longest phase ${r.longest.toFixed(0)}s, misses ${r.miss}, drowned ${r.drowned} ${JSON.stringify(r.used)} (${r.secs.toFixed(0)}s) ${r.bad}`);
  await page.close();
}

// Each weapon in human hands
async function weapons() {
  const page = await open('weapons');
  const res = await page.evaluate(() => {
    const out = [];
    const probe = new window.bugWarzone.Game({ mapId: 'garden', seed: 4, S: 0.5, teams: [0, 1].map((i) => ({ species: 'ant', name: `${i}`, ai: null, count: 2, color: '#f00', ink: '#fff' })) });
    for (const id of Object.keys(probe.teams[0].ammo)) {
      const g = new window.bugWarzone.Game({ mapId: 'garden', seed: 4, S: 0.5, crates: false, teams: [0, 1].map((i) => ({ species: 'ant', name: `${i}`, ai: null, count: 2, color: '#f00', ink: '#fff' })) });
      for (const t of g.teams) for (const k in t.ammo) t.ammo[k] = 5;
      const run = (n, f) => { for (let i = 0; i < n; i++) { f?.(i); g.step(); } };
      while (g.phase !== 'ready') g.step();
      g.beginPlay(); run(5);
      const solid = () => g.t.mask.reduce((a, v) => a + v, 0);
      const before = solid(); const b = g.active; const foe = g.teams[1].bugs[0];
      const picked = g.select(id); const turn = g.turn;
      const at = { x: b.x + b.face * 200, y: id === 'portal' || id === 'stick' ? b.y - 170 : foe.y - 20 };
      if (['wasp', 'pigeon', 'boot'].includes(id)) at.x = foe.x;
      run(70, (i) => { g.ctl.aimTo = at; g.ctl.fire = i > 3; });
      g.ctl.fire = false; run(1);
      if (id === 'shotgun') { g.ctl.fire = true; run(2); g.ctl.fire = false; run(8); }
      if (id === 'jet') { run(60, () => { g.ctl.jumpHeld = true; g.ctl.move = 1; }); g.ctl.move = 0; }
      const flew = b.jet > 0;
      const free = ['stick', 'jet'].includes(id);
      const ended = g.phase !== 'play';
      if (free) g.finish();
      let n = 0; while (g.turn === turn && g.phase !== 'over' && n++ < 60 * 45) { g.ctl.fire = false; g.step(); }
      out.push({ id, picked, ended: free ? !ended : ended, next: g.turn > turn || g.phase === 'over', dug: before - solid(), spent: g.teams[0].ammo[id], flew });
    }
    return out;
  });
  for (const r of res) ok(r.picked && r.ended && r.next && (r.id !== 'jet' || r.flew), `${r.id}: terrain ${r.dug > 0 ? `-${r.dug}` : `+${-r.dug}`}, ammo left ${r.spent}${r.next ? '' : ' (turn never ended)'}${r.ended ? '' : ' (wrong phase)'}`);
  await page.close();
}

// Same seed, same map
async function repeatable() {
  const page = await open('repeat');
  const same = await page.evaluate(() => { const mk = () => { const m = new window.bugWarzone.Game({ mapId: 'cellar', seed: 11, S: 0.5, teams: [0, 1].map((i) => ({ species: 'ant', name: `${i}`, count: 2, color: '#f00', ink: '#fff' })) }).t.mask; let h = 0; for (let i = 0; i < m.length; i++) h = (h * 31 + m[i]) | 0; return h; }; return mk() === mk(); });
  ok(same, 'maps are repeatable from their seed');
  await page.close();
}

const only = process.argv[2];
const jobs = [() => weapons(), () => repeatable(), () => match('garden', 1, [2, 2]), () => match('cellar', 2, [2, 2, 2]), () => match('kitchen', 3, [3, 3]), () => match('compost', 4, [2, 2, 2, 2])];
if (only) await match(only, +(process.argv[3] || 1), [3, 3]);
else for (let i = 0; i < jobs.length; i += 3) await Promise.all(jobs.slice(i, i + 3).map((j) => j()));
await browser.close();
console.log(failed ? `${failed} failed` : 'all good');
process.exit(failed ? 1 : 0);
