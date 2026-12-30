(function () {
  'use strict';

  const STORAGE_KEY = 'dream_teahouse_audio_v1';
  const FADE_MS = 600;
  const DEFAULT_VOLUME = 0.45;
  const DEFAULT_SFX_VOLUME = 0.75;

  const SFX = {
    click: { src: './assets/audio/sfx/click.mp3', minIntervalMs: 45 },
    toggle_on: { src: './assets/audio/sfx/toggle_on.mp3', minIntervalMs: 60 },
    toggle_off: { src: './assets/audio/sfx/toggle_off.mp3', minIntervalMs: 60 },
    paper: { src: './assets/audio/sfx/paper.mp3', minIntervalMs: 120 },
    pop: { src: './assets/audio/sfx/pop.mp3', minIntervalMs: 45 },
    coin: { src: './assets/audio/sfx/coin.mp3', minIntervalMs: 90 },
    coins_big: { src: './assets/audio/sfx/coins_big.mp3', minIntervalMs: 140 },
    rush: { src: './assets/audio/sfx/rush.mp3', minIntervalMs: 100 },
    success: { src: './assets/audio/sfx/success.mp3', minIntervalMs: 140 },
    celebration: { src: './assets/audio/sfx/celebration.mp3', minIntervalMs: 200 },
    error: { src: './assets/audio/sfx/error.mp3', minIntervalMs: 140 },
    knock: { src: './assets/audio/sfx/knock.mp3', minIntervalMs: 90 },
    hit: { src: './assets/audio/sfx/hit.mp3', minIntervalMs: 90 },
    alert: { src: './assets/audio/sfx/alert.mp3', minIntervalMs: 200 },
    splash: { src: './assets/audio/sfx/splash.mp3', minIntervalMs: 120 }
  };

  const CORE_SFX_KEYS = ['click', 'toggle_on', 'toggle_off', 'paper', 'coin', 'pop', 'rush'];
  const GLOBAL_CLICK_SELECTOR = 'button:not(:disabled), [role="button"], .ready-dish-card, .inn-card, .hud-pill-btn, .modal-group-tab, .help-toc-chip, .yamen-tab-btn, .dock-role-tab';

  const TRACKS = {
    title: { src: './assets/audio/bgm_title.mp3', label: '開場雅韻 · 夢幻茶樓' },
    teahouse: { src: './assets/audio/bgm_teahouse.mp3', label: '茶樓煙火 · 掌勺奉茶' },
    city: { src: './assets/audio/bgm_city.mp3', label: '九龍市井 · 繁華長街' },
    battle: { src: './assets/audio/bgm_battle.mp3', label: '刀劍出鞘 · 江湖對決' },
    pastoral: { src: './assets/audio/bgm_pastoral.mp3', label: '田園荷塘 · 清風竹韻' },
    minigame: { src: './assets/audio/bgm_minigame.mp3', label: '巧手工坊 · 妙趣橫生' },
    casino: { src: './assets/audio/bgm_casino.mp3', label: '金玉賭坊 · 豪客對弈' },
    festival: { src: './assets/audio/bgm_festival.mp3', label: '怡紅雅集 · 中秋燈影' }
  };

  let muted = false;
  let volume = DEFAULT_VOLUME;
  let sfxMuted = false;
  let sfxVolume = DEFAULT_SFX_VOLUME;
  let unlocked = false;
  let initialized = false;
  let currentKey = null;
  let pendingKey = null;
  let activeSlot = 0;
  let slots = [null, null];
  let fadeTimer = null;
  let listenersBound = false;
  let audioCtx = null;
  let sfxBuffers = Object.create(null);
  let sfxLoading = Object.create(null);
  let sfxFetchFailed = Object.create(null);
  let sfxLastPlayed = Object.create(null);
  let lastExplicitSfxTs = -10000;
  let sfxPrewarmed = false;

  function loadPrefs() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        muted = Boolean(parsed.muted);
        const v = Number(parsed.volume);
        if (isFinite(v) && v >= 0 && v <= 1) volume = v;
        if (typeof parsed.sfxMuted === 'boolean') sfxMuted = parsed.sfxMuted;
        const sv = Number(parsed.sfxVolume);
        if (isFinite(sv) && sv >= 0 && sv <= 1) sfxVolume = sv;
      }
    } catch (e) {}
  }

  function savePrefs() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
        muted: muted,
        volume: volume,
        sfxMuted: sfxMuted,
        sfxVolume: sfxVolume
      }));
    } catch (e) {}
  }

  function makeAudioEl() {
    const el = new Audio();
    el.loop = true;
    el.preload = 'none';
    el.volume = 0;
    return el;
  }

  function effectiveVol() {
    return muted ? 0 : Math.max(0, Math.min(1, volume));
  }

  function effectiveSfxVol() {
    return sfxMuted ? 0 : Math.max(0, Math.min(1, sfxVolume));
  }

  function nowMs() {
    return (window.performance && typeof window.performance.now === 'function')
      ? window.performance.now()
      : Date.now();
  }

  function ensureAudioContext() {
    if (audioCtx) return audioCtx;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    try {
      audioCtx = new AudioCtx();
    } catch (e) {
      audioCtx = null;
    }
    return audioCtx;
  }

  function decodeSfxBuffer(key) {
    if (!SFX[key] || sfxBuffers[key] || sfxLoading[key] || sfxFetchFailed[key]) return;
    if (typeof window.fetch !== 'function') {
      sfxFetchFailed[key] = true;
      return;
    }
    const ctx = ensureAudioContext();
    if (!ctx || typeof ctx.decodeAudioData !== 'function') {
      sfxFetchFailed[key] = true;
      return;
    }
    sfxLoading[key] = true;
    window.fetch(SFX[key].src)
      .then(function (resp) {
        if (!resp || !resp.ok) throw new Error('HTTP ' + (resp ? resp.status : 'err'));
        return resp.arrayBuffer();
      })
      .then(function (buf) {
        return new Promise(function (resolve, reject) {
          try {
            const p = ctx.decodeAudioData(buf, resolve, reject);
            if (p && typeof p.then === 'function') p.then(resolve, reject);
          } catch (e) {
            reject(e);
          }
        });
      })
      .then(function (decoded) {
        if (decoded) sfxBuffers[key] = decoded;
        sfxLoading[key] = false;
      })
      .catch(function () {
        sfxLoading[key] = false;
        sfxFetchFailed[key] = true;
      });
  }

  function prewarmCoreSfx() {
    if (sfxPrewarmed) return;
    sfxPrewarmed = true;
    if (!ensureAudioContext()) return;
    CORE_SFX_KEYS.forEach(function (k) {
      decodeSfxBuffer(k);
    });
  }

  function playSfxHtmlFallback(src, vol) {
    try {
      const el = new Audio(src);
      el.volume = vol;
      const p = el.play();
      if (p && typeof p.catch === 'function') p.catch(function () {});
    } catch (e) {}
  }

  function playSfx(key, opts) {
    const info = SFX[key];
    if (!info) return;
    if (!initialized) init();
    const isGlobalClick = Boolean(opts && opts.fromGlobalClick);
    const t = nowMs();
    if (!isGlobalClick) {
      lastExplicitSfxTs = t;
    }
    const baseVol = effectiveSfxVol();
    if (baseVol <= 0.001) return;

    const minMs = typeof info.minIntervalMs === 'number' ? info.minIntervalMs : 45;
    const prevTs = sfxLastPlayed[key];
    if (typeof prevTs === 'number' && (t - prevTs) < minMs) return;
    sfxLastPlayed[key] = t;

    const gainScale = (opts && typeof opts.gain === 'number' && isFinite(opts.gain))
      ? Math.max(0, Math.min(1.5, opts.gain))
      : 1;
    const finalVol = Math.max(0, Math.min(1, baseVol * gainScale));
    if (finalVol <= 0.001) return;

    const ctx = ensureAudioContext();
    if (ctx && ctx.state === 'suspended' && typeof ctx.resume === 'function') {
      try {
        const rp = ctx.resume();
        if (rp && typeof rp.catch === 'function') rp.catch(function () {});
      } catch (e) {}
    }

    if (ctx && sfxBuffers[key] && ctx.state === 'running') {
      try {
        const srcNode = ctx.createBufferSource();
        srcNode.buffer = sfxBuffers[key];
        const gainNode = ctx.createGain();
        gainNode.gain.value = finalVol;
        srcNode.connect(gainNode);
        gainNode.connect(ctx.destination);
        srcNode.start(0);
        return;
      } catch (e) {}
    }

    if (ctx && !sfxBuffers[key] && !sfxFetchFailed[key]) {
      decodeSfxBuffer(key);
    }
    playSfxHtmlFallback(info.src, finalVol);
  }

  function stopFade() {
    if (fadeTimer !== null) {
      window.clearInterval(fadeTimer);
      fadeTimer = null;
    }
  }

  function crossfadeTo(nextEl, prevEl, targetVol) {
    stopFade();
    const steps = 15;
    const stepMs = Math.max(16, Math.round(FADE_MS / steps));
    const startPrev = prevEl ? prevEl.volume : 0;
    const startNext = nextEl ? nextEl.volume : 0;
    let tick = 0;

    fadeTimer = window.setInterval(function () {
      tick += 1;
      const t = Math.min(1, tick / steps);
      if (prevEl && prevEl !== nextEl) {
        prevEl.volume = Math.max(0, Math.min(1, startPrev * (1 - t)));
      }
      if (nextEl) {
        nextEl.volume = Math.max(0, Math.min(1, startNext + (targetVol - startNext) * t));
      }
      if (t >= 1) {
        stopFade();
        if (prevEl && prevEl !== nextEl) {
          try {
            prevEl.pause();
            prevEl.currentTime = 0;
          } catch (e) {}
        }
      }
    }, stepMs);
  }

  function play(key) {
    if (!TRACKS[key]) return;
    if (!initialized) init();
    pendingKey = key;

    const target = effectiveVol();
    if (currentKey === key) {
      const curEl = slots[activeSlot];
      if (curEl) {
        curEl.volume = target;
        if (!muted && unlocked && curEl.paused) {
          const p = curEl.play();
          if (p && typeof p.catch === 'function') p.catch(function () {});
        }
      }
      return;
    }

    if (!unlocked) return;

    const prevSlot = activeSlot;
    const nextSlot = activeSlot === 0 ? 1 : 0;
    const prevEl = slots[prevSlot];
    const nextEl = slots[nextSlot];
    const info = TRACKS[key];

    currentKey = key;
    activeSlot = nextSlot;

    try {
      if (nextEl.getAttribute('data-track') !== key) {
        nextEl.src = info.src;
        nextEl.setAttribute('data-track', key);
        nextEl.load();
      }
      nextEl.currentTime = 0;
      nextEl.volume = 0;
      const playPromise = nextEl.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(function () {
          // Will retry on next user gesture if autoplay was blocked
          unlocked = false;
          currentKey = null;
        });
      }
    } catch (e) {
      return;
    }

    crossfadeTo(nextEl, prevEl, target);
  }

  function resolveScene(activeModalType) {
    const startEl = document.getElementById('start-screen');
    if (startEl && startEl.classList.contains('active')) return 'title';

    const state = window.TeahouseState && window.TeahouseState.state;
    if ((state && state.battle) || (window.TeahouseBattle && typeof window.TeahouseBattle.isActive === 'function' && window.TeahouseBattle.isActive())) {
      return 'battle';
    }
    if (
      (window.TeahouseTetris && typeof window.TeahouseTetris.isActive === 'function' && window.TeahouseTetris.isActive()) ||
      (window.TeahouseMinesweeper && typeof window.TeahouseMinesweeper.isActive === 'function' && window.TeahouseMinesweeper.isActive()) ||
      (window.TeahousePinball && typeof window.TeahousePinball.isActive === 'function' && window.TeahousePinball.isActive())
    ) {
      return 'minigame';
    }
    if (window.TeahouseCasino && typeof window.TeahouseCasino.isActive === 'function' && window.TeahouseCasino.isActive()) {
      return 'casino';
    }
    if (
      window.TeahouseFestival &&
      ((typeof window.TeahouseFestival.isOpen === 'function' && window.TeahouseFestival.isOpen()) ||
       (typeof window.TeahouseFestival.isQuizActive === 'function' && window.TeahouseFestival.isQuizActive()))
    ) {
      return 'festival';
    }
    if (
      (window.TeahouseFarm &&
        ((typeof window.TeahouseFarm.isOpen === 'function' && window.TeahouseFarm.isOpen()) ||
         (typeof window.TeahouseFarm.isSudokuActive === 'function' && window.TeahouseFarm.isSudokuActive()))) ||
      (window.TeahouseFishPool &&
        ((typeof window.TeahouseFishPool.isOpen === 'function' && window.TeahouseFishPool.isOpen()) ||
         (typeof window.TeahouseFishPool.isGameActive === 'function' && window.TeahouseFishPool.isGameActive())))
    ) {
      return 'pastoral';
    }
    const mapEl = document.getElementById('city-map-view');
    if (
      (mapEl && mapEl.classList.contains('active')) ||
      activeModalType === 'yamen' ||
      activeModalType === 'guild' ||
      activeModalType === 'bank'
    ) {
      return 'city';
    }
    return 'teahouse';
  }

  function sync(activeModalType) {
    const key = resolveScene(activeModalType);
    if (key !== currentKey || key !== pendingKey) {
      play(key);
    }
  }

  function unlock() {
    if (audioCtx && audioCtx.state === 'suspended' && typeof audioCtx.resume === 'function') {
      try {
        const rp = audioCtx.resume();
        if (rp && typeof rp.catch === 'function') rp.catch(function () {});
      } catch (e) {}
    }
    prewarmCoreSfx();
    if (unlocked) return;
    unlocked = true;
    const keyToStart = pendingKey || resolveScene(null);
    if (keyToStart) {
      const wasSame = currentKey === keyToStart;
      if (wasSame) currentKey = null;
      play(keyToStart);
    }
  }

  function toggleMute() {
    muted = !muted;
    savePrefs();
    stopFade();
    const curEl = slots[activeSlot];
    if (curEl) {
      curEl.volume = effectiveVol();
      if (!muted && unlocked && curEl.paused && currentKey) {
        const p = curEl.play();
        if (p && typeof p.catch === 'function') p.catch(function () {});
      }
    }
    if (!muted && !unlocked) unlock();
    return getState();
  }

  function setVolume(v) {
    const num = Number(v);
    if (!isFinite(num)) return getState();
    volume = Math.max(0, Math.min(1, num));
    if (volume > 0 && muted) muted = false;
    savePrefs();
    stopFade();
    const curEl = slots[activeSlot];
    if (curEl) {
      curEl.volume = effectiveVol();
      if (!muted && unlocked && curEl.paused && currentKey) {
        const p = curEl.play();
        if (p && typeof p.catch === 'function') p.catch(function () {});
      }
    }
    return getState();
  }

  function toggleSfxMute() {
    sfxMuted = !sfxMuted;
    savePrefs();
    if (!sfxMuted) {
      prewarmCoreSfx();
      playSfx('toggle_on');
    }
    return getState();
  }

  function setSfxVolume(v) {
    const num = Number(v);
    if (!isFinite(num)) return getState();
    sfxVolume = Math.max(0, Math.min(1, num));
    if (sfxVolume > 0 && sfxMuted) sfxMuted = false;
    savePrefs();
    return getState();
  }

  function getState() {
    const key = pendingKey || currentKey || 'teahouse';
    return {
      muted: muted,
      volume: volume,
      sfxMuted: sfxMuted,
      sfxVolume: sfxVolume,
      currentKey: key,
      label: (TRACKS[key] && TRACKS[key].label) || ''
    };
  }

  function getCurrentTrackLabel() {
    return getState().label;
  }

  function init() {
    if (initialized) return;
    initialized = true;
    loadPrefs();
    slots = [makeAudioEl(), makeAudioEl()];
    pendingKey = resolveScene(null);

    if (!listenersBound) {
      listenersBound = true;
      const onGesture = function () {
        unlock();
      };
      window.addEventListener('pointerdown', onGesture, { passive: true });
      window.addEventListener('keydown', onGesture, { passive: true });
      document.addEventListener('click', function (e) {
        if (sfxMuted) return;
        const target = e.target && typeof e.target.closest === 'function'
          ? e.target.closest(GLOBAL_CLICK_SELECTOR)
          : null;
        if (!target) return;
        if (target.disabled || target.getAttribute('aria-disabled') === 'true') return;
        const customKey = target.getAttribute('data-sfx');
        if (customKey === 'none') return;
        if (nowMs() - lastExplicitSfxTs < 85) return;
        const keyToPlay = (customKey && SFX[customKey]) ? customKey : 'click';
        playSfx(keyToPlay, { fromGlobalClick: true });
      }, false);
    }
  }

  window.TeahouseAudio = {
    TRACKS: TRACKS,
    SFX: SFX,
    init: init,
    play: play,
    sync: sync,
    toggleMute: toggleMute,
    setVolume: setVolume,
    playSfx: playSfx,
    toggleSfxMute: toggleSfxMute,
    setSfxVolume: setSfxVolume,
    getState: getState,
    getCurrentTrackLabel: getCurrentTrackLabel
  };
})();
