// ============================================================================
// CÁ CỦA TAO! — 3D Isometric Tilting Iceberg Prototype
// Core Rule (Kiểu A — 1 nút thông minh):
//   - Đang ôm cá  -> SPACE / Click để TUNG CÁ lên trời
//   - Rảnh tay    -> SPACE / Click để VỖ CÁNH TÁT địch
// ============================================================================

const CONFIG = {
  // Iceberg
  ICE_BASE_RADIUS: 5.4,
  ICE_MIN_SCALE: 0.78,
  ICE_THICKNESS: 1.05,
  TILT_TORQUE: 0.24,
  TILT_SPRING: 4.8,
  TILT_DAMPING: 2.8,
  TILT_MAX: 0.36,
  SLIDE_GRAVITY: 13.5,

  // Player
  PLAYER_ACCEL_HOLD: 26,
  PLAYER_ACCEL_FREE: 34,
  PLAYER_MAX_SPEED_HOLD: 5.0,
  PLAYER_MAX_SPEED_FREE: 6.4,
  PLAYER_FRICTION: 0.04, // slippery ice!
  SLAP_RANGE: 2.35,
  SLAP_COOLDOWN: 0.24,

  // Fish
  FISH_TOSS_VY: 11.4,
  FISH_GRAVITY: 11.2,
  FISH_CATCH_RADIUS: 1.15,
  FISH_LOOSE_SLIDE: 16.5,

  // Enemies
  PENGUIN_WEIGHT: 0.95,
  SEAL_WEIGHT: 3.8,
  PLAYER_WEIGHT: 1.15,
};

// ============ DOM REFS ============
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreVal = document.getElementById('scoreVal');
const bestVal = document.getElementById('bestVal');
const comboPill = document.getElementById('comboPill');
const comboVal = document.getElementById('comboVal');
const actionBanner = document.getElementById('actionBanner');
const actionIcon = document.getElementById('actionIcon');
const actionTitle = document.getElementById('actionTitle');
const actionSub = document.getElementById('actionSub');
const tiltDot = document.getElementById('tiltDot');
const warningBanner = document.getElementById('warningBanner');
const soundBtn = document.getElementById('soundBtn');
const restartBtn = document.getElementById('restartBtn');
const startOverlay = document.getElementById('startOverlay');
const gameOverOverlay = document.getElementById('gameOverOverlay');
const playBtn = document.getElementById('playBtn');
const retryBtn = document.getElementById('retryBtn');
const goBadge = document.getElementById('goBadge');
const goTitle = document.getElementById('goTitle');
const goReason = document.getElementById('goReason');
const goScore = document.getElementById('goScore');
const goBest = document.getElementById('goBest');
const goKOs = document.getElementById('goKOs');

// ============ PROCEDURAL WEB AUDIO SFX ============
const SFX = (() => {
  let audioCtx = null;
  let muted = false;

  function ensure() {
    if (muted) return null;
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function tone(freqStart, freqEnd, dur, type = 'sine', gain = 0.16) {
    const c = ensure();
    if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), now + dur);
    g.gain.setValueAtTime(gain, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(g);
    g.connect(c.destination);
    osc.start(now);
    osc.stop(now + dur);
  }

  function noise(dur, gain = 0.14, filterFreq = 900) {
    const c = ensure();
    if (!c) return;
    const now = c.currentTime;
    const bufSize = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, bufSize, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / bufSize);
    const src = c.createBufferSource();
    src.buffer = buf;
    const flt = c.createBiquadFilter();
    flt.type = 'bandpass';
    flt.frequency.value = filterFreq;
    const g = c.createGain();
    g.gain.setValueAtTime(gain, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(flt);
    flt.connect(g);
    g.connect(c.destination);
    src.start(now);
  }

  return {
    toggleMute() {
      muted = !muted;
      soundBtn.textContent = muted ? '🔇' : '🔊';
    },
    toss() { tone(320, 760, 0.16, 'triangle', 0.16); },
    catchFish(combo) {
      const base = 480 + Math.min(combo, 5) * 70;
      tone(base, base * 1.35, 0.12, 'sine', 0.15);
      setTimeout(() => tone(base * 1.35, base * 1.65, 0.14, 'triangle', 0.12), 55);
    },
    slap() {
      noise(0.11, 0.22, 1400);
      tone(220, 95, 0.09, 'square', 0.12);
    },
    whiff() { noise(0.07, 0.08, 700); },
    heavyThud() {
      tone(130, 52, 0.18, 'triangle', 0.22);
      noise(0.1, 0.15, 420);
    },
    splash() { noise(0.26, 0.18, 650); },
    flop() { tone(240, 170, 0.07, 'sine', 0.09); },
    screech() {
      tone(1250, 920, 0.18, 'sawtooth', 0.09);
      setTimeout(() => tone(1350, 880, 0.22, 'sawtooth', 0.08), 160);
    },
    bump() { tone(190, 80, 0.18, 'sawtooth', 0.15); },
    lose() {
      tone(360, 140, 0.35, 'sawtooth', 0.16);
      setTimeout(() => noise(0.35, 0.2, 500), 80);
    },
  };
})();

// ============ VIEWPORT & 3D MATH ============
let W = window.innerWidth;
let H = window.innerHeight;
let dpr = 1;

function resize() {
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  W = window.innerWidth;
  H = window.innerHeight;
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
resize();
window.addEventListener('resize', resize);

function sub3(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
function cross3(a, b) { return [a[1]*b[2] - a[2]*b[1], a[2]*b[0] - a[0]*b[2], a[0]*b[1] - a[1]*b[0]]; }
function dot3(a, b) { return a[0]*b[0] + a[1]*b[1] + a[2]*b[2]; }
function norm3(a) {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0]/l, a[1]/l, a[2]/l];
}

const SUN = norm3([0.45, 0.88, 0.42]);

function makeCamera(pos, target, fov = 44) {
  const fwd = norm3(sub3(target, pos));
  const right = norm3(cross3(fwd, [0, 1, 0]));
  const up = cross3(right, fwd);
  const f = (Math.min(W, H * 1.35) * 0.54) / Math.tan((fov * Math.PI) / 360);
  return { pos, fwd, right, up, f };
}

function project(cam, p) {
  const r = sub3(p, cam.pos);
  const z = dot3(r, cam.fwd);
  if (z < 0.3) return null;
  const x = dot3(r, cam.right);
  const y = dot3(r, cam.up);
  const scale = cam.f / z;
  return {
    sx: W * 0.5 + x * scale,
    sy: H * 0.52 - y * scale,
    z,
    scale,
  };
}

// Convert screen (mx, my) into approximate iceberg local (x, z) for mouse aiming
function screenToIcePlane(cam, mx, my) {
  const nx = (mx - W * 0.5) / cam.f;
  const ny = -(my - H * 0.52) / cam.f;
  const rayDir = norm3([
    cam.fwd[0] + cam.right[0] * nx + cam.up[0] * ny,
    cam.fwd[1] + cam.right[1] * nx + cam.up[1] * ny,
    cam.fwd[2] + cam.right[2] * nx + cam.up[2] * ny,
  ]);
  if (Math.abs(rayDir[1]) < 0.001) return { x: 0, z: 0 };
  const t = -cam.pos[1] / rayDir[1];
  return {
    x: cam.pos[0] + rayDir[0] * t,
    z: cam.pos[2] + rayDir[2] * t,
  };
}

function shadeRGB(rgb, k) {
  return `rgb(${Math.max(0, Math.min(255, Math.round(rgb[0] * k)))},${Math.max(0, Math.min(255, Math.round(rgb[1] * k)))},${Math.max(0, Math.min(255, Math.round(rgb[2] * k)))})`;
}

// ============ NATURAL POLYGONAL ICEBERG GEOMETRY ============
const ICE_N = 12;
const ICE_RADII = [
  1.06, 0.94, 1.08, 0.91, 1.02, 1.10,
  0.93, 1.05, 0.90, 1.07, 0.96, 1.00,
];

function getIceRadiusAtAngle(theta, scale = 1) {
  let a = theta % (Math.PI * 2);
  if (a < 0) a += Math.PI * 2;
  const step = (Math.PI * 2) / ICE_N;
  const idx = Math.floor(a / step);
  const next = (idx + 1) % ICE_N;
  const frac = (a - idx * step) / step;
  const r = ICE_RADII[idx] * (1 - frac) + ICE_RADII[next] * frac;
  return r * CONFIG.ICE_BASE_RADIUS * scale;
}

function isOnIce(x, z, scale = 1, margin = 0) {
  const dist = Math.hypot(x, z);
  const maxR = getIceRadiusAtAngle(Math.atan2(z, x), scale) + margin;
  return dist <= maxR;
}

