(function () {
  'use strict';

  const TS = window.TeahouseState;
  const RANKS = TS.RANKS;
  const CLASS_SCORE_CAP = TS.CLASS_SCORE_CAP;
  const NEWSPAPER_AD_PER_RANK = TS.NEWSPAPER_AD_PER_RANK || 5;
  const state = TS.state;
  const formatRankLabel = TS.formatRankLabel || function (r) { return String(r || ''); };
  const formatRestRankLabel = TS.formatRestRankLabel || formatRankLabel;
  const formatNum = TS.formatNum;
  const addLog = TS.addLog;

  const COLS = 15;
  const ROWS = 15;
  const CELL_PX = 28;
  const PLAYER_SPEED = 4.6; // tiles/sec
  const GHOST_SPEED = 3.2; // tiles/sec
  const FRIGHT_SPEED = 2.0; // tiles/sec
  const FRIGHT_DURATION = 6.0; // seconds

  // Exactly 15 rows x 15 cols — Row 7 has warp tunnel on col 0 <-> col 14; Ghost house exits upward through Row 6 cols 6..8
  const MAZE_TEMPLATE = [
    '###############',
    '#o.....#.....o#',
    '#.##.#.#.#.##.#',
    '#.............#',
    '#.##.#.#.#.##.#',
    '#....#...#....#',
    '####.#   #.####',
    '.....#GGG#.....',
    '####.#####.####',
    '#....#...#....#',
    '#.##.#.#.#.##.#',
    '#......P......#',
    '#.##.#.#.#.##.#',
    '#o.....#.....o#',
    '###############'
  ];

  const DIRS = {
    up:    { dx: 0, dy: -1, angle: -Math.PI / 2 },
    down:  { dx: 0, dy: 1,  angle: Math.PI / 2 },
    left:  { dx: -1, dy: 0, angle: Math.PI },
    right: { dx: 1, dy: 0,  angle: 0 }
  };
  const DIR_KEYS = ['up', 'down', 'left', 'right'];

  const GHOST_DEFS = [
    { name: '紅燈鬼', color: '#B83227', mode: 'chase',  col: 6, row: 7, exitDelay: 0.4 },
    { name: '翡翠鬼', color: '#2E6F5E', mode: 'ahead',  col: 7, row: 7, exitDelay: 2.0 },
    { name: '紫煙鬼', color: '#7c3aed', mode: 'patrol', col: 8, row: 7, exitDelay: 3.6 }
  ];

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

  // ── Newspaper Ad Stats & Persistence ──
  function ensureNewspaperAds() {
    if (!state.newspaperAds || typeof state.newspaperAds !== 'object') {
      state.newspaperAds = { usesByRank: {}, totalAds: 0 };
    }
    if (!state.newspaperAds.usesByRank || typeof state.newspaperAds.usesByRank !== 'object') {
      state.newspaperAds.usesByRank = {};
    }
    state.newspaperAds.totalAds = Math.max(0, Math.floor(Number(state.newspaperAds.totalAds) || 0));
    return state.newspaperAds;
  }

  function getAdStats() {
    const na = ensureNewspaperAds();
    const rankIdx = Math.max(0, RANKS.indexOf(state.restClass));
    const usedThisRank = Math.max(0, Math.min(NEWSPAPER_AD_PER_RANK, Math.floor(Number(na.usesByRank[state.restClass]) || 0)));
    return {
      usedThisRank: usedThisRank,
      maxPerRank: NEWSPAPER_AD_PER_RANK,
      remainingThisRank: Math.max(0, NEWSPAPER_AD_PER_RANK - usedThisRank),
      totalAds: na.totalAds,
      scoreReward: 12 + rankIdx * 2,
      moneyReward: 180 + rankIdx * 60
    };
  }

  // ── Maze Helpers ──
  function isWall(c, r) {
    if (r < 0 || r >= ROWS) return true;
    if (c < 0 || c >= COLS) {
      return r !== 7; // Row 7 side warp tunnel
    }
    return MAZE_TEMPLATE[r][c] === '#';
  }

  function isGhostHouseTile(c, r) {
    return r === 7 && c >= 6 && c <= 8;
  }

  function canPlayerEnter(c, r) {
    return !isWall(c, r) && !isGhostHouseTile(c, r);
  }

  function canGhostEnter(c, r) {
    return !isWall(c, r);
  }

  function wrapCol(c) {
    if (c < 0) return COLS - 1;
    if (c >= COLS) return 0;
    return c;
  }

  function oppositeDir(dir) {
    if (dir === 'up') return 'down';
    if (dir === 'down') return 'up';
    if (dir === 'left') return 'right';
    return 'left';
  }

  function createGameState() {
    const pellets = [];
    let pelletTotal = 0;
    let playerCol = 7;
    let playerRow = 11;

    for (let r = 0; r < ROWS; r++) {
      const row = [];
      for (let c = 0; c < COLS; c++) {
        const ch = MAZE_TEMPLATE[r][c];
        if (ch === '.') {
          row.push(1);
          pelletTotal++;
        } else if (ch === 'o') {
          row.push(2);
          pelletTotal++;
        } else {
          row.push(0);
          if (ch === 'P') {
            playerCol = c;
            playerRow = r;
          }
        }
      }
      pellets.push(row);
    }

    const ghosts = GHOST_DEFS.map(function (def) {
      return {
        name: def.name,
        color: def.color,
        mode: def.mode,
        x: def.col,
        y: def.row,
        dir: 'up',
        homeCol: def.col,
        homeRow: def.row,
        exitDelay: def.exitDelay,
        inHouse: true,
        lastTileKey: ''
      };
    });

    return {
      pellets: pellets,
      pelletsLeft: pelletTotal,
      pelletTotal: pelletTotal,
      player: {
        x: playerCol,
        y: playerRow,
        startCol: playerCol,
        startRow: playerRow,
        dir: 'left',
        nextDir: 'left',
        mouth: 0
      },
      ghosts: ghosts,
      score: 0,
      lives: 3,
      frightTimer: 0,
      graceTimer: 0.6,
      elapsedSec: 0,
      status: 'playing',
      rewardScore: 0,
      rewardMoney: 0
    };
  }

  function resetPositionsAfterHit() {
    game.player.x = game.player.startCol;
    game.player.y = game.player.startRow;
    game.player.dir = 'left';
    game.player.nextDir = 'left';
    game.frightTimer = 0;
    game.graceTimer = 1.2;

    game.ghosts.forEach(function (g, idx) {
      g.x = g.homeCol;
      g.y = g.homeRow;
      g.dir = 'up';
      g.inHouse = true;
      g.exitDelay = 0.5 + idx * 1.1;
      g.lastTileKey = '';
    });
  }

  function moveEntityOnGrid(entity, speed, dt, canEnterFn, isPlayer) {
    let step = speed * dt;
    while (step > 0.0001) {
      const cx = Math.round(entity.x);
      const cy = Math.round(entity.y);
      const atCenter = Math.abs(entity.x - cx) < 0.08 && Math.abs(entity.y - cy) < 0.08;

      if (atCenter && isPlayer && entity.nextDir) {
        const nd = DIRS[entity.nextDir];
        const tc = wrapCol(cx + nd.dx);
        const tr = cy + nd.dy;
        if (canEnterFn(tc, tr)) {
          entity.dir = entity.nextDir;
          if (nd.dx !== 0) entity.y = cy;
          if (nd.dy !== 0) entity.x = cx;
        }
      }

      const d = DIRS[entity.dir] || DIRS.left;
      const moveAmt = Math.min(step, 0.25);
      const nx = entity.x + d.dx * moveAmt;
      const ny = entity.y + d.dy * moveAmt;

      // Warp tunnel horizontally on Row 7
      if (cy === 7 && (nx < -0.45 || nx > COLS - 0.55)) {
        entity.x = nx < -0.45 ? COLS - 0.55 : -0.45;
        entity.y = 7;
        step -= moveAmt;
        continue;
      }

      // Check collision ahead when leaving center toward next tile
      if (d.dx !== 0) {
        const aheadCol = wrapCol(Math.floor(nx + (d.dx > 0 ? 0.5 : 0.49)) + (d.dx > 0 ? 1 : -1) * 0);
        const checkCol = wrapCol(d.dx > 0 ? Math.ceil(nx + 0.01) : Math.floor(nx - 0.01));
        if (Math.abs(nx - cx) > 0.01 && !canEnterFn(checkCol, cy)) {
          entity.x = cx;
          entity.y = cy;
          break;
        }
        entity.x = nx;
        entity.y = cy;
        void aheadCol;
      } else {
        const checkRow = d.dy > 0 ? Math.ceil(ny + 0.01) : Math.floor(ny - 0.01);
        if (Math.abs(ny - cy) > 0.01 && !canEnterFn(cx, checkRow)) {
          entity.x = cx;
          entity.y = cy;
          break;
        }
        entity.y = ny;
        entity.x = cx;
      }
      step -= moveAmt;
    }
  }

  function chooseGhostDirection(g) {
    const cx = wrapCol(Math.round(g.x));
    const cy = Math.round(g.y);
    const tileKey = cx + ',' + cy;
    if (g.lastTileKey === tileKey) return;

    // Exit ghost house smoothly through Row 6 cols 6..8 -> Row 5 col 7
    if (g.inHouse) {
      if (cy === 7 && cx !== 7) {
        g.dir = cx < 7 ? 'right' : 'left';
        g.lastTileKey = tileKey;
        return;
      }
      if (cy > 5) {
        g.dir = 'up';
        g.lastTileKey = tileKey;
        return;
      }
      g.inHouse = false;
      g.dir = Math.random() < 0.5 ? 'left' : 'right';
      g.lastTileKey = tileKey;
      return;
    }

    const opp = oppositeDir(g.dir);
    let options = DIR_KEYS.filter(function (dk) {
      const d = DIRS[dk];
      const nc = wrapCol(cx + d.dx);
      const nr = cy + d.dy;
      return canGhostEnter(nc, nr) && !isGhostHouseTile(nc, nr);
    });
    if (options.length > 1) {
      const noRev = options.filter(function (dk) { return dk !== opp; });
      if (noRev.length) options = noRev;
    }
    if (!options.length) return;

    if (game.frightTimer > 0) {
      g.dir = options[Math.floor(Math.random() * options.length)];
      g.lastTileKey = tileKey;
      return;
    }

    let targetX = game.player.x;
    let targetY = game.player.y;
    if (g.mode === 'ahead') {
      const pd = DIRS[game.player.dir] || DIRS.left;
      targetX = Math.max(1, Math.min(COLS - 2, game.player.x + pd.dx * 3));
      targetY = Math.max(1, Math.min(ROWS - 2, game.player.y + pd.dy * 3));
    } else if (g.mode === 'patrol' && Math.random() < 0.45) {
      g.dir = options[Math.floor(Math.random() * options.length)];
      g.lastTileKey = tileKey;
      return;
    }

    let bestDir = options[0];
    let bestDist = Infinity;
    options.forEach(function (dk) {
      const d = DIRS[dk];
      const nc = wrapCol(cx + d.dx);
      const nr = cy + d.dy;
      const dist = Math.hypot(targetX - nc, targetY - nr);
      if (dist < bestDist) {
        bestDist = dist;
        bestDir = dk;
      }
    });
    g.dir = bestDir;
    g.lastTileKey = tileKey;
  }

  function updateSimulation(dt) {
    if (!game || game.status !== 'playing') return;
    game.elapsedSec += dt;
    if (game.graceTimer > 0) game.graceTimer = Math.max(0, game.graceTimer - dt);
    if (game.frightTimer > 0) game.frightTimer = Math.max(0, game.frightTimer - dt);

    const p = game.player;
    p.mouth = (p.mouth + dt * 9) % (Math.PI * 2);
    moveEntityOnGrid(p, PLAYER_SPEED, dt, canPlayerEnter, true);

    // Eat pellet at player tile
    const pc = wrapCol(Math.round(p.x));
    const pr = Math.round(p.y);
    if (pr >= 0 && pr < ROWS && pc >= 0 && pc < COLS) {
      const cell = game.pellets[pr][pc];
      if (cell > 0) {
        game.pellets[pr][pc] = 0;
        game.pelletsLeft -= 1;
        if (cell === 2) {
          game.score += 50;
          game.frightTimer = FRIGHT_DURATION;
          if (window.TeahouseAudio && typeof window.TeahouseAudio.playSfx === 'function') {
            window.TeahouseAudio.playSfx('pop');
          }
        } else {
          game.score += 10;
        }
        if (game.pelletsLeft <= 0) {
          finishGame('won');
          return;
        }
      }
    }

    // Ghosts
    const gSpeed = game.frightTimer > 0 ? FRIGHT_SPEED : GHOST_SPEED;
    for (let i = 0; i < game.ghosts.length; i++) {
      const g = game.ghosts[i];
      if (g.exitDelay > 0) {
        g.exitDelay = Math.max(0, g.exitDelay - dt);
        continue;
      }
      const gx = Math.round(g.x);
      const gy = Math.round(g.y);
      if (Math.abs(g.x - gx) < 0.1 && Math.abs(g.y - gy) < 0.1) {
        chooseGhostDirection(g);
      }
      moveEntityOnGrid(g, gSpeed, dt, canGhostEnter, false);

      // Collision check with player
      if (Math.hypot(g.x - p.x, g.y - p.y) < 0.56) {
        if (game.frightTimer > 0) {
          game.score += 200;
          if (window.TeahouseAudio && typeof window.TeahouseAudio.playSfx === 'function') {
            window.TeahouseAudio.playSfx('pop');
          }
          g.x = g.homeCol;
          g.y = g.homeRow;
          g.dir = 'up';
          g.inHouse = true;
          g.exitDelay = 2.0;
          g.lastTileKey = '';
        } else if (game.graceTimer <= 0) {
          game.lives -= 1;
          if (game.lives <= 0) {
            finishGame('lost');
            return;
          }
          resetPositionsAfterHit();
          return;
        }
      }
    }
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
      const na = ensureNewspaperAds();
      const adStats = getAdStats();
      na.usesByRank[state.restClass] = Math.min(NEWSPAPER_AD_PER_RANK, adStats.usedThisRank + 1);
      na.totalAds += 1;

      const cap = CLASS_SCORE_CAP[state.restClass] || 100;
      const prevScore = state.score;
      state.score = Math.min(cap, state.score + adStats.scoreReward);
      const actualScoreGain = state.score - prevScore;
      state.money += adStats.moneyReward;
      state.monthlyRevenue = (Number(state.monthlyRevenue) || 0) + adStats.moneyReward;

      game.rewardScore = actualScoreGain;
      game.rewardMoney = adStats.moneyReward;

      addLog('報紙頭版招貼刊登成功（吃豆小精靈通關）！評分 +' + adStats.scoreReward + '，銅錢 +' + formatNum(adStats.moneyReward) + ' 文（' + formatRestRankLabel(state.restClass) + '已登 ' + na.usesByRank[state.restClass] + '/' + NEWSPAPER_AD_PER_RANK + ' 次）。');
      if (typeof callbacks.onUpdate === 'function') callbacks.onUpdate();
    }
    renderModal();
    renderCanvas();
  }

  // ── Canvas Rendering ──
  function renderCanvas() {
    if (!game) return;
    const canvas = document.getElementById('pacman-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#24130b';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw walls & pellets
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const x = c * CELL_PX;
        const y = r * CELL_PX;
        const ch = MAZE_TEMPLATE[r][c];
        if (ch === '#') {
          ctx.fillStyle = '#5C3422';
          ctx.fillRect(x + 1, y + 1, CELL_PX - 2, CELL_PX - 2);
          ctx.strokeStyle = '#C9A462';
          ctx.lineWidth = 1.2;
          ctx.strokeRect(x + 2, y + 2, CELL_PX - 4, CELL_PX - 4);
        } else if (ch === 'G') {
          ctx.fillStyle = 'rgba(217, 167, 74, 0.14)';
          ctx.fillRect(x, y, CELL_PX, CELL_PX);
        }

        const pVal = game.pellets[r][c];
        if (pVal === 1) {
          ctx.fillStyle = '#F6EBD4';
          ctx.beginPath();
          ctx.arc(x + CELL_PX / 2, y + CELL_PX / 2, 3, 0, Math.PI * 2);
          ctx.fill();
        } else if (pVal === 2) {
          const pulse = 5.5 + Math.sin(game.elapsedSec * 7) * 1.4;
          ctx.fillStyle = '#F0CA72';
          ctx.beginPath();
          ctx.arc(x + CELL_PX / 2, y + CELL_PX / 2, pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#B83227';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
      }
    }

    // Draw ghosts
    game.ghosts.forEach(function (g) {
      const gx = g.x * CELL_PX + CELL_PX / 2;
      const gy = g.y * CELL_PX + CELL_PX / 2;
      const frightened = game.frightTimer > 0;
      const flash = frightened && game.frightTimer < 1.8 && Math.floor(game.elapsedSec * 8) % 2 === 0;
      ctx.fillStyle = frightened ? (flash ? '#F6EBD4' : '#2563eb') : g.color;
      ctx.beginPath();
      ctx.arc(gx, gy - 2, 9.5, Math.PI, 0, false);
      ctx.lineTo(gx + 9.5, gy + 8.5);
      ctx.lineTo(gx + 5, gy + 5.5);
      ctx.lineTo(gx, gy + 8.5);
      ctx.lineTo(gx - 5, gy + 5.5);
      ctx.lineTo(gx - 9.5, gy + 8.5);
      ctx.closePath();
      ctx.fill();

      // Eyes
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(gx - 3.5, gy - 2.5, 2.3, 0, Math.PI * 2);
      ctx.arc(gx + 3.5, gy - 2.5, 2.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = frightened ? '#1e1b4b' : '#111827';
      ctx.beginPath();
      ctx.arc(gx - 3.2, gy - 2.5, 1.1, 0, Math.PI * 2);
      ctx.arc(gx + 3.8, gy - 2.5, 1.1, 0, Math.PI * 2);
      ctx.fill();
    });

    // Draw Pac-Man
    const p = game.player;
    if (game.graceTimer <= 0 || Math.floor(game.elapsedSec * 12) % 2 === 0) {
      const px = p.x * CELL_PX + CELL_PX / 2;
      const py = p.y * CELL_PX + CELL_PX / 2;
      const d = DIRS[p.dir] || DIRS.left;
      const mouthOpen = 0.08 + Math.abs(Math.sin(p.mouth)) * 0.32;
      ctx.fillStyle = '#F0CA72';
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.arc(px, py, 10.5, d.angle + mouthOpen, d.angle + Math.PI * 2 - mouthOpen);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#8a641d';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
  }

  function updateSidebarStats() {
    if (!game) return;
    const scoreEl = document.getElementById('pacman-score-val');
    if (scoreEl) scoreEl.textContent = String(game.score);
    const leftEl = document.getElementById('pacman-pellets-val');
    if (leftEl) leftEl.textContent = String(game.pelletsLeft);
    const livesEl = document.getElementById('pacman-lives-val');
    if (livesEl) livesEl.textContent = '♥'.repeat(Math.max(0, game.lives)) || '0';
    const frightEl = document.getElementById('pacman-fright-val');
    if (frightEl) {
      frightEl.textContent = game.frightTimer > 0 ? ('鎮魔中 ' + game.frightTimer.toFixed(1) + 's') : '正常';
    }
  }

  function tick(ts) {
    if (!game || game.status !== 'playing') return;
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000));
    lastTs = ts;

    updateSimulation(dt);
    renderCanvas();
    updateSidebarStats();
    if (game && game.status === 'playing') {
      rafId = window.requestAnimationFrame(tick);
    }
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
    if (k === 'ArrowUp' || k === 'w' || k === 'W') {
      e.preventDefault();
      game.player.nextDir = 'up';
    } else if (k === 'ArrowDown' || k === 's' || k === 'S') {
      e.preventDefault();
      game.player.nextDir = 'down';
    } else if (k === 'ArrowLeft' || k === 'a' || k === 'A') {
      e.preventDefault();
      game.player.nextDir = 'left';
    } else if (k === 'ArrowRight' || k === 'd' || k === 'D') {
      e.preventDefault();
      game.player.nextDir = 'right';
    }
  }

  function renderModal() {
    if (!game) return;
    const titleEl = document.getElementById('modal-title');
    const body = document.getElementById('modal-body');
    if (!titleEl || !body) return;

    const adStats = getAdStats();
    const canRetry = adStats.remainingThisRank > 0;
    const isPlaying = game.status === 'playing';
    titleEl.textContent = '茶樓風雲報 — 吃豆小精靈頭版招貼';

    let resultHtml = '';
    if (game.status === 'won') {
      resultHtml =
        '<div class="pacman-result-box win">' +
          '<strong>刊登成功！茶樓頭版招貼轟動全城</strong>' +
          '<div>獲得評分 <b>+' + adStats.scoreReward + '</b>、銅錢 <b>+' + formatNum(game.rewardMoney) + ' 文</b> ｜ 本級剩餘招貼次數：<b>' + adStats.remainingThisRank + ' / ' + adStats.maxPerRank + '</b></div>' +
          '<button type="button" class="btn btn-jade btn-sm" data-action="pacman-back">返回報紙</button>' +
        '</div>';
    } else if (game.status === 'lost') {
      resultHtml =
        '<div class="pacman-result-box lose">' +
          '<strong>招貼宣傳失敗！（未扣除本級招貼次數，剩餘 ' + adStats.remainingThisRank + '/' + adStats.maxPerRank + ' 次）</strong>' +
          '<div class="overview-quick-links">' +
            '<button type="button" class="btn btn-sm" data-action="pacman-retry">再試一次</button>' +
            '<button type="button" class="btn btn-wood btn-sm" data-action="pacman-back">返回報紙</button>' +
          '</div>' +
        '</div>';
    }

    body.innerHTML =
      resultHtml +
      '<div class="pacman-layout">' +
        '<div class="pacman-canvas-wrap">' +
          '<canvas id="pacman-canvas" width="' + (COLS * CELL_PX) + '" height="' + (ROWS * CELL_PX) + '"></canvas>' +
        '</div>' +
        '<div class="pacman-sidebar">' +
          '<div class="tetris-stat-card">' +
            '<div class="tetris-stat-label inline-art-row">' + (window.TeahouseAssets ? window.TeahouseAssets.renderIconHtml({ src: window.TeahouseAssets.getSystemArt('pacman'), alt: '', fallbackText: '', className: 'inline-art-icon md', lazy: false }) : '') + '頭版招貼目標</div>' +
            '<div style="font-size:12px;font-weight:800;margin-top:3px;">吃光所有茶豆即可刊登！成功：評分 <b>+' + adStats.scoreReward + '</b>、銅錢 <b>+' + formatNum(adStats.moneyReward) + '</b></div>' +
            '<div style="font-size:11px;color:var(--ink-muted);margin-top:2px;">「' + escapeHtml(formatRestRankLabel(state.restClass)) + '」剩餘：<strong>' + adStats.remainingThisRank + ' / ' + adStats.maxPerRank + ' 次</strong></div>' +
          '</div>' +
          '<div class="tetris-stat-card">' +
            '<div class="tetris-stat-label">得分 / 剩餘茶豆</div>' +
            '<div style="font-size:18px;font-weight:900;margin-top:2px;"><span id="pacman-score-val">' + game.score + '</span> 分 ｜ 剩 <span id="pacman-pellets-val">' + game.pelletsLeft + '</span> 豆</div>' +
          '</div>' +
          '<div class="tetris-stat-card">' +
            '<div class="tetris-stat-label">生命 / 狀態</div>' +
            '<div style="font-size:16px;font-weight:900;color:var(--crimson);margin-top:2px;"><span id="pacman-lives-val">' + ('♥'.repeat(Math.max(0, game.lives)) || '0') + '</span> <span id="pacman-fright-val" style="font-size:12px;color:var(--jade);margin-left:6px;">正常</span></div>' +
          '</div>' +
          '<div class="pacman-dpad">' +
            '<div class="pacman-dpad-row"><button type="button" class="btn btn-wood btn-sm" data-action="pacman-dir" data-dir="up"' + (isPlaying ? '' : ' disabled') + '>▲</button></div>' +
            '<div class="pacman-dpad-row">' +
              '<button type="button" class="btn btn-wood btn-sm" data-action="pacman-dir" data-dir="left"' + (isPlaying ? '' : ' disabled') + '>◀</button>' +
              '<button type="button" class="btn btn-wood btn-sm" data-action="pacman-dir" data-dir="down"' + (isPlaying ? '' : ' disabled') + '>▼</button>' +
              '<button type="button" class="btn btn-wood btn-sm" data-action="pacman-dir" data-dir="right"' + (isPlaying ? '' : ' disabled') + '>▶</button>' +
            '</div>' +
            '<div style="font-size:11px;color:var(--ink-muted);text-align:center;">方向鍵 / WASD 移動，大金豆可反吃小鬼</div>' +
          '</div>' +
          '<div class="overview-quick-links" style="justify-content:center;">' +
            '<button type="button" class="btn btn-wood btn-sm" data-action="pacman-retry"' + (canRetry ? '' : ' disabled title="本階頭版招貼次數已達上限，請晉升茶樓等級"') + '>' + (canRetry ? '重新開局' : '本階已達上限') + '</button>' +
            '<button type="button" class="btn btn-wood btn-sm" data-action="pacman-back">' + (game.status === 'won' ? '返回報紙' : '放棄返回報紙') + '</button>' +
          '</div>' +
        '</div>' +
      '</div>';

    renderCanvas();
  }

  function start(options) {
    if (getAdStats().remainingThisRank <= 0) return;
    callbacks = options || {};
    stopLoop();
    detachKeyListener();

    game = createGameState();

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
    if (action === 'pacman-dir') {
      if (!game || game.status !== 'playing') return;
      const dir = btn.getAttribute('data-dir');
      if (DIRS[dir]) game.player.nextDir = dir;
    } else if (action === 'pacman-retry') {
      if (!game) return;
      start(callbacks);
    } else if (action === 'pacman-back') {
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

  window.TeahousePacman = {
    start: start,
    handleAction: handleAction,
    getAdStats: getAdStats,
    isActive: isActive,
    cleanup: cleanup
  };
})();
