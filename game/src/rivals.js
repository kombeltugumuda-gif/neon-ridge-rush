// Rivals: five AI drivers who race the same road, brake for corners, and
// rubber-band so the field stays close for the whole race — never a
// runaway leader, never a rival left a lap behind.
// One job: move the rival cars and keep the race honest.
import { TUNING } from './config.js';
import { findSegment } from './road.js';

function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

export function makeRivals(defs, track) {
  return defs.map((def, i) => ({
    name: def.name,
    body: def.body,
    dark: def.dark,
    skill: def.skill,
    // Staggered grid: rivals start ahead of the player, spread across lanes.
    z: 2200 + i * 1400,
    x: [-0.55, 0.5, -0.1, 0.62, -0.62][i],
    speed: 0,
    maxSpeed: 11200 * def.skill,
    accel: 2200,
    lap: 0,
    prevFraction: 0,
    targetX: [-0.55, 0.5, -0.1, 0.62, -0.62][i],
    finished: false,
    finishTime: null,
    bumpCooldown: 0,
    wobble: i * 1.7,
  }));
}

// One AI step. Rubber-banding: a rival far behind the player gains speed,
// one far ahead loses it — capped so it never looks rigged.
export function stepRivals(rivals, player, dt, track, raceTime) {
  for (const rival of rivals) {
    if (rival.finished) continue;
    if (rival.bumpCooldown > 0) rival.bumpCooldown -= dt;
    const segment = findSegment(track, rival.z + TUNING.playerZ);
    const speedPercent = rival.speed / rival.maxSpeed;

    // Brake for sharp corners, earlier when the curve is strong.
    // Straights allow full speed; only real bends cap the pace.
    const corner = Math.abs(segment.curve);
    const cornerTop = rival.maxSpeed * (corner > 4 ? 0.52 : corner > 2.5 ? 0.70 : corner > 0.5 ? 0.88 : 0.97);
    let target = rival.maxSpeed;
    if (rival.speed > cornerTop) target = cornerTop;

    // Rubber band: within ±7% of top speed, toward the player.
    const gap = player.z - rival.z; // positive = player ahead
    const band = clamp(gap / 30000, -1, 1) * rival.maxSpeed * 0.07;
    target += band;
    target = clamp(target, rival.maxSpeed * 0.55, rival.maxSpeed * 1.12);

    if (rival.speed < target) rival.speed += rival.accel * dt;
    else rival.speed -= rival.accel * 1.6 * dt;

    // Steer toward the racing line: inside of the curve, with a wobble so
    // rivals don't drive in perfect formation.
    const line = clamp(-segment.curve * 0.16, -0.55, 0.55) + Math.sin(raceTime * 0.7 + rival.wobble) * 0.12;
    rival.targetX += (line - rival.targetX) * Math.min(1, dt * 0.8);
    rival.x += (rival.targetX - rival.x) * Math.min(1, dt * 2.2);
    // The curve pushes rivals outward a little, like the player.
    rival.x -= dt * 2.0 * speedPercent * segment.curve * TUNING.centrifugal * 0.3;
    rival.x = clamp(rival.x, -0.85, 0.85);

    rival.z += rival.speed * dt;

    // Lap line.
    const fraction = (((rival.z % track.length) + track.length) % track.length) / track.length;
    if (rival.prevFraction > 0.9 && fraction < 0.1 && rival.speed > 0) {
      rival.lap += 1;
      if (rival.lap >= TUNING.laps) {
        rival.finished = true;
        rival.finishTime = raceTime;
      }
    }
    rival.prevFraction = fraction;
  }
}

// Race position of the player (1..6) from total progress.
export function racePosition(player, rivals, track) {
  const progress = (car) => car.lap + (((car.z % track.length) + track.length) % track.length) / track.length;
  const mine = progress(player);
  let place = 1;
  for (const rival of rivals) {
    if (progress(rival) > mine) place += 1;
  }
  return place;
}