// 2-axis iceberg transform: local (lx, ly, lz) -> tilted world (wx, wy, wz)
function iceToWorld(lx, ly, lz, rx, rz) {
  // 1. Rotate around Z (roll)
  const cz = Math.cos(rz), sz = Math.sin(rz);
  const x1 = lx * cz - ly * sz;
  const y1 = lx * sz + ly * cz;
  const z1 = lz;
  // 2. Rotate around X (pitch)
  const cx = Math.cos(rx), sx = Math.sin(rx);
  return [
    x1,
    y1 * cx - z1 * sx,
    y1 * sx + z1 * cx,
  ];
}

// ============ GAME STATE ============
let state = 'start'; // 'start' | 'playing' | 'gameover'
let time = 0;
let score = 0;
let best = 0;
try { best = Number(localStorage.getItem('penguin_fish_best') || 0); } catch (_) {}
let totalKOs = 0;
let juggleKOs = 0;
let juggleCombo = 0;
let shake = 0;
let hitstop = 0;

let iceScale = 1.0;
let tiltX = 0, tiltZ = 0;
let tiltVelX = 0, tiltVelZ = 0;

const player = {
  x: 0, z: 0.4,
  vx: 0, vz: 0,
  y: 0, vy: 0,
  facingAngle: Math.PI * 0.5,
  slapTimer: 0,
  slapCooldown: 0,
  slapAngle: 0,
  stunTimer: 0,
  pickupCooldown: 0,
  waddlePhase: 0,
  falling: false,
  fallRot: 0,
};

const fish = {
  state: 'held', // 'held' | 'airborne' | 'loose' | 'stolen' | 'lost'
  x: 0, y: 0.7, z: 0.4,
  vx: 0, vy: 0, vz: 0,
  rot: 0,
  flopTimer: 0,
  thief: null,
};

let enemies = [];
let seagull = null;
let seagullCooldown = 11;
let spawnTimer = 1.1;
let particles = [];
let popups = [];
let snow = Array.from({ length: 42 }, () => ({
  x: Math.random() * 1400,
  y: Math.random() * 900,
  r: 1.2 + Math.random() * 2.2,
  vy: 26 + Math.random() * 34,
  vx: -10 - Math.random() * 18,
}));

const keys = {};
let mousePos = { x: W * 0.5, y: H * 0.5 };
let currentCam = makeCamera([0, 11.2, 13.8], [0, -0.4, 0.4], 44);

bestVal.textContent = String(best);

function resetGame(autoPlay = true) {
  state = autoPlay ? 'playing' : 'start';
  score = 0;
  totalKOs = 0;
  juggleKOs = 0;
  juggleCombo = 0;
  shake = 0;
  hitstop = 0;

  iceScale = 1.0;
  tiltX = 0; tiltZ = 0;
  tiltVelX = 0; tiltVelZ = 0;

  player.x = 0; player.z = 0.3;
  player.vx = 0; player.vz = 0;
  player.y = 0; player.vy = 0;
  player.facingAngle = Math.PI * 0.5;
  player.slapTimer = 0;
  player.slapCooldown = 0;
  player.stunTimer = 0;
  player.pickupCooldown = 0;
  player.falling = false;
  player.fallRot = 0;

  fish.state = 'held';
  fish.x = 0; fish.y = 0.7; fish.z = 0.3;
  fish.vx = 0; fish.vy = 0; fish.vz = 0;
  fish.rot = 0;
  fish.thief = null;

  enemies = [];
  seagull = null;
  seagullCooldown = 11.5;
  spawnTimer = 0.9;
  particles = [];
  popups = [];

  scoreVal.textContent = '0';
  comboPill.classList.add('hidden');
  warningBanner.classList.add('hidden');
  startOverlay.classList.toggle('hidden', autoPlay);
  gameOverOverlay.classList.add('hidden');
  updateActionBanner();
}

function addScore(pts) {
  score += pts;
  scoreVal.textContent = String(score);
  if (score > best) {
    best = score;
    bestVal.textContent = String(best);
    try { localStorage.setItem('penguin_fish_best', String(best)); } catch (_) {}
  }
}

function addPopup(lx, ly, lz, text, color = '#fbbf24') {
  popups.push({ lx, ly, lz, text, color, life: 0.95, maxLife: 0.95 });
}

function addSplash(wx, wy, wz, count = 12, color = '#e0f2fe') {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 1.4 + Math.random() * 3.4;
    particles.push({
      x: wx, y: wy, z: wz,
      vx: Math.cos(a) * sp,
      vy: 2.5 + Math.random() * 4.5,
      vz: Math.sin(a) * sp,
      r: 0.1 + Math.random() * 0.14,
      life: 0.5 + Math.random() * 0.3,
      color,
    });
  }
}

function triggerGameOver(badgeText, titleText, reasonText) {
  if (state === 'gameover') return;
  state = 'gameover';
  SFX.lose();
  shake = 14;
  warningBanner.classList.add('hidden');
  goBadge.textContent = badgeText;
  goTitle.textContent = titleText;
  goReason.textContent = reasonText;
  goScore.textContent = String(score);
  goBest.textContent = String(best);
  goKOs.textContent = String(totalKOs);
  gameOverOverlay.classList.remove('hidden');
}

function updateActionBanner() {
  if (fish.state === 'held') {
    actionBanner.className = 'action-banner holding';
    actionIcon.textContent = '🐟';
    actionTitle.textContent = 'ĐANG ÔM CÁ — KHÔNG ĐÁNH ĐƯỢC!';
    actionSub.textContent = 'Bấm SPACE hoặc CLICK để TUNG CÁ lên trời';
  } else if (fish.state === 'airborne') {
    actionBanner.className = 'action-banner free';
    actionIcon.textContent = '💥';
    actionTitle.textContent = 'RẢNH TAY — TÁT NGAY & NHỚ HỨNG CÁ!';
    actionSub.textContent = 'Bấm SPACE hoặc CLICK để VỖ CÁNH TÁT địch';
  } else {
    actionBanner.className = 'action-banner loose';
    actionIcon.textContent = '🚨';
    actionTitle.textContent = fish.state === 'stolen' ? 'CÁ BỊ CƯỚP! TÁT NGAY THẰNG TRỘM!' : 'CÁ ĐANG TRƯỢT! CHẠY LẠI CHỤP GẤP!';
    actionSub.textContent = 'Chạy lại gần để vớt cá hoặc tát lũ cướp';
  }
}

