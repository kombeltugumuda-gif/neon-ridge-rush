// Main: boot the game, run the frame loop, and wire the screens together.
// One job: own the loop — read input, step the race, draw the frame.
import { TUNING, CARS, TRACKS } from './config.js';
import {
  createGame, loadTrack, resetRace, startCountdown, startRace, toTitle,
  updateRaceState, autoInput,
} from './state.js';
import { createRenderer } from './render.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { stepPlayer } from './physics.js';
import { stepRivals } from './rivals.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const game = createGame();
window.__game = game; // debug handle: lets a playtest read live race state
const renderer = createRenderer(canvas);
const audio = createAudio();
game.audio = audio;

let lastBeepSecond = -1;
let staged = false;

function announce(text) {
  if (statusEl) statusEl.textContent = text;
}

function cycleCar(delta) {
  if (game.screen !== 'title') return;
  game.carIndex = (game.carIndex + delta + CARS.length) % CARS.length;
  resetRace(game);
}

function cycleTrack(delta) {
  if (game.screen !== 'title') return;
  const next = (game.trackIndex + delta + TRACKS.length) % TRACKS.length;
  loadTrack(game, next);
}

createInput(game, {
  onEnter() {
    audio.unlock();
    if (staged) return;
    if (game.screen === 'title' || game.screen === 'results') startCountdown(game);
    else if (game.screen === 'paused') game.screen = 'race';
  },
  onPause() {
    if (staged) return;
    if (game.screen === 'race') game.screen = 'paused';
    else if (game.screen === 'paused') game.screen = 'race';
  },
  onRestart() {
    if (staged) return;
    if (game.screen !== 'title') startCountdown(game);
  },
  onMute() {
    game.muted = !game.muted;
    audio.setMuted(game.muted);
  },
  onTitle() {
    if (staged) return;
    toTitle(game);
  },
  onCarPrev() { cycleCar(-1); },
  onCarNext() { cycleCar(1); },
  onTrackPrev() { cycleTrack(-1); },
  onTrackNext() { cycleTrack(1); },
});

// Click the car/track rows on the title screen to cycle them.
canvas.addEventListener('click', (event) => {
  audio.unlock();
  if (staged || game.screen !== 'title') return;
  const rect = canvas.getBoundingClientRect();
  const x = (event.clientX - rect.left) * (TUNING.canvasWidth / rect.width);
  const y = (event.clientY - rect.top) * (TUNING.canvasHeight / rect.height);
  if (y > 330 && y < 540) cycleCar(x < TUNING.canvasWidth / 2 ? -1 : 1);
  else if (y > 600 && y < 700) cycleTrack(x < TUNING.canvasWidth / 2 ? -1 : 1);
  else if (y > 720) startCountdown(game);
});

function stepRace(dt) {
  if (game.screen === 'countdown') {
    game.countdownTimer += dt;
    const remaining = 3 - game.countdownTimer;
    game.countdownValue = remaining;
    const second = Math.ceil(remaining);
    if (second !== lastBeepSecond && second >= 0) {
      lastBeepSecond = second;
      audio.countdown(second === 0);
    }
    if (remaining <= 0) startRace(game);
    return;
  }
  if (game.screen !== 'race') return;

  const events = [];
  stepPlayer(game.player, game.input, dt, game.track, game.rivals, game.raceTime, events);
  stepRivals(game.rivals, game.player, dt, game.track, game.raceTime);
  updateRaceState(game, dt, events);
  for (const event of events) {
    if (event === 'boost') audio.boost();
    if (event === 'crash') audio.crash();
    if (event === 'lap') audio.lap();
    if (event === 'finish') audio.fanfare();
  }
  const speedPercent = game.player.speed / game.player.def.maxSpeed;
  audio.update(speedPercent, game.player.offRoad, game.player.boostTime > 0, true);
}

// Attract mode: the autopilot rolls the road behind the title screen.
function stepTitle(dt) {
  const input = autoInput(game);
  const events = [];
  stepPlayer(game.player, input, dt, game.track, game.rivals, game.raceTime, events);
  stepRivals(game.rivals, game.player, dt, game.track, game.raceTime);
  game.raceTime += dt;
  if (game.player.lap > 0) {
    game.player.lap = 0;
    game.player.lapTimes = [];
  }
}

let lastTime = performance.now();
function frame(now) {
  const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
  lastTime = now;
  if (!staged) {
    if (game.screen === 'title') stepTitle(dt);
    else stepRace(dt);
  }
  renderer.render(game, dt);
  if (staged && !window.__shotReady) {
    window.__shotReady = true;
  }
  requestAnimationFrame(frame);
}

// Staged screenshot mode: ?shot=cover|race|boost|finish (&seed=1).
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
if (shotName) {
  staged = true;
  try {
    const info = stageShot(game, shotName);
    window.__shotInfo = info;
    announce(`Neon Ridge Rush — ${shotName} staged: ${JSON.stringify(info)}`);
  } catch (err) {
    window.__shotError = String(err && err.message ? err.message : err);
    window.__shotReady = true;
  }
}

announce('Neon Ridge Rush: a pseudo-3D racing game. Three laps against five rivals. Press Enter to race.');
requestAnimationFrame(frame);
