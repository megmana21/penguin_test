// ============================================================================
// CÁ CỦA TAO! — 3D Isometric Tilting Iceberg Prototype (JUICED EDITION)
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
  PLAYER_FRICTION: 0.04,
  SLAP_RANGE: 2.35,
  SLAP_COOLDOWN: 0.24,

  // Fish
  FISH_TOSS_VY: 11.4,
  FISH_GRAVITY: 11.2,
  FISH_CATCH_RADIUS: 1.18,
  FISH_LOOSE_SLIDE: 16.5,
  GOLDEN_COMBO_THRESHOLD: 3,

  // Enemies
  PENGUIN_WEIGHT: 0.95,
  SEAL_WEIGHT: 3.8,
  PLAYER_WEIGHT: 1.15,
};

// ============ DOM REFS ============
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const panicVignette = document.getElementById('panicVignette');
const scoreDisplay = document.getElementById('scoreDisplay');
const scoreVal = document.getElementById('scoreVal');
const comboPill = document.getElementById('comboPill');
const comboVal = document.getElementById('comboVal');
const warningBanner = document.getElementById('warningBanner');
const menuBtn = document.getElementById('menuBtn');
const pauseOverlay = document.getElementById('pauseOverlay');
const resumeBtn = document.getElementById('resumeBtn');
const musicBtn = document.getElementById('musicBtn');
const soundBtn = document.getElementById('soundBtn');
const musicVolSlider = document.getElementById('musicVolSlider');
const sfxVolSlider = document.getElementById('sfxVolSlider');
const tiltSensSlider = document.getElementById('tiltSensSlider');
const tiltModeBtn = document.getElementById('tiltModeBtn');
const recalibrateBtn = document.getElementById('recalibrateBtn');
const rotLockBtn = document.getElementById('rotLockBtn');
const rotLockIcon = document.getElementById('rotLockIcon');
const rotLockText = document.getElementById('rotLockText');
const rotLockPauseBtn = document.getElementById('rotLockPauseBtn');
const tiltStatus = document.getElementById('tiltStatus');
const mobileHintText = document.getElementById('mobileHintText');
const appEl = document.getElementById('app');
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
const newBestTag = document.getElementById('newBestTag');

// ============ HYBRID AUDIO ENGINE (MP3 ASSETS + PROCEDURAL WEB AUDIO) ============
const AUDIO_PATHS = {
  // Music & Ambience
  bgmMenu: 'Sound asset/spinning-seal.mp3',
  bgmPlay: 'Sound asset/bouncing-seals.mp3',
  ambSeagulls: 'Sound asset/seagulls.mp3',
  // SFX
  penguinSquawk: 'Sound asset/penguin-squawk.mp3',
  penguinChatter: 'Sound asset/sondangsirait419-pinguin-220042.mp3',
  waSeal: 'Sound asset/wa-seal.mp3',
  sealBark: 'Sound asset/seal.mp3',
  guraA: 'Sound asset/gawr-gura-a.mp3',
  seagullScreech: 'Sound asset/seagull-screeching.mp3',
  fishDeath: 'Sound asset/insaniquarium-fish-death-sound.mp3',
  kevin: 'Sound asset/kevinnnn_6OuAMvh.mp3',
  riso: 'Sound asset/riso.mp3',
  scream: 'Sound asset/charlie-staple-scream.mp3',
  whooo: 'Sound asset/penguinz0-whooooooo.mp3',
};

const SFX = (() => {
  let audioCtx = null;
  let unlocked = false;
  let muted = false;
  let musicMuted = false;
  let sfxVolume = 1.0;
  let musicVolume = 1.0;
  try {
    muted = localStorage.getItem('penguin_sfx_muted') === '1';
    musicMuted = localStorage.getItem('penguin_bgm_muted') === '1';
    const sv = localStorage.getItem('penguin_sfx_vol');
    const mv = localStorage.getItem('penguin_bgm_vol');
    if (sv !== null) sfxVolume = Math.max(0, Math.min(1, Number(sv)));
    if (mv !== null) musicVolume = Math.max(0, Math.min(1, Number(mv)));
  } catch (_) {}

  const BGM_BASE_VOL = {
    bgmMenu: 0.24,
    bgmPlay: 0.22,
  };
  const AMB_BASE_VOL = 0.065;
  let paused = false;

  let lastSkidTime = 0;
  let lastCreakTime = 0;
  const clipCooldowns = new Map();
  const activeClips = new Set();
  const SCALE = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66];

  // Persistent BGM & Ambient players (HTMLAudioElement works on both http:// and file://)
  const bgmTracks = {};
  let currentBgmKey = null;
  let resumeMenuTimer = null;
  let ambAudio = null;

  function makeAudio(src, loop = false, volume = 0.5) {
    const a = new Audio(src);
    a.loop = loop;
    a.preload = 'auto';
    a.volume = volume;
    return a;
  }

  function initBgmObjects() {
    if (bgmTracks.bgmMenu) return;
    bgmTracks.bgmMenu = makeAudio(AUDIO_PATHS.bgmMenu, true, BGM_BASE_VOL.bgmMenu * musicVolume);
    bgmTracks.bgmPlay = makeAudio(AUDIO_PATHS.bgmPlay, true, BGM_BASE_VOL.bgmPlay * musicVolume);
    ambAudio = makeAudio(AUDIO_PATHS.ambSeagulls, true, AMB_BASE_VOL * musicVolume);
  }

  function applyBgmVolumes() {
    if (!bgmTracks.bgmMenu) return;
    bgmTracks.bgmMenu.volume = BGM_BASE_VOL.bgmMenu * musicVolume;
    bgmTracks.bgmPlay.volume = BGM_BASE_VOL.bgmPlay * musicVolume;
    if (ambAudio) ambAudio.volume = AMB_BASE_VOL * musicVolume;
  }

  function syncMuteButtons() {
    if (soundBtn) {
      soundBtn.textContent = muted ? 'TẮT' : 'BẬT';
      soundBtn.classList.toggle('muted', muted);
    }
    if (musicBtn) {
      musicBtn.textContent = musicMuted ? 'TẮT' : 'BẬT';
      musicBtn.classList.toggle('muted', musicMuted);
    }
    if (musicVolSlider) {
      musicVolSlider.value = String(Math.round(musicVolume * 100));
    }
    if (sfxVolSlider) {
      sfxVolSlider.value = String(Math.round(sfxVolume * 100));
    }
  }
  syncMuteButtons();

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

  function stopAllClips() {
    for (const entry of activeClips) {
      clearTimeout(entry.stopTimer);
      clearInterval(entry.fadeTimer);
      try { entry.audio.pause(); } catch (_) {}
    }
    activeClips.clear();
  }

  // Play an MP3 asset slice with pitch jitter, cooldown, and clean fade-out
  function playClip(key, opts = {}) {
    if (muted) return null;
    const src = AUDIO_PATHS[key];
    if (!src) return null;

    const {
      volume = 0.45,
      rate = 1.0,
      startTime = 0,
      maxDur = 0,
      cooldown = 0,
      fadeOut = 0.14,
    } = opts;

    if (cooldown > 0) {
      const now = performance.now();
      const prev = clipCooldowns.get(key) || 0;
      if (now - prev < cooldown) return null;
      clipCooldowns.set(key, now);
    }

    const a = new Audio(src);
    a.volume = Math.max(0, Math.min(1, volume * sfxVolume));
    a.preservesPitch = false;
    a.playbackRate = Math.max(0.5, Math.min(2.0, rate));

    const entry = { audio: a, stopTimer: null, fadeTimer: null };
    activeClips.add(entry);

    const cleanup = () => {
      clearTimeout(entry.stopTimer);
      clearInterval(entry.fadeTimer);
      activeClips.delete(entry);
    };

    a.addEventListener('ended', cleanup, { once: true });
    a.addEventListener('error', cleanup, { once: true });

    const beginPlayback = () => {
      if (startTime > 0) {
        try { a.currentTime = startTime; } catch (_) {}
      }
      a.play().catch(cleanup);
      if (maxDur > 0) {
        const fadeStartMs = Math.max(50, (maxDur - fadeOut) * 1000);
        entry.stopTimer = setTimeout(() => {
          const steps = 6;
          const stepMs = Math.max(15, (fadeOut * 1000) / steps);
          const initVol = a.volume;
          let count = 0;
          entry.fadeTimer = setInterval(() => {
            count++;
            a.volume = Math.max(0, initVol * (1 - count / steps));
            if (count >= steps) {
              try { a.pause(); } catch (_) {}
              cleanup();
            }
          }, stepMs);
        }, fadeStartMs);
      }
    };

    if (startTime > 0 && a.readyState < 1) {
      a.addEventListener('loadedmetadata', beginPlayback, { once: true });
      a.load();
    } else {
      beginPlayback();
    }
    return entry;
  }

  function applyBgmPlayback() {
    initBgmObjects();
    applyBgmVolumes();
    if (!unlocked) return;

    for (const [k, a] of Object.entries(bgmTracks)) {
      if (!paused && !musicMuted && k === currentBgmKey) {
        a.play().catch(() => {});
      } else {
        a.pause();
      }
    }

    if (ambAudio) {
      if (!paused && !musicMuted && currentBgmKey === 'bgmMenu') {
        ambAudio.play().catch(() => {});
      } else {
        ambAudio.pause();
      }
    }
  }

  function setBgm(trackKey, resetPos = false) {
    initBgmObjects();
    clearTimeout(resumeMenuTimer);
    if (trackKey === currentBgmKey && !resetPos) {
      applyBgmPlayback();
      return;
    }
    currentBgmKey = trackKey;
    if (resetPos && trackKey && bgmTracks[trackKey]) {
      try { bgmTracks[trackKey].currentTime = 0; } catch (_) {}
    }
    applyBgmPlayback();
  }

  function tone(freqStart, freqEnd, dur, type = 'sine', gain = 0.16, delay = 0) {
    const c = ensure();
    if (!c) return;
    const now = c.currentTime + delay;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), now + dur);
    g.gain.setValueAtTime(Math.max(0.0001, gain * sfxVolume), now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(g);
    g.connect(c.destination);
    osc.start(now);
    osc.stop(now + dur);
  }

  function noise(dur, gain = 0.14, filterFreq = 900, delay = 0) {
    const c = ensure();
    if (!c) return;
    const now = c.currentTime + delay;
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
    g.gain.setValueAtTime(Math.max(0.0001, gain * sfxVolume), now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(flt);
    flt.connect(g);
    g.connect(c.destination);
    src.start(now);
  }

  return {
    unlock(startBgm = true) {
      if (unlocked) return;
      unlocked = true;
      ensure();
      initBgmObjects();
      if (!currentBgmKey) {
        currentBgmKey = 'bgmMenu';
      }
      if (startBgm) applyBgmPlayback();
    },
    toggleMute() {
      muted = !muted;
      try { localStorage.setItem('penguin_sfx_muted', muted ? '1' : '0'); } catch (_) {}
      if (muted) stopAllClips();
      syncMuteButtons();
    },
    toggleMusic() {
      musicMuted = !musicMuted;
      try { localStorage.setItem('penguin_bgm_muted', musicMuted ? '1' : '0'); } catch (_) {}
      syncMuteButtons();
      applyBgmPlayback();
    },
    setSfxVolume(v) {
      sfxVolume = Math.max(0, Math.min(1, v));
      muted = sfxVolume <= 0.001;
      try {
        localStorage.setItem('penguin_sfx_vol', String(sfxVolume));
        localStorage.setItem('penguin_sfx_muted', muted ? '1' : '0');
      } catch (_) {}
      if (muted) stopAllClips();
      syncMuteButtons();
    },
    setMusicVolume(v) {
      musicVolume = Math.max(0, Math.min(1, v));
      musicMuted = musicVolume <= 0.001;
      try {
        localStorage.setItem('penguin_bgm_vol', String(musicVolume));
        localStorage.setItem('penguin_bgm_muted', musicMuted ? '1' : '0');
      } catch (_) {}
      syncMuteButtons();
      applyBgmPlayback();
    },
    setPaused(isPaused) {
      paused = isPaused;
      if (paused) stopAllClips();
      applyBgmPlayback();
    },
    playMenuMusic() {
      setBgm('bgmMenu', false);
    },
    playGameMusic() {
      setBgm('bgmPlay', false);
    },
    pauseMusicForGameOver() {
      clearTimeout(resumeMenuTimer);
      setBgm(null, false);
      resumeMenuTimer = setTimeout(() => {
        if (state === 'gameover') setBgm('bgmMenu', false);
      }, 2400);
    },
    stopTransient() {
      stopAllClips();
    },
    toss(combo = 0) {
      const base = 320 + Math.min(combo, 6) * 45;
      tone(base, base * 2.25, 0.16, 'triangle', 0.16);
      noise(0.06, 0.09, 1300);
    },
    catchFish(combo = 0, clutch = false) {
      const note = SCALE[Math.min(combo, SCALE.length - 1)];
      tone(note, note * 1.18, 0.11, 'sine', 0.17);
      tone(note * 1.25, note * 1.5, 0.15, 'triangle', 0.14, 0.055);
      // Crisp celebratory "yoink / catch" sound effect!
      if (clutch || combo >= 2) {
        playClip('whooo', {
          volume: 0.34,
          rate: 1.05,
          maxDur: 1.05,
          cooldown: 1600,
          fadeOut: 0.22,
        });
      } else {
        playClip('guraA', {
          volume: 0.36,
          rate: 0.98 + Math.min(combo, 4) * 0.06 + Math.random() * 0.06,
          maxDur: 0.5,
          cooldown: 220,
          fadeOut: 0.1,
        });
      }
    },
    goldenWave() {
      tone(523.25, 659.25, 0.16, 'triangle', 0.14, 0);
      tone(659.25, 783.99, 0.16, 'triangle', 0.14, 0.06);
      tone(783.99, 1046.5, 0.24, 'sine', 0.16, 0.12);
      playClip('whooo', { volume: 0.4, maxDur: 2.35, cooldown: 4500, fadeOut: 0.3 });
    },
    newBest() {
      playClip('whooo', { volume: 0.42, maxDur: 3.1, cooldown: 3000, fadeOut: 0.35 });
    },
    slap() {
      noise(0.11, 0.24, 1550);
      tone(240, 88, 0.09, 'square', 0.12);
    },
    quack(pitchMul = 1) {
      const f = (460 + Math.random() * 220) * pitchMul;
      tone(f, f * 0.68, 0.07, 'sawtooth', 0.05, 0.02);
      // Real funny penguin squawk (occasional chatter variant!)
      if (Math.random() < 0.25) {
        playClip('penguinChatter', {
          volume: 0.38,
          rate: 0.94 + Math.random() * 0.2,
          maxDur: 0.78,
          cooldown: 260,
        });
      } else {
        playClip('penguinSquawk', {
          volume: 0.52,
          rate: (0.9 + Math.random() * 0.25) * pitchMul,
          cooldown: 80,
        });
      }
    },
    stealLaugh() {
      if (Math.random() < 0.55) {
        playClip('riso', { volume: 0.44, startTime: 0.15, maxDur: 1.7, cooldown: 900 });
      } else {
        playClip('penguinChatter', { volume: 0.48, maxDur: 1.4, cooldown: 900 });
      }
    },
    boing() {
      tone(110, 290, 0.12, 'sine', 0.18);
      tone(290, 140, 0.16, 'sine', 0.14, 0.09);
      noise(0.08, 0.12, 480);
      playClip('waSeal', {
        volume: 0.5,
        rate: 0.94 + Math.random() * 0.18,
        maxDur: 0.95,
        cooldown: 200,
      });
    },
    sealArrive() {
      playClip('sealBark', {
        volume: 0.36,
        rate: 0.92 + Math.random() * 0.14,
        maxDur: 1.15,
        cooldown: 800,
        fadeOut: 0.22,
      });
    },
    whiff() { noise(0.07, 0.08, 720); },
    heavyThud() {
      tone(135, 48, 0.2, 'triangle', 0.22);
      noise(0.12, 0.16, 400);
    },
    splash(big = false) {
      noise(big ? 0.34 : 0.24, big ? 0.24 : 0.17, big ? 520 : 720);
      tone(big ? 160 : 240, 65, 0.16, 'sine', 0.09);
    },
    skid() {
      const now = performance.now();
      if (now - lastSkidTime < 190) return;
      lastSkidTime = now;
      noise(0.09, 0.065, 2800);
    },
    creak() {
      const now = performance.now();
      if (now - lastCreakTime < 1400) return;
      lastCreakTime = now;
      tone(92, 66, 0.24, 'sawtooth', 0.055);
    },
    heartbeat() {
      tone(78, 48, 0.11, 'sine', 0.13);
      tone(72, 44, 0.1, 'sine', 0.1, 0.13);
    },
    flop() { tone(250, 160, 0.07, 'sine', 0.09); },
    screech() {
      tone(1280, 910, 0.14, 'sawtooth', 0.045);
      playClip('seagullScreech', {
        volume: 0.36,
        rate: 0.96 + Math.random() * 0.1,
        maxDur: 2.05,
        cooldown: 1200,
        fadeOut: 0.35,
      });
    },
    bump() { tone(195, 78, 0.18, 'sawtooth', 0.15); },
    lose(kind = 'fish') {
      tone(380, 120, 0.36, 'sawtooth', 0.12);
      noise(0.32, 0.16, 480, 0.05);
      if (kind === 'fall') {
        playClip('scream', { volume: 0.45, maxDur: 1.65, fadeOut: 0.25 });
      } else if (kind === 'stolen' && Math.random() < 0.45) {
        playClip('kevin', { volume: 0.48, maxDur: 2.0 });
      } else {
        playClip('fishDeath', { volume: 0.56, maxDur: 2.0 });
      }
    },
  };
})();

