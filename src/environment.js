// Single-screen 2D Canvas Geothermal Geyser Basin Environment
const canvas = document.getElementById("env-canvas");
const ctx = canvas.getContext("2d");

const W = canvas.width;
const H = canvas.height;

// Warm atmospheric palette: orange, yellow, dark brown, grey, turquoise
const PALETTE = {
  skyTop: "#1f120d",
  skyMid: "#4a2514",
  skyHorizon: "#c96424",
  sunGlow: "#ffcf56",
  volcanoFar: "#2b1c17",
  volcanoMid: "#3d2922",
  rockDark: "#241914",
  rockMid: "#4b3b34",
  rockGrey: "#68625e",
  rockHighlight: "#9e7b56",
  turquoiseDeep: "#0e5a63",
  turquoiseBright: "#2de2e6",
  turquoiseGlow: "rgba(45, 226, 230, 0.35)",
  amber: "#f59e0b",
  yellow: "#fde047",
  orange: "#f97316",
};

// Environmental particles (embers, dust motes)
const embers = Array.from({ length: 55 }, () => ({
  x: Math.random() * W,
  y: Math.random() * H,
  vx: (Math.random() - 0.5) * 14,
  vy: -12 - Math.random() * 22,
  size: 1.5 + Math.random() * 2.5,
  alpha: 0.3 + Math.random() * 0.7,
  color: Math.random() > 0.35 ? PALETTE.yellow : PALETTE.orange,
}));

// Drifting background steam clouds
const clouds = Array.from({ length: 9 }, (_, i) => ({
  x: (i / 9) * (W + 260) - 130,
  y: 120 + (i % 3) * 55 + Math.random() * 25,
  w: 180 + Math.random() * 140,
  h: 42 + Math.random() * 24,
  speed: 8 + Math.random() * 10,
  alpha: 0.08 + Math.random() * 0.09,
}));

// Geyser vents with animated steam plumes
const vents = [
  { x: 255, y: 500, w: 42, phase: 0.0, speed: 1.2 },
  { x: 615, y: 465, w: 50, phase: 2.1, speed: 0.95 },
  { x: 935, y: 515, w: 44, phase: 4.0, speed: 1.35 },
];

const steamPuffs = [];

function spawnSteam(x, y, strength = 1) {
  steamPuffs.push({
    x: x + (Math.random() - 0.5) * 18,
    y,
    vx: (Math.random() - 0.5) * 18,
    vy: (-45 - Math.random() * 55) * strength,
    r: 10 + Math.random() * 14,
    life: 1.0,
    decay: 0.28 + Math.random() * 0.22,
  });
}

function drawVolcanicBackground(t) {
  // Warm atmospheric sky
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, PALETTE.skyTop);
  sky.addColorStop(0.45, PALETTE.skyMid);
  sky.addColorStop(0.78, PALETTE.skyHorizon);
  sky.addColorStop(1, PALETTE.rockDark);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // Low geothermal sun / haze
  const sunX = W * 0.52 + Math.sin(t * 0.15) * 12;
  const sunY = 230;
  const sunGrad = ctx.createRadialGradient(sunX, sunY, 15, sunX, sunY, 220);
  sunGrad.addColorStop(0, "rgba(255, 224, 102, 0.75)");
  sunGrad.addColorStop(0.35, "rgba(249, 115, 22, 0.35)");
  sunGrad.addColorStop(1, "rgba(249, 115, 22, 0)");
  ctx.fillStyle = sunGrad;
  ctx.fillRect(0, 0, W, H);

  // Distant volcanic silhouettes (subtle parallax sway)
  const drift = Math.sin(t * 0.2) * 6;
  ctx.fillStyle = PALETTE.volcanoFar;
  ctx.beginPath();
  ctx.moveTo(0, H);
  ctx.lineTo(0, 340);
  ctx.lineTo(140 + drift, 210);
  ctx.lineTo(240 + drift, 210);
  ctx.lineTo(390 + drift, 350);
  ctx.lineTo(540 + drift, 185);
  ctx.lineTo(650 + drift, 185);
  ctx.lineTo(820 + drift, 330);
  ctx.lineTo(980 + drift, 220);
  ctx.lineTo(1070 + drift, 220);
  ctx.lineTo(W, 340);
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fill();

  // Midground volcanic ridges
  ctx.fillStyle = PALETTE.volcanoMid;
  ctx.beginPath();
  ctx.moveTo(0, H);
  ctx.lineTo(0, 410);
  ctx.lineTo(180, 340);
  ctx.lineTo(360, 420);
  ctx.lineTo(580, 320);
  ctx.lineTo(790, 405);
  ctx.lineTo(1010, 335);
  ctx.lineTo(W, 415);
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fill();
}

