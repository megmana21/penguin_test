// ============================================================================
// CÁ CỦA TAO! — MODE 2: THỦ THÀNH KHO CÁ NAM CỰC (Soul Knight + Vampire Survivors)
// Natural Antarctic Edition:
//   - Player penguin wields an evolving Gậy Băng (Ice Staff) — NO guns!
//   - Natural traps (Nhũ Băng, Mạch Tuyết, Hốc Gió, Mầm Cực Quang) rebalanced for control/support.
//   - Enemies can spawn carrying natural weapons (Xương cá, Mảnh băng, Vỏ băng, Đá cuội).
// ============================================================================
window.DefenseMode = (function () {
  const WORLD_W = 1040;
  const WORLD_H = 620;
  const WALL_T = 46;
  const ROOM_L = WALL_T;
  const ROOM_R = WORLD_W - WALL_T;
  const ROOM_T = WALL_T;
  const ROOM_B = WORLD_H - WALL_T;
  const CENTER_X = WORLD_W * 0.5;
  const CENTER_Y = WORLD_H * 0.5;
  const STASH_R = 44;

  const PILLARS = [
    { x: CENTER_X - 240, y: CENTER_Y - 125, w: 58, h: 52 },
    { x: CENTER_X + 240, y: CENTER_Y - 125, w: 58, h: 52 },
    { x: CENTER_X - 240, y: CENTER_Y + 125, w: 58, h: 52 },
    { x: CENTER_X + 240, y: CENTER_Y + 125, w: 58, h: 52 },
  ];

  const GATES = [
    { x: CENTER_X, y: ROOM_T, nx: 0, ny: 1, w: 120, h: 20, side: 'top' },
    { x: CENTER_X, y: ROOM_B, nx: 0, ny: -1, w: 120, h: 20, side: 'bottom' },
    { x: ROOM_L, y: CENTER_Y, nx: 1, ny: 0, w: 20, h: 120, side: 'left' },
    { x: ROOM_R, y: CENTER_Y, nx: -1, ny: 0, w: 20, h: 120, side: 'right' },
  ];

  const PAD_DEFS = [
    { x: CENTER_X - 115, y: CENTER_Y - 82, label: 'Ô 1' },
    { x: CENTER_X + 115, y: CENTER_Y - 82, label: 'Ô 2' },
    { x: CENTER_X - 115, y: CENTER_Y + 82, label: 'Ô 3' },
    { x: CENTER_X + 115, y: CENTER_Y + 82, label: 'Ô 4' },
    { x: CENTER_X, y: ROOM_T + 92, label: 'Ô Bắc' },
    { x: CENTER_X, y: ROOM_B - 92, label: 'Ô Nam' },
    { x: ROOM_L + 112, y: CENTER_Y, label: 'Ô Tây' },
    { x: ROOM_R - 112, y: CENTER_Y, label: 'Ô Đông' },
  ];

  // Rebalanced Natural Antarctic Traps (lower damage, stronger tactical control!)
  const TRAP_TYPES = {
    spikes: {
      id: 'spikes',
      icon: '🧊',
      name: 'Nhũ Băng',
      short: 'Làm chậm + rỉa',
      cost: 25,
      upgradeCosts: [40, 65],
      color: '#7dd3fc',
      range: 58,
      dmgs: [6, 10, 15],
    },
    cannon: {
      id: 'cannon',
      icon: '☃️',
      name: 'Mạch Tuyết',
      short: 'Phun tuyết đẩy nhẹ',
      cost: 40,
      upgradeCosts: [55, 85],
      color: '#e0f2fe',
      range: 235,
      dmgs: [10, 16, 23],
    },
    fan: {
      id: 'fan',
      icon: '🌬️',
      name: 'Hốc Gió',
      short: 'Xoáy tuyết hất lùi',
      cost: 45,
      upgradeCosts: [65, 95],
      color: '#bae6fd',
      range: 136,
      dmgs: [5, 9, 13],
    },
    aurora: {
      id: 'aurora',
      icon: '✨',
      name: 'Mầm Cực Quang',
      short: 'Tia băng lan nhẹ',
      cost: 60,
      upgradeCosts: [80, 115],
      color: '#5eead4',
      range: 215,
      dmgs: [12, 18, 25],
    },
  };
  const TRAP_ORDER = ['spikes', 'cannon', 'fan', 'aurora'];

  // Natural Weapon Evolutions for the Player Penguin's Gậy Băng
  const WEAPON_DEFS = {
    icicle: {
      id: 'icicle',
      icon: '🧊',
      name: 'Gậy Nhũ Băng',
      desc: 'Nhũ băng sắc dài hơn, tăng sát thương & tầm vung',
      color: '#7dd3fc',
    },
    whalebone: {
      id: 'whalebone',
      icon: '🦴',
      name: 'Chùy Xương Cá Voi',
      desc: 'Vung rộng hơn, đẩy lùi đàn quái cực mạnh',
      color: '#f3e4aa',
    },
    blizzard: {
      id: 'blizzard',
      icon: '🌬️',
      name: 'Gậy Gió Cực Bắc',
      desc: 'Tốc đánh nhanh, xoáy gió băng quanh người',
      color: '#bae6fd',
    },
    coral: {
      id: 'coral',
      icon: '💎',
      name: 'Trượng Băng Tinh',
      desc: 'Đóng băng lâu hơn & bắn mảnh băng văng khi đập trúng',
      color: '#5eead4',
    },
  };
  const WEAPON_ORDER = ['icicle', 'whalebone', 'blizzard', 'coral'];

  // Natural Antarctic Enemy Weapons (no guns / no human gear!)
  const ENEMY_WEAPONS = {
    bone: { id: 'bone', label: 'Xương cá', dmgMul: 1.35, cdMul: 0.92, hpMul: 1.0, armor: 1.0 },
    shard: { id: 'shard', label: 'Mảnh băng', dmgMul: 1.2, cdMul: 0.72, hpMul: 1.0, armor: 1.0 },
    shell: { id: 'shell', label: 'Vỏ băng', dmgMul: 1.0, cdMul: 1.0, hpMul: 1.28, armor: 0.75 },
    pebble: { id: 'pebble', label: 'Đá cuội', dmgMul: 1.45, cdMul: 1.08, hpMul: 1.08, armor: 0.95 },
  };
  const ENEMY_WEAPON_LIST = ['bone', 'shard', 'shell', 'pebble'];

  const REPAIR_COST = 25;
  const REPAIR_AMOUNT = 25;

  // DOM refs
  let tdHud, tdWaveVal, tdHpVal, tdGoldVal, tdWeaponVal, tdNextWaveBtn;
  let tdShop, tdPadLabel, tdShopGrid, tdRepairBtn, tdCloseShopBtn;
  let tdWeaponOverlay, tdEvoTitle, tdEvoGrid;
  let scoreDisplay, comboPill, warningBanner, panicVignette;
  let gameOverOverlay, goBadge, goTitle, goReason, goScore, goBest, goKOs, newBestTag;

  let active = false;
  let paused = false;
  let choosingWeapon = false;
  let gameover = false;
  let sfxRef = null;
  let mobileRef = null;
  let keysRef = null;

  let viewScale = 1;
  let viewOX = 0;
  let viewOY = 0;

  let wave = 1;
  let waveBest = 1;
  let stashHp = 100;
  let stashMaxHp = 100;
  let gold = 75;
  let kills = 0;
  let time = 0;
  let prepTimer = 0;
  let spawnRemaining = 0;
  let spawnTimer = 0;
  let gateGlow = [0, 0, 0, 0];
  let shake = 0;
  let hitFlash = 0;
  let victoryShown = false;

  // Player & evolving Gậy Băng
  const player = {
    x: CENTER_X,
    y: CENTER_Y + 72,
    vx: 0,
    vy: 0,
    r: 17,
    facing: -Math.PI / 2,
    waddle: 0,
    autoSwingCd: 0,
    slapCd: 0,
    swingAnim: 0,
    swingDir: 1,
    swingAngle: -Math.PI / 2,
    swingArc: 1.9,
    swingReach: 78,
  };

  const weapon = {
    type: 'icicle',
    level: 1,
    ranks: { icicle: 1, whalebone: 0, blizzard: 0, coral: 0 },
  };

  let pads = [];
  let selectedPadIdx = -1;
  let enemies = [];
  let projectiles = [];
  let particles = [];
  let rings = [];
  let bolts = [];
  let slashArcs = [];
  let coins = [];
  let popups = [];
  let snow = [];

  try {
    waveBest = Math.max(1, Number(localStorage.getItem('penguin_td_best_wave') || 1));
  } catch (_) {}

  function initDOM() {
    if (tdHud) return;
    tdHud = document.getElementById('tdHud');
    tdWaveVal = document.getElementById('tdWaveVal');
    tdHpVal = document.getElementById('tdHpVal');
    tdGoldVal = document.getElementById('tdGoldVal');
    tdWeaponVal = document.getElementById('tdWeaponVal');
    tdNextWaveBtn = document.getElementById('tdNextWaveBtn');
    tdShop = document.getElementById('tdShop');
    tdPadLabel = document.getElementById('tdPadLabel');
    tdShopGrid = document.getElementById('tdShopGrid');
    tdRepairBtn = document.getElementById('tdRepairBtn');
    tdCloseShopBtn = document.getElementById('tdCloseShopBtn');
    tdWeaponOverlay = document.getElementById('tdWeaponOverlay');
    tdEvoTitle = document.getElementById('tdEvoTitle');
    tdEvoGrid = document.getElementById('tdEvoGrid');
    scoreDisplay = document.getElementById('scoreDisplay');
    comboPill = document.getElementById('comboPill');
    warningBanner = document.getElementById('warningBanner');
    panicVignette = document.getElementById('panicVignette');
    gameOverOverlay = document.getElementById('gameOverOverlay');
    goBadge = document.getElementById('goBadge');
    goTitle = document.getElementById('goTitle');
    goReason = document.getElementById('goReason');
    goScore = document.getElementById('goScore');
    goBest = document.getElementById('goBest');
    goKOs = document.getElementById('goKOs');
    newBestTag = document.getElementById('newBestTag');

    if (tdNextWaveBtn) {
      tdNextWaveBtn.addEventListener('click', () => {
        if (!active || paused || gameover || choosingWeapon) return;
        if (prepTimer > 0) {
          const bonus = Math.max(5, Math.round(prepTimer * 2));
          gold += bonus;
          addPopup(CENTER_X, CENTER_Y - 62, `+${bonus} CÁ TUYẾT!`, '#f3e4aa', true);
          prepTimer = 0;
          startNextWave();
          syncHud();
          renderShop();
        }
      });
    }
    if (tdRepairBtn) tdRepairBtn.addEventListener('click', repairStash);
    if (tdCloseShopBtn) tdCloseShopBtn.addEventListener('click', () => selectPad(-1));
  }

  function bindDeps(deps) {
    sfxRef = deps.SFX;
    mobileRef = deps.MOBILE;
    keysRef = deps.keys;
    initDOM();
  }

  function playSfx(name, arg) {
    if (!sfxRef) return;
    try {
      if (typeof sfxRef[name] === 'function') sfxRef[name](arg);
    } catch (_) {}
  }

  function getWeaponStats() {
    const ic = weapon.ranks.icicle;
    const wb = weapon.ranks.whalebone;
    const bl = weapon.ranks.blizzard;
    const co = weapon.ranks.coral;
    const totalLv = weapon.level;

    return {
      dmg: 22 + ic * 10 + wb * 6 + bl * 4 + co * 5 + (totalLv - 1) * 2,
      reach: 74 + ic * 10 + wb * 12 + bl * 6,
      arc: Math.min(Math.PI * 2, 1.85 + wb * 0.38 + bl * 0.52),
      cooldown: Math.max(0.28, 0.72 - bl * 0.08 - ic * 0.025),
      knockback: 180 + wb * 85 + bl * 35,
      slowSec: 0.4 + co * 0.55 + bl * 0.25,
      shardCount: co > 0 ? Math.min(5, 1 + co) : 0,
      shardDmg: 10 + co * 7,
    };
  }

  function createSnow() {
    snow = [];
    for (let i = 0; i < 42; i++) {
      snow.push({
        x: Math.random() * WORLD_W,
        y: Math.random() * WORLD_H,
        r: 1.5 + Math.random() * 2.5,
        vy: 18 + Math.random() * 28,
        vx: -10 + Math.random() * 20,
      });
    }
  }

  function reset() {
    initDOM();
    wave = 1;
    stashHp = 100;
    stashMaxHp = 100;
    gold = 75;
    kills = 0;
    time = 0;
    prepTimer = 0;
    paused = false;
    choosingWeapon = false;
    gameover = false;
    victoryShown = false;
    shake = 0;
    hitFlash = 0;
    selectedPadIdx = -1;
    gateGlow = [0, 0, 0, 0];

    weapon.type = 'icicle';
    weapon.level = 1;
    weapon.ranks = { icicle: 1, whalebone: 0, blizzard: 0, coral: 0 };

    player.x = CENTER_X;
    player.y = CENTER_Y + 72;
    player.vx = 0;
    player.vy = 0;
    player.facing = -Math.PI / 2;
    player.autoSwingCd = 0;
    player.slapCd = 0;
    player.swingAnim = 0;

    pads = PAD_DEFS.map((d, idx) => ({ idx, x: d.x, y: d.y, label: d.label, trap: null }));
    enemies = [];
    projectiles = [];
    particles = [];
    rings = [];
    bolts = [];
    slashArcs = [];
    coins = [];
    popups = [];
    createSnow();

    if (scoreDisplay) scoreDisplay.classList.add('hidden');
    if (comboPill) comboPill.classList.add('hidden');
    if (warningBanner) warningBanner.classList.add('hidden');
    if (panicVignette) panicVignette.style.opacity = '0';
    if (gameOverOverlay) gameOverOverlay.classList.add('hidden');
    if (tdWeaponOverlay) tdWeaponOverlay.classList.add('hidden');
    if (tdHud) tdHud.classList.remove('hidden');
    if (tdShop) tdShop.classList.add('hidden');

    beginWave(1);
    syncHud();
    renderShop();
  }

  function setActive(flag) {
    initDOM();
    active = flag;
    if (!flag) {
      if (tdHud) tdHud.classList.add('hidden');
      if (tdShop) tdShop.classList.add('hidden');
      if (tdWeaponOverlay) tdWeaponOverlay.classList.add('hidden');
      selectedPadIdx = -1;
      choosingWeapon = false;
    }
  }

  function setPaused(flag) {
    paused = flag;
  }

  function beginWave(w) {
    wave = w;
    spawnRemaining = 7 + w * 4;
    spawnTimer = 0.6;
    if (w % 3 === 0) spawnBoss();
    addPopup(CENTER_X, CENTER_Y - 82, `ĐỢT ${w}!`, '#f3e4aa', true);
    if (tdNextWaveBtn) tdNextWaveBtn.classList.add('hidden');
    syncHud();
  }

  function startNextWave() {
    beginWave(wave + 1);
  }

  function openWeaponEvolution() {
    choosingWeapon = true;
    selectPad(-1);
    if (!tdWeaponOverlay || !tdEvoGrid) {
      choosingWeapon = false;
      prepTimer = 4.5;
      return;
    }
    // Pick 3 distinct evolution options
    const pool = [...WEAPON_ORDER].sort(() => Math.random() - 0.5).slice(0, 3);
    if (tdEvoTitle) tdEvoTitle.textContent = `XONG ĐỢT ${wave}! NÂNG CẤP`;
    tdEvoGrid.innerHTML = '';

    for (const id of pool) {
      const def = WEAPON_DEFS[id];
      const nextRank = (weapon.ranks[id] || 0) + 1;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'td-evo-choice';
      btn.innerHTML = `
        <span class="td-evo-icon">${def.icon}</span>
        <span class="td-evo-name">${def.name}</span>
        <span class="td-evo-tier">Cấp ${nextRank}</span>
        <span class="td-evo-desc">${def.desc}</span>
      `;
      btn.addEventListener('click', () => {
        weapon.ranks[id] = nextRank;
        weapon.type = id;
        weapon.level += 1;
        choosingWeapon = false;
        tdWeaponOverlay.classList.add('hidden');
        addRing(player.x, player.y, 115, def.color);
        addBurst(player.x, player.y, '#f3e4aa', 16, 150);
        addPopup(player.x, player.y - 42, `${def.icon} ${def.name} LV.${nextRank}!`, '#f3e4aa', true);
        playSfx('catch', 2);
        prepTimer = 4.5;
        if (tdNextWaveBtn) tdNextWaveBtn.classList.remove('hidden');
        syncHud();
      });
      tdEvoGrid.appendChild(btn);
    }
    tdWeaponOverlay.classList.remove('hidden');
  }

  function pickEnemyWeapon() {
    if (wave < 2) return null;
    const chance = Math.min(0.45, 0.14 + (wave - 2) * 0.06);
    if (Math.random() > chance) return null;
    const id = ENEMY_WEAPON_LIST[Math.floor(Math.random() * ENEMY_WEAPON_LIST.length)];
    return ENEMY_WEAPONS[id];
  }

  function spawnEnemy() {
    const gateIdx = Math.floor(Math.random() * GATES.length);
    const gate = GATES[gateIdx];
    gateGlow[gateIdx] = 0.85;

    const jitter = (Math.random() - 0.5) * 68;
    const sx = gate.side === 'top' || gate.side === 'bottom' ? gate.x + jitter : gate.x + gate.nx * 14;
    const sy = gate.side === 'left' || gate.side === 'right' ? gate.y + jitter : gate.y + gate.ny * 14;

    const roll = Math.random();
    let type = 'penguin';
    if (wave >= 2 && roll < Math.min(0.3, 0.15 + wave * 0.015)) type = 'seal';
    else if (wave >= 3 && roll > 0.78) type = 'seagull';

    const scaleHp = 1 + (wave - 1) * 0.28;
    const scaleSpd = 1 + Math.min(0.42, (wave - 1) * 0.04);

    let cfg;
    if (type === 'seal') {
      cfg = { r: 22, hp: Math.round(122 * scaleHp), speed: 46 * scaleSpd, dmg: 13, reward: 12, flying: false };
    } else if (type === 'seagull') {
      cfg = { r: 15, hp: Math.round(44 * scaleHp), speed: 92 * scaleSpd, dmg: 7, reward: 9, flying: true };
    } else {
      cfg = { r: 15, hp: Math.round(58 * scaleHp), speed: 68 * scaleSpd, dmg: 7, reward: 6, flying: false };
    }

    const eq = type === 'seagull' && Math.random() < 0.65 ? null : pickEnemyWeapon();
    const maxHp = Math.round(cfg.hp * (eq ? eq.hpMul : 1));

    enemies.push({
      type,
      x: sx,
      y: sy,
      vx: 0,
      vy: 0,
      r: cfg.r,
      hp: maxHp,
      maxHp,
      speed: cfg.speed,
      dmg: Math.round(cfg.dmg * (eq ? eq.dmgMul : 1)),
      attackInterval: 0.85 * (eq ? eq.cdMul : 1),
      armor: eq ? eq.armor : 1.0,
      weaponId: eq ? eq.id : null,
      reward: cfg.reward + (eq ? 2 : 0),
      flying: cfg.flying,
      slowTimer: 0,
      hitTimer: 0,
      attackCd: 0.45,
      phase: Math.random() * Math.PI * 2,
      boss: false,
    });
  }

  function spawnBoss() {
    const gateIdx = Math.floor(Math.random() * GATES.length);
    const gate = GATES[gateIdx];
    gateGlow[gateIdx] = 1.4;
    const hp = Math.round(440 + wave * 150);
    enemies.push({
      type: 'seal',
      x: gate.x + gate.nx * 20,
      y: gate.y + gate.ny * 20,
      vx: 0,
      vy: 0,
      r: 33,
      hp,
      maxHp: hp,
      speed: 42 + Math.min(18, wave * 1.4),
      dmg: 22,
      attackInterval: 0.95,
      armor: 0.88,
      weaponId: 'bone',
      reward: 50,
      flying: false,
      slowTimer: 0,
      hitTimer: 0,
      attackCd: 0.55,
      phase: 0,
      boss: true,
    });
    addPopup(gate.x + gate.nx * 70, gate.y + gate.ny * 50, '👑 HẢI CẨU CHÚA!', '#fde047', true);
    playSfx('sealBark');
  }

  function addPopup(x, y, text, color = '#fff', big = false) {
    popups.push({ x, y, text, color, big, life: big ? 1.15 : 0.72, maxLife: big ? 1.15 : 0.72 });
  }

  function addBurst(x, y, color, count = 7, spd = 120) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = spd * (0.35 + Math.random() * 0.85);
      particles.push({
        x, y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        r: 2.5 + Math.random() * 3.5,
        color,
        life: 0.28 + Math.random() * 0.26,
        maxLife: 0.54,
      });
    }
  }

  function addRing(x, y, maxR, color) {
    rings.push({ x, y, r: 10, maxR, color, life: 0.32, maxLife: 0.32 });
  }

  function damageEnemy(e, rawDmg, knockX = 0, knockY = 0, slowSec = 0) {
    if (e.hp <= 0) return;
    const dmg = Math.max(1, Math.round(rawDmg * (e.armor || 1)));
    e.hp -= dmg;
    e.hitTimer = 0.14;
    if (slowSec > 0) e.slowTimer = Math.max(e.slowTimer, slowSec);
    e.vx += knockX;
    e.vy += knockY;
    if (e.hp <= 0) {
      kills++;
      addBurst(e.x, e.y, e.boss ? '#fde047' : '#e0f2fe', e.boss ? 22 : 9, e.boss ? 190 : 120);
      addPopup(e.x, e.y - e.r, e.boss ? 'HẠ BOSS!' : 'BỐP!', e.boss ? '#fde047' : '#fb923c', e.boss);
      const dropCount = e.boss ? 5 : 1;
      const each = Math.max(1, Math.round(e.reward / dropCount));
      for (let i = 0; i < dropCount; i++) {
        const a = Math.random() * Math.PI * 2;
        coins.push({
          x: e.x + Math.cos(a) * (e.boss ? 24 : 6),
          y: e.y + Math.sin(a) * (e.boss ? 24 : 6),
          value: each,
          life: 16,
          bob: Math.random() * Math.PI * 2,
        });
      }
      if (e.boss) {
        shake = Math.max(shake, 12);
        playSfx('boing');
      }
    }
  }

  function performStaffSwing(isManualSlam = false, targetX = null, targetY = null) {
    const st = getWeaponStats();
    const def = WEAPON_DEFS[weapon.type];
    const reach = isManualSlam ? st.reach + 28 : st.reach;
    const arc = isManualSlam ? Math.min(Math.PI * 2, st.arc + 1.1) : st.arc;
    const dmg = isManualSlam ? Math.round(st.dmg * 1.25) : st.dmg;
    const kbMul = isManualSlam ? 1.35 : 1.0;

    if (targetX !== null && targetY !== null) {
      player.facing = Math.atan2(targetY - player.y, targetX - player.x);
    }

    player.swingAnim = isManualSlam ? 0.28 : 0.22;
    player.swingDir *= -1;
    player.swingAngle = player.facing;
    player.swingArc = arc;
    player.swingReach = reach;

    slashArcs.push({
      x: player.x,
      y: player.y,
      angle: player.facing,
      arc,
      r: reach,
      color: def.color,
      life: 0.22,
      maxLife: 0.22,
    });

    if (isManualSlam) {
      addRing(player.x, player.y, reach, def.color);
    }

    let hitAny = false;
    for (const e of enemies) {
      if (e.hp <= 0) continue;
      const dx = e.x - player.x;
      const dy = e.y - player.y;
      const d = Math.hypot(dx, dy);
      if (d > reach + e.r) continue;
      if (arc < Math.PI * 1.95 && d > 18) {
        let diff = Math.atan2(dy, dx) - player.facing;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        if (Math.abs(diff) > arc * 0.55) continue;
      }
      const nx = d > 0.1 ? dx / d : Math.cos(player.facing);
      const ny = d > 0.1 ? dy / d : Math.sin(player.facing);
      const kb = (e.boss ? 0.42 : 1.0) * st.knockback * kbMul;
      damageEnemy(e, dmg, nx * kb, ny * kb, st.slowSec);
      hitAny = true;

      // Coral prism shoots small natural ice shards radially on hit!
      if (st.shardCount > 0 && isManualSlam) {
        for (let k = 0; k < st.shardCount; k++) {
          const sa = player.facing + (k - (st.shardCount - 1) * 0.5) * 0.45;
          projectiles.push({
            x: e.x,
            y: e.y,
            vx: Math.cos(sa) * 320,
            vy: Math.sin(sa) * 320,
            r: 5,
            dmg: st.shardDmg,
            splash: 0,
            kb: 55,
            slow: 0.9,
            color: '#5eead4',
            life: 0.55,
          });
        }
      }
    }

    if (hitAny) {
      shake = Math.max(shake, isManualSlam ? 6 : 3.2);
      playSfx('slap');
    } else if (isManualSlam) {
      playSfx('whiff');
    }
  }

  function triggerPlayerSlap(targetX = null, targetY = null) {
    if (!active || paused || gameover || choosingWeapon) return;
    if (player.slapCd > 0) return;
    player.slapCd = 0.42;
    performStaffSwing(true, targetX, targetY);
  }

  function repairStash() {
    if (!active || paused || gameover || choosingWeapon) return;
    if (gold < REPAIR_COST || stashHp >= stashMaxHp) return;
    gold -= REPAIR_COST;
    stashHp = Math.min(stashMaxHp, stashHp + REPAIR_AMOUNT);
    addRing(CENTER_X, CENTER_Y, 76, '#4ade80');
    addPopup(CENTER_X, CENTER_Y - 56, `+${REPAIR_AMOUNT} HP!`, '#4ade80', true);
    playSfx('catch', 1);
    syncHud();
    renderShop();
  }

  function selectPad(idx) {
    selectedPadIdx = idx;
    if (idx >= 0 && tdShop) {
      tdShop.classList.remove('hidden');
      renderShop();
    } else if (tdShop) {
      tdShop.classList.add('hidden');
    }
  }

  function buildTrap(padIdx, typeId) {
    const pad = pads[padIdx];
    const def = TRAP_TYPES[typeId];
    if (!pad || !def || pad.trap) return;
    if (gold < def.cost) return;
    gold -= def.cost;
    pad.trap = { type: typeId, level: 1, totalSpent: def.cost, cd: 0.3, angle: 0, spin: 0 };
    addBurst(pad.x, pad.y, def.color, 12, 130);
    addPopup(pad.x, pad.y - 24, `${def.icon} ${def.name}!`, def.color, false);
    playSfx('toss', 1);
    syncHud();
    renderShop();
  }

  function upgradeTrap(padIdx) {
    const pad = pads[padIdx];
    if (!pad || !pad.trap || pad.trap.level >= 3) return;
    const def = TRAP_TYPES[pad.trap.type];
    const cost = def.upgradeCosts[pad.trap.level - 1];
    if (gold < cost) return;
    gold -= cost;
    pad.trap.level += 1;
    pad.trap.totalSpent += cost;
    addBurst(pad.x, pad.y, '#f3e4aa', 16, 150);
    addRing(pad.x, pad.y, 70, '#f3e4aa');
    addPopup(pad.x, pad.y - 28, `LV.${pad.trap.level}!`, '#f3e4aa', true);
    playSfx('catch', pad.trap.level);
    syncHud();
    renderShop();
  }

  function sellTrap(padIdx) {
    const pad = pads[padIdx];
    if (!pad || !pad.trap) return;
    const refund = Math.round(pad.trap.totalSpent * 0.7);
    gold += refund;
    pad.trap = null;
    addPopup(pad.x, pad.y - 20, `+${refund} Cá`, '#f3e4aa', false);
    playSfx('whiff');
    syncHud();
    renderShop();
  }

  function syncHud() {
    if (tdWaveVal) tdWaveVal.textContent = String(wave);
    if (tdHpVal) tdHpVal.textContent = `${Math.max(0, Math.round(stashHp))}/${stashMaxHp}`;
    if (tdGoldVal) tdGoldVal.textContent = String(Math.floor(gold));
    if (tdWeaponVal) {
      const def = WEAPON_DEFS[weapon.type];
      tdWeaponVal.textContent = `${def.icon} Lv.${weapon.level}`;
    }
    if (tdRepairBtn) {
      tdRepairBtn.disabled = gold < REPAIR_COST || stashHp >= stashMaxHp;
      tdRepairBtn.textContent = stashHp >= stashMaxHp ? '🛠️ Đầy HP' : `🛠️ Sửa (${REPAIR_COST})`;
    }
  }

  function renderShop() {
    if (!tdShopGrid || !tdPadLabel) return;
    const pad = selectedPadIdx >= 0 ? pads[selectedPadIdx] : null;
    tdShopGrid.innerHTML = '';
    if (!pad) {
      tdPadLabel.textContent = 'CHỌN Ô ĐẶT BẪY';
      return;
    }

    if (!pad.trap) {
      tdPadLabel.textContent = `${pad.label} — BẪY TỰ NHIÊN`;
      for (const id of TRAP_ORDER) {
        const def = TRAP_TYPES[id];
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'td-card';
        btn.disabled = gold < def.cost;
        btn.innerHTML = `
          <span class="td-card-icon">${def.icon}</span>
          <span class="td-card-name">${def.name}</span>
          <span class="td-card-cost">🐟 ${def.cost}</span>
        `;
        btn.addEventListener('click', () => buildTrap(pad.idx, id));
        tdShopGrid.appendChild(btn);
      }
    } else {
      const def = TRAP_TYPES[pad.trap.type];
      const lv = pad.trap.level;
      tdPadLabel.textContent = `${pad.label} — ${def.icon} ${def.name} LV.${lv}`;
      const infoCard = document.createElement('div');
      infoCard.className = 'td-card';
      infoCard.style.cursor = 'default';
      infoCard.innerHTML = `
        <span class="td-card-icon">${def.icon}</span>
        <span class="td-card-name">${def.short}</span>
        <span class="td-card-cost">${'★'.repeat(lv)}${'☆'.repeat(3 - lv)}</span>
      `;
      tdShopGrid.appendChild(infoCard);

      const upBtn = document.createElement('button');
      upBtn.type = 'button';
      upBtn.className = 'td-card td-card-upgrade';
      if (lv < 3) {
        const uCost = def.upgradeCosts[lv - 1];
        upBtn.disabled = gold < uCost;
        upBtn.innerHTML = `
          <span class="td-card-icon">⬆️</span>
          <span class="td-card-name">Nâng LV.${lv + 1}</span>
          <span class="td-card-cost">🐟 ${uCost}</span>
        `;
        upBtn.addEventListener('click', () => upgradeTrap(pad.idx));
      } else {
        upBtn.disabled = true;
        upBtn.innerHTML = `
          <span class="td-card-icon">👑</span>
          <span class="td-card-name">ĐÃ TỐI ĐA</span>
          <span class="td-card-cost">MAX</span>
        `;
      }
      tdShopGrid.appendChild(upBtn);

      const sellBtn = document.createElement('button');
      sellBtn.type = 'button';
      sellBtn.className = 'td-card td-card-sell';
      const refund = Math.round(pad.trap.totalSpent * 0.7);
      sellBtn.innerHTML = `
        <span class="td-card-icon">♻️</span>
        <span class="td-card-name">Gỡ bẫy</span>
        <span class="td-card-cost">+${refund} 🐟</span>
      `;
      sellBtn.addEventListener('click', () => sellTrap(pad.idx));
      tdShopGrid.appendChild(sellBtn);

      const closeCard = document.createElement('button');
      closeCard.type = 'button';
      closeCard.className = 'td-card';
      closeCard.innerHTML = `
        <span class="td-card-icon">✅</span>
        <span class="td-card-name">Xong</span>
        <span class="td-card-cost">Đóng ô</span>
      `;
      closeCard.addEventListener('click', () => selectPad(-1));
      tdShopGrid.appendChild(closeCard);
    }
  }

  function resolveCircleRect(obj, rect) {
    const halfW = rect.w * 0.5;
    const halfH = rect.h * 0.5;
    const cx = Math.max(rect.x - halfW, Math.min(rect.x + halfW, obj.x));
    const cy = Math.max(rect.y - halfH, Math.min(rect.y + halfH, obj.y));
    const dx = obj.x - cx;
    const dy = obj.y - cy;
    const d = Math.hypot(dx, dy);
    if (d < obj.r && d > 0.0001) {
      const push = obj.r - d;
      obj.x += (dx / d) * push;
      obj.y += (dy / d) * push;
    } else if (d === 0) {
      obj.y += obj.r;
    }
  }

  function findNearestEnemy(x, y, maxRange) {
    let best = null;
    let bestD = maxRange;
    for (const e of enemies) {
      if (e.hp <= 0) continue;
      const d = Math.hypot(e.x - x, e.y - y);
      if (d < bestD) { bestD = d; best = e; }
    }
    return best;
  }

  function update(dt) {
    if (!active || paused || gameover || choosingWeapon) return;
    time += dt;
    if (shake > 0) shake = Math.max(0, shake - dt * 28);
    if (hitFlash > 0) hitFlash = Math.max(0, hitFlash - dt * 3.5);
    for (let i = 0; i < gateGlow.length; i++) {
      if (gateGlow[i] > 0) gateGlow[i] = Math.max(0, gateGlow[i] - dt * 1.4);
    }

    for (const s of snow) {
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      if (s.y > WORLD_H) { s.y = -4; s.x = Math.random() * WORLD_W; }
      if (s.x < 0) s.x = WORLD_W;
      if (s.x > WORLD_W) s.x = 0;
    }

    // Wave spawning
    if (spawnRemaining > 0) {
      spawnTimer -= dt;
      if (spawnTimer <= 0) {
        const batch = wave >= 4 ? Math.min(spawnRemaining, 2) : 1;
        for (let i = 0; i < batch; i++) {
          spawnEnemy();
          spawnRemaining--;
        }
        spawnTimer = Math.max(0.32, 1.08 - wave * 0.06);
      }
    } else if (enemies.length === 0) {
      if (prepTimer <= 0) {
        const bonus = 18 + wave * 6;
        gold += bonus;
        for (const c of coins) gold += c.value;
        coins = [];
        addPopup(CENTER_X, CENTER_Y - 76, `XONG ĐỢT ${wave}! +${bonus} 🐟`, '#4ade80', true);
        if (wave === 10 && !victoryShown) {
          victoryShown = true;
          addPopup(CENTER_X, CENTER_Y - 108, '★ VƯỢT 10 ĐỢT — VÔ TẬN! ★', '#f3e4aa', true);
        }
        syncHud();
        renderShop();
        openWeaponEvolution();
        return;
      } else {
        prepTimer -= dt;
        if (tdNextWaveBtn) {
          tdNextWaveBtn.textContent = `▶ ĐỢT ${wave + 1} (${Math.ceil(prepTimer)}s)`;
        }
        if (prepTimer <= 0) startNextWave();
      }
    }

    // Player movement
    let ix = 0, iy = 0;
    if (keysRef) {
      if (keysRef['w'] || keysRef['arrowup']) iy -= 1;
      if (keysRef['s'] || keysRef['arrowdown']) iy += 1;
      if (keysRef['a'] || keysRef['arrowleft']) ix -= 1;
      if (keysRef['d'] || keysRef['arrowright']) ix += 1;
    }
    if (ix === 0 && iy === 0 && mobileRef && typeof mobileRef.getMoveVector === 'function') {
      const mv = mobileRef.getMoveVector(dt);
      ix = mv.ix;
      iy = mv.iz;
    }
    if (ix !== 0 || iy !== 0) {
      const l = Math.hypot(ix, iy);
      const nx = ix / l;
      const ny = iy / l;
      const mag = Math.min(1, l);
      player.vx = nx * mag * 225;
      player.vy = ny * mag * 225;
      player.facing = Math.atan2(ny, nx);
      player.waddle += dt * 13 * mag;
    } else {
      player.vx *= Math.pow(0.001, dt);
      player.vy *= Math.pow(0.001, dt);
    }

    player.x += player.vx * dt;
    player.y += player.vy * dt;
    player.x = Math.max(ROOM_L + player.r, Math.min(ROOM_R - player.r, player.x));
    player.y = Math.max(ROOM_T + player.r, Math.min(ROOM_B - player.r, player.y));
    for (const pil of PILLARS) resolveCircleRect(player, pil);
    const sdx = player.x - CENTER_X;
    const sdy = player.y - CENTER_Y;
    const sd = Math.hypot(sdx, sdy);
    if (sd < STASH_R + player.r && sd > 0.01) {
      const push = STASH_R + player.r - sd;
      player.x += (sdx / sd) * push;
      player.y += (sdy / sd) * push;
    }

    if (player.slapCd > 0) player.slapCd -= dt;
    if (player.swingAnim > 0) player.swingAnim -= dt;

    // Auto-swing Gậy Băng (melee! no gun!)
    if (player.autoSwingCd > 0) player.autoSwingCd -= dt;
    if (player.autoSwingCd <= 0) {
      const st = getWeaponStats();
      const target = findNearestEnemy(player.x, player.y, st.reach + 24);
      if (target) {
        player.facing = Math.atan2(target.y - player.y, target.x - player.x);
        performStaffSwing(false, target.x, target.y);
        player.autoSwingCd = st.cooldown;
      }
    }

    // Natural Traps update (rebalanced lower damage, tactical CC!)
    for (const pad of pads) {
      const tr = pad.trap;
      if (!tr) continue;
      const def = TRAP_TYPES[tr.type];
      const lv = tr.level;
      const dmg = def.dmgs[lv - 1];
      if (tr.cd > 0) tr.cd -= dt;
      tr.spin += dt * (2.2 + lv * 0.9);

      if (tr.type === 'spikes') {
        if (tr.cd <= 0) {
          let hit = false;
          for (const e of enemies) {
            if (e.flying || e.hp <= 0) continue;
            if (Math.hypot(e.x - pad.x, e.y - pad.y) <= def.range + e.r) {
              damageEnemy(e, dmg, 0, 0, 1.15 + lv * 0.3);
              hit = true;
            }
          }
          if (hit) tr.cd = 0.72 - lv * 0.06;
        }
      } else if (tr.type === 'cannon') {
        const tgt = findNearestEnemy(pad.x, pad.y, def.range + (lv - 1) * 20);
        if (tgt) {
          tr.angle = Math.atan2(tgt.y - pad.y, tgt.x - pad.x);
          if (tr.cd <= 0) {
            projectiles.push({
              x: pad.x + Math.cos(tr.angle) * 14,
              y: pad.y + Math.sin(tr.angle) * 14,
              vx: Math.cos(tr.angle) * (310 + lv * 28),
              vy: Math.sin(tr.angle) * (310 + lv * 28),
              r: 8 + lv * 1.4,
              dmg,
              splash: 34 + lv * 10,
              kb: 105 + lv * 28,
              slow: 0.65,
              color: '#e0f2fe',
              life: 1.1,
            });
            tr.cd = Math.max(0.7, 1.18 - lv * 0.14);
          }
        }
      } else if (tr.type === 'fan') {
        if (tr.cd <= 0) {
          const range = def.range + (lv - 1) * 20;
          const nearby = enemies.some(e => e.hp > 0 && Math.hypot(e.x - pad.x, e.y - pad.y) <= range + e.r);
          if (nearby) {
            addRing(pad.x, pad.y, range, '#7dd3fc');
            for (const e of enemies) {
              const dx = e.x - pad.x;
              const dy = e.y - pad.y;
              const d = Math.hypot(dx, dy);
              if (d <= range + e.r) {
                const nx = d > 0.1 ? dx / d : 1;
                const ny = d > 0.1 ? dy / d : 0;
                const kb = e.boss ? 85 : 225 + lv * 45;
                damageEnemy(e, dmg, nx * kb, ny * kb, 1.55 + lv * 0.45);
              }
            }
            tr.cd = Math.max(1.55, 2.5 - lv * 0.28);
          }
        }
      } else if (tr.type === 'aurora') {
        if (tr.cd <= 0) {
          const range = def.range + (lv - 1) * 24;
          const maxChains = 1 + lv;
          let current = findNearestEnemy(pad.x, pad.y, range);
          if (current) {
            const hitSet = new Set();
            let px = pad.x;
            let py = pad.y - 12;
            for (let c = 0; c < maxChains && current; c++) {
              hitSet.add(current);
              bolts.push({ x1: px, y1: py, x2: current.x, y2: current.y, life: 0.22, maxLife: 0.22 });
              damageEnemy(current, dmg, 0, 0, 0.55);
              px = current.x;
              py = current.y;
              let next = null;
              let bestD = 135;
              for (const cand of enemies) {
                if (cand.hp <= 0 || hitSet.has(cand)) continue;
                const d = Math.hypot(cand.x - px, cand.y - py);
                if (d < bestD) { bestD = d; next = cand; }
              }
              current = next;
            }
            tr.cd = Math.max(1.05, 1.65 - lv * 0.18);
          }
        }
      }
    }

    // Projectiles (natural snowballs & ice shards)
    for (let i = projectiles.length - 1; i >= 0; i--) {
      const p = projectiles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      let hit = p.life <= 0 || p.x < ROOM_L || p.x > ROOM_R || p.y < ROOM_T || p.y > ROOM_B;
      if (!hit) {
        for (const e of enemies) {
          if (e.hp <= 0) continue;
          if (Math.hypot(e.x - p.x, e.y - p.y) <= e.r + p.r) {
            hit = true;
            const d = Math.hypot(p.vx, p.vy) || 1;
            const nx = p.vx / d;
            const ny = p.vy / d;
            if (p.splash > 0) {
              addRing(p.x, p.y, p.splash, '#e0f2fe');
              for (const o of enemies) {
                if (o.hp <= 0) continue;
                if (Math.hypot(o.x - p.x, o.y - p.y) <= p.splash + o.r) {
                  damageEnemy(o, p.dmg, nx * p.kb * 0.8, ny * p.kb * 0.8, p.slow);
                }
              }
            } else {
              damageEnemy(e, p.dmg, nx * p.kb, ny * p.kb, p.slow);
            }
            addBurst(p.x, p.y, p.color, 5, 85);
            break;
          }
        }
      }
      if (hit) projectiles.splice(i, 1);
    }

    // Enemies AI
    for (let i = enemies.length - 1; i >= 0; i--) {
      const e = enemies[i];
      if (e.hp <= 0) { enemies.splice(i, 1); continue; }
      if (e.hitTimer > 0) e.hitTimer -= dt;
      if (e.slowTimer > 0) e.slowTimer -= dt;
      if (e.attackCd > 0) e.attackCd -= dt;
      e.phase += dt * 7;

      const dx = CENTER_X - e.x;
      const dy = CENTER_Y - e.y;
      const dist = Math.hypot(dx, dy) || 1;
      const spdMul = e.slowTimer > 0 ? 0.5 : 1.0;

      const desiredVx = (dx / dist) * e.speed * spdMul;
      const desiredVy = (dy / dist) * e.speed * spdMul;
      e.vx += (desiredVx - e.vx) * Math.min(1, dt * 6);
      e.vy += (desiredVy - e.vy) * Math.min(1, dt * 6);

      for (let j = i + 1; j < enemies.length; j++) {
        const o = enemies[j];
        const sdx2 = e.x - o.x;
        const sdy2 = e.y - o.y;
        const sd2 = Math.hypot(sdx2, sdy2);
        const minD = e.r + o.r - 2;
        if (sd2 < minD && sd2 > 0.01) {
          const push = (minD - sd2) * 0.45;
          const px = (sdx2 / sd2) * push;
          const py = (sdy2 / sd2) * push;
          e.x += px; e.y += py;
          o.x -= px; o.y -= py;
        }
      }

      e.x += e.vx * dt;
      e.y += e.vy * dt;
      e.x = Math.max(ROOM_L + e.r * 0.6, Math.min(ROOM_R - e.r * 0.6, e.x));
      e.y = Math.max(ROOM_T + e.r * 0.6, Math.min(ROOM_B - e.r * 0.6, e.y));
      if (!e.flying) {
        for (const pil of PILLARS) resolveCircleRect(e, pil);
      }

      const sdCenter = Math.hypot(e.x - CENTER_X, e.y - CENTER_Y);
      if (sdCenter < STASH_R + e.r + 3) {
        const nx = (e.x - CENTER_X) / (sdCenter || 1);
        const ny = (e.y - CENTER_Y) / (sdCenter || 1);
        e.x = CENTER_X + nx * (STASH_R + e.r + 2);
        e.y = CENTER_Y + ny * (STASH_R + e.r + 2);
        if (e.attackCd <= 0) {
          stashHp -= e.dmg;
          e.attackCd = e.attackInterval || 0.85;
          hitFlash = 0.65;
          shake = Math.max(shake, e.boss ? 11 : 6);
          addBurst(CENTER_X + nx * STASH_R, CENTER_Y + ny * STASH_R, '#f87171', 6, 95);
          addPopup(CENTER_X, CENTER_Y - 52, `-${e.dmg}`, '#f87171', false);
          playSfx('hit');
          syncHud();
          if (stashHp <= 0) { triggerGameOver(); return; }
        }
      }
    }

    // Coins
    for (let i = coins.length - 1; i >= 0; i--) {
      const c = coins[i];
      c.bob += dt * 5;
      c.life -= dt;
      const dx = player.x - c.x;
      const dy = player.y - c.y;
      const d = Math.hypot(dx, dy);
      if (d < 150 || c.life < 11.5) {
        const pull = c.life < 11.5 ? 290 : 340;
        c.x += (dx / (d || 1)) * pull * dt;
        c.y += (dy / (d || 1)) * pull * dt;
      }
      if (d < player.r + 14 || c.life <= 0) {
        gold += c.value;
        coins.splice(i, 1);
        syncHud();
        if (selectedPadIdx >= 0) renderShop();
      }
    }

    // VFX decay
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= Math.pow(0.08, dt);
      p.vy *= Math.pow(0.08, dt);
      p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }
    for (let i = rings.length - 1; i >= 0; i--) {
      const r = rings[i];
      r.life -= dt;
      r.r = r.maxR * (1 - r.life / r.maxLife);
      if (r.life <= 0) rings.splice(i, 1);
    }
    for (let i = bolts.length - 1; i >= 0; i--) {
      bolts[i].life -= dt;
      if (bolts[i].life <= 0) bolts.splice(i, 1);
    }
    for (let i = slashArcs.length - 1; i >= 0; i--) {
      slashArcs[i].life -= dt;
      if (slashArcs[i].life <= 0) slashArcs.splice(i, 1);
    }
    for (let i = popups.length - 1; i >= 0; i--) {
      const pop = popups[i];
      pop.y -= 32 * dt;
      pop.life -= dt;
      if (pop.life <= 0) popups.splice(i, 1);
    }
  }

  function triggerGameOver() {
    gameover = true;
    stashHp = 0;
    syncHud();
    if (tdShop) tdShop.classList.add('hidden');
    if (tdWeaponOverlay) tdWeaponOverlay.classList.add('hidden');
    let isNewBest = false;
    if (wave > waveBest) {
      waveBest = wave;
      isNewBest = true;
      try { localStorage.setItem('penguin_td_best_wave', String(waveBest)); } catch (_) {}
    }
    if (goBadge) goBadge.textContent = 'KHO CÁ THẤT THỦ!';
    if (goTitle) goTitle.textContent = `ĐỢT ${wave}`;
    if (goReason) goReason.textContent = 'Đàn quái Nam Cực đã cướp mất kho cá!';
    if (goScore) goScore.textContent = `W${wave}`;
    if (goBest) goBest.textContent = `W${waveBest}`;
    if (goKOs) goKOs.textContent = String(kills);
    if (newBestTag) newBestTag.classList.toggle('hidden', !isNewBest);
    if (gameOverOverlay) gameOverOverlay.classList.remove('hidden');
    playSfx('splash');
  }

  function handlePointerDown(screenX, screenY) {
    if (!active || paused || gameover || choosingWeapon) return false;
    const wx = (screenX - viewOX) / viewScale;
    const wy = (screenY - viewOY) / viewScale;

    for (const pad of pads) {
      if (Math.hypot(wx - pad.x, wy - pad.y) <= 34) {
        if (selectedPadIdx === pad.idx) selectPad(-1);
        else selectPad(pad.idx);
        return true;
      }
    }

    if (selectedPadIdx >= 0) {
      selectPad(-1);
      return true;
    }
    triggerPlayerSlap(wx, wy);
    return true;
  }

  function handleKey(k) {
    if (!active || paused || gameover || choosingWeapon) return false;
    if (k === ' ') { triggerPlayerSlap(null, null); return true; }
    if (selectedPadIdx >= 0 && ['1', '2', '3', '4'].includes(k)) {
      const pad = pads[selectedPadIdx];
      if (pad && !pad.trap) { buildTrap(pad.idx, TRAP_ORDER[Number(k) - 1]); return true; }
      if (pad && pad.trap && k === '1') { upgradeTrap(pad.idx); return true; }
    }
    return false;
  }

  function drawRoundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
  }

  function drawEnemyWeapon(ctx, e) {
    if (!e.weaponId) return;
    ctx.save();
    const ang = Math.atan2(CENTER_Y - e.y, CENTER_X - e.x);
    ctx.rotate(ang);
    const ox = e.r * 0.72;
    const oy = e.r * 0.55;
    if (e.weaponId === 'bone') {
      // Natural Fishbone / Whalebone club
      ctx.fillStyle = '#f5f0dc';
      ctx.strokeStyle = '#3f2715';
      ctx.lineWidth = 2;
      drawRoundedRect(ctx, ox - 3, oy - 3, e.boss ? 26 : 16, e.boss ? 7 : 5, 3);
      ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(ox + (e.boss ? 22 : 12), oy, e.boss ? 6 : 4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else if (e.weaponId === 'shard') {
      // Jagged Ice Shard
      ctx.fillStyle = '#a5f3fc';
      ctx.strokeStyle = '#0c4a6e';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(ox + 16, oy);
      ctx.lineTo(ox - 2, oy - 5);
      ctx.lineTo(ox - 2, oy + 5);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    } else if (e.weaponId === 'shell') {
      // Hardened Frost Shell shield held in front
      ctx.fillStyle = '#7dd3fc';
      ctx.strokeStyle = '#0c4a6e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(ox + 3, 0, e.r * 0.65, -Math.PI * 0.45, Math.PI * 0.45);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(ox + 4, 0, 5, e.r * 0.55, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    } else if (e.weaponId === 'pebble') {
      // Heavy glacier stone held forward
      ctx.fillStyle = '#94a3b8';
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(ox + 4, oy, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }

  function drawPlayerStaff(ctx) {
    const def = WEAPON_DEFS[weapon.type];
    const swingOffset = player.swingAnim > 0
      ? Math.sin((player.swingAnim / 0.24) * Math.PI) * 1.15 * player.swingDir
      : Math.sin(time * 3) * 0.08;
    const len = 30 + Math.min(18, weapon.level * 2.5);

    ctx.save();
    ctx.rotate(player.facing + swingOffset);

    // Driftwood / ice-carved shaft
    ctx.fillStyle = weapon.type === 'whalebone' ? '#e7dec2' : '#785a3a';
    ctx.strokeStyle = '#2e1f11';
    ctx.lineWidth = 2.4;
    drawRoundedRect(ctx, 8, -3, len, 6, 3);
    ctx.fill(); ctx.stroke();

    // Natural head matching evolved type
    if (weapon.type === 'icicle') {
      ctx.fillStyle = '#7dd3fc';
      ctx.strokeStyle = '#0c4a6e';
      ctx.beginPath();
      ctx.moveTo(8 + len + 16, 0);
      ctx.lineTo(8 + len - 2, -8);
      ctx.lineTo(8 + len - 2, 8);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    } else if (weapon.type === 'whalebone') {
      ctx.fillStyle = '#f3e4aa';
      ctx.strokeStyle = '#3f2715';
      ctx.beginPath(); ctx.ellipse(8 + len + 4, 0, 10, 12, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else if (weapon.type === 'blizzard') {
      ctx.strokeStyle = '#bae6fd';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(8 + len + 2, 0, 11, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#e0f2fe';
      ctx.beginPath(); ctx.arc(8 + len + 2, 0, 5, 0, Math.PI * 2); ctx.fill();
    } else if (weapon.type === 'coral') {
      ctx.fillStyle = def.color;
      ctx.strokeStyle = '#042f2e';
      ctx.beginPath();
      ctx.moveTo(8 + len + 14, 0);
      ctx.lineTo(8 + len + 2, -9);
      ctx.lineTo(8 + len - 8, 0);
      ctx.lineTo(8 + len + 2, 9);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }

  function draw(ctx, W, H) {
    if (!active) return;
    const padX = 16;
    const padTop = 64;
    const padBot = 28;
    const availW = Math.max(100, W - padX * 2);
    const availH = Math.max(100, H - padTop - padBot);
    viewScale = Math.min(availW / WORLD_W, availH / WORLD_H);
    viewOX = (W - WORLD_W * viewScale) * 0.5;
    viewOY = padTop + (availH - WORLD_H * viewScale) * 0.5;

    const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
    bgGrad.addColorStop(0, '#07223a');
    bgGrad.addColorStop(0.55, '#0b3659');
    bgGrad.addColorStop(1, '#082946');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Subtle aurora sky ribbon
    ctx.save();
    ctx.globalAlpha = 0.16;
    const aurGrad = ctx.createLinearGradient(0, 0, W, H * 0.35);
    aurGrad.addColorStop(0, '#2dd4bf');
    aurGrad.addColorStop(0.5, '#38bdf8');
    aurGrad.addColorStop(1, '#818cf8');
    ctx.fillStyle = aurGrad;
    ctx.beginPath();
    ctx.moveTo(0, H * 0.18 + Math.sin(time * 0.7) * 18);
    ctx.bezierCurveTo(W * 0.33, H * 0.04, W * 0.66, H * 0.28, W, H * 0.12 + Math.cos(time * 0.6) * 18);
    ctx.lineTo(W, 0); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();
    ctx.restore();

    const sx = shake > 0 ? (Math.random() - 0.5) * shake : 0;
    const sy = shake > 0 ? (Math.random() - 0.5) * shake : 0;

    ctx.save();
    ctx.translate(viewOX + sx, viewOY + sy);
    ctx.scale(viewScale, viewScale);

    // 1. Soul Knight-style Room Floor
    ctx.fillStyle = '#051526';
    drawRoundedRect(ctx, 8, 12, WORLD_W, WORLD_H, 24); ctx.fill();

    ctx.fillStyle = '#3b6f96';
    drawRoundedRect(ctx, 0, 0, WORLD_W, WORLD_H, 22); ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = '#0f2842'; ctx.stroke();

    ctx.fillStyle = '#d7f0ff';
    drawRoundedRect(ctx, 6, 6, WORLD_W - 12, WALL_T - 10, 14); ctx.fill();

    const floorGrad = ctx.createRadialGradient(CENTER_X, CENTER_Y, 40, CENTER_X, CENTER_Y, 540);
    floorGrad.addColorStop(0, '#c8efff');
    floorGrad.addColorStop(0.55, '#9ed6f2');
    floorGrad.addColorStop(1, '#76b9de');
    ctx.fillStyle = floorGrad;
    drawRoundedRect(ctx, ROOM_L, ROOM_T, ROOM_R - ROOM_L, ROOM_B - ROOM_T, 14); ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = '#1f4f73'; ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.lineWidth = 1.5;
    for (let x = ROOM_L + 64; x < ROOM_R; x += 64) {
      ctx.beginPath(); ctx.moveTo(x, ROOM_T); ctx.lineTo(x, ROOM_B); ctx.stroke();
    }
    for (let y = ROOM_T + 64; y < ROOM_B; y += 64) {
      ctx.beginPath(); ctx.moveTo(ROOM_L, y); ctx.lineTo(ROOM_R, y); ctx.stroke();
    }

    ctx.save();
    ctx.strokeStyle = 'rgba(14, 116, 144, 0.32)';
    ctx.lineWidth = 4;
    ctx.setLineDash([12, 8]);
    ctx.beginPath(); ctx.arc(CENTER_X, CENTER_Y, 138, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();

    // 2. Gates
    for (let i = 0; i < GATES.length; i++) {
      const g = GATES[i];
      const glow = gateGlow[i];
      ctx.save();
      ctx.fillStyle = glow > 0.05 ? `rgba(248, 113, 113, ${0.45 + glow * 0.4})` : '#173859';
      drawRoundedRect(ctx, g.x - g.w * 0.5, g.y - g.h * 0.5, g.w, g.h, 8);
      ctx.fill();
      ctx.lineWidth = 3; ctx.strokeStyle = '#07182a'; ctx.stroke();
      ctx.restore();
    }

    // 3. Natural Trap Pads
    for (const pad of pads) {
      const sel = pad.idx === selectedPadIdx;
      ctx.save();
      ctx.translate(pad.x, pad.y);

      if (sel) {
        ctx.strokeStyle = '#f3e4aa';
        ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(0, 0, 35 + Math.sin(time * 7) * 2, 0, Math.PI * 2); ctx.stroke();
      }

      if (!pad.trap) {
        ctx.fillStyle = sel ? 'rgba(243, 228, 170, 0.48)' : 'rgba(224, 242, 254, 0.52)';
        ctx.strokeStyle = sel ? '#f3e4aa' : '#25638d';
        ctx.lineWidth = 2.5;
        drawRoundedRect(ctx, -26, -26, 52, 52, 10); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#0f3f63';
        ctx.font = '900 22px system-ui, sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('+', 0, 1);
      } else {
        const tr = pad.trap;
        const lv = tr.level;
        if (sel) {
          const rPreview = TRAP_TYPES[tr.type].range + (tr.type === 'spikes' ? 0 : (lv - 1) * 22);
          ctx.fillStyle = 'rgba(125, 211, 252, 0.14)';
          ctx.strokeStyle = 'rgba(125, 211, 252, 0.55)';
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(0, 0, rPreview, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }
        // Natural frost mound base
        ctx.fillStyle = '#3b6f96';
        ctx.strokeStyle = '#0f2842';
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.ellipse(0, 4, 27, 22, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

        ctx.save();
        if (tr.type === 'spikes') {
          // Natural icicle cluster
          ctx.fillStyle = '#bae6fd';
          ctx.strokeStyle = '#0c4a6e';
          ctx.lineWidth = 2;
          const cnt = 3 + lv;
          for (let k = 0; k < cnt; k++) {
            const a = (k / cnt) * Math.PI * 2 + 0.3;
            const px = Math.cos(a) * 12;
            const py = Math.sin(a) * 10;
            ctx.beginPath();
            ctx.moveTo(px, py - 14 - lv * 1.5);
            ctx.lineTo(px - 6, py + 5);
            ctx.lineTo(px + 6, py + 5);
            ctx.closePath();
            ctx.fill(); ctx.stroke();
          }
        } else if (tr.type === 'cannon') {
          // Natural Snow Geyser mound (no mechanical barrel!)
          ctx.fillStyle = '#f0f9ff';
          ctx.strokeStyle = '#1e40af';
          ctx.lineWidth = 2.2;
          ctx.beginPath(); ctx.arc(0, 0, 17 + lv * 1.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#38bdf8';
          ctx.beginPath(); ctx.ellipse(0, -3, 9, 6, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath(); ctx.arc(Math.cos(tr.angle) * 6, -4 + Math.sin(tr.angle) * 4, 5, 0, Math.PI * 2); ctx.fill();
        } else if (tr.type === 'fan') {
          // Natural Blizzard Vortex hollow (no metal blades!)
          ctx.rotate(tr.spin);
          ctx.strokeStyle = '#e0f2fe';
          ctx.lineWidth = 3.5;
          for (let b = 0; b < 3; b++) {
            ctx.rotate((Math.PI * 2) / 3);
            ctx.beginPath();
            ctx.arc(0, 0, 11 + lv * 1.5, 0.2, 1.5);
            ctx.stroke();
          }
          ctx.fillStyle = '#7dd3fc';
          ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2); ctx.fill();
        } else if (tr.type === 'aurora') {
          // Natural Aurora Ice Prism crystal (no tesla coil!)
          ctx.fillStyle = '#5eead4';
          ctx.strokeStyle = '#0f766e';
          ctx.lineWidth = 2.2;
          const h = 16 + lv * 3 + Math.sin(time * 6) * 2;
          ctx.beginPath();
          ctx.moveTo(0, -h);
          ctx.lineTo(12, -1);
          ctx.lineTo(7, 10);
          ctx.lineTo(-7, 10);
          ctx.lineTo(-12, -1);
          ctx.closePath();
          ctx.fill(); ctx.stroke();
          ctx.fillStyle = 'rgba(255,255,255,0.65)';
          ctx.beginPath(); ctx.moveTo(0, -h + 3); ctx.lineTo(5, -2); ctx.lineTo(-2, -1); ctx.closePath(); ctx.fill();
        }
        ctx.restore();

        for (let l = 0; l < lv; l++) {
          ctx.fillStyle = '#f3e4aa';
          ctx.strokeStyle = '#2e2612';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(-((lv - 1) * 6) + l * 12, 22, 4, 0, Math.PI * 2);
          ctx.fill(); ctx.stroke();
        }
      }
      ctx.restore();
    }

    // 4. Pillars
    for (const pil of PILLARS) {
      ctx.save();
      ctx.fillStyle = 'rgba(7, 24, 42, 0.25)';
      drawRoundedRect(ctx, pil.x - pil.w * 0.5 + 4, pil.y - pil.h * 0.5 + 9, pil.w, pil.h, 12); ctx.fill();
      ctx.fillStyle = '#5fa8d3';
      ctx.strokeStyle = '#0f2842';
      ctx.lineWidth = 3;
      drawRoundedRect(ctx, pil.x - pil.w * 0.5, pil.y - pil.h * 0.5, pil.w, pil.h, 11); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#effaff';
      drawRoundedRect(ctx, pil.x - pil.w * 0.5 + 4, pil.y - pil.h * 0.5 + 3, pil.w - 8, pil.h * 0.5, 8); ctx.fill();
      ctx.restore();
    }

    // 5. Center Kho Cá
    ctx.save();
    ctx.translate(CENTER_X, CENTER_Y);
    ctx.fillStyle = 'rgba(7, 24, 42, 0.3)';
    ctx.beginPath(); ctx.ellipse(0, 26, 48, 16, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = hitFlash > 0.1 ? '#fecaca' : '#38bdf8';
    ctx.strokeStyle = '#07182a';
    ctx.lineWidth = 4;
    drawRoundedRect(ctx, -40, -34, 80, 62, 14); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e0f2fe';
    drawRoundedRect(ctx, -36, -30, 72, 24, 10); ctx.fill();
    ctx.font = '32px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('🐟', 0, -2 + Math.sin(time * 4) * 2.5);

    const hpRatio = Math.max(0, stashHp / stashMaxHp);
    ctx.fillStyle = '#07182a';
    drawRoundedRect(ctx, -42, -52, 84, 12, 5); ctx.fill();
    ctx.fillStyle = hpRatio > 0.5 ? '#4ade80' : hpRatio > 0.25 ? '#facc15' : '#ef4444';
    if (hpRatio > 0) {
      drawRoundedRect(ctx, -39, -49, 78 * hpRatio, 6, 3); ctx.fill();
    }
    ctx.restore();

    // 6. Coins
    for (const c of coins) {
      ctx.save();
      ctx.translate(c.x, c.y + Math.sin(c.bob) * 3);
      ctx.fillStyle = '#f3e4aa';
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.font = '11px system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('🐟', 0, 1);
      ctx.restore();
    }

    // Staff slash arcs
    for (const sa of slashArcs) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, sa.life / sa.maxLife) * 0.72;
      ctx.strokeStyle = sa.color;
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(sa.x, sa.y, sa.r * 0.85, sa.angle - sa.arc * 0.5, sa.angle + sa.arc * 0.5);
      ctx.stroke();
      ctx.restore();
    }

    // 7. Player Penguin + Gậy Băng
    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.fillStyle = 'rgba(7, 24, 42, 0.28)';
    ctx.beginPath(); ctx.ellipse(0, 14, 16, 6, 0, 0, Math.PI * 2); ctx.fill();
    drawPlayerStaff(ctx);
    ctx.rotate(Math.sin(player.waddle) * 0.14);
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = '#07182a';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(0, 0, 16, 18, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath(); ctx.ellipse(0, 3, 10, 12, 0, 0, Math.PI * 2); ctx.fill();
    const bx = Math.cos(player.facing) * 14;
    const by = Math.sin(player.facing) * 12;
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath(); ctx.arc(bx, by, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath(); ctx.arc(-4.5, -5, 2.3, 0, Math.PI * 2); ctx.arc(4.5, -5, 2.3, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // 8. Enemies (+ Natural Weapons)
    for (const e of enemies) {
      ctx.save();
      ctx.translate(e.x, e.y + (e.flying ? -8 + Math.sin(e.phase) * 4 : Math.sin(e.phase) * 1.5));
      ctx.fillStyle = 'rgba(7, 24, 42, 0.25)';
      ctx.beginPath(); ctx.ellipse(0, e.flying ? 18 : e.r * 0.78, e.r * 0.85, e.r * 0.32, 0, 0, Math.PI * 2); ctx.fill();

      const bodyColor = e.hitTimer > 0
        ? '#ffffff'
        : e.slowTimer > 0
          ? '#60a5fa'
          : e.type === 'seal'
            ? (e.boss ? '#475569' : '#64748b')
            : e.type === 'seagull'
              ? '#f1f5f9'
              : '#0f172a';

      ctx.fillStyle = bodyColor;
      ctx.strokeStyle = '#07182a';
      ctx.lineWidth = e.boss ? 4 : 2.5;
      ctx.beginPath(); ctx.arc(0, 0, e.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

      if (e.type === 'penguin') {
        ctx.fillStyle = '#e2e8f0';
        ctx.beginPath(); ctx.ellipse(0, 3, e.r * 0.56, e.r * 0.62, 0, 0, Math.PI * 2); ctx.fill();
      } else if (e.type === 'seagull') {
        ctx.fillStyle = '#94a3b8';
        ctx.beginPath();
        ctx.ellipse(-e.r * 0.8, 0, e.r * 0.55, 4, Math.sin(e.phase * 1.5) * 0.5, 0, Math.PI * 2);
        ctx.ellipse(e.r * 0.8, 0, e.r * 0.55, 4, -Math.sin(e.phase * 1.5) * 0.5, 0, Math.PI * 2);
        ctx.fill();
      }

      drawEnemyWeapon(ctx, e);

      if (e.boss) {
        ctx.font = '22px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('👑', 0, -e.r - 4);
      }

      if (e.hp < e.maxHp) {
        const bw = Math.max(24, e.r * 1.8);
        ctx.fillStyle = '#07182a';
        ctx.fillRect(-bw * 0.5, -e.r - (e.boss ? 26 : 10), bw, 5);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(-bw * 0.5 + 1, -e.r - (e.boss ? 25 : 9), (bw - 2) * Math.max(0, e.hp / e.maxHp), 3);
      }
      ctx.restore();
    }

    // 9. Projectiles, Aurora Arcs, Rings & Particles
    for (const p of projectiles) {
      ctx.fillStyle = p.color;
      ctx.strokeStyle = '#0c4a6e';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    for (const b of bolts) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, b.life / b.maxLife);
      ctx.strokeStyle = '#5eead4';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(b.x1, b.y1);
      ctx.lineTo((b.x1 + b.x2) * 0.5 + (Math.random() - 0.5) * 18, (b.y1 + b.y2) * 0.5 + (Math.random() - 0.5) * 18);
      ctx.lineTo(b.x2, b.y2);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }
    for (const r of rings) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, r.life / r.maxLife);
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
    for (const pt of particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    for (const pop of popups) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pop.life / pop.maxLife);
      ctx.font = pop.big ? '900 22px system-ui, sans-serif' : '900 15px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#07182a';
      ctx.lineWidth = 4;
      ctx.strokeText(pop.text, pop.x, pop.y);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.restore();
    }

    ctx.fillStyle = 'rgba(241, 249, 255, 0.55)';
    for (const s of snow) {
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
    }

    ctx.restore();
  }

  return {
    bindDeps,
    reset,
    setActive,
    setPaused,
    update,
    draw,
    handlePointerDown,
    handleKey,
    isActive: () => active,
  };
})();