// ============ VIEWPORT & 3D MATH ============
let W = window.innerWidth;
let H = window.innerHeight;
let dpr = 1;

function resize() {
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  W = (appEl && appEl.clientWidth) ? appEl.clientWidth : window.innerWidth;
  H = (appEl && appEl.clientHeight) ? appEl.clientHeight : window.innerHeight;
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

function getEdgeMargin(x, z, scale = 1) {
  const dist = Math.hypot(x, z);
  const maxR = getIceRadiusAtAngle(Math.atan2(z, x), scale);
  return maxR - dist; // > 0 inside, <= 0 outside
}

function isOnIce(x, z, scale = 1, margin = 0) {
  return getEdgeMargin(x, z, scale) >= -margin;
}

function iceToWorld(lx, ly, lz, rx, rz) {
  const cz = Math.cos(rz), sz = Math.sin(rz);
  const x1 = lx * cz - ly * sz;
  const y1 = lx * sz + ly * cz;
  const z1 = lz;
  const cx = Math.cos(rx), sx = Math.sin(rx);
  return [
    x1,
    y1 * cx - z1 * sx,
    y1 * sx + z1 * cx,
  ];
}

// ============ GAME STATE ============
let state = 'start'; // 'start' | 'playing' | 'paused' | 'dying' | 'gameover'
let pausedFromState = 'playing';
let time = 0;
let score = 0;
let best = 0;
let runStartBest = 0;
let newBestAchieved = false;
try { best = Number(localStorage.getItem('penguin_fish_best') || 0); } catch (_) {}
let totalKOs = 0;
let juggleKOs = 0;
let juggleCombo = 0;
let lastMeltChunkScore = 0;

// Juice & Camera feel
let shake = 0;
let hitstop = 0;
let timeScale = 1.0;
let slowMoTimer = 0;
let camZoom = 1.0;
let camFocusX = 0;
let camFocusZ = 0.35;
let heartbeatTimer = 0;
let pendingGameOver = null;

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
  squash: 0,      // > 0 wide squash, < 0 tall/forward stretch
  nearEdge: false,
  sweatTimer: 0,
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
  golden: false,
  trail: [],
};

let enemies = [];
let seagull = null;
let seagullCooldown = 11;
let spawnTimer = 1.1;

// Juice Visual FX Arrays
let particles = [];
let feathers = [];
let ripples = [];
let plumes = [];
let starbursts = [];
let skidMarks = [];
let shockwaves = [];
let iceChunks = [];
let popups = [];

const ORCA_QUOTES = ['10/10!', 'NGON!', 'TÕM ĐẸP!', 'QUÁ ĐÃ!', 'THÊM CON NỮA!'];

let snow = Array.from({ length: 44 }, () => ({
  x: Math.random() * 1400,
  y: Math.random() * 900,
  r: 1.2 + Math.random() * 2.2,
  vy: 26 + Math.random() * 34,
  vx: -10 - Math.random() * 18,
}));

const keys = {};
let mousePos = { x: W * 0.5, y: H * 0.5 };
let currentCam = makeCamera([0, 11.4, 13.8], [0, -0.45, 0.35], 44);

function resetGame(autoPlay = true) {
  state = autoPlay ? 'playing' : 'start';
  score = 0;
  runStartBest = best;
  newBestAchieved = false;
  totalKOs = 0;
  juggleKOs = 0;
  juggleCombo = 0;
  lastMeltChunkScore = 0;

  shake = 0;
  hitstop = 0;
  timeScale = 1.0;
  slowMoTimer = 0;
  camZoom = 1.0;
  camFocusX = 0;
  camFocusZ = 0.35;
  heartbeatTimer = 0;
  pendingGameOver = null;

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
  player.squash = 0;
  player.nearEdge = false;
  player.falling = false;
  player.fallRot = 0;

  fish.state = 'held';
  fish.x = 0; fish.y = 0.7; fish.z = 0.3;
  fish.vx = 0; fish.vy = 0; fish.vz = 0;
  fish.rot = 0;
  fish.thief = null;
  fish.golden = false;
  fish.trail = [];

  enemies = [];
  seagull = null;
  seagullCooldown = 11.5;
  spawnTimer = 0.9;

  particles = [];
  feathers = [];
  ripples = [];
  plumes = [];
  starbursts = [];
  skidMarks = [];
  shockwaves = [];
  iceChunks = [];
  popups = [];

  scoreVal.textContent = '0';
  scoreVal.classList.remove('new-best', 'pop');
  if (scoreDisplay) scoreDisplay.classList.toggle('hidden', !autoPlay);
  comboPill.classList.add('hidden');
  warningBanner.classList.add('hidden');
  panicVignette.style.opacity = '0';
  panicVignette.classList.remove('golden');
  startOverlay.classList.toggle('hidden', autoPlay);
  if (pauseOverlay) pauseOverlay.classList.add('hidden');
  gameOverOverlay.classList.add('hidden');
  if (newBestTag) newBestTag.classList.add('hidden');
  SFX.setPaused(false);
  SFX.stopTransient();
  if (autoPlay) {
    SFX.unlock(false);
    SFX.playGameMusic();
  } else {
    SFX.playMenuMusic();
  }
  updateActionBanner();
}

function addScore(pts) {
  score += pts;
  scoreVal.textContent = String(score);
  scoreVal.classList.remove('pop');
  void scoreVal.offsetWidth;
  scoreVal.classList.add('pop');
  if (score > best) {
    best = score;
    if (best > runStartBest) {
      newBestAchieved = true;
      scoreVal.classList.add('new-best');
    }
    try { localStorage.setItem('penguin_fish_best', String(best)); } catch (_) {}
  }
  // Break off a visible drifting ice chunk every 6 points!
  if (score - lastMeltChunkScore >= 6 && iceScale > CONFIG.ICE_MIN_SCALE + 0.01) {
    lastMeltChunkScore = score;
    spawnBrokenIceChunk();
  }
}

function triggerSlowMo(duration = 0.26, scale = 0.36) {
  slowMoTimer = Math.max(slowMoTimer, duration);
  timeScale = Math.min(timeScale, scale);
}

function addPopup(lx, ly, lz, text, color = '#fbbf24', big = false) {
  popups.push({ lx, ly, lz, text, color, big, life: big ? 1.15 : 0.92, maxLife: big ? 1.15 : 0.92 });
}

function addStarburst(lx, ly, lz, color = '#fef08a', size = 1.0) {
  starbursts.push({ lx, ly, lz, color, size, life: 0.24, maxLife: 0.24, rot: Math.random() * Math.PI });
}

function addFeathers(lx, ly, lz, count = 8) {
  const w = iceToWorld(lx, ly, lz, tiltX, tiltZ);
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 1.5 + Math.random() * 3.8;
    feathers.push({
      x: w[0], y: w[1], z: w[2],
      vx: Math.cos(a) * sp,
      vy: 2.2 + Math.random() * 3.4,
      vz: Math.sin(a) * sp,
      rot: Math.random() * Math.PI * 2,
      rotSpd: (Math.random() - 0.5) * 14,
      dark: Math.random() < 0.48,
      life: 0.85 + Math.random() * 0.45,
      maxLife: 1.3,
    });
  }
}

function addSplash(wx, wy, wz, count = 12, color = '#e0f2fe', big = false) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = (big ? 2.2 : 1.4) + Math.random() * (big ? 4.4 : 3.2);
    particles.push({
      x: wx, y: wy, z: wz,
      vx: Math.cos(a) * sp,
      vy: (big ? 4.2 : 2.5) + Math.random() * (big ? 5.2 : 4.2),
      vz: Math.sin(a) * sp,
      r: (big ? 0.14 : 0.1) + Math.random() * 0.14,
      life: 0.52 + Math.random() * 0.3,
      color,
    });
  }
  // Expanding water ripple rings!
  ripples.push({ x: wx, z: wz, r: 0.35, maxR: big ? 3.2 : 2.1, life: 0.65, maxLife: 0.65 });
  if (big) {
    ripples.push({ x: wx, z: wz, r: 0.15, maxR: 2.3, life: 0.85, maxLife: 0.85 });
  }
  // Tall white water plume!
  plumes.push({ x: wx, z: wz, h: big ? 2.8 : 1.75, w: big ? 0.85 : 0.52, life: 0.38, maxLife: 0.38 });
}

function addSnowSpray(lx, lz, vx, vz, count = 3) {
  const w = iceToWorld(lx, 0.12, lz, tiltX, tiltZ);
  for (let i = 0; i < count; i++) {
    particles.push({
      x: w[0], y: w[1], z: w[2],
      vx: -vx * 0.3 + (Math.random() - 0.5) * 1.6,
      vy: 1.1 + Math.random() * 1.6,
      vz: -vz * 0.3 + (Math.random() - 0.5) * 1.6,
      r: 0.06 + Math.random() * 0.06,
      life: 0.32 + Math.random() * 0.18,
      color: '#ffffff',
    });
  }
}

