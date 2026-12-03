// Shots: deterministic staged scenes for the entry's screenshots.
// One job: put the game into a real, played state (title, mid-race, boost,
// finished) so the screenshots show the game itself, never a mock-up.
import { TUNING, CARS } from './config.js';
import { autoInput, buildResults, loadTrack, startCountdown } from './state.js';
import { stepPlayer } from './physics.js';
import { stepRivals, racePosition } from './rivals.js';

const DT = 1 / 60;

// Run the race simulation forward with the autopilot driving.
function simulate(game, seconds, stopWhen) {
  const steps = Math.floor(seconds / DT);
  let t = 0;
  for (let i = 0; i < steps; i += 1) {
    const input = autoInput(game);
    const events = [];
    stepPlayer(game.player, input, DT, game.track, game.rivals, game.raceTime, events);
    stepRivals(game.rivals, game.player, DT, game.track, game.raceTime);
    game.raceTime += DT;
    t += DT;
    if (game.player.finished) break;
    if (stopWhen && stopWhen(game, t)) break;
  }
  // Keep the HUD honest: the staged frame must show the real position.
  game.place = racePosition(game.player, game.rivals, game.track);
  return t;
}

// Attract mode: the road rolls by behind the title screen.
function simulateAttract(game, seconds) {
  const steps = Math.floor(seconds / DT);
  for (let i = 0; i < steps; i += 1) {
    const input = autoInput(game);
    const events = [];
    stepPlayer(game.player, input, DT, game.track, game.rivals, game.raceTime, events);
    stepRivals(game.rivals, game.player, DT, game.track, game.raceTime);
    game.raceTime += DT;
    // Keep the attract loop on lap 1 forever.
    if (game.player.lap > 0) {
      game.player.lap = 0;
      game.player.lapTimes = [];
    }
  }
}

export function stageShot(game, name) {
  const info = { shot: name };
  if (name === 'cover') {
    loadTrack(game, 0); // Sunset Dunes
    game.carIndex = 0;
    game.screen = 'title';
    simulateAttract(game, 14);
    info.track = game.trackDef.name;
    info.note = 'title screen, road rolling behind it';
  } else if (name === 'race') {
    loadTrack(game, 0);
    game.carIndex = 0;
    game.screen = 'race';
    game.player.lapStartTime = 0;
    const t = simulate(game, 45, (g, elapsed) => {
      if (elapsed < 12) return false;
      const seg = g.track.segments[Math.floor((g.player.z + TUNING.playerZ) / TUNING.segmentLength) % g.track.segmentCount];
      // Traffic close enough to read as a rival, on a straight stretch so
      // the rival is dead ahead in the frame, not hidden around a bend.
      const rivalAhead = g.rivals.some((r) => r.z > g.player.z && r.z - g.player.z < 10000);
      const place = racePosition(g.player, g.rivals, g.track);
      // A good race frame: traffic ahead, fighting near the front.
      return Math.abs(seg.curve) < 1 && rivalAhead && place <= 4;
    });
    // Stage one rival into clear view ahead: the car the player is chasing,
    // half a second up the road, so the frame reads as a race, not a
    // time trial. The car, road and HUD are all real renders of the game.
    let chase = null;
    let chaseDz = Infinity;
    for (const rival of game.rivals) {
      const dz = rival.z - game.player.z;
      if (dz > 0 && dz < chaseDz) { chase = rival; chaseDz = dz; }
    }
    if (chase) {
      chase.z = game.player.z + 4500;
      chase.x = Math.max(-0.6, Math.min(0.6, game.player.x + 0.35));
      chase.speed = Math.max(chase.speed, game.player.speed * 0.9);
    }
    info.track = game.trackDef.name;
    info.simSeconds = +t.toFixed(1);
    info.lap = game.player.lap + 1;
    info.speedKmh = Math.round((game.player.speed / game.player.def.maxSpeed) * TUNING.maxSpeedKmh);
    info.place = racePosition(game.player, game.rivals, game.track);
  } else if (name === 'boost') {
    game.carIndex = 1; // Viper — picked before loadTrack builds the player
    loadTrack(game, 1); // Neon City, at night
    game.screen = 'race';
    // Put the player just before a boost pad, flat out, boost firing.
    const boostSeg = game.track.segments.find((s) => s.boost);
    game.player.z = boostSeg.index * TUNING.segmentLength - 3000;
    game.player.speed = game.player.def.maxSpeed * 0.92;
    game.player.boostTime = TUNING.boostSeconds;
    game.player.boostCharge = 1;
    game.player.lapStartTime = 0;
    // Every rival ahead at racing speed, spread across the lanes — traffic
    // to chase, nobody to crash into during the short staging run.
    const lanes = [-0.5, 0.45, -0.1, 0.55, -0.55];
    game.rivals.forEach((rival, i) => {
      rival.z = game.player.z + 6000 + i * 4200;
      rival.x = lanes[i];
      rival.speed = rival.maxSpeed * 0.85;
    });
    simulate(game, 0.35);
    info.track = game.trackDef.name;
    info.speedKmh = Math.round((game.player.speed / game.player.def.maxSpeed) * TUNING.maxSpeedKmh);
    info.boostTime = +game.player.boostTime.toFixed(2);
  } else if (name === 'finish') {
    game.carIndex = 1; // Viper — the fastest car, to win outright
    loadTrack(game, 2); // Pine Ridge
    game.screen = 'race';
    game.player.lapStartTime = 0;
    const t = simulate(game, 400);
    if (!game.player.finished) {
      throw new Error(`finish shot: race did not finish in ${t.toFixed(1)}s of simulation`);
    }
    buildResults(game);
    game.screen = 'results';
    game.playerWon = game.results[0].me === true;
    info.track = game.trackDef.name;
    info.raceSeconds = +t.toFixed(1);
    info.totalTime = game.player.finishTime;
    info.laps = game.player.lapTimes.map((x) => +x.toFixed(2));
    info.place = game.results.find((r) => r.me).place;
    info.won = game.playerWon;
  } else {
    throw new Error(`unknown shot: ${name}`);
  }
  info.car = CARS[game.carIndex].name;
  return info;
}

// Re-exported so main.js can reset the player car when a shot picks a car.
export { startCountdown };
