# NOVA SALVAGE

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/Bradestudio/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/Bradestudio/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

An original arcade game for the make.fun "Make the best arcade game" bounty
(`best-arcade-game-20261201-2000`).

Pilot the salvage skiff **Kestrel** through a neon asteroid field. Blast void
mites, spinners and splitters, scoop star-shards, chain combos up to x5, and
survive wave after wave. Splitters break into fast minis — mind the swarm.
Power cells grant RAPID fire, SHIELD and MAGNET.

## How to play

- **WASD / arrow keys** — fly
- **Mouse** — aim
- **Click / SPACE** — fire
- **P** — pause, **M** — mute, **R** — restart after game over

## HUD

Score at the top centre, wave number top-left, lives (hearts) top-right,
combo multiplier under the score, and a game-over screen showing the final
score, wave reached, kills and shards.

## Run it

```sh
node serve.ts   # serves game/ on http://localhost:8080
```

Open `game/index.html` in desktop Chrome — no build step, no network
requests, all sound synthesised with the Web Audio API.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and
writes `dossier.json` with `buildDossier` from `vendor/makefun-game.ts`.

## Screenshots

`shots.json` lists the four deterministic scenes (`?shot=start|play|surge|end`
with a fixed seed). Each is a real render of the game's own simulation,
steered by a simple autopilot — no pixels faked.

## Layout

- `game/index.html` — page + canvas
- `game/src/config.js` — balance knobs
- `game/src/random.js` — seeded RNG
- `game/src/audio.js` — synthesised sound effects
- `game/src/input.js` — keyboard + mouse
- `game/src/world.js` — simulation: waves, combat, pickups, combo, lives
- `game/src/render.js` — all canvas drawing + HUD + title/game-over screens
- `game/src/shots.js` — deterministic screenshot scenes + autopilot
- `game/src/main.js` — frame loop and screen transitions
- `main.ts` — entry program, writes `/output`
- `vendor/makefun-game.ts` — kit file, unchanged
- `LICENSE` — MIT

Original work: own idea, art, sounds and names. No commercial game copied.