function spawnBrokenIceChunk() {
  const a = Math.random() * Math.PI * 2;
  const r = getIceRadiusAtAngle(a, iceScale);
  iceChunks.push({
    x: Math.cos(a) * (r + 0.2),
    z: Math.sin(a) * (r + 0.2),
    vx: Math.cos(a) * (0.9 + Math.random() * 0.6),
    vz: Math.sin(a) * (0.9 + Math.random() * 0.6),
    size: 0.45 + Math.random() * 0.35,
    rot: Math.random() * Math.PI,
    life: 4.0,
    maxLife: 4.0,
  });
  SFX.creak();
}

function triggerGoldenShockwave(lx, lz) {
  shockwaves.push({ lx, lz, r: 0.4, maxR: 4.2, life: 0.42, maxLife: 0.42 });
  SFX.goldenWave();
  shake = Math.max(shake, 10);
  camZoom = Math.min(1.12, camZoom + 0.055);
  addPopup(lx, 2.4, lz, 'SÓNG CÁ VÀNG!!', '#fde047', true);

  for (const e of enemies) {
    if (e.state !== 'active') continue;
    const dx = e.x - lx;
    const dz = e.z - lz;
    const d = Math.hypot(dx, dz) || 1;
    if (d < 4.5) {
      const nx = dx / d, nz = dz / d;
      if (e.type === 'penguin') {
        e.state = 'knocked';
        e.vx = nx * 10.5;
        e.vz = nz * 10.5;
        e.vy = 4.4;
        e.rotSpeed = 12;
        e.knockedByPlayer = true;
        addFeathers(e.x, 0.8, e.z, 6);
        SFX.quack(1.15);
      } else {
        e.vx += nx * 6.5;
        e.vz += nz * 6.5;
        e.wobbleAmp = 0.45;
      }
    }
  }
}

// Dramatic 0.75s slow-mo zoom on the disaster before showing the Game Over card!
function triggerGameOver(badgeText, titleText, reasonText, focusX = 0, focusZ = 0, loseKind = 'fish') {
  if (state === 'dying' || state === 'gameover') return;
  state = 'dying';
  SFX.pauseMusicForGameOver();
  SFX.lose(loseKind);
  shake = 15;
  warningBanner.classList.add('hidden');
  pendingGameOver = {
    timer: 0.75,
    badgeText,
    titleText,
    reasonText,
    focusX,
    focusZ,
  };
}

function finalizeGameOver() {
  if (!pendingGameOver) return;
  const p = pendingGameOver;
  pendingGameOver = null;
  state = 'gameover';
  goBadge.textContent = p.badgeText;
  goTitle.textContent = p.titleText;
  goReason.textContent = p.reasonText;
  goScore.textContent = String(score);
  goBest.textContent = String(best);
  goKOs.textContent = String(totalKOs);
  if (newBestTag) {
    newBestTag.classList.toggle('hidden', !newBestAchieved);
  }
  if (newBestAchieved) {
    setTimeout(() => {
      if (state === 'gameover') SFX.newBest();
    }, 900);
  }
  gameOverOverlay.classList.remove('hidden');
}

function updateCursorState() {
  if (!canvas) return;
  canvas.classList.remove('cursor-aim', 'cursor-slap', 'cursor-fist');
  if (player.slapTimer > 0) {
    canvas.classList.add('cursor-fist');
  } else if (fish.state === 'held') {
    canvas.classList.add('cursor-aim');
  } else {
    canvas.classList.add('cursor-slap');
  }
}

function updateActionBanner() {
  updateCursorState();
}

function togglePauseMenu(forceState = null) {
  if (state === 'dying') return;
  const shouldPause = forceState !== null ? forceState : state !== 'paused';
  if (shouldPause) {
    if (state === 'paused') return;
    pausedFromState = state;
    state = 'paused';
    keys['w'] = keys['a'] = keys['s'] = keys['d'] = false;
    keys['arrowup'] = keys['arrowdown'] = keys['arrowleft'] = keys['arrowright'] = false;
    SFX.setPaused(true);
    if (window.DefenseMode && gameMode === 'defense') window.DefenseMode.setPaused(true);
    if (pauseOverlay) pauseOverlay.classList.remove('hidden');
  } else {
    if (state !== 'paused') return;
    state = pausedFromState;
    if (pauseOverlay) pauseOverlay.classList.add('hidden');
    if (window.DefenseMode && gameMode === 'defense') window.DefenseMode.setPaused(false);
    SFX.setPaused(false);
  }
}

