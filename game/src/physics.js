// Physics: the player car — accelerate, brake, steer, drift off the road,
// hit rivals, ride boost pads, cross the lap line.
// One job: turn input + time into the player car's speed, position and lap.
import { TUNING } from './config.js';
import { findSegment, lapFraction } from './road.js';

export function makePlayerCar(carDef) {
  return {
    def: carDef,
    z: 0, // world position along the track
    x: 0, // lateral offset in road-width units (-1..1 is on the road)
    speed: 0, // world units / second
    lap: 0,
    lapStartTime: 0,
    lastLapTime: null,
    bestLapTime: null,
    lapTimes: [],
    boostTime: 0, // seconds of boost remaining
    boostCharge: 1, // SPACE boost charges: 1 = ready
    offRoad: false,
    crashed: 0, // seconds of crash slowdown remaining
    steerVisual: 0, // -1..1 for the car sprite tilt
    finished: false,
    finishTime: null,
  };
}

// Clamp helper.
function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

// One physics step. `input` has up/down/left/right/boost booleans.
// `rivals` are the other cars (for collisions). Returns events for sound.
export function stepPlayer(player, input, dt, track, rivals, raceTime, events) {
  const def = player.def;
  const speedPercent = player.speed / def.maxSpeed;
  const segment = findSegment(track, player.z + TUNING.playerZ);

  // Steering: full lock at low speed, less authority flat-out.
  const steerAuthority = 1 - speedPercent * 0.55;
  let steer = 0;
  if (input.left) steer -= 1;
  if (input.right) steer += 1;
  const dx = dt * 2.4 * speedPercent * steer * steerAuthority * def.steer;
  player.x += dx;
  player.steerVisual += ((steer * steerAuthority) - player.steerVisual) * Math.min(1, dt * 8);

  // The curve throws the car outward; grip resists it.
  player.x -= dx * speedPercent * segment.curve * TUNING.centrifugal * 0.32 / def.grip;

  // Accelerate / brake / coast.
  if (input.up) {
    player.speed += def.accel * dt;
  } else if (input.down) {
    player.speed -= (player.speed > 0 ? def.brake : def.accel * 0.5) * dt;
  } else {
    // Coasting: roll to a stop, never into reverse (reverse is S only).
    player.speed -= def.decel * dt;
    if (player.speed < 0) player.speed = 0;
  }

  // SPACE boost: a charged boost the player earned (pads refill it).
  if (input.boost && player.boostCharge >= 1 && player.boostTime <= 0 && player.speed > def.maxSpeed * 0.2) {
    player.boostTime = TUNING.boostSeconds;
    player.boostCharge = 0;
    events.push('boost');
  }

  // Off the road: heavy drag, dust, rumble.
  player.offRoad = Math.abs(player.x) > 1;
  if (player.offRoad) {
    if (player.speed > def.maxSpeed * def.offRoad) {
      player.speed -= def.maxSpeed * TUNING.offRoadDecel * dt * 2.2;
    }
    if (Math.abs(player.x) > 2.2) {
      // Deep off-road: bounce back toward the road, don't let the car stray.
      player.x = clamp(player.x, -2.4, 2.4);
      player.speed *= 1 - dt * 1.4;
    }
  }

  // Boost pad under the car: instant charge + a burst of speed.
  if (segment.boost && !player.offRoad) {
    if (player.boostCharge < 1) {
      player.boostCharge = 1;
      events.push('charge');
    }
    if (player.boostTime <= 0) {
      player.boostTime = TUNING.boostSeconds * 0.7;
      events.push('boost');
    }
  }

  // Crash slowdown after a hit.
  if (player.crashed > 0) {
    player.crashed -= dt;
    player.speed -= def.maxSpeed * 0.9 * dt;
  }

  // Top speed (higher while boosting).
  const top = def.maxSpeed * (player.boostTime > 0 ? TUNING.boostMultiplier : 1);
  if (player.boostTime > 0) player.boostTime -= dt;
  player.speed = clamp(player.speed, -def.maxSpeed * 0.18, top);

  // Move along the track.
  player.z += player.speed * dt;
  if (player.z < 0) player.z = 0;

  // Rival collisions: same stretch of road, overlapping lane position.
  // Separation comes from lateral shoves, never from a speed ratchet:
  // the faster car keeps its pace and squeezes past, the slower car is
  // never dragged down. A hard hit (closing fast) costs a little speed
  // and a short slowdown; a gentle touch just slides the cars apart.
  for (const rival of rivals) {
    if (rival.finished || rival.bumpCooldown > 0) continue;
    const dz = rival.z - player.z;
    if (Math.abs(dz) < 2200 && Math.abs(rival.x - player.x) < 0.32) {
      const closing = player.speed - rival.speed;
      if (closing > 800) {
        player.speed = rival.speed + 500;
        player.x += (player.x < rival.x ? -0.18 : 0.18);
        rival.x += (rival.x < player.x ? -0.14 : 0.14);
        player.crashed = 0.2;
        rival.bumpCooldown = 0.8;
        events.push('crash');
      } else if (closing > -800) {
        // Side by side: slide apart so the faster car can get through.
        const push = player.x < rival.x ? -1 : 1;
        player.x += push * 0.06;
        rival.x -= push * 0.05;
      } else {
        // Rival rear-ends the player: the rival matches speed and pulls out.
        rival.speed = Math.max(rival.speed, player.speed);
        rival.x += (rival.x < player.x ? -0.1 : 0.1);
        rival.bumpCooldown = 0.5;
      }
    }
  }

  // Lap line: crossing the start/finish.
  const fraction = lapFraction(track, player.z);
  if (player.prevFraction !== undefined && player.prevFraction > 0.9 && fraction < 0.1 && player.speed > 0) {
    player.lap += 1;
    const lapTime = raceTime - player.lapStartTime;
    player.lapStartTime = raceTime;
    player.lastLapTime = lapTime;
    player.lapTimes.push(lapTime);
    if (!player.bestLapTime || lapTime < player.bestLapTime) player.bestLapTime = lapTime;
    events.push(player.lap >= TUNING.laps ? 'finish' : 'lap');
    if (player.lap >= TUNING.laps) {
      player.finished = true;
      player.finishTime = raceTime;
    }
  }
  player.prevFraction = fraction;
}

// Speed in km/h for the HUD (world units/s scaled to a believable number).
export function speedKmh(player) {
  return Math.max(0, Math.round((player.speed / player.def.maxSpeed) * TUNING.maxSpeedKmh));
}
