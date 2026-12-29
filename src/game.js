import { LEVELS } from "./levels.js";
import { sound } from "./audio.js";

const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");

// HUD & Overlay elements
const hudEl = document.getElementById("hud");
const hudLevel = document.getElementById("hud-level");
const hudHealth = document.getElementById("hud-health");
const hudCaptures = document.getElementById("hud-captures");
const hudScore = document.getElementById("hud-score");
const hudFriction = document.getElementById("hud-friction");
const hudLightPct = document.getElementById("hud-light-pct");
const hudLightBar = document.getElementById("hud-light-bar");
const hudIris = document.getElementById("hud-iris");
const hudHazard = document.getElementById("hud-hazard");

const overlayStart = document.getElementById("overlay-start");
const overlayLevel = document.getElementById("overlay-level");
const overlayEnd = document.getElementById("overlay-end");

const levelClearTitle = document.getElementById("level-clear-title");
const levelClearDesc = document.getElementById("level-clear-desc");
const endBadge = document.getElementById("end-badge");
const endTitle = document.getElementById("end-title");
const endDesc = document.getElementById("end-desc");
const endStats = document.getElementById("end-stats");

const btnStart = document.getElementById("btn-start");
const btnNextLevel = document.getElementById("btn-next-level");
const btnRetry = document.getElementById("btn-retry");
const btnMute = document.getElementById("btn-mute");
const btnRestart = document.getElementById("btn-restart");

// Constants
const VIEW_W = canvas.width;
const VIEW_H = canvas.height;
const GRAVITY = 1520;
const JUMP_VEL = -590;
const PLAYER_W = 28;
const PLAYER_H = 42;

// Input state
const keys = new Set();
let lastTime = 0;

// Game state
let gameState = "start"; // start | playing | level_clear | end
let currentLevelIndex = 0;
let totalCapturesAllLevels = 0;
let level = null;
let player = null;
let zeroFriction = false;
let lightRemaining = 0;
let cameraX = 0;
let flashAlpha = 0;
let warned20 = false;
let warned10 = false;
let statusBanner = { text: "", timer: 0, color: "#38bdf8" };
let particles = [];
let rigStates = [];
let ventStates = [];
let switchStates = [];
let doorStates = [];

function showBanner(text, color = "#38bdf8", duration = 2.0) {
  statusBanner = { text, color, timer: duration };
}

function loadLevel(index) {
  currentLevelIndex = index;
  level = LEVELS[index];
  zeroFriction = false;
  lightRemaining = level.lightDuration;
  cameraX = 0;
  flashAlpha = 0;
  warned20 = false;
  warned10 = false;
  particles = [];

  player = {
    x: level.spawn.x,
    y: level.spawn.y,
    vx: 0,
    vy: 0,
    onGround: false,
    wasOnGround: false,
    coyoteTimer: 0,
    jumpBuffer: 0,
    facing: 1,
    scaleX: 1,
    scaleY: 1,
    runCycle: 0,
  };

  rigStates = level.rigs.map((r) => ({
    ...r,
    iris: 0.15,
    focus: 0.25,
    targetFocus: r.targetFocus ?? (0.35 + ((r.targetIris * 1.7) % 0.5)),
    captured: false,
    captureAnim: 0,
  }));

  ventStates = level.vents.map((v) => ({
    ...v,
    timer: v.phase % v.cycle,
    state: "dormant", // dormant | warning | erupting
    wasErupting: false,
  }));

  switchStates = (level.switches || []).map((s) => ({ ...s, active: false, cooldown: 0 }));
  doorStates = (level.doors || []).map((d) => ({ ...d, open: false }));

  hudEl.classList.remove("hidden");
  overlayStart.classList.add("hidden");
  overlayLevel.classList.add("hidden");
  overlayEnd.classList.add("hidden");
  gameState = "playing";

  updateHUD();
  showBanner(level.name, "#f59e0b", 2.6);
}

function toggleFriction() {
  if (gameState !== "playing") return;
  zeroFriction = !zeroFriction;
  sound.toggleFriction(zeroFriction);
  showBanner(
    zeroFriction ? "ZERO-FRICTION: STEAM GLIDE ACTIVE" : "HIGH-FRICTION: GRIP LOCKED",
    zeroFriction ? "#38bdf8" : "#f59e0b",
    1.4
  );
  updateHUD();
}

function getNearestRig() {
  let best = null;
  let bestDist = 85;
  const px = player.x + PLAYER_W / 2;
  const py = player.y + PLAYER_H / 2;
  for (const rig of rigStates) {
    const d = Math.hypot(px - rig.x, py - rig.y);
    if (d < bestDist) {
      bestDist = d;
      best = rig;
    }
  }
  return best;
}