// ============ CORE 1-BUTTON ACTION (KIỂU A) ============
function handleSmartAction(aimWorld = null, isTouchAction = false) {
  if (state === 'start') {
    resetGame(true);
    return;
  }
  if (state === 'gameover') {
    resetGame(true);
    return;
  }
  if (state !== 'playing' || player.falling || player.stunTimer > 0) return;

  if (aimWorld) {
    const dx = aimWorld.x - player.x;
    const dz = aimWorld.z - player.z;
    if (Math.hypot(dx, dz) > 0.25) {
      player.facingAngle = Math.atan2(dz, dx);
    }
  }

  // CASE 1: Holding fish -> TOSS IT HIGH!
  if (fish.state === 'held') {
    fish.state = 'airborne';
    fish.x = player.x;
    fish.z = player.z;
    fish.y = 1.05;
    fish.trail = [];

    const toCenterX = -player.x * 0.28;
    const toCenterZ = -player.z * 0.28;
    fish.vx = player.vx * 0.25 + toCenterX;
    fish.vz = player.vz * 0.25 + toCenterZ;
    fish.vy = CONFIG.FISH_TOSS_VY;
    player.pickupCooldown = 0.35;
    player.squash = -0.32; // tall stretch upward!
    juggleKOs = 0;

    SFX.toss(juggleCombo);
    addPopup(player.x, 1.85, player.z, fish.golden ? 'TUNG CÁ VÀNG!' : 'TUNG CÁ!', fish.golden ? '#fde047' : '#38bdf8');
    updateActionBanner();
    return;
  }

  // CASE 2: Free hands -> FLIPPER SLAP!
  if (player.slapCooldown > 0) return;

  if (!aimWorld) {
    let bestD = CONFIG.SLAP_RANGE + (isTouchAction ? 1.25 : 0.55);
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
  player.squash = 0.34; // snappy lunge squash!
  updateCursorState();

  // Volley bonus: slap fish right before it hits ice to keep juggling!
  if (fish.state === 'airborne' && fish.vy < 0 && fish.y < 1.75) {
    const fd = Math.hypot(fish.x - player.x, fish.z - player.z);
    if (fd < CONFIG.FISH_CATCH_RADIUS + 0.48) {
      fish.vy = CONFIG.FISH_TOSS_VY * 0.98;
      fish.vx = -fish.x * 0.3;
      fish.vz = -fish.z * 0.3;
      juggleCombo++;
      if (juggleCombo >= CONFIG.GOLDEN_COMBO_THRESHOLD) fish.golden = true;
      addScore(2);
      SFX.toss(juggleCombo);
      addStarburst(fish.x, fish.y, fish.z, '#fde047', 1.0);
      addPopup(fish.x, 2.2, fish.z, `TUNG NỐI x${juggleCombo}!`, '#fde047', true);
      comboVal.textContent = `x${juggleCombo}`;
      comboPill.classList.remove('hidden');
      camZoom = Math.min(1.1, camZoom + 0.035);
    }
  }

  let hitAny = false;
  let hitCount = 0;
  const fx = Math.cos(player.slapAngle);
  const fz = Math.sin(player.slapAngle);

  for (const e of enemies) {
    if (e.state !== 'active') continue;
    const dx = e.x - player.x;
    const dz = e.z - player.z;
    const dist = Math.hypot(dx, dz);
    const reach = CONFIG.SLAP_RANGE + (e.type === 'seal' ? 0.55 : 0.18);
    if (dist > reach) continue;

    const dirDot = dist > 0.01 ? (dx * fx + dz * fz) / dist : 1;
    if (dirDot < -0.15 && dist > 1.05) continue;

    hitAny = true;
    hitCount++;
    const nx = dist > 0.01 ? dx / dist : fx;
    const nz = dist > 0.01 ? dz / dist : fz;

    if (e.type === 'penguin') {
      // Clutch rescue from thief penguin!
      if (fish.state === 'stolen' && fish.thief === e) {
        fish.state = 'airborne';
        fish.thief = null;
        fish.x = e.x; fish.z = e.z; fish.y = 1.25;
        fish.vy = 9.4;
        fish.vx = -e.x * 0.45;
        fish.vz = -e.z * 0.45;
        triggerSlowMo(0.28, 0.35);
        addStarburst(e.x, 1.2, e.z, '#4ade80', 1.45);
        addPopup(e.x, 2.4, e.z, 'CỨU CÁ THẦN SẦU!', '#4ade80', true);
        updateActionBanner();
      } else {
        addStarburst(e.x, 0.9, e.z, '#fef08a', 1.05);
        const words = ['BỐP!', 'QUẠC!', 'NOOT!', 'CHÁT!'];
        addPopup(e.x, 1.6, e.z, words[Math.floor(Math.random() * words.length)], '#fb923c');
      }

      e.state = 'knocked';
      e.vx = nx * 12.0;
      e.vz = nz * 12.0;
      e.vy = 4.9;
      e.rotSpeed = 13;
      e.knockedByPlayer = true;
      addFeathers(e.x, 0.8, e.z, 9);
      hitstop = 0.042;
      shake = 9;
      camZoom = Math.min(1.11, camZoom + 0.045);
      SFX.slap();
      SFX.quack(0.9 + Math.random() * 0.35);
    } else if (e.type === 'seal') {
      e.hp -= 1;
      e.wobbleAmp = 0.52;
      e.wobblePhase = 0;
      e.shockTimer = 0.45;
      const shove = e.hp <= 0 ? 11.0 : 6.8;
      e.vx = nx * shove;
      e.vz = nz * shove;
      e.vy = e.hp <= 0 ? 3.5 : 1.7;
      if (e.hp <= 0) {
        e.state = 'knocked';
        e.rotSpeed = 6.5;
        e.knockedByPlayer = true;
        addStarburst(e.x, 1.1, e.z, '#facc15', 1.5);
        addPopup(e.x, 2.0, e.z, 'BAY HẢI CẨU!', '#facc15', true);
        camZoom = Math.min(1.12, camZoom + 0.06);
      } else {
        addStarburst(e.x, 0.9, e.z, '#fde68a', 1.1);
        addPopup(e.x, 1.7, e.z, `BOING! (${e.hp} phát nữa)`, '#fde68a');
        camZoom = Math.min(1.08, camZoom + 0.03);
      }
      player.vx -= nx * 2.2;
      player.vz -= nz * 2.2;
      hitstop = 0.05;
      shake = 11;
      SFX.boing();
    }
  }

  if (hitCount >= 2) {
    addPopup(player.x, 2.5, player.z, `TÁT ĐÔI x${hitCount}!!`, '#fde047', true);
  }

  if (!hitAny) {
    player.vx += fx * 2.4;
    player.vz += fz * 2.4;
    SFX.whiff();
  }
}

// ============ MOBILE TILT, ROTATION LOCK & TOUCH-ANYWHERE CONTROLLER ============
const MOBILE = (() => {
  const isTouch =
    ('ontouchstart' in window) ||
    (navigator.maxTouchPoints > 0) ||
    (window.matchMedia && window.matchMedia('(pointer: coarse)').matches);

  if (isTouch) {
    document.body.classList.add('is-touch');
  }

  const hasOrientation = typeof window.DeviceOrientationEvent !== 'undefined';
  const hasMotion = typeof window.DeviceMotionEvent !== 'undefined';
  const needsOrientPerm =
    hasOrientation && typeof window.DeviceOrientationEvent.requestPermission === 'function';
  const needsMotionPerm =
    hasMotion && typeof window.DeviceMotionEvent.requestPermission === 'function';
  const needsPermissionFn = needsOrientPerm || needsMotionPerm;

  let mode = 'tilt'; // 'tilt' | 'drag' | 'off'
  let userForcedMode = false;
  let sens = 1.0; // 0.4 .. 2.0
  let rotLocked = false;
  let lockedOrientation = null; // 'portrait' | 'landscape'
  let lockedAngle = 0;
  try {
    const savedMode = localStorage.getItem('penguin_tilt_mode');
    if (savedMode === 'tilt' || savedMode === 'drag' || savedMode === 'off') mode = savedMode;
    const savedSens = localStorage.getItem('penguin_tilt_sens');
    if (savedSens !== null) sens = Math.max(0.4, Math.min(2.0, Number(savedSens) || 1.0));
  } catch (_) {}

  let listening = false;
  let sensorSource = null; // 'orientation' | 'motion' | null
  let sensorSeen = false;
  let noSensorTimer = null;
  let permissionState = (hasOrientation || hasMotion)
    ? (needsPermissionFn ? 'prompt' : 'granted')
    : 'unsupported';

  let rawBeta = 0;
  let rawGamma = 0;
  let baseBeta = 0;
  let baseGamma = 0;
  let pendingRecalibrate = true;

  let smoothX = 0;
  let smoothZ = 0;
  let lastStatusUpdate = 0;

  // Fallback invisible drag state
  let dragId = null;
  let dragStartX = 0;
  let dragStartY = 0;
  let dragStartTime = 0;
  let dragMoved = false;
  let dragIX = 0;
  let dragIZ = 0;

  function getScreenAngle() {
    if (window.screen && window.screen.orientation && typeof window.screen.orientation.angle === 'number') {
      return ((window.screen.orientation.angle % 360) + 360) % 360;
    }
    if (typeof window.orientation === 'number') {
      return ((window.orientation % 360) + 360) % 360;
    }
    return 0;
  }

  function getCurrentOrientationKind() {
    const rectW = window.innerWidth;
    const rectH = window.innerHeight;
    return rectW >= rectH ? 'landscape' : 'portrait';
  }

  function applySoftwareRotationLock() {
    if (!appEl) return;
    appEl.classList.remove('rot-locked-cw', 'rot-locked-ccw');
    if (!rotLocked || !lockedOrientation) return;

    const currentKind = getCurrentOrientationKind();
    if (currentKind !== lockedOrientation) {
      // Counter-rotate #app 90deg so the user's locked layout stays upright
      const delta = ((getScreenAngle() - lockedAngle) % 360 + 360) % 360;
      if (delta === 90) {
        appEl.classList.add('rot-locked-ccw');
      } else {
        appEl.classList.add('rot-locked-cw');
      }
    }
    resize();
  }

  function updateRotationUI() {
    if (rotLockBtn) {
      rotLockBtn.classList.toggle('locked', rotLocked);
      rotLockBtn.setAttribute('aria-pressed', rotLocked ? 'true' : 'false');
    }
    if (rotLockIcon) rotLockIcon.textContent = rotLocked ? '🔒' : '🔓';
    if (rotLockText) rotLockText.textContent = rotLocked ? 'KHÓA' : 'XOAY';
    if (rotLockPauseBtn) {
      rotLockPauseBtn.textContent = rotLocked
        ? '🔒 ĐÃ KHÓA XOAY'
        : '🔓 TỰ XOAY';
    }
  }

  async function toggleRotationLock() {
    rotLocked = !rotLocked;
    if (rotLocked) {
      lockedOrientation = getCurrentOrientationKind();
      lockedAngle = getScreenAngle();
      try {
        if (window.screen && window.screen.orientation && window.screen.orientation.lock) {
          await window.screen.orientation.lock(lockedOrientation);
        }
      } catch (_) {
        // iOS Safari or non-fullscreen web blocks native lock -> software lock handles it!
      }
      applySoftwareRotationLock();
    } else {
      lockedOrientation = null;
      try {
        if (window.screen && window.screen.orientation && window.screen.orientation.unlock) {
          window.screen.orientation.unlock();
        }
      } catch (_) {}
      applySoftwareRotationLock();
    }
    updateRotationUI();
  }

  function updateUI() {
    if (tiltSensSlider) tiltSensSlider.value = String(Math.round(sens * 100));
    if (tiltModeBtn) {
      if (mode === 'tilt') {
        tiltModeBtn.textContent = 'NGHIÊNG';
        tiltModeBtn.classList.remove('muted');
      } else if (mode === 'drag') {
        tiltModeBtn.textContent = 'CHẠM KÉO';
        tiltModeBtn.classList.remove('muted');
      } else {
        tiltModeBtn.textContent = 'TẮT';
        tiltModeBtn.classList.add('muted');
      }
    }
    if (recalibrateBtn) {
      recalibrateBtn.disabled = mode !== 'tilt' || permissionState === 'unsupported';
    }
    if (mobileHintText) {
      if (mode === 'tilt' && sensorSeen) {
        mobileHintText.textContent = '📱 Nghiêng máy di chuyển • Chạm màn hình tung / tát';
      } else if (mode === 'tilt' && !sensorSeen) {
        mobileHintText.textContent = '📱 Nghiêng máy (hoặc kéo chạm nếu chưa có cảm biến)';
      } else if (mode === 'drag') {
        mobileHintText.textContent = '👆 Kéo màn hình di chuyển • Chạm nhanh tung / tát';
      } else {
        mobileHintText.textContent = '👆 Chạm màn hình để tung cá / tát';
      }
    }
    if (tiltStatus) {
      if (mode === 'off') {
        tiltStatus.textContent = 'Đã tắt cảm biến nghiêng';
      } else if (mode === 'drag') {
        tiltStatus.textContent = permissionState === 'denied'
          ? 'Đã từ chối quyền cảm biến — đang dùng kéo chạm'
          : permissionState === 'unsupported' || !sensorSeen
            ? 'Không nhận được cảm biến nghiêng — đang dùng kéo chạm'
            : 'Đang dùng chế độ kéo màn hình để di chuyển';
      } else if (permissionState === 'prompt') {
        tiltStatus.textContent = 'Nhấn CHƠI NGAY hoặc ĐẶT LẠI GÓC để bật cảm biến';
      } else if (permissionState === 'denied') {
        tiltStatus.textContent = 'Bị chặn quyền cảm biến — đang dùng kéo chạm';
      } else if (permissionState === 'unsupported') {
        tiltStatus.textContent = 'Thiết bị không có cảm biến nghiêng';
      } else if (sensorSeen) {
        tiltStatus.textContent =
          `OK (${sensorSource === 'motion' ? 'gia tốc' : 'con quay'}) • β=${Math.round(rawBeta - baseBeta)}° γ=${Math.round(rawGamma - baseGamma)}°`;
      } else {
        tiltStatus.textContent = 'Đang dò cảm biến... (có thể kéo chạm để chơi ngay)';
      }
    }
    updateRotationUI();
  }

  function handleTiltSample(beta, gamma, source) {
    if (typeof beta !== 'number' || typeof gamma !== 'number' || Number.isNaN(beta) || Number.isNaN(gamma)) return;
    if (source === 'motion' && sensorSource === 'orientation') return; // Prefer orientation when available
    rawBeta = beta;
    rawGamma = gamma;
    sensorSource = source;
    if (!sensorSeen) {
      sensorSeen = true;
      if (noSensorTimer) {
        clearTimeout(noSensorTimer);
        noSensorTimer = null;
      }
      if (!userForcedMode && mode === 'drag' && permissionState === 'granted') {
        mode = 'tilt';
      }
      pendingRecalibrate = true;
      updateUI();
    }
    if (pendingRecalibrate) {
      baseBeta = rawBeta;
      baseGamma = rawGamma;
      pendingRecalibrate = false;
    }
    const now = performance.now();
    if (state === 'paused' && now - lastStatusUpdate > 200) {
      lastStatusUpdate = now;
      updateUI();
    }
  }

  function onOrientation(e) {
    handleTiltSample(e.beta, e.gamma, 'orientation');
  }

  function onMotion(e) {
    const g = e.accelerationIncludingGravity;
    if (!g || g.x === null || g.y === null || g.z === null) return;
    // Derive pitch (beta) and roll (gamma) in degrees from gravity vector
    const gx = g.x;
    const gy = g.y;
    const gz = g.z;
    const gamma = Math.atan2(-gx, Math.sqrt(gy * gy + gz * gz)) * (180 / Math.PI);
    const beta = Math.atan2(-gy, -gz) * (180 / Math.PI);
    handleTiltSample(beta, gamma, 'motion');
  }

  function startListening() {
    if (listening) return;
    listening = true;
    if (hasOrientation) {
      window.addEventListener('deviceorientation', onOrientation, true);
      window.addEventListener('deviceorientationabsolute', onOrientation, true);
    }
    if (hasMotion) {
      window.addEventListener('devicemotion', onMotion, true);
    }
    if (isTouch && !sensorSeen && !noSensorTimer) {
      noSensorTimer = setTimeout(() => {
        noSensorTimer = null;
        if (!sensorSeen && !userForcedMode && mode === 'tilt') {
          mode = 'drag';
          updateUI();
        }
      }, 1800);
    }
  }

  async function requestPermissionAndStart() {
    if (!hasOrientation && !hasMotion) {
      permissionState = 'unsupported';
      if (isTouch && !userForcedMode) {
        mode = 'drag';
        saveSettings();
      }
      updateUI();
      return false;
    }

    if (needsPermissionFn && permissionState !== 'granted') {
      let granted = false;
      try {
        if (needsOrientPerm) {
          const r1 = await window.DeviceOrientationEvent.requestPermission();
          if (r1 === 'granted') granted = true;
        }
        if (needsMotionPerm) {
          const r2 = await window.DeviceMotionEvent.requestPermission();
          if (r2 === 'granted') granted = true;
        }
      } catch (_) {
        granted = false;
      }
      if (granted) {
        permissionState = 'granted';
        startListening();
        pendingRecalibrate = true;
        updateUI();
        return true;
      }
      permissionState = 'denied';
      if (!userForcedMode) {
        mode = 'drag';
        saveSettings();
      }
      updateUI();
      return false;
    }

    permissionState = 'granted';
    startListening();
    pendingRecalibrate = true;
    updateUI();
    return true;
  }

  function recalibrate() {
    if (sensorSeen) {
      baseBeta = rawBeta;
      baseGamma = rawGamma;
      pendingRecalibrate = false;
    } else {
      pendingRecalibrate = true;
    }
    smoothX = 0;
    smoothZ = 0;
    updateUI();
    if (tiltStatus && sensorSeen) {
      tiltStatus.textContent = 'Đã đặt lại góc cân bằng!';
    }
  }

  function saveSettings() {
    try {
      localStorage.setItem('penguin_tilt_mode', mode);
      localStorage.setItem('penguin_tilt_sens', String(sens));
    } catch (_) {}
  }

  function setSensitivity(val) {
    sens = Math.max(0.4, Math.min(2.0, val));
    saveSettings();
    updateUI();
  }

  function cycleMode() {
    userForcedMode = true;
    if (mode === 'tilt') {
      mode = 'drag';
    } else if (mode === 'drag') {
      mode = 'off';
    } else {
      mode = 'tilt';
      requestPermissionAndStart();
    }
    dragId = null;
    dragIX = 0;
    dragIZ = 0;
    smoothX = 0;
    smoothZ = 0;
    saveSettings();
    updateUI();
  }

  function getMoveVector(dt) {
    // Allow drag-to-move whenever in drag mode OR while sensor hasn't fired yet
    if (dragId !== null && (mode === 'drag' || (mode === 'tilt' && !sensorSeen))) {
      return { ix: dragIX, iz: dragIZ };
    }
    if (mode !== 'tilt' || !sensorSeen) {
      smoothX = 0;
      smoothZ = 0;
      return { ix: 0, iz: 0 };
    }

    let dBeta = rawBeta - baseBeta;
    let dGamma = rawGamma - baseGamma;
    // Wrap deltas into [-180, 180]
    if (dBeta > 180) dBeta -= 360;
    if (dBeta < -180) dBeta += 360;
    if (dGamma > 180) dGamma -= 360;
    if (dGamma < -180) dGamma += 360;

    const angle = rotLocked ? lockedAngle : getScreenAngle();

    let sx = 0;
    let sz = 0;
    if (angle === 90) {
      sx = dBeta;
      sz = -dGamma;
    } else if (angle === 270) {
      sx = -dBeta;
      sz = dGamma;
    } else if (angle === 180) {
      sx = -dGamma;
      sz = -dBeta;
    } else {
      sx = dGamma;
      sz = dBeta;
    }

    const deadzone = 2.8;
    const maxDeg = Math.max(9, 20 / sens);
    const applyCurve = (v) => {
      const av = Math.abs(v);
      if (av <= deadzone) return 0;
      const norm = Math.min(1, (av - deadzone) / (maxDeg - deadzone));
      return Math.sign(v) * norm;
    };

    let tx = applyCurve(sx);
    let tz = applyCurve(sz);
    const len = Math.hypot(tx, tz);
    if (len > 1) {
      tx /= len;
      tz /= len;
    }

    const alpha = 1 - Math.pow(0.0005, dt);
    smoothX += (tx - smoothX) * alpha;
    smoothZ += (tz - smoothZ) * alpha;
    return { ix: smoothX, iz: smoothZ };
  }

  function onPointerDown(e) {
    // When sensor isn't ready yet or in drag mode, support drag-move + short tap to slap/toss
    if (mode === 'drag' || (mode === 'tilt' && !sensorSeen)) {
      dragId = e.pointerId;
      dragStartX = e.clientX;
      dragStartY = e.clientY;
      dragStartTime = performance.now();
      dragMoved = false;
      dragIX = 0;
      dragIZ = 0;
      return;
    }
    // Active tilt or off mode: tap ANYWHERE to toss/slap with aim-assist immediately!
    handleSmartAction(null, true);
  }

  function onPointerMove(e) {
    if (dragId !== e.pointerId) return;
    let dx = e.clientX - dragStartX;
    let dy = e.clientY - dragStartY;
    if (appEl && appEl.classList.contains('rot-locked-cw')) {
      const tmp = dx; dx = dy; dy = -tmp;
    } else if (appEl && appEl.classList.contains('rot-locked-ccw')) {
      const tmp = dx; dx = -dy; dy = tmp;
    }
    const dist = Math.hypot(dx, dy);
    if (dist > 14) dragMoved = true;
    const maxRadius = 56;
    if (dist > 8) {
      const mag = Math.min(1, (dist - 8) / (maxRadius - 8));
      dragIX = (dx / dist) * mag;
      dragIZ = (dy / dist) * mag;
    } else {
      dragIX = 0;
      dragIZ = 0;
    }
  }

  function onPointerUp(e) {
    if (dragId !== e.pointerId) return;
    const elapsed = performance.now() - dragStartTime;
    const wasTap = !dragMoved && elapsed < 320;
    dragId = null;
    dragIX = 0;
    dragIZ = 0;
    if (wasTap) {
      handleSmartAction(null, true);
    }
  }

  function onOrientationChange() {
    applySoftwareRotationLock();
    resize();
    if (mode === 'tilt' && !rotLocked) {
      pendingRecalibrate = true;
      smoothX = 0;
      smoothZ = 0;
    }
    updateUI();
  }

  window.addEventListener('orientationchange', onOrientationChange);
  window.addEventListener('resize', () => {
    if (rotLocked) applySoftwareRotationLock();
  });
  if (window.screen && window.screen.orientation && window.screen.orientation.addEventListener) {
    window.screen.orientation.addEventListener('change', onOrientationChange);
  }

  if ((hasOrientation || hasMotion) && !needsPermissionFn && mode === 'tilt') {
    startListening();
  }
  updateUI();

  return {
    isTouch,
    requestPermissionAndStart,
    recalibrate,
    toggleRotationLock,
    setSensitivity,
    cycleMode,
    getMoveVector,
    onPointerDown,
    onPointerMove,
    onPointerUp,
  };
})();

// ============ INPUT EVENTS ============
window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  const startingFromKey = (e.key === ' ' && (state === 'start' || state === 'gameover')) || (k === 'r' && state !== 'start');
  SFX.unlock(!startingFromKey);
  keys[k] = true;
  if ((e.key === 'Escape' || k === 'p') && !e.repeat) {
    e.preventDefault();
    togglePauseMenu();
  } else if (gameMode === 'defense' && state === 'playing' && window.DefenseMode && !e.repeat) {
    if (window.DefenseMode.handleKey(k)) {
      e.preventDefault();
      return;
    }
  } else if (e.key === ' ') {
    e.preventDefault();
    if (!e.repeat) {
      if (state === 'paused') togglePauseMenu(false);
      else if (gameMode === 'defense') startSelectedMode(true);
      else handleSmartAction(null);
    }
  } else if (k === 'r' && !e.repeat && state !== 'start') {
    startSelectedMode(true);
  } else if (k === 'm' && !e.repeat) {
    SFX.toggleMusic();
  } else if (k === 'n' && !e.repeat) {
    SFX.toggleMute();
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
  SFX.unlock();
  if (state === 'paused') return;
  if (gameMode === 'defense' && state === 'playing' && window.DefenseMode) {
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    window.DefenseMode.handlePointerDown(mx, my);
    return;
  }
  if (e.pointerType === 'touch') {
    MOBILE.onPointerDown(e);
    return;
  }
  if (e.button !== 0) return;
  const rect = canvas.getBoundingClientRect();
  const mx = e.clientX - rect.left;
  const my = e.clientY - rect.top;
  const worldPt = screenToIcePlane(currentCam, mx, my);
  handleSmartAction(worldPt, false);
});

