// Render: the pseudo-3D road, the sprites, the player car, the HUD and the
// screens. One job: turn the race state into a picture a judge can read
// at a glance — road, cars, lap, speed and finish line all visible.
import { TUNING, CARS } from './config.js';
import { findSegment } from './road.js';
import { drawCarSprite, drawBrakeGlow, drawScenerySprite, drawGantry } from './sprites.js';
import { speedKmh } from './physics.js';

const WIDTH = TUNING.canvasWidth;
const HEIGHT = TUNING.canvasHeight;

// World width of each scenery sprite, in road units (road half-width = 2100).
const SPRITE_WORLD_WIDTH = {
  pine: 2600, cactus: 1800, rock: 2200, billboard: 4000, sign: 2600,
  lamp: 1400, tower: 3600, neon: 4200, cabin: 4200,
};

function round(v) { return Math.round(v); }
function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
function interpolate(a, b, t) { return a + (b - a) * t; }
function exponentialFog(distance, density) {
  return 1 / Math.exp(distance * distance * density);
}

function polygon(g, x1, y1, x2, y2, x3, y3, x4, y4, color) {
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(x1, y1);
  g.lineTo(x2, y2);
  g.lineTo(x3, y3);
  g.lineTo(x4, y4);
  g.closePath();
  g.fill();
}

