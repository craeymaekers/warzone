# Bug Warzone

Turn-based artillery for 2 to 4 players on one screen. Worms-style, but with actual bugs, household weapons and a lot of attitude.

## Play

**[Play it in your browser](https://craeymaekers.github.io/warzone/)**

Or download `dist/bug-warzone.html` and open it. That single file is the whole game: no install, no server, works offline.

| Control | Does |
| --- | --- |
| A D / ← → | Walk |
| Space / W | Jump, again mid-air to backflip |
| Mouse / ↑ ↓ | Aim |
| Hold click / F | Charge, release to fire |
| Q / right-click | Arsenal |
| 1 to 5 | Grenade fuse |
| T | Taunt |
| Wheel, right-drag, C | Zoom, look around, re-centre |
| Esc, M | Pause, mute |

Touch devices get on-screen buttons. Landscape works best.

## What's in it

- 8 species, each with one ability (can be switched off)
- 20 weapons and tools, from a butter knife to the Holy Avocado
- 4 battlefields with a new destructible layout every match: garden, cellar, kitchen, compost heap
- 1 to 5 bugs per team, any team can be a bot (easy, normal, hard)
- Crates, exploding soda cans, mousetraps, and rising water from round 9

## Develop

```bash
npm install
npm run build   # writes dist/bug-warzone.html
npm test        # plays bot matches on every map and fires every weapon (needs Playwright)
npm run dev     # serves the unbundled source on http://localhost:8080
```

The web page is served by GitHub Pages from the root of this branch, so every push updates it.

Commit `dist/` after building, so the playable file always matches the source.

| File | Holds |
| --- | --- |
| `src/game.js` | Rules, physics, turns, damage |
| `src/weapons.js` | Weapon stats and art. Balance lives here |
| `src/bugs.js` | Species, faces, poses, hats |
| `src/quips.js` | Everything the bugs say, meme captions, names |
| `src/maps.js`, `src/scenery.js` | Map generation, backdrops, props |
| `src/ai.js` | Bots |
| `src/render.js`, `src/fx.js` | Drawing, camera, particles |
| `src/audio.js` | Synthesised effects, voices and music |
| `src/ui.js`, `src/input.js`, `src/main.js` | Menus and HUD, controls, game loop |

Fonts (Bowlby One, Barlow Condensed, Comic Neue, Anton) are bundled under the SIL Open Font License.