window.addEventListener('pointermove', (e) => {
  if (e.pointerType === 'touch') MOBILE.onPointerMove(e);
});
window.addEventListener('pointerup', (e) => {
  if (e.pointerType === 'touch') MOBILE.onPointerUp(e);
});
window.addEventListener('pointercancel', (e) => {
  if (e.pointerType === 'touch') MOBILE.onPointerUp(e);
});

if (menuBtn) menuBtn.addEventListener('click', () => { SFX.unlock(); togglePauseMenu(); });
if (resumeBtn) resumeBtn.addEventListener('click', () => { SFX.unlock(); togglePauseMenu(false); });
if (musicBtn) musicBtn.addEventListener('click', () => { SFX.unlock(); SFX.toggleMusic(); });
soundBtn.addEventListener('click', () => { SFX.unlock(); SFX.toggleMute(); });
if (musicVolSlider) {
  musicVolSlider.addEventListener('input', (e) => {
    SFX.unlock();
    SFX.setMusicVolume(Number(e.target.value) / 100);
  });
}
if (sfxVolSlider) {
  sfxVolSlider.addEventListener('input', (e) => {
    SFX.unlock();
    SFX.setSfxVolume(Number(e.target.value) / 100);
  });
}
if (tiltSensSlider) {
  tiltSensSlider.addEventListener('input', (e) => {
    MOBILE.setSensitivity(Number(e.target.value) / 100);
  });
}
if (tiltModeBtn) {
  tiltModeBtn.addEventListener('click', () => {
    SFX.unlock();
    MOBILE.cycleMode();
  });
}
if (recalibrateBtn) {
  recalibrateBtn.addEventListener('click', () => {
    SFX.unlock();
    MOBILE.requestPermissionAndStart().then(() => MOBILE.recalibrate());
  });
}
if (rotLockBtn) {
  rotLockBtn.addEventListener('click', () => {
    SFX.unlock();
    MOBILE.toggleRotationLock();
  });
}
if (rotLockPauseBtn) {
  rotLockPauseBtn.addEventListener('click', () => {
    SFX.unlock();
    MOBILE.toggleRotationLock();
  });
}
// ============ MODE SWITCHER (CLASSIC <-> ANTARCTIC DEFENSE) ============
let gameMode = 'classic'; // 'classic' | 'defense'
const modeClassicBtn = document.getElementById('modeClassicBtn');
const modeDefenseBtn = document.getElementById('modeDefenseBtn');
const switchModeBtn = document.getElementById('switchModeBtn');
const startGuideClassic = document.getElementById('startGuideClassic');
const startGuideClassicMobile = document.getElementById('startGuideClassicMobile');
const startGuideDefense = document.getElementById('startGuideDefense');

function applyModeUI() {
  const isDef = gameMode === 'defense';
  if (modeClassicBtn) {
    modeClassicBtn.classList.toggle('active', !isDef);
    modeClassicBtn.setAttribute('aria-selected', String(!isDef));
  }
  if (modeDefenseBtn) {
    modeDefenseBtn.classList.toggle('active', isDef);
    modeDefenseBtn.setAttribute('aria-selected', String(isDef));
  }
  if (startGuideDefense) startGuideDefense.classList.toggle('hidden', !isDef);
  if (startGuideClassic) startGuideClassic.classList.toggle('hidden', isDef);
  if (startGuideClassicMobile) startGuideClassicMobile.classList.toggle('hidden', isDef);
}

function setGameMode(mode) {
  gameMode = mode === 'defense' ? 'defense' : 'classic';
  applyModeUI();
  if (window.DefenseMode) {
    window.DefenseMode.setActive(gameMode === 'defense' && state !== 'start');
  }
}

function startSelectedMode(autoPlay = true) {
  if (pauseOverlay) pauseOverlay.classList.add('hidden');
  if (startOverlay) startOverlay.classList.add('hidden');
  if (gameOverOverlay) gameOverOverlay.classList.add('hidden');
  SFX.setPaused(false);
  if (gameMode === 'defense' && window.DefenseMode) {
    state = autoPlay ? 'playing' : 'start';
    window.DefenseMode.bindDeps({ SFX, MOBILE, keys });
    window.DefenseMode.setActive(true);
    window.DefenseMode.reset();
    SFX.setMusicMode('play');
  } else {
    if (window.DefenseMode) window.DefenseMode.setActive(false);
    resetGame(autoPlay);
  }
}

if (modeClassicBtn) modeClassicBtn.addEventListener('click', () => { SFX.unlock(); setGameMode('classic'); });
if (modeDefenseBtn) modeDefenseBtn.addEventListener('click', () => { SFX.unlock(); setGameMode('defense'); });
if (switchModeBtn) {
  switchModeBtn.addEventListener('click', () => {
    SFX.unlock();
    const next = gameMode === 'classic' ? 'defense' : 'classic';
    setGameMode(next);
    startSelectedMode(true);
  });
}
applyModeUI();

restartBtn.addEventListener('click', () => { SFX.unlock(false); MOBILE.recalibrate(); startSelectedMode(true); });
playBtn.addEventListener('click', () => {
  SFX.unlock(false);
  MOBILE.requestPermissionAndStart().then(() => MOBILE.recalibrate());
  startSelectedMode(true);
});
retryBtn.addEventListener('click', () => {
  SFX.unlock(false);
  MOBILE.recalibrate();
  startSelectedMode(true);
});

// ============ ENEMY SPAWNING (360°) ============
function spawnEnemy() {
  const angle = Math.random() * Math.PI * 2;
  const sealCount = enemies.filter(e => e.type === 'seal' && e.state !== 'knocked').length;
  const isSeal = score >= 3 && sealCount < 2 && Math.random() < Math.min(0.32, 0.16 + score * 0.008);

  const edgeR = getIceRadiusAtAngle(angle, iceScale);
  const spawnR = edgeR + 1.85;

  enemies.push({
    type: isSeal ? 'seal' : 'penguin',
    state: 'telegraph',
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
    wobbleAmp: 0,
    wobblePhase: 0,
    shockTimer: 0,
    rot: 0,
    rotSpeed: 0,
    knockedByPlayer: false,
    waddle: Math.random() * 6,
  });
}

