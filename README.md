# aurora-fjord-kart-gp

[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/GAOXIXI1990/aurora-fjord-kart-gp/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/GAOXIXI1990/aurora-fjord-kart-gp/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

**Aurora Fjord Kart GP** — eight karts, three laps, one frozen fjord
circuit under the northern lights. Race seven AI rivals from a staggered
grid, grab item boxes for aurora boosts, ice shields, dropped slicks and
the invincible aurora surge, drift the hairpins for mini-boosts, and
cross the chequered finish first.

![The grid at Aurora Fjord: eight karts, item boxes ahead, lap counter](screenshots/1-grid.jpg)

## Run it

```sh
node serve.ts   # http://localhost:8080 — or open game/index.html directly
```

## Play

- **Drive** — W A S D or arrow keys; or hold the mouse and the kart
  steers toward the pointer.
- **Item** — SPACE or click. Item boxes hold an aurora boost, an ice
  shield, a droppable ice slick, or the aurora surge (speed plus
  invincibility). Leaders draw defensive items; the back of the field
  draws speed.
- **Drift** — hold SHIFT while steering at speed, release for a
  mini-boost. Snow off the asphalt is slow, slicks spin you out unless
  shielded, and the AI rubber-bands gently so the pack stays honest.
- **R** restart · **M** mute · **Enter** start. HUD shows lap counter,
  position tower, item slot, speed and a live minimap.
- Synthesized WebAudio throughout: engine, item chimes, boost whoosh,
  lap bells, fanfare. No network, no assets, no build step.

## Layout

- `game/` — the static game (`index.html`, `style.css`, `src/` modules:
  track maths, rendering, HUD, audio, race simulation)
- `main.ts` — Node 22 hand-in entrypoint that stages the game and
  screenshots and builds `dossier.json` via `vendor/makefun-game.ts`
- `screenshots/` — grid, mid-race, final-lap item action, finish
- `tests/logic.test.mjs` — track, grid, progress and item-roll tests

MIT licensed.
