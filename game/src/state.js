// State: the screens (title / countdown / race / paused / results), the
// race clock, the results table and the autopilot that drives the title
// screen and the staged screenshots.
// One job: own what phase the game is in and what the race means.
import { TUNING, CARS, RIVALS, TRACKS } from './config.js';
import { buildTrack, raceProgress } from './road.js';
import { makePlayerCar } from './physics.js';
import { makeRivals, racePosition } from './rivals.js';

export function createGame() {
  const game = {
    screen: 'title',
    trackList: TRACKS,
    trackIndex: 0,
    carIndex: 0,
    trackDef: TRACKS[0],
    track: null,
    player: null,
    rivals: [],
    raceTime: 0,
    countdownValue: 3,
    countdownTimer: 0,
    place: 6,
    results: [],
    playerWon: false,
    flash: null,
    flashUntil: 0,
    bgOffset: 0,
    input: { up: false, down: false, left: false, right: false, boost: false },
    audio: null,
    muted: false,
  };
  loadTrack(game, 0);
  return game;
}

export function loadTrack(game, trackIndex) {
  game.trackIndex = trackIndex;
  game.trackDef = TRACKS[trackIndex];
  // Seed differs per track so each circuit's scenery is its own.
  game.track = buildTrack(game.trackDef, 1234 + trackIndex * 777);
  resetRace(game);
}

export function resetRace(game) {
  game.player = makePlayerCar(CARS[game.carIndex]);
  game.rivals = makeRivals(RIVALS, game.track);
  game.raceTime = 0;
  game.countdownValue = 3;
  game.countdownTimer = 0;
  game.place = 6;
  game.results = [];
  game.playerWon = false;
  game.flash = null;
  game.flashUntil = 0;
  // Player starts on the grid behind the rivals, centred on the road.
  game.player.z = 0;
  game.player.x = 0;
}

export function startCountdown(game) {
  resetRace(game);
  game.screen = 'countdown';
  game.countdownValue = 3;
  game.countdownTimer = 0;
}

export function startRace(game) {
  game.screen = 'race';
  game.raceTime = 0;
  game.player.lapStartTime = 0;
  game.flash = 'GO!';
  game.flashUntil = Date.now() + 900;
}

export function toTitle(game) {
  game.screen = 'title';
  resetRace(game);
}

export function flash(game, text, ms = 1600) {
  game.flash = text;
  game.flashUntil = Date.now() + ms;
}

// Build the results table once the player finishes (rivals still racing get
// an estimated time so the table is always complete).
export function buildResults(game) {
  const entries = [];
  const fmt = (t) => {
    if (t === null || t === undefined || !Number.isFinite(t)) return '--:--.---';
    const m = Math.floor(t / 60);
    const s = t - m * 60;
    return `${m}:${s.toFixed(3).padStart(6, '0')}`;
  };
  entries.push({
    name: 'YOU (' + game.player.def.name + ')',
    color: game.player.def.body,
    time: game.player.finishTime,
    me: true,
  });
  for (const rival of game.rivals) {
    let time = rival.finishTime;
    if (time === null) {
      // Estimate: remaining progress at current speed.
      const remaining = (TUNING.laps - raceProgress(game.track, rival)) * game.track.length;
      time = game.raceTime + remaining / Math.max(2000, rival.speed);
    }
    entries.push({ name: rival.name, color: rival.body, time, me: false });
  }
  entries.sort((a, b) => a.time - b.time);
  entries.forEach((entry, i) => {
    entry.place = i + 1;
    entry.timeText = i === 0 ? fmt(entry.time) : `+${(entry.time - entries[0].time).toFixed(3)}s`;
  });
  game.results = entries;
  game.playerWon = entries[0].me === true;
}

// Autopilot: drives like a decent player — brake for corners, follow the
// racing line, use boost on straights. Used by the title attract mode and
// by the staged screenshots, never by the player.
export function autoInput(game) {
  const { player, track } = game;
  const lookAhead = 4;
  const ahead = [];
  for (let i = 1; i <= lookAhead; i += 1) {
    const seg = track.segments[(Math.floor((player.z + TUNING.playerZ) / TUNING.segmentLength) + i * 6) % track.segmentCount];
    ahead.push(seg.curve);
  }
  const curveAhead = ahead.reduce((a, b) => a + b, 0) / ahead.length;
  // Racing line: inside of the curve ahead.
  let targetX = Math.max(-0.6, Math.min(0.6, -curveAhead * 0.16));
  // Overtaking: the nearest rival just ahead in our lane — steer gently
  // around them instead of ramming them (a hard hit costs speed).
  let nearest = null;
  let nearestDz = Infinity;
  for (const rival of game.rivals) {
    const dz = rival.z - player.z;
    if (dz > 0 && dz < 6000 && dz < nearestDz && Math.abs(rival.x - player.x) < 0.5) {
      nearest = rival;
      nearestDz = dz;
    }
  }
  if (nearest) {
    const side = nearest.x >= 0 ? -1 : 1;
    targetX = Math.max(-0.65, Math.min(0.65, targetX + side * 0.45));
  }
  const speedPercent = player.speed / player.def.maxSpeed;
  const input = { up: true, down: false, left: false, right: false, boost: false };
  // Brake only for genuinely sharp corners; lift off for medium ones —
  // braking for every bend is what loses races.
  if (Math.abs(curveAhead) > 3.0 && speedPercent > 0.72) input.down = true;
  else if (Math.abs(curveAhead) > 2.2 && speedPercent > 0.85) input.up = false;
  if (player.x < targetX - 0.06) input.right = true;
  if (player.x > targetX + 0.06) input.left = true;
  if (Math.abs(curveAhead) < 0.6 && player.boostCharge >= 1 && speedPercent > 0.5) input.boost = true;
  return input;
}

// Update the race clock and position; called every frame from main.js.
export function updateRaceState(game, dt, events) {
  game.raceTime += dt;
  game.place = racePosition(game.player, game.rivals, game.track);
  for (const event of events) {
    if (event === 'lap') flash(game, game.player.lap === TUNING.laps - 1 ? 'FINAL LAP!' : `LAP ${game.player.lap + 1}`);
    if (event === 'finish') {
      buildResults(game);
      game.screen = 'results';
    }
    if (event === 'boost') flash(game, 'BOOST!', 700);
  }
}
