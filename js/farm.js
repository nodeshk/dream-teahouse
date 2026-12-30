(function () {
  'use strict';

  const TS = window.TeahouseState;
  const RANKS = TS.RANKS;
  const FARM_TOTAL_PLOTS = TS.FARM_TOTAL_PLOTS;
  const FARM_GROW_INTERVAL_MS = TS.FARM_GROW_INTERVAL_MS;
  const FARM_SUDOKU_LIMIT_SEC = TS.FARM_SUDOKU_LIMIT_SEC;
  const FARM_PLOT_READY_CAP = TS.FARM_PLOT_READY_CAP;
  const state = TS.state;
  const getClassLimits = TS.getClassLimits;
  const formatRankLabel = TS.formatRankLabel || function (r) { return String(r || ''); };
  const formatRestRankLabel = TS.formatRestRankLabel || formatRankLabel;
  const formatNum = TS.formatNum;
  const addLog = TS.addLog;

  let callbacks = {};
  let farmInterval = null;
  let sudokuInterval = null;
  let farmNotice = null;
  let sudokuState = null;
  let farmOpen = false;
  let keyListenerAttached = false;

  const BASE_SOLUTION = [
    5, 3, 4, 6, 7, 8, 9, 1, 2,
    6, 7, 2, 1, 9, 5, 3, 4, 8,
    1, 9, 8, 3, 4, 2, 5, 6, 7,
    8, 5, 9, 7, 6, 1, 4, 2, 3,
    4, 2, 6, 8, 5, 3, 7, 9, 1,
    7, 1, 3, 9, 2, 4, 8, 5, 6,
    9, 6, 1, 5, 3, 7, 2, 8, 4,
    2, 8, 7, 4, 1, 9, 6, 3, 5,
    3, 4, 5, 2, 8, 6, 1, 7, 9
  ];

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, function (ch) {
      return {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
      }[ch];
    });
  }

  function formatMMSS(totalSec) {
    const s = Math.max(0, Math.floor(Number(totalSec) || 0));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return String(m).padStart(2, '0') + ':' + String(r).padStart(2, '0');
  }

  function shuffle(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function ensureFarmState() {
    if (!state.farm || !Array.isArray(state.farm.plots)) {
      state.farm = { plots: [] };
    }
    while (state.farm.plots.length < FARM_TOTAL_PLOTS) {
      state.farm.plots.push({ unlocked: false, lastGrowthAt: 0, ready: 0 });
    }
    if (state.farm.plots.length > FARM_TOTAL_PLOTS) {
      state.farm.plots.length = FARM_TOTAL_PLOTS;
    }
    return state.farm.plots;
  }

  // ── 9x9 Sudoku Generator & Validator ──
  function generateSolvedGrid() {
    const digits = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    const digitMap = [0].concat(digits);

    const rowOrder = [];
    shuffle([0, 1, 2]).forEach(function (band) {
      shuffle([0, 1, 2]).forEach(function (offset) {
        rowOrder.push(band * 3 + offset);
      });
    });

    const colOrder = [];
    shuffle([0, 1, 2]).forEach(function (stack) {
      shuffle([0, 1, 2]).forEach(function (offset) {
        colOrder.push(stack * 3 + offset);
      });
    });

    const transpose = Math.random() < 0.5;
    const grid = new Array(81);
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        const sr = transpose ? colOrder[c] : rowOrder[r];
        const sc = transpose ? rowOrder[r] : colOrder[c];
        grid[r * 9 + c] = digitMap[BASE_SOLUTION[sr * 9 + sc]];
      }
    }
    return grid;
  }

  function countSolutions(board, limit) {
    const rowMask = new Array(9).fill(0);
    const colMask = new Array(9).fill(0);
    const boxMask = new Array(9).fill(0);
    const empties = [];

    for (let i = 0; i < 81; i++) {
      const val = board[i];
      if (val === 0) {
        empties.push(i);
      } else {
        const bit = 1 << val;
        const r = Math.floor(i / 9);
        const c = i % 9;
        const b = Math.floor(r / 3) * 3 + Math.floor(c / 3);
        if ((rowMask[r] & bit) || (colMask[c] & bit) || (boxMask[b] & bit)) return 0;
        rowMask[r] |= bit;
        colMask[c] |= bit;
        boxMask[b] |= bit;
      }
    }

    let solutions = 0;
    let nodes = 0;
    const NODE_BUDGET = 8000;
    const FULL_BITS = 0x3fe; // bits 1..9

    function search(remaining) {
      if (solutions >= limit || nodes >= NODE_BUDGET) return;
      nodes++;
      if (remaining === 0) {
        solutions++;
        return;
      }

      let bestPos = -1;
      let bestIdx = -1;
      let bestMask = 0;
      let bestCount = 10;

      for (let e = 0; e < empties.length; e++) {
        const idx = empties[e];
        if (idx === -1) continue;
        const r = Math.floor(idx / 9);
        const c = idx % 9;
        const b = Math.floor(r / 3) * 3 + Math.floor(c / 3);
        const avail = FULL_BITS & ~(rowMask[r] | colMask[c] | boxMask[b]);
        if (avail === 0) return;

        let cnt = 0;
        let tmp = avail;
        while (tmp) {
          tmp &= (tmp - 1);
          cnt++;
        }
        if (cnt < bestCount) {
          bestCount = cnt;
          bestPos = e;
          bestIdx = idx;
          bestMask = avail;
          if (cnt === 1) break;
        }
      }

      const r = Math.floor(bestIdx / 9);
      const c = bestIdx % 9;
      const b = Math.floor(r / 3) * 3 + Math.floor(c / 3);
      empties[bestPos] = -1;

      for (let d = 1; d <= 9; d++) {
        const bit = 1 << d;
        if (!(bestMask & bit)) continue;
        rowMask[r] |= bit;
        colMask[c] |= bit;
        boxMask[b] |= bit;
        search(remaining - 1);
        rowMask[r] ^= bit;
        colMask[c] ^= bit;
        boxMask[b] ^= bit;
        if (solutions >= limit || nodes >= NODE_BUDGET) break;
      }

      empties[bestPos] = bestIdx;
    }

    search(empties.length);
    return nodes >= NODE_BUDGET ? 2 : solutions;
  }

  function generatePuzzle(plotIndex) {
    const solution = generateSolvedGrid();
    const grid = solution.slice();
    const targetBlanks = Math.min(44, 32 + Math.floor((plotIndex || 0) / 6) * 2);
    const positions = shuffle(Array.from({ length: 81 }, function (_, i) { return i; }));
    let removed = 0;

    for (let i = 0; i < positions.length && removed < targetBlanks; i++) {
      const pos = positions[i];
      const saved = grid[pos];
      grid[pos] = 0;
      if (countSolutions(grid, 2) !== 1) {
        grid[pos] = saved;
      } else {
        removed++;
      }
    }

    const givens = grid.map(function (v) { return v !== 0; });
    return { givens: givens, grid: grid };
  }

  function getConflicts(grid) {
    const conflicts = new Array(81).fill(false);

    function markGroup(indices) {
      const seen = {};
      indices.forEach(function (idx) {
        const v = grid[idx];
        if (!v) return;
        if (!seen[v]) seen[v] = [];
        seen[v].push(idx);
      });
      Object.keys(seen).forEach(function (k) {
        if (seen[k].length > 1) {
          seen[k].forEach(function (idx) { conflicts[idx] = true; });
        }
      });
    }

    for (let r = 0; r < 9; r++) {
      const row = [];
      for (let c = 0; c < 9; c++) row.push(r * 9 + c);
      markGroup(row);
    }
    for (let c = 0; c < 9; c++) {
      const col = [];
      for (let r = 0; r < 9; r++) col.push(r * 9 + c);
      markGroup(col);
    }
    for (let br = 0; br < 3; br++) {
      for (let bc = 0; bc < 3; bc++) {
        const box = [];
        for (let r = 0; r < 3; r++) {
          for (let c = 0; c < 3; c++) {
            box.push((br * 3 + r) * 9 + (bc * 3 + c));
          }
        }
        markGroup(box);
      }
    }
    return conflicts;
  }

  function isBoardValidComplete(grid) {
    for (let i = 0; i < 81; i++) {
      if (grid[i] < 1 || grid[i] > 9) return false;
    }
    const conflicts = getConflicts(grid);
    return !conflicts.some(Boolean);
  }

  // ── Hourly Plant Growth Engine ──
  function tickGrowth(nowTs) {
    const now = typeof nowTs === 'number' ? nowTs : Date.now();
    const plots = ensureFarmState();
    const maxStock = getClassLimits(state.restClass).maxStock;
    let unlockedCount = 0;
    let addedToStock = 0;
    let pendingReady = 0;
    let changed = false;

    for (let i = 0; i < plots.length; i++) {
      const p = plots[i];
      if (!p.unlocked) continue;
      unlockedCount++;

      if (!p.lastGrowthAt || !isFinite(p.lastGrowthAt)) {
        p.lastGrowthAt = now;
        changed = true;
      } else if (now > p.lastGrowthAt) {
        const steps = Math.floor((now - p.lastGrowthAt) / FARM_GROW_INTERVAL_MS);
        if (steps > 0) {
          p.lastGrowthAt += steps * FARM_GROW_INTERVAL_MS;
          const prevReady = p.ready || 0;
          p.ready = Math.min(FARM_PLOT_READY_CAP, prevReady + steps);
          changed = true;
        }
      }

      if (p.ready > 0) {
        const curPlant = Math.max(0, Number(state.stock.plant) || 0);
        const room = Math.max(0, maxStock - curPlant);
        if (room > 0) {
          const take = Math.min(p.ready, room);
          state.stock.plant = curPlant + take;
          p.ready -= take;
          addedToStock += take;
          changed = true;
        }
      }
      pendingReady += p.ready || 0;
    }

    if (addedToStock > 0) {
      addLog('農田收成：自動採收瓜菜 +' + addedToStock + ' 份入庫！');
    }

    return {
      addedToStock: addedToStock,
      pendingReady: pendingReady,
      unlockedCount: unlockedCount,
      changed: changed
    };
  }

  function getStats() {
    const plots = ensureFarmState();
    let unlockedCount = 0;
    let pendingReady = 0;
    for (let i = 0; i < plots.length; i++) {
      if (plots[i].unlocked) {
        unlockedCount++;
        pendingReady += plots[i].ready || 0;
      }
    }
    return {
      total: FARM_TOTAL_PLOTS,
      clickable: getClassLimits(state.restClass).farmSlots || 6,
      unlockedCount: unlockedCount,
      pendingReady: pendingReady
    };
  }

  function harvestAll() {
    const res = tickGrowth(Date.now());
    const maxStock = getClassLimits(state.restClass).maxStock;
    if (res.addedToStock > 0) {
      if (window.TeahouseAudio && typeof window.TeahouseAudio.playSfx === 'function') {
        window.TeahouseAudio.playSfx('success');
      }
      farmNotice = {
        text: '成功收成瓜菜 +' + res.addedToStock + ' 份入庫！' + (res.pendingReady > 0 ? '（尚有 ' + res.pendingReady + ' 份待庫房騰出空間）' : ''),
        kind: 'ok'
      };
    } else if (res.pendingReady > 0) {
      if (window.TeahouseAudio && typeof window.TeahouseAudio.playSfx === 'function') {
        window.TeahouseAudio.playSfx('knock');
      }
      farmNotice = {
        text: '瓜菜庫房已滿（' + (state.stock.plant || 0) + '/' + maxStock + ' 份），尚有 ' + res.pendingReady + ' 份保留在農地中！',
        kind: 'warn'
      };
    } else {
      farmNotice = {
        text: '目前尚無成熟瓜菜，請靜待每小時生長收成。',
        kind: 'ok'
      };
    }
    if (typeof callbacks.onUpdate === 'function') callbacks.onUpdate();
    renderFarmView();
  }

  // ── Timers & Cleanup ──
  function stopFarmTimer() {
    if (farmInterval) {
      window.clearInterval(farmInterval);
      farmInterval = null;
    }
  }

  function stopSudokuTimer() {
    if (sudokuInterval) {
      window.clearInterval(sudokuInterval);
      sudokuInterval = null;
    }
  }

  function detachKeyListener() {
    if (keyListenerAttached) {
      window.removeEventListener('keydown', handleSudokuKeydown);
      keyListenerAttached = false;
    }
  }

  function cleanup() {
    stopFarmTimer();
    stopSudokuTimer();
    detachKeyListener();
    sudokuState = null;
    farmOpen = false;
    farmNotice = null;
  }

  function isSudokuActive() {
    return Boolean(sudokuState);
  }

  function isOpen() {
    return Boolean(farmOpen || sudokuState);
  }

  // ── Farmland Grid Modal ──
  function renderNotice(notice) {
    if (!notice) return '';
    return (
      '<div class="modal-notice ' + (notice.kind === 'warn' ? 'warn' : 'ok') + '">' +
        '<span>' + escapeHtml(notice.text) + '</span>' +
      '</div>'
    );
  }

  function updateFarmTimersInPlace() {
    const plots = ensureFarmState();
    const now = Date.now();
    document.querySelectorAll('[data-farm-timer]').forEach(function (el) {
      const idx = Number(el.getAttribute('data-farm-timer'));
      const p = plots[idx];
      if (!p || !p.unlocked) return;
      const elapsed = Math.max(0, now - (p.lastGrowthAt || now));
      const remSec = Math.max(0, Math.ceil((FARM_GROW_INTERVAL_MS - (elapsed % FARM_GROW_INTERVAL_MS)) / 1000));
      el.textContent = formatMMSS(remSec);
    });
  }

  function startFarmTimer() {
    stopFarmTimer();
    farmInterval = window.setInterval(function () {
      if (sudokuState) {
        stopFarmTimer();
        return;
      }
      const res = tickGrowth(Date.now());
      if (res.changed) {
        if (res.addedToStock > 0) {
          farmNotice = { text: '農田自動收成瓜菜 +' + res.addedToStock + ' 份入庫！', kind: 'ok' };
        }
        if (typeof callbacks.onUpdate === 'function') callbacks.onUpdate();
        renderFarmView();
      } else {
        updateFarmTimersInPlace();
      }
    }, 1000);
  }

  function renderFarmView() {
    const titleEl = document.getElementById('modal-title');
    const body = document.getElementById('modal-body');
    if (!titleEl || !body) return;

    const plots = ensureFarmState();
    const stats = getStats();
    const maxStock = getClassLimits(state.restClass).maxStock;
    const plantQty = Math.max(0, Number(state.stock.plant) || 0);
    const now = Date.now();

    titleEl.textContent = state.restaurantName + ' — 茶樓農田（瓜菜種植）';

    let rowsHtml = '';
    for (let row = 0; row < 6; row++) {
      const reqRank = RANKS[row] || 'A';
      let tilesHtml = '';
      for (let col = 0; col < 6; col++) {
        const idx = row * 6 + col;
        const p = plots[idx];
        const isClickableRank = idx < stats.clickable;

        if (p.unlocked) {
          const elapsed = Math.max(0, now - (p.lastGrowthAt || now));
          const remSec = Math.max(0, Math.ceil((FARM_GROW_INTERVAL_MS - (elapsed % FARM_GROW_INTERVAL_MS)) / 1000));
          tilesHtml +=
            '<button type="button" class="farm-tile unlocked" data-action="farm-tile-info" data-index="' + idx + '" title="已開墾農地：每小時自動生長 +1 瓜菜">' +
              (p.ready > 0 ? '<span class="farm-ready-pill">+' + p.ready + '</span>' : '') +
              '<span class="farm-tile-num">#' + (idx + 1) + '</span>' +
              '<span class="farm-tile-icon" aria-hidden="true">🥬</span>' +
              '<span class="farm-tile-status">已開墾</span>' +
              '<span class="farm-tile-timer" data-farm-timer="' + idx + '">' + formatMMSS(remSec) + '</span>' +
            '</button>';
        } else if (isClickableRank) {
          tilesHtml +=
            '<button type="button" class="farm-tile available" data-action="farm-open-sudoku" data-index="' + idx + '" title="點擊挑戰 5 分鐘數獨以開墾此農地">' +
              '<span class="farm-tile-num">#' + (idx + 1) + '</span>' +
              '<span class="farm-tile-icon" aria-hidden="true">🌱</span>' +
              '<span class="farm-tile-status">待開墾</span>' +
              '<span class="farm-tile-timer">挑戰數獨</span>' +
            '</button>';
        } else {
          tilesHtml +=
            '<button type="button" class="farm-tile locked" disabled title="需茶樓達「' + formatRestRankLabel(reqRank) + '」方可開墾">' +
              '<span class="farm-tile-num">#' + (idx + 1) + '</span>' +
              '<span class="farm-tile-icon" aria-hidden="true">🔒</span>' +
              '<span class="farm-tile-status">需 ' + escapeHtml(formatRestRankLabel(reqRank)) + '</span>' +
              '<span class="farm-tile-timer">未開放</span>' +
            '</button>';
        }
      }

      rowsHtml +=
        '<div class="farm-row">' +
          '<div class="farm-row-rank"><span class="rank-badge rank-' + escapeHtml(reqRank) + ' rank-badge-sm">' + escapeHtml(formatRestRankLabel(reqRank)) + '</span></div>' +
          '<div class="farm-grid">' + tilesHtml + '</div>' +
        '</div>';
    }

    body.innerHTML =
      (window.TeahouseMainTabs && typeof window.TeahouseMainTabs.renderLogisticsTabs === 'function' ? window.TeahouseMainTabs.renderLogisticsTabs('farm') : '') +
      (window.TeahouseAssets ? window.TeahouseAssets.renderSceneBannerHtml('farmland', '茶樓農田', '6×6 瓜菜田圃 · 數獨開墾每小時自動豐收') : '') +
      renderNotice(farmNotice) +
      '<div class="farm-summary-bar">' +
        '<div class="upgrade-stat"><span class="inline-art-row">' + (window.TeahouseAssets ? window.TeahouseAssets.renderIconHtml({ src: window.TeahouseAssets.getSystemArt('sudoku'), alt: '', fallbackText: '', className: 'inline-art-icon md', lazy: false }) : '') + '已開墾農地</span><strong>' + stats.unlockedCount + ' / ' + FARM_TOTAL_PLOTS + ' 格（可點 ' + stats.clickable + ' 格）</strong></div>' +
        '<div class="upgrade-stat"><span>瓜菜時產</span><strong style="color:var(--jade);">+' + stats.unlockedCount + ' 份 / 小時</strong></div>' +
        '<div class="upgrade-stat"><span>瓜菜庫存 / 庫容</span><strong>' + formatNum(plantQty) + ' / ' + formatNum(maxStock) + ' 份</strong></div>' +
      '</div>' +
      (stats.pendingReady > 0
        ? '<div class="farm-harvest-banner">' +
            '<span>尚有 <strong>' + stats.pendingReady + '</strong> 份成熟瓜菜待收成（庫房騰出空間後即可入庫）</span>' +
            '<button type="button" class="btn btn-jade btn-sm" data-action="farm-harvest-all">一鍵收成</button>' +
          '</div>'
        : '') +
      '<div style="font-size:12px;color:var(--ink-muted);line-height:1.5;">' +
        '共 36 格（6×6），完成 <b>5 分鐘數獨</b>永久 <b>+1 瓜菜/小時</b>。 ' +
        (window.TeahouseHelp && typeof window.TeahouseHelp.renderHintLink === 'function' ? window.TeahouseHelp.renderHintLink('inventory', '農田與數獨說明', 'farm') : '') +
      '</div>' +
      '<div class="farm-grid-wrap">' + rowsHtml + '</div>' +
      '<div class="overview-quick-bar">' +
        '<div class="overview-quick-links">' +
          '<button type="button" class="btn btn-wood btn-sm" data-action="switch-modal" data-modal-target="inventory">前往庫存</button>' +
        '</div>' +
        '<button type="button" class="btn btn-wood btn-sm" data-action="close-modal">關閉</button>' +
      '</div>';

    startFarmTimer();
  }

  function openFarmModal(options) {
    callbacks = options || {};
    stopSudokuTimer();
    detachKeyListener();
    sudokuState = null;
    farmOpen = true;

    const res = tickGrowth(Date.now());
    if (res.changed && typeof callbacks.onUpdate === 'function') callbacks.onUpdate();
    if (res.addedToStock > 0) {
      farmNotice = { text: '農田自動收成瓜菜 +' + res.addedToStock + ' 份入庫！', kind: 'ok' };
    }

    document.getElementById('modal-backdrop').classList.add('active');
    renderFarmView();
  }

  // ── 9x9 Sudoku Minigame ──
  function startSudoku(plotIndex) {
    const plots = ensureFarmState();
    const stats = getStats();
    const idx = Number(plotIndex);
    if (!isFinite(idx) || idx < 0 || idx >= FARM_TOTAL_PLOTS) return;
    if (idx >= stats.clickable || plots[idx].unlocked) return;

    stopFarmTimer();
    const puzzle = generatePuzzle(idx);
    let firstEditable = puzzle.givens.indexOf(false);
    if (firstEditable < 0) firstEditable = 0;

    sudokuState = {
      plotIndex: idx,
      givens: puzzle.givens,
      grid: puzzle.grid,
      selected: firstEditable,
      deadline: Date.now() + FARM_SUDOKU_LIMIT_SEC * 1000,
      status: 'playing',
      notice: null
    };

    if (!keyListenerAttached) {
      window.addEventListener('keydown', handleSudokuKeydown);
      keyListenerAttached = true;
    }

    startSudokuTimer();
    renderSudokuView();
  }

  function startSudokuTimer() {
    stopSudokuTimer();
    sudokuInterval = window.setInterval(function () {
      if (!sudokuState || sudokuState.status !== 'playing') {
        stopSudokuTimer();
        return;
      }
      const remSec = Math.max(0, Math.ceil((sudokuState.deadline - Date.now()) / 1000));
      const el = document.getElementById('sudoku-timer-val');
      if (el) {
        el.textContent = formatMMSS(remSec);
        el.classList.toggle('urgent', remSec <= 60);
      }
      if (remSec <= 0) {
        sudokuState.status = 'lost';
        sudokuState.notice = { text: '超過 5 分鐘限時，開墾失敗！可重新挑戰此格。', kind: 'warn' };
        stopSudokuTimer();
        detachKeyListener();
        renderSudokuView();
      }
    }, 500);
  }

  function completeSudokuWin() {
    if (!sudokuState || sudokuState.status !== 'playing') return;
    const plots = ensureFarmState();
    const idx = sudokuState.plotIndex;
    const plot = plots[idx];
    plot.unlocked = true;
    plot.lastGrowthAt = Date.now();
    plot.ready = 0;

    sudokuState.status = 'won';
    sudokuState.notice = null;
    stopSudokuTimer();
    detachKeyListener();

    if (window.TeahouseAudio && typeof window.TeahouseAudio.playSfx === 'function') {
      window.TeahouseAudio.playSfx('success');
    }
    addLog('數獨挑戰成功！成功開墾第 ' + (idx + 1) + ' 號農地，每小時自動生長 +1 瓜菜！');
    if (typeof callbacks.onUpdate === 'function') callbacks.onUpdate();
    renderSudokuView();
  }

  function setCellValue(val) {
    if (!sudokuState || sudokuState.status !== 'playing') return;
    const sel = sudokuState.selected;
    if (sel < 0 || sel >= 81 || sudokuState.givens[sel]) return;
    sudokuState.grid[sel] = val;
    sudokuState.notice = null;

    if (val >= 1 && val <= 9 && isBoardValidComplete(sudokuState.grid)) {
      completeSudokuWin();
      return;
    }
    if (window.TeahouseAudio && typeof window.TeahouseAudio.playSfx === 'function') {
      const conflicts = val >= 1 ? getConflicts(sudokuState.grid) : null;
      const hasConflict = Boolean(conflicts && conflicts[sel]);
      window.TeahouseAudio.playSfx(hasConflict ? 'knock' : 'pop');
    }
    renderSudokuView();
  }

  function checkSudokuSubmission() {
    if (!sudokuState || sudokuState.status !== 'playing') return;
    let emptyCount = 0;
    for (let i = 0; i < 81; i++) {
      if (sudokuState.grid[i] === 0) emptyCount++;
    }
    if (emptyCount > 0) {
      if (window.TeahouseAudio && typeof window.TeahouseAudio.playSfx === 'function') {
        window.TeahouseAudio.playSfx('knock');
      }
      sudokuState.notice = { text: '尚有 ' + emptyCount + ' 格尚未填入數字，請先完成所有格子。', kind: 'warn' };
      renderSudokuView();
      return;
    }
    if (!isBoardValidComplete(sudokuState.grid)) {
      if (window.TeahouseAudio && typeof window.TeahouseAudio.playSfx === 'function') {
        window.TeahouseAudio.playSfx('knock');
      }
      sudokuState.notice = { text: '盤面尚有數字重複衝突（紅格標示），請修正後再試！', kind: 'warn' };
      renderSudokuView();
      return;
    }
    completeSudokuWin();
  }

  function handleSudokuKeydown(e) {
    if (!sudokuState || sudokuState.status !== 'playing') return;
    const tag = e.target && e.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;

    if (e.key >= '1' && e.key <= '9') {
      e.preventDefault();
      setCellValue(Number(e.key));
    } else if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') {
      e.preventDefault();
      setCellValue(0);
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown' || e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      let r = Math.floor(sudokuState.selected / 9);
      let c = sudokuState.selected % 9;
      if (e.key === 'ArrowUp') r = (r + 8) % 9;
      if (e.key === 'ArrowDown') r = (r + 1) % 9;
      if (e.key === 'ArrowLeft') c = (c + 8) % 9;
      if (e.key === 'ArrowRight') c = (c + 1) % 9;
      sudokuState.selected = r * 9 + c;
      renderSudokuView();
    }
  }

  function renderSudokuView() {
    if (!sudokuState) return;
    const titleEl = document.getElementById('modal-title');
    const body = document.getElementById('modal-body');
    if (!titleEl || !body) return;

    const idx = sudokuState.plotIndex;
    const rowNum = Math.floor(idx / 6) + 1;
    const colNum = (idx % 6) + 1;
    const remSec = Math.max(0, Math.ceil((sudokuState.deadline - Date.now()) / 1000));
    const filled = sudokuState.grid.filter(function (v) { return v !== 0; }).length;
    const conflicts = getConflicts(sudokuState.grid);
    const sel = sudokuState.selected;
    const selR = Math.floor(sel / 9);
    const selC = sel % 9;
    const selB = Math.floor(selR / 3) * 3 + Math.floor(selC / 3);
    const selVal = sudokuState.grid[sel] || 0;
    const isPlaying = sudokuState.status === 'playing';

    titleEl.textContent = '數獨開墾 — 第 ' + (idx + 1) + ' 號農地（第 ' + rowNum + ' 排第 ' + colNum + ' 格）';

    let boardHtml = '';
    for (let i = 0; i < 81; i++) {
      const r = Math.floor(i / 9);
      const c = i % 9;
      const b = Math.floor(r / 3) * 3 + Math.floor(c / 3);
      const val = sudokuState.grid[i];
      const classes = ['sudoku-cell'];
      classes.push(sudokuState.givens[i] ? 'given' : 'editable');
      if (c === 2 || c === 5) classes.push('box-right');
      if (r === 2 || r === 5) classes.push('box-bottom');
      if (i === sel) classes.push('selected');
      else if (r === selR || c === selC || b === selB) classes.push('related');
      if (val && val === selVal && i !== sel) classes.push('same-num');
      if (conflicts[i]) classes.push('conflict');

      boardHtml +=
        '<button type="button" class="' + classes.join(' ') + '" data-action="sudoku-select" data-cell="' + i + '"' + (isPlaying ? '' : ' disabled') + '>' +
          (val ? String(val) : '') +
        '</button>';
    }

    let resultHtml = '';
    if (sudokuState.status === 'won') {
      resultHtml =
        '<div class="sudoku-result-box win">' +
          '<strong>恭喜開墾成功！第 ' + (idx + 1) + ' 號農地已永久解鎖</strong>' +
          '<div>自即刻起每小時自動生長 <b>+1 份瓜菜</b>。</div>' +
          '<div><button type="button" class="btn btn-jade btn-sm" data-action="sudoku-back">返回農田查看</button></div>' +
        '</div>';
    } else if (sudokuState.status === 'lost') {
      resultHtml =
        '<div class="sudoku-result-box lose">' +
          '<strong>時間到！未能在 5 分鐘內完成數獨</strong>' +
          '<div class="overview-quick-links">' +
            '<button type="button" class="btn btn-sm" data-action="sudoku-retry">重新挑戰此格</button>' +
            '<button type="button" class="btn btn-wood btn-sm" data-action="sudoku-back">返回農田</button>' +
          '</div>' +
        '</div>';
    }

    let numpadHtml = '';
    for (let n = 1; n <= 9; n++) {
      numpadHtml += '<button type="button" class="btn btn-wood sudoku-num-btn" data-action="sudoku-input" data-num="' + n + '" title="鍵盤可按 ' + n + ' 輸入 ' + n + '"' + (isPlaying ? '' : ' disabled') + '>' + n + '</button>';
    }
    numpadHtml += '<button type="button" class="btn btn-wood sudoku-num-btn clear" data-action="sudoku-clear"' + (isPlaying ? '' : ' disabled') + '>清除</button>';

    body.innerHTML =
      renderNotice(sudokuState.notice) +
      resultHtml +
      '<div class="sudoku-header">' +
        '<span>規則：每列、每行與每個 3×3 九宮格皆須填入 1～9 且不重複（支援鍵盤 1–9，0 或退格鍵清除）</span>' +
        '<div class="sudoku-header-stats">' +
          '<span>已填 <strong>' + filled + ' / 81</strong></span>' +
          '<span class="sudoku-timer' + (remSec <= 60 ? ' urgent' : '') + '">剩餘 <b id="sudoku-timer-val">' + formatMMSS(remSec) + '</b></span>' +
        '</div>' +
      '</div>' +
      '<div class="sudoku-board" role="grid" aria-label="9x9 數獨盤面">' + boardHtml + '</div>' +
      '<div class="sudoku-numpad">' + numpadHtml + '</div>' +
      '<div class="sudoku-actions">' +
        '<button type="button" class="btn btn-wood btn-sm" data-action="sudoku-back">放棄返回農田</button>' +
        (isPlaying ? '<button type="button" class="btn btn-jade btn-sm" data-action="sudoku-check">檢查提交</button>' : '') +
      '</div>';
  }

  function handleAction(action, btn) {
    if (action === 'farm-open-sudoku') {
      startSudoku(Number(btn.getAttribute('data-index')));
    } else if (action === 'farm-harvest-all') {
      harvestAll();
    } else if (action === 'farm-tile-info') {
      const idx = Number(btn.getAttribute('data-index'));
      const p = ensureFarmState()[idx];
      if (!p || !p.unlocked) return;
      if (p.ready > 0) {
        harvestAll();
      } else {
        const remSec = Math.max(0, Math.ceil((FARM_GROW_INTERVAL_MS - ((Date.now() - (p.lastGrowthAt || Date.now())) % FARM_GROW_INTERVAL_MS)) / 1000));
        farmNotice = { text: '第 ' + (idx + 1) + ' 號農地生長中，距離下次收成 +1 瓜菜還需 ' + formatMMSS(remSec) + '。', kind: 'ok' };
        renderFarmView();
      }
    } else if (action === 'sudoku-select') {
      if (!sudokuState || sudokuState.status !== 'playing') return;
      sudokuState.selected = Number(btn.getAttribute('data-cell'));
      renderSudokuView();
    } else if (action === 'sudoku-input') {
      setCellValue(Number(btn.getAttribute('data-num')));
    } else if (action === 'sudoku-clear') {
      setCellValue(0);
    } else if (action === 'sudoku-check') {
      checkSudokuSubmission();
    } else if (action === 'sudoku-retry') {
      if (!sudokuState) return;
      startSudoku(sudokuState.plotIndex);
    } else if (action === 'sudoku-back') {
      const wasWon = sudokuState && sudokuState.status === 'won';
      const wonIdx = sudokuState ? sudokuState.plotIndex : -1;
      stopSudokuTimer();
      detachKeyListener();
      sudokuState = null;
      farmNotice = wasWon
        ? { text: '第 ' + (wonIdx + 1) + ' 號農地已開始種植，每小時自動產出 +1 份瓜菜！', kind: 'ok' }
        : null;
      renderFarmView();
    }
  }

  window.TeahouseFarm = {
    openFarmModal: openFarmModal,
    handleAction: handleAction,
    tickGrowth: tickGrowth,
    harvestAll: harvestAll,
    getStats: getStats,
    isSudokuActive: isSudokuActive,
    isOpen: isOpen,
    cleanup: cleanup
  };
})();
