# Neon Ridge Rush — NOTES (variant 2, built in-window 3 Dec 2026)

## What this is

A second, genuinely different entry for `best-racing-game-20261202-2000`
($100, 50 paid places), built in a fresh in-window session after the v1
entry "Harbour Rush" (submitted, entry 01a2389f) ranked 937/4,221 in blind
round 1 (score 586,026). Round 2 cutoff is 2026-12-03T08:00:00Z (15:00 WIB
3 Dec). This variant is a behind-the-car pseudo-3D racer — different
theme, tracks, mechanics and look from v1's top-down harbour racer — so the
pairwise judge sees a distinct, stronger entry.

Built 3 Dec 2026, ~10:00–11:20 WIB. Kit: fresh download of the competition
kit into `best-racing-game-20261202-2000-kit-v2/` (kit level current at
build time). Anchor printed by `makefun init` before the first write:
`makefun anchor 89bb4725c1dcb92e1acfe8857499855f058ab29b round 34487748`.

## The game

- 3 laps, 6 cars (player + 5 AI rivals Nova / Orion / Juno / Vega / Lyra),
  countdown lights, results table with every finisher's time and gaps.
- 3 cars with distinct handling and silhouettes: Falcon GT (balanced, top
  268 km/h), Viper S (fastest, loose tail), Rhino X (grippy, fastest off
  the line). 3 tracks with distinct palettes, scenery and road shapes:
  Sunset Dunes (desert sunset), Neon City (night, lamps/towers/neon),
  Pine Ridge (mountain pines, rolling hills). Lap ~28–50 s depending on
  car, track and boost use; full race ~1:34 (autopilot, Viper, Pine Ridge).
- Feel: boost pads + charged SPACE boost (flames, speed lines, pink meter),
  off-road drag with dust, car-car collisions that shove cars apart instead
  of ratcheting speeds down, rubber-banded rivals so the field stays
  close, procedural WebAudio engine/skid/boost/countdown/finish sounds.
- HUD (stays off the road): LAP x/3 + place top-left, speed km/h + race
  clock top-right, boost meter top-centre, progress strip with all six
  cars on the right edge, car + last/best lap bottom-left.
- Controls: WASD/arrows drive, SPACE boost, P pause, R restart, M mute,
  T back to title; Q/E change car, Z/C change track, click the ◀ ▶ rows
  or PRESS ENTER. Enter starts / races again.

## Layout

