(function () {
  'use strict';

  const TS = window.TeahouseState;
  const TETRIS_SURVIVE_SEC = TS.TETRIS_SURVIVE_SEC || 300;
  const TETRIS_DROP_MS = TS.TETRIS_DROP_MS || 200;
  const SPICE_TETRIS_PER_RANK = TS.SPICE_TETRIS_PER_RANK || 2;
  const FARM_GROW_INTERVAL_MS = TS.FARM_GROW_INTERVAL_MS || 3600000;
  const FARM_PLOT_READY_CAP = TS.FARM_PLOT_READY_CAP || 24;
  const state = TS.state;
  const getClassLimits = TS.getClassLimits;
  const formatRankLabel = TS.formatRankLabel || function (r) { return String(r || ''); };
  const formatRestRankLabel = TS.formatRestRankLabel || formatRankLabel;
  const addLog = TS.addLog;

  const COLS = 10;
  const ROWS = 20;
  const CELL_PX = 26;
  const NEXT_CELL_PX = 20;

  const SHAPES = {
    I: { color: '#2E6F5E', matrix: [[0, 0, 0, 0], [1, 1, 1, 1], [0, 0, 0, 0], [0, 0, 0, 0]] },
    O: { color: '#D9A74A', matrix: [[1, 1], [1, 1]] },
    T: { color: '#8f2d56', matrix: [[0, 1, 0], [1, 1, 1], [0, 0, 0]] },
    S: { color: '#4d7c0f', matrix: [[0, 1, 1], [1, 1, 0], [0, 0, 0]] },
    Z: { color: '#B83227', matrix: [[1, 1, 0], [0, 1, 1], [0, 0, 0]] },
    J: { color: '#2563eb', matrix: [[1, 0, 0], [1, 1, 1], [0, 0, 0]] },
    L: { color: '#ea580c', matrix: [[0, 0, 1], [1, 1, 1], [0, 0, 0]] }
  };
  const PIECE_KEYS = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'];

  let game = null;
  let rafId = null;
  let lastTs = 0;
  let callbacks = {};
  let keyListenerAttached = false;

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

  // ── Spice Workshop Hourly Production ──
  function ensureSpiceWorkshop() {
    if (!state.spiceWorkshop || typeof state.spiceWorkshop !== 'object') {
      state.spiceWorkshop = { level: 0, lastGrowthAt: 0, ready: 0, usesByRank: {} };
    }
    state.spiceWorkshop.level = Math.max(0, Math.floor(Number(state.spiceWorkshop.level) || 0));
    state.spiceWorkshop.lastGrowthAt = Math.max(0, Number(state.spiceWorkshop.lastGrowthAt) || 0);
    state.spiceWorkshop.ready = Math.max(0, Math.min(FARM_PLOT_READY_CAP, Math.floor(Number(state.spiceWorkshop.ready) || 0)));
    if (!state.spiceWorkshop.usesByRank || typeof state.spiceWorkshop.usesByRank !== 'object') {
      state.spiceWorkshop.usesByRank = {};
    }
    return state.spiceWorkshop;
  }

  function getSpiceStats() {
    const sw = ensureSpiceWorkshop();
    const usedThisRank = Math.max(0, Math.min(SPICE_TETRIS_PER_RANK, Math.floor(Number(sw.usesByRank[state.restClass]) || 0)));
    return {
      level: sw.level,
      ready: sw.ready,
      lastGrowthAt: sw.lastGrowthAt,
      usedThisRank: usedThisRank,
      maxPerRank: SPICE_TETRIS_PER_RANK,
      remainingThisRank: Math.max(0, SPICE_TETRIS_PER_RANK - usedThisRank)
    };
  }

  function tickSpiceGrowth(nowTs) {
    const now = typeof nowTs === 'number' ? nowTs : Date.now();
    const sw = ensureSpiceWorkshop();
    const maxStock = getClassLimits(state.restClass).maxStock;
    let addedToStock = 0;
    let changed = false;

    if (sw.level > 0) {
      if (!sw.lastGrowthAt || !isFinite(sw.lastGrowthAt)) {
        sw.lastGrowthAt = now;
        changed = true;
      } else if (now > sw.lastGrowthAt) {
        const steps = Math.floor((now - sw.lastGrowthAt) / FARM_GROW_INTERVAL_MS);
        if (steps > 0) {
          sw.lastGrowthAt += steps * FARM_GROW_INTERVAL_MS;
          sw.ready = Math.min(FARM_PLOT_READY_CAP, sw.ready + steps * sw.level);
          changed = true;
        }
      }
    }

    if (sw.ready > 0) {
      const curSpice = Math.max(0, Number(state.stock.spice) || 0);
      const room = Math.max(0, maxStock - curSpice);
      if (room > 0) {
        const take = Math.min(sw.ready, room);
        state.stock.spice = curSpice + take;
        sw.ready -= take;
        addedToStock += take;
        changed = true;
      }
    }

    if (addedToStock > 0) {
      addLog('香料工坊：自動產出香料 +' + addedToStock + ' 份入庫！');
    }

    return {
      addedToStock: addedToStock,
      pendingReady: sw.ready,
      level: sw.level,
      changed: changed
    };
  }

  function harvestSpice() {
    const res = tickSpiceGrowth(Date.now());
    if (res && res.addedToStock > 0 && window.TeahouseAudio && typeof window.TeahouseAudio.playSfx === 'function') {
      window.TeahouseAudio.playSfx('success');
    }
    return res;
  }

  // ── 10x20 Tetris Engine ──
  function createEmptyBoard() {
    const board = [];
    for (let r = 0; r < ROWS; r++) {
      board.push(new Array(COLS).fill(null));
    }
    return board;
  }

  function cloneMatrix(m) {
    return m.map(function (row) { return row.slice(); });
  }

  function rotateCW(matrix) {
    const size = matrix.length;
    const out = [];
    for (let r = 0; r < size; r++) {
      const row = new Array(size).fill(0);
      for (let c = 0; c < size; c++) {
        row[c] = matrix[size - 1 - c][r];
      }
      out.push(row);
    }
    return out;
  }

  function refillBag() {
    const bag = PIECE_KEYS.slice();
    for (let i = bag.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = bag[i];
      bag[i] = bag[j];
      bag[j] = tmp;
    }
    return bag;
  }

  function pullNextPiece() {
    if (!game.bag.length) game.bag = refillBag();
    const key = game.bag.pop();
    const def = SHAPES[key];
    return {
      key: key,
      color: def.color,
      matrix: cloneMatrix(def.matrix)
    };
  }

  function collides(matrix, px, py) {
    for (let r = 0; r < matrix.length; r++) {
      for (let c = 0; c < matrix[r].length; c++) {
        if (!matrix[r][c]) continue;
        const bx = px + c;
        const by = py + r;
        if (bx < 0 || bx >= COLS || by >= ROWS) return true;
        if (by >= 0 && game.board[by][bx]) return true;
      }
    }
    return false;
  }

  function spawnPiece() {
    const next = game.next || pullNextPiece();
    game.next = pullNextPiece();
    const x = Math.floor((COLS - next.matrix[0].length) / 2);
    const y = 0;
    game.cur = { key: next.key, color: next.color, matrix: next.matrix, x: x, y: y };
    if (collides(game.cur.matrix, game.cur.x, game.cur.y)) {
      finishGame('lost');
    }
  }

  function mergeAndClear() {
    const cur = game.cur;
    for (let r = 0; r < cur.matrix.length; r++) {
      for (let c = 0; c < cur.matrix[r].length; c++) {
        if (!cur.matrix[r][c]) continue;
        const by = cur.y + r;
        const bx = cur.x + c;
        if (by >= 0 && by < ROWS && bx >= 0 && bx < COLS) {
          game.board[by][bx] = cur.color;
        }
      }
    }

    let cleared = 0;
    for (let r = ROWS - 1; r >= 0; r--) {
      if (game.board[r].every(Boolean)) {
        game.board.splice(r, 1);
        game.board.unshift(new Array(COLS).fill(null));
        cleared++;
        r++;
      }
    }
    if (cleared > 0) {
      game.lines += cleared;
      if (window.TeahouseAudio && typeof window.TeahouseAudio.playSfx === 'function') {
        window.TeahouseAudio.playSfx('pop');
      }
    }
    spawnPiece();
  }

  function movePiece(dx, dy) {
    if (!game || game.status !== 'playing' || !game.cur) return false;
    if (!collides(game.cur.matrix, game.cur.x + dx, game.cur.y + dy)) {
      game.cur.x += dx;
      game.cur.y += dy;
      return true;
    }
    return false;
  }

  function rotatePiece() {
    if (!game || game.status !== 'playing' || !game.cur) return;
    const rotated = rotateCW(game.cur.matrix);
    const kicks = [0, -1, 1, -2, 2];
    for (let i = 0; i < kicks.length; i++) {
      if (!collides(rotated, game.cur.x + kicks[i], game.cur.y)) {
        game.cur.matrix = rotated;
        game.cur.x += kicks[i];
        return;
      }
    }
  }

  function softDrop() {
    if (!game || game.status !== 'playing') return;
    if (!movePiece(0, 1)) {
      mergeAndClear();
    }
    game.dropAcc = 0;
  }

  function hardDrop() {
    if (!game || game.status !== 'playing') return;
    while (movePiece(0, 1)) {
      // Drop to floor.
    }
    mergeAndClear();
    game.dropAcc = 0;
  }

  function getGhostY() {
    const cur = game.cur;
    if (!cur) return 0;
    let gy = cur.y;
    while (!collides(cur.matrix, cur.x, gy + 1)) gy++;
    return gy;
  }

  function drawCell(ctx, x, y, size, color, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha === undefined ? 1 : alpha;
    ctx.fillStyle = color;
    ctx.fillRect(x + 1, y + 1, size - 2, size - 2);
    ctx.fillStyle = 'rgba(255,255,255,0.26)';
    ctx.fillRect(x + 2, y + 2, size - 4, 4);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(x + 2, y + size - 6, size - 4, 4);
    ctx.restore();
  }

  function renderCanvas() {
    if (!game) return;
    const canvas = document.getElementById('tetris-canvas');
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#24130b';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.strokeStyle = 'rgba(217, 167, 74, 0.14)';
      ctx.lineWidth = 1;
      for (let c = 1; c < COLS; c++) {
        ctx.beginPath();
        ctx.moveTo(c * CELL_PX + 0.5, 0);
        ctx.lineTo(c * CELL_PX + 0.5, ROWS * CELL_PX);
        ctx.stroke();
      }
      for (let r = 1; r < ROWS; r++) {
        ctx.beginPath();
        ctx.moveTo(0, r * CELL_PX + 0.5);
        ctx.lineTo(COLS * CELL_PX, r * CELL_PX + 0.5);
        ctx.stroke();
      }

      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          if (game.board[r][c]) {
            drawCell(ctx, c * CELL_PX, r * CELL_PX, CELL_PX, game.board[r][c], 1);
          }
        }
      }

      if (game.cur && game.status === 'playing') {
        const ghostY = getGhostY();
        for (let r = 0; r < game.cur.matrix.length; r++) {
          for (let c = 0; c < game.cur.matrix[r].length; c++) {
            if (!game.cur.matrix[r][c]) continue;
            drawCell(ctx, (game.cur.x + c) * CELL_PX, (ghostY + r) * CELL_PX, CELL_PX, game.cur.color, 0.25);
          }
        }
        for (let r = 0; r < game.cur.matrix.length; r++) {
          for (let c = 0; c < game.cur.matrix[r].length; c++) {
            if (!game.cur.matrix[r][c]) continue;
            drawCell(ctx, (game.cur.x + c) * CELL_PX, (game.cur.y + r) * CELL_PX, CELL_PX, game.cur.color, 1);
          }
        }
      }
    }

    const nextCanvas = document.getElementById('tetris-next-canvas');
    if (nextCanvas && game.next) {
      const nctx = nextCanvas.getContext('2d');
      nctx.fillStyle = '#24130b';
      nctx.fillRect(0, 0, nextCanvas.width, nextCanvas.height);
      const m = game.next.matrix;
      const ox = Math.floor((nextCanvas.width - m[0].length * NEXT_CELL_PX) / 2);
      const oy = Math.floor((nextCanvas.height - m.length * NEXT_CELL_PX) / 2);
      for (let r = 0; r < m.length; r++) {
        for (let c = 0; c < m[r].length; c++) {
          if (m[r][c]) {
            drawCell(nctx, ox + c * NEXT_CELL_PX, oy + r * NEXT_CELL_PX, NEXT_CELL_PX, game.next.color, 1);
          }
        }
      }
    }
  }

  function updateSidebarStats() {
    if (!game) return;
    const remSec = Math.max(0, Math.ceil((TETRIS_SURVIVE_SEC * 1000 - game.elapsedMs) / 1000));
    const timerEl = document.getElementById('tetris-timer-val');
    if (timerEl) {
      timerEl.textContent = formatMMSS(remSec);
      timerEl.classList.toggle('urgent', remSec <= 30 && game.status === 'playing');
    }
    const barEl = document.getElementById('tetris-timer-fill');
    if (barEl) {
      const pct = Math.min(100, Math.max(0, (game.elapsedMs / (TETRIS_SURVIVE_SEC * 1000)) * 100));
      barEl.style.width = pct.toFixed(1) + '%';
    }
    const linesEl = document.getElementById('tetris-lines-val');
    if (linesEl) linesEl.textContent = String(game.lines);
  }

  function finishGame(outcome) {
    if (!game || game.status !== 'playing') return;
    game.status = outcome;
    stopLoop();
    detachKeyListener();

    if (window.TeahouseAudio && typeof window.TeahouseAudio.playSfx === 'function') {
      window.TeahouseAudio.playSfx(outcome === 'won' ? 'success' : 'error');
    }

    if (outcome === 'won') {
      const sw = ensureSpiceWorkshop();
      const gain = 10 + Math.floor(game.lines / 2);
      const maxStock = getClassLimits(state.restClass).maxStock;
      const curSpice = Math.max(0, Number(state.stock.spice) || 0);
      const room = Math.max(0, maxStock - curSpice);
      const directAdd = Math.min(gain, room);
      const overflow = gain - directAdd;

      state.stock.spice = curSpice + directAdd;
      if (overflow > 0) {
        sw.ready = Math.min(FARM_PLOT_READY_CAP, sw.ready + overflow);
      }
      sw.level += 1;
      sw.usesByRank[state.restClass] = Math.min(SPICE_TETRIS_PER_RANK, (Math.floor(Number(sw.usesByRank[state.restClass]) || 0)) + 1);
      if (!sw.lastGrowthAt) sw.lastGrowthAt = Date.now();

      game.rewardGain = gain;
      game.rewardDirect = directAdd;
      game.rewardOverflow = overflow;

      addLog('香料增香試煉成功！獲得香料 +' + gain + ' 份（入庫 ' + directAdd + ' 份），工坊永久升至每小時 +' + sw.level + ' 份！（' + formatRestRankLabel(state.restClass) + '已用 ' + sw.usesByRank[state.restClass] + '/' + SPICE_TETRIS_PER_RANK + ' 次）');
      if (typeof callbacks.onUpdate === 'function') callbacks.onUpdate();
    }
    renderModal();
    renderCanvas();
  }

  function tick(ts) {
    if (!game || game.status !== 'playing') return;
    if (!lastTs) lastTs = ts;
    const dtMs = Math.min(80, Math.max(0, ts - lastTs));
    lastTs = ts;

    game.elapsedMs += dtMs;
    if (game.elapsedMs >= TETRIS_SURVIVE_SEC * 1000) {
      game.elapsedMs = TETRIS_SURVIVE_SEC * 1000;
      updateSidebarStats();
      finishGame('won');
      return;
    }

    game.dropAcc += dtMs;
    if (game.dropAcc >= TETRIS_DROP_MS) {
      game.dropAcc -= TETRIS_DROP_MS;
      if (!movePiece(0, 1)) {
        mergeAndClear();
        if (!game || game.status !== 'playing') return;
      }
    }

    renderCanvas();
    updateSidebarStats();
    rafId = window.requestAnimationFrame(tick);
  }

  function stopLoop() {
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
    lastTs = 0;
  }

  function detachKeyListener() {
    if (keyListenerAttached) {
      window.removeEventListener('keydown', handleKeydown);
      keyListenerAttached = false;
    }
  }

  function handleKeydown(e) {
    if (!game || game.status !== 'playing') return;
    const tag = e.target && e.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;

    const k = e.key;
    if (k === 'ArrowLeft' || k === 'a' || k === 'A') {
      e.preventDefault();
      movePiece(-1, 0);
      renderCanvas();
    } else if (k === 'ArrowRight' || k === 'd' || k === 'D') {
      e.preventDefault();
      movePiece(1, 0);
      renderCanvas();
    } else if (k === 'ArrowUp' || k === 'w' || k === 'W' || k === 'x' || k === 'X') {
      e.preventDefault();
      rotatePiece();
      renderCanvas();
    } else if (k === 'ArrowDown' || k === 's' || k === 'S') {
      e.preventDefault();
      softDrop();
      renderCanvas();
    } else if (k === ' ') {
      e.preventDefault();
      hardDrop();
      renderCanvas();
    }
  }

  function renderModal() {
    if (!game) return;
    const titleEl = document.getElementById('modal-title');
    const body = document.getElementById('modal-body');
    if (!titleEl || !body) return;

    const sw = ensureSpiceWorkshop();
    const spStats = getSpiceStats();
    const remSec = Math.max(0, Math.ceil((TETRIS_SURVIVE_SEC * 1000 - game.elapsedMs) / 1000));
    const pct = Math.min(100, Math.max(0, (game.elapsedMs / (TETRIS_SURVIVE_SEC * 1000)) * 100));
    const isPlaying = game.status === 'playing';

    titleEl.textContent = '香料工坊 — 俄羅斯方塊增香試煉（10×20 · 0.2秒/格）';

    let resultHtml = '';
    if (game.status === 'won') {
      resultHtml =
        '<div class="tetris-result-box win">' +
          '<strong>試煉成功！獲得香料 +' + game.rewardGain + ' 份（直接入庫 ' + game.rewardDirect + ' 份' + (game.rewardOverflow > 0 ? '，待收 ' + game.rewardOverflow + ' 份' : '') + '）</strong>' +
          '<div>香料工坊永久增產至 <b>每小時 +' + sw.level + ' 份</b> ｜ 本級剩餘增香次數：<b>' + spStats.remainingThisRank + ' / ' + spStats.maxPerRank + '</b>！</div>' +
          '<button type="button" class="btn btn-jade btn-sm" data-action="tetris-back">返回查看</button>' +
        '</div>';
    } else if (game.status === 'lost') {
      resultHtml =
        '<div class="tetris-result-box lose">' +
          '<strong>方塊堆頂，挑戰失敗！（已堅持 ' + formatMMSS(Math.floor(game.elapsedMs / 1000)) + ' / 05:00）</strong>' +
          '<div class="overview-quick-links">' +
            '<button type="button" class="btn btn-sm" data-action="tetris-retry">再試一次</button>' +
            '<button type="button" class="btn btn-wood btn-sm" data-action="tetris-back">返回</button>' +
          '</div>' +
        '</div>';
    }

    body.innerHTML =
      resultHtml +
      '<div class="tetris-layout">' +
        '<div class="tetris-canvas-wrap">' +
          '<canvas id="tetris-canvas" width="' + (COLS * CELL_PX) + '" height="' + (ROWS * CELL_PX) + '"></canvas>' +
        '</div>' +
        '<div class="tetris-sidebar">' +
          '<div class="tetris-stat-card">' +
            '<div class="tetris-stat-label inline-art-row">' + (window.TeahouseAssets ? window.TeahouseAssets.renderIconHtml({ src: window.TeahouseAssets.getSystemArt('tetris'), alt: '', fallbackText: '', className: 'inline-art-icon md', lazy: false }) : '') + '增產目標（香料）</div>' +
            '<div style="font-size:13px;font-weight:900;margin-top:3px;color:#c2410c;">🌶 堅守 5 分鐘：立即 +10 起（+消行加成）並永久 +1 份/小時</div>' +
            '<div style="font-size:11px;color:var(--ink-muted);margin-top:2px;">目前時產：<strong>+' + sw.level + ' 份/小時</strong> ｜ 「' + escapeHtml(formatRestRankLabel(state.restClass)) + '」剩餘：<strong>' + spStats.remainingThisRank + '/' + spStats.maxPerRank + ' 次</strong></div>' +
          '</div>' +
          '<div class="tetris-stat-card">' +
            '<div class="tetris-stat-label">堅守倒數（目標 05:00）</div>' +
            '<div class="tetris-timer-num" id="tetris-timer-val">' + formatMMSS(remSec) + '</div>' +
            '<div class="tetris-timer-bar"><div class="tetris-timer-fill" id="tetris-timer-fill" style="width:' + pct.toFixed(1) + '%"></div></div>' +
          '</div>' +
          '<div class="tetris-stat-card">' +
            '<div class="tetris-stat-label">棋盤規格 / 速度 / 消除行</div>' +
            '<div style="font-size:13px;font-weight:800;margin-top:3px;">10×20 ｜ 0.2秒/格 ｜ 已消 <span id="tetris-lines-val">' + game.lines + '</span> 行</div>' +
          '</div>' +
          '<div class="tetris-stat-card" style="text-align:center;">' +
            '<div class="tetris-stat-label" style="margin-bottom:4px;">下一個方塊</div>' +
            '<canvas id="tetris-next-canvas" width="96" height="96"></canvas>' +
          '</div>' +
          '<div class="tetris-controls">' +
            '<div class="tetris-ctrl-row">' +
              '<button type="button" class="btn btn-wood btn-sm" data-action="tetris-ctrl" data-ctrl="left"' + (isPlaying ? '' : ' disabled') + '>◀ 左</button>' +
              '<button type="button" class="btn btn-wood btn-sm" data-action="tetris-ctrl" data-ctrl="rotate"' + (isPlaying ? '' : ' disabled') + '>↻ 旋轉</button>' +
              '<button type="button" class="btn btn-wood btn-sm" data-action="tetris-ctrl" data-ctrl="right"' + (isPlaying ? '' : ' disabled') + '>▶ 右</button>' +
            '</div>' +
            '<div class="tetris-ctrl-row">' +
              '<button type="button" class="btn btn-wood btn-sm" data-action="tetris-ctrl" data-ctrl="down"' + (isPlaying ? '' : ' disabled') + '>▼ 緩降</button>' +
              '<button type="button" class="btn btn-jade btn-sm" data-action="tetris-ctrl" data-ctrl="drop"' + (isPlaying ? '' : ' disabled') + '>⤓ 瞬落</button>' +
            '</div>' +
            '<div style="font-size:11px;color:var(--ink-muted);text-align:center;">鍵盤：方向鍵 / WASD 移動旋轉，空白鍵瞬落</div>' +
          '</div>' +
          '<button type="button" class="btn btn-wood btn-sm" data-action="tetris-back">放棄返回</button>' +
        '</div>' +
      '</div>';

    renderCanvas();
  }

  function start(options) {
    if (getSpiceStats().remainingThisRank <= 0) return;
    callbacks = options || {};
    stopLoop();
    detachKeyListener();

    game = {
      board: createEmptyBoard(),
      bag: [],
      cur: null,
      next: null,
      lines: 0,
      elapsedMs: 0,
      dropAcc: 0,
      rewardGain: 0,
      rewardDirect: 0,
      rewardOverflow: 0,
      status: 'playing'
    };
    game.next = pullNextPiece();
    spawnPiece();

    if (!keyListenerAttached) {
      window.addEventListener('keydown', handleKeydown);
      keyListenerAttached = true;
    }

    document.getElementById('modal-backdrop').classList.add('active');
    renderModal();
    lastTs = 0;
    rafId = window.requestAnimationFrame(tick);
  }

  function handleAction(action, btn) {
    if (action === 'tetris-ctrl') {
      if (!game || game.status !== 'playing') return;
      const ctrl = btn.getAttribute('data-ctrl');
      if (ctrl === 'left') movePiece(-1, 0);
      else if (ctrl === 'right') movePiece(1, 0);
      else if (ctrl === 'rotate') rotatePiece();
      else if (ctrl === 'down') softDrop();
      else if (ctrl === 'drop') hardDrop();
      renderCanvas();
    } else if (action === 'tetris-retry') {
      if (!game) return;
      start(callbacks);
    } else if (action === 'tetris-back') {
      const cb = callbacks.onBack;
      cleanup();
      if (typeof cb === 'function') cb();
    }
  }

  function isActive() {
    return Boolean(game);
  }

  function cleanup() {
    stopLoop();
    detachKeyListener();
    game = null;
  }

  window.TeahouseTetris = {
    start: start,
    handleAction: handleAction,
    tickSpiceGrowth: tickSpiceGrowth,
    harvestSpice: harvestSpice,
    getSpiceStats: getSpiceStats,
    isActive: isActive,
    cleanup: cleanup
  };
})();
