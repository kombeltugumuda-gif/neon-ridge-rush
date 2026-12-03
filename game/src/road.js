// Road: the track as a list of segments, plus lap and progress math.
// One job: build a closed circuit from straights, curves and hills, and
// answer "where is this car on the lap" for the race logic and the HUD.
import { TUNING } from './config.js';
import { mulberry32, randInt } from './random.js';

// Ease helpers for hill shapes.
function easeIn(a, b, t) { return a + (b - a) * t * t; }
function easeOut(a, b, t) { return a + (b - a) * (1 - (1 - t) * (1 - t)); }
function easeInOut(a, b, t) { return a + (b - a) * (-Math.cos(t * Math.PI) / 2 + 0.5); }

// A track is built from sections; each section is [length, curve, hillY].
// Curve: -6..6 (negative = left, positive = right). Hill: end height in
// world units (positive = uphill). Sections read like a road description.
const LAYOUTS = {
  dunes: [
    [120, 0, 0], [100, 2, 20], [120, 0, 0], [80, -3, -15], [140, 0, 30],
    [100, 4, 0], [120, 0, -25], [90, -2, 10], [160, 0, 0], [110, 3, 35],
    [80, -4, 0], [140, 0, -30], [100, 1, 15], [120, 0, 0], [90, -3, -10],
    [130, 0, 20], [100, 2, 0], [150, 0, -15], [80, -5, 25], [120, 0, 0],
  ],
  neon: [
    [100, 0, 0], [70, 5, 0], [60, 0, 10], [70, -5, 0], [90, 0, -10],
    [60, 4, 15], [80, 0, 0], [70, -4, -15], [110, 0, 0], [60, 6, 0],
    [80, 0, 10], [70, -6, 0], [100, 0, -10], [60, 3, 0], [90, 0, 15],
    [70, -3, -15], [120, 0, 0], [60, 5, 10], [80, 0, 0], [70, -5, -10],
  ],
  ridge: [
    [110, 0, 40], [90, 2, -35], [120, 0, 45], [80, -2, -40], [130, 0, 30],
    [90, 3, -25], [110, 0, 50], [80, -3, -45], [140, 0, 20], [90, 2, -30],
    [120, 0, 40], [80, -4, -35], [110, 0, 25], [100, 1, -20], [130, 0, 35],
    [90, -2, -30], [120, 0, 15], [80, 3, -10], [140, 0, 25], [100, 0, -15],
  ],
};

// Scenery kinds per track theme, placed beside the road.
const SCENERY_KINDS = {
  desert: ['cactus', 'rock', 'billboard', 'cactus', 'rock', 'sign'],
  city: ['lamp', 'tower', 'neon', 'lamp', 'tower', 'billboard'],
  pines: ['pine', 'pine', 'rock', 'cabin', 'pine', 'sign'],
};

export function buildTrack(trackDef, seed) {
  const random = mulberry32(seed);
  const segments = [];
  const layout = LAYOUTS[trackDef.id];
  let lastY = 0;

  function addSegment(curve, y) {
    const n = segments.length;
    segments.push({
      index: n,
      curve,
      p1: { world: { x: 0, y: lastY, z: n * TUNING.segmentLength }, camera: {}, screen: {} },
      p2: { world: { x: 0, y, z: (n + 1) * TUNING.segmentLength }, camera: {}, screen: {} },
      sprites: [],
      cars: [],
      boost: false,
      fog: 0,
      clip: 0,
      color: Math.floor(n / TUNING.rumbleLength) % 2 === 0 ? 'light' : 'dark',
    });
    lastY = y;
  }

  function addRoad(enter, hold, leave, curve, y) {
    const startY = lastY;
    const endY = startY + y;
    const total = enter + hold + leave;
    for (let n = 0; n < enter; n += 1) addSegment(easeIn(0, curve, n / enter), easeInOut(startY, endY, n / total));
    for (let n = 0; n < hold; n += 1) addSegment(curve, easeInOut(startY, endY, (enter + n) / total));
    for (let n = 0; n < leave; n += 1) addSegment(easeInOut(curve, 0, n / leave), easeInOut(startY, endY, (enter + hold + n) / total));
  }

  for (const [length, curve, hill] of layout) {
    const enter = Math.floor(length / 3);
    const hold = Math.floor(length / 3);
    const leave = length - enter - hold;
    addRoad(enter, hold, leave, curve, hill);
  }

  const totalLength = segments.length;

  // The start/finish straight sits at the lap line: flatten the first and
  // last few segments so the gantry reads cleanly.
  for (let i = 0; i < 8; i += 1) {
    segments[i].curve = 0;
    segments[(totalLength - 1 - i + totalLength) % totalLength].curve = 0;
  }

  // Boost pads: glowing chevron strips on straight-ish segments, spread out.
  const boostEvery = Math.floor(totalLength / trackDef.boostPads);
  for (let i = 0; i < trackDef.boostPads; i += 1) {
    const at = Math.floor((i + 0.5) * boostEvery) + randInt(random, -6, 6);
    segments[((at % totalLength) + totalLength) % totalLength].boost = true;
  }

  // Roadside scenery: seeded, denser on the outside of curves. Big signs
  // (billboards, neon boards, towers) sit further out and keep their
  // distance from each other, so they never crowd the road or overlap.
  const kinds = SCENERY_KINDS[trackDef.scenery];
  const bigKinds = new Set(['billboard', 'neon', 'tower']);
  let lastBigAt = -100;
  for (let n = 12; n < totalLength; n += 1) {
    if (random() < 0.42) {
      const side = random() < 0.5 ? -1 : 1;
      const kind = kinds[Math.floor(random() * kinds.length)];
      if (bigKinds.has(kind)) {
        if (n - lastBigAt < 20) continue;
        lastBigAt = n;
      }
      const offset = side * (bigKinds.has(kind) ? 4.6 + random() * 3.5 : 2.2 + random() * 4.5);
      segments[n].sprites.push({ kind, offset, variant: Math.floor(random() * 3) });
    }
    if (random() < 0.05) {
      const side = random() < 0.5 ? -1 : 1;
      segments[n].sprites.push({ kind: kinds[Math.floor(random() * kinds.length)], offset: side * (7 + random() * 5), variant: Math.floor(random() * 3) });
    }
  }

  return { segments, length: totalLength * TUNING.segmentLength, segmentCount: totalLength };
}

// Find the segment that holds a world z position (wraps around the lap).
export function findSegment(track, z) {
  const index = Math.floor(z / TUNING.segmentLength) % track.segmentCount;
  return track.segments[(index + track.segmentCount) % track.segmentCount];
}

// A car's lap progress in [0, laps): whole laps + fraction of the current lap.
export function lapProgress(track, z) {
  return z / track.length;
}

// Total race progress (used for positions): laps completed + lap fraction.
export function raceProgress(track, car) {
  return car.lap * 1 + (car.z % track.length) / track.length;
}

// Percent of the way through the current lap, for the progress strip.
export function lapFraction(track, z) {
  return ((z % track.length) + track.length) % track.length / track.length;
}
