# Neon Ridge Rush — best-racing-game-20261202-2000 (variant 2)

[![make.fun · best-racing-game-20261202-2000](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/kombeltugumuda-gif/neon-ridge-rush/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/kombeltugumuda-gif/neon-ridge-rush/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)

An original pseudo-3D racing game for the [make.fun best racing game bounty](https://make.fun/c/best-racing-game-20261202-2000). Play it with keyboard and mouse, offline, from static files: open `game/index.html` in desktop Chrome, or run `node serve.ts` and play at http://localhost:8080.

This is the second, genuinely different entry from the same account: v1 ("Harbour Rush") is a top-down harbour racer; this one is a behind-the-car pseudo-3D arcade racer with a different theme, different tracks, different mechanics (boost pads, charged SPACE boost, rubber-banded field of five) and a different look.

## The game

Three laps against five rivals — Nova, Orion, Juno, Vega and Lyra — who brake for corners and rubber-band so the field stays close for the whole race.

- **Drive** — W/↑ accelerate, S/↓ brake and reverse, A D/← → steer. Going off the road drags hard and kicks up dust; the road's edge bounces you back.
- **Boost** — glowing chevron pads charge your boost; SPACE fires it (pink meter, top-centre). Boosts stack with pad bursts, so a well-driven lap is much faster than a careful one.
- **Corners reward braking early** — rivals brake for sharp bends, and so should you; lifting before a corner is faster than sliding through it.
- **Pick your car** — Falcon GT (balanced), Viper S (fastest, loose tail), Rhino X (grips, rockets off the line). Each has its own silhouette, colour and handling.
- **Pick your track** — Sunset Dunes (desert sunset, long sweepers), Neon City (night streets, tight corners, lamps and towers), Pine Ridge (mountain pines, rolling hills). Each has its own palette, scenery and road shape.
- **A race that means something** — countdown lights, lap counter, live position, speed in km/h, race clock, best/last lap, a progress strip showing all six cars, and a results table with every finisher's time when you cross the line.
- **Sound** — procedural WebAudio engine hum, skid noise, boost whoosh, countdown beeps and a finish fanfare. M mutes. P pauses, R restarts, T returns to the title.

## Layout

- `game/` — the static game (no build step, no network requests)
  - `index.html` — the page
  - `src/config.js` — tuning, cars, rivals, tracks, palettes
  - `src/random.js` — seeded randomness
  - `src/road.js` — track builder (straights, curves, hills), lap math
  - `src/physics.js` — player driving, collisions, boost, off-road
  - `src/rivals.js` — rival AI with corner braking and rubber-banding
  - `src/sprites.js` — all art drawn on offscreen canvases (cars, trees, signs)
  - `src/render.js` — pseudo-3D road renderer, HUD, screens
  - `src/audio.js` — procedural WebAudio sounds
  - `src/input.js` — keyboard + mouse
  - `src/state.js` — screens, race clock, results, autopilot
  - `src/shots.js` — deterministic staged screenshot scenes
  - `src/main.js` — boot + game loop
- `screenshots/` — 4 real renders of the game (cover first)
- `main.ts` — the make.fun hand-in program (copies `game/` + `screenshots/` to `/output`, writes `dossier.json`)
- `serve.ts` — `node serve.ts`, then play at http://localhost:8080

## License

MIT — see `LICENSE`.
