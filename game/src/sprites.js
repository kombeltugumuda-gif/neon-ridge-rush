// Sprites: every picture in the game is drawn once onto an offscreen canvas
// here (cars, trees, signs, buildings) and stamped onto the road by the
// renderer. No image files, no network — all original vector art.
function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

// A rear-view race car. `w` is the sprite width; the car faces away from us.
export function drawCarSprite(car, w = 320) {
  const h = Math.round(w * 0.62);
  const c = makeCanvas(w, h);
  const g = c.getContext('2d');
  const u = w / 320; // unit scale

  // Shadow under the car.
  g.fillStyle = 'rgba(0,0,0,0.35)';
  g.beginPath();
  g.ellipse(160 * u, 178 * u, 132 * u, 14 * u, 0, 0, Math.PI * 2);
  g.fill();

  // Wheels.
  g.fillStyle = '#0d0d0f';
  g.fillRect(28 * u, 128 * u, 34 * u, 52 * u);
  g.fillRect(258 * u, 128 * u, 34 * u, 52 * u);

  // Body: wide haunches, narrow cabin.
  g.fillStyle = car.body;
  g.beginPath();
  g.moveTo(34 * u, 176 * u);
  g.lineTo(46 * u, 118 * u);
  g.lineTo(78 * u, 100 * u);
  g.lineTo(96 * u, 62 * u);
  g.lineTo(224 * u, 62 * u);
  g.lineTo(242 * u, 100 * u);
  g.lineTo(274 * u, 118 * u);
  g.lineTo(286 * u, 176 * u);
  g.closePath();
  g.fill();

  // Dark lower skirt.
  g.fillStyle = car.dark;
  g.beginPath();
  g.moveTo(34 * u, 176 * u);
  g.lineTo(286 * u, 176 * u);
  g.lineTo(280 * u, 158 * u);
  g.lineTo(40 * u, 158 * u);
  g.closePath();
  g.fill();

  // Rear window.
  g.fillStyle = car.glass;
  g.beginPath();
  g.moveTo(104 * u, 66 * u);
  g.lineTo(216 * u, 66 * u);
  g.lineTo(232 * u, 96 * u);
  g.lineTo(88 * u, 96 * u);
  g.closePath();
  g.fill();
  g.fillStyle = 'rgba(255,255,255,0.18)';
  g.fillRect(112 * u, 70 * u, 96 * u, 6 * u);

  // Spoiler.
  g.fillStyle = car.dark;
  g.fillRect(58 * u, 44 * u, 204 * u, 12 * u);
  g.fillRect(66 * u, 56 * u, 10 * u, 14 * u);
  g.fillRect(244 * u, 56 * u, 10 * u, 14 * u);
  g.fillStyle = car.accent;
  g.fillRect(58 * u, 44 * u, 204 * u, 4 * u);

  // Racing stripe down the middle.
  g.fillStyle = car.accent;
  g.fillRect(152 * u, 62 * u, 16 * u, 96 * u);
  g.fillStyle = 'rgba(255,255,255,0.35)';
  g.fillRect(152 * u, 62 * u, 5 * u, 96 * u);

  // Taillights (the renderer tints these brighter when braking).
  g.fillStyle = '#ff2a1a';
  g.beginPath();
  g.ellipse(78 * u, 128 * u, 30 * u, 9 * u, 0, 0, Math.PI * 2);
  g.ellipse(242 * u, 128 * u, 30 * u, 9 * u, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = 'rgba(255,120,100,0.8)';
  g.beginPath();
  g.ellipse(78 * u, 128 * u, 20 * u, 5 * u, 0, 0, Math.PI * 2);
  g.ellipse(242 * u, 128 * u, 20 * u, 5 * u, 0, 0, Math.PI * 2);
  g.fill();

  // Exhausts.
  g.fillStyle = '#2a2a2e';
  g.fillRect(128 * u, 168 * u, 18 * u, 10 * u);
  g.fillRect(174 * u, 168 * u, 18 * u, 10 * u);

  return c;
}

// Brake-light glow overlay, drawn over the car sprite while braking.
export function drawBrakeGlow(w = 320) {
  const h = Math.round(w * 0.62);
  const c = makeCanvas(w, h);
  const g = c.getContext('2d');
  const u = w / 320;
  const grad = g.createRadialGradient(78 * u, 128 * u, 4, 78 * u, 128 * u, 70 * u);
  grad.addColorStop(0, 'rgba(255,60,40,0.85)');
  grad.addColorStop(1, 'rgba(255,60,40,0)');
  g.fillStyle = grad;
  g.fillRect(0, 50 * u, 160 * u, 150 * u);
  const grad2 = g.createRadialGradient(242 * u, 128 * u, 4, 242 * u, 128 * u, 70 * u);
  grad2.addColorStop(0, 'rgba(255,60,40,0.85)');
  grad2.addColorStop(1, 'rgba(255,60,40,0)');
  g.fillStyle = grad2;
  g.fillRect(160 * u, 50 * u, 160 * u, 150 * u);
  return c;
}

function trunk(g, u, x, y, w, h, color) {
  g.fillStyle = color;
  g.fillRect(x, y, w, h);
}

export function drawScenerySprite(kind, variant = 0) {
  if (kind === 'pine') {
    const c = makeCanvas(200, 320);
    const g = c.getContext('2d');
    trunk(g, 1, 92, 260, 16, 60, '#5a3a22');
    const greens = ['#2e7d46', '#35914f', '#2a6b3e'];
    const green = greens[variant % greens.length];
    g.fillStyle = green;
    for (let i = 0; i < 3; i += 1) {
      const wdt = 170 - i * 42;
      const y = 60 + i * 72;
      g.beginPath();
      g.moveTo(100 - wdt / 2, y + 90);
      g.lineTo(100, y);
      g.lineTo(100 + wdt / 2, y + 90);
      g.closePath();
      g.fill();
    }
    g.fillStyle = 'rgba(255,255,255,0.25)';
    g.beginPath();
    g.moveTo(100, 60);
    g.lineTo(128, 150);
    g.lineTo(100, 150);
    g.closePath();
    g.fill();
    return c;
  }
  if (kind === 'cactus') {
    const c = makeCanvas(200, 300);
    const g = c.getContext('2d');
    g.fillStyle = '#3f8f4f';
    const lean = variant === 1 ? -14 : variant === 2 ? 14 : 0;
    g.beginPath();
    g.ellipse(100 + lean, 150, 34, 130, 0, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.ellipse(52, 190, 20, 62, 0.5, 0, Math.PI * 2);
    g.fill();
    g.fillRect(58, 170, 30, 22);
    g.beginPath();
    g.ellipse(150, 170, 20, 62, -0.5, 0, Math.PI * 2);
    g.fill();
    g.fillRect(112, 150, 30, 22);
    g.fillStyle = '#ff8fb0';
    g.beginPath();
    g.arc(100 + lean, 26, 12, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = 'rgba(255,255,255,0.2)';
    g.fillRect(88 + lean, 40, 8, 200);
    return c;
  }
  if (kind === 'rock') {
    const c = makeCanvas(200, 160);
    const g = c.getContext('2d');
    g.fillStyle = variant === 1 ? '#8a7f74' : '#7a6f66';
    g.beginPath();
    g.moveTo(20, 150);
    g.lineTo(60, 60);
    g.lineTo(120, 30);
    g.lineTo(180, 90);
    g.lineTo(190, 150);
    g.closePath();
    g.fill();
    g.fillStyle = 'rgba(255,255,255,0.18)';
    g.beginPath();
    g.moveTo(60, 60);
    g.lineTo(120, 30);
    g.lineTo(140, 80);
    g.lineTo(90, 100);
    g.closePath();
    g.fill();
    return c;
  }
  if (kind === 'lamp') {
    const c = makeCanvas(160, 340);
    const g = c.getContext('2d');
    g.fillStyle = '#23233a';
    g.fillRect(72, 40, 10, 300);
    g.beginPath();
    g.moveTo(72, 40);
    g.quadraticCurveTo(72, 10, 120, 14);
    g.lineTo(120, 26);
    g.quadraticCurveTo(82, 26, 82, 48);
    g.closePath();
    g.fill();
    const glow = g.createRadialGradient(126, 34, 2, 126, 34, 46);
    glow.addColorStop(0, 'rgba(255,240,180,0.95)');
    glow.addColorStop(0.35, 'rgba(255,210,110,0.45)');
    glow.addColorStop(1, 'rgba(255,210,110,0)');
    g.fillStyle = glow;
    g.beginPath();
    g.arc(126, 34, 46, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#ffe9a8';
    g.beginPath();
    g.arc(126, 34, 9, 0, Math.PI * 2);
    g.fill();
    return c;
  }
  if (kind === 'tower') {
    const c = makeCanvas(220, 420);
    const g = c.getContext('2d');
    const body = ['#1d1d33', '#241a3d', '#16162a'][variant % 3];
    g.fillStyle = body;
    g.fillRect(50, 40, 120, 380);
    g.fillStyle = '#0d0d1a';
    g.fillRect(40, 20, 140, 26);
    const lit = ['#7df9ff', '#ff5fa2', '#ffd23f'][variant % 3];
    g.fillStyle = lit;
    for (let row = 0; row < 9; row += 1) {
      for (let col = 0; col < 4; col += 1) {
        if ((row * 4 + col + variant) % 3 === 0) {
          g.globalAlpha = 0.9;
          g.fillRect(62 + col * 28, 70 + row * 38, 16, 20);
        }
      }
    }
    g.globalAlpha = 1;
    return c;
  }
  if (kind === 'neon') {
    const c = makeCanvas(320, 220);
    const g = c.getContext('2d');
    const colors = ['#ff5fa2', '#7df9ff', '#ffd23f'];
    const color = colors[variant % colors.length];
    g.fillStyle = '#101024';
    g.fillRect(10, 20, 300, 160);
    g.strokeStyle = color;
    g.lineWidth = 6;
    g.strokeRect(14, 24, 292, 152);
    g.shadowColor = color;
    g.shadowBlur = 22;
    g.fillStyle = color;
    g.font = 'bold 64px sans-serif';
    g.textAlign = 'center';
    g.fillText(variant === 0 ? 'RUSH' : variant === 1 ? 'NEON' : 'TURBO', 160, 108);
    g.font = 'bold 26px sans-serif';
    g.fillText('★ ★ ★', 160, 152);
    g.shadowBlur = 0;
    g.fillStyle = '#23233a';
    g.fillRect(140, 180, 40, 40);
    return c;
  }
  if (kind === 'billboard') {
    const c = makeCanvas(360, 240);
    const g = c.getContext('2d');
    const words = ['RIDGE RUSH', 'TURBO!', 'NEON RUSH'][variant % 3];
    const bg = ['#e8442e', '#2e9be8', '#f5b81e'][variant % 3];
    g.fillStyle = bg;
    g.fillRect(10, 14, 340, 150);
    g.fillStyle = '#ffffff';
    g.font = 'bold 52px sans-serif';
    g.textAlign = 'center';
    g.fillText(words, 180, 108);
    g.fillStyle = '#5a3a22';
    g.fillRect(80, 164, 18, 76);
    g.fillRect(262, 164, 18, 76);
    return c;
  }
  if (kind === 'cabin') {
    const c = makeCanvas(240, 200);
    const g = c.getContext('2d');
    g.fillStyle = '#6b4423';
    g.fillRect(40, 90, 160, 100);
    g.fillStyle = '#4a2c14';
    g.beginPath();
    g.moveTo(24, 96);
    g.lineTo(120, 30);
    g.lineTo(216, 96);
    g.closePath();
    g.fill();
    g.fillStyle = '#ffd23f';
    g.fillRect(66, 120, 28, 28);
    g.fillRect(146, 120, 28, 28);
    g.fillStyle = '#2a1a0c';
    g.fillRect(108, 128, 26, 62);
    return c;
  }
  // 'sign' — chevron direction board.
  const c = makeCanvas(220, 160);
  const g = c.getContext('2d');
  g.fillStyle = '#f5b81e';
  g.beginPath();
  g.moveTo(20, 30);
  g.lineTo(200, 30);
  g.lineTo(200, 110);
  g.lineTo(20, 110);
  g.closePath();
  g.fill();
  g.fillStyle = '#1c1c1c';
  for (let i = 0; i < 3; i += 1) {
    g.beginPath();
    g.moveTo(52 + i * 52, 48);
    g.lineTo(84 + i * 52, 70);
    g.lineTo(52 + i * 52, 92);
    g.lineTo(52 + i * 52, 76);
    g.lineTo(70 + i * 52, 70);
    g.lineTo(52 + i * 52, 64);
    g.closePath();
    g.fill();
  }
  g.fillStyle = '#3a3a3a';
  g.fillRect(100, 110, 12, 50);
  return c;
}

// The start/finish gantry: two posts and a checkered banner, drawn wide
// enough to span the road when stamped across it.
export function drawGantry() {
  const c = makeCanvas(1200, 220);
  const g = c.getContext('2d');
  g.fillStyle = '#22222e';
  g.fillRect(30, 20, 26, 200);
  g.fillRect(1144, 20, 26, 200);
  for (let x = 0; x < 24; x += 1) {
    for (let y = 0; y < 2; y += 1) {
      g.fillStyle = (x + y) % 2 === 0 ? '#111111' : '#f5f5f5';
      g.fillRect(56 + x * 49, 24 + y * 34, 49, 34);
    }
  }
  g.fillStyle = '#e8442e';
  g.font = 'bold 44px sans-serif';
  g.textAlign = 'center';
  g.fillText('★ NEON RIDGE RUSH ★', 600, 150);
  g.fillStyle = '#ffd23f';
  g.font = 'bold 30px sans-serif';
  g.fillText('START / FINISH', 600, 196);
  return c;
}
