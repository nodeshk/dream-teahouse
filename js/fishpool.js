(function () {
  'use strict';

  const TS = window.TeahouseState;
  const FISH_POOL_SPOTS = TS.FISH_POOL_SPOTS || 5;
  const FISH_TARGET_SCORE = TS.FISH_TARGET_SCORE || 20;
  const FISH_GAME_LIMIT_SEC = TS.FISH_GAME_LIMIT_SEC || 120;
  const FARM_GROW_INTERVAL_MS = TS.FARM_GROW_INTERVAL_MS || 3600000;
  const FARM_PLOT_READY_CAP = TS.FARM_PLOT_READY_CAP || 24;
  const state = TS.state;
  const getClassLimits = TS.getClassLimits;
  const formatRankLabel = TS.formatRankLabel || function (r) { return String(r || ''); };
  const formatRestRankLabel = TS.formatRestRankLabel || formatRankLabel;
  const formatNum = TS.formatNum;
  const addLog = TS.addLog;

  const SPOTS = [
    { name: '淺灣石灘', icon: '🪨', desc: '水淺魚群多，入門佳地' },
    { name: '蘆葦水榭', icon: '🌾', desc: '風吹蘆動，青鱸潛遊' },
    { name: '荷花深潭', icon: '🪷', desc: '荷葉遮蔭，鯛魚藏身' },
    { name: '碧波漁台', icon: '🌊', desc: '水流湍急，肥魚出沒' },
    { name: '龍門金淵', icon: '🐉', desc: '深淵水靜，金鯉現蹤' }
  ];

  // 5 types of fishes worth 1 to 5 scores
  const FISH_TYPES = [
    { id: 'silver',  name: '小銀魚', score: 1, color: '#cbd5e1', fin: '#94a3b8', size: 12, speed: 58,  depthMin: 0.30, depthMax: 0.48, weight: 28 },
    { id: 'crucian', name: '花斑鯽', score: 2, color: '#d97706', fin: '#92400e', size: 15, speed: 78,  depthMin: 0.36, depthMax: 0.60, weight: 24 },
    { id: 'bass',    name: '青尾鱸', score: 3, color: '#2E6F5E', fin: '#154437', size: 18, speed: 98,  depthMin: 0.46, depthMax: 0.72, weight: 20 },
    { id: 'bream',   name: '赤鱗鯛', score: 4, color: '#B83227', fin: '#7f1d1d', size: 20, speed: 120, depthMin: 0.56, depthMax: 0.84, weight: 16 },
    { id: 'carp',    name: '金龍鯉', score: 5, color: '#F0CA72', fin: '#b45309', size: 23, speed: 145, depthMin: 0.66, depthMax: 0.91, weight: 12 }
  ];

  const CANVAS_W = 520;
  const CANVAS_H = 320;
  const ANCHOR_X = CANVAS_W / 2;
  const ANCHOR_Y = 56;
  const HOOK_MIN_LEN = 26;
  const HOOK_MAX_LEN = 300;
  const MAX_SWING_ANGLE = 1.18; // ~68 degrees

  let callbacks = {};
  let poolInterval = null;
  let rafId = null;
  let lastTs = 0;
  let poolNotice = null;
  let game = null;
  let keyListenerAttached = false;
  let canvasClickBound = false;

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  function formatMMSS(totalSec) {
    const s = Math.max(0, Math.floor(Number(totalSec) || 0));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return String(m).padStart(2, '0') + ':' + String(r).padStart(2, '0');
  }

  // ── State & Hourly Seafood Growth ──
  function ensureFishPool() {
    if (!state.fishPool || typeof state.fishPool !== 'object') {
      state.fishPool = { hourlyRate: 0, lastGrowthAt: 0, ready: 0, clearedByRank: {} };
    }
    state.fishPool.hourlyRate = Math.max(0, Math.floor(Number(state.fishPool.hourlyRate) || 0));
    state.fishPool.lastGrowthAt = Math.max(0, Number(state.fishPool.lastGrowthAt) || 0);
    state.fishPool.ready = Math.max(0, Math.min(FARM_PLOT_READY_CAP, Math.floor(Number(state.fishPool.ready) || 0)));
    if (!state.fishPool.clearedByRank || typeof state.fishPool.clearedByRank !== 'object') {
      state.fishPool.clearedByRank = {};
    }
    const rk = state.restClass || 'F';
    if (!Array.isArray(state.fishPool.clearedByRank[rk])) {
      state.fishPool.clearedByRank[rk] = new Array(FISH_POOL_SPOTS).fill(false);
    }
    while (state.fishPool.clearedByRank[rk].length < FISH_POOL_SPOTS) {
      state.fishPool.clearedByRank[rk].push(false);
    }
    return state.fishPool;
  }

  function tickGrowth(nowTs) {
    const now = typeof nowTs === 'number' ? nowTs : Date.now();
    const fp = ensureFishPool();
    const maxStock = getClassLimits(state.restClass).maxStock;
    let addedToStock = 0;
    let changed = false;

    if (fp.hourlyRate > 0) {
      if (!fp.lastGrowthAt || !isFinite(fp.lastGrowthAt)) {
        fp.lastGrowthAt = now;
        changed = true;
      } else if (now > fp.lastGrowthAt) {
        const steps = Math.floor((now - fp.lastGrowthAt) / FARM_GROW_INTERVAL_MS);
        if (steps > 0) {
          fp.lastGrowthAt += steps * FARM_GROW_INTERVAL_MS;
          fp.ready = Math.min(FARM_PLOT_READY_CAP, fp.ready + steps * fp.hourlyRate);
          changed = true;
        }
      }
    }

    if (fp.ready > 0) {
      const curFish = Math.max(0, Number(state.stock.fish) || 0);
      const room = Math.max(0, maxStock - curFish);
      if (room > 0) {
        const take = Math.min(fp.ready, room);
        state.stock.fish = curFish + take;
        fp.ready -= take;
        addedToStock += take;
        changed = true;
      }
    }

    if (addedToStock > 0) {
      addLog('茶樓魚塘：自動收成海鮮 +' + addedToStock + ' 份入庫！');
    }

    return {
      addedToStock: addedToStock,
      pendingReady: fp.ready,
      hourlyRate: fp.hourlyRate,
      changed: changed
    };
  }

  function getStats() {
    const fp = ensureFishPool();
    const rk = state.restClass || 'F';
    const arr = fp.clearedByRank[rk] || [];
    const clearedThisRank = arr.filter(Boolean).length;
    return {
      spots: FISH_POOL_SPOTS,
      clearedThisRank: clearedThisRank,
      clearedArr: arr.slice(0, FISH_POOL_SPOTS),
      hourlyRate: fp.hourlyRate,
      pendingReady: fp.ready,
      lastGrowthAt: fp.lastGrowthAt
    };
  }

  function harvestAll() {
    const res = tickGrowth(Date.now());
    const maxStock = getClassLimits(state.restClass).maxStock;
    if (res.addedToStock > 0) {
      if (window.TeahouseAudio && typeof window.TeahouseAudio.playSfx === 'function') {
        window.TeahouseAudio.playSfx('success');
      }
      poolNotice = {
        text: '成功收成海鮮 +' + res.addedToStock + ' 份入庫！' + (res.pendingReady > 0 ? '（尚有 ' + res.pendingReady + ' 份暫存魚塘）' : ''),
        kind: 'ok'
      };
    } else if (res.pendingReady > 0) {
      if (window.TeahouseAudio && typeof window.TeahouseAudio.playSfx === 'function') {
        window.TeahouseAudio.playSfx('knock');
      }
      poolNotice = {
        text: '海鮮庫房已滿（' + (state.stock.fish || 0) + '/' + maxStock + ' 份），尚有 ' + res.pendingReady + ' 份暫存於魚塘！',
        kind: 'warn'
      };
    } else {
      poolNotice = { text: '目前尚無待收海鮮，請靜待每小時自動產出。', kind: 'ok' };
    }
    notifyUpdate();
    renderPoolView();
  }

  function notifyUpdate() {
    if (typeof callbacks.onUpdate === 'function') callbacks.onUpdate();
  }

  // ── Fishing Master Canvas Minigame ──
  function pickFishType() {
    let totalW = 0;
    FISH_TYPES.forEach(function (t) { totalW += t.weight; });
    let r = Math.random() * totalW;
    for (let i = 0; i < FISH_TYPES.length; i++) {
      r -= FISH_TYPES[i].weight;
      if (r <= 0) return FISH_TYPES[i];
    }
    return FISH_TYPES[0];
  }

  function spawnFish(initialX) {
    const t = pickFishType();
    const dir = Math.random() < 0.5 ? 1 : -1;
    const x = initialX !== undefined ? initialX : (dir > 0 ? -t.size * 2 : CANVAS_W + t.size * 2);
    const y = CANVAS_H * (t.depthMin + Math.random() * (t.depthMax - t.depthMin));
    return {
      type: t,
      x: x,
      y: y,
      dir: dir,
      phase: Math.random() * Math.PI * 2,
      speed: t.speed * (0.85 + Math.random() * 0.3)
    };
  }

  function triggerCast() {
    if (!game || game.status !== 'playing') return;
    if (game.hook.state === 'swing') {
      game.hook.state = 'extend';
    }
  }

  function finishGame(outcome) {
    if (!game || game.status !== 'playing') return;
    game.status = outcome;
    stopGameLoop();
    detachGameListeners();

    if (window.TeahouseAudio && typeof window.TeahouseAudio.playSfx === 'function') {
      window.TeahouseAudio.playSfx(outcome === 'won' ? 'success' : 'error');
    }

    if (outcome === 'won') {
      const fp = ensureFishPool();
      const rk = state.restClass || 'F';
      if (!fp.clearedByRank[rk][game.spotIdx]) {
        fp.clearedByRank[rk][game.spotIdx] = true;
        fp.hourlyRate += 1;
        if (!fp.lastGrowthAt) fp.lastGrowthAt = Date.now();
        addLog('釣魚大師成功！「' + SPOTS[game.spotIdx].name + '」（' + formatRestRankLabel(rk) + '）得分 ' + game.score + '，海鮮時產永久升至每小時 +' + fp.hourlyRate + ' 份！');
        notifyUpdate();
      }
    }
    renderGameView();
    renderGameCanvas();
  }

  function updateGame(dt) {
    if (!game || game.status !== 'playing') return;
    game.elapsedSec += dt;

    const remSec = Math.max(0, FISH_GAME_LIMIT_SEC - (Date.now() - game.startedAt) / 1000);
    if (remSec <= 0) {
      finishGame(game.score >= FISH_TARGET_SCORE ? 'won' : 'lost');
      return;
    }

    // Update swimming fish
    for (let i = 0; i < game.fishes.length; i++) {
      const f = game.fishes[i];
      if (game.hook.caughtFish === f) continue;
      f.x += f.dir * f.speed * dt;
      f.phase += dt * 7;
      f.y += Math.sin(f.phase * 0.6) * 8 * dt;
      if (f.dir > 0 && f.x > CANVAS_W + f.type.size * 2.5) {
        game.fishes[i] = spawnFish();
      } else if (f.dir < 0 && f.x < -f.type.size * 2.5) {
        game.fishes[i] = spawnFish();
      }
    }

    // Update hook pendulum / cast / reel
    const h = game.hook;
    if (h.state === 'swing') {
      h.angle += h.swingDir * 1.45 * dt;
      if (h.angle > MAX_SWING_ANGLE) { h.angle = MAX_SWING_ANGLE; h.swingDir = -1; }
      if (h.angle < -MAX_SWING_ANGLE) { h.angle = -MAX_SWING_ANGLE; h.swingDir = 1; }
      h.len = HOOK_MIN_LEN;
    } else if (h.state === 'extend') {
      h.len += 340 * dt;
      const hx = ANCHOR_X + Math.sin(h.angle) * h.len;
      const hy = ANCHOR_Y + Math.cos(h.angle) * h.len;

      // Check collision with any fish
      for (let i = 0; i < game.fishes.length; i++) {
        const f = game.fishes[i];
        const dist = Math.hypot(hx - f.x, hy - f.y);
        if (dist <= f.type.size + 8) {
          h.caughtFish = f;
          h.state = 'reel';
          break;
        }
      }

      if (h.state === 'extend' && (hx < 6 || hx > CANVAS_W - 6 || hy > CANVAS_H - 6 || h.len >= HOOK_MAX_LEN)) {
        h.state = 'reel';
      }
    } else if (h.state === 'reel') {
      const reelSpeed = h.caughtFish ? (300 - h.caughtFish.type.score * 22) : 420;
      h.len -= reelSpeed * dt;
      const hx = ANCHOR_X + Math.sin(h.angle) * Math.max(HOOK_MIN_LEN, h.len);
      const hy = ANCHOR_Y + Math.cos(h.angle) * Math.max(HOOK_MIN_LEN, h.len);
      if (h.caughtFish) {
        h.caughtFish.x = hx;
        h.caughtFish.y = hy;
      }
      if (h.len <= HOOK_MIN_LEN) {
        h.len = HOOK_MIN_LEN;
        if (h.caughtFish) {
          const got = h.caughtFish;
          game.score += got.type.score;
          if (window.TeahouseAudio && typeof window.TeahouseAudio.playSfx === 'function') {
            window.TeahouseAudio.playSfx('splash');
          }
          game.popups.push({
            text: got.type.name + ' +' + got.type.score + '分',
            x: ANCHOR_X,
            y: ANCHOR_Y + 12,
            life: 1.35,
            color: got.type.color
          });
          const fIdx = game.fishes.indexOf(got);
          if (fIdx !== -1) game.fishes[fIdx] = spawnFish();
          h.caughtFish = null;
          if (game.score >= FISH_TARGET_SCORE) {
            h.state = 'swing';
            updateGameHud();
            finishGame('won');
            return;
          }
        }
        h.state = 'swing';
      }
    }

    // Floating popups
    for (let i = game.popups.length - 1; i >= 0; i--) {
      game.popups[i].y -= 28 * dt;
      game.popups[i].life -= dt;
      if (game.popups[i].life <= 0) game.popups.splice(i, 1);
    }
  }

  function renderGameCanvas() {
    if (!game) return;
    const canvas = document.getElementById('fishpool-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const A = window.TeahouseAssets;
    const WATER_Y = 74;

    // 1. Warm Jiangnan golden-hour sky & distant misty hills
    const sky = ctx.createLinearGradient(0, 0, 0, WATER_Y);
    sky.addColorStop(0, '#f8ebd0');
    sky.addColorStop(0.58, '#ebd3a5');
    sky.addColorStop(1, '#d6b685');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, CANVAS_W, WATER_Y);

    // Warm sun glow near right horizon
    const sunGrad = ctx.createRadialGradient(412, 26, 4, 412, 26, 36);
    sunGrad.addColorStop(0, 'rgba(255, 250, 224, 0.85)');
    sunGrad.addColorStop(0.45, 'rgba(246, 206, 126, 0.35)');
    sunGrad.addColorStop(1, 'rgba(246, 206, 126, 0)');
    ctx.fillStyle = sunGrad;
    ctx.beginPath();
    ctx.arc(412, 26, 36, 0, Math.PI * 2);
    ctx.fill();

    // Distant ink-wash mountain ridges
    ctx.fillStyle = 'rgba(130, 146, 134, 0.30)';
    ctx.beginPath();
    ctx.moveTo(0, WATER_Y);
    ctx.quadraticCurveTo(75, 26, 165, 54);
    ctx.quadraticCurveTo(255, 22, 355, 48);
    ctx.quadraticCurveTo(445, 24, CANVAS_W, 52);
    ctx.lineTo(CANVAS_W, WATER_Y);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(92, 118, 102, 0.34)';
    ctx.beginPath();
    ctx.moveTo(0, WATER_Y);
    ctx.quadraticCurveTo(60, 48, 138, 62);
    ctx.quadraticCurveTo(240, 44, 330, 64);
    ctx.quadraticCurveTo(435, 42, CANVAS_W, 60);
    ctx.lineTo(CANVAS_W, WATER_Y);
    ctx.closePath();
    ctx.fill();

    // Far left & right bank reed clusters (kept at outer margins)
    ctx.strokeStyle = 'rgba(72, 92, 68, 0.55)';
    ctx.lineWidth = 1.6;
    [14, 22, 31, 42, 478, 490, 500, 509].forEach(function (rx, idx) {
      const sway = Math.sin(game.elapsedSec * 1.6 + idx * 0.9) * 3.5;
      const h = 22 + (idx % 3) * 8;
      ctx.beginPath();
      ctx.moveTo(rx, WATER_Y + 2);
      ctx.quadraticCurveTo(rx + sway * 0.6, WATER_Y - h * 0.55, rx + sway, WATER_Y - h);
      ctx.stroke();
    });

    // 2. Layered jade fish pool water
    const water = ctx.createLinearGradient(0, WATER_Y, 0, CANVAS_H);
    water.addColorStop(0, '#419985');
    water.addColorStop(0.14, '#337f6e');
    water.addColorStop(0.55, '#21594c');
    water.addColorStop(1, '#10322a');
    ctx.fillStyle = water;
    ctx.fillRect(0, WATER_Y, CANVAS_W, CANVAS_H - WATER_Y);

    // Underwater diagonal caustic light shafts
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, WATER_Y, CANVAS_W, CANVAS_H - WATER_Y);
    ctx.clip();
    for (let s = 0; s < 4; s++) {
      const sx = 75 + s * 118 + Math.sin(game.elapsedSec * 0.7 + s * 1.4) * 14;
      const rayGrad = ctx.createLinearGradient(sx, WATER_Y, sx - 28, WATER_Y + 170);
      rayGrad.addColorStop(0, 'rgba(255, 245, 210, 0.11)');
      rayGrad.addColorStop(1, 'rgba(255, 245, 210, 0)');
      ctx.fillStyle = rayGrad;
      ctx.beginPath();
      ctx.moveTo(sx - 14, WATER_Y);
      ctx.lineTo(sx + 20, WATER_Y);
      ctx.lineTo(sx - 14, WATER_Y + 175);
      ctx.lineTo(sx - 56, WATER_Y + 175);
      ctx.closePath();
      ctx.fill();
    }

    // Soft rising ambient bubbles
    ctx.strokeStyle = 'rgba(232, 250, 244, 0.24)';
    ctx.lineWidth = 1;
    for (let b = 0; b < 8; b++) {
      const span = CANVAS_H - WATER_Y - 18;
      const progress = ((game.elapsedSec * (14 + (b % 3) * 6) + b * 41) % span);
      const by = CANVAS_H - 10 - progress;
      const bx = 38 + ((b * 67) % (CANVAS_W - 76)) + Math.sin(game.elapsedSec * 2 + b) * 4;
      const br = 1.6 + (b % 3) * 0.7;
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    // Warm surface shimmer band at waterline
    const surfGrad = ctx.createLinearGradient(0, WATER_Y, 0, WATER_Y + 12);
    surfGrad.addColorStop(0, 'rgba(255, 243, 206, 0.42)');
    surfGrad.addColorStop(1, 'rgba(255, 243, 206, 0)');
    ctx.fillStyle = surfGrad;
    ctx.fillRect(0, WATER_Y, CANVAS_W, 12);

    // Gentle ripples
    ctx.strokeStyle = 'rgba(246, 235, 212, 0.16)';
    ctx.lineWidth = 1.4;
    for (let r = 0; r < 5; r++) {
      const ry = 94 + r * 45;
      const offset = Math.sin(game.elapsedSec * 1.4 + r) * 18;
      ctx.beginPath();
      ctx.moveTo(24 + offset, ry);
      ctx.lineTo(132 + offset, ry);
      ctx.moveTo(312 - offset, ry + 11);
      ctx.lineTo(442 - offset, ry + 11);
      ctx.stroke();
    }

    // Corner floating lotus pads & blossoms (tucked at outer edges so fish remain unobstructed)
    [
      { x: 34, y: 81, rx: 19, ry: 5.5, bloom: true },
      { x: 56, y: 86, rx: 12, ry: 3.8, bloom: false },
      { x: 486, y: 82, rx: 18, ry: 5.2, bloom: true },
      { x: 462, y: 87, rx: 11, ry: 3.5, bloom: false }
    ].forEach(function (pad, idx) {
      const py = pad.y + Math.sin(game.elapsedSec * 1.8 + idx) * 1.1;
      ctx.fillStyle = '#2d6e52';
      ctx.strokeStyle = '#184231';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(pad.x, py, pad.rx, pad.ry, 0, 0.15, Math.PI * 1.92);
      ctx.lineTo(pad.x, py);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (pad.bloom) {
        ctx.fillStyle = '#f8c8c4';
        ctx.beginPath();
        ctx.arc(pad.x - 4, py - 4, 4.2, 0, Math.PI * 2);
        ctx.arc(pad.x + 4, py - 4, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fde68a';
        ctx.beginPath();
        ctx.arc(pad.x, py - 5.5, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    // 3. Fisherman & wooden sampan boat (upgraded sprite with gentle bob + water-contact ripples)
    const boatImg = (A && typeof A.getLoadedImage === 'function' && typeof A.getMinigameArt === 'function')
      ? A.getLoadedImage(A.getMinigameArt('fisherman_boat'))
      : null;

    if (boatImg) {
      const bob = Math.sin(game.elapsedSec * 2.1) * 2.0;
      const tilt = Math.sin(game.elapsedSec * 1.35) * 0.022;
      const drawW = 128;
      const drawH = 80;
      const cx = ANCHOR_X + 6;
      const cy = 42 + bob;

      // Soft hull reflection on water
      ctx.save();
      ctx.fillStyle = 'rgba(14, 42, 35, 0.34)';
      ctx.beginPath();
      ctx.ellipse(cx + 2, WATER_Y + 7 + bob * 0.4, 54, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(tilt);
      ctx.drawImage(boatImg, -drawW / 2, -drawH / 2, drawW, drawH);
      ctx.restore();

      // Animated waterline contact ripples hugging the boat keel
      ctx.strokeStyle = 'rgba(246, 235, 212, 0.38)';
      ctx.lineWidth = 1.4;
      const rip = Math.sin(game.elapsedSec * 2.6) * 3;
      ctx.beginPath();
      ctx.moveTo(cx - 52 - rip, WATER_Y + 5 + bob * 0.4);
      ctx.quadraticCurveTo(cx, WATER_Y + 9.5 + bob * 0.4, cx + 52 + rip, WATER_Y + 5 + bob * 0.4);
      ctx.stroke();
    } else {
      // Procedural fallback while sprite loads
      ctx.fillStyle = '#5C3422';
      ctx.fillRect(ANCHOR_X - 58, 46, 116, 16);
      ctx.strokeStyle = '#C9A462';
      ctx.lineWidth = 2;
      ctx.strokeRect(ANCHOR_X - 58, 46, 116, 16);

      ctx.fillStyle = '#3B2318';
      ctx.beginPath();
      ctx.arc(ANCHOR_X, 26, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#B83227';
      ctx.fillRect(ANCHOR_X - 10, 35, 20, 16);
      ctx.fillStyle = '#D9A74A';
      ctx.beginPath();
      ctx.moveTo(ANCHOR_X - 18, 22);
      ctx.lineTo(ANCHOR_X, 10);
      ctx.lineTo(ANCHOR_X + 18, 22);
      ctx.closePath();
      ctx.fill();
    }

    // 4. Draw swimming fish
    game.fishes.forEach(function (f) {
      const t = f.type;
      const sprite = (A && typeof A.getLoadedImage === 'function')
        ? A.getLoadedImage(A.getFishArt(t.id, t.score))
        : null;
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.scale(f.dir, 1);
      if (sprite) {
        ctx.rotate(Math.sin(f.phase) * 0.06);
        const fw = t.size * 2.55;
        const fh = t.size * 1.65;
        ctx.drawImage(sprite, -fw / 2, -fh / 2, fw, fh);
      } else {
        const wag = Math.sin(f.phase) * 3;
        ctx.fillStyle = t.fin;
        ctx.beginPath();
        ctx.moveTo(-t.size * 0.7, 0);
        ctx.lineTo(-t.size * 1.35, -t.size * 0.45 + wag);
        ctx.lineTo(-t.size * 1.35, t.size * 0.45 + wag);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = t.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, t.size * 0.9, t.size * 0.52, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,0.28)';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = '#1f2937';
        ctx.beginPath();
        ctx.arc(t.size * 0.45, -t.size * 0.12, 2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Score badge above fish with crisp outline
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(16, 40, 32, 0.75)';
      ctx.fillText('+' + t.score, f.x + 1, f.y - t.size * 0.65 + 1);
      ctx.fillStyle = '#fffaf0';
      ctx.fillText('+' + t.score, f.x, f.y - t.size * 0.65);
    });

    // 5. Braided silk fishing line, waterline entry ripple, bobber & ornate hook sprite
    const hx = ANCHOR_X + Math.sin(game.hook.angle) * game.hook.len;
    const hy = ANCHOR_Y + Math.cos(game.hook.angle) * game.hook.len;

    // Water-entry ripple ring when line crosses surface
    if (hy > WATER_Y + 2) {
      const cosA = Math.max(0.22, Math.cos(game.hook.angle));
      const entryX = ANCHOR_X + Math.sin(game.hook.angle) * ((WATER_Y - ANCHOR_Y) / cosA);
      const pulse = (game.elapsedSec * 2.4) % 1;
      ctx.strokeStyle = 'rgba(246, 235, 212, ' + ((1 - pulse) * 0.48).toFixed(2) + ')';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.ellipse(entryX, WATER_Y + 2, 5 + pulse * 14, 2 + pulse * 3.5, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Dual-stroke silk line
    ctx.strokeStyle = 'rgba(36, 19, 11, 0.38)';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(ANCHOR_X, ANCHOR_Y);
    ctx.lineTo(hx, hy);
    ctx.stroke();

    ctx.strokeStyle = '#F6EBD4';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(ANCHOR_X, ANCHOR_Y);
    ctx.lineTo(hx, hy);
    ctx.stroke();

    // Small crimson-and-gold lacquer bobber bead near upper line
    const bobDist = Math.min(game.hook.len * 0.45, 18);
    const bx = ANCHOR_X + Math.sin(game.hook.angle) * bobDist;
    const by = ANCHOR_Y + Math.cos(game.hook.angle) * bobDist;
    ctx.fillStyle = '#B83227';
    ctx.strokeStyle = '#F0CA72';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(bx, by, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Ornate golden fishing hook sprite aligned to swing angle
    const hookImg = (A && typeof A.getLoadedImage === 'function' && typeof A.getMinigameArt === 'function')
      ? A.getLoadedImage(A.getMinigameArt('fishing_hook'))
      : null;

    if (hookImg) {
      ctx.save();
      ctx.translate(hx, hy);
      ctx.rotate(-game.hook.angle);
      ctx.drawImage(hookImg, -14, -4, 28, 28);
      ctx.restore();
    } else {
      ctx.strokeStyle = '#F0CA72';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(hx, hy, 5.5, 0, Math.PI * 1.3);
      ctx.stroke();
    }

    // Floating score popups
    game.popups.forEach(function (pop) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, pop.life));
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#24130b';
      ctx.fillText(pop.text, pop.x + 1, pop.y + 1);
      ctx.fillStyle = '#F0CA72';
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.restore();
    });
  }

  function updateGameHud() {
    if (!game) return;
    const remSec = Math.max(0, Math.ceil(FISH_GAME_LIMIT_SEC - (Date.now() - game.startedAt) / 1000));
    const timerEl = document.getElementById('fish-timer-val');
    if (timerEl) {
      timerEl.textContent = formatMMSS(remSec);
      timerEl.classList.toggle('urgent', remSec <= 20 && game.status === 'playing');
    }
    const scoreEl = document.getElementById('fish-score-val');
    if (scoreEl) scoreEl.textContent = String(game.score);
    const fillEl = document.getElementById('fish-score-fill');
    if (fillEl) fillEl.style.width = Math.min(100, (game.score / FISH_TARGET_SCORE) * 100).toFixed(1) + '%';
  }

  function tickLoop(ts) {
    if (!game || game.status !== 'playing') return;
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000));
    lastTs = ts;

    updateGame(dt);
    renderGameCanvas();
    updateGameHud();
    if (game && game.status === 'playing') {
      rafId = window.requestAnimationFrame(tickLoop);
    }
  }

  function stopPoolTimer() {
    if (poolInterval) {
      window.clearInterval(poolInterval);
      poolInterval = null;
    }
  }

  function stopGameLoop() {
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
    lastTs = 0;
  }

  function handleKeydown(e) {
    if (!game || game.status !== 'playing') return;
    const tag = e.target && e.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (e.key === ' ' || e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
      e.preventDefault();
      triggerCast();
    }
  }

  function detachGameListeners() {
    if (keyListenerAttached) {
      window.removeEventListener('keydown', handleKeydown);
      keyListenerAttached = false;
    }
    canvasClickBound = false;
  }

  let poolOpen = false;
  function cleanup() {
    stopPoolTimer();
    stopGameLoop();
    detachGameListeners();
    game = null;
    poolOpen = false;
    poolNotice = null;
  }

  function renderGameView() {
    if (!game) return;
    const titleEl = document.getElementById('modal-title');
    const body = document.getElementById('modal-body');
    if (!titleEl || !body) return;

    const spot = SPOTS[game.spotIdx];
    const remSec = game.status === 'playing'
      ? Math.max(0, Math.ceil(FISH_GAME_LIMIT_SEC - (Date.now() - game.startedAt) / 1000))
      : 0;
    const pct = Math.min(100, (game.score / FISH_TARGET_SCORE) * 100);
    const isPlaying = game.status === 'playing';

    titleEl.textContent = '釣魚大師 — ' + spot.name + '（' + formatRestRankLabel(state.restClass) + '釣點）';

    let resultHtml = '';
    if (game.status === 'won') {
      resultHtml =
        '<div class="fish-result-box win">' +
          '<strong>釣技超群！達標 ' + game.score + ' / ' + FISH_TARGET_SCORE + ' 分</strong>' +
          '<div>海鮮時產永久 <b>+1 份/小時</b>（目前總計每小時 <b>+' + ensureFishPool().hourlyRate + ' 份</b>）！</div>' +
          '<button type="button" class="btn btn-jade btn-sm" data-action="fish-back">返回魚塘查看</button>' +
        '</div>';
    } else if (game.status === 'lost') {
      resultHtml =
        '<div class="fish-result-box lose">' +
          '<strong>時間到！得分 ' + game.score + ' / ' + FISH_TARGET_SCORE + ' 分（未達標）</strong>' +
          '<div class="overview-quick-links">' +
            '<button type="button" class="btn btn-sm" data-action="fish-retry">再試一次</button>' +
            '<button type="button" class="btn btn-wood btn-sm" data-action="fish-back">返回魚塘</button>' +
          '</div>' +
        '</div>';
    }

    const legendHtml = FISH_TYPES.map(function (t) {
      const fArt = (window.TeahouseAssets && typeof window.TeahouseAssets.renderIconHtml === 'function')
        ? window.TeahouseAssets.renderIconHtml({ src: window.TeahouseAssets.getFishArt(t.id, t.score), alt: t.name, fallbackText: '', className: 'fish-legend-art', lazy: true })
        : '<span class="fish-dot" style="background:' + t.color + ';"></span>';
      return '<span class="fish-legend-chip">' + fArt + escapeHtml(t.name) + ' <b>' + t.score + '分</b></span>';
    }).join('');

    body.innerHTML =
      resultHtml +
      '<div class="fish-hud-bar">' +
        '<span>目標：<b>2 分鐘內達 ' + FISH_TARGET_SCORE + ' 分</b></span>' +
        '<span>得分：<strong id="fish-score-val">' + game.score + '</strong> / ' + FISH_TARGET_SCORE + '</span>' +
        '<span class="sudoku-timer">剩餘 <b id="fish-timer-val"' + (remSec <= 20 && isPlaying ? ' class="urgent"' : '') + '>' + formatMMSS(remSec) + '</b></span>' +
      '</div>' +
      '<div class="fish-score-bar"><div class="fish-score-fill" id="fish-score-fill" style="width:' + pct.toFixed(1) + '%"></div></div>' +
      '<div class="fish-canvas-wrap">' +
        '<canvas id="fishpool-canvas" width="' + CANVAS_W + '" height="' + CANVAS_H + '"></canvas>' +
      '</div>' +
      '<div class="fish-legend-bar">' + legendHtml + '</div>' +
      '<div class="sudoku-actions">' +
        '<button type="button" class="btn btn-wood btn-sm" data-action="fish-back">放棄返回魚塘</button>' +
        (isPlaying
          ? '<button type="button" class="btn btn-jade" data-action="fish-cast">🎣 拋竿下鉤（空白鍵／點擊水面）</button>'
          : '') +
      '</div>';

    const canvas = document.getElementById('fishpool-canvas');
    if (canvas && !canvasClickBound) {
      canvas.addEventListener('click', function () {
        if (game && game.status === 'playing') triggerCast();
      });
      canvasClickBound = true;
    }
    renderGameCanvas();
  }

  function startGame(spotIdx) {
    const idx = Number(spotIdx);
    if (!isFinite(idx) || idx < 0 || idx >= FISH_POOL_SPOTS) return;
    const stats = getStats();
    if (stats.clearedArr[idx]) return;

    stopPoolTimer();
    stopGameLoop();
    detachGameListeners();

    const fishes = [];
    for (let i = 0; i < 8; i++) {
      fishes.push(spawnFish(40 + Math.random() * (CANVAS_W - 80)));
    }

    game = {
      spotIdx: idx,
      score: 0,
      startedAt: Date.now(),
      elapsedSec: 0,
      fishes: fishes,
      popups: [],
      hook: { angle: 0, swingDir: 1, len: HOOK_MIN_LEN, state: 'swing', caughtFish: null },
      status: 'playing'
    };

    if (!keyListenerAttached) {
      window.addEventListener('keydown', handleKeydown);
      keyListenerAttached = true;
    }

    renderGameView();
    lastTs = 0;
    rafId = window.requestAnimationFrame(tickLoop);
  }

  // ── Fish Pool Hub Modal ──
  function startPoolTimer() {
    stopPoolTimer();
    poolInterval = window.setInterval(function () {
      if (game) { stopPoolTimer(); return; }
      const res = tickGrowth(Date.now());
      if (res.changed) {
        if (res.addedToStock > 0) {
          poolNotice = { text: '魚塘自動收成海鮮 +' + res.addedToStock + ' 份入庫！', kind: 'ok' };
        }
        notifyUpdate();
        renderPoolView();
      } else {
        const el = document.getElementById('fish-next-harvest');
        const fp = ensureFishPool();
        if (el && fp.hourlyRate > 0 && fp.lastGrowthAt) {
          const rem = Math.max(0, Math.ceil((FARM_GROW_INTERVAL_MS - ((Date.now() - fp.lastGrowthAt) % FARM_GROW_INTERVAL_MS)) / 1000));
          el.textContent = formatMMSS(rem);
        }
      }
    }, 1000);
  }

  function renderPoolView() {
    const titleEl = document.getElementById('modal-title');
    const body = document.getElementById('modal-body');
    if (!titleEl || !body) return;

    const stats = getStats();
    const maxStock = getClassLimits(state.restClass).maxStock;
    const fishQty = Math.max(0, Number(state.stock.fish) || 0);
    const nextHarvestSec = stats.hourlyRate > 0 && stats.lastGrowthAt
      ? Math.max(0, Math.ceil((FARM_GROW_INTERVAL_MS - ((Date.now() - stats.lastGrowthAt) % FARM_GROW_INTERVAL_MS)) / 1000))
      : 0;

    titleEl.textContent = state.restaurantName + ' — 茶樓魚塘（釣魚大師）';

    const noticeHtml = poolNotice
      ? '<div class="modal-notice ' + (poolNotice.kind === 'warn' ? 'warn' : 'ok') + '"><span>' + escapeHtml(poolNotice.text) + '</span></div>'
      : '';

    const spotsHtml = SPOTS.map(function (sp, idx) {
      const cleared = Boolean(stats.clearedArr[idx]);
      return (
        '<div class="fish-spot-card' + (cleared ? ' cleared' : '') + '">' +
          '<div style="font-size:24px;">' + sp.icon + '</div>' +
          '<strong>' + escapeHtml(sp.name) + '</strong>' +
          '<div style="font-size:11px;color:var(--ink-muted);">' + escapeHtml(sp.desc) + '</div>' +
          (cleared
            ? '<span class="inv-status-pill ok">✔ 本級已通關（晉升刷新）</span>'
            : '<button type="button" class="btn btn-jade btn-sm" data-action="fish-start" data-spot="' + idx + '">開始釣魚（2分鐘20分）</button>') +
        '</div>'
      );
    }).join('');

    const legendHtml = FISH_TYPES.map(function (t) {
      const fArt = (window.TeahouseAssets && typeof window.TeahouseAssets.renderIconHtml === 'function')
        ? window.TeahouseAssets.renderIconHtml({ src: window.TeahouseAssets.getFishArt(t.id, t.score), alt: t.name, fallbackText: '', className: 'fish-legend-art', lazy: true })
        : '<span class="fish-dot" style="background:' + t.color + ';"></span>';
      return '<span class="fish-legend-chip">' + fArt + escapeHtml(t.name) + ' <b>' + t.score + '分</b></span>';
    }).join('');

    body.innerHTML =
      (window.TeahouseMainTabs && typeof window.TeahouseMainTabs.renderLogisticsTabs === 'function' ? window.TeahouseMainTabs.renderLogisticsTabs('fishpool') : '') +
      (window.TeahouseAssets ? window.TeahouseAssets.renderSceneBannerHtml('fishpool', '茶樓魚塘', '五方釣點 · 釣魚大師每小時自動產出海鮮') : '') +
      noticeHtml +
      '<div class="farm-summary-bar">' +
        '<div class="upgrade-stat"><span>海鮮時產</span><strong style="color:var(--jade);">+' + stats.hourlyRate + ' 份 / 小時</strong></div>' +
        '<div class="upgrade-stat"><span>本級釣點（' + escapeHtml(formatRestRankLabel(state.restClass)) + '）</span><strong>' + stats.clearedThisRank + ' / ' + FISH_POOL_SPOTS + ' 處已通關</strong></div>' +
        '<div class="upgrade-stat"><span>海鮮庫存 / 庫容</span><strong>' + formatNum(fishQty) + ' / ' + formatNum(maxStock) + ' 份</strong></div>' +
      '</div>' +
      (stats.pendingReady > 0
        ? '<div class="farm-harvest-banner">' +
            '<span>尚有 <strong>' + stats.pendingReady + '</strong> 份海鮮待收成（庫房騰出空間後即可入庫）</span>' +
            '<button type="button" class="btn btn-jade btn-sm" data-action="fish-harvest-all">一鍵收成</button>' +
          '</div>'
        : '') +
      '<div style="font-size:12px;color:var(--ink-muted);line-height:1.5;">' +
        '每品級 <b>5 處釣點</b>，2 分鐘達 20 分永久 <b>+1 海鮮/小時</b>。' +
        (stats.hourlyRate > 0 ? ' 下波倒數：<b id="fish-next-harvest">' + formatMMSS(nextHarvestSec) + '</b>' : '') + ' ' +
        (window.TeahouseHelp && typeof window.TeahouseHelp.renderHintLink === 'function' ? window.TeahouseHelp.renderHintLink('inventory', '魚塘與釣魚說明', 'fishpool') : '') +
      '</div>' +
      '<div class="fish-spots-grid">' + spotsHtml + '</div>' +
      '<div class="fish-legend-bar">' + legendHtml + '</div>' +
      '<div class="overview-quick-bar">' +
        '<div class="overview-quick-links">' +
          '<button type="button" class="btn btn-wood btn-sm" data-action="switch-modal" data-modal-target="inventory">前往庫存</button>' +
        '</div>' +
        '<button type="button" class="btn btn-wood btn-sm" data-action="close-modal">關閉</button>' +
      '</div>';

    startPoolTimer();
  }

  function openPoolModal(options) {
    callbacks = options || {};
    stopGameLoop();
    detachGameListeners();
    game = null;
    poolOpen = true;

    const res = tickGrowth(Date.now());
    if (res.changed) notifyUpdate();
    if (res.addedToStock > 0) {
      poolNotice = { text: '魚塘自動收成海鮮 +' + res.addedToStock + ' 份入庫！', kind: 'ok' };
    }
    document.getElementById('modal-backdrop').classList.add('active');
    renderPoolView();
  }

  function handleAction(action, btn) {
    if (action === 'fish-start') {
      startGame(Number(btn.getAttribute('data-spot')));
    } else if (action === 'fish-cast') {
      triggerCast();
    } else if (action === 'fish-retry') {
      if (!game) return;
      startGame(game.spotIdx);
    } else if (action === 'fish-back') {
      const wasWon = game && game.status === 'won';
      const spotName = game ? SPOTS[game.spotIdx].name : '';
      stopGameLoop();
      detachGameListeners();
      game = null;
      poolNotice = wasWon ? { text: '「' + spotName + '」釣魚挑戰成功，海鮮時產永久 +1 份/小時！', kind: 'ok' } : null;
      renderPoolView();
    } else if (action === 'fish-harvest-all') {
      harvestAll();
    }
  }

  function isGameActive() {
    return Boolean(game);
  }

  function isOpen() {
    return Boolean(poolOpen || game);
  }

  window.TeahouseFishPool = {
    openPoolModal: openPoolModal,
    handleAction: handleAction,
    tickGrowth: tickGrowth,
    harvestAll: harvestAll,
    getStats: getStats,
    isGameActive: isGameActive,
    isOpen: isOpen,
    cleanup: cleanup
  };
})();