function attemptCapture() {
  if (gameState !== "playing") return;
  const rig = getNearestRig();
  if (!rig) {
    showBanner("Move closer to an Aperture Rig to capture", "#8ea4b8", 1.2);
    return;
  }
  if (rig.captured) {
    showBanner(`${rig.label} already captured`, "#34d399", 1.2);
    return;
  }

  const irisDiff = Math.abs(rig.iris - rig.targetIris);
  const focusDiff = Math.abs(rig.focus - rig.targetFocus);
  if (irisDiff <= rig.tolerance && focusDiff <= rig.tolerance) {
    rig.captured = true;
    rig.captureAnim = 1.0;
    totalCapturesAllLevels += 1;
    flashAlpha = 0.85;
    lightRemaining = Math.min(level.lightDuration, lightRemaining + 4);
    sound.captureSuccess();
    showBanner(`SHARP SILHOUETTE CAPTURED: ${rig.label} (+4s Light)`, "#34d399", 2.0);
    spawnBurst(rig.x, rig.y, "#34d399", 18);
  } else {
    sound.captureFail();
    showBanner("OUT OF FOCUS! Adjust Iris [Q / E] until ring turns green", "#f43f5e", 1.5);
  }
  updateHUD();
}

function spawnBurst(x, y, color, count = 12) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 50 + Math.random() * 160;
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 40,
      life: 0.4 + Math.random() * 0.4,
      maxLife: 0.8,
      size: 2 + Math.random() * 3,
      color,
    });
  }
}

function endGame(won, reason) {
  gameState = "end";
  sound[won ? "levelClear" : "gameOver"]();
  overlayEnd.classList.remove("hidden");

  if (won) {
    endBadge.textContent = "EXPEDITION COMPLETE";
    endBadge.className = "badge success";
    endTitle.textContent = "ALL SILHOUETTES ARCHIVED";
    endDesc.textContent =
      "You mastered the geothermal basins, balanced friction states, and captured every sharp silhouette before dusk.";
  } else {
    endBadge.textContent = "EXPEDITION FAILED";
    endBadge.className = "badge danger";
    endTitle.textContent = "SIGNAL LOST IN THE BASIN";
    endDesc.textContent = reason;
  }

  endStats.innerHTML = `
    <span>Basin Reached: <strong>${currentLevelIndex + 1} / ${LEVELS.length}</strong></span>
    <span>Total Silhouettes: <strong>${totalCapturesAllLevels} / 7</strong></span>
  `;
}

function completeLevel() {
  sound.levelClear();
  spawnBurst(player.x + PLAYER_W / 2, player.y + PLAYER_H / 2, "#34d399", 28);
  const timeLeft = Math.ceil(lightRemaining);
  const captureCount = rigStates.filter((r) => r.captured).length;
  const completionScore = captureCount * 500 + timeLeft * 15;

  if (currentLevelIndex + 1 < LEVELS.length) {
    gameState = "level_clear";
    levelClearTitle.textContent = `BASIN 0${currentLevelIndex + 1} COMPLETE`;
    levelClearDesc.innerHTML = `
      All <strong>${captureCount}</strong> silhouette(s) captured!<br/>
      <strong>Completion Score:</strong> ${completionScore} pts &nbsp;|&nbsp; <strong>Remaining Time:</strong> ${timeLeft}s
    `;
    overlayLevel.classList.remove("hidden");
  } else {
    endGame(true, "");
  }
}

function updateHUD() {
  const roomNum = currentLevelIndex === 1 ? (player.x < 960 ? 1 : player.x < 1860 ? 2 : 3) : 1;
  hudLevel.textContent = `${currentLevelIndex + 1} / ${LEVELS.length} · R${roomNum}`;
  hudHealth.textContent = gameState === "end" && lightRemaining <= 0 ? "0%" : "100%";

  const capturedCount = rigStates.filter((r) => r.captured).length;
  hudCaptures.textContent = `${capturedCount} / ${rigStates.length}`;
  hudScore.textContent = `${totalCapturesAllLevels * 500}`;

  hudFriction.textContent = zeroFriction ? "ZERO" : "HIGH";
  hudFriction.className = `hud-value ${zeroFriction ? "friction-zero" : "friction-high"}`;

  const pct = Math.max(0, Math.min(100, (lightRemaining / level.lightDuration) * 100));
  hudLightPct.textContent = `${Math.ceil(lightRemaining)}s (${Math.ceil(pct)}%)`;
  hudLightBar.style.width = `${pct}%`;

  const nearest = getNearestRig();
  if (nearest) {
    const err = Math.max(
      Math.abs(nearest.iris - nearest.targetIris),
      Math.abs(nearest.focus - nearest.targetFocus)
    );
    const sharp = err <= nearest.tolerance;
    const partial = !sharp && err <= nearest.tolerance * 2.4;
    const sharpPct = Math.max(0, Math.min(100, Math.round((1 - Math.min(1, err * 2.2)) * 100)));
    hudIris.textContent = `${nearest.label} · ${Math.round(nearest.iris * 100)}% / ${Math.round(nearest.focus * 100)}% (${sharpPct}%)`;
    hudIris.style.color = sharp ? "#34d399" : partial ? "#f59e0b" : "#f43f5e";
  } else {
    hudIris.textContent = "--";
    hudIris.style.color = "#8ea4b8";
  }

  let maxPressure = 0;
  let anyErupting = false;
  let anyWarning = false;
  for (const v of ventStates) {
    const dormantDur = v.cycle - v.warnDur - v.eruptDur;
    const p = v.state === "erupting" ? 100 : Math.min(100, Math.round((v.timer / Math.max(0.1, dormantDur + v.warnDur)) * 100));
    if (p > maxPressure) maxPressure = p;
    if (v.state === "erupting") anyErupting = true;
    if (v.state === "warning") anyWarning = true;
  }
  const hazardText = anyErupting
    ? "ERUPTION"
    : anyWarning
    ? "PRESSURE"
    : lightRemaining <= 20
    ? "LOW LIGHT"
    : "CLEAR";
  hudHazard.textContent = `${maxPressure}% · ${hazardText}`;
  hudHazard.style.color = anyErupting || lightRemaining <= 10 ? "#f43f5e" : anyWarning || lightRemaining <= 20 ? "#f59e0b" : "#34d399";
}

