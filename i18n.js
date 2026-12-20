// ============================================================================
// Lightweight i18n Module for "CÁ CỦA TAO!" / "MY FISH!"
// Cách thêm ngôn ngữ mới (VD: Nhật 'ja', Hàn 'ko', Pháp 'fr'):
//   1. Thêm 1 dòng vào I18N_LANGS
//   2. Copy 1 block trong I18N_DICT và dịch các giá trị
// Key nào chưa kịp dịch sẽ tự fallback về tiếng Anh ('en').
// ============================================================================

const I18N_LANGS = [
  { code: 'vi', label: 'VI', flag: '🇻🇳', name: 'Tiếng Việt' },
  { code: 'en', label: 'EN', flag: '🇬🇧', name: 'English' },
];

const I18N_DICT = {
  vi: {
    pageTitle: 'CÁ CỦA TAO! — 3D Penguin Iceberg',

    // Top HUD
    'hud.juggle': 'TUNG HỨNG',
    'hud.menu': 'MENU',
    'hud.menuTitle': 'Menu & Cài đặt (ESC / P)',
    'hud.langTitle': 'Đổi ngôn ngữ',
    'hud.seagullWarn': 'HẢI ÂU SÀ NGANG — ĐỪNG TUNG CÁ!',

    // Bottom Controls Bar
    'controls.move': 'Di chuyển',
    'controls.action': 'Tung cá / Tát',
    'controls.menu': 'Menu',

    // Start Overlay
    'start.title': '🐧 CÁ CỦA TAO! 🐟',
    'start.guide1Html': '<kbd>WASD</kbd> di chuyển • <kbd>SPACE</kbd> / <kbd>Click</kbd> ôm cá → <strong>tung</strong>, rảnh tay → <strong>tát</strong>',
    'start.guide2Html': '🦅 Thấy hải âu → <strong>ôm chặt cá</strong> • 🧊 Đừng để nghiêng rơi xuống biển!',
    'start.playBtn': 'CHƠI NGAY (SPACE)',

    // Pause / Settings Modal
    'pause.title': 'TẠM DỪNG',
    'settings.music': 'Nhạc nền',
    'settings.musicAria': 'Âm lượng nhạc nền',
    'settings.musicTitle': 'Bật/Tắt nhạc nền (M)',
    'settings.sfx': 'Âm thanh',
    'settings.sfxAria': 'Âm lượng hiệu ứng',
    'settings.sfxTitle': 'Bật/Tắt hiệu ứng (N)',
    'settings.on': 'BẬT',
    'settings.off': 'TẮT',
    'pause.resume': 'TIẾP TỤC',
    'pause.restart': '↻ CHƠI LẠI (R)',

    // Game Over Modal
    'go.statScore': 'ĐIỂM',
    'go.statBest': 'KỶ LỤC',
    'go.statKOs': 'ĐỊCH BỊ TÁT',
    'go.newBest': '★ KỶ LỤC MỚI!! ★',
    'go.retryBtn': 'CHƠI LẠI NGAY (SPACE / R)',

    'go.fallPlayer.badge': 'RƠI XUỐNG BIỂN!',
    'go.fallPlayer.title': 'TÕM!!',
    'go.fallPlayer.reason': 'Bạn trượt chân khỏi tảng băng vào đúng tầm ngắm của Cá voi sát thủ!',

    'go.fishAirLost.badge': 'RỚT CÁ XUỐNG BIỂN!',
    'go.fishAirLost.title': 'MẤT BỮA TRƯA!',
    'go.fishAirLost.reason': 'Bạn tung con cá bay thẳng ra ngoài mép băng rơi tõm xuống biển rồi!',

    'go.fishSlidOff.badge': 'CÁ TRƯỢT XUỐNG BIỂN!',
    'go.fishSlidOff.title': 'TÕM!!',
    'go.fishSlidOff.reason': 'Con cá giãy đành đạch trượt theo tảng băng nghiêng rơi mất xuống biển rồi!',

    'go.seagullStole.badge': 'HẢI ÂU QUẮP MẤT CÁ!',
    'go.seagullStole.title': 'BỊ CƯỚP TRÊN KHÔNG!',
    'go.seagullStole.reason': 'Thấy báo động Chim hải âu thì nhớ ôm chặt cá, đừng tung lên trời nhé!',

    'go.thiefEscaped.badge': 'CÁ BỊ CƯỚP MẤT!',
    'go.thiefEscaped.title': 'MẤT TRẮNG!!',
    'go.thiefEscaped.reason': 'Thằng cánh cụt báo thủ đã cười đểu tha con cá nhảy xuống biển tẩu thoát rồi!',

    // In-game Canvas Popups & Labels
    'pop.toss': 'TUNG CÁ!',
    'pop.goldenToss': 'TUNG CÁ VÀNG!',
    'pop.volley': 'TUNG NỐI x{n}!',
    'pop.clutchSave': 'CỨU CÁ THẦN SẦU!',
    'pop.sealKO': 'BAY HẢI CẨU!',
    'pop.sealHit': 'BOING! ({n} phát nữa)',
    'pop.multiSlap': 'TÁT ĐÔI x{n}!!',
    'pop.goldenWave': 'SÓNG CÁ VÀNG!!',
    'pop.playerFall': 'Á Á Á!!',
    'pop.juggleBonus': 'TUNG HỨNG +{n}!',
    'pop.caught': 'CHỤP ĐƯỢC!',
    'pop.missed': 'HỨNG HỤT! VỚT GẤP!',
    'pop.clutchScoop': 'VỚT PHÚT CHÓT +2!',
    'pop.gotBack': 'VỚT LẠI ĐƯỢC RỒI!',
    'pop.snatched': 'QUẮP ĐƯỢC CÁ RỒI!!',
    'pop.sealLand': 'RẦM! HẢI CẨU!',
    'pop.bowling': 'BOWLING!',
    'pop.splashPts': 'TÕM! +{n}',
    'pop.thiefGrab': 'HEHE! CÁ CỦA TAO!',
    'pop.knockedLoose': 'BỊ HÚC VĂNG CÁ!!',
    'pop.slippery': 'ỐI TRƠN!',

    'canvas.catchHere': 'HỨNG Ở ĐÂY!',
    'canvas.fallIntoSea': 'SẮP RƠI XUỐNG BIỂN!',
    'canvas.heavySeal': '⚖ NẶNG!',

    // Random comedy pools
    'pool.slap': ['BỐP!', 'QUẠC!', 'NOOT!', 'CHÁT!'],
    'pool.orca': ['10/10!', 'NGON!', 'TÕM ĐẸP!', 'QUÁ ĐÃ!', 'THÊM CON NỮA!'],
  },

  en: {
    pageTitle: 'MY FISH! — 3D Penguin Iceberg',

    // Top HUD
    'hud.juggle': 'JUGGLE',
    'hud.menu': 'MENU',
    'hud.menuTitle': 'Menu & Settings (ESC / P)',
    'hud.langTitle': 'Switch Language',
    'hud.seagullWarn': 'SEAGULL INCOMING — DO NOT TOSS!',

    // Bottom Controls Bar
    'controls.move': 'Move',
    'controls.action': 'Toss / Slap',
    'controls.menu': 'Menu',

    // Start Overlay
    'start.title': '🐧 MY FISH! 🐟',
    'start.guide1Html': '<kbd>WASD</kbd> move • <kbd>SPACE</kbd> / <kbd>Click</kbd> holding → <strong>toss</strong>, free → <strong>slap</strong>',
    'start.guide2Html': '🦅 Seagull alert → <strong>hold tight</strong> • 🧊 Don\'t tilt off the iceberg!',
    'start.playBtn': 'PLAY NOW (SPACE)',

    // Pause / Settings Modal
    'pause.title': 'PAUSED',
    'settings.music': 'Music',
    'settings.musicAria': 'Music volume',
    'settings.musicTitle': 'Toggle Music (M)',
    'settings.sfx': 'SFX',
    'settings.sfxAria': 'Sound effects volume',
    'settings.sfxTitle': 'Toggle SFX (N)',
    'settings.on': 'ON',
    'settings.off': 'OFF',
    'pause.resume': 'RESUME',
    'pause.restart': '↻ RESTART (R)',

    // Game Over Modal
    'go.statScore': 'SCORE',
    'go.statBest': 'BEST',
    'go.statKOs': 'FOES KO\'D',
    'go.newBest': '★ NEW BEST!! ★',
    'go.retryBtn': 'PLAY AGAIN (SPACE / R)',

    'go.fallPlayer.badge': 'FELL INTO THE SEA!',
    'go.fallPlayer.title': 'SPLASH!!',
    'go.fallPlayer.reason': 'You slipped right off the iceberg into the Orca lunch zone!',

    'go.fishAirLost.badge': 'FISH LOST AT SEA!',
    'go.fishAirLost.title': 'LUNCH GONE!',
    'go.fishAirLost.reason': 'You tossed your fish straight past the ice edge into the ocean!',

    'go.fishSlidOff.badge': 'FISH SLID OFF!',
    'go.fishSlidOff.title': 'SPLASH!!',
    'go.fishSlidOff.reason': 'Your fish flopped down the tilted iceberg right into the deep blue!',

    'go.seagullStole.badge': 'SEAGULL SNATCHED IT!',
    'go.seagullStole.title': 'MID-AIR HEIST!',
    'go.seagullStole.reason': 'Hold onto your fish when the seagull swoops — never toss during the alert!',

    'go.thiefEscaped.badge': 'FISH STOLEN!',
    'go.thiefEscaped.title': 'ROBBED!!',
    'go.thiefEscaped.reason': 'A smug menace penguin sprinted off the ice with your lunch!',

    // In-game Canvas Popups & Labels
    'pop.toss': 'TOSS!',
    'pop.goldenToss': 'GOLDEN TOSS!',
    'pop.volley': 'VOLLEY x{n}!',
    'pop.clutchSave': 'CLUTCH SAVE!',
    'pop.sealKO': 'SEAL LAUNCHED!',
    'pop.sealHit': 'BOING! ({n} left)',
    'pop.multiSlap': 'MULTI-SLAP x{n}!!',
    'pop.goldenWave': 'GOLDEN WAVE!!',
    'pop.playerFall': 'WHOAAA!!',
    'pop.juggleBonus': 'JUGGLE +{n}!',
    'pop.caught': 'CAUGHT!',
    'pop.missed': 'MISSED! GRAB IT!',
    'pop.clutchScoop': 'CLUTCH SCOOP +2!',
    'pop.gotBack': 'GOT IT BACK!',
    'pop.snatched': 'SNATCHED!!',
    'pop.sealLand': 'THUD! SEAL!',
    'pop.bowling': 'BOWLING!',
    'pop.splashPts': 'SPLASH! +{n}',
    'pop.thiefGrab': 'HEHE! MINE NOW!',
    'pop.knockedLoose': 'FISH DROPPED!!',
    'pop.slippery': 'WHOA SLIPPY!',

    'canvas.catchHere': 'CATCH HERE!',
    'canvas.fallIntoSea': 'FALLING OFF!',
    'canvas.heavySeal': '⚖ HEAVY!',

    // Random comedy pools
    'pool.slap': ['SLAP!', 'NOOT!', 'BONK!', 'SMACK!'],
    'pool.orca': ['10/10!', 'YUM!', 'NICE SPLASH!', 'TASTY!', 'SEND MORE!'],
  },
};