// ============ CORE 1-BUTTON ACTION (KIỂU A) ============
function handleSmartAction(aimWorld = null) {
  if (state === 'start') {
    resetGame(true);
    return;
  }
  if (state === 'gameover') {
    resetGame(true);
    return;
  }
  if (player.falling || player.stunTimer > 0) return;

  // Optionally face mouse cursor if clicked
  if (aimWorld) {
    const dx = aimWorld.x - player.x;
    const dz = aimWorld.z - player.z;
    if (Math.hypot(dx, dz) > 0.25) {
      player.facingAngle = Math.atan2(dz, dx);
    }
  }

  // CASE 1: Holding fish -> TOSS IT HIGH INTO THE SKY!
  if (fish.state === 'held') {
    fish.state = 'airborne';
    fish.x = player.x;
    fish.z = player.z;
    fish.y = 1.05;

    // Lead slightly toward center/safe zone + a touch of player velocity so tosses feel awesome
    const toCenterX = -player.x * 0.28;
    const toCenterZ = -player.z * 0.28;
    fish.vx = player.vx * 0.25 + toCenterX;
    fish.vz = player.vz * 0.25 + toCenterZ;
    fish.vy = CONFIG.FISH_TOSS_VY;
    player.pickupCooldown = 0.35;
    juggleKOs = 0;

    SFX.toss();
    addPopup(player.x, 1.8, player.z, 'TUNG CÁ!', '#38bdf8');
    updateActionBanner();
    return;
  }

  // CASE 2: Free hands -> FLIPPER SLAP!
  if (player.slapCooldown > 0) return;

  // Smart auto-assist: if no mouse aim, snap toward closest enemy in slap reach
  if (!aimWorld) {
    let bestD = CONFIG.SLAP_RANGE + 0.5;
    let bestEnemy = null;
    for (const e of enemies) {
      if (e.state !== 'active') continue;
      const d = Math.hypot(e.x - player.x, e.z - player.z);
      if (d < bestD) { bestD = d; bestEnemy = e; }
    }
    if (bestEnemy) {
      player.facingAngle = Math.atan2(bestEnemy.z - player.z, bestEnemy.x - player.x);
    }
  }

  player.slapTimer = 0.22;
  player.slapCooldown = CONFIG.SLAP_COOLDOWN;
  player.slapAngle = player.facingAngle;

  // Volley bonus: if fish is falling right above you, slapping volleys it back up!
  if (fish.state === 'airborne' && fish.vy < 0 && fish.y < 1.65) {
    const fd = Math.hypot(fish.x - player.x, fish.z - player.z);
    if (fd < CONFIG.FISH_CATCH_RADIUS + 0.45) {
      fish.vy = CONFIG.FISH_TOSS_VY * 0.96;
      fish.vx = -fish.x * 0.28;
      fish.vz = -fish.z * 0.28;
      juggleCombo++;
      addScore(2);
      SFX.toss();
      addPopup(fish.x, 2.0, fish.z, `TUNG TIẾP x${juggleCombo}!`, '#fde047');
      comboVal.textContent = `x${juggleCombo}`;
      comboPill.classList.remove('hidden');
    }
  }

  let hitAny = false;
  const fx = Math.cos(player.slapAngle);
  const fz = Math.sin(player.slapAngle);

  for (const e of enemies) {
    if (e.state !== 'active') continue;
    const dx = e.x - player.x;
    const dz = e.z - player.z;
    const dist = Math.hypot(dx, dz);
    const reach = CONFIG.SLAP_RANGE + (e.type === 'seal' ? 0.55 : 0.15);
    if (dist > reach) continue;

    // Generous 180-deg front cone OR point-blank 360-deg hit
    const dirDot = dist > 0.01 ? (dx * fx + dz * fz) / dist : 1;
    if (dirDot < -0.15 && dist > 1.05) continue;

    hitAny = true;
    const nx = dist > 0.01 ? dx / dist : fx;
    const nz = dist > 0.01 ? dz / dist : fz;

    if (e.type === 'penguin') {
      // If this thief was carrying our fish, pop the fish safely into the air!
      if (fish.state === 'stolen' && fish.thief === e) {
        fish.state = 'airborne';
        fish.thief = null;
        fish.x = e.x; fish.z = e.z; fish.y = 1.2;
        fish.vy = 9.2;
        fish.vx = -e.x * 0.45;
        fish.vz = -e.z * 0.45;
        addPopup(e.x, 2.2, e.z, 'CỨU CÁ ĐỈNH!', '#4ade80');
        updateActionBanner();
      }

      e.state = 'knocked';
      e.vx = nx * 11.5;
      e.vz = nz * 11.5;
      e.vy = 4.6;
      e.rotSpeed = 12;
      e.knockedByPlayer = true;
      hitstop = 0.035;
      shake = 8;
      SFX.slap();
      const words = ['BỐP!', 'QUẠC!', 'NOOT!', 'CHÁT!'];
      addPopup(e.x, 1.5, e.z, words[Math.floor(Math.random() * words.length)], '#fb923c');
    } else if (e.type === 'seal') {
      // Chubby Seal takes heavy shoves!
      e.hp -= 1;
      e.squash = 0.35;
      const shove = e.hp <= 0 ? 10.5 : 6.6;
      e.vx = nx * shove;
      e.vz = nz * shove;
      e.vy = e.hp <= 0 ? 3.2 : 1.5;
      if (e.hp <= 0) {
        e.state = 'knocked';
        e.rotSpeed = 6;
        e.knockedByPlayer = true;
        addPopup(e.x, 1.8, e.z, 'ĐẨY BAY HẢI CẨU!', '#facc15');
      } else {
        addPopup(e.x, 1.6, e.z, `BỤP! (${e.hp} phát nữa)`, '#fde68a');
      }
      // Small recoil on player from hitting chubby seal
      player.vx -= nx * 2.2;
      player.vz -= nz * 2.2;
      hitstop = 0.04;
      shake = 10;
      SFX.heavyThud();
    }
  }

  if (!hitAny) {
    // Tiny lunge forward on whiff
    player.vx += fx * 2.4;
    player.vz += fz * 2.4;
    SFX.whiff();
  }
}

// ============ INPUT EVENTS ============
window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  keys[k] = true;
  if (e.key === ' ') {
    e.preventDefault();
    if (!e.repeat) handleSmartAction(null);
  } else if (k === 'r' && !e.repeat && state !== 'start') {
    resetGame(true);
  }
});

window.addEventListener('keyup', (e) => {
  keys[e.key.toLowerCase()] = false;
});

canvas.addEventListener('mousemove', (e) => {
  const rect = canvas.getBoundingClientRect();
  mousePos.x = e.clientX - rect.left;
  mousePos.y = e.clientY - rect.top;
});

canvas.addEventListener('pointerdown', (e) => {
  if (e.button !== 0) return;
  const rect = canvas.getBoundingClientRect();
  const mx = e.clientX - rect.left;
  const my = e.clientY - rect.top;
  const worldPt = screenToIcePlane(currentCam, mx, my);
  handleSmartAction(worldPt);
});

soundBtn.addEventListener('click', () => SFX.toggleMute());
restartBtn.addEventListener('click', () => resetGame(true));
playBtn.addEventListener('click', () => resetGame(true));
retryBtn.addEventListener('click', () => resetGame(true));

// ============ ENEMY SPAWNING (360°) ============
function spawnEnemy() {
  const angle = Math.random() * Math.PI * 2;
  const sealCount = enemies.filter(e => e.type === 'seal' && e.state !== 'knocked').length;
  const isSeal = score >= 3 && sealCount < 2 && Math.random() < Math.min(0.32, 0.16 + score * 0.008);

  const edgeR = getIceRadiusAtAngle(angle, iceScale);
  const spawnR = edgeR + 1.85;

  enemies.push({
    type: isSeal ? 'seal' : 'penguin',
    state: 'telegraph', // 'telegraph' -> 'leap' -> 'active' -> 'knocked'
    t: isSeal ? 0.85 : 0.65,
    angle,
    x: Math.cos(angle) * spawnR,
    z: Math.sin(angle) * spawnR,
    y: -0.9,
    vx: 0, vy: 0, vz: 0,
    startX: Math.cos(angle) * spawnR,
    startZ: Math.sin(angle) * spawnR,
    landX: Math.cos(angle) * (edgeR - (isSeal ? 0.95 : 0.65)),
    landZ: Math.sin(angle) * (edgeR - (isSeal ? 0.95 : 0.65)),
    facingAngle: angle + Math.PI,
    hp: isSeal ? 2 : 1,
    squash: 0,
    rot: 0,
    rotSpeed: 0,
    knockedByPlayer: false,
    waddle: Math.random() * 6,
  });
}

function spawnSeagull() {
  // Choose a flight chord passing near center/fish
  const angle = Math.random() * Math.PI * 2;
  const offset = (Math.random() - 0.5) * 2.2;
  const perpX = -Math.sin(angle) * offset;
  const perpZ = Math.cos(angle) * offset;
  const dist = 12.5;

  seagull = {
    phase: 'warn', // 'warn' -> 'swoop'
    t: 1.8,
    startX: perpX - Math.cos(angle) * dist,
    startZ: perpZ - Math.sin(angle) * dist,
    endX: perpX + Math.cos(angle) * dist,
    endZ: perpZ + Math.sin(angle) * dist,
    x: 0, y: 2.8, z: 0,
    dirX: Math.cos(angle),
    dirZ: Math.sin(angle),
    stoleFish: false,
  };
  seagull.x = seagull.startX;
  seagull.z = seagull.startZ;
  warningBanner.classList.remove('hidden');
  SFX.screech();
}