function update(dt) {
  if (gameState !== "playing") return;

  // Light fade & countdown warnings
  lightRemaining -= dt;
  if (lightRemaining <= 20 && !warned20) {
    warned20 = true;
    showBanner("LOW LIGHT WARNING: 20s REMAINING", "#f59e0b", 2.2);
  }
  if (lightRemaining <= 10 && !warned10) {
    warned10 = true;
    showBanner("CRITICAL LIGHT: 10s — CAPTURE SILHOUETTE NOW!", "#f43f5e", 2.5);
  }
  if (lightRemaining <= 0) {
    lightRemaining = 0;
    updateHUD();
    endGame(false, "Available daylight faded to 0% before the basin survey could be completed.");
    return;
  }

  // Iris & Focus Distance adjustment when near a rig
  const nearestRig = getNearestRig();
  if (nearestRig && !nearestRig.captured) {
    let irisDelta = 0;
    let focusDelta = 0;
    if (keys.has("KeyQ") || keys.has("BracketLeft")) irisDelta -= 0.55 * dt;
    if (keys.has("KeyE") || keys.has("BracketRight")) irisDelta += 0.55 * dt;
    if (keys.has("KeyZ") || keys.has("Digit1")) focusDelta -= 0.55 * dt;
    if (keys.has("KeyX") || keys.has("Digit2")) focusDelta += 0.55 * dt;

    if (irisDelta !== 0 || focusDelta !== 0) {
      nearestRig.iris = Math.max(0.05, Math.min(0.95, nearestRig.iris + irisDelta));
      nearestRig.focus = Math.max(0.05, Math.min(0.95, nearestRig.focus + focusDelta));
      const err = Math.max(
        Math.abs(nearestRig.iris - nearestRig.targetIris),
        Math.abs(nearestRig.focus - nearestRig.targetFocus)
      );
      const sharpness = 1 - Math.min(1, err * 3);
      if (Math.random() < 0.25) sound.irisClick(sharpness);
    }
  }

  // Horizontal movement (High-Friction vs Zero-Friction)
  let moveDir = 0;
  if (keys.has("KeyA") || keys.has("ArrowLeft")) moveDir -= 1;
  if (keys.has("KeyD") || keys.has("ArrowRight")) moveDir += 1;
  if (moveDir !== 0) player.facing = moveDir;

  const maxSpeed = zeroFriction ? 430 : 300;
  const accel = zeroFriction ? (player.onGround ? 560 : 420) : (player.onGround ? 2400 : 1400);

  if (moveDir !== 0) {
    player.vx += moveDir * accel * dt;
    if (Math.abs(player.vx) > maxSpeed) {
      player.vx = Math.sign(player.vx) * maxSpeed;
    }
  } else if (!zeroFriction) {
    // High-friction crisp stop
    const decel = player.onGround ? 2600 : 500;
    if (Math.abs(player.vx) <= decel * dt) {
      player.vx = 0;
    } else {
      player.vx -= Math.sign(player.vx) * decel * dt;
    }
  } else {
    // Zero-friction: minimal air/steam drag
    player.vx *= Math.pow(0.985, dt * 60);
  }

  // Jump buffering & coyote time
  if (player.onGround) {
    player.coyoteTimer = 0.1;
  } else {
    player.coyoteTimer = Math.max(0, player.coyoteTimer - dt);
  }
  player.jumpBuffer = Math.max(0, player.jumpBuffer - dt);

  if (player.jumpBuffer > 0 && player.coyoteTimer > 0) {
    player.vy = JUMP_VEL;
    player.onGround = false;
    player.coyoteTimer = 0;
    player.jumpBuffer = 0;
    player.scaleX = 0.82;
    player.scaleY = 1.22;
    sound.jump();
  }

  // Gravity
  player.vy += GRAVITY * dt;
  if (player.vy > 950) player.vy = 950;

  // Move X & resolve horizontal wall/platform collisions
  player.x += player.vx * dt;
  if (player.x < 0) {
    player.x = 0;
    player.vx = 0;
  }
  if (player.x + PLAYER_W > level.worldWidth) {
    player.x = level.worldWidth - PLAYER_W;
    player.vx = 0;
  }
  for (const plat of level.platforms) {
    if (
      player.x + PLAYER_W > plat.x &&
      player.x < plat.x + plat.w &&
      player.y + PLAYER_H > plat.y + 4 &&
      player.y < plat.y + plat.h - 2
    ) {
      if (player.vx > 0) {
        player.x = plat.x - PLAYER_W;
      } else if (player.vx < 0) {
        player.x = plat.x + plat.w;
      }
      player.vx = 0;
    }
  }
  for (const door of doorStates) {
    if (
      !door.open &&
      player.x + PLAYER_W > door.x &&
      player.x < door.x + door.w &&
      player.y + PLAYER_H > door.y &&
      player.y < door.y + door.h
    ) {
      if (player.vx > 0) player.x = door.x - PLAYER_W;
      else if (player.vx < 0) player.x = door.x + door.w;
      player.vx = 0;
    }
  }

  // Move Y & resolve vertical platform/ground collisions
  player.wasOnGround = player.onGround;
  player.y += player.vy * dt;
  player.onGround = false;

  for (const plat of level.platforms) {
    if (
      player.x + PLAYER_W > plat.x + 2 &&
      player.x < plat.x + plat.w - 2 &&
      player.y + PLAYER_H > plat.y &&
      player.y < plat.y + plat.h
    ) {
      if (player.vy >= 0) {
        player.y = plat.y - PLAYER_H;
        player.vy = 0;
        player.onGround = true;
      } else if (player.vy < 0) {
        player.y = plat.y + plat.h;
        player.vy = 0;
      }
    }
  }

  // Smooth landing squash & stretch animation
  if (player.onGround && !player.wasOnGround) {
    player.scaleX = 1.28;
    player.scaleY = 0.74;
    spawnBurst(player.x + PLAYER_W / 2, player.y + PLAYER_H, "#9e7b56", 5);
  }
  player.scaleX += (1 - player.scaleX) * Math.min(1, dt * 14);
  player.scaleY += (1 - player.scaleY) * Math.min(1, dt * 14);
  if (player.onGround && Math.abs(player.vx) > 20) {
    player.runCycle += dt * 12;
  } else {
    player.runCycle = 0;
  }

  // Fall into boiling caldera
  if (player.y > VIEW_H + 40) {
    endGame(false, "You slipped into the boiling caldera below the basin shelves.");
    return;
  }

  // Mechanical Room Switches (Doors & Friction Relays)
  for (const sw of switchStates) {
    if (sw.cooldown > 0) sw.cooldown = Math.max(0, sw.cooldown - dt);
    const touching =
      player.x + PLAYER_W > sw.x &&
      player.x < sw.x + sw.w &&
      player.y + PLAYER_H >= sw.y &&
      player.y <= sw.y + sw.h + 6;

    if (touching && sw.type === "friction" && sw.cooldown <= 0) {
      sw.cooldown = 1.1;
      sw.active = !sw.active;
      toggleFriction();
      spawnBurst(sw.x + sw.w / 2, sw.y, zeroFriction ? "#38bdf8" : "#f59e0b", 12);
    } else if (touching && !sw.active && sw.type !== "friction") {
      sw.active = true;
      const door = doorStates.find((d) => d.id === sw.doorId);
      if (door) door.open = true;
      sound.captureSuccess();
      showBanner(`${sw.label} OPENED`, "#38bdf8", 1.8);
      spawnBurst(sw.x + sw.w / 2, sw.y, "#38bdf8", 12);
    }
  }

  // Update Eruption Pressure Cycles
  for (const v of ventStates) {
    v.timer = (v.timer + dt) % v.cycle;
    const dormantDur = v.cycle - v.warnDur - v.eruptDur;
    if (v.timer < dormantDur) {
      v.state = "dormant";
      v.wasErupting = false;
    } else if (v.timer < dormantDur + v.warnDur) {
      v.state = "warning";
      v.wasErupting = false;
      if (Math.random() < 0.35) {
        particles.push({
          x: v.x + Math.random() * v.w,
          y: v.y - 4,
          vx: (Math.random() - 0.5) * 30,
          vy: -70 - Math.random() * 60,
          life: 0.35,
          maxLife: 0.35,
          size: 3 + Math.random() * 3,
          color: "#f59e0b",
        });
      }
    } else {
      v.state = "erupting";
      if (!v.wasErupting) {
        v.wasErupting = true;
        sound.eruption();
      }
      if (Math.random() < 0.8) {
        particles.push({
          x: v.x + 6 + Math.random() * (v.w - 12),
          y: v.y - 6,
          vx: (Math.random() - 0.5) * 40,
          vy: -260 - Math.random() * 140,
          life: 0.45,
          maxLife: 0.45,
          size: 5 + Math.random() * 5,
          color: "#e0f2fe",
        });
      }

      // Check player collision with erupting plume
      const plumeX = v.x + 6;
      const plumeW = v.w - 12;
      const plumeY = v.y - v.plumeHeight;
      if (
        player.x + PLAYER_W > plumeX &&
        player.x < plumeX + plumeW &&
        player.y + PLAYER_H > plumeY &&
        player.y < v.y
      ) {
        endGame(false, "Caught in a superheated geothermal eruption plume.");
        return;
      }
    }
  }

  // Zero-friction trail particles
  if (zeroFriction && Math.abs(player.vx) > 90 && Math.random() < 0.45) {
    particles.push({
      x: player.x + PLAYER_W / 2,
      y: player.y + PLAYER_H - 4,
      vx: -player.vx * 0.2,
      vy: -15 - Math.random() * 20,
      life: 0.28,
      maxLife: 0.28,
      size: 2.5,
      color: "#38bdf8",
    });
  }

  // Update particles
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
    if (p.life <= 0) particles.splice(i, 1);
  }

  // Update rig animations
  for (const rig of rigStates) {
    if (rig.captureAnim > 0) rig.captureAnim = Math.max(0, rig.captureAnim - dt * 2);
  }

  // Check Exit Portal
  const ex = level.exit;
  const allCaptured = rigStates.every((r) => r.captured);
  if (
    allCaptured &&
    player.x + PLAYER_W > ex.x &&
    player.x < ex.x + ex.w &&
    player.y + PLAYER_H > ex.y &&
    player.y < ex.y + ex.h
  ) {
    completeLevel();
    return;
  }

  // Camera follow
  const targetCamX = Math.max(0, Math.min(level.worldWidth - VIEW_W, player.x - VIEW_W * 0.38));
  cameraX += (targetCamX - cameraX) * Math.min(1, dt * 8);

  if (flashAlpha > 0) flashAlpha = Math.max(0, flashAlpha - dt * 2.4);
  if (statusBanner.timer > 0) statusBanner.timer = Math.max(0, statusBanner.timer - dt);

  updateHUD();
}