const I18N = (() => {
  const STORAGE_KEY = 'penguin_fish_lang';
  const listeners = new Set();

  function detectInitialLang() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved && I18N_DICT[saved]) return saved;
    } catch (_) {}
    const nav = (navigator.language || 'en').toLowerCase();
    for (const item of I18N_LANGS) {
      if (nav === item.code || nav.startsWith(item.code + '-')) return item.code;
    }
    return 'en';
  }

  let current = detectInitialLang();

  function lookup(key) {
    const dict = I18N_DICT[current] || I18N_DICT.en;
    if (key in dict) return dict[key];
    if (key in I18N_DICT.en) return I18N_DICT.en[key];
    return key;
  }

  function format(str, params) {
    if (!params || typeof str !== 'string') return str;
    return str.replace(/\{(\w+)\}/g, (_, k) => (params[k] !== undefined ? String(params[k]) : `{${k}}`));
  }

  function applyDOM() {
    document.documentElement.lang = current;
    document.title = lookup('pageTitle');

    document.querySelectorAll('[data-i18n]').forEach((el) => {
      el.textContent = lookup(el.getAttribute('data-i18n'));
    });
    document.querySelectorAll('[data-i18n-html]').forEach((el) => {
      el.innerHTML = lookup(el.getAttribute('data-i18n-html'));
    });
    document.querySelectorAll('[data-i18n-title]').forEach((el) => {
      el.title = lookup(el.getAttribute('data-i18n-title'));
    });
    document.querySelectorAll('[data-i18n-aria]').forEach((el) => {
      el.setAttribute('aria-label', lookup(el.getAttribute('data-i18n-aria')));
    });

    const langBtn = document.getElementById('langBtn');
    if (langBtn) {
      const meta = I18N_LANGS.find((l) => l.code === current) || I18N_LANGS[0];
      const flagEl = langBtn.querySelector('.lang-flag');
      const codeEl = langBtn.querySelector('.lang-code');
      if (flagEl && codeEl) {
        flagEl.textContent = meta.flag;
        codeEl.textContent = meta.label;
      } else {
        langBtn.textContent = `${meta.flag} ${meta.label}`;
      }
    }
  }

  return {
    getLang() { return current; },
    getLanguages() { return I18N_LANGS; },
    t(key, params) { return format(lookup(key), params); },
    tRandom(key) {
      const arr = lookup(key);
      if (Array.isArray(arr) && arr.length > 0) {
        return arr[Math.floor(Math.random() * arr.length)];
      }
      return String(arr);
    },
    setLang(code) {
      if (!I18N_DICT[code]) return;
      current = code;
      try { localStorage.setItem(STORAGE_KEY, code); } catch (_) {}
      applyDOM();
      listeners.forEach((fn) => fn(current));
    },
    cycleLang() {
      const idx = I18N_LANGS.findIndex((l) => l.code === current);
      const next = I18N_LANGS[(idx + 1) % I18N_LANGS.length];
      this.setLang(next.code);
    },
    onChange(fn) { listeners.add(fn); },
    init() { applyDOM(); },
  };
})();