// ============ UPDATE LOOP ============
function update(dt) {
  time += dt;

  // Snowflakes always animate
  for (const s of snow) {
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    if (s.y > H + 10) { s.y = -10; s.x = Math.random() * W; }
    if (s.x < -10) s.x = W + 10;
  }

  if (shake > 0) shake = Math.max(0, shake - dt * 32);

  if (state !== 'playing') {
    // Gentle idle bobbing in start/gameover screens
    tiltX = Math.sin(time * 0.9) * 0.035;
    tiltZ = Math.cos(time * 0.75) * 0.035;
    updateParticlesAndPopups(dt);
    return;
  }

  if (hitstop > 0) {
    hitstop -= dt;
    return;
  }

  // Gentle iceberg melt over time
  const targetScale = Math.max(CONFIG.ICE_MIN_SCALE, 1.0 - score * 0.0045);
  iceScale += (targetScale - iceScale) * Math.min(1, dt * 1.2);

  // 1. 2-Axis Iceberg Tilt Physics (Pitch X & Roll Z)
  let torqueX = 0;
  let torqueZ = 0;

  if (!player.falling) {
    torqueX += player.z * CONFIG.PLAYER_WEIGHT;
    torqueZ += -player.x * CONFIG.PLAYER_WEIGHT;
  }
  for (const e of enemies) {
    if (e.state !== 'active') continue;
    const w = e.type === 'seal' ? CONFIG.SEAL_WEIGHT : CONFIG.PENGUIN_WEIGHT;
    torqueX += e.z * w;
    torqueZ += -e.x * w;
  }

  const accX = torqueX * CONFIG.TILT_TORQUE - tiltX * CONFIG.TILT_SPRING - tiltVelX * CONFIG.TILT_DAMPING;
  const accZ = torqueZ * CONFIG.TILT_TORQUE - tiltZ * CONFIG.TILT_SPRING - tiltVelZ * CONFIG.TILT_DAMPING;
  tiltVelX += accX * dt;
  tiltVelZ += accZ * dt;
  tiltX = Math.max(-CONFIG.TILT_MAX, Math.min(CONFIG.TILT_MAX, tiltX + tiltVelX * dt));
  tiltZ = Math.max(-CONFIG.TILT_MAX, Math.min(CONFIG.TILT_MAX, tiltZ + tiltVelZ * dt));

  // Update Tilt Compass HUD dot
  const dotX = Math.max(-12, Math.min(12, (-tiltZ / CONFIG.TILT_MAX) * 13));
  const dotY = Math.max(-12, Math.min(12, (tiltX / CONFIG.TILT_MAX) * 13));
  tiltDot.style.transform = `translate(${dotX}px, ${dotY}px)`;
  const tiltMag = Math.hypot(tiltX, tiltZ);
  tiltDot.style.background = tiltMag > 0.2 ? '#f87171' : '#38bdf8';

  // 2. Player 360° Movement
  if (player.slapTimer > 0) player.slapTimer -= dt;
  if (player.slapCooldown > 0) player.slapCooldown -= dt;
  if (player.stunTimer > 0) player.stunTimer -= dt;
  if (player.pickupCooldown > 0) player.pickupCooldown -= dt;

  if (!player.falling) {
    let ix = 0, iz = 0;
    if (keys['w'] || keys['arrowup']) iz -= 1;
    if (keys['s'] || keys['arrowdown']) iz += 1;
    if (keys['a'] || keys['arrowleft']) ix -= 1;
    if (keys['d'] || keys['arrowright']) ix += 1;

    const holding = fish.state === 'held';
    const accel = holding ? CONFIG.PLAYER_ACCEL_HOLD : CONFIG.PLAYER_ACCEL_FREE;
    const maxSpd = holding ? CONFIG.PLAYER_MAX_SPEED_HOLD : CONFIG.PLAYER_MAX_SPEED_FREE;

    if (ix !== 0 || iz !== 0) {
      const l = Math.hypot(ix, iz);
      ix /= l; iz /= l;
      player.vx += ix * accel * dt;
      player.vz += iz * accel * dt;
      player.facingAngle = Math.atan2(iz, ix);
      player.waddlePhase += dt * (holding ? 11 : 15);
    }

    // Downhill gravity slide from 2-axis iceberg tilt!
    player.vx += -Math.sin(tiltZ) * CONFIG.SLIDE_GRAVITY * dt;
    player.vz += Math.sin(tiltX) * CONFIG.SLIDE_GRAVITY * dt;

    // Slippery ice friction
    const fric = Math.pow(CONFIG.PLAYER_FRICTION, dt);
    player.vx *= fric;
    player.vz *= fric;

    // Soft speed cap (allow brief knockback above maxSpd)
    const spd = Math.hypot(player.vx, player.vz);
    if (spd > maxSpd && player.stunTimer <= 0) {
      const blend = maxSpd + (spd - maxSpd) * Math.pow(0.05, dt);
      player.vx = (player.vx / spd) * blend;
      player.vz = (player.vz / spd) * blend;
    }

    player.x += player.vx * dt;
    player.z += player.vz * dt;

    // Check fall off natural iceberg edge!
    if (!isOnIce(player.x, player.z, iceScale, 0.12)) {
      player.falling = true;
      player.vy = 1.2;
      const wp = iceToWorld(player.x, 0, player.z, tiltX, tiltZ);
      addSplash(wp[0], 0, wp[2], 18);
      triggerGameOver('RƠI XUỐNG BIỂN!', 'TÕM!!', 'Bạn bị trượt chân khỏi tảng băng vào đúng tầm ngắm của Cá voi sát thủ!');
    }
  } else {
    player.vy -= 18 * dt;
    player.y += player.vy * dt;
    player.fallRot += 7 * dt;
  }

  // 3. Fish Physics (Held / Airborne / Loose Flopping / Stolen)
  if (fish.state === 'held') {
    const fx = Math.cos(player.facingAngle);
    const fz = Math.sin(player.facingAngle);
    fish.x = player.x + fx * 0.42;
    fish.z = player.z + fz * 0.42;
    fish.y = 0.72 + Math.sin(time * 12) * 0.05;
    fish.rot = Math.sin(time * 14) * 0.25;
  } else if (fish.state === 'airborne') {
    fish.x += fish.vx * dt;
    fish.z += fish.vz * dt;
    fish.vy -= CONFIG.FISH_GRAVITY * dt;
    fish.y += fish.vy * dt;
    fish.rot += 8.5 * dt;

    // Touchdown or catch!
    if (fish.vy < 0 && fish.y <= 0.75) {
      const distToPlayer = Math.hypot(fish.x - player.x, fish.z - player.z);
      if (!player.falling && player.pickupCooldown <= 0 && distToPlayer <= CONFIG.FISH_CATCH_RADIUS) {
        fish.state = 'held';
        if (juggleKOs > 0) {
          juggleCombo += juggleKOs;
          const bonus = juggleKOs * 2;
          addScore(bonus);
          comboVal.textContent = `x${juggleCombo}`;
          comboPill.classList.remove('hidden');
          addPopup(player.x, 2.2, player.z, `TUNG HỨNG +${bonus}!`, '#fde047');
        } else {
          juggleCombo = 0;
          comboPill.classList.add('hidden');
          addPopup(player.x, 1.8, player.z, 'CHỤP ĐƯỢC!', '#67e8f9');
        }
        juggleKOs = 0;
        SFX.catchFish(juggleCombo);
        updateActionBanner();
      } else if (fish.y <= 0.22) {
        // Missed catch! Fish hits the ice or falls into the sea!
        if (!isOnIce(fish.x, fish.z, iceScale, 0.1)) {
          fish.state = 'lost';
          const wp = iceToWorld(fish.x, 0, fish.z, tiltX, tiltZ);
          addSplash(wp[0], 0, wp[2], 16, '#bae6fd');
          triggerGameOver('RỚT CÁ XUỐNG BIỂN!', 'MẤT BỮA TRƯA!', 'Bạn tung con cá bay thẳng ra ngoài mép băng rơi tõm xuống biển rồi!');
        } else {
          fish.state = 'loose';
          fish.y = 0.22;
          fish.vy = 2.6;
          juggleCombo = 0;
          juggleKOs = 0;
          comboPill.classList.add('hidden');
          SFX.flop();
          addPopup(fish.x, 1.2, fish.z, 'HỨNG HỤT! CHẠY LẠI VỚT!', '#f87171');
          updateActionBanner();
        }
      }
    }
  } else if (fish.state === 'loose') {
    // Flopping wildly & sliding downhill along iceberg tilt!
    fish.vx += -Math.sin(tiltZ) * CONFIG.FISH_LOOSE_SLIDE * dt;
    fish.vz += Math.sin(tiltX) * CONFIG.FISH_LOOSE_SLIDE * dt;
    fish.vx *= Math.pow(0.18, dt);
    fish.vz *= Math.pow(0.18, dt);
    fish.x += fish.vx * dt;
    fish.z += fish.vz * dt;

    fish.vy -= 16 * dt;
    fish.y += fish.vy * dt;
    if (fish.y <= 0.2) {
      fish.y = 0.2;
      fish.flopTimer -= dt;
      if (fish.flopTimer <= 0) {
        fish.vy = 2.4 + Math.random() * 1.1;
        fish.vx += (Math.random() - 0.5) * 1.8;
        fish.vz += (Math.random() - 0.5) * 1.8;
        fish.flopTimer = 0.28 + Math.random() * 0.22;
        SFX.flop();
      }
    }
    fish.rot += 10 * dt;

    // Player scoop up
    if (!player.falling && player.pickupCooldown <= 0) {
      if (Math.hypot(fish.x - player.x, fish.z - player.z) < 0.95) {
        fish.state = 'held';
        SFX.catchFish(0);
        addPopup(player.x, 1.6, player.z, 'VỚT LẠI ĐƯỢC RỒI!', '#4ade80');
        updateActionBanner();
      }
    }

    // Slid off iceberg edge!
    if (fish.state === 'loose' && !isOnIce(fish.x, fish.z, iceScale, 0.1)) {
      fish.state = 'lost';
      const wp = iceToWorld(fish.x, 0, fish.z, tiltX, tiltZ);
      addSplash(wp[0], 0, wp[2], 18);
      triggerGameOver('CÁ TRƯỢT XUỐNG BIỂN!', 'TÕM!!', 'Con cá giãy đành đạch trượt theo tảng băng nghiêng rơi mất xuống biển rồi!');
    }
  } else if (fish.state === 'stolen' && fish.thief) {
    const t = fish.thief;
    fish.x = t.x + Math.cos(t.facingAngle) * 0.42;
    fish.z = t.z + Math.sin(t.facingAngle) * 0.42;
    fish.y = 0.8 + Math.sin(time * 16) * 0.08;
    fish.rot = Math.sin(time * 18) * 0.4;
  }

  // 4. Spawn Enemies & Seagull
  spawnTimer -= dt;
  const maxEnemies = Math.min(7, 3 + Math.floor(score / 5));
  if (spawnTimer <= 0 && enemies.length < maxEnemies) {
    spawnEnemy();
    spawnTimer = Math.max(1.05, 2.35 - score * 0.045) * (0.85 + Math.random() * 0.35);
  }

  if (score >= 4 && !seagull) {
    seagullCooldown -= dt;
    if (seagullCooldown <= 0) {
      spawnSeagull();
      seagullCooldown = 12 + Math.random() * 6;
    }
  }

  // Update Seagull
  if (seagull) {
    if (seagull.phase === 'warn') {
      seagull.t -= dt;
      if (seagull.t <= 0) {
        seagull.phase = 'swoop';
        seagull.t = 0;
      }
    } else {
      seagull.t += dt * 0.62;
      const u = seagull.t;
      seagull.x = seagull.startX + (seagull.endX - seagull.startX) * u;
      seagull.z = seagull.startZ + (seagull.endZ - seagull.startZ) * u;
      seagull.y = 2.6 + Math.sin(u * Math.PI) * -0.7;

      // Snatch airborne fish!
      if (!seagull.stoleFish && fish.state === 'airborne' && fish.y > 1.15) {
        const d = Math.hypot(fish.x - seagull.x, fish.z - seagull.z);
        if (d < 1.55) {
          seagull.stoleFish = true;
          fish.state = 'lost';
          SFX.screech();
          addPopup(seagull.x, seagull.y + 0.8, seagull.z, 'QUẮP ĐƯỢC CÁ RỒI!!', '#ef4444');
          triggerGameOver('HẢI ÂU QUẮP MẤT CÁ!', 'BỊ CƯỚP TRÊN KHÔNG!', 'Thấy báo động Chim hải âu thì nhớ ôm chặt cá, đừng tung lên trời nhé!');
        }
      }

      if (u >= 1) {
        seagull = null;
        warningBanner.classList.add('hidden');
      }
    }
  }

  // 5. Update Enemies
  for (let i = enemies.length - 1; i >= 0; i--) {
    const e = enemies[i];
    if (e.squash > 0) e.squash = Math.max(0, e.squash - dt * 1.8);

    if (e.state === 'telegraph') {
      e.t -= dt;
      if (Math.random() < 0.38) {
        particles.push({
          x: e.x + (Math.random() - 0.5) * 0.6,
          y: -0.05,
          z: e.z + (Math.random() - 0.5) * 0.6,
          vx: 0, vy: 1.5 + Math.random(), vz: 0,
          r: 0.09 + Math.random() * 0.08,
          life: 0.35,
          color: e.type === 'seal' ? '#fde68a' : '#ffffff',
        });
      }
      if (e.t <= 0) {
        e.state = 'leap';
        e.t = 0;
        addSplash(e.x, 0, e.z, e.type === 'seal' ? 14 : 8);
        SFX.splash();
      }
      continue;
    }

    if (e.state === 'leap') {
      e.t += dt * (e.type === 'seal' ? 1.7 : 2.3);
      const u = Math.min(1, e.t);
      e.x = e.startX + (e.landX - e.startX) * u;
      e.z = e.startZ + (e.landZ - e.startZ) * u;
      e.y = Math.sin(u * Math.PI) * (e.type === 'seal' ? 1.45 : 2.0);
      if (u >= 1) {
        e.state = 'active';
        e.y = 0;
        if (e.type === 'seal') {
          shake = Math.max(shake, 6);
          SFX.heavyThud();
          addPopup(e.x, 1.5, e.z, 'HẢI CẨU LÊN BĂNG!', '#fbbf24');
        }
      }
      continue;
    }

    if (e.state === 'knocked') {
      e.x += e.vx * dt;
      e.z += e.vz * dt;
      e.vy -= 15 * dt;
      e.y += e.vy * dt;
      e.rot += e.rotSpeed * dt;

      // Bowling collision with other active enemies!
      for (const other of enemies) {
        if (other === e || other.state !== 'active') continue;
        if (Math.hypot(other.x - e.x, other.z - e.z) < 0.9 && e.y < 1.8) {
          if (other.type === 'penguin') {
            other.state = 'knocked';
            other.vx = e.vx * 0.85;
            other.vz = e.vz * 0.85;
            other.vy = 4.0;
            other.rotSpeed = 12;
            other.knockedByPlayer = true;
            addPopup(other.x, 1.8, other.z, 'BOWLING!', '#4ade80');
            SFX.slap();
          } else {
            other.vx += e.vx * 0.35;
            other.vz += e.vz * 0.35;
          }
        }
      }

      if (e.y < -0.6) {
        const wp = iceToWorld(e.x, 0, e.z, tiltX, tiltZ);
        addSplash(wp[0], 0, wp[2], e.type === 'seal' ? 18 : 12);
        SFX.splash();
        if (e.knockedByPlayer) {
          totalKOs++;
          const pts = e.type === 'seal' ? 3 : 1;
          addScore(pts);
          if (fish.state === 'airborne') juggleKOs++;
          addPopup(e.x, 1.0, e.z, e.type === 'seal' ? 'TÕM! +3' : 'TÕM! +1', '#38bdf8');
        }
        enemies.splice(i, 1);
      }
      continue;
    }

    // Active AI on the iceberg!
    e.waddle += dt * (e.type === 'seal' ? 6 : 12);
    if (e.y > 0 || e.vy > 0) {
      e.vy -= 16 * dt;
      e.y += e.vy * dt;
      if (e.y < 0) { e.y = 0; e.vy = 0; }
    }

    let tx = player.x, tz = player.z;
    let moveSpeed = e.type === 'seal' ? 1.55 : 2.95 + Math.min(1.4, score * 0.04);

    if (e.type === 'penguin') {
      if (fish.state === 'stolen' && fish.thief === e) {
        // Thief sprints toward nearest iceberg edge to escape with fish!
        const outAngle = Math.atan2(e.z, e.x);
        tx = Math.cos(outAngle) * 10;
        tz = Math.sin(outAngle) * 10;
        moveSpeed = 2.65;
      } else if (fish.state === 'loose') {
        // Rush to grab loose fish!
        tx = fish.x;
        tz = fish.z;
        moveSpeed = 3.35;
      }
    } else if (e.type === 'seal') {
      // Seal prefers sitting slightly off-center to tip the iceberg!
      const prefR = 2.4 * iceScale;
      const toPlayerAngle = Math.atan2(player.z - e.z, player.x - e.x);
      tx = Math.cos(toPlayerAngle) * prefR;
      tz = Math.sin(toPlayerAngle) * prefR;
    }

    const dx = tx - e.x;
    const dz = tz - e.z;
    const dist = Math.hypot(dx, dz) || 1;
    e.vx += (dx / dist) * moveSpeed * 4.2 * dt;
    e.vz += (dz / dist) * moveSpeed * 4.2 * dt;
    e.facingAngle = Math.atan2(dz, dx);

    // Tilt gravity affects enemies too!
    const slideMul = e.type === 'seal' ? 0.55 : 0.85;
    e.vx += -Math.sin(tiltZ) * CONFIG.SLIDE_GRAVITY * slideMul * dt;
    e.vz += Math.sin(tiltX) * CONFIG.SLIDE_GRAVITY * slideMul * dt;

    e.vx *= Math.pow(0.06, dt);
    e.vz *= Math.pow(0.06, dt);
    e.x += e.vx * dt;
    e.z += e.vz * dt;

    // Soft separation between enemies
    for (let j = i - 1; j >= 0; j--) {
      const o = enemies[j];
      if (o.state !== 'active') continue;
      const sx = e.x - o.x, sz = e.z - o.z;
      const sd = Math.hypot(sx, sz);
      const minSep = (e.type === 'seal' || o.type === 'seal') ? 1.2 : 0.78;
      if (sd > 0.01 && sd < minSep) {
        const push = (minSep - sd) * 3.5 * dt;
        e.x += (sx / sd) * push; e.z += (sz / sd) * push;
        o.x -= (sx / sd) * push; o.z -= (sz / sd) * push;
      }
    }

    // Grab loose fish!
    if (e.type === 'penguin' && fish.state === 'loose') {
      if (Math.hypot(e.x - fish.x, e.z - fish.z) < 0.78) {
        fish.state = 'stolen';
        fish.thief = e;
        SFX.bump();
        addPopup(e.x, 1.7, e.z, 'CƯỚP CÁ! TÁT NÓ MAU!', '#ef4444');
        updateActionBanner();
      }
    }

    // Collide with Player!
    if (!player.falling) {
      const hitR = e.type === 'seal' ? 1.05 : 0.76;
      const pdx = player.x - e.x;
      const pdz = player.z - e.z;
      const pd = Math.hypot(pdx, pdz);
      if (pd < hitR && pd > 0.001) {
        const nx = pdx / pd, nz = pdz / pd;
        const knock = e.type === 'seal' ? 7.8 : 6.2;
        player.vx += nx * knock;
        player.vz += nz * knock;
        player.stunTimer = 0.22;
        e.vx -= nx * 2.5;
        e.vz -= nz * 2.5;
        shake = 9;
        SFX.bump();

        // If player was hugging the fish, getting bumped knocks the fish LOOSE!
        if (fish.state === 'held') {
          fish.state = 'loose';
          fish.x = player.x + nx * 0.5;
          fish.z = player.z + nz * 0.5;
          fish.y = 0.8;
          fish.vx = nx * 3.8 + (Math.random() - 0.5) * 2;
          fish.vz = nz * 3.8 + (Math.random() - 0.5) * 2;
          fish.vy = 4.2;
          player.pickupCooldown = 0.45;
          addPopup(player.x, 1.9, player.z, 'BỊ HÚC VĂNG CÁ!!', '#ef4444');
          updateActionBanner();
        } else {
          addPopup(player.x, 1.6, player.z, 'ỐI TRƠN!', '#fb923c');
        }
      }
    }

    // Did enemy slide off the iceberg edge?
    if (!isOnIce(e.x, e.z, iceScale, 0.15)) {
      if (fish.state === 'stolen' && fish.thief === e) {
        // Thief escaped into the ocean with our fish!
        fish.state = 'lost';
        const wp = iceToWorld(e.x, 0, e.z, tiltX, tiltZ);
        addSplash(wp[0], 0, wp[2], 18);
        triggerGameOver('CÁ BỊ CƯỚP MẤT!', 'MẤT TRẮNG!!', 'Thằng cánh cụt báo thủ đã tha con cá nhảy tõm xuống biển tẩu thoát rồi!');
      } else {
        e.state = 'knocked';
        e.vy = 1.2;
        e.rotSpeed = 8;
        e.knockedByPlayer = true;
      }
    }
  }

  updateParticlesAndPopups(dt);
}

