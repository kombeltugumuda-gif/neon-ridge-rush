// Neon Ridge Rush — tuning, cars, tracks and palettes.
// One job: every number that shapes how the game plays and looks lives here.
export const TUNING = {
  canvasWidth: 1280,
  canvasHeight: 860,
  segmentLength: 200, // world units per road segment
  rumbleLength: 3, // segments per alternating road band
  lanes: 3,
  roadWidth: 2100, // half-width of the road in world units
  cameraHeight: 1080, // camera height above the road
  fieldOfView: 100, // degrees; cameraDepth = 1 / tan(fov/2)
  cameraDepth: 0.84,
  drawDistance: 220, // segments drawn ahead of the player
  playerZ: 1080 * 0.84, // cameraHeight * cameraDepth
  centrifugal: 0.31, // how hard a curve throws the car outward
  laps: 3,
  rivalCount: 5,
  boostSeconds: 2.2, // seconds of boost from a boost pad
  boostMultiplier: 1.35, // top-speed multiplier while boosting
  offRoadDecel: 0.86, // extra speed loss per second off the road
  maxSpeedKmh: 268, // shown on the HUD at the fastest car's top speed
};

// Player cars: distinct silhouettes, colours and handling.
export const CARS = [
  {
    id: 'falcon',
    name: 'FALCON GT',
    tag: 'Balanced all-rounder',
    body: '#e8442e',
    dark: '#8f1d12',
    glass: '#1c2733',
    accent: '#ffd23f',
    maxSpeed: 11800, // world units / second
    accel: 11800 / 3.4,
    brake: 15000,
    decel: 4200,
    steer: 2.6, // lateral speed factor
    grip: 1.0, // resistance to centrifugal push
    offRoad: 0.42, // speed kept while off the road
  },
  {
    id: 'viper',
    name: 'VIPER S',
    tag: 'Fastest, loose tail',
    body: '#2e9be8',
    dark: '#123f66',
    glass: '#101820',
    accent: '#7df9ff',
    maxSpeed: 13200,
    accel: 13200 / 3.8,
    brake: 14000,
    decel: 3800,
    steer: 3.1,
    grip: 0.82,
    offRoad: 0.36,
  },
  {
    id: 'rhino',
    name: 'RHINO X',
    tag: 'Grips, rockets off the line',
    body: '#f5b81e',
    dark: '#7a5200',
    glass: '#20242a',
    accent: '#ffffff',
    maxSpeed: 10900,
    accel: 10900 / 2.8,
    brake: 16500,
    decel: 4800,
    steer: 2.3,
    grip: 1.22,
    offRoad: 0.52,
  },
];

// Rivals: names, colours and a skill spread so the field stays close.
export const RIVALS = [
  { name: 'NOVA', body: '#ff5fa2', dark: '#7a1e46', skill: 0.99 },
  { name: 'ORION', body: '#7c5cff', dark: '#33207a', skill: 0.97 },
  { name: 'JUNO', body: '#2ee6a8', dark: '#0d5c40', skill: 0.95 },
  { name: 'VEGA', body: '#ff8c42', dark: '#7a3a08', skill: 0.93 },
  { name: 'LYRA', body: '#e8e8e8', dark: '#5a5a5a', skill: 0.91 },
];

// Tracks: each one a different world — palette, scenery and road shape.
export const TRACKS = [
  {
    id: 'dunes',
    name: 'SUNSET DUNES',
    tag: 'Desert sunset · long sweepers',
    skyTop: '#2b1a4d',
    skyMid: '#c94b6d',
    skyLow: '#ff9a3d',
    sun: '#ffd23f',
    sunY: 0.30,
    groundLight: '#c98a4b',
    groundDark: '#b5773d',
    roadLight: '#5a5f6e',
    roadDark: '#545967',
    lane: '#f2ede0',
    rumbleLight: '#f2ede0',
    rumbleDark: '#c0392b',
    fog: 'rgba(255, 154, 61, 0.10)',
    hill: '#7a4a6e',
    hillFar: '#4d2a55',
    scenery: 'desert', // cacti, rocks, billboards
    boostPads: 6,
  },
  {
    id: 'neon',
    name: 'NEON CITY',
    tag: 'Night streets · tight corners',
    skyTop: '#050510',
    skyMid: '#120a2e',
    skyLow: '#3b115f',
    sun: '#ff5fa2',
    sunY: 0.24,
    groundLight: '#1b1b2e',
    groundDark: '#171728',
    roadLight: '#33334d',
    roadDark: '#2e2e46',
    lane: '#7df9ff',
    rumbleLight: '#ff5fa2',
    rumbleDark: '#2b2b44',
    fog: 'rgba(124, 92, 255, 0.12)',
    hill: '#1c1440',
    hillFar: '#120b2a',
    scenery: 'city', // lamps, towers, neon signs
    boostPads: 8,
  },
  {
    id: 'ridge',
    name: 'PINE RIDGE',
    tag: 'Mountain pines · rolling hills',
    skyTop: '#7ec8e3',
    skyMid: '#bfe6f2',
    skyLow: '#fdf3d0',
    sun: '#fff3b0',
    sunY: 0.22,
    groundLight: '#5da24a',
    groundDark: '#548f42',
    roadLight: '#4e4a48',
    roadDark: '#484443',
    lane: '#f8f4e6',
    rumbleLight: '#f8f4e6',
    rumbleDark: '#d94f30',
    fog: 'rgba(190, 230, 242, 0.10)',
    hill: '#3e6b4f',
    hillFar: '#6b8f7a',
    scenery: 'pines', // pine trees, rocks, cabins
    boostPads: 5,
  },
];

export const CONTROLS_TEXT = [
  'W / UP — accelerate',
  'S / DOWN — brake & reverse',
  'A D / LEFT RIGHT — steer',
  'SPACE — boost (when charged)',
  'P pause · R restart · M mute · T title',
];