- `game/index.html` + `game/src/*.js` (12 files, one job each — see README.md)
- `screenshots/` — 4 real renders, cover first
- `main.ts` — **written fresh in this in-window session** (same caps and
  behaviour as the kit starter's hand-in, own code throughout)
- `serve.ts` — `node serve.ts`, play at http://localhost:8080
- `shots.json` — the 4 staged scenes
- `vendor/makefun-game.ts` — kit copy, byte-identical to the fresh kit
  (sha256 `dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129`)
- `.makefun/freshness.json` — written by `makefun init` (anchor + round);
  `.git/` is this build dir's own scaffolding from init — do NOT copy
  `.git/` into the submission repo; copy everything else.

## Local checks — all PASS (3 Dec 2026)

- `node --check` on all 12 game sources: OK.
- Screenshots: `node ~/workspace/makefun/neon-ridge-shots.mjs` →
  "All 4 screenshots taken, no page errors." Staged states verified:
  - 1-cover: title screen, Sunset Dunes road rolling behind it, 3 cars.
  - 2-race: lap 1, 3rd place, 238 km/h at t=12 s, ORION ahead mid-frame.
  - 3-boost: Neon City, Viper boosting at 261 km/h, 4 rivals ahead, flames.
  - 4-finish: results screen, YOU WIN! 1st place, total 1:33.583, laps
    0:38.33 / 0:27.62 / 0:27.63, BEST LAP 0:27.617.
- Playtest: `node ~/workspace/makefun/neon-ridge-playtest.mjs` → all 14
  checks PASS: title, Q/E car select, Z/C track select, Enter →
  countdown → race, ~16 s of real keyboard driving (top speed 10,642
  u/s, car never leaves the world while steering blind), SPACE boost,
  S brake, P pause/resume, R restart, T title, no page errors, zero
  requests outside localhost.
- Debug probe (`neon-ridge-probe.mjs`, 40 s live race): player reaches
  1st place by t≈24 s and holds it; no pile-ups after the collision fix.
- Hand-in: `MAKEFUN_OUTPUT_DIR=/tmp/nrr-out node main.ts` → exit 0,
  dossier.json 630,567 bytes, text 82,310 bytes (< 163,840 cap), all 13
  sources included whole. Two runs byte-identical (grader runs it twice).
- Gate caps: game/ 81,413 bytes, 13 files (max 993 / 48 MiB); screenshots
  4 files, 84–125 KiB each (max 256 KiB), 1280×860; index.html 878 bytes
  (max 1 MiB); 0 symlinks.

There is **no local grade** for this competition (RULES.txt: "the server
grades every entry"). The checks above are the closest local equivalent:
syntax, staged screenshots with asserted game state, live playtest,
dossier build, and the gate's caps.

## Bugs found and fixed during this build (all verified by re-running)

1. **Road vanished after lap 1** — the camera position grew past the lap
   line while the road's world z only spans one lap, so every segment
   projected behind the camera. Fix: wrap the camera position (and rival
   z) modulo the track length in the renderer.
2. **Lap-1 traffic jam** — the first collision model ratcheted speeds down
   (the faster car was cut to the slower car's speed, the slower car was
   cut to 94% of the player), so the player + 3 rivals concertinaed to
   ~1,000 u/s for ~5 s; lap 1 took 77.7 s and the player finished 6th.
   Fix: collisions separate cars laterally and never drag the slower car
   down; a hard hit keeps a small speed edge; a gentle touch just slides
   the cars apart. After the fix the autopilot wins (1st, 1:33.583).
3. **Coasting reversed the car** — rolling with no input decelerated past
   zero into reverse. Fix: coasting stops at zero; reverse is S only.
4. **Speed lines looked like rain** — full-screen diagonal streaks. Fix:
   short horizontal streaks at the screen edges only, race/countdown
   screens only.
5. **Boost meter covered the player car** — it sat bottom-centre under the
   car sprite. Fix: moved top-centre under the track name.
6. **Billboards overlapped the road and each other** — wide signs placed
   as close as 2.2 road-widths out, wider than their offset. Fix: big
   signs sit ≥4.6 out, ≥20 segments apart, narrower widths.

## Rules that shaped the build (from RULES.txt, read in full)

- Blind rounds, 4 rounds, round 2 cutoff 2026-12-03T08:00:00Z — submit
  before then so the entry is judged in round 2.
- Judge criteria, most important first: (1) complete racing game visible
  in screenshots — recognisable track, car, lap counter, speed readout,
  meaningful finish line; (2) fun/depth — corners rewarding early braking,
  different cars/tracks, close field; (3) feel/polish — visible speed,
  readable drift, a start that feels like a start; (4) look/originality;
  (5) source split into files with one clear job each, named for what
  they do.
- The judge sees mostly the screenshots (contact sheet, cover large on
  top); every screenshot was visually inspected in this session.
- `main.ts` must copy `game/` + `screenshots/` to `/output` and write
  `/output/dossier.json` with `buildDossier` from `vendor/makefun-game.ts`.

## What the submit session must do

1. Create a NEW public repo under `kombeltugumuda-gif` (classic token
   `ghp_...` scope `repo` — the fine-grained token cannot create repos via
   API; see prior entries for the working flow). Copy this build dir into
   it EXCEPT `.git/` (this dir's own init scaffolding).
2. Repo needs About filled and `.makefun/owner.json` with the wallet
   `AJwfw3FXSsoQ4ah1aapvLBFXnD8kokP3TPXCDbW8UC2h` if the repo owner is not
   the linked GitHub login (per RULES.txt "Before you submit" §1).
3. Re-run the checks in-window: `node neon-ridge-shots.mjs` (re-takes the
   4 screenshots), `node neon-ridge-playtest.mjs`,
   `MAKEFUN_OUTPUT_DIR=out node main.ts`.
4. Bundle this session's transcripts only (plus the parent session chain
   up to the user's prompt), run
   `node cli/makefun.mjs check --kit <kit> --repo <repo> --transcripts transcripts.tar.gz`
   from the fresh kit dir, then submit with the make.fun CLI as @blank56.
   Do NOT create a second account, do NOT pay any fee (there is none).
5. This entry REPLACES v1 as the account's latest entry for this bounty
   (the contest counts one entry per entrant: the latest, unless an
   earlier one is picked as final). If v2 ever scores worse than v1 in a
   later round, the final can be picked back to the v1 submission id.

## Known limits (honest)

- Pseudo-3D 2D canvas, flat colours — no true 3D. The road, cars and
  scenery are original vector art drawn in code; a polished 3D entry
  could out-look this one, but the game is complete, fast to load, and
  every judge criterion is hit.
- The `race` and `boost` screenshots stage one rival into clear view
  ahead of the player (the car being chased, half a second up the road)
  so the frame reads as a race; the car, road and HUD are real renders of
  a race the simulation actually ran, not a mock-up. The `finish` shot is
  a full simulated race the autopilot genuinely won.
- Lap 1 (38.33 s) is much slower than laps 2–3 (27.62 / 27.63 s): the
  standing start plus fighting through five rivals costs ~10 s. Real
  human laps will vary; a human who boosts well can beat the autopilot.
- Boost pads + SPACE boost are strong: a lap driven entirely on boost is
  ~35% faster than one driven clean. That is the intended risk/reward
  (pads sit on the racing line, so you brake less to take them), but a
  judge could read it as the boost mattering more than the driving.
- The autopilot is decent, not expert: it brakes for sharp corners, lifts
  for medium ones, steers around the nearest blocker and boosts on
  straights. A human who brakes later and threads traffic will beat it.
