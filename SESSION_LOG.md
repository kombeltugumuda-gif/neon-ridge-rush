# Session log — Neon Ridge Rush (v2 build), 3 Dec 2026, ~10:00–11:20 WIB

In-window build session for best-racing-game-20261202-2000, variant 2.
The full machine-readable transcript of this session is the Muse session
log the parent bundles at submit time; this file is the human-readable
record of what was done, in order.

- 09:54 WIB — Task received from the parent (subagent): build a genuinely
  different v2 entry; v1 ranked 937/4,221 in round 1; round 2 cutoff
  15:00 WIB today.
- Read v1 README.md + NOTES.md (proven flow: playwright screenshots,
  playtest, main.ts rewritten in-window, vendor byte-identical).
- Downloaded a fresh kit into best-racing-game-20261202-2000-kit-v2/ and
  read RULES.txt in full (judge criteria, dossier caps, blind rounds).
  Key facts: no local grader (server grades); judge sees screenshots
  first (contact sheet) + source outline; criteria in order — complete
  game visible, fun/depth, feel/polish, look/originality, structure.
- Ran `makefun init` in the new build dir (after `git init`, as init
  requires): anchor `makefun anchor
  89bb4725c1dcb92e1acfe8857499855f058ab29b round 34487748` printed before
  the first counted write.
- Decision: v2 is a pseudo-3D behind-the-car racer ("Neon Ridge Rush") —
  maximally different from v1's top-down harbour racer in the screenshots
  the judge sees, and stronger on criteria 3 (visible speed) and 4 (look).
- Wrote all game code fresh in this session (12 files, one job each):
  config, random, road, physics, rivals, sprites, render, audio, input,
  state, shots, main; plus index.html, serve.ts, main.ts (fresh), shots.json.
  Copied vendor/makefun-game.ts + LICENSE from the fresh kit starter only.
- First screenshot run: all 4 taken, no page errors — but the staged
  states exposed real bugs (see NOTES.md § "Bugs found and fixed"):
  road vanished after lap 1 (unwrapped camera z), lap-1 traffic jam
  (collision speed ratchet), coasting reversed the car, rain-like speed
  lines, boost meter over the car, overlapping billboards.
- Fixed all six, re-ran screenshots + a 40 s live-race probe. Results:
  autopilot wins outright (1st, 1:33.583, laps 38.33/27.62/27.63);
  race shot 3rd at 238 km/h with a rival ahead; boost shot 261 km/h,
  4 rivals ahead, flames.
- Real playtest (neon-ridge-playtest.mjs): 14/14 checks PASS — title,
  car/track select, countdown, ~16 s keyboard driving, boost, brake,
  pause/resume, restart, title, no page errors, zero external requests.
- Dossier: `MAKEFUN_OUTPUT_DIR=/tmp/nrr-out node main.ts` exit 0,
  630,567 bytes, text 82,310/163,840; two runs byte-identical.
- Wrote README.md, NOTES.md, SESSION_LOG.md (this file) and the prompt
  file best-racing-game-20261202-2000-v2-prompt.txt.
- Did NOT submit, did NOT create a GitHub repo, paid no fee. Ready for
  the parent to repo + bundle + submit before 15:00 WIB.

Tool scripts used (outside the build dir, reusable):
- ~/workspace/makefun/neon-ridge-shots.mjs (4 staged screenshots)
- ~/workspace/makefun/neon-ridge-playtest.mjs (14-check live playtest)
- ~/workspace/makefun/neon-ridge-probe.mjs (40 s live-race state probe)
