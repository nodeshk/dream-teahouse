(function () {
  'use strict';

  const TS = window.TeahouseState;
  const state = TS.state;
  const formatRankLabel = TS.formatRankLabel || function (r) { return String(r || ''); };
  const formatRestRankLabel = TS.formatRestRankLabel || formatRankLabel;
  const addLog = TS.addLog;

  const COLS = 20;
  const ROWS = 20;
  const TOTAL_CELLS = COLS * ROWS;
  const TIME_LIMIT_SEC = 600;
  const RANK_MINES = { F: 36, E: 42, D: 46, C: 50, B: 54, A: 58, S: 62, SS: 68 };

  let game = null;
  let timerInterval = null;
  let callbacks = {};
  let contextListenerAttached = false;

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

  function getNeighbors(idx) {
    const r = Math.floor(idx / COLS);
    const c = idx % COLS;
    const out = [];
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const nr = r + dr;
        const nc = c + dc;
        if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS) {
          out.push(nr * COLS + nc);
        }
      }
    }
    return out;
  }

  function placeMines(safeIdx) {
    const banned = {};
    banned[safeIdx] = true;
    getNeighbors(safeIdx).forEach(function (n) { banned[n] = true; });

    const candidates = [];
    for (let i = 0; i < TOTAL_CELLS; i++) {
      if (!banned[i]) candidates.push(i);
    }
    for (let i = candidates.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = candidates[i];
      candidates[i] = candidates[j];
      candidates[j] = tmp;
    }

    const mineCount = Math.min(game.mineCount, candidates.length);
    for (let i = 0; i < mineCount; i++) {
      game.mines[candidates[i]] = true;
    }
    for (let i = 0; i < TOTAL_CELLS; i++) {
      if (game.mines[i]) {
        game.counts[i] = -1;
      } else {
        let cnt = 0;
        getNeighbors(i).forEach(function (n) { if (game.mines[n]) cnt++; });
        game.counts[i] = cnt;
      }
    }
    game.minesPlaced = true;
    game.startedAt = Date.now();
    game.deadline = game.startedAt + TIME_LIMIT_SEC * 1000;
    startTimer();
  }

  function revealCell(startIdx) {
    if (!game || game.status !== 'playing') return;
    if (game.flagged[startIdx]) return;

    if (!game.minesPlaced) {
      placeMines(startIdx);
    }

    if (game.revealed[startIdx]) {
      // Chord: if surrounding flag count matches number, reveal unflagged neighbors
      const num = game.counts[startIdx];
      if (num > 0) {
        const neighbors = getNeighbors(startIdx);
        let flagCnt = 0;
        neighbors.forEach(function (n) { if (game.flagged[n]) flagCnt++; });
        if (flagCnt === num) {
          neighbors.forEach(function (n) {
            if (!game.revealed[n] && !game.flagged[n] && game.status === 'playing') {
              revealSingleBFS(n);
            }
          });
        }
      }
      return;
    }

    revealSingleBFS(startIdx);
  }

  function revealSingleBFS(startIdx) {
    if (game.mines[startIdx]) {
      game.revealed[startIdx] = true;
      game.detonatedIdx = startIdx;
      game.lostReason = 'mine';
      finishGame('lost');
      return;
    }

    const queue = [startIdx];
    while (queue.length && game.status === 'playing') {
      const idx = queue.shift();
      if (game.revealed[idx] || game.flagged[idx]) continue;
      game.revealed[idx] = true;
      game.revealedCount++;

      if (game.counts[idx] === 0) {
        getNeighbors(idx).forEach(function (n) {
          if (!game.revealed[n] && !game.flagged[n] && !game.mines[n]) {
            queue.push(n);
          }
        });
      }
    }

    if (game.revealedCount >= TOTAL_CELLS - game.mineCount) {
      for (let i = 0; i < TOTAL_CELLS; i++) {
        if (game.mines[i]) game.flagged[i] = true;
      }
      game.flagCount = game.mineCount;
      finishGame('won');
    } else if (window.TeahouseAudio && typeof window.TeahouseAudio.playSfx === 'function') {
      window.TeahouseAudio.playSfx('pop');
    }
  }

  function toggleFlag(idx) {
    if (!game || game.status !== 'playing') return;
    if (game.revealed[idx]) return;
    game.flagged[idx] = !game.flagged[idx];
    game.flagCount += game.flagged[idx] ? 1 : -1;
  }

  function finishGame(outcome) {
    if (!game || game.status !== 'playing') return;
    game.status = outcome;
    game.elapsedSec = game.startedAt ? Math.min(TIME_LIMIT_SEC, Math.floor((Date.now() - game.startedAt) / 1000)) : 0;
    stopTimer();
    detachContextListener();

    if (window.TeahouseAudio && typeof window.TeahouseAudio.playSfx === 'function') {
      window.TeahouseAudio.playSfx(outcome === 'won' ? 'success' : 'error');
    }

    const dish = state.menu.find(function (d) { return d.id === game.dishId; });
    if (outcome === 'won' && dish) {
      dish.unlocked = true;
      dish.enabled = true;
      addLog('踩地雷試煉成功（20×20，耗時 ' + formatMMSS(game.elapsedSec) + '）！解鎖「' + formatRestRankLabel(dish.rank) + '」菜譜「' + dish.name + '」！');
      if (typeof callbacks.onUpdate === 'function') callbacks.onUpdate();
    }
    renderModal();
  }

  function startTimer() {
    stopTimer();
    timerInterval = window.setInterval(function () {
      if (!game || game.status !== 'playing' || !game.deadline) {
        stopTimer();
        return;
      }
      const remSec = Math.max(0, Math.ceil((game.deadline - Date.now()) / 1000));
      const el = document.getElementById('ms-timer-val');
      if (el) el.textContent = formatMMSS(remSec);
      const wrap = document.getElementById('ms-timer-wrap');
      if (wrap) wrap.classList.toggle('urgent', remSec <= 60);
      if (remSec <= 0) {
        game.lostReason = 'timeout';
        finishGame('lost');
      }
    }, 500);
  }

  function stopTimer() {
    if (timerInterval) {
      window.clearInterval(timerInterval);
      timerInterval = null;
    }
  }

  function handleContextMenu(e) {
    if (!game || game.status !== 'playing') return;
    const cell = e.target.closest('[data-action="ms-cell"]');
    if (!cell) return;
    e.preventDefault();
    toggleFlag(Number(cell.getAttribute('data-cell')));
    renderModal();
  }

  function attachContextListener() {
    const body = document.getElementById('modal-body');
    if (body && !contextListenerAttached) {
      body.addEventListener('contextmenu', handleContextMenu);
      contextListenerAttached = true;
    }
  }

  function detachContextListener() {
    const body = document.getElementById('modal-body');
    if (body && contextListenerAttached) {
      body.removeEventListener('contextmenu', handleContextMenu);
      contextListenerAttached = false;
    }
  }

  function renderModal() {
    if (!game) return;
    const titleEl = document.getElementById('modal-title');
    const body = document.getElementById('modal-body');
    if (!titleEl || !body) return;

    const dish = state.menu.find(function (d) { return d.id === game.dishId; });
    const dishName = dish ? dish.name : '菜譜';
    const dishRank = (dish && dish.rank) || 'F';
    const safeTotal = TOTAL_CELLS - game.mineCount;
    const remMines = game.mineCount - game.flagCount;
    const elapsed = game.status === 'playing'
      ? (game.startedAt ? Math.floor((Date.now() - game.startedAt) / 1000) : 0)
      : game.elapsedSec;
    const remSec = game.status === 'playing'
      ? (game.deadline ? Math.max(0, Math.ceil((game.deadline - Date.now()) / 1000)) : TIME_LIMIT_SEC)
      : Math.max(0, TIME_LIMIT_SEC - game.elapsedSec);
    const isPlaying = game.status === 'playing';

    titleEl.textContent = '廚藝試煉 — 20×20 踩地雷解鎖「' + dishName + '」';

    let resultHtml = '';
    if (game.status === 'won') {
      resultHtml =
        '<div class="ms-result-box win">' +
          '<strong>試煉成功！耗時 ' + formatMMSS(elapsed) + '，已解鎖 ' + escapeHtml(formatRestRankLabel(dishRank)) + '菜譜「' + escapeHtml(dishName) + '」</strong>' +
          '<div>菜品已加入招牌菜譜並開始供應。</div>' +
          '<button type="button" class="btn btn-jade btn-sm" data-action="ms-back">返回菜譜查看</button>' +
        '</div>';
    } else if (game.status === 'lost') {
      const loseTitle = game.lostReason === 'timeout'
        ? '超過 10 分鐘限時，挑戰失敗！（已挖開 ' + game.revealedCount + ' / ' + safeTotal + ' 格）'
        : '踩到地雷，挑戰失敗！（已挖開 ' + game.revealedCount + ' / ' + safeTotal + ' 格）';
      resultHtml =
        '<div class="ms-result-box lose">' +
          '<strong>' + loseTitle + '</strong>' +
          '<div class="overview-quick-links">' +
            '<button type="button" class="btn btn-sm" data-action="ms-retry">再試一次</button>' +
            '<button type="button" class="btn btn-wood btn-sm" data-action="ms-back">返回菜譜</button>' +
          '</div>' +
        '</div>';
    }

    let cellsHtml = '';
    for (let i = 0; i < TOTAL_CELLS; i++) {
      const isRev = game.revealed[i];
      const isFlag = game.flagged[i];
      const isMine = game.mines[i];
      const classes = ['ms-cell'];
      let label = '';

      if (isRev) {
        if (isMine) {
          classes.push('revealed', 'mine');
          if (i === game.detonatedIdx) classes.push('detonated');
          label = '💣';
        } else {
          classes.push('revealed');
          const c = game.counts[i];
          if (c > 0) {
            classes.push('ms-n' + c);
            label = String(c);
          }
        }
      } else if (game.status === 'lost' && isMine) {
        classes.push('revealed', 'mine');
        label = isFlag ? '🚩' : '💣';
      } else if (isFlag) {
        classes.push('hidden', 'flagged');
        label = '🚩';
      } else {
        classes.push('hidden');
      }

      cellsHtml +=
        '<button type="button" class="' + classes.join(' ') + '" data-action="ms-cell" data-cell="' + i + '"' + (isPlaying ? '' : ' disabled') + '>' +
          label +
        '</button>';
    }

    body.innerHTML =
      resultHtml +
      '<div class="ms-header">' +
        '<div class="ms-stats">' +
          '<span class="inline-art-row">' + (window.TeahouseAssets ? window.TeahouseAssets.renderIconHtml({ src: window.TeahouseAssets.getSystemArt('minesweeper'), alt: '', fallbackText: '', className: 'inline-art-icon md', lazy: false }) : '') + '<span class="rank-badge rank-' + escapeHtml(dishRank) + ' rank-badge-sm">' + escapeHtml(formatRestRankLabel(dishRank)) + '</span> <strong>' + escapeHtml(dishName) + '</strong></span>' +
          '<span>💣 剩餘 <strong>' + remMines + '</strong></span>' +
          '<span>已挖 <strong>' + game.revealedCount + ' / ' + safeTotal + '</strong></span>' +
          '<span class="sudoku-timer' + (remSec <= 60 ? ' urgent' : '') + '" id="ms-timer-wrap">剩餘 <b id="ms-timer-val">' + formatMMSS(remSec) + '</b></span>' +
        '</div>' +
        '<button type="button" class="btn btn-sm ' + (game.flagMode ? '' : 'btn-jade') + '" data-action="ms-toggle-flag"' + (isPlaying ? '' : ' disabled') + '>' +
          (game.flagMode ? '🚩 目前：插旗模式' : '⛏ 目前：挖開模式') +
        '</button>' +
      '</div>' +
      '<div style="font-size:11px;color:var(--ink-muted);text-align:center;">限時 10 分鐘（首擊開始計時且必安全） ｜ 右鍵或切換模式插旗 ｜ 點擊已揭露且旗數相符的數字格可快速展開周圍</div>' +
      '<div class="ms-board" role="grid" aria-label="20x20 踩地雷棋盤">' + cellsHtml + '</div>' +
      '<div class="ms-controls">' +
        '<button type="button" class="btn btn-wood btn-sm" data-action="ms-retry"' + (game.status === 'won' ? ' disabled' : '') + '>重新開局</button>' +
        '<button type="button" class="btn btn-wood btn-sm" data-action="ms-back">' + (game.status === 'won' ? '返回菜譜' : '放棄返回菜譜') + '</button>' +
      '</div>';
  }

  function start(dishId, options) {
    callbacks = options || {};
    stopTimer();

    const dish = state.menu.find(function (d) { return d.id === dishId; });
    const rank = (dish && dish.rank) || 'F';
    const mineCount = RANK_MINES[rank] || 40;

    game = {
      dishId: dishId,
      mineCount: mineCount,
      mines: new Array(TOTAL_CELLS).fill(false),
      counts: new Array(TOTAL_CELLS).fill(0),
      revealed: new Array(TOTAL_CELLS).fill(false),
      flagged: new Array(TOTAL_CELLS).fill(false),
      minesPlaced: false,
      revealedCount: 0,
      flagCount: 0,
      flagMode: false,
      detonatedIdx: -1,
      lostReason: '',
      startedAt: 0,
      deadline: 0,
      elapsedSec: 0,
      status: 'playing'
    };

    attachContextListener();
    document.getElementById('modal-backdrop').classList.add('active');
    renderModal();
  }

  function handleAction(action, btn) {
    if (action === 'ms-cell') {
      if (!game || game.status !== 'playing') return;
      const idx = Number(btn.getAttribute('data-cell'));
      if (game.flagMode) {
        toggleFlag(idx);
      } else {
        revealCell(idx);
      }
      renderModal();
    } else if (action === 'ms-toggle-flag') {
      if (!game || game.status !== 'playing') return;
      game.flagMode = !game.flagMode;
      renderModal();
    } else if (action === 'ms-retry') {
      if (!game) return;
      start(game.dishId, callbacks);
    } else if (action === 'ms-back') {
      const cb = callbacks.onBack;
      cleanup();
      if (typeof cb === 'function') cb();
    }
  }

  function isActive() {
    return Boolean(game);
  }

  function cleanup() {
    stopTimer();
    detachContextListener();
    game = null;
  }

  window.TeahouseMinesweeper = {
    start: start,
    handleAction: handleAction,
    isActive: isActive,
    cleanup: cleanup
  };
})();