function drawGlowingPools(t) {
  const pools = [
    { x: 110, y: 585, w: 290, h: 36 },
    { x: 480, y: 575, w: 310, h: 42 },
    { x: 850, y: 590, w: 260, h: 34 },
  ];

  for (const p of pools) {
    const pulse = 0.85 + Math.sin(t * 2.1 + p.x * 0.01) * 0.15;

    // Outer turquoise glow
    const glow = ctx.createRadialGradient(
      p.x + p.w / 2,
      p.y + p.h / 2,
      10,
      p.x + p.w / 2,
      p.y + p.h / 2,
      p.w * 0.65
    );
    glow.addColorStop(0, `rgba(45, 226, 230, ${0.42 * pulse})`);
    glow.addColorStop(1, "rgba(45, 226, 230, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(p.x - 60, p.y - 45, p.w + 120, p.h + 90);

    // Pool surface
    const poolGrad = ctx.createLinearGradient(p.x, p.y, p.x, p.y + p.h);
    poolGrad.addColorStop(0, PALETTE.turquoiseBright);
    poolGrad.addColorStop(1, PALETTE.turquoiseDeep);
    ctx.fillStyle = poolGrad;
    ctx.beginPath();
    ctx.ellipse(p.x + p.w / 2, p.y + p.h / 2, p.w / 2, p.h / 2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Shimmering ripples
    ctx.strokeStyle = `rgba(255, 255, 255, ${0.28 * pulse})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(
      p.x + p.w / 2 + Math.sin(t * 1.6) * 8,
      p.y + p.h / 2,
      p.w * 0.32,
      p.h * 0.22,
      0,
      0,
      Math.PI * 2
    );
    ctx.stroke();
  }
}

function drawRockyPlatforms() {
  const platforms = [
    { x: 40, y: 500, w: 300, h: 32 },
    { x: 450, y: 465, w: 280, h: 30 },
    { x: 820, y: 515, w: 310, h: 34 },
    { x: 180, y: 375, w: 190, h: 22 },
    { x: 690, y: 345, w: 220, h: 22 },
  ];

  // Basin floor
  ctx.fillStyle = PALETTE.rockDark;
  ctx.fillRect(0, 595, W, 80);

  for (const pl of platforms) {
    // Main rock body
    ctx.fillStyle = PALETTE.rockMid;
    ctx.fillRect(pl.x, pl.y, pl.w, pl.h);

    // Grey mineral rim
    ctx.fillStyle = PALETTE.rockGrey;
    ctx.fillRect(pl.x, pl.y, pl.w, 6);

    // Warm rim-light
    ctx.fillStyle = PALETTE.rockHighlight;
    ctx.fillRect(pl.x + 6, pl.y, pl.w - 12, 2);
  }
}

function drawObservationChamber(t) {
  const cx = 715;
  const cy = 245;
  const cw = 155;
  const ch = 100;

  // Support struts
  ctx.strokeStyle = PALETTE.rockGrey;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx + 20, cy + ch);
  ctx.lineTo(cx + 10, cy + ch + 18);
  ctx.moveTo(cx + cw - 20, cy + ch);
  ctx.lineTo(cx + cw - 10, cy + ch + 18);
  ctx.stroke();

  // Chamber hull
  ctx.fillStyle = "#2b2523";
  ctx.strokeStyle = PALETTE.rockGrey;
  ctx.lineWidth = 2;
  ctx.fillRect(cx, cy, cw, ch);
  ctx.strokeRect(cx, cy, cw, ch);

  // Warm interior observation window
  const glow = 0.8 + Math.sin(t * 2.5) * 0.15;
  const winGrad = ctx.createLinearGradient(cx + 18, cy + 20, cx + 18, cy + 70);
  winGrad.addColorStop(0, `rgba(253, 224, 71, ${0.85 * glow})`);
  winGrad.addColorStop(1, `rgba(249, 115, 22, ${0.75 * glow})`);
  ctx.fillStyle = winGrad;
  ctx.fillRect(cx + 18, cy + 22, cw - 36, 46);

  // Window mullions
  ctx.strokeStyle = "#2b2523";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx + cw / 2, cy + 22);
  ctx.lineTo(cx + cw / 2, cy + 68);
  ctx.stroke();

  // Roof beacon
  ctx.fillStyle = PALETTE.turquoiseBright;
  ctx.beginPath();
  ctx.arc(cx + cw - 22, cy - 6, 4, 0, Math.PI * 2);
  ctx.fill();
}

function drawApertureStation(x, y, t, offset) {
  // Tripod
  ctx.strokeStyle = PALETTE.rockGrey;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x - 16, y);
  ctx.lineTo(x, y - 38);
  ctx.lineTo(x + 16, y);
  ctx.stroke();

  // Mechanical ring
  ctx.fillStyle = "#1c1817";
  ctx.strokeStyle = PALETTE.amber;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(x, y - 46, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Rotating iris shutter blades
  ctx.save();
  ctx.translate(x, y - 46);
  ctx.rotate(t * 0.6 + offset);
  ctx.strokeStyle = PALETTE.turquoiseBright;
  ctx.lineWidth = 1.8;
  for (let i = 0; i < 6; i++) {
    ctx.rotate(Math.PI / 3);
    ctx.beginPath();
    ctx.moveTo(6, -12);
    ctx.lineTo(14, 4);
    ctx.stroke();
  }
  ctx.restore();
}

function drawVentsAndSteam(dt, t) {
  for (const v of vents) {
    // Vent cone
    ctx.fillStyle = PALETTE.rockGrey;
    ctx.beginPath();
    ctx.moveTo(v.x - 8, v.y);
    ctx.lineTo(v.x + 6, v.y - 16);
    ctx.lineTo(v.x + v.w - 6, v.y - 16);
    ctx.lineTo(v.x + v.w + 8, v.y);
    ctx.closePath();
    ctx.fill();

    // Pulsing eruption intensity
    const cycle = (Math.sin(t * v.speed + v.phase) + 1) * 0.5;
    if (Math.random() < 0.35 + cycle * 0.55) {
      spawnSteam(v.x + v.w / 2, v.y - 18, 0.7 + cycle * 0.9);
    }
  }

  for (let i = steamPuffs.length - 1; i >= 0; i--) {
    const s = steamPuffs[i];
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.r += 12 * dt;
    s.life -= s.decay * dt;
    if (s.life <= 0) {
      steamPuffs.splice(i, 1);
      continue;
    }

    ctx.save();
    ctx.globalAlpha = s.life * 0.32;
    ctx.fillStyle = "#f5e6d3";
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawCloudsAndParticles(dt) {
  // Background drifting steam clouds
  for (const c of clouds) {
    c.x += c.speed * dt;
    if (c.x - c.w > W) c.x = -c.w;

    ctx.save();
    ctx.globalAlpha = c.alpha;
    ctx.fillStyle = "#ffd8b0";
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, c.w * 0.5, c.h * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Rising embers & dust motes
  for (const e of embers) {
    e.x += e.vx * dt;
    e.y += e.vy * dt;
    if (e.y < -10) {
      e.y = H + 10;
      e.x = Math.random() * W;
    }

    ctx.save();
    ctx.globalAlpha = e.alpha;
    ctx.fillStyle = e.color;
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

let lastTime = 0;
function animate(timestamp) {
  const dt = Math.min(0.05, (timestamp - lastTime) / 1000 || 0.016);
  lastTime = timestamp;
  const t = timestamp / 1000;

  drawVolcanicBackground(t);
  drawCloudsAndParticles(dt);
  drawGlowingPools(t);
  drawRockyPlatforms();
  drawObservationChamber(t);
  drawApertureStation(255, 375, t, 0.0);
  drawApertureStation(560, 465, t, 1.4);
  drawVentsAndSteam(dt, t);

  requestAnimationFrame(animate);
}

requestAnimationFrame(animate);