function updateParticlesAndPopups(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
    p.vy -= 14 * dt;
    p.life -= dt;
    if (p.life <= 0) particles.splice(i, 1);
  }
  for (let i = popups.length - 1; i >= 0; i--) {
    popups[i].ly += 1.5 * dt;
    popups[i].life -= dt;
    if (popups[i].life <= 0) popups.splice(i, 1);
  }
}

// ============ 3D RENDERING (3-PASS: BACK OCEAN -> ICEBERG+DECALS -> FOREGROUND) ============
function renderIceberg3D(cam, decalList) {
  const topPts = [];
  const botPts = [];
  const innerTopPts = [];

  for (let i = 0; i < ICE_N; i++) {
    const a = (i / ICE_N) * Math.PI * 2;
    const r = ICE_RADII[i] * CONFIG.ICE_BASE_RADIUS * iceScale;
    const lx = Math.cos(a) * r;
    const lz = Math.sin(a) * r;
    topPts.push(iceToWorld(lx, 0, lz, tiltX, tiltZ));
    botPts.push(iceToWorld(lx * 1.03, -CONFIG.ICE_THICKNESS, lz * 1.03, tiltX, tiltZ));
    innerTopPts.push(iceToWorld(lx * 0.84, 0.015, lz * 0.84, tiltX, tiltZ));
  }

  // 1. Submerged ice keel shadow on water surface
  const keelProj = botPts.map(p => project(cam, [p[0] * 1.07, -0.35, p[2] * 1.07]));
  if (keelProj.every(Boolean)) {
    ctx.beginPath();
    ctx.moveTo(keelProj[0].sx, keelProj[0].sy);
    for (let i = 1; i < ICE_N; i++) ctx.lineTo(keelProj[i].sx, keelProj[i].sy);
    ctx.closePath();
    ctx.fillStyle = 'rgba(7, 89, 133, 0.55)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.36)';
    ctx.lineWidth = 4;
    ctx.stroke();
  }

  // 2. Side Cliff Quads (depth-sorted farthest first)
  const sideQuads = [];
  for (let i = 0; i < ICE_N; i++) {
    const j = (i + 1) % ICE_N;
    const v0 = topPts[i], v1 = topPts[j], v2 = botPts[j], v3 = botPts[i];
    const e1 = sub3(v1, v0);
    const e2 = sub3(v3, v0);
    const n = norm3(cross3(e2, e1));
    const mid = [(v0[0]+v1[0]+v2[0]+v3[0])/4, (v0[1]+v1[1]+v2[1]+v3[1])/4, (v0[2]+v1[2]+v2[2]+v3[2])/4];
    if (dot3(n, sub3(cam.pos, mid)) <= 0) continue;

    const p0 = project(cam, v0), p1 = project(cam, v1), p2 = project(cam, v2), p3 = project(cam, v3);
    if (!p0 || !p1 || !p2 || !p3) continue;
    const lit = 0.55 + 0.45 * Math.max(0, dot3(n, SUN));
    sideQuads.push({
      z: (p0.z + p1.z + p2.z + p3.z) / 4,
      draw: () => {
        ctx.beginPath();
        ctx.moveTo(p0.sx, p0.sy);
        ctx.lineTo(p1.sx, p1.sy);
        ctx.lineTo(p2.sx, p2.sy);
        ctx.lineTo(p3.sx, p3.sy);
        ctx.closePath();
        ctx.fillStyle = shadeRGB([125, 211, 252], lit);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.22)';
        ctx.lineWidth = 1;
        ctx.stroke();
      },
    });
  }
  sideQuads.sort((a, b) => b.z - a.z);
  for (const q of sideQuads) q.draw();

  // 3. Top Ice Surface Polygon
  const topProj = topPts.map(p => project(cam, p));
  const innerProj = innerTopPts.map(p => project(cam, p));
  if (topProj.every(Boolean)) {
    const topNorm = iceToWorld(0, 1, 0, tiltX, tiltZ);
    const lit = 0.76 + 0.28 * Math.max(0, dot3(topNorm, SUN));

    ctx.beginPath();
    ctx.moveTo(topProj[0].sx, topProj[0].sy);
    for (let i = 1; i < ICE_N; i++) ctx.lineTo(topProj[i].sx, topProj[i].sy);
    ctx.closePath();
    ctx.fillStyle = shadeRGB([198, 234, 252], lit);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 2;
    ctx.stroke();

    if (innerProj.every(Boolean)) {
      ctx.beginPath();
      ctx.moveTo(innerProj[0].sx, innerProj[0].sy);
      for (let i = 1; i < ICE_N; i++) ctx.lineTo(innerProj[i].sx, innerProj[i].sy);
      ctx.closePath();
      ctx.fillStyle = shadeRGB([241, 249, 255], lit);
      ctx.fill();
    }

    if (iceScale < 0.96) {
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
      ctx.lineWidth = 1.6;
      for (let k = 0; k < 4; k++) {
        const i0 = (k * 3) % ICE_N;
        ctx.beginPath();
        ctx.moveTo(topProj[i0].sx, topProj[i0].sy);
        ctx.lineTo(
          topProj[i0].sx * 0.72 + innerProj[(i0 + 1) % ICE_N].sx * 0.28,
          topProj[i0].sy * 0.72 + innerProj[(i0 + 1) % ICE_N].sy * 0.28
        );
        ctx.stroke();
      }
    }
  }

  // 4. Flat decals painted cleanly onto the ice surface (shadows, landing ring, seagull path)
  for (const d of decalList) d();
}