function spawnSeagull() {
  const angle = Math.random() * Math.PI * 2;
  const offset = (Math.random() - 0.5) * 2.2;
  const perpX = -Math.sin(angle) * offset;
  const perpZ = Math.cos(angle) * offset;
  const dist = 12.5;

  seagull = {
    phase: 'warn',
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
function update(rawDt) {
  if (state === 'paused') return;

  // Snowflakes always move in real time
  for (const s of snow) {
    s.x += s.vx * rawDt;
    s.y += s.vy * rawDt;
    if (s.y > H + 10) { s.y = -10; s.x = Math.random() * W; }
    if (s.x < -10) s.x = W + 10;
  }

  if (shake > 0) shake = Math.max(0, shake - rawDt * 34);

  // Smooth camera zoom & focus recovery
  if (state === 'dying' && pendingGameOver) {
    camZoom += (1.28 - camZoom) * Math.min(1, rawDt * 5.5);
    camFocusX += (pendingGameOver.focusX - camFocusX) * Math.min(1, rawDt * 5.5);
    camFocusZ += (pendingGameOver.focusZ - camFocusZ) * Math.min(1, rawDt * 5.5);
    pendingGameOver.timer -= rawDt;
    if (pendingGameOver.timer <= 0) {
      finalizeGameOver();
    }
  } else {
    camZoom += (1.0 - camZoom) * Math.min(1, rawDt * 7.0);
    camFocusX += (0 - camFocusX) * Math.min(1, rawDt * 5.0);
    camFocusZ += (0.35 - camFocusZ) * Math.min(1, rawDt * 5.0);
  }

  // Slow-motion timer recovery
  if (slowMoTimer > 0) {
    slowMoTimer -= rawDt;
    if (slowMoTimer <= 0) timeScale = 1.0;
  }
  const effectiveScale = state === 'dying' ? 0.28 : timeScale;
  const dt = rawDt * effectiveScale;
  time += dt;

  if (state === 'start' || state === 'gameover') {
    tiltX = Math.sin(time * 0.9) * 0.035;
    tiltZ = Math.cos(time * 0.75) * 0.035;
    updateFX(rawDt);
    return;
  }

  if (hitstop > 0) {
    hitstop -= rawDt;
    return;
  }

  // Gentle iceberg melt over time
  const targetScale = Math.max(CONFIG.ICE_MIN_SCALE, 1.0 - score * 0.0045);
  iceScale += (targetScale - iceScale) * Math.min(1, dt * 1.2);

  // 1. 2-Axis Iceberg Tilt Physics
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

  const tiltMag = Math.hypot(tiltX, tiltZ);
  if (tiltMag > 0.24) SFX.creak();

  // 2. Player Movement, Skid Marks & Edge Panic
  const wasSlapping = player.slapTimer > 0;
  if (player.slapTimer > 0) player.slapTimer -= dt;
  if (wasSlapping && player.slapTimer <= 0) updateCursorState();
  if (player.slapCooldown > 0) player.slapCooldown -= dt;
  if (player.stunTimer > 0) player.stunTimer -= dt;
  if (player.pickupCooldown > 0) player.pickupCooldown -= dt;
  player.squash *= Math.pow(0.001, dt);

  if (!player.falling) {
    let ix = 0, iz = 0;
    if (keys['w'] || keys['arrowup']) iz -= 1;
    if (keys['s'] || keys['arrowdown']) iz += 1;
    if (keys['a'] || keys['arrowleft']) ix -= 1;
    if (keys['d'] || keys['arrowright']) ix += 1;

    if (ix === 0 && iz === 0) {
      const mv = MOBILE.getMoveVector(dt);
      ix = mv.ix;
      iz = mv.iz;
    }

    const holding = fish.state === 'held';
    const accel = holding ? CONFIG.PLAYER_ACCEL_HOLD : CONFIG.PLAYER_ACCEL_FREE;
    const maxSpd = holding ? CONFIG.PLAYER_MAX_SPEED_HOLD : CONFIG.PLAYER_MAX_SPEED_FREE;

    const prevSpd = Math.hypot(player.vx, player.vz);
    if (ix !== 0 || iz !== 0) {
      const l = Math.hypot(ix, iz);
      const nx = ix / l;
      const nz = iz / l;
      const mag = Math.min(1, l);

      // Detect sharp braking/turning on ice -> snow shavings + skid trail!
      if (prevSpd > 2.4 && mag > 0.25) {
        const align = (player.vx * nx + player.vz * nz) / prevSpd;
        if (align < 0.25) {
          addSnowSpray(player.x, player.z, player.vx, player.vz, 2);
          skidMarks.push({ x: player.x, z: player.z, life: 1.6, maxLife: 1.6 });
          SFX.skid();
        }
      }

      player.vx += nx * mag * accel * dt;
      player.vz += nz * mag * accel * dt;
      player.facingAngle = Math.atan2(nz, nx);
      player.waddlePhase += dt * (holding ? 11 : 15) * Math.max(0.45, mag);
    }

    // Downhill slide from 2-axis tilt
    player.vx += -Math.sin(tiltZ) * CONFIG.SLIDE_GRAVITY * dt;
    player.vz += Math.sin(tiltX) * CONFIG.SLIDE_GRAVITY * dt;

    const fric = Math.pow(CONFIG.PLAYER_FRICTION, dt);
    player.vx *= fric;
    player.vz *= fric;

    const spd = Math.hypot(player.vx, player.vz);
    if (spd > maxSpd && player.stunTimer <= 0) {
      const blend = maxSpd + (spd - maxSpd) * Math.pow(0.05, dt);
      player.vx = (player.vx / spd) * blend;
      player.vz = (player.vz / spd) * blend;
    }

    player.x += player.vx * dt;
    player.z += player.vz * dt;

    // Edge panic detection!
    const margin = getEdgeMargin(player.x, player.z, iceScale);
    player.nearEdge = margin < 1.15 && margin > -0.12;
    if (player.nearEdge) {
      player.sweatTimer -= dt;
      if (player.sweatTimer <= 0) {
        player.sweatTimer = 0.24;
        const w = iceToWorld(player.x, 1.15, player.z, tiltX, tiltZ);
        particles.push({
          x: w[0], y: w[1], z: w[2],
          vx: (Math.random() - 0.5) * 1.8,
          vy: 1.8 + Math.random(),
          vz: (Math.random() - 0.5) * 1.8,
          r: 0.08, life: 0.35, color: '#38bdf8',
        });
      }
    }

    // Panic / Golden screen vignette + urgent heartbeat
    const dangerState = fish.state === 'loose' || fish.state === 'stolen';
    if (dangerState || player.nearEdge) {
      panicVignette.classList.remove('golden');
      const pulse = 0.45 + Math.sin(time * 12) * 0.3;
      panicVignette.style.opacity = String(dangerState ? pulse : pulse * 0.6);
      if (dangerState) {
        heartbeatTimer -= rawDt;
        if (heartbeatTimer <= 0) {
          SFX.heartbeat();
          heartbeatTimer = 0.65;
        }
      }
    } else if (fish.golden) {
      panicVignette.classList.add('golden');
      panicVignette.style.opacity = '0.35';
    } else {
      panicVignette.style.opacity = '0';
    }

    // Fall off edge!
    if (state === 'playing' && !isOnIce(player.x, player.z, iceScale, 0.12)) {
      player.falling = true;
      player.vy = 1.4;
      const wp = iceToWorld(player.x, 0, player.z, tiltX, tiltZ);
      addSplash(wp[0], 0, wp[2], 20, '#e0f2fe', true);
      addPopup(player.x, 1.3, player.z, 'Á Á Á!!', '#f87171', true);
      triggerGameOver(
        'RƠI XUỐNG BIỂN!',
        'TÕM!!',
        'Bạn trượt chân khỏi tảng băng vào đúng tầm ngắm của Cá voi sát thủ!',
        player.x, player.z, 'fall'
      );
    }
  } else {
    player.vy -= 18 * dt;
    player.y += player.vy * dt;
    player.fallRot += 8 * dt;
  }

  // 3. Fish Physics + Golden Trail + Clutch Save!
  if (fish.state === 'held') {
    const fx = Math.cos(player.facingAngle);
    const fz = Math.sin(player.facingAngle);
    fish.x = player.x + fx * 0.44;
    fish.z = player.z + fz * 0.44;
    fish.y = 0.72 + Math.sin(time * 12) * 0.05;
    fish.rot = Math.sin(time * 14) * 0.25;
  } else if (fish.state === 'airborne') {
    fish.x += fish.vx * dt;
    fish.z += fish.vz * dt;
    fish.vy -= CONFIG.FISH_GRAVITY * dt;
    fish.y += fish.vy * dt;
    fish.rot += 9.5 * dt;

    // Trail behind flying fish
    fish.trail.push({ x: fish.x, y: fish.y, z: fish.z, life: 0.3 });
    if (fish.trail.length > 16) fish.trail.shift();

    // Sparkling droplets falling off flying fish
    if (Math.random() < 0.4) {
      const w = iceToWorld(fish.x, fish.y, fish.z, tiltX, tiltZ);
      particles.push({
        x: w[0], y: w[1], z: w[2],
        vx: (Math.random() - 0.5) * 0.8, vy: -0.5, vz: (Math.random() - 0.5) * 0.8,
        r: fish.golden ? 0.09 : 0.06,
        life: 0.35,
        color: fish.golden ? '#fde047' : '#bae6fd',
      });
    }

    if (fish.vy < 0 && fish.y <= 0.78) {
      const distToPlayer = Math.hypot(fish.x - player.x, fish.z - player.z);
      if (!player.falling && player.pickupCooldown <= 0 && distToPlayer <= CONFIG.FISH_CATCH_RADIUS) {
        fish.state = 'held';
        player.squash = 0.35; // cute squash on catch!
        if (juggleKOs > 0) {
          juggleCombo += juggleKOs;
          if (juggleCombo >= CONFIG.GOLDEN_COMBO_THRESHOLD) fish.golden = true;
          const bonus = juggleKOs * 2;
          addScore(bonus);
          comboVal.textContent = `x${juggleCombo}`;
          comboPill.classList.remove('hidden');
          addPopup(player.x, 2.25, player.z, `TUNG HỨNG +${bonus}!`, '#fde047', true);
          if (fish.golden) {
            triggerGoldenShockwave(player.x, player.z);
          }
        } else {
          juggleCombo = 0;
          fish.golden = false;
          comboPill.classList.add('hidden');
          addPopup(player.x, 1.85, player.z, 'CHỤP ĐƯỢC!', '#67e8f9');
        }
        juggleKOs = 0;
        SFX.catchFish(juggleCombo);
        updateActionBanner();
      } else if (fish.y <= 0.22) {
        if (!isOnIce(fish.x, fish.z, iceScale, 0.1)) {
          fish.state = 'lost';
          const wp = iceToWorld(fish.x, 0, fish.z, tiltX, tiltZ);
          addSplash(wp[0], 0, wp[2], 18, '#bae6fd', true);
          triggerGameOver(
            'RỚT CÁ XUỐNG BIỂN!',
            'MẤT BỮA TRƯA!',
            'Bạn tung con cá bay thẳng ra ngoài mép băng rơi tõm xuống biển rồi!',
            fish.x, fish.z
          );
        } else {
          fish.state = 'loose';
          fish.y = 0.22;
          fish.vy = 2.8;
          fish.golden = false;
          juggleCombo = 0;
          juggleKOs = 0;
          comboPill.classList.add('hidden');
          SFX.flop();
          addPopup(fish.x, 1.3, fish.z, 'HỨNG HỤT! VỚT GẤP!', '#f87171', true);
          updateActionBanner();
        }
      }
    }
  } else if (fish.state === 'loose') {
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
        fish.vy = 2.5 + Math.random() * 1.2;
        fish.vx += (Math.random() - 0.5) * 1.8;
        fish.vz += (Math.random() - 0.5) * 1.8;
        fish.flopTimer = 0.26 + Math.random() * 0.2;
        SFX.flop();
        addSnowSpray(fish.x, fish.z, 0, 0, 4);
      }
    }
    fish.rot += 11 * dt;

    if (!player.falling && player.pickupCooldown <= 0) {
      if (Math.hypot(fish.x - player.x, fish.z - player.z) < 1.0) {
        const clutch = getEdgeMargin(fish.x, fish.z, iceScale) < 1.35;
        fish.state = 'held';
        player.squash = 0.35;
        if (clutch) {
          triggerSlowMo(0.24, 0.38);
          addScore(2);
          addStarburst(fish.x, 0.8, fish.z, '#4ade80', 1.3);
          addPopup(player.x, 2.2, player.z, 'VỚT PHÚT CHÓT +2!', '#4ade80', true);
          SFX.catchFish(4, true);
        } else {
          SFX.catchFish(0, false);
          addPopup(player.x, 1.7, player.z, 'VỚT LẠI ĐƯỢC RỒI!', '#4ade80');
        }
        updateActionBanner();
      }
    }

    if (state === 'playing' && fish.state === 'loose' && !isOnIce(fish.x, fish.z, iceScale, 0.1)) {
      fish.state = 'lost';
      const wp = iceToWorld(fish.x, 0, fish.z, tiltX, tiltZ);
      addSplash(wp[0], 0, wp[2], 20, '#bae6fd', true);
      triggerGameOver(
        'CÁ TRƯỢT XUỐNG BIỂN!',
        'TÕM!!',
        'Con cá giãy đành đạch trượt theo tảng băng nghiêng rơi mất xuống biển rồi!',
        fish.x, fish.z
      );
    }
  } else if (fish.state === 'stolen' && fish.thief) {
    const t = fish.thief;
    // Thief proudly holds our fish HIGH OVER ITS HEAD while fleeing!
    fish.x = t.x;
    fish.z = t.z;
    fish.y = 1.38 + Math.sin(time * 18) * 0.08;
    fish.rot = Math.sin(time * 16) * 0.35;
  }

  // Decay fish trail
  for (let i = fish.trail.length - 1; i >= 0; i--) {
    fish.trail[i].life -= dt;
    if (fish.trail[i].life <= 0) fish.trail.splice(i, 1);
  }

  // 4. Spawn Enemies & Seagull
  if (state === 'playing') {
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

      if (state === 'playing' && !seagull.stoleFish && fish.state === 'airborne' && fish.y > 1.15) {
        const d = Math.hypot(fish.x - seagull.x, fish.z - seagull.z);
        if (d < 1.55) {
          seagull.stoleFish = true;
          fish.state = 'lost';
          SFX.screech();
          addPopup(seagull.x, seagull.y + 0.9, seagull.z, 'QUẮP ĐƯỢC CÁ RỒI!!', '#ef4444', true);
          triggerGameOver(
            'HẢI ÂU QUẮP MẤT CÁ!',
            'BỊ CƯỚP TRÊN KHÔNG!',
            'Thấy báo động Chim hải âu thì nhớ ôm chặt cá, đừng tung lên trời nhé!',
            seagull.x, seagull.z, 'stolen'
          );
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
    if (e.wobbleAmp > 0) {
      e.wobbleAmp = Math.max(0, e.wobbleAmp - dt * 1.1);
      e.wobblePhase += dt * 28;
    }
    if (e.shockTimer > 0) e.shockTimer -= dt;

    if (e.state === 'telegraph') {
      e.t -= dt;
      if (Math.random() < 0.42) {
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
        addSplash(e.x, 0, e.z, e.type === 'seal' ? 16 : 9, '#e0f2fe', e.type === 'seal');
        SFX.splash(e.type === 'seal');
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
          e.wobbleAmp = 0.38;
          shake = Math.max(shake, 8);
          SFX.heavyThud();
          SFX.sealArrive();
          SFX.creak();
          addSnowSpray(e.x, e.z, 0, 0, 10);
          addPopup(e.x, 1.7, e.z, 'RẦM! HẢI CẨU!', '#fbbf24', true);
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

      // Bowling collision!
      for (const other of enemies) {
        if (other === e || other.state !== 'active') continue;
        if (Math.hypot(other.x - e.x, other.z - e.z) < 0.95 && e.y < 1.9) {
          if (other.type === 'penguin') {
            other.state = 'knocked';
            other.vx = e.vx * 0.88;
            other.vz = e.vz * 0.88;
            other.vy = 4.4;
            other.rotSpeed = 13;
            other.knockedByPlayer = true;
            addStarburst(other.x, 1.0, other.z, '#4ade80', 1.25);
            addFeathers(other.x, 0.8, other.z, 8);
            addPopup(other.x, 2.0, other.z, 'BOWLING!', '#4ade80', true);
            hitstop = 0.045;
            camZoom = Math.min(1.12, camZoom + 0.04);
            SFX.slap();
            SFX.quack(1.25);
          } else {
            other.vx += e.vx * 0.4;
            other.vz += e.vz * 0.4;
            other.wobbleAmp = 0.4;
            SFX.boing();
          }
        }
      }

      if (e.y < -0.6) {
        const wp = iceToWorld(e.x, 0, e.z, tiltX, tiltZ);
        addSplash(wp[0], 0, wp[2], e.type === 'seal' ? 22 : 14, '#e0f2fe', e.type === 'seal');
        SFX.splash(e.type === 'seal');
        if (e.knockedByPlayer) {
          totalKOs++;
          const pts = e.type === 'seal' ? 3 : 1;
          addScore(pts);
          if (fish.state === 'airborne') juggleKOs++;
          addPopup(e.x, 1.1, e.z, e.type === 'seal' ? 'TÕM! +3' : 'TÕM! +1', '#38bdf8');
          // Occasional Orca comedic cheer!
          if (Math.random() < 0.35 || e.type === 'seal') {
            const q = ORCA_QUOTES[Math.floor(Math.random() * ORCA_QUOTES.length)];
            addPopup(e.x * 1.15, 0.5, e.z * 1.15, `🐋 ${q}`, '#bae6fd');
          }
        }
        enemies.splice(i, 1);
      }
      continue;
    }

    // Active AI on the iceberg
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
        const outAngle = Math.atan2(e.z, e.x);
        tx = Math.cos(outAngle) * 10;
        tz = Math.sin(outAngle) * 10;
        moveSpeed = 2.6;
      } else if (fish.state === 'loose') {
        tx = fish.x;
        tz = fish.z;
        moveSpeed = 3.35;
      }
    } else if (e.type === 'seal') {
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

    const slideMul = e.type === 'seal' ? 0.55 : 0.85;
    e.vx += -Math.sin(tiltZ) * CONFIG.SLIDE_GRAVITY * slideMul * dt;
    e.vz += Math.sin(tiltX) * CONFIG.SLIDE_GRAVITY * slideMul * dt;

    e.vx *= Math.pow(0.06, dt);
    e.vz *= Math.pow(0.06, dt);
    e.x += e.vx * dt;
    e.z += e.vz * dt;

    // Separation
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
        SFX.stealLaugh();
        addPopup(e.x, 1.9, e.z, 'HEHE! CÁ CỦA TAO!', '#ef4444', true);
        updateActionBanner();
      }
    }

    // Collide with Player!
    if (state === 'playing' && !player.falling) {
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
        player.squash = 0.35;
        e.vx -= nx * 2.5;
        e.vz -= nz * 2.5;
        if (e.type === 'seal') e.wobbleAmp = 0.3;
        shake = 10;
        SFX.bump();

        if (fish.state === 'held') {
          fish.state = 'loose';
          fish.golden = false;
          juggleCombo = 0;
          comboPill.classList.add('hidden');
          fish.x = player.x + nx * 0.5;
          fish.z = player.z + nz * 0.5;
          fish.y = 0.85;
          fish.vx = nx * 3.8 + (Math.random() - 0.5) * 2;
          fish.vz = nz * 3.8 + (Math.random() - 0.5) * 2;
          fish.vy = 4.5;
          player.pickupCooldown = 0.45;
          addStarburst(player.x, 0.9, player.z, '#f87171', 1.15);
          addPopup(player.x, 2.0, player.z, 'BỊ HÚC VĂNG CÁ!!', '#ef4444', true);
          updateActionBanner();
        } else {
          addPopup(player.x, 1.6, player.z, 'ỐI TRƠN!', '#fb923c');
        }
      }
    }

    // Slide off iceberg edge
    if (!isOnIce(e.x, e.z, iceScale, 0.15)) {
      if (state === 'playing' && fish.state === 'stolen' && fish.thief === e) {
        fish.state = 'lost';
        const wp = iceToWorld(e.x, 0, e.z, tiltX, tiltZ);
        addSplash(wp[0], 0, wp[2], 20, '#e0f2fe', true);
        triggerGameOver(
          'CÁ BỊ CƯỚP MẤT!',
          'MẤT TRẮNG!!',
          'Thằng cánh cụt báo thủ đã cười đểu tha con cá nhảy xuống biển tẩu thoát rồi!',
          e.x, e.z, 'stolen'
        );
      } else {
        e.state = 'knocked';
        e.vy = 1.2;
        e.rotSpeed = 8;
        e.knockedByPlayer = true;
      }
    }
  }

  updateFX(dt);
}