export function createRenderer(canvas) {
  const g = canvas.getContext('2d');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const spriteCache = new Map();
  const carSprites = new Map();
  const brakeGlow = drawBrakeGlow();
  const gantry = drawGantry();

  function scenery(kind, variant) {
    const key = `${kind}:${variant}`;
    if (!spriteCache.has(key)) spriteCache.set(key, drawScenerySprite(kind, variant));
    return spriteCache.get(key);
  }

  function carSprite(carDef) {
    if (!carSprites.has(carDef.id)) carSprites.set(carDef.id, drawCarSprite(carDef));
    return carSprites.get(carDef.id);
  }

  function rivalSprite(rival) {
    const key = `rival:${rival.name}`;
    if (!carSprites.has(key)) {
      carSprites.set(key, drawCarSprite({ body: rival.body, dark: rival.dark, glass: '#101820', accent: '#ffffff' }));
    }
    return carSprites.get(key);
  }

  // Project a world point into screen space.
  function project(p, cameraX, cameraY, cameraZ) {
    p.camera.x = (p.world.x || 0) - cameraX;
    p.camera.y = (p.world.y || 0) - cameraY;
    p.camera.z = (p.world.z || 0) - cameraZ;
    p.screen.scale = TUNING.cameraDepth / Math.max(1, p.camera.z);
    p.screen.x = round(WIDTH / 2 + p.screen.scale * p.camera.x * WIDTH / 2);
    p.screen.y = round(HEIGHT / 2 - p.screen.scale * p.camera.y * HEIGHT / 2);
    p.screen.w = round(p.screen.scale * TUNING.roadWidth * WIDTH / 2);
  }

  function drawSegment(x1, y1, w1, x2, y2, w2, segment, trackDef, fog) {
    const r1 = w1 / Math.max(6, 2 * TUNING.lanes);
    const r2 = w2 / Math.max(6, 2 * TUNING.lanes);
    const l1 = (w1 * 2) / TUNING.lanes;
    const l2 = (w2 * 2) / TUNING.lanes;
    const laneW1 = (w1 * 2) / TUNING.lanes;
    const laneW2 = (w2 * 2) / TUNING.lanes;

    // Ground.
    g.fillStyle = segment.color === 'light' ? trackDef.groundLight : trackDef.groundDark;
    g.fillRect(0, y2, WIDTH, y1 - y2);

    // Rumble strips.
    polygon(g, x1 - w1 - r1, y1, x1 - w1, y1, x2 - w2, y2, x2 - w2 - r2, y2,
      segment.color === 'light' ? trackDef.rumbleLight : trackDef.rumbleDark);
    polygon(g, x1 + w1 + r1, y1, x1 + w1, y1, x2 + w2, y2, x2 + w2 + r2, y2,
      segment.color === 'light' ? trackDef.rumbleLight : trackDef.rumbleDark);

    // Road.
    polygon(g, x1 - w1, y1, x1 + w1, y1, x2 + w2, y2, x2 - w2, y2,
      segment.color === 'light' ? trackDef.roadLight : trackDef.roadDark);

    // Boost pad: glowing chevrons across the road.
    if (segment.boost) {
      const pulse = 0.55 + 0.45 * Math.sin(Date.now() / 90);
      g.fillStyle = `rgba(125, 249, 255, ${0.75 * pulse})`;
      polygon(g, x1 - w1 * 0.9, y1, x1 + w1 * 0.9, y1, x2 + w2 * 0.9, y2, x2 - w2 * 0.9, y2, 'rgba(0,0,0,0)');
      g.fillStyle = `rgba(255, 95, 162, ${0.85 * pulse})`;
      const chev = (t, s) => {
        const cx1 = interpolate(x1, x2, t);
        const cy1 = interpolate(y1, y2, t);
        const cw1 = interpolate(w1, w2, t);
        polygon(g, cx1 - cw1 * 0.7, cy1, cx1, cy1 - 6 * s, cx1 + cw1 * 0.7, cy1, cx1, cy1 + 6 * s, 'rgba(0,0,0,0)');
      };
      void chev;
      // Simple chevron band instead of the unused helper above.
      polygon(g, x1 - w1 * 0.55, y1 - 4, x1, y1 - 14, x1 + w1 * 0.55, y1 - 4, x1, y1 + 6, `rgba(255,95,162,${0.9 * pulse})`);
      polygon(g, x2 - w2 * 0.55, y2 - 3, x2, y2 - 10, x2 + w2 * 0.55, y2 - 3, x2, y2 + 4, `rgba(255,95,162,${0.9 * pulse})`);
    }

    // Lane markers.
    if (segment.color === 'light') {
      const lw1 = (w1 * 2) / TUNING.lanes;
      const lw2 = (w2 * 2) / TUNING.lanes;
      const lx1 = x1 - w1 + lw1;
      const lx2 = x2 - w2 + lw2;
      for (let lane = 1; lane < TUNING.lanes; lane += 1) {
        const lx1a = x1 - w1 + laneW1 * lane;
        const lx2a = x2 - w2 + laneW2 * lane;
        polygon(g, lx1a - 2, y1, lx1a + 2, y1, lx2a + 2, y2, lx2a - 2, y2, trackDef.lane);
        void lx1; void lx2; void l1; void l2;
      }
    }

    // Fog: fade the band toward the horizon colour.
    if (fog < 1) {
      g.globalAlpha = (1 - fog) * 0.85;
      g.fillStyle = trackDef.skyLow;
      g.fillRect(0, y2, WIDTH, y1 - y2);
      g.globalAlpha = 1;
    }
  }

  function drawSprite(image, worldWidth, segment, offset, clipY) {
    const scale = segment.p1.screen.scale;
    const destW = worldWidth * scale * WIDTH / 2;
    const destH = (destW * image.height) / image.width;
    const destX = segment.p1.screen.x + scale * offset * TUNING.roadWidth * WIDTH / 2 - destW / 2;
    const destY = segment.p1.screen.y - destH;
    const clipH = clipY ? Math.max(0, destY + destH - clipY) : 0;
    if (clipH < destH && destW > 2) {
      const srcH = image.height * (1 - clipH / destH);
      g.drawImage(image, 0, 0, image.width, srcH, destX, destY, destW, destH - clipH);
    }
  }

  function drawBackground(trackDef, bgOffset, sunX) {
    // Sky.
    const sky = g.createLinearGradient(0, 0, 0, HEIGHT * 0.62);
    sky.addColorStop(0, trackDef.skyTop);
    sky.addColorStop(0.55, trackDef.skyMid);
    sky.addColorStop(1, trackDef.skyLow);
    g.fillStyle = sky;
    g.fillRect(0, 0, WIDTH, HEIGHT * 0.62);

    // Sun / moon.
    const sunY = HEIGHT * trackDef.sunY;
    const glow = g.createRadialGradient(sunX, sunY, 4, sunX, sunY, 130);
    glow.addColorStop(0, trackDef.sun);
    glow.addColorStop(0.25, trackDef.sun + 'cc');
    glow.addColorStop(1, trackDef.sun + '00');
    g.fillStyle = glow;
    g.beginPath();
    g.arc(sunX, sunY, 130, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = trackDef.sun;
    g.beginPath();
    g.arc(sunX, sunY, 42, 0, Math.PI * 2);
    g.fill();

    // Distant hills: two ridges that slide with the road's curves.
    const horizon = HEIGHT * 0.62;
    for (let layer = 0; layer < 2; layer += 1) {
      const amp = layer === 0 ? 46 : 26;
      const base = horizon - (layer === 0 ? 8 : 0);
      const off = ((bgOffset * (layer === 0 ? 0.35 : 0.7)) % WIDTH + WIDTH) % WIDTH;
      g.fillStyle = layer === 0 ? trackDef.hillFar : trackDef.hill;
      g.beginPath();
      g.moveTo(-off, base);
      for (let x = -off; x <= WIDTH + 240; x += 120) {
        const peak = ((x * 7919 + layer * 131) % 200) / 200;
        g.lineTo(x, base - 10 - peak * amp);
      }
      g.lineTo(WIDTH, base);
      g.lineTo(WIDTH, HEIGHT);
      g.lineTo(0, HEIGHT);
      g.closePath();
      g.fill();
    }
    // Haze above the horizon.
    g.fillStyle = trackDef.fog;
    g.fillRect(0, horizon - 60, WIDTH, 60);
  }

  function drawPlayerCar(game, dt) {
    const player = game.player;
    const carDef = player.def;
    const speedPercent = player.speed / carDef.maxSpeed;
    const w = 340 + speedPercent * 30;
    const h = w * 0.62;
    const bounce = Math.sin(Date.now() / 55) * (1 + speedPercent * 3);
    const x = WIDTH / 2 + player.steerVisual * 46;
    const y = HEIGHT - 8 + bounce * 0.4;
    const img = carSprite(carDef);
    g.drawImage(img, x - w / 2, y - h, w, h);
    if (game.input.down && player.speed > 500) {
      g.globalAlpha = 0.85;
      g.drawImage(brakeGlow, x - w / 2, y - h, w, h);
      g.globalAlpha = 1;
    }
    // Boost flames.
    if (player.boostTime > 0) {
      const flame = 0.6 + 0.4 * Math.sin(Date.now() / 40);
      g.fillStyle = `rgba(125,249,255,${flame})`;
      g.beginPath();
      g.moveTo(x - 46, y - 18);
      g.lineTo(x - 30, y + 6 + flame * 26);
      g.lineTo(x - 14, y - 18);
      g.closePath();
      g.fill();
      g.beginPath();
      g.moveTo(x + 14, y - 18);
      g.lineTo(x + 30, y + 6 + flame * 26);
      g.lineTo(x + 46, y - 18);
      g.closePath();
      g.fill();
    }
  }

  function drawSpeedLines(game) {
    if (game.screen !== 'race' && game.screen !== 'countdown') return;
    const player = game.player;
    const speedPercent = player.speed / player.def.maxSpeed;
    if (speedPercent < 0.72 && player.boostTime <= 0) return;
    // Short horizontal streaks at the screen edges only — speed you can see,
    // without scratching up the middle of the frame.
    const count = player.boostTime > 0 ? 14 : 9;
    g.strokeStyle = 'rgba(255,255,255,0.30)';
    g.lineWidth = 2.5;
    for (let i = 0; i < count; i += 1) {
      const edge = i % 2 === 0 ? 0 : 1; // 0 = left edge, 1 = right edge
      const y = ((i * 197 + Math.floor(Date.now() / 50) * 61) % (HEIGHT - 120)) + 60;
      const x0 = edge === 0 ? 10 + ((i * 53) % 120) : WIDTH - 10 - ((i * 53) % 120);
      const len = 46 + speedPercent * 70 + (player.boostTime > 0 ? 40 : 0);
      g.beginPath();
      g.moveTo(x0, y);
      g.lineTo(x0 + (edge === 0 ? len : -len), y + 8);
      g.stroke();
    }
  }

  function panel(g2, x, y, w, h) {
    g2.fillStyle = 'rgba(8, 10, 18, 0.62)';
    g2.beginPath();
    g2.roundRect(x, y, w, h, 10);
    g2.fill();
    g2.strokeStyle = 'rgba(255,255,255,0.22)';
    g2.lineWidth = 1.5;
    g2.stroke();
  }

  function fmtTime(seconds) {
    if (seconds === null || seconds === undefined || !Number.isFinite(seconds)) return '--:--.---';
    const m = Math.floor(seconds / 60);
    const s = seconds - m * 60;
    return `${m}:${s.toFixed(3).padStart(6, '0')}`;
  }

  function drawHud(game) {
    const player = game.player;
    const trackDef = game.trackDef;
    const place = game.place;
    const lap = Math.min(player.lap + 1, TUNING.laps);

    // Top-left: lap + position.
    panel(g, 18, 16, 250, 92);
    g.fillStyle = '#ffffff';
    g.font = 'bold 34px sans-serif';
    g.textAlign = 'left';
    g.textBaseline = 'alphabetic';
    g.fillText(`LAP ${lap}/${TUNING.laps}`, 36, 56);
    g.font = 'bold 26px sans-serif';
    g.fillStyle = '#ffd23f';
    g.fillText(`${place}${place === 1 ? 'st' : place === 2 ? 'nd' : place === 3 ? 'rd' : 'th'} / 6`, 36, 92);

    // Top-right: speed + clock.
    panel(g, WIDTH - 268, 16, 250, 92);
    g.textAlign = 'right';
    g.fillStyle = '#ffffff';
    g.font = 'bold 52px sans-serif';
    g.fillText(`${speedKmh(player)}`, WIDTH - 96, 66);
    g.font = 'bold 20px sans-serif';
    g.fillStyle = '#bfe9ff';
    g.fillText('km/h', WIDTH - 36, 66);
    g.fillStyle = '#ffd23f';
    g.font = 'bold 22px sans-serif';
    g.fillText(fmtTime(game.raceTime), WIDTH - 36, 96);

    // Top-centre: track name.
    g.textAlign = 'center';
    g.fillStyle = 'rgba(255,255,255,0.85)';
    g.font = 'bold 20px sans-serif';
    g.fillText(trackDef.name, WIDTH / 2, 40);
    g.fillStyle = 'rgba(255,255,255,0.55)';
    g.font = '16px sans-serif';
    g.fillText(trackDef.tag, WIDTH / 2, 62);

    // Right edge: race progress strip — every car's dot on the lap.
    const stripX = WIDTH - 34;
    const stripTop = 140;
    const stripH = 420;
    panel(g, stripX - 12, stripTop - 12, 46, stripH + 24);
    g.fillStyle = 'rgba(255,255,255,0.25)';
    g.fillRect(stripX - 1, stripTop, 2, stripH);
    const cars = [{ x: player.x, z: player.z, lap: player.lap, me: true, color: player.def.body },
      ...game.rivals.map((r) => ({ x: r.x, z: r.z, lap: r.lap, me: false, color: r.body }))];
    for (const car of cars) {
      const frac = (car.lap + ((((car.z % game.track.length) + game.track.length) % game.track.length) / game.track.length)) / TUNING.laps;
      const y = stripTop + frac * stripH;
      g.fillStyle = car.color;
      g.beginPath();
      g.arc(stripX + (car.me ? 0 : 0), y, car.me ? 9 : 6, 0, Math.PI * 2);
      g.fill();
      if (car.me) {
        g.strokeStyle = '#ffffff';
        g.lineWidth = 2.5;
        g.stroke();
      }
    }
    // Start/finish tick on the strip.
    g.fillStyle = '#ffffff';
    g.fillRect(stripX - 8, stripTop - 2, 16, 3);

    // Bottom-left: car + laps.
    panel(g, 18, HEIGHT - 84, 300, 66);
    g.textAlign = 'left';
    g.fillStyle = '#ffffff';
    g.font = 'bold 22px sans-serif';
    g.fillText(player.def.name, 36, HEIGHT - 56);
    g.fillStyle = '#bfe9ff';
    g.font = '16px sans-serif';
    const lapLine = player.lastLapTime !== null
      ? `LAST ${fmtTime(player.lastLapTime)}   BEST ${fmtTime(player.bestLapTime)}`
      : 'BEST --:--.---';
    g.fillText(lapLine, 36, HEIGHT - 30);

    // Bottom-centre is the player car — the boost meter lives top-centre,
    // under the track name, where it never covers the road or the car.
    const bw = 260;
    const bx = WIDTH / 2 - bw / 2;
    const by = 76;
    panel(g, bx - 10, by - 8, bw + 20, 30);
    g.fillStyle = 'rgba(255,255,255,0.18)';
    g.fillRect(bx, by, bw, 14);
    const charge = player.boostTime > 0 ? 1 : player.boostCharge;
    g.fillStyle = player.boostTime > 0 ? '#ff5fa2' : '#7df9ff';
    g.fillRect(bx, by, bw * charge, 14);
    g.fillStyle = '#ffffff';
    g.font = 'bold 13px sans-serif';
    g.textAlign = 'center';
    g.fillText(player.boostTime > 0 ? 'BOOST!' : player.boostCharge >= 1 ? 'BOOST READY — SPACE' : 'BOOST — HIT A PAD', WIDTH / 2, by + 11);

    // Flash messages.
    if (game.flash && game.flashUntil > Date.now()) {
      g.textAlign = 'center';
      g.font = 'bold 44px sans-serif';
      g.fillStyle = '#ffd23f';
      g.strokeStyle = 'rgba(0,0,0,0.6)';
      g.lineWidth = 6;
      const fy = 190;
      g.strokeText(game.flash, WIDTH / 2, fy);
      g.fillText(game.flash, WIDTH / 2, fy);
    }

    // Off-road warning.
    if (player.offRoad && game.screen === 'race') {
      g.textAlign = 'center';
      g.font = 'bold 24px sans-serif';
      g.fillStyle = '#ff8c42';
      g.fillText('OFF ROAD — SLOWING DOWN', WIDTH / 2, HEIGHT - 78);
    }
  }

  function drawCountdown(game) {
    if (game.screen !== 'countdown') return;
    const n = game.countdownValue;
    g.textAlign = 'center';
    g.font = 'bold 150px sans-serif';
    const text = n > 0 ? String(Math.ceil(n)) : 'GO!';
    const color = n > 0 ? '#ffffff' : '#2ee6a8';
    g.strokeStyle = 'rgba(0,0,0,0.7)';
    g.lineWidth = 12;
    g.strokeText(text, WIDTH / 2, HEIGHT / 2 - 40);
    g.fillStyle = color;
    g.fillText(text, WIDTH / 2, HEIGHT / 2 - 40);
    g.font = 'bold 26px sans-serif';
    g.fillStyle = '#ffffff';
    g.fillText('Get ready…', WIDTH / 2, HEIGHT / 2 + 30);
  }

  function drawTitle(game) {
    // Dim the road a little so the text reads.
    g.fillStyle = 'rgba(5, 5, 16, 0.45)';
    g.fillRect(0, 0, WIDTH, HEIGHT);

    g.textAlign = 'center';
    g.fillStyle = '#ffd23f';
    g.font = 'bold 92px sans-serif';
    g.strokeStyle = 'rgba(0,0,0,0.65)';
    g.lineWidth = 10;
    g.strokeText('NEON RIDGE RUSH', WIDTH / 2, 190);
    g.fillText('NEON RIDGE RUSH', WIDTH / 2, 190);
    g.fillStyle = '#ffffff';
    g.font = 'bold 30px sans-serif';
    g.fillText('Three laps. Five rivals. One ridge to own.', WIDTH / 2, 240);

    // Car select.
    const carY = 330;
    g.font = 'bold 22px sans-serif';
    g.fillStyle = '#bfe9ff';
    g.fillText('◀  Q / E — CHOOSE YOUR CAR  ▶', WIDTH / 2, carY);
    CARS.forEach((car, i) => {
      const cx = WIDTH / 2 + (i - 1) * 330;
      const selected = game.carIndex === i;
      if (selected) {
        panel(g, cx - 140, carY + 24, 280, 190);
        g.strokeStyle = '#ffd23f';
        g.lineWidth = 3;
        g.stroke();
      }
      const img = carSprite(car);
      g.drawImage(img, cx - 110, carY + 40, 220, 136);
      g.fillStyle = selected ? '#ffd23f' : '#ffffff';
      g.font = 'bold 24px sans-serif';
      g.fillText(car.name, cx, carY + 176);
      g.fillStyle = 'rgba(255,255,255,0.7)';
      g.font = '16px sans-serif';
      g.fillText(car.tag, cx, carY + 200);
    });

    // Track select.
    const trY = 600;
    g.fillStyle = '#bfe9ff';
    g.font = 'bold 22px sans-serif';
    g.fillText('◀  Z / C — CHOOSE YOUR TRACK  ▶', WIDTH / 2, trY);
    game.trackList.forEach((t, i) => {
      const tx = WIDTH / 2 + (i - 1) * 330;
      const selected = game.trackIndex === i;
      if (selected) {
        panel(g, tx - 140, trY + 20, 280, 74);
        g.strokeStyle = '#ffd23f';
        g.lineWidth = 3;
        g.stroke();
      }
      g.fillStyle = selected ? '#ffd23f' : '#ffffff';
      g.font = 'bold 22px sans-serif';
      g.fillText(t.name, tx, trY + 52);
      g.fillStyle = 'rgba(255,255,255,0.7)';
      g.font = '15px sans-serif';
      g.fillText(t.tag, tx, trY + 78);
    });

    g.fillStyle = '#ffffff';
    g.font = 'bold 30px sans-serif';
    const blink = Math.floor(Date.now() / 600) % 2 === 0;
    if (blink) g.fillText('PRESS ENTER TO RACE', WIDTH / 2, 760);
    g.fillStyle = 'rgba(255,255,255,0.65)';
    g.font = '17px sans-serif';
    g.fillText('W accelerate · S brake · A/D steer · SPACE boost · P pause · R restart · M mute', WIDTH / 2, 800);
  }

  function drawResults(game) {
    g.fillStyle = 'rgba(5, 5, 16, 0.55)';
    g.fillRect(0, 0, WIDTH, HEIGHT);
    const rows = game.results;
    const px = WIDTH / 2 - 330;
    const py = 150;
    const pw = 660;
    const ph = 120 + rows.length * 52;
    panel(g, px, py, pw, ph);
    g.textAlign = 'center';
    g.fillStyle = '#ffd23f';
    g.font = 'bold 54px sans-serif';
    g.fillText(game.playerWon ? 'YOU WIN!' : 'RACE OVER', WIDTH / 2, py + 64);
    g.fillStyle = '#ffffff';
    g.font = '20px sans-serif';
    g.fillText(`Your time ${fmtTime(game.player.finishTime)}  ·  Best lap ${fmtTime(game.player.bestLapTime)}`, WIDTH / 2, py + 96);

    g.textAlign = 'left';
    rows.forEach((row, i) => {
      const y = py + 132 + i * 52;
      if (row.me) {
        g.fillStyle = 'rgba(255, 210, 63, 0.18)';
        g.fillRect(px + 14, y - 30, pw - 28, 42);
      }
      g.fillStyle = row.me ? '#ffd23f' : '#ffffff';
      g.font = 'bold 24px sans-serif';
      g.fillText(`${row.place}`, px + 30, y);
      g.fillStyle = row.color;
      g.fillRect(px + 70, y - 20, 26, 18);
      g.fillStyle = '#ffffff';
      g.fillText(row.name, px + 112, y);
      g.textAlign = 'right';
      g.fillText(row.timeText, px + pw - 30, y);
      g.textAlign = 'left';
    });

    g.textAlign = 'center';
    const blink = Math.floor(Date.now() / 600) % 2 === 0;
    if (blink) {
      g.fillStyle = '#ffffff';
      g.font = 'bold 26px sans-serif';
      g.fillText('ENTER — RACE AGAIN      T — TITLE', WIDTH / 2, py + ph + 44);
    }
  }

  function drawPaused() {
    g.fillStyle = 'rgba(5, 5, 16, 0.6)';
    g.fillRect(0, 0, WIDTH, HEIGHT);
    g.textAlign = 'center';
    g.fillStyle = '#ffffff';
    g.font = 'bold 64px sans-serif';
    g.fillText('PAUSED', WIDTH / 2, HEIGHT / 2 - 10);
    g.font = '22px sans-serif';
    g.fillText('P — resume · R — restart · T — title', WIDTH / 2, HEIGHT / 2 + 40);
  }

  // Main render: road + sprites + cars + HUD + screens.
  function render(game, dt) {
    const track = game.track;
    const trackDef = game.trackDef;
    const player = game.player;
    // The camera position wraps every lap: the road's world z only spans
    // one lap, so an unwrapped z would project every segment behind us.
    const position = (((player.z % track.length) + track.length) % track.length);
    const playerX = player.x;

    // Background slides with the road's curves.
    game.bgOffset += (findSegment(track, position + TUNING.playerZ).curve * clamp(player.speed / player.def.maxSpeed, 0, 1)) * dt * 260;
    const sunX = WIDTH * 0.68 + Math.sin(game.bgOffset * 0.0004) * 60;
    drawBackground(trackDef, game.bgOffset, sunX);

    const baseSegment = findSegment(track, position);
    const basePercent = ((position % TUNING.segmentLength) + TUNING.segmentLength) % TUNING.segmentLength / TUNING.segmentLength;
    const playerSegment = findSegment(track, position + TUNING.playerZ);
    const playerPercent = ((position + TUNING.playerZ) % TUNING.segmentLength + TUNING.segmentLength) % TUNING.segmentLength / TUNING.segmentLength;
    const playerY = interpolate(playerSegment.p1.world.y, playerSegment.p2.world.y, playerPercent);

    let maxy = HEIGHT;
    let x = 0;
    let dx = -(baseSegment.curve * basePercent);

    // Draw the road, far to near.
    for (let n = 0; n < TUNING.drawDistance; n += 1) {
      const segment = track.segments[(baseSegment.index + n) % track.segmentCount];
      segment.looped = segment.index < baseSegment.index;
      segment.fog = exponentialFog(n / TUNING.drawDistance, 5);
      segment.clip = maxy;
      project(segment.p1, playerX * TUNING.roadWidth - x, playerY + TUNING.cameraHeight, position - (segment.looped ? track.length : 0));
      project(segment.p2, playerX * TUNING.roadWidth - x - dx, playerY + TUNING.cameraHeight, position - (segment.looped ? track.length : 0));
      x += dx;
      dx += segment.curve;

      if (segment.p1.camera.z <= TUNING.cameraDepth || segment.p2.screen.y >= segment.p1.screen.y || segment.p2.screen.y >= maxy) {
        continue;
      }
      drawSegment(segment.p1.screen.x, segment.p1.screen.y, segment.p1.screen.w,
        segment.p2.screen.x, segment.p2.screen.y, segment.p2.screen.w, segment, trackDef, segment.fog);
      maxy = segment.p1.screen.y;
    }

    // Roadside sprites + the start gantry, far to near.
    for (let n = TUNING.drawDistance - 1; n > 0; n -= 1) {
      const segment = track.segments[(baseSegment.index + n) % track.segmentCount];
      if (segment.index === 0) {
        const scale = segment.p1.screen.scale;
        const w = TUNING.roadWidth * 2.4 * scale * WIDTH / 2;
        const h = (w * gantry.height) / gantry.width;
        g.drawImage(gantry, segment.p1.screen.x - w / 2, segment.p1.screen.y - h, w, h);
      }
      for (const sprite of segment.sprites) {
        const img = scenery(sprite.kind, sprite.variant);
        drawSprite(img, SPRITE_WORLD_WIDTH[sprite.kind] || 2400, segment, sprite.offset, segment.clip);
      }
    }

    // Rival cars, far to near, clipped by hills. Rival z is absolute
    // (it grows past the lap line), so wrap it against the camera first.
    for (let n = TUNING.drawDistance - 1; n > 0; n -= 1) {
      const segment = track.segments[(baseSegment.index + n) % track.segmentCount];
      for (const rival of game.rivals) {
        const rz = (((rival.z % track.length) + track.length) % track.length);
        const segIndex = Math.floor(rz / TUNING.segmentLength) % track.segmentCount;
        if (segIndex !== segment.index) continue;
        const relZ = (rz - position + track.length) % track.length;
        if (relZ < TUNING.playerZ || relZ > TUNING.drawDistance * TUNING.segmentLength) continue;
        const scale = segment.p1.screen.scale;
        const w = 2000 * scale * WIDTH / 2;
        const h = (w * 0.62);
        const screenX = segment.p1.screen.x + scale * rival.x * TUNING.roadWidth * WIDTH / 2;
        const screenY = segment.p1.screen.y;
        const clipH = segment.clip ? Math.max(0, screenY - segment.clip) : 0;
        if (w < 3) continue;
        const img = rivalSprite(rival);
        const visibleH = h - clipH;
        if (visibleH <= 0) continue;
        g.drawImage(img, 0, 0, img.width, img.height * (visibleH / h), screenX - w / 2, screenY - h, w, visibleH);
      }
    }

    // Player car + speed lines + particles.
    if (game.screen !== 'title') drawPlayerCar(game, dt);
    drawSpeedLines(game);
    drawParticles(game);

    // HUD and screens.
    if (game.screen === 'race' || game.screen === 'countdown' || game.screen === 'paused') drawHud(game);
    if (game.screen === 'countdown') drawCountdown(game);
    if (game.screen === 'title') drawTitle(game);
    if (game.screen === 'results') drawResults(game);
    if (game.screen === 'paused') drawPaused();
  }

  // Screen-space dust kicked up off-road, and boost sparks.
  const particles = [];
  function drawParticles(game) {
    const player = game.player;
    if (game.screen === 'race' && player.offRoad && player.speed > 1500 && particles.length < 60) {
      particles.push({
        x: WIDTH / 2 + (Math.random() - 0.5) * 260,
        y: HEIGHT - 40 - Math.random() * 40,
        vx: (Math.random() - 0.5) * 120,
        vy: -40 - Math.random() * 90,
        life: 0.7,
        size: 6 + Math.random() * 14,
      });
    }
    if (game.screen === 'race' && player.boostTime > 0 && particles.length < 80) {
      particles.push({
        x: WIDTH / 2 + (Math.random() - 0.5) * 120,
        y: HEIGHT - 30,
        vx: (Math.random() - 0.5) * 60,
        vy: 60 + Math.random() * 120,
        life: 0.4,
        size: 3 + Math.random() * 6,
        spark: true,
      });
    }
    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const p = particles[i];
      p.life -= 0.016;
      if (p.life <= 0) { particles.splice(i, 1); continue; }
      p.x += p.vx * 0.016;
      p.y += p.vy * 0.016;
      g.globalAlpha = Math.max(0, p.life * 1.4);
      g.fillStyle = p.spark ? '#7df9ff' : '#c9a06a';
      g.beginPath();
      g.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;
  }

  return { render, fmtTime, carSprite };
}
