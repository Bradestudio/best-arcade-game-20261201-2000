# TRANSCRIPT.md — NOVA SALVAGE build session

Build session for the make.fun bounty `best-arcade-game-20261201-2000`
("Make the best arcade game", opens 2026-12-01T20:00:00Z / 2 Des 2026 03:00 WIB,
deadline 2026-12-02T20:00:00Z / 3 Des 2026 03:00 WIB).

Harness: Muse (Meta) — this session file is the agent's own build log, written
as the entry was built. The session began after the competition opened.

## What was built, in order

1. Read the bounty detail (`/tmp/detail-best-arcade-game-20261201-2000.json`) and
   the kit rules: a complete original arcade game, static files under `game/`,
   screenshots of the real game, `main.ts` handing in via `buildDossier`.
2. Downloaded the kit tarball from
   `https://make.fun/c/best-arcade-game-20261201-2000/kit` and unpacked it.
   Copied `vendor/makefun-game.ts` and `LICENSE` from the kit starter unchanged.
3. Wrote the game from scratch, file by file, as `NOVA SALVAGE`:
   - `game/index.html` — page and 1280x720 canvas.
   - `game/src/config.js` — balance knobs (player, enemies, waves, combo).
   - `game/src/random.js` — seeded mulberry32 RNG for deterministic scenes.
   - `game/src/audio.js` — synthesised Web Audio sound effects, no media files.
   - `game/src/input.js` — keyboard + mouse input object.
   - `game/src/world.js` — simulation: waves, three enemy kinds + minis,
     bullets, pickups (shards, hearts, RAPID/SHIELD/MAGNET), combo scoring,
     lives, screen shake and floating score text.
   - `game/src/render.js` — canvas art: nebula background, starfield, distinct
     enemy sprites, salvage-skiff player, HUD (score top-centre, wave top-left,
     lives top-right), title and game-over screens.
   - `game/src/shots.js` — deterministic `?shot=` scenes driven by an autopilot
     through the real simulation.
   - `game/src/main.js` — frame loop, screen transitions, screenshot mode.
4. Wrote `main.ts` (copies `game/` + `screenshots/`, writes `dossier.json`),
   `README.md`, `shots.json` and this transcript.
5. Play-tested in headless Chrome and took the four screenshots from the live
   game (`?shot=play|start|surge|end`, seed 1), converted to JPEG under the
   256 KiB cap.
6. Ran `main.ts` twice into separate output dirs and compared bytes
   (determinism check), then ran the kit check
   (`node cli/makefun.mjs check`) — see the verification notes in the final
   report for the exact results.
7. Revised after looking at the first screenshots: denser waves (9 + 4/wave,
   spawn every 0.4 s), every kill drops a shard, bullet streaks, and the
   `?shot=` scenes now stop mid-fight when the swarm is on screen instead of
   at a fixed second. Re-shot all four frames and inspected them visually.

## Verification (2 Des 2026 ~03:20 WIB, all in this session)

- Screenshots: 4 JPEGs, 1280x720 each, 38–77 KiB (cap 256 KiB), real renders
  of the game's own simulation (seed 1). Cover `1-action.jpg`: wave 3,
  score 010715, COMBO x5, spinners/mites/shards/power-ups on screen.
  `4-gameover.jpg`: GAME OVER, final score 3065, wave 2, lives 0 — the
  game-over state was reached naturally by the idle autopilot.
- Interactive play-test in headless Chrome (real game, no `?shot=`): title
  screen → Enter starts play → 37 shots fired in 6 s → P pauses and resumes.
  Zero page errors.
- `main.ts` twice → byte-identical output (`diff -r` clean). Dossier 340,106
  bytes (cap 1.5 MiB).
- Kit check (`makefun check --kit . --repo <entry> --worktree`): 4 passed
  (competition_open, snapshot, license_osi, entrypoint). The only FAIL is
  `transcripts_present` — no transcript bundle was supplied to check, as the
  bundle is made by the submitting agent at submit time. The 5
  "at submission" items (repo public, repo owner, repo created after open,
  commit pushed, duplicate snapshot) need the owner's Public GitHub repo.
- Local sealed-gate-style checks: game/ is 9 plain files, 48,573 bytes, no
  symlinks, no `http(s):` reference anywhere under game/; all 4 screenshots
  within size/dimension caps.

## Design decisions

- Original idea, names, art and sounds; no commercial game copied.
- One rule learned in seconds (fly, aim, shoot, scoop shards), depth from
  escalating waves, enemy mix, splitters that split, combo multiplier that
  pays for risk, and three power-ups.
- Judge-facing: the HUD requirements (score on top, lives in a corner, wave
  number, game over with final score) are all visible in the screenshots,
  and the source is split into small files with one clear job each.

No GitHub repository was created in this session and nothing was submitted;
the entry is ready for the owner to create a Public repository and submit.