function drawSilhouetteShape(cx, cy, type, color, blurPx) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color;
  if (blurPx > 0.5) {
    ctx.filter = `blur(${blurPx.toFixed(1)}px)`;
  }

  ctx.beginPath();
  if (type === "spire") {
    ctx.moveTo(0, -18);
    ctx.lineTo(10, 14);
    ctx.lineTo(-10, 14);
  } else if (type === "heron") {
    ctx.moveTo(-10, 14);
    ctx.lineTo(-4, -2);
    ctx.lineTo(4, -16);
    ctx.lineTo(13, -14);
    ctx.lineTo(3, -8);
    ctx.lineTo(7, 14);
  } else if (type === "crown") {
    ctx.moveTo(-12, 12);
    ctx.lineTo(-12, -8);
    ctx.lineTo(-4, 2);
    ctx.lineTo(0, -14);
    ctx.lineTo(4, 2);
    ctx.lineTo(12, -8);
    ctx.lineTo(12, 12);
  } else if (type === "arch") {
    ctx.arc(0, 8, 13, Math.PI, 0, false);
    ctx.lineTo(8, 8);
    ctx.arc(0, 8, 7, 0, Math.PI, true);
  } else if (type === "stag") {
    ctx.moveTo(-9, 14);
    ctx.lineTo(-7, -4);
    ctx.lineTo(-13, -16);
    ctx.lineTo(-5, -8);
    ctx.lineTo(5, -8);
    ctx.lineTo(13, -16);
    ctx.lineTo(7, -4);
    ctx.lineTo(9, 14);
  } else {
    // prism
    ctx.moveTo(0, -17);
    ctx.lineTo(13, 0);
    ctx.lineTo(0, 15);
    ctx.lineTo(-13, 0);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function render() {
  if (!level) return;

  const lightRatio = Math.max(0.12, lightRemaining / level.lightDuration);

  // Sky gradient reacting to fading available light & level theme
  const isCaldera = level.theme === "caldera";
  const skyGrad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  skyGrad.addColorStop(0, isCaldera ? "rgba(26, 12, 24, 1)" : "rgba(18, 32, 48, 1)");
  skyGrad.addColorStop(
    0.65,
    isCaldera
      ? `rgba(${Math.round(58 * lightRatio)}, ${Math.round(22 * lightRatio)}, ${Math.round(36 * lightRatio)}, 1)`
      : `rgba(${Math.round(35 * lightRatio)}, ${Math.round(48 * lightRatio)}, ${Math.round(62 * lightRatio)}, 1)`
  );
  skyGrad.addColorStop(1, "#090d12");
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Distant sun/geothermal glow
  ctx.save();
  ctx.globalAlpha = 0.25 * lightRatio;
  ctx.fillStyle = "#f59e0b";
  ctx.beginPath();
  ctx.arc(VIEW_W * 0.78, 130, 85, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(-cameraX, 0);

  // Boiling caldera floor glow
  const calderaGrad = ctx.createLinearGradient(0, VIEW_H - 40, 0, VIEW_H);
  calderaGrad.addColorStop(0, "rgba(244, 63, 94, 0)");
  calderaGrad.addColorStop(1, "rgba(244, 63, 94, 0.35)");
  ctx.fillStyle = calderaGrad;
  ctx.fillRect(cameraX, VIEW_H - 40, VIEW_W, 40);

  // Platforms
  for (const plat of level.platforms) {
    ctx.fillStyle = "#1c2633";
    ctx.fillRect(plat.x, plat.y, plat.w, plat.h);

    // Top surface indicates friction state
    ctx.fillStyle = zeroFriction ? "#38bdf8" : "#f59e0b";
    ctx.fillRect(plat.x, plat.y, plat.w, 4);

    // High-friction grip treads for clear visual feedback
    if (!zeroFriction) {
      ctx.fillStyle = "rgba(11, 15, 20, 0.55)";
      for (let tx = plat.x + 8; tx < plat.x + plat.w - 6; tx += 14) {
        ctx.fillRect(tx, plat.y, 5, 3);
      }
    }
  }

  // Mechanical Switches & Bulkhead Doors
  for (const sw of switchStates) {
    if (sw.type === "friction") {
      ctx.fillStyle = zeroFriction ? "#38bdf8" : "#f59e0b";
    } else {
      ctx.fillStyle = sw.active ? "#34d399" : "#f59e0b";
    }
    ctx.fillRect(sw.x, sw.y, sw.w, sw.h);
  }
  for (const door of doorStates) {
    if (!door.open) {
      ctx.fillStyle = "#334155";
      ctx.fillRect(door.x, door.y, door.w, door.h);
      ctx.strokeStyle = "#f43f5e";
      ctx.lineWidth = 2;
      ctx.strokeRect(door.x, door.y, door.w, door.h);
    }
  }

  // Geothermal Vents, Pressure Meters & Eruption Plumes
  for (const v of ventStates) {
    // Vent nozzle
    ctx.fillStyle = v.state === "warning" ? "#f59e0b" : v.state === "erupting" ? "#f43f5e" : "#334155";
    ctx.fillRect(v.x, v.y - 10, v.w, 10);

    // Per-vent pressure meter bar
    const dormantDur = v.cycle - v.warnDur - v.eruptDur;
    const pressureRatio =
      v.state === "erupting"
        ? 1
        : Math.min(1, v.timer / Math.max(0.1, dormantDur + v.warnDur));
    const barW = v.w;
    ctx.fillStyle = "rgba(11, 15, 20, 0.85)";
    ctx.fillRect(v.x, v.y + 4, barW, 5);
    ctx.fillStyle =
      v.state === "erupting" ? "#f43f5e" : v.state === "warning" ? "#f59e0b" : "#38bdf8";
    ctx.fillRect(v.x, v.y + 4, barW * pressureRatio, 5);

    // Warning indicator above vent
    if (v.state === "warning") {
      ctx.fillStyle = "#f59e0b";
      ctx.font = "bold 12px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("⚠ PRESSURE", v.x + v.w / 2, v.y - 18);
    }

    if (v.state === "erupting") {
      const plumeGrad = ctx.createLinearGradient(v.x, v.y, v.x, v.y - v.plumeHeight);
      plumeGrad.addColorStop(0, "rgba(224, 242, 254, 0.85)");
      plumeGrad.addColorStop(1, "rgba(56, 189, 248, 0.1)");
      ctx.fillStyle = plumeGrad;
      ctx.fillRect(v.x + 6, v.y - v.plumeHeight, v.w - 12, v.plumeHeight);
    }
  }

  // Environmental Objects & Cast Shadows for each Aperture Rig
  for (const rig of rigStates) {
    const objX = rig.x + 56;
    const objY = rig.y + 32;
    const shadowSkew = 0.65 + (1 - lightRatio) * 0.55;

    // Cast shadow on the ground/backdrop
    ctx.save();
    ctx.translate(objX + 18, objY + 12);
    ctx.transform(1, 0, shadowSkew, 0.38, 0, 0);
    drawSilhouetteShape(
      0,
      0,
      rig.silhouette,
      `rgba(8, 12, 18, ${0.45 * lightRatio + 0.2})`,
      0
    );
    ctx.restore();

    // Physical environmental object casting the shadow
    drawSilhouetteShape(
      objX,
      objY,
      rig.silhouette,
      rig.captured ? "#34d399" : "#4b3b34",
      0
    );
  }

  // Aperture Rigs
  const nearestRig = getNearestRig();
  for (const rig of rigStates) {
    const isNear = nearestRig && nearestRig.id === rig.id;
    const err = Math.max(
      Math.abs(rig.iris - rig.targetIris),
      Math.abs(rig.focus - rig.targetFocus)
    );
    const sharp = err <= rig.tolerance;
    const partial = !sharp && err <= rig.tolerance * 2.4;
    const sharpnessPct = Math.max(0, Math.min(100, Math.round((1 - Math.min(1, err * 2.2)) * 100)));
    const stateColor = rig.captured || sharp ? "#34d399" : partial ? "#f59e0b" : "#f43f5e";

    // Tripod & lens housing
    ctx.strokeStyle = rig.captured ? "#34d399" : isNear ? "#38bdf8" : "#64748b";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(rig.x - 14, rig.y + 45);
    ctx.lineTo(rig.x, rig.y + 10);
    ctx.lineTo(rig.x + 14, rig.y + 45);
    ctx.stroke();

    // Outer mechanical bezel
    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.arc(rig.x, rig.y, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Aperture size indicator arc
    ctx.strokeStyle = rig.captured ? "#34d399" : sharp ? "#34d399" : "#f59e0b";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(rig.x, rig.y, 27, -Math.PI / 2, -Math.PI / 2 + rig.iris * Math.PI * 2);
    ctx.stroke();

    // Silhouette inside viewfinder (clipped to current iris opening)
    const openRadius = 4 + rig.iris * 16;
    ctx.save();
    ctx.beginPath();
    ctx.arc(rig.x, rig.y, openRadius, 0, Math.PI * 2);
    ctx.clip();
    const blurAmt = rig.captured ? 0 : Math.min(8, err * 24);
    drawSilhouetteShape(rig.x, rig.y, rig.silhouette, rig.captured ? "#34d399" : "#e2e8f0", blurAmt);
    ctx.restore();

    // Animated circular iris shutter blades (open/close with rig.iris)
    ctx.save();
    ctx.translate(rig.x, rig.y);
    ctx.rotate(rig.iris * Math.PI * 1.5);
    ctx.strokeStyle = rig.captured ? "#34d399" : sharp ? "#34d399" : "#f59e0b";
    ctx.lineWidth = 2.2;
    const bladeCount = 8;
    for (let i = 0; i < bladeCount; i++) {
      ctx.rotate((Math.PI * 2) / bladeCount);
      ctx.beginPath();
      ctx.moveTo(openRadius * 0.75, -18);
      ctx.lineTo(openRadius * 0.95, 10);
      ctx.stroke();
    }
    ctx.restore();

    // Visual sharpness meter & 3-tier focus feedback when near
    if (isNear && !rig.captured) {
      const meterW = 110;
      const meterX = rig.x - meterW / 2;
      const meterY = rig.y - 52;
      ctx.fillStyle = "rgba(11, 15, 20, 0.85)";
      ctx.fillRect(meterX, meterY, meterW, 7);
      ctx.fillStyle = stateColor;
      ctx.fillRect(meterX, meterY, (meterW * sharpnessPct) / 100, 7);
      ctx.strokeStyle = "rgba(255,255,255,0.2)";
      ctx.lineWidth = 1;
      ctx.strokeRect(meterX, meterY, meterW, 7);

      const statusLabel = sharp
        ? "PERFECTLY SHARP — [C] CAPTURE"
        : partial
        ? "PARTIALLY FOCUSED — [Q/E] Iris [Z/X] Focus"
        : "BLURRED — [Q/E] Iris [Z/X] Focus";
      ctx.fillStyle = stateColor;
      ctx.font = "bold 11px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(statusLabel, rig.x, rig.y - 58);
    }
  }

  // Extraction Portal
  const ex = level.exit;
  const allCaptured = rigStates.every((r) => r.captured);
  ctx.fillStyle = allCaptured ? "rgba(52, 211, 153, 0.25)" : "rgba(100, 116, 139, 0.15)";
  ctx.strokeStyle = allCaptured ? "#34d399" : "#64748b";
  ctx.lineWidth = 2.5;
  ctx.fillRect(ex.x, ex.y, ex.w, ex.h);
  ctx.strokeRect(ex.x, ex.y, ex.w, ex.h);
  ctx.fillStyle = allCaptured ? "#34d399" : "#94a3b8";
  ctx.font = "bold 11px Segoe UI, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(allCaptured ? "EXTRACT" : "LOCKED", ex.x + ex.w / 2, ex.y - 8);

  // Particles
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Player with smooth squash/stretch landing & run bob
  ctx.save();
  const footX = player.x + PLAYER_W / 2;
  const footY = player.y + PLAYER_H;
  const bob = player.onGround ? Math.abs(Math.sin(player.runCycle)) * 2 : 0;
  ctx.translate(footX, footY - bob);
  ctx.scale(player.scaleX, player.scaleY);
  ctx.fillStyle = zeroFriction ? "#38bdf8" : "#f59e0b";
  ctx.fillRect(-PLAYER_W / 2, -PLAYER_H, PLAYER_W, PLAYER_H);
  // Visor
  ctx.fillStyle = "#0b0f14";
  const visorOffset = player.facing > 0 ? 2 : -12;
  ctx.fillRect(visorOffset, -PLAYER_H + 8, 10, 6);
  ctx.restore();

  ctx.restore();

  // Atmospheric twilight vignette as light fades
  if (lightRatio < 0.55) {
    const darkness = Math.min(0.65, (0.55 - lightRatio) * 1.3);
    const vig = ctx.createRadialGradient(
      VIEW_W / 2,
      VIEW_H / 2,
      VIEW_W * 0.25,
      VIEW_W / 2,
      VIEW_H / 2,
      VIEW_W * 0.72
    );
    vig.addColorStop(0, `rgba(6, 9, 14, ${darkness * 0.35})`);
    vig.addColorStop(1, `rgba(6, 9, 14, ${darkness})`);
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }

  // Camera shutter flash
  if (flashAlpha > 0) {
    ctx.fillStyle = `rgba(255, 255, 255, ${flashAlpha})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }

  // On-canvas room friction indicator pill
  ctx.save();
  ctx.fillStyle = "rgba(11, 15, 20, 0.78)";
  ctx.strokeStyle = zeroFriction ? "#38bdf8" : "#f59e0b";
  ctx.lineWidth = 1.5;
  ctx.fillRect(16, 16, 210, 28);
  ctx.strokeRect(16, 16, 210, 28);
  ctx.fillStyle = zeroFriction ? "#38bdf8" : "#f59e0b";
  ctx.font = "bold 11px Segoe UI, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(
    zeroFriction ? "ROOM: ZERO-FRICTION (GLIDE)" : "ROOM: HIGH-FRICTION (GRIP)",
    26,
    34
  );
  ctx.restore();

  // Status Banner
  if (statusBanner.timer > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, statusBanner.timer * 1.5);
    ctx.fillStyle = "rgba(11, 15, 20, 0.85)";
    ctx.fillRect(VIEW_W / 2 - 230, 18, 460, 34);
    ctx.strokeStyle = statusBanner.color;
    ctx.strokeRect(VIEW_W / 2 - 230, 18, 460, 34);
    ctx.fillStyle = statusBanner.color;
    ctx.font = "bold 13px Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(statusBanner.text, VIEW_W / 2, 40);
    ctx.restore();
  }
}

function loop(timestamp) {
  const dt = Math.min(0.05, (timestamp - lastTime) / 1000 || 0);
  lastTime = timestamp;

  update(dt);
  render();
  requestAnimationFrame(loop);
}

// Event Listeners
window.addEventListener("keydown", (e) => {
  keys.add(e.code);

  if (e.code === "Space" || e.code === "KeyW" || e.code === "ArrowUp") {
    if (gameState === "playing") {
      e.preventDefault();
      player.jumpBuffer = 0.12;
    }
  }
  if (e.code === "KeyF" || e.code === "ShiftLeft" || e.code === "ShiftRight") {
    toggleFriction();
  }
  if (e.code === "KeyC" || e.code === "Enter") {
    attemptCapture();
  }
  if (e.code === "KeyR" && gameState === "playing") {
    loadLevel(currentLevelIndex);
  }
});

window.addEventListener("keyup", (e) => {
  keys.delete(e.code);
});

btnStart.addEventListener("click", () => {
  totalCapturesAllLevels = 0;
  sound.ensureContext();
  loadLevel(0);
});

btnNextLevel.addEventListener("click", () => {
  loadLevel(currentLevelIndex + 1);
});

btnRetry.addEventListener("click", () => {
  totalCapturesAllLevels = 0;
  loadLevel(0);
});

btnRestart.addEventListener("click", () => {
  if (gameState === "playing") loadLevel(currentLevelIndex);
});

btnMute.addEventListener("click", () => {
  const muted = sound.toggleMute();
  btnMute.textContent = muted ? "SFX: OFF" : "SFX: ON";
});

requestAnimationFrame(loop);
