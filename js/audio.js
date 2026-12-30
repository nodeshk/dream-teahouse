(function () {
  'use strict';

  const STORAGE_KEY = 'dream_teahouse_audio_v1';
  const FADE_MS = 600;
  const DEFAULT_VOLUME = 0.45;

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
  let unlocked = false;
  let initialized = false;
  let currentKey = null;
  let pendingKey = null;
  let activeSlot = 0;
  let slots = [null, null];
  let fadeTimer = null;
  let listenersBound = false;

  function loadPrefs() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        muted = Boolean(parsed.muted);
        const v = Number(parsed.volume);
        if (isFinite(v) && v >= 0 && v <= 1) volume = v;
      }
    } catch (e) {}
  }

  function savePrefs() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ muted: muted, volume: volume }));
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
      (window.TeahousePacman && typeof window.TeahousePacman.isActive === 'function' && window.TeahousePacman.isActive())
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

  function getState() {
    const key = pendingKey || currentKey || 'teahouse';
    return {
      muted: muted,
      volume: volume,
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
    }
  }

  window.TeahouseAudio = {
    TRACKS: TRACKS,
    init: init,
    play: play,
    sync: sync,
    toggleMute: toggleMute,
    setVolume: setVolume,
    getState: getState,
    getCurrentTrackLabel: getCurrentTrackLabel
  };
})();