function updateFX(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
    p.vy -= 14 * dt;
    p.life -= dt;
    if (p.life <= 0) particles.splice(i, 1);
  }
  for (let i = feathers.length - 1; i >= 0; i--) {
    const f = feathers[i];
    f.x += f.vx * dt;
    f.z += f.vz * dt;
    f.vx *= Math.pow(0.15, dt);
    f.vz *= Math.pow(0.15, dt);
    f.vy = Math.max(-1.6, f.vy - 5.5 * dt);
    f.y += f.vy * dt;
    f.x += Math.sin(time * 8 + i) * 0.7 * dt;
    f.rot += f.rotSpd * dt;
    f.life -= dt;
    if (f.life <= 0) feathers.splice(i, 1);
  }
  for (let i = ripples.length - 1; i >= 0; i--) {
    const r = ripples[i];
    r.life -= dt;
    const u = 1 - r.life / r.maxLife;
    r.r = 0.3 + (r.maxR - 0.3) * u;
    if (r.life <= 0) ripples.splice(i, 1);
  }
  for (let i = plumes.length - 1; i >= 0; i--) {
    plumes[i].life -= dt;
    if (plumes[i].life <= 0) plumes.splice(i, 1);
  }
  for (let i = starbursts.length - 1; i >= 0; i--) {
    starbursts[i].life -= dt;
    if (starbursts[i].life <= 0) starbursts.splice(i, 1);
  }
  for (let i = skidMarks.length - 1; i >= 0; i--) {
    skidMarks[i].life -= dt;
    if (skidMarks[i].life <= 0) skidMarks.splice(i, 1);
  }
  for (let i = shockwaves.length - 1; i >= 0; i--) {
    const sw = shockwaves[i];
    sw.life -= dt;
    sw.r = 0.4 + (sw.maxR - 0.4) * (1 - sw.life / sw.maxLife);
    if (sw.life <= 0) shockwaves.splice(i, 1);
  }
  for (let i = iceChunks.length - 1; i >= 0; i--) {
    const c = iceChunks[i];
    c.x += c.vx * dt;
    c.z += c.vz * dt;
    c.rot += 0.6 * dt;
    c.life -= dt;
    if (c.life <= 0) iceChunks.splice(i, 1);
  }
  for (let i = popups.length - 1; i >= 0; i--) {
    popups[i].ly += 1.6 * dt;
    popups[i].life -= dt;
    if (popups[i].life <= 0) popups.splice(i, 1);
  }
}