function pushFishShadowAndLanding(decalList, cam) {
  if (fish.state !== 'airborne') return;

  const disc = fish.vy * fish.vy + 2 * CONFIG.FISH_GRAVITY * Math.max(0, fish.y - 0.3);
  const tRem = Math.max(0, (fish.vy + Math.sqrt(disc)) / CONFIG.FISH_GRAVITY);
  const landX = fish.x + fish.vx * tRem;
  const landZ = fish.z + fish.vz * tRem;
  const onIce = isOnIce(landX, landZ, iceScale, 0.1);

  const centerW = iceToWorld(landX, 0.04, landZ, tiltX, tiltZ);
  const pr = project(cam, centerW);
  if (!pr) return;

  const progress = Math.max(0, Math.min(1, 1 - tRem / 2.0));
  const outerR = pr.scale * CONFIG.FISH_CATCH_RADIUS;
  const innerR = outerR * (0.2 + 0.8 * progress);

  decalList.push(() => {
    ctx.save();
    ctx.translate(pr.sx, pr.sy);
    ctx.strokeStyle = onIce ? '#facc15' : '#ef4444';
    ctx.lineWidth = 3;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.ellipse(0, 0, outerR, outerR * 0.56, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = onIce ? 'rgba(250, 204, 21, 0.22)' : 'rgba(239, 68, 68, 0.28)';
    ctx.beginPath();
    ctx.ellipse(0, 0, innerR, innerR * 0.56, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = onIce ? '#fef08a' : '#fca5a5';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(onIce ? 'HỨNG Ở ĐÂY!' : 'SẮP RƠI XUỐNG BIỂN!', 0, -outerR * 0.62);
    ctx.restore();
  });
}

function pushPenguin(drawList, decalList, cam, lx, ly, lz, opts) {
  const wPos = iceToWorld(lx, ly + 0.52, lz, tiltX, tiltZ);
  const pr = project(cam, wPos);
  if (!pr) return;
  const s = pr.scale;

  if (!opts.falling && ly >= -0.1) {
    const shPos = iceToWorld(lx, 0.03, lz, tiltX, tiltZ);
    const shPr = project(cam, shPos);
    if (shPr) {
      decalList.push(() => {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
        ctx.beginPath();
        ctx.ellipse(shPr.sx, shPr.sy, shPr.scale * 0.48, shPr.scale * 0.25, 0, 0, Math.PI * 2);
        ctx.fill();
      });
    }
  }

  const faceRight = Math.cos(opts.facingAngle) >= 0 ? 1 : -1;
  const waddleTilt = Math.sin(opts.waddle || 0) * 0.1;

  drawList.push({
    z: pr.z,
    draw: () => {
      ctx.save();
      ctx.translate(pr.sx, pr.sy);

      // Slap cone arc in 3D space (drawn behind/around penguin)
      if (opts.isPlayer && opts.slapTimer > 0) {
        const a = opts.slapAngle;
        const p2 = project(cam, iceToWorld(lx + Math.cos(a) * 1.6, 0.5, lz + Math.sin(a) * 1.6, tiltX, tiltZ));
        if (p2) {
          const sa = Math.atan2(p2.sy - pr.sy, p2.sx - pr.sx);
          ctx.strokeStyle = 'rgba(251, 146, 60, 0.92)';
          ctx.lineWidth = Math.max(4, s * 0.14);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.arc(0, 0, s * 1.05, sa - 0.95, sa + 0.95);
          ctx.stroke();

          ctx.strokeStyle = 'rgba(254, 240, 138, 0.85)';
          ctx.lineWidth = Math.max(2, s * 0.06);
          ctx.beginPath();
          ctx.arc(0, 0, s * 1.25, sa - 0.7, sa + 0.7);
          ctx.stroke();
        }
      }

      ctx.rotate((opts.rot || 0) + waddleTilt);
      ctx.scale(faceRight, 1);

      // Feet
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.ellipse(-s * 0.17, s * 0.48, s * 0.17, s * 0.09, 0, 0, Math.PI * 2);
      ctx.ellipse(s * 0.17, s * 0.48, s * 0.17, s * 0.09, 0, 0, Math.PI * 2);
      ctx.fill();

      // Body
      ctx.fillStyle = opts.isPlayer ? '#0f172a' : (opts.isThief ? '#7c2d12' : '#334155');
      ctx.beginPath();
      ctx.ellipse(0, 0, s * 0.42, s * 0.52, 0, 0, Math.PI * 2);
      ctx.fill();

      // White belly
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.ellipse(s * 0.07, s * 0.06, s * 0.28, s * 0.37, 0, 0, Math.PI * 2);
      ctx.fill();

      // Player red scarf + crown/badge so you never lose track of yourself!
      if (opts.isPlayer) {
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(-s * 0.36, -s * 0.18, s * 0.72, s * 0.13);
        ctx.beginPath();
        ctx.moveTo(-s * 0.3, -s * 0.12);
        ctx.lineTo(-s * 0.56, s * 0.1);
        ctx.lineTo(-s * 0.38, s * 0.17);
        ctx.closePath();
        ctx.fill();
      } else if (opts.isThief) {
        // Bandit bandana
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(-s * 0.34, -s * 0.36, s * 0.68, s * 0.12);
      }

      // Flippers
      ctx.fillStyle = opts.isPlayer ? '#0f172a' : '#1e293b';
      if (opts.holding) {
        // Both flippers raised forward hugging fish!
        ctx.beginPath();
        ctx.ellipse(s * 0.28, s * 0.04, s * 0.22, s * 0.12, -0.25, 0, Math.PI * 2);
        ctx.fill();
      } else if (opts.slapTimer > 0) {
        ctx.beginPath();
        ctx.ellipse(s * 0.44, -s * 0.02, s * 0.38, s * 0.13, -0.2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.ellipse(-s * 0.28, s * 0.06, s * 0.13, s * 0.29, 0.25, 0, Math.PI * 2);
        ctx.fill();
      }

      // Eyes
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(s * 0.16, -s * 0.24, s * 0.11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(s * 0.19, -s * 0.24, s * 0.055, 0, Math.PI * 2);
      ctx.fill();

      if (!opts.isPlayer) {
        ctx.strokeStyle = '#f8fafc';
        ctx.lineWidth = Math.max(1.5, s * 0.05);
        ctx.beginPath();
        ctx.moveTo(s * 0.04, -s * 0.38);
        ctx.lineTo(s * 0.28, -s * 0.30);
        ctx.stroke();
      }

      // Beak
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.moveTo(s * 0.32, -s * 0.20);
      ctx.lineTo(s * 0.58, -s * 0.11);
      ctx.lineTo(s * 0.32, -s * 0.02);
      ctx.closePath();
      ctx.fill();

      ctx.restore();
    },
  });
}

function pushSeal(drawList, decalList, cam, e) {
  const wPos = iceToWorld(e.x, e.y + 0.55, e.z, tiltX, tiltZ);
  const pr = project(cam, wPos);
  if (!pr) return;
  const s = pr.scale;

  if (e.state === 'active') {
    const shPr = project(cam, iceToWorld(e.x, 0.03, e.z, tiltX, tiltZ));
    if (shPr) {
      decalList.push(() => {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.3)';
        ctx.beginPath();
        ctx.ellipse(shPr.sx, shPr.sy, shPr.scale * 0.82, shPr.scale * 0.44, 0, 0, Math.PI * 2);
        ctx.fill();
      });
    }
  }

  const faceRight = Math.cos(e.facingAngle) >= 0 ? 1 : -1;
  const sqX = 1 + e.squash * 0.45;
  const sqY = 1 - e.squash * 0.28;

  drawList.push({
    z: pr.z,
    draw: () => {
      ctx.save();
      ctx.translate(pr.sx, pr.sy);
      ctx.rotate(e.rot || 0);
      ctx.scale(faceRight * sqX, sqY);

      // Huge chubby body
      ctx.fillStyle = '#92400e';
      ctx.beginPath();
      ctx.ellipse(0, 0, s * 0.78, s * 0.56, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#d97706';
      ctx.beginPath();
      ctx.ellipse(s * 0.08, s * 0.14, s * 0.56, s * 0.32, 0, 0, Math.PI * 2);
      ctx.fill();

      // Head
      ctx.fillStyle = '#78350f';
      ctx.beginPath();
      ctx.arc(s * 0.54, -s * 0.16, s * 0.3, 0, Math.PI * 2);
      ctx.fill();

      // Nose & eyes
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(s * 0.78, -s * 0.15, s * 0.075, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(s * 0.6, -s * 0.26, s * 0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(s * 0.62, -s * 0.26, s * 0.04, 0, Math.PI * 2);
      ctx.fill();

      // Weight badge
      ctx.scale(faceRight / sqX, 1 / sqY);
      ctx.fillStyle = '#fde047';
      ctx.font = `bold ${Math.max(11, Math.round(s * 0.22))}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText('⚖ NẶNG!', 0, -s * 0.72);
      ctx.restore();
    },
  });
}

function pushFish3D(drawList, cam) {
  if (fish.state === 'lost') return;
  const wPos = iceToWorld(fish.x, fish.y, fish.z, tiltX, tiltZ);
  const pr = project(cam, wPos);
  if (!pr) return;
  const s = pr.scale * (fish.state === 'airborne' ? 1.18 : 1.0);

  drawList.push({
    z: pr.z - 0.15, // slightly in front of penguin when held
    draw: () => {
      ctx.save();
      ctx.translate(pr.sx, pr.sy);
      ctx.rotate(fish.rot);

      // Glow when airborne or loose so it's ALWAYS readable
      if (fish.state !== 'held') {
        ctx.fillStyle = fish.state === 'airborne' ? 'rgba(250, 204, 21, 0.35)' : 'rgba(248, 113, 113, 0.35)';
        ctx.beginPath();
        ctx.arc(0, 0, s * 0.56, 0, Math.PI * 2);
        ctx.fill();
      }

      // Tail fin
      ctx.fillStyle = '#0284c7';
      ctx.beginPath();
      ctx.moveTo(-s * 0.26, 0);
      ctx.lineTo(-s * 0.52, -s * 0.22);
      ctx.lineTo(-s * 0.52, s * 0.22);
      ctx.closePath();
      ctx.fill();

      // Shiny fish body
      const grad = ctx.createLinearGradient(0, -s * 0.22, 0, s * 0.22);
      grad.addColorStop(0, '#38bdf8');
      grad.addColorStop(0.55, '#e0f2fe');
      grad.addColorStop(1, '#bae6fd');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(0, 0, s * 0.36, s * 0.19, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0369a1';
      ctx.lineWidth = Math.max(1.2, s * 0.04);
      ctx.stroke();

      // Eye
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(s * 0.2, -s * 0.04, s * 0.045, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    },
  });
}

function pushSeagull3D(drawList, decalList, cam) {
  if (!seagull) return;

  // Draw dashed red flight danger path on the iceberg!
  const pStart = project(cam, iceToWorld(seagull.startX * 0.45, 0.06, seagull.startZ * 0.45, tiltX, tiltZ));
  const pEnd = project(cam, iceToWorld(seagull.endX * 0.45, 0.06, seagull.endZ * 0.45, tiltX, tiltZ));
  if (pStart && pEnd) {
    decalList.push(() => {
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.72)';
      ctx.lineWidth = 4;
      ctx.setLineDash([10, 8]);
      ctx.beginPath();
      ctx.moveTo(pStart.sx, pStart.sy);
      ctx.lineTo(pEnd.sx, pEnd.sy);
      ctx.stroke();
      ctx.setLineDash([]);
    });
  }

  if (seagull.phase !== 'swoop') return;

  // Shadow on ice
  const shPr = project(cam, iceToWorld(seagull.x, 0.05, seagull.z, tiltX, tiltZ));
  if (shPr) {
    decalList.push(() => {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.26)';
      ctx.beginPath();
      ctx.ellipse(shPr.sx, shPr.sy, shPr.scale * 0.65, shPr.scale * 0.28, 0, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  const pr = project(cam, [seagull.x, seagull.y, seagull.z]);
  if (!pr) return;
  const s = pr.scale * 1.25;
  const flap = Math.sin(time * 20) * s * 0.3;
  const faceRight = seagull.dirX >= 0 ? 1 : -1;

  drawList.push({
    z: pr.z,
    draw: () => {
      ctx.save();
      ctx.translate(pr.sx, pr.sy);
      ctx.scale(faceRight, 1);

      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = Math.max(4, s * 0.14);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-s * 0.65, -flap);
      ctx.quadraticCurveTo(-s * 0.22, -s * 0.28, 0, 0);
      ctx.quadraticCurveTo(s * 0.22, -s * 0.28, s * 0.58, -flap);
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(0, 0, s * 0.42, s * 0.2, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.moveTo(s * 0.36, -s * 0.06);
      ctx.lineTo(s * 0.66, s * 0.02);
      ctx.lineTo(s * 0.36, s * 0.1);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(s * 0.22, -s * 0.05, s * 0.055, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    },
  });
}

function draw() {
  ctx.save();
  if (shake > 0) {
    ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
  }

  // 1. Ocean & Sky gradient background
  const horizonY = H * 0.16;
  const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
  skyGrad.addColorStop(0, '#0a2540');
  skyGrad.addColorStop(1, '#1d4f7a');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, W, horizonY + 2);

  const seaGrad = ctx.createLinearGradient(0, horizonY, 0, H);
  seaGrad.addColorStop(0, '#074e78');
  seaGrad.addColorStop(0.55, '#06395a');
  seaGrad.addColorStop(1, '#04233a');
  ctx.fillStyle = seaGrad;
  ctx.fillRect(0, horizonY, W, H - horizonY);

  // Subtle animated sea waves
  ctx.strokeStyle = 'rgba(125, 211, 252, 0.14)';
  ctx.lineWidth = 1.6;
  for (let row = 0; row < 10; row++) {
    const wy = horizonY + 24 + row * ((H - horizonY) / 10);
    ctx.beginPath();
    for (let x = 0; x <= W; x += 36) {
      const y = wy + Math.sin(x * 0.022 + time * 2.1 + row * 1.1) * 4;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // 2. Camera (3/4 elevated 3D perspective)
  currentCam = makeCamera([0, 11.4, 13.8], [0, -0.45, 0.35], 44);
  const cam = currentCam;
  const centerProj = project(cam, [0, 0, 0]);
  const centerZ = centerProj ? centerProj.z : 17.8;

  const backList = [];   // Pass 1: Ocean entities behind iceberg
  const decalList = [];  // Pass 2b: Decals flat on the ice surface
  const fgList = [];     // Pass 3: Characters on top & front ocean entities

  // 3. Circling 3D Orca fins in the ocean around the iceberg
  for (let k = 0; k < 2; k++) {
    const oa = time * (0.42 + k * 0.12) + k * Math.PI;
    const or = CONFIG.ICE_BASE_RADIUS + 2.6 + k * 0.9;
    const op = project(cam, [Math.cos(oa) * or, 0.1, Math.sin(oa) * or]);
    if (op) {
      const finDir = -Math.sin(oa) >= 0 ? 1 : -1;
      const targetList = op.z > centerZ ? backList : fgList;
      targetList.push({
        z: op.z,
        draw: () => {
          const s = op.scale * 0.65;
          ctx.save();
          ctx.translate(op.sx, op.sy);
          ctx.scale(finDir, 1);
          ctx.fillStyle = '#0f172a';
          ctx.beginPath();
          ctx.moveTo(-s * 0.5, s * 0.3);
          ctx.quadraticCurveTo(-s * 0.1, -s * 0.85, s * 0.45, -s * 0.65);
          ctx.quadraticCurveTo(s * 0.2, 0, s * 0.5, s * 0.3);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        },
      });
    }
  }

  // 4. Collect Fish Landing Ring & Seagull Decals
  pushFishShadowAndLanding(decalList, cam);

  // 5. Enemies & Telegraph Rings
  for (const e of enemies) {
    if (e.state === 'telegraph') {
      const tp = project(cam, [e.x, 0.05, e.z]);
      if (tp) {
        const targetList = tp.z > centerZ ? backList : fgList;
        targetList.push({
          z: tp.z,
          draw: () => {
            const rad = tp.scale * (0.55 + Math.sin(time * 24) * 0.15);
            ctx.strokeStyle = e.type === 'seal' ? '#fbbf24' : '#ffffff';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.ellipse(tp.sx, tp.sy, rad, rad * 0.52, 0, 0, Math.PI * 2);
            ctx.stroke();
          },
        });
      }
      continue;
    }

    const ep = project(cam, iceToWorld(e.x, e.y, e.z, tiltX, tiltZ));
    const behindAndSinking = ep && e.state === 'knocked' && e.y < 0.05 && ep.z > centerZ;
    const targetList = behindAndSinking ? backList : fgList;

    if (e.type === 'seal') {
      pushSeal(targetList, decalList, cam, e);
    } else {
      pushPenguin(targetList, decalList, cam, e.x, e.y, e.z, {
        isPlayer: false,
        isThief: fish.state === 'stolen' && fish.thief === e,
        facingAngle: e.facingAngle,
        waddle: e.waddle,
        rot: e.rot,
        falling: e.state === 'knocked',
      });
    }
  }

  // 6. Player Penguin
  const pp = project(cam, iceToWorld(player.x, player.y, player.z, tiltX, tiltZ));
  const playerBehind = pp && player.falling && player.y < 0 && pp.z > centerZ;
  pushPenguin(playerBehind ? backList : fgList, decalList, cam, player.x, player.y, player.z, {
    isPlayer: true,
    holding: fish.state === 'held',
    facingAngle: player.facingAngle,
    slapTimer: player.slapTimer,
    slapAngle: player.slapAngle,
    waddle: player.waddlePhase,
    rot: player.fallRot,
    falling: player.falling,
  });

  // 7. The Fish!
  pushFish3D(fgList, cam);

  // 8. Seagull!
  pushSeagull3D(fgList, decalList, cam);

  // 9. 3D Particles
  for (const pt of particles) {
    const pr = project(cam, [pt.x, pt.y, pt.z]);
    if (!pr) continue;
    const targetList = (pt.y < 0.1 && pr.z > centerZ) ? backList : fgList;
    targetList.push({
      z: pr.z,
      draw: () => {
        ctx.fillStyle = pt.color;
        ctx.globalAlpha = Math.max(0, Math.min(1, pt.life * 2));
        ctx.beginPath();
        ctx.arc(pr.sx, pr.sy, Math.max(1.5, pt.r * pr.scale), 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      },
    });
  }

  // Execute 3 Passes in order!
  backList.sort((a, b) => b.z - a.z);
  for (const item of backList) item.draw();

  renderIceberg3D(cam, decalList);

  fgList.sort((a, b) => b.z - a.z);
  for (const item of fgList) item.draw();

  // 11. Floating Comic Popups
  for (const pop of popups) {
    const pr = project(cam, iceToWorld(pop.lx, pop.ly, pop.lz, tiltX, tiltZ));
    if (!pr) continue;
    ctx.save();
    ctx.globalAlpha = Math.max(0, pop.life / pop.maxLife);
    ctx.font = '900 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = 'rgba(7, 24, 42, 0.9)';
    ctx.lineWidth = 4;
    ctx.strokeText(pop.text, pr.sx, pr.sy);
    ctx.fillStyle = pop.color;
    ctx.fillText(pop.text, pr.sx, pr.sy);
    ctx.restore();
  }

  // 12. Foreground Snowflakes
  ctx.fillStyle = 'rgba(241, 249, 255, 0.55)';
  for (const s of snow) {
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

// ============ MAIN LOOP ============
let lastTime = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  update(dt);
  draw();
  requestAnimationFrame(loop);
}

resetGame(false);
requestAnimationFrame(loop);