// ============ 3D RENDERING (3-PASS) ============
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

  // 1. Submerged ice keel shadow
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

  // 2. Side Cliff Quads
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

    // Highlight dipped low edge with foamy surf when tilting hard!
    const tiltMag = Math.hypot(tiltX, tiltZ);
    if (tiltMag > 0.14) {
      for (let i = 0; i < ICE_N; i++) {
        if (topPts[i][1] < -0.55) {
          const j = (i + 1) % ICE_N;
          ctx.strokeStyle = `rgba(255, 255, 255, ${Math.min(0.85, tiltMag * 2.2)})`;
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(topProj[i].sx, topProj[i].sy);
          ctx.lineTo(topProj[j].sx, topProj[j].sy);
          ctx.stroke();
        }
      }
    }

    if (iceScale < 0.96) {
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.48)';
      ctx.lineWidth = 1.8;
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

  // 4. Skid marks, Shockwaves, Shadows, Landing Ring
  for (const sk of skidMarks) {
    const sp = project(cam, iceToWorld(sk.x, 0.02, sk.z, tiltX, tiltZ));
    if (!sp) continue;
    ctx.fillStyle = `rgba(186, 230, 253, ${(sk.life / sk.maxLife) * 0.55})`;
    ctx.beginPath();
    ctx.ellipse(sp.sx, sp.sy, sp.scale * 0.18, sp.scale * 0.09, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  for (const sw of shockwaves) {
    const sp = project(cam, iceToWorld(sw.lx, 0.05, sw.lz, tiltX, tiltZ));
    if (!sp) continue;
    const alpha = sw.life / sw.maxLife;
    ctx.strokeStyle = `rgba(250, 204, 21, ${alpha})`;
    ctx.lineWidth = Math.max(2, 8 * alpha);
    ctx.beginPath();
    ctx.ellipse(sp.sx, sp.sy, sp.scale * sw.r, sp.scale * sw.r * 0.56, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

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
    ctx.strokeStyle = onIce ? (fish.golden ? '#fde047' : '#facc15') : '#ef4444';
    ctx.lineWidth = fish.golden ? 4 : 3;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.ellipse(0, 0, outerR, outerR * 0.56, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = onIce ? 'rgba(250, 204, 21, 0.24)' : 'rgba(239, 68, 68, 0.3)';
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
  const waddleTilt = Math.sin(opts.waddle || 0) * (opts.panic ? 0.2 : 0.1);
  const sq = opts.squash || 0;
  const scaleX = 1 + sq * 0.55;
  const scaleY = 1 - sq * 0.42;

  drawList.push({
    z: pr.z,
    draw: () => {
      ctx.save();
      ctx.translate(pr.sx, pr.sy);

      // Slap cone arc
      if (opts.isPlayer && opts.slapTimer > 0) {
        const a = opts.slapAngle;
        const p2 = project(cam, iceToWorld(lx + Math.cos(a) * 1.6, 0.5, lz + Math.sin(a) * 1.6, tiltX, tiltZ));
        if (p2) {
          const sa = Math.atan2(p2.sy - pr.sy, p2.sx - pr.sx);
          ctx.strokeStyle = 'rgba(251, 146, 60, 0.95)';
          ctx.lineWidth = Math.max(5, s * 0.16);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.arc(0, 0, s * 1.1, sa - 1.0, sa + 1.0);
          ctx.stroke();

          ctx.strokeStyle = 'rgba(254, 240, 138, 0.9)';
          ctx.lineWidth = Math.max(2, s * 0.07);
          ctx.beginPath();
          ctx.arc(0, 0, s * 1.32, sa - 0.72, sa + 0.72);
          ctx.stroke();
        }
      }

      ctx.rotate((opts.rot || 0) + waddleTilt);
      ctx.scale(faceRight * scaleX, scaleY);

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

      // Scarf / Bandit bandana
      if (opts.isPlayer) {
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(-s * 0.36, -s * 0.18, s * 0.72, s * 0.13);
        const scarfFlap = Math.sin(time * 14) * s * 0.06;
        ctx.beginPath();
        ctx.moveTo(-s * 0.3, -s * 0.12);
        ctx.lineTo(-s * 0.58, s * 0.08 + scarfFlap);
        ctx.lineTo(-s * 0.38, s * 0.17 + scarfFlap * 0.5);
        ctx.closePath();
        ctx.fill();
      } else if (opts.isThief) {
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(-s * 0.34, -s * 0.36, s * 0.68, s * 0.12);
      }

      // Flippers (flailing when near edge, raised when thief/holding, outstretched when slapping!)
      ctx.fillStyle = opts.isPlayer ? '#0f172a' : '#1e293b';
      if (opts.panic && !opts.holding) {
        const flail = Math.sin(time * 32) * 0.85;
        ctx.save();
        ctx.translate(-s * 0.32, -s * 0.05);
        ctx.rotate(flail - 0.8);
        ctx.beginPath(); ctx.ellipse(-s * 0.18, 0, s * 0.24, s * 0.1, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        ctx.save();
        ctx.translate(s * 0.32, -s * 0.05);
        ctx.rotate(-flail + 0.8);
        ctx.beginPath(); ctx.ellipse(s * 0.18, 0, s * 0.24, s * 0.1, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      } else if (opts.isThief) {
        // Raised up proudly holding the stolen fish!
        ctx.beginPath(); ctx.ellipse(-s * 0.24, -s * 0.38, s * 0.12, s * 0.24, -0.35, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(s * 0.24, -s * 0.38, s * 0.12, s * 0.24, 0.35, 0, Math.PI * 2); ctx.fill();
      } else if (opts.holding) {
        ctx.beginPath(); ctx.ellipse(s * 0.28, s * 0.04, s * 0.22, s * 0.12, -0.25, 0, Math.PI * 2); ctx.fill();
      } else if (opts.slapTimer > 0) {
        ctx.beginPath(); ctx.ellipse(s * 0.48, -s * 0.02, s * 0.42, s * 0.14, -0.2, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.beginPath(); ctx.ellipse(-s * 0.28, s * 0.06, s * 0.13, s * 0.29, 0.25, 0, Math.PI * 2); ctx.fill();
      }

      // Expressive Eyes!
      const eyeR = opts.panic || opts.falling ? s * 0.145 : s * 0.11;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(s * 0.16, -s * 0.24, eyeR, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      const pupilR = opts.panic || opts.falling ? s * 0.038 : s * 0.056;
      ctx.beginPath();
      ctx.arc(s * 0.19, -s * 0.24, pupilR, 0, Math.PI * 2);
      ctx.fill();

      // Eyebrows based on mood!
      ctx.lineWidth = Math.max(1.8, s * 0.055);
      if (opts.isPlayer && !opts.holding && !opts.panic) {
        // Fierce battle-ready eyebrows when free-handed!
        ctx.strokeStyle = '#fb923c';
        ctx.beginPath();
        ctx.moveTo(s * 0.04, -s * 0.4);
        ctx.lineTo(s * 0.3, -s * 0.31);
        ctx.stroke();
      } else if (!opts.isPlayer) {
        ctx.strokeStyle = opts.isThief ? '#fde047' : '#f8fafc';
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

      // Sweat drop on forehead when panicking near edge!
      if (opts.panic) {
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.moveTo(-s * 0.12, -s * 0.68);
        ctx.quadraticCurveTo(-s * 0.24, -s * 0.48, -s * 0.12, -s * 0.45);
        ctx.quadraticCurveTo(0, -s * 0.48, -s * 0.12, -s * 0.68);
        ctx.fill();
      }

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
  // Harmonic jelly wobble when slapped!
  const wob = Math.sin(e.wobblePhase) * e.wobbleAmp;
  const sqX = 1 + wob * 0.55;
  const sqY = 1 - wob * 0.42;

  drawList.push({
    z: pr.z,
    draw: () => {
      ctx.save();
      ctx.translate(pr.sx, pr.sy);
      ctx.rotate(e.rot || 0);
      ctx.scale(faceRight * sqX, sqY);

      ctx.fillStyle = '#92400e';
      ctx.beginPath();
      ctx.ellipse(0, 0, s * 0.78, s * 0.56, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#d97706';
      ctx.beginPath();
      ctx.ellipse(s * 0.08, s * 0.14, s * 0.56, s * 0.32, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#78350f';
      ctx.beginPath();
      ctx.arc(s * 0.54, -s * 0.16, s * 0.3, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(s * 0.78, -s * 0.15, s * 0.075, 0, Math.PI * 2);
      ctx.fill();

      // Bugged-out shocked eyes when slapped!
      const eyeSize = e.shockTimer > 0 ? s * 0.13 : s * 0.08;
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(s * 0.6, -s * 0.26, eyeSize, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(s * 0.62, -s * 0.26, e.shockTimer > 0 ? s * 0.03 : s * 0.04, 0, Math.PI * 2);
      ctx.fill();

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

  // Draw glowing airborne ribbon trail!
  if (fish.state === 'airborne' && fish.trail.length > 2) {
    const pts = fish.trail
      .map(t => project(cam, iceToWorld(t.x, t.y, t.z, tiltX, tiltZ)))
      .filter(Boolean);
    if (pts.length > 1) {
      drawList.push({
        z: pts[pts.length - 1].z + 0.05,
        draw: () => {
          ctx.save();
          ctx.lineCap = 'round';
          for (let i = 1; i < pts.length; i++) {
            const u = i / pts.length;
            ctx.strokeStyle = fish.golden
              ? `rgba(253, 224, 71, ${u * 0.75})`
              : `rgba(125, 211, 252, ${u * 0.55})`;
            ctx.lineWidth = Math.max(2, u * 11);
            ctx.beginPath();
            ctx.moveTo(pts[i - 1].sx, pts[i - 1].sy);
            ctx.lineTo(pts[i].sx, pts[i].sy);
            ctx.stroke();
          }
          ctx.restore();
        },
      });
    }
  }

  const wPos = iceToWorld(fish.x, fish.y, fish.z, tiltX, tiltZ);
  const pr = project(cam, wPos);
  if (!pr) return;
  const s = pr.scale * (fish.state === 'airborne' ? 1.24 : 1.04);

  drawList.push({
    z: pr.z - 0.15,
    draw: () => {
      ctx.save();
      ctx.translate(pr.sx, pr.sy);
      ctx.rotate(fish.rot);

      if (fish.state !== 'held' || fish.golden) {
        ctx.fillStyle = fish.golden
          ? 'rgba(250, 204, 21, 0.45)'
          : (fish.state === 'airborne' ? 'rgba(56, 189, 248, 0.3)' : 'rgba(248, 113, 113, 0.4)');
        ctx.beginPath();
        ctx.arc(0, 0, s * (fish.golden ? 0.68 : 0.56), 0, Math.PI * 2);
        ctx.fill();
      }

      // Tail fin
      ctx.fillStyle = fish.golden ? '#d97706' : '#0284c7';
      ctx.beginPath();
      ctx.moveTo(-s * 0.26, 0);
      ctx.lineTo(-s * 0.55, -s * 0.24);
      ctx.lineTo(-s * 0.55, s * 0.24);
      ctx.closePath();
      ctx.fill();

      // Shiny silver or GOLDEN body
      const grad = ctx.createLinearGradient(0, -s * 0.22, 0, s * 0.22);
      if (fish.golden) {
        grad.addColorStop(0, '#f59e0b');
        grad.addColorStop(0.5, '#fef08a');
        grad.addColorStop(1, '#fbbf24');
      } else {
        grad.addColorStop(0, '#38bdf8');
        grad.addColorStop(0.55, '#e0f2fe');
        grad.addColorStop(1, '#bae6fd');
      }
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(0, 0, s * 0.37, s * 0.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = fish.golden ? '#b45309' : '#0369a1';
      ctx.lineWidth = Math.max(1.4, s * 0.045);
      ctx.stroke();

      // Panicked big googly eye when tossed or flopping!
      const panicked = fish.state === 'airborne' || fish.state === 'loose';
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(s * 0.19, -s * 0.04, panicked ? s * 0.095 : s * 0.06, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(s * 0.2, -s * 0.04, panicked ? s * 0.036 : s * 0.04, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    },
  });
}

function pushSeagull3D(drawList, decalList, cam) {
  if (!seagull) return;

  const pStart = project(cam, iceToWorld(seagull.startX * 0.45, 0.06, seagull.startZ * 0.45, tiltX, tiltZ));
  const pEnd = project(cam, iceToWorld(seagull.endX * 0.45, 0.06, seagull.endZ * 0.45, tiltX, tiltZ));
  if (pStart && pEnd) {
    decalList.push(() => {
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.78)';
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

  const shPr = project(cam, iceToWorld(seagull.x, 0.05, seagull.z, tiltX, tiltZ));
  if (shPr) {
    decalList.push(() => {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.3)';
      ctx.beginPath();
      ctx.ellipse(shPr.sx, shPr.sy, shPr.scale * 0.85, shPr.scale * 0.34, 0, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  const pr = project(cam, [seagull.x, seagull.y, seagull.z]);
  if (!pr) return;
  const s = pr.scale * 1.28;
  const flap = Math.sin(time * 20) * s * 0.32;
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
      ctx.moveTo(-s * 0.68, -flap);
      ctx.quadraticCurveTo(-s * 0.22, -s * 0.28, 0, 0);
      ctx.quadraticCurveTo(s * 0.22, -s * 0.28, s * 0.62, -flap);
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(0, 0, s * 0.42, s * 0.2, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.moveTo(s * 0.36, -s * 0.06);
      ctx.lineTo(s * 0.68, s * 0.02);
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

function drawStarburstPolygon(sx, sy, outerR, innerR, spikes, rot, color, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(sx, sy);
  ctx.rotate(rot);
  ctx.beginPath();
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i * Math.PI) / spikes;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

function draw() {
  ctx.save();
  if (shake > 0) {
    ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
  }

  // 1. Ocean & Sky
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

  // 2. Dynamic 3D Camera (supports punchy micro-zoom & Game Over disaster zoom!)
  const camFov = 44 / camZoom;
  currentCam = makeCamera([camFocusX * 0.4, 11.4, 13.8 + camFocusZ * 0.2], [camFocusX, -0.45, camFocusZ], camFov);
  const cam = currentCam;
  const centerProj = project(cam, [0, 0, 0]);
  const centerZ = centerProj ? centerProj.z : 17.8;

  const backList = [];
  const decalList = [];
  const fgList = [];

  // 2b. Ocean Ripples & Drifting Broken Ice Chunks
  for (const r of ripples) {
    const rp = project(cam, [r.x, 0.02, r.z]);
    if (!rp) continue;
    const alpha = (r.life / r.maxLife) * 0.78;
    const targetList = rp.z > centerZ ? backList : fgList;
    targetList.push({
      z: rp.z + 0.2,
      draw: () => {
        ctx.strokeStyle = `rgba(224, 242, 254, ${alpha})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(rp.sx, rp.sy, rp.scale * r.r, rp.scale * r.r * 0.5, 0, 0, Math.PI * 2);
        ctx.stroke();
      },
    });
  }

  for (const c of iceChunks) {
    const cp = project(cam, [c.x, -0.05, c.z]);
    if (!cp) continue;
    const targetList = cp.z > centerZ ? backList : fgList;
    const alpha = Math.min(1, c.life);
    targetList.push({
      z: cp.z,
      draw: () => {
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(cp.sx, cp.sy);
        ctx.rotate(c.rot);
        const sz = cp.scale * c.size;
        ctx.fillStyle = '#bae6fd';
        ctx.beginPath();
        ctx.moveTo(-sz, -sz * 0.4);
        ctx.lineTo(sz * 0.8, -sz * 0.6);
        ctx.lineTo(sz, sz * 0.4);
        ctx.lineTo(-sz * 0.6, sz * 0.5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      },
    });
  }

  // 3. Circling 3D Orca fins (swim faster when player is near edge!)
  const orcaSpeedBoost = player.nearEdge ? 1.85 : 1.0;
  for (let k = 0; k < 2; k++) {
    const oa = time * (0.42 + k * 0.12) * orcaSpeedBoost + k * Math.PI;
    const or = CONFIG.ICE_BASE_RADIUS + (player.nearEdge ? 1.85 : 2.6) + k * 0.85;
    const op = project(cam, [Math.cos(oa) * or, 0.1, Math.sin(oa) * or]);
    if (op) {
      const finDir = -Math.sin(oa) >= 0 ? 1 : -1;
      const targetList = op.z > centerZ ? backList : fgList;
      targetList.push({
        z: op.z,
        draw: () => {
          const s = op.scale * 0.68;
          ctx.save();
          ctx.translate(op.sx, op.sy);
          ctx.scale(finDir, 1);
          ctx.fillStyle = '#0f172a';
          ctx.beginPath();
          ctx.moveTo(-s * 0.5, s * 0.3);
          ctx.quadraticCurveTo(-s * 0.1, -s * 0.88, s * 0.46, -s * 0.66);
          ctx.quadraticCurveTo(s * 0.2, 0, s * 0.5, s * 0.3);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        },
      });
    }
  }

  // 4. Water Plumes
  for (const pl of plumes) {
    const pp = project(cam, [pl.x, 0, pl.z]);
    if (!pp) continue;
    const u = 1 - pl.life / pl.maxLife;
    const curH = Math.sin(u * Math.PI) * pl.h * pp.scale;
    const curW = pl.w * pp.scale * (0.7 + u * 0.6);
    const targetList = pp.z > centerZ ? backList : fgList;
    targetList.push({
      z: pp.z - 0.1,
      draw: () => {
        ctx.fillStyle = `rgba(224, 242, 254, ${(1 - u) * 0.85})`;
        ctx.beginPath();
        ctx.moveTo(pp.sx - curW, pp.sy);
        ctx.quadraticCurveTo(pp.sx, pp.sy - curH * 1.4, pp.sx + curW, pp.sy);
        ctx.closePath();
        ctx.fill();
      },
    });
  }

  // 5. Fish Landing Ring & Enemies
  pushFishShadowAndLanding(decalList, cam);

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
    panic: player.nearEdge || fish.state === 'loose' || fish.state === 'stolen',
    squash: player.squash,
    facingAngle: player.facingAngle,
    slapTimer: player.slapTimer,
    slapAngle: player.slapAngle,
    waddle: player.waddlePhase,
    rot: player.fallRot,
    falling: player.falling,
  });

  // 7. Fish & Seagull
  pushFish3D(fgList, cam);
  pushSeagull3D(fgList, decalList, cam);

  // 8. Particles, Feathers & Starbursts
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

  for (const f of feathers) {
    const pr = project(cam, [f.x, f.y, f.z]);
    if (!pr) continue;
    fgList.push({
      z: pr.z,
      draw: () => {
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, f.life / 0.5));
        ctx.translate(pr.sx, pr.sy);
        ctx.rotate(f.rot);
        const fs = pr.scale * 0.18;
        ctx.fillStyle = f.dark ? '#1e293b' : '#f8fafc';
        ctx.beginPath();
        ctx.ellipse(0, 0, fs, fs * 0.42, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      },
    });
  }

  for (const sb of starbursts) {
    const pr = project(cam, iceToWorld(sb.lx, sb.ly, sb.lz, tiltX, tiltZ));
    if (!pr) continue;
    const u = 1 - sb.life / sb.maxLife;
    fgList.push({
      z: pr.z - 0.5,
      draw: () => {
        const rad = pr.scale * sb.size * (0.45 + u * 0.95);
        drawStarburstPolygon(pr.sx, pr.sy, rad, rad * 0.45, 7, sb.rot + u * 0.8, sb.color, 1 - u);
      },
    });
  }

  // Execute 3 Render Passes!
  backList.sort((a, b) => b.z - a.z);
  for (const item of backList) item.draw();

  renderIceberg3D(cam, decalList);

  fgList.sort((a, b) => b.z - a.z);
  for (const item of fgList) item.draw();

  // 9. Floating Comic Popups (with pop-in scale!)
  for (const pop of popups) {
    const pr = project(cam, iceToWorld(pop.lx, pop.ly, pop.lz, tiltX, tiltZ));
    if (!pr) continue;
    const age = 1 - pop.life / pop.maxLife;
    const popScale = age < 0.18 ? (0.65 + (age / 0.18) * 0.55) : (1.2 - Math.min(0.2, (age - 0.18) * 0.5));
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, (pop.life / pop.maxLife) * 1.4));
    ctx.translate(pr.sx, pr.sy);
    ctx.scale(popScale, popScale);
    ctx.font = pop.big ? '900 18px system-ui, sans-serif' : '900 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = 'rgba(7, 24, 42, 0.92)';
    ctx.lineWidth = 4.5;
    ctx.strokeText(pop.text, 0, 0);
    ctx.fillStyle = pop.color;
    ctx.fillText(pop.text, 0, 0);
    ctx.restore();
  }

  // 10. Foreground Snowflakes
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
  if (gameMode === 'defense' && window.DefenseMode && window.DefenseMode.isActive()) {
    window.DefenseMode.update(dt);
    window.DefenseMode.draw(ctx, W, H);
  } else {
    update(dt);
    draw();
  }
  requestAnimationFrame(loop);
}

resetGame(false);
requestAnimationFrame(loop);
