(function () {
  'use strict';

  const TS = window.TeahouseState;
  const RANKS = TS.RANKS;
  const CLASS_SCORE_CAP = TS.CLASS_SCORE_CAP;
  const CLASS_UPGRADE_COST = TS.CLASS_UPGRADE_COST;
  const CLASS_RENT = TS.CLASS_RENT;
  const CLASS_LIMITS = TS.CLASS_LIMITS;
  const DISH_MAX_LEVEL = TS.DISH_MAX_LEVEL;
  const SPICE_TETRIS_PER_RANK = TS.SPICE_TETRIS_PER_RANK || 2;
  const NEWSPAPER_AD_PER_RANK = TS.NEWSPAPER_AD_PER_RANK || 5;
  const BANK_LOANS_PER_RANK = TS.BANK_LOANS_PER_RANK || 2;
  const BANK_LOAN_TIERS = TS.BANK_LOAN_TIERS;
  const WEEK_DURATION_SEC = TS.WEEK_DURATION_SEC;
  const NEWSPAPER_STORIES = TS.NEWSPAPER_STORIES;
  const ING_KEYS = TS.ING_KEYS;
  const ING_LABELS = TS.ING_LABELS;
  const SPEED_MODES = TS.SPEED_MODES;
  const WATER_MARGIN_POOL = TS.WATER_MARGIN_POOL;
  const RED_CHAMBER_POOL = TS.RED_CHAMBER_POOL;
  const RANDOM_EVENTS = TS.RANDOM_EVENTS;
  const state = TS.state;
  const avgStats = TS.avgStats;
  const calcRank = TS.calcRank;
  const calcStaffSalary = TS.calcStaffSalary;
  const getClassLimits = TS.getClassLimits;
  const isDecorUnlocked = TS.isDecorUnlocked;
  const getDishIngredients = TS.getDishIngredients;
  const isDishRankReached = TS.isDishRankReached;
  const hasDishStock = TS.hasDishStock;
  const getDishMinStock = TS.getDishMinStock;
  const consumeDishStock = TS.consumeDishStock;
  const getDishUpgradeCost = TS.getDishUpgradeCost;
  const getDishUpgradeDelta = TS.getDishUpgradeDelta;
  const formatCurrency = TS.formatCurrency;
  const formatTierCost = TS.formatTierCost;
  const formatChineseMonth = TS.formatChineseMonth;
  const formatChineseDate = TS.formatChineseDate;
  const formatNum = TS.formatNum;
  const addLog = TS.addLog;
  const saveGame = TS.saveGame;
  const loadGame = TS.loadGame;
  const hasSaveGame = TS.hasSaveGame;
  const getSaveSummary = TS.getSaveSummary;
  const resetGame = TS.resetGame;

  let editingStaffKey = null;
  let modalNotice = null;
  let lastWeeklySummary = null;
  let upgradePromptShownForClass = null;
  let mapNotice = null;
  let confirmingRestart = false;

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

  function getSpeedMeta(speed) {
    for (let i = 0; i < SPEED_MODES.length; i++) {
      if (SPEED_MODES[i].value === speed) return SPEED_MODES[i];
    }
    return SPEED_MODES[0];
  }

  function cleanupMinigames() {
    if (window.TeahouseFarm && typeof window.TeahouseFarm.cleanup === 'function') {
      window.TeahouseFarm.cleanup();
    }
    if (window.TeahouseTetris && typeof window.TeahouseTetris.cleanup === 'function') {
      window.TeahouseTetris.cleanup();
    }
    if (window.TeahouseMinesweeper && typeof window.TeahouseMinesweeper.cleanup === 'function') {
      window.TeahouseMinesweeper.cleanup();
    }
    if (window.TeahousePacman && typeof window.TeahousePacman.cleanup === 'function') {
      window.TeahousePacman.cleanup();
    }
    if (window.TeahouseCasino && typeof window.TeahouseCasino.cleanup === 'function') {
      window.TeahouseCasino.cleanup();
    }
    if (window.TeahouseBank && typeof window.TeahouseBank.cleanup === 'function') {
      window.TeahouseBank.cleanup();
    }
  }

  // ── Top Bar & Split Bottom Dock Rendering ──
  function renderHUD() {
    document.getElementById('rest-name-display').textContent = state.restaurantName;
    document.getElementById('date-text').textContent = formatChineseDate(state.month, state.week);
    const progressPct = Math.min(100, Math.max(4, (Number(state.weekProgress) || 0) * 100));
    document.getElementById('week-progress-fill').style.width = progressPct.toFixed(1) + '%';

    document.getElementById('money-text').textContent = formatCurrency(state.money);
    const moneyPill = document.getElementById('money-pill');
    if (moneyPill) {
      moneyPill.title = '匯率：1 金 = 1,000 銀 ｜ 1 銀 = 1,000 銅 ｜ 總計 ' + formatNum(state.money) + ' 銅';
    }
    const cap = CLASS_SCORE_CAP[state.restClass] || 100;
    document.getElementById('rest-score-text').textContent = state.score + '/' + cap;

    const badge = document.getElementById('rest-rank-badge');
    badge.textContent = state.restClass;
    badge.className = 'rank-badge rank-' + state.restClass;

    const limits = getClassLimits(state.restClass);
    const classPill = document.getElementById('class-pill');
    const isUpgradeReady = RANKS.indexOf(state.restClass) < RANKS.length - 1 && state.score >= cap;
    if (classPill) {
      classPill.classList.toggle('upgrade-ready', isUpgradeReady);
      classPill.title = '目前 ' + state.restClass + ' 級：開放 ' + limits.tables + ' 桌｜上限 ' + limits.maxChefs + ' 廚 / ' + limits.maxWaiters + ' 堂｜單項庫容 ' + limits.maxStock + ' 份｜農田 ' + limits.farmSlots + ' 格（點擊查看晉升）';
    }

    const speedMeta = getSpeedMeta(state.speed);
    document.getElementById('speed-icon').textContent = speedMeta.icon;
    document.getElementById('speed-label').textContent = speedMeta.label;
    const speedBtn = document.getElementById('speed-btn');
    speedBtn.classList.toggle('is-active', state.speed === 2);

    const waitersBtn = document.querySelector('[data-modal="waiters"]');
    if (waitersBtn) waitersBtn.classList.toggle('has-alert', Boolean(state.activeEvent));

    const eventHudBtn = document.getElementById('event-hud-btn');
    if (eventHudBtn) {
      eventHudBtn.hidden = !state.activeEvent;
      if (state.activeEvent) {
        eventHudBtn.title = '突發事件：' + state.activeEvent.title + '（點擊立即處理）';
      }
    }

    const hasEmptyStock = ING_KEYS.some(function (k) { return (state.stock[k] || 0) <= 0; });
    const invBtn = document.querySelector('[data-modal="inventory"]');
    if (invBtn) invBtn.classList.toggle('has-alert', hasEmptyStock);

    const farmBtn = document.querySelector('[data-modal="farm"]');
    if (farmBtn && window.TeahouseFarm) {
      farmBtn.classList.toggle('has-alert', window.TeahouseFarm.getStats().pendingReady > 0);
    }

    // Dishes dock (left) — only unlocked dishes appear
    const dishDock = document.getElementById('dock-dishes');
    const unlockedDishes = state.menu.filter(function (d) { return d.unlocked; });
    dishDock.innerHTML = '<div class="dock-label" title="已解鎖 ' + unlockedDishes.length + '/' + state.menu.length + ' 道菜譜">招牌菜譜</div>';
    unlockedDishes.forEach(function (d) {
      const mult = state.trends.mult[d.cat] || 1;
      const stockCount = getDishMinStock(d);
      const lv = Math.max(1, Number(d.level) || 1);
      const dishRank = d.rank || 'F';
      const trendHtml = mult > 1.05
        ? '<span class="dish-trend up">▲</span>'
        : mult < 0.95
          ? '<span class="dish-trend down">▼</span>'
          : '';
      const el = document.createElement('div');
      const isOutOfStock = !hasDishStock(d);
      el.className = 'dish-card' + (d.enabled ? '' : ' off') + (isOutOfStock ? ' out-of-stock' : '');
      el.title = isOutOfStock ? '部分食材已用盡，廚師無法製作' : (d.enabled ? '點擊暫停供應' : '點擊恢復供應');
      el.innerHTML =
        '<div class="dish-stock-badge' + (stockCount <= 3 ? ' low' : '') + '">' +
        (isOutOfStock ? '缺料 0' : escapeHtml(dishRank) + '·可做 ' + stockCount) +
        '</div>' +
        '<div class="dish-name">' + escapeHtml(d.name) + '</div>' +
        '<div class="dish-sub"><span class="dish-lv-badge">Lv.' + lv + '</span> ' + d.price + '文 ' + trendHtml + '</div>';
      el.addEventListener('click', function () {
        d.enabled = !d.enabled;
        renderHUD();
        saveGame();
      });
      dishDock.appendChild(el);
    });

    // Staff dock (right)
    const staffDock = document.getElementById('dock-staff');
    const maxTotalStaff = limits.maxChefs + limits.maxWaiters;
    const curTotalStaff = state.chefs.length + state.waiters.length;
    staffDock.innerHTML = '<div class="dock-label" title="當值夥伴 ' + curTotalStaff + '/' + maxTotalStaff + '（' + state.restClass + '級上限）">當值夥伴</div>';
    state.chefs.concat(state.waiters).forEach(function (p) {
      const r = calcRank(p.stats);
      const isChef = p.role === 'chef';
      const orbIcon = isChef ? '🔥' : '🍵';
      const orbTitle = isChef ? '掌勺·護衛' : '奉茶·先鋒';
      const el = document.createElement('div');
      el.className = 'staff-card';
      el.innerHTML =
        '<div class="staff-avatar-wrap">' +
          '<div class="staff-avatar ' + escapeHtml(p.role) + '">' + escapeHtml(p.name.slice(0, 1)) + '</div>' +
          '<span class="staff-task-orb" title="' + orbTitle + '">' + orbIcon + '</span>' +
        '</div>' +
        '<div class="staff-name">' + escapeHtml(p.name) + '</div>' +
        '<div class="staff-role">' +
          (isChef ? '護衛·廚師' : '先鋒·跑堂') +
          ' <span class="rank-badge rank-' + escapeHtml(r) + ' rank-badge-sm">' + escapeHtml(r) + '</span>' +
        '</div>';
      staffDock.appendChild(el);
    });

    renderEventToast();
  }

  function renderEventToast() {
    const layer = document.getElementById('event-toast-layer');
    if (!layer) return;
    const startScreen = document.getElementById('start-screen');
    const startOpen = Boolean(startScreen && startScreen.classList.contains('active'));
    const modalOpen = document.getElementById('modal-backdrop').classList.contains('active');
    const mapOpen = document.getElementById('city-map-view').classList.contains('active');
    if (!state.activeEvent || startOpen || modalOpen || mapOpen) {
      layer.innerHTML = '';
      return;
    }
    layer.innerHTML =
      '<div class="event-toast">' +
        '<span class="event-toast-badge">突發事件</span>' +
        '<span>' + escapeHtml(state.activeEvent.title) + '</span>' +
        '<button type="button" class="btn btn-sm" data-action="open-active-event">立即處理</button>' +
      '</div>';
  }

  function cycleSpeed() {
    const order = [1, 2, 0];
    const idx = order.indexOf(state.speed);
    state.speed = order[(idx + 1) % order.length];
    renderHUD();
    saveGame();
  }

  // ── City Map ──
  function toggleCityMap() {
    const map = document.getElementById('city-map-view');
    const btn = document.getElementById('map-toggle-btn');
    const active = map.classList.toggle('active');
    btn.classList.toggle('is-active', active);
    const labelEl = btn.querySelector('.hud-icon-label');
    if (labelEl) labelEl.textContent = active ? '返回客棧' : '城鎮地圖';
    if (active) {
      renderCityMap();
    } else {
      mapNotice = null;
    }
    renderEventToast();
  }

  function renderCityMap() {
    const hub = document.getElementById('map-hub-badge');
    if (hub) hub.textContent = state.restaurantName;

    const suppliers = Object.values(state.suppliers);
    const unlockedCount = suppliers.filter(function (s) { return s.unlocked; }).length;
    const partyNames = state.chefs.slice(0, 2).map(function (c) { return c.name + '(護衛)'; })
      .concat(state.waiters.slice(0, 2).map(function (w) { return w.name + '(先鋒)'; }))
      .join('、');

    const summaryBar = document.getElementById('map-summary-bar');
    if (summaryBar) {
      summaryBar.innerHTML =
        '<span>供應商進度：<strong>' + unlockedCount + ' / ' + suppliers.length + '</strong> 已解鎖</span>' +
        '<span>出戰編隊：<strong>' + escapeHtml(partyNames || '無') + '</strong></span>' +
        (mapNotice ? '<span class="map-notice">' + escapeHtml(mapNotice) + '</span>' : '');
    }

    const mapLimits = getClassLimits(state.restClass);
    const maxStock = mapLimits.maxStock;
    const grid = document.getElementById('city-districts-grid');
    grid.innerHTML = '';
    suppliers.forEach(function (s) {
      const stockQty = state.stock[s.id] || 0;
      const room = Math.max(0, maxStock - stockQty);
      const orderQty = Math.min(s.qty, room);
      const mult = state.trends.mult[s.id] || 1;
      const trendBadge = mult >= 1.3 ? '▲熱賣' : mult > 1.05 ? '▲暢銷' : mult < 0.95 ? '▼偏冷' : '持平';
      const card = document.createElement('div');
      card.className = 'district-card' + (s.unlocked ? ' unlocked' : '');
      card.innerHTML =
        '<div class="district-top">' +
          '<div class="district-title"><span>' + escapeHtml(s.icon || '📍') + '</span><span>' + escapeHtml(s.district) + '</span></div>' +
          '<span class="rank-badge rank-' + escapeHtml(s.rank) + '">' + escapeHtml(s.rank) + '</span>' +
        '</div>' +
        '<div class="district-meta">' +
          '供應商：<strong>' + escapeHtml(s.name) + '</strong>（' + escapeHtml(ING_LABELS[s.id]) + '）<br/>' +
          '狀態：<strong style="color:' + (s.unlocked ? '#2E6F5E' : '#B83227') + ';">' +
            (s.unlocked ? '商路已開通（可補貨或練功）' : '尚未解鎖（需完成地區事件）') +
          '</strong>' +
        '</div>' +
        '<div class="district-stock-row">' +
          '<span>庫存：' + stockQty + ' / ' + maxStock + ' 份</span>' +
          '<span style="color:' + (mult > 1.05 ? '#B83227' : mult < 0.95 ? '#475569' : '#6B5344') + ';">' + trendBadge + '</span>' +
        '</div>' +
        '<div class="district-quest-box' + (s.unlocked ? ' cleared' : '') + '">' +
          '<strong>' + (s.unlocked ? '✔ 已完成：' : '⚔ 地區事件：') + escapeHtml(s.questTitle || s.boss) + '</strong>' +
          '<div>' + escapeHtml(s.questDesc || ('擊敗 ' + s.boss + ' 以解鎖供應商。')) + '</div>' +
          '<div style="font-size:11px;color:var(--ink-muted);margin-top:2px;">首領：<b>' + escapeHtml(s.boss) + '</b>（HP ' + s.bossHp + ' / 攻 ' + s.bossAtk + ' / 速 ' + s.bossSpd + '）</div>' +
        '</div>' +
        '<div class="district-actions">' +
          '<button type="button" class="btn ' + (s.unlocked ? 'btn-jade' : '') + ' btn-sm" data-action="start-battle" data-id="' + escapeHtml(s.id) + '">' +
            (s.unlocked ? '再度挑戰（練功升四維）' : '出戰解決事件並解鎖') +
          '</button>' +
          (s.unlocked
            ? (room <= 0
              ? '<button type="button" class="btn btn-wood btn-sm" disabled>庫房已滿</button>'
              : '<button type="button" class="btn btn-wood btn-sm" data-action="map-order-stock" data-id="' + escapeHtml(s.id) + '">快速訂購 +' + orderQty + '（記帳 ' + formatNum(s.unitCost * orderQty) + '）</button>')
            : '') +
        '</div>';
      grid.appendChild(card);
    });

    // 6th City Map location: Casino (金玉賭坊)
    const casinoCard = document.createElement('div');
    casinoCard.className = 'district-card casino-card unlocked';
    casinoCard.innerHTML =
      '<div class="district-top">' +
        '<div class="district-title"><span>🎲</span><span>金玉賭坊</span></div>' +
        '<span class="rank-badge rank-SS">賭坊</span>' +
      '</div>' +
      '<div class="district-meta">' +
        '城中豪客雲集之所，設三檔雅局！<br/>' +
        '匯率：<strong>1,000 銅 = 1 銀 ｜ 1,000 銀 = 1 金</strong>' +
      '</div>' +
      '<div class="district-quest-box">' +
        '<strong>三檔賭局門檻：</strong>' +
        '<div>🃏 廿一點：單局下注 <b>&lt; 50 銅</b>（1–49 銅）</div>' +
        '<div>🀄 麻將：單局下注 <b>&lt; 50 銀</b>（1–49 銀）</div>' +
        '<div>♠ 德州撲克：單局下注 <b>&gt; 50 金</b>（≥ 51 金）</div>' +
      '</div>' +
      '<div class="district-actions">' +
        '<button type="button" class="btn btn-wood btn-sm" data-action="open-casino" data-tab="blackjack">廿一點 (&lt;50銅)</button>' +
        '<button type="button" class="btn btn-jade btn-sm" data-action="open-casino" data-tab="mahjong">麻將 (&lt;50銀)</button>' +
        '<button type="button" class="btn btn-sm" data-action="open-casino" data-tab="texas">德州撲克 (&gt;50金)</button>' +
      '</div>';
    grid.appendChild(casinoCard);
  }

  function orderStockFromMap(id) {
    const s = state.suppliers[id];
    if (!s || !s.unlocked) return;
    const maxStock = getClassLimits(state.restClass).maxStock;
    const curQty = state.stock[id] || 0;
    const room = Math.max(0, maxStock - curQty);
    if (room <= 0) {
      mapNotice = ING_LABELS[id] + '已達庫容上限（' + curQty + '/' + maxStock + ' 份），請晉升茶樓等級擴充庫房！';
      renderCityMap();
      return;
    }
    const actualQty = Math.min(s.qty, room);
    const bill = s.unitCost * actualQty;
    state.stock[id] = curQty + actualQty;
    state.pendingSupplierBill += bill;
    const capNote = actualQty < s.qty ? '（已補至上限 ' + maxStock + ' 份）' : '';
    addLog('於地圖向「' + s.name + '」訂購 ' + ING_LABELS[id] + ' +' + actualQty + capNote + '（月底記帳 ' + formatNum(bill) + ' 銅錢）。');
    mapNotice = '已訂購 ' + ING_LABELS[id] + ' +' + actualQty + ' 份' + capNote + '（記帳 ' + formatNum(bill) + ' 文）';
    renderCityMap();
    renderHUD();
    saveGame();
  }

  function renderNewspaperMarkup() {
    const cats = ING_KEYS;
    const subline = state.trends.subline || '本月來客偏好已隨報紙報導更新，請掌櫃適時調整菜單與庫存。';
    return (
      '<div class="newspaper">' +
        '<div class="news-masthead">客棧風雲報 · ' + formatChineseMonth(state.month, true) + '號</div>' +
        '<div class="news-headline">' + escapeHtml(state.trends.headline) + '</div>' +
        '<p class="news-subline">' + escapeHtml(subline) + '</p>' +
        '<div class="trend-pills">' +
          cats.map(function (c) {
            const m = state.trends.mult[c] || 1;
            const cls = m >= 1.3 ? 'hot' : m > 1.05 ? 'warm' : m < 0.95 ? 'cold' : '';
            const txt = m >= 1.3 ? '▲ +40%' : m > 1.05 ? '▲ +15%' : m < 0.95 ? '▼ -20%' : '持平';
            return '<span class="pill trend-pill ' + cls + '">' + escapeHtml(ING_LABELS[c]) + ' ' + txt + '</span>';
          }).join('') +
        '</div>' +
      '</div>'
    );
  }

  function renderNoticeMarkup() {
    if (!modalNotice) return '';
    return (
      '<div class="modal-notice ' + (modalNotice.kind === 'warn' ? 'warn' : 'ok') + '">' +
        '<span>' + escapeHtml(modalNotice.text) + '</span>' +
      '</div>'
    );
  }

  function renderStatBarsMarkup(role, stats) {
    const defs = role === 'chef'
      ? [
          { key: 'spd', label: '速度' },
          { key: 'skill', label: '技藝' },
          { key: 'knowledge', label: '知識' },
          { key: 'teamwork', label: '團隊' }
        ]
      : [
          { key: 'spd', label: '速度' },
          { key: 'skill', label: '技藝' },
          { key: 'management', label: '管理' },
          { key: 'teamwork', label: '團隊' }
        ];
    return (
      '<div class="stat-bars-grid">' +
        defs.map(function (item) {
          const val = Math.max(0, Math.min(100, Number(stats[item.key]) || 0));
          return (
            '<div class="stat-bar-item">' +
              '<span>' + item.label + '</span>' +
              '<div class="stat-bar-track"><div class="stat-bar-fill ' + (role === 'chef' ? 'chef' : '') + '" style="width:' + val + '%"></div></div>' +
              '<span class="stat-bar-val">' + val + '</span>' +
            '</div>'
          );
        }).join('') +
      '</div>'
    );
  }

  function renderStaffCardMarkup(role, p) {
    const r = calcRank(p.stats);
    const avg = Math.round(avgStats(p.stats));
    const salary = calcStaffSalary(p);
    p.salary = salary;
    const isEditing = editingStaffKey === role + ':' + p.id;

    const nameBlock = isEditing
      ? '<form class="inline-rename-form" data-role="' + role + '" data-id="' + escapeHtml(p.id) + '">' +
          '<input type="text" class="inline-rename-input" value="' + escapeHtml(p.name) + '" maxlength="8" aria-label="輸入新名字" />' +
          '<button type="submit" class="btn btn-jade btn-sm" data-action="save-rename" data-role="' + role + '" data-id="' + escapeHtml(p.id) + '">儲存</button>' +
          '<button type="button" class="btn btn-wood btn-sm" data-action="cancel-rename" data-role="' + role + '">取消</button>' +
        '</form>'
      : '<strong>' + escapeHtml(p.name) + '</strong>';

    const actionBlock = isEditing
      ? ''
      : '<button type="button" class="btn btn-wood btn-sm" data-action="start-rename" data-role="' + role + '" data-id="' + escapeHtml(p.id) + '">改名</button>';

    return (
      '<div class="staff-card-row">' +
        '<div class="staff-card-top">' +
          '<div class="staff-card-meta">' +
            '<span class="rank-badge rank-' + escapeHtml(r) + '">' + escapeHtml(r) + '</span>' +
            nameBlock +
            '<span class="staff-sub-meta">均分 ' + avg + ' ｜ EXP ' + (Number(p.exp) || 0) + '/100 ｜ 月薪 ' + salary + ' 銅錢</span>' +
          '</div>' +
          actionBlock +
        '</div>' +
        renderStatBarsMarkup(role, p.stats) +
      '</div>'
    );
  }

  function getEventCheckSummary(check) {
    const map = {
      chef_skill: { roster: state.chefs, key: 'skill', label: '廚師技藝' },
      chef_know: { roster: state.chefs, key: 'knowledge', label: '廚師知識' },
      chef_team: { roster: state.chefs, key: 'teamwork', label: '廚師團隊' },
      waiter_mgmt: { roster: state.waiters, key: 'management', label: '跑堂管理' },
      waiter_spd: { roster: state.waiters, key: 'spd', label: '跑堂速度' },
      waiter_team: { roster: state.waiters, key: 'teamwork', label: '跑堂團隊' }
    };
    const def = map[check];
    if (!def) return null;
    let bestName = '無人';
    let bestVal = 0;
    def.roster.forEach(function (p) {
      const val = Number(p.stats && p.stats[def.key]) || 0;
      if (val >= bestVal) {
        bestVal = val;
        bestName = p.name;
      }
    });
    return { label: def.label, bestName: bestName, bestVal: bestVal };
  }

  function renderActiveEventMarkup(ev) {
    if (!ev) {
      return '<div style="font-size:13px;color:var(--ink-muted);">目前前廳安寧，無待處理的突發事件。</div>';
    }
    return (
      '<div class="event-card-active">' +
        '<div class="event-card-title">' + escapeHtml(ev.title) + '</div>' +
        '<div class="event-card-desc">' + escapeHtml(ev.desc) + '</div>' +
        '<div style="display:flex;flex-direction:column;gap:8px;">' +
          ev.options.map(function (opt, idx) {
            let metaLine = '';
            if (opt.check) {
              const info = getEventCheckSummary(opt.check);
              if (info) {
                metaLine = '目前最佳：' + info.bestName + ' ' + info.bestVal + ' / 目標 ' + opt.target + '（+隨機浮動） ｜ ';
              }
            } else if (opt.safe) {
              metaLine = '穩妥處理 ｜ ';
            }
            const rewardTag = metaLine + (opt.safe
              ? '保證獲得：銅錢 +' + (opt.okMoney || 0) + ' / 評分 +' + opt.okScore
              : '成功：銅錢 +' + (opt.okMoney || 0) + ' / 評分 +' + opt.okScore + ' ｜ 失誤：評分 ' + opt.failScore);
            return (
              '<button type="button" class="btn ' + (idx === 0 ? 'btn-jade' : 'btn-wood') + '" data-action="resolve-event" data-index="' + idx + '" style="text-align:left;display:flex;flex-direction:column;gap:2px;">' +
                '<span>' + escapeHtml(opt.label) + '</span>' +
                '<span class="event-option-meta">' + escapeHtml(rewardTag) + '</span>' +
              '</button>'
            );
          }).join('') +
        '</div>' +
      '</div>'
    );
  }

  // ── Generic Modal Helpers ──
  let activeModalType = null;
  function openModal(type, preserveNotice) {
    cleanupMinigames();
    if (!preserveNotice) modalNotice = null;
    if (activeModalType !== type) editingStaffKey = null;
    activeModalType = type;

    const titleEl = document.getElementById('modal-title');
    const body = document.getElementById('modal-body');
    document.getElementById('modal-backdrop').classList.add('active');
    renderEventToast();

    if (type === 'suppliers') {
      const sLimits = getClassLimits(state.restClass);
      const maxStock = sLimits.maxStock;
      titleEl.textContent = '供應商與裝潢';
      const cats = ING_KEYS;
      body.innerHTML =
        renderNoticeMarkup() +
        '<div class="panel-box">' +
          '<h4>五大核心食材庫存與供應商（單項庫容上限 ' + maxStock + ' 份 · ' + escapeHtml(state.restClass) + ' 級｜月底統一扣款）</h4>' +
          '<div class="stock-summary-strip">' +
            cats.map(function (c) {
              const qty = state.stock[c] || 0;
              const mult = state.trends.mult[c] || 1;
              const trendTxt = mult > 1.05 ? '▲熱賣' : mult < 0.95 ? '▼冷門' : '持平';
              return (
                '<div class="stock-chip' + (qty <= 3 ? ' low' : '') + '">' +
                  '<div>' + escapeHtml(ING_LABELS[c]) + '：' + qty + '/' + maxStock + ' 份</div>' +
                  '<div class="stock-chip-sub">' + trendTxt + '</div>' +
                '</div>'
              );
            }).join('') +
          '</div>' +
          '<div style="font-size:12px;margin-bottom:8px;">' +
            '月底待付供應商帳款：<b style="color:#B83227;">' + formatNum(state.pendingSupplierBill) + ' 銅錢</b>' +
          '</div>' +
          '<div class="row-list">' +
            Object.values(state.suppliers).map(function (s) {
              const curQty = state.stock[s.id] || 0;
              const room = Math.max(0, maxStock - curQty);
              const q1 = Math.min(s.qty, room);
              const q2 = Math.min(s.qty * 2, room);
              const sp = (s.id === 'spice' && window.TeahouseTetris) ? window.TeahouseTetris.getSpiceStats() : null;
              return (
                '<div class="list-item">' +
                  '<div>' +
                    '<span class="rank-badge rank-' + escapeHtml(s.rank) + '">' + escapeHtml(s.rank) + '</span> ' +
                    '<strong>' + escapeHtml(s.name) + '</strong>（' + escapeHtml(s.district) + '·' + escapeHtml(ING_LABELS[s.id]) + '）' +
                    '<div class="stat-grid">' +
                      (s.unlocked
                        ? '單價 ' + s.unitCost + ' 文/份 ｜ 訂購 +' + s.qty + ' 份記帳 ' + formatNum(s.unitCost * s.qty) + ' 銅錢 ｜ 目前 ' + curQty + '/' + maxStock + ' 份'
                        : '🔒 請先至「城鎮地圖」完成事件解鎖') +
                      (sp
                        ? ' ｜ 香料工坊：每小時 +' + sp.level + ' 份 ｜ 本級增香 ' + sp.usedThisRank + '/' + sp.maxPerRank + ' 次'
                        : '') +
                    '</div>' +
                  '</div>' +
                  '<div class="list-actions">' +
                    (s.unlocked
                      ? (room <= 0
                        ? '<button type="button" class="btn btn-wood btn-sm" disabled>庫房已滿</button>'
                        : '<button type="button" class="btn btn-jade btn-sm" data-action="order-stock" data-id="' + escapeHtml(s.id) + '" data-mult="1">+' + q1 + ' 份</button>' +
                          (room > s.qty
                            ? '<button type="button" class="btn btn-wood btn-sm" data-action="order-stock" data-id="' + escapeHtml(s.id) + '" data-mult="2">+' + q2 + ' 份</button>'
                            : ''))
                      : '<button type="button" class="btn btn-wood btn-sm" data-action="goto-map">前往地圖</button>') +
                    (sp
                      ? (sp.ready > 0
                          ? '<button type="button" class="btn btn-jade btn-sm" data-action="spice-harvest" data-return="suppliers">領取待收香料 (+' + sp.ready + ')</button>'
                          : '') +
                        (sp.remainingThisRank > 0
                          ? '<button type="button" class="btn btn-sm" data-action="spice-open-tetris" data-return="suppliers">俄羅斯方塊增香（剩 ' + sp.remainingThisRank + '/' + sp.maxPerRank + ' 次）</button>'
                          : '<button type="button" class="btn btn-wood btn-sm" disabled>本級增香已滿 (' + sp.maxPerRank + '/' + sp.maxPerRank + ')</button>')
                      : '') +
                  '</div>' +
                '</div>'
              );
            }).join('') +
          '</div>' +
        '</div>' +
        '<div class="panel-box">' +
          '<h4>裝潢供應商（已解鎖 ' + state.decorations.filter(function (d) { return isDecorUnlocked(d, state.restClass); }).length + '/' + state.decorations.length + ' 家 · 每升 2 級解鎖｜環境值：' + state.ambience + '）</h4>' +
          '<div class="row-list">' +
            state.decorations.map(function (d) {
              const rank = d.rank || 'F';
              const reqRank = d.unlockRank || rank;
              const unlocked = isDecorUnlocked(d, state.restClass);
              const supplier = d.supplier || '京都匠坊';
              const scoreBonus = d.scoreBonus || 0;
              return (
                '<div class="list-item">' +
                  '<div>' +
                    '<span class="rank-badge rank-' + escapeHtml(rank) + '">' + escapeHtml(rank) + '</span> ' +
                    '<strong>' + escapeHtml(d.name) + '</strong>（' + escapeHtml(supplier) + '）' +
                    '<div class="stat-grid">' +
                      (d.bought || unlocked
                        ? '環境值 +' + d.ambience + ' ｜ 茶樓評分 +' + scoreBonus + ' ｜ 月底記帳 ' + formatNum(d.cost) + ' 銅錢'
                        : '🔒 需茶樓達 ' + escapeHtml(reqRank) + ' 級解鎖 ｜ 環境值 +' + d.ambience + ' ｜ 評分 +' + scoreBonus + ' ｜ 記帳 ' + formatNum(d.cost) + ' 銅錢') +
                    '</div>' +
                  '</div>' +
                  (d.bought
                    ? '<span style="color:#2E6F5E;font-weight:800;font-size:12px;">已配置</span>'
                    : (!unlocked
                      ? '<button type="button" class="btn btn-wood btn-sm" disabled>需 ' + escapeHtml(reqRank) + ' 級解鎖</button>'
                      : '<button type="button" class="btn btn-sm" data-action="buy-decor" data-id="' + escapeHtml(d.id) + '">訂購（月底記帳 ' + formatNum(d.cost) + '）</button>')) +
                '</div>'
              );
            }).join('') +
          '</div>' +
        '</div>';
    } else if (type === 'kitchen') {
      const kLimits = getClassLimits(state.restClass);
      const chefFull = state.chefs.length >= kLimits.maxChefs;
      titleEl.textContent = '後廚、菜譜與廚師（《水滸傳》名錄）';
      body.innerHTML =
        renderNoticeMarkup() +
        '<div class="panel-box">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;gap:8px;flex-wrap:wrap;">' +
            '<h4 style="margin:0;">廚師名單（' + state.chefs.length + '/' + kLimits.maxChefs + ' 人 · ' + escapeHtml(state.restClass) + ' 級上限 · 護衛／坦克）</h4>' +
            '<button type="button" class="btn btn-jade btn-sm" data-action="hire-staff" data-role="chef"' + (chefFull ? ' disabled' : '') + '>' +
              (chefFull ? '已達 ' + escapeHtml(state.restClass) + ' 級上限（需晉升）' : '招募新廚師 (600銅錢)') +
            '</button>' +
          '</div>' +
          '<div class="row-list">' +
            state.chefs.map(function (c) {
              return renderStaffCardMarkup('chef', c);
            }).join('') +
          '</div>' +
        '</div>' +
        '<div class="panel-box">' +
          '<h4>經典中華菜譜（已解鎖 ' + state.menu.filter(function (d) { return d.unlocked; }).length + '/' + state.menu.length + ' 道 · 依複雜度與食材 F→SS 分級，達等級後挑戰 20×20 踩地雷解鎖）</h4>' +
          '<div class="row-list">' +
            state.menu.map(function (d) {
              const dishRank = d.rank || 'F';
              const ings = getDishIngredients(d);
              const lv = Math.max(1, Number(d.level) || 1);
              const isMax = lv >= DISH_MAX_LEVEL;
              const upCost = getDishUpgradeCost(d);
              const upDelta = getDishUpgradeDelta(d);
              const mult = state.trends.mult[d.cat] || 1;
              const trendTxt = mult > 1.05 ? ' ▲熱賣' : mult < 0.95 ? ' ▼冷門' : '';
              const canCook = hasDishStock(d);
              const minStock = getDishMinStock(d);
              const rankReady = isDishRankReached(d, state.restClass);
              const ingTags = ings.map(function (k) {
                const qty = state.stock[k] || 0;
                return '<span class="dish-ing-tag' + (qty <= 0 ? ' missing' : '') + '">' + escapeHtml(ING_LABELS[k]) + ' ' + qty + '</span>';
              }).join('');
              return (
                '<div class="list-item">' +
                  '<div>' +
                    '<span class="rank-badge rank-' + escapeHtml(dishRank) + '">' + escapeHtml(dishRank) + '</span> ' +
                    (d.unlocked ? '<span class="dish-lv-badge">Lv.' + lv + '</span> ' : '') +
                    '<strong>' + escapeHtml(d.name) + '</strong>' +
                    ' <span class="dish-complexity-tag">' + escapeHtml(d.complexity || '特色料理') + '</span>' +
                    (trendTxt ? '<span style="font-size:11px;font-weight:800;color:' + (mult > 1.05 ? 'var(--crimson)' : '#475569') + ';">' + trendTxt + '</span>' : '') +
                    (d.unlocked && !canCook ? ' <span class="stock-empty-tag">缺料無法製作</span>' : '') +
                    '<div class="dish-ing-list">' + ingTags + '</div>' +
                    '<div class="stat-grid">售價 ' + d.price + ' 銅錢 ｜ ' + (d.unlocked ? '可做 ' + minStock + ' 份 ｜ 累計售出 ' + d.sold + ' 份' : (rankReady ? '已達解鎖等級，可挑戰 20×20 踩地雷解鎖' : '🔒 需茶樓達 ' + escapeHtml(dishRank) + ' 級後挑戰解鎖')) + '</div>' +
                  '</div>' +
                  '<div class="list-actions">' +
                    (d.unlocked
                      ? (isMax
                          ? '<button type="button" class="btn btn-wood btn-sm" disabled>已滿級</button>'
                          : '<button type="button" class="btn btn-sm" data-action="upgrade-dish" data-id="' + escapeHtml(d.id) + '"' + (state.money < upCost ? ' disabled' : '') + '>升級 Lv.' + (lv + 1) + ' (+' + upDelta + '文 / ' + escapeHtml(formatTierCost(upCost, dishRank)) + ')</button>') +
                        '<button type="button" class="btn btn-sm ' + (d.enabled ? 'btn-jade' : 'btn-wood') + '" data-action="toggle-dish" data-id="' + escapeHtml(d.id) + '">' +
                          (d.enabled ? '供應中' : '已下架') +
                        '</button>'
                      : (rankReady
                          ? '<button type="button" class="btn btn-jade btn-sm" data-action="dish-open-minesweeper" data-id="' + escapeHtml(d.id) + '">挑戰 20×20 踩地雷解鎖</button>'
                          : '<button type="button" class="btn btn-wood btn-sm" disabled>需 ' + escapeHtml(dishRank) + ' 級解鎖</button>')) +
                  '</div>' +
                '</div>'
              );
            }).join('') +
          '</div>' +
        '</div>';
    } else if (type === 'waiters') {
      const wLimits = getClassLimits(state.restClass);
      const waiterFull = state.waiters.length >= wLimits.maxWaiters;
      titleEl.textContent = '跑堂與突發事件（《紅樓夢》名錄）';
      body.innerHTML =
        renderNoticeMarkup() +
        '<div class="panel-box">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;gap:8px;flex-wrap:wrap;">' +
            '<h4 style="margin:0;">跑堂名單（' + state.waiters.length + '/' + wLimits.maxWaiters + ' 人 · ' + escapeHtml(state.restClass) + ' 級上限 · 先鋒／輸出）</h4>' +
            '<button type="button" class="btn btn-jade btn-sm" data-action="hire-staff" data-role="waiter"' + (waiterFull ? ' disabled' : '') + '>' +
              (waiterFull ? '已達 ' + escapeHtml(state.restClass) + ' 級上限（需晉升）' : '招募新跑堂 (500銅錢)') +
            '</button>' +
          '</div>' +
          '<div class="row-list">' +
            state.waiters.map(function (w) {
              return renderStaffCardMarkup('waiter', w);
            }).join('') +
          '</div>' +
        '</div>' +
        '<div class="panel-box">' +
          '<h4>突發事件處理</h4>' +
          renderActiveEventMarkup(state.activeEvent) +
        '</div>' +
        '<div class="panel-box">' +
          '<h4>近期紀錄與事件日誌</h4>' +
          '<div class="row-list" style="font-size:12px;">' +
            state.eventLog.slice(0, 10).map(function (l) {
              return '<div class="list-item">' + escapeHtml(l) + '</div>';
            }).join('') +
          '</div>' +
        '</div>';
    } else if (type === 'overview') {
      const limits = getClassLimits(state.restClass);
      const cap = CLASS_SCORE_CAP[state.restClass] || 100;
      const estSalaries = state.chefs.concat(state.waiters).reduce(function (sum, p) {
        p.salary = calcStaffSalary(p);
        return sum + p.salary;
      }, 0);
      const rent = CLASS_RENT[state.restClass];
      const loanInterest = window.TeahouseBank ? window.TeahouseBank.calcMonthlyLoanInterest() : 0;
      const estExpense = estSalaries + rent + state.pendingSupplierBill + loanInterest;
      const totalStock = ING_KEYS.reduce(function (sum, k) { return sum + (state.stock[k] || 0); }, 0);
      const totalCap = limits.maxStock * ING_KEYS.length;
      const suppliersList = Object.values(state.suppliers);
      const unlockedCount = suppliersList.filter(function (s) { return s.unlocked; }).length;
      const boughtDecor = state.decorations.filter(function (d) { return d.bought; }).length;
      const unlockedDecor = state.decorations.filter(function (d) { return isDecorUnlocked(d, state.restClass); }).length;
      const totalSold = state.menu.reduce(function (sum, d) { return sum + (Number(d.sold) || 0); }, 0);
      let topDish = null;
      state.menu.forEach(function (d) {
        if ((d.sold || 0) > 0 && (!topDish || d.sold > topDish.sold)) topDish = d;
      });

      titleEl.textContent = state.restaurantName + ' — 茶樓總覽';
      body.innerHTML =
        renderNoticeMarkup() +
        '<div class="overview-signboard">' +
          '<div class="overview-signboard-top">' +
            '<span class="overview-signboard-label">茶樓招牌名稱（可於此處直接修改）</span>' +
            '<span class="rank-badge rank-' + escapeHtml(state.restClass) + '">' + escapeHtml(state.restClass) + '</span>' +
          '</div>' +
          '<form class="overview-rename-form">' +
            '<input type="text" class="inline-rename-input overview-name-input" value="' + escapeHtml(state.restaurantName) + '" maxlength="14" aria-label="輸入新的茶樓名稱" />' +
            '<button type="submit" class="btn btn-jade btn-sm" data-action="save-restaurant-name">儲存招牌</button>' +
          '</form>' +
        '</div>' +
        '<div class="upgrade-grid">' +
          '<div class="upgrade-stat"><span>茶樓評級與評分</span><strong>' + escapeHtml(state.restClass) + ' 級 · ' + state.score + ' / ' + cap + '</strong></div>' +
          '<div class="upgrade-stat"><span>營業時辰</span><strong>' + formatChineseDate(state.month, state.week, true) + '</strong></div>' +
          '<div class="upgrade-stat"><span>現有財富 / 本月營收</span><strong>' + escapeHtml(formatCurrency(state.money)) + ' / +' + escapeHtml(formatCurrency(state.monthlyRevenue)) + '</strong></div>' +
          '<div class="upgrade-stat"><span>開放桌數 / 環境值</span><strong>' + limits.tables + ' 桌 · 環境 ' + state.ambience + '</strong></div>' +
          '<div class="upgrade-stat"><span>員工編制</span><strong>廚師 ' + state.chefs.length + '/' + limits.maxChefs + ' ｜ 跑堂 ' + state.waiters.length + '/' + limits.maxWaiters + '</strong></div>' +
          '<div class="upgrade-stat"><span>預估月底支出（薪資+租金+記帳）</span><strong style="color:var(--crimson);">-' + formatNum(estExpense) + ' 文</strong></div>' +
        '</div>' +
        '<div class="panel-box">' +
          '<h4>經營進度一覽</h4>' +
          '<div class="ledger-list">' +
            '<div class="ledger-row"><span>食材庫存 / 總庫容</span><strong>' + totalStock + ' / ' + totalCap + ' 份（單項上限 ' + limits.maxStock + '）</strong></div>' +
            '<div class="ledger-row"><span>錢莊資產（股市 / 借貸）</span><strong>' + (window.TeahouseBank ? (escapeHtml(formatCurrency(window.TeahouseBank.getPortfolioValue())) + ' / 負債 ' + escapeHtml(formatCurrency(window.TeahouseBank.getTotalDebt()))) : '0銅 / 負債 0銅') + '</strong></div>' +
            '<div class="ledger-row"><span>農田開墾進度</span><strong>' + (window.TeahouseFarm ? (window.TeahouseFarm.getStats().unlockedCount + ' / ' + window.TeahouseFarm.getStats().total + ' 格（每小時 +' + window.TeahouseFarm.getStats().unlockedCount + ' 瓜菜）') : '0 / 36 格') + '</strong></div>' +
            '<div class="ledger-row"><span>香料工坊產能</span><strong>' + (window.TeahouseTetris ? ('每小時 +' + window.TeahouseTetris.getSpiceStats().level + ' 份（完成 ' + window.TeahouseTetris.getSpiceStats().level + ' 次俄羅斯方塊增香）') : '每小時 +0 份') + '</strong></div>' +
            '<div class="ledger-row"><span>報紙頭版廣告</span><strong>' + (window.TeahousePacman ? ('本級 ' + window.TeahousePacman.getAdStats().usedThisRank + '/' + window.TeahousePacman.getAdStats().maxPerRank + ' 次 · 累計 ' + window.TeahousePacman.getAdStats().totalAds + ' 次') : '本級 0/5 次') + '</strong></div>' +
            '<div class="ledger-row"><span>菜譜解鎖進度</span><strong>' + state.menu.filter(function (d) { return d.unlocked; }).length + ' / ' + state.menu.length + ' 道</strong></div>' +
            '<div class="ledger-row"><span>供應商商路解鎖</span><strong>' + unlockedCount + ' / ' + suppliersList.length + ' 家</strong></div>' +
            '<div class="ledger-row"><span>裝潢添購</span><strong>' + boughtDecor + ' / ' + state.decorations.length + ' 件（已解鎖 ' + unlockedDecor + ' 家供應商）</strong></div>' +
            '<div class="ledger-row"><span>累計售出佳餚</span><strong>' + formatNum(totalSold) + ' 份</strong></div>' +
            '<div class="ledger-row"><span>最暢銷招牌菜</span><strong>' + (topDish ? escapeHtml(topDish.name) + '（' + topDish.sold + ' 份）' : '尚無銷售紀錄') + '</strong></div>' +
          '</div>' +
        '</div>' +
        '<div class="overview-quick-bar">' +
          '<div class="overview-quick-links">' +
            '<button type="button" class="btn btn-jade btn-sm" data-action="open-class-upgrade">查看評級晉升</button>' +
            '<button type="button" class="btn btn-wood btn-sm" data-action="switch-modal" data-modal-target="inventory">庫存</button>' +
            '<button type="button" class="btn btn-wood btn-sm" data-action="switch-modal" data-modal-target="bank">錢莊</button>' +
            '<button type="button" class="btn btn-wood btn-sm" data-action="switch-modal" data-modal-target="farm">農田</button>' +
            '<button type="button" class="btn btn-wood btn-sm" data-action="switch-modal" data-modal-target="suppliers">供應商</button>' +
            '<button type="button" class="btn btn-wood btn-sm" data-action="switch-modal" data-modal-target="kitchen">廚房</button>' +
            '<button type="button" class="btn btn-wood btn-sm" data-action="switch-modal" data-modal-target="waiters">跑堂</button>' +
          '</div>' +
          '<button type="button" class="btn btn-wood btn-sm" data-action="close-modal">關閉</button>' +
        '</div>';
    } else if (type === 'inventory') {
      const iLimits = getClassLimits(state.restClass);
      const maxStock = iLimits.maxStock;
      const totalCap = maxStock * ING_KEYS.length;
      const totalStock = ING_KEYS.reduce(function (sum, k) { return sum + (state.stock[k] || 0); }, 0);
      const emptyCount = ING_KEYS.filter(function (k) { return (state.stock[k] || 0) <= 0; }).length;
      const lowCount = ING_KEYS.filter(function (k) {
        const q = state.stock[k] || 0;
        return q > 0 && q <= 3;
      }).length;

      titleEl.textContent = state.restaurantName + ' — 食材庫存總覽';
      body.innerHTML =
        renderNoticeMarkup() +
        '<div class="inv-summary-bar">' +
          '<div class="upgrade-stat"><span>總食材存量 / 總庫容</span><strong>' + totalStock + ' / ' + totalCap + ' 份</strong></div>' +
          '<div class="upgrade-stat"><span>單項庫容上限（' + escapeHtml(state.restClass) + ' 級）</span><strong>' + maxStock + ' 份</strong></div>' +
          '<div class="upgrade-stat"><span>缺料 / 偏低警示</span><strong style="color:' + (emptyCount > 0 ? 'var(--crimson)' : lowCount > 0 ? '#92400e' : 'var(--jade)') + ';">' + emptyCount + ' 缺 / ' + lowCount + ' 低</strong></div>' +
        '</div>' +
        '<div class="row-list">' +
          ING_KEYS.map(function (k) {
            const qty = state.stock[k] || 0;
            const room = Math.max(0, maxStock - qty);
            const s = state.suppliers[k];
            const q1 = s ? Math.min(s.qty, room) : 0;
            const q2 = s ? Math.min(s.qty * 2, room) : 0;
            const mult = state.trends.mult[k] || 1;
            const trendTxt = mult >= 1.3 ? '▲ +40%' : mult > 1.05 ? '▲ +15%' : mult < 0.95 ? '▼ -20%' : '持平';
            const stateCls = qty <= 0 ? 'empty' : qty <= 3 ? 'low' : qty >= maxStock ? 'full' : 'ok';
            const stateTxt = qty <= 0 ? '缺料停炊' : qty <= 3 ? '庫存偏低' : qty >= maxStock ? '庫房已滿' : '庫存充裕';
            const meterPct = Math.min(100, Math.round((qty / maxStock) * 100));
            const linked = state.menu.filter(function (d) { return getDishIngredients(d).indexOf(k) !== -1; }).map(function (d) {
              return escapeHtml(d.name) + (!d.unlocked ? '（未解鎖）' : d.enabled ? '（供應中）' : '（已下架）');
            }).join('、');

            return (
              '<div class="inv-card ' + (stateCls === 'empty' || stateCls === 'low' ? stateCls : '') + '">' +
                '<div class="inv-card-top">' +
                  '<div class="inv-title">' +
                    '<span>' + escapeHtml((s && s.icon) || '📦') + '</span>' +
                    '<span>' + escapeHtml(ING_LABELS[k]) + '</span>' +
                    '<span style="color:var(--ink-muted);font-size:12px;">' + qty + ' / ' + maxStock + ' 份</span>' +
                    '<span class="inv-status-pill ' + stateCls + '">' + stateTxt + '</span>' +
                    '<span style="font-size:11px;color:' + (mult > 1.05 ? 'var(--crimson)' : mult < 0.95 ? '#475569' : 'var(--ink-muted)') + ';">' + trendTxt + '</span>' +
                  '</div>' +
                  '<div class="list-actions">' +
                    (s && s.unlocked
                      ? (room <= 0
                        ? '<button type="button" class="btn btn-wood btn-sm" disabled>庫房已滿</button>'
                        : '<button type="button" class="btn btn-jade btn-sm" data-action="inv-order-stock" data-id="' + escapeHtml(k) + '" data-mult="1">+' + q1 + ' 份（記帳 ' + formatNum(s.unitCost * q1) + '）</button>' +
                          (room > s.qty
                            ? '<button type="button" class="btn btn-wood btn-sm" data-action="inv-order-stock" data-id="' + escapeHtml(k) + '" data-mult="2">+' + q2 + ' 份</button>'
                            : ''))
                      : '<button type="button" class="btn btn-wood btn-sm" data-action="goto-map">前往解鎖（' + escapeHtml(s ? s.district : '地圖') + '）</button>') +
                  '</div>' +
                '</div>' +
                '<div class="inv-meter"><div class="inv-meter-fill ' + (stateCls === 'ok' ? '' : stateCls) + '" style="width:' + (qty > 0 ? Math.max(4, meterPct) : 0) + '%"></div></div>' +
                '<div class="inv-dishes-line">對應菜譜：' + (linked || '無') + '</div>' +
              '</div>'
            );
          }).join('') +
        '</div>' +
        '<div style="font-size:12px;color:var(--ink-muted);text-align:right;">月底待付供應商帳款：<b style="color:var(--crimson);">' + formatNum(state.pendingSupplierBill) + ' 文</b>（晉升茶樓等級可擴充單項庫容）</div>' +
        '<div class="overview-quick-bar">' +
          '<div class="overview-quick-links">' +
            '<button type="button" class="btn btn-jade btn-sm" data-action="switch-modal" data-modal-target="farm">前往農田種植瓜菜</button>' +
            '<button type="button" class="btn btn-wood btn-sm" data-action="switch-modal" data-modal-target="suppliers">前往供應商與裝潢</button>' +
            '<button type="button" class="btn btn-wood btn-sm" data-action="switch-modal" data-modal-target="kitchen">前往廚房菜譜</button>' +
          '</div>' +
          '<button type="button" class="btn btn-wood btn-sm" data-action="close-modal">關閉</button>' +
        '</div>';
    } else if (type === 'bank') {
      if (window.TeahouseBank) {
        window.TeahouseBank.open('stocks', {
          onUpdate: function () {
            renderHUD();
            saveGame();
          }
        });
      }
    } else if (type === 'farm') {
      if (window.TeahouseFarm) {
        window.TeahouseFarm.openFarmModal({
          onUpdate: function () {
            renderHUD();
            saveGame();
          }
        });
      }
    } else if (type === 'settings') {
      titleEl.textContent = state.restaurantName + ' — 遊戲設定';
      body.innerHTML =
        renderNoticeMarkup() +
        '<div class="panel-box">' +
          '<h4>存檔管理（瀏覽器本地存檔）</h4>' +
          '<div style="font-size:13px;line-height:1.65;margin-bottom:10px;">' +
            '目前茶樓：<strong>' + escapeHtml(state.restaurantName) + '</strong>（' + escapeHtml(state.restClass) + ' 級）<br/>' +
            '目前進度：<b>' + formatChineseDate(state.month, state.week, true) + '</b> ｜ 財富 <b>' + escapeHtml(formatCurrency(state.money)) + '</b><br/>' +
            '上次存檔：<strong style="color:var(--jade);">' + escapeHtml(formatSavedTime(state.lastSavedAt)) + '</strong>' +
          '</div>' +
          '<div class="settings-btn-row">' +
            '<button type="button" class="btn btn-jade" data-action="manual-save">立即存檔</button>' +
            '<button type="button" class="btn btn-wood" data-action="return-to-title">儲存並返回首頁</button>' +
          '</div>' +
        '</div>' +
        '<div class="panel-box">' +
          '<h4>重新開始遊戲</h4>' +
          (confirmingRestart
            ? '<div class="settings-danger-box">' +
                '<div>確定要清除目前所有進度，重新開張一間全新茶樓嗎？此操作無法復原。</div>' +
                '<div class="settings-btn-row">' +
                  '<button type="button" class="btn btn-sm" data-action="confirm-restart">確認重新開始</button>' +
                  '<button type="button" class="btn btn-wood btn-sm" data-action="cancel-restart">取消</button>' +
                '</div>' +
              '</div>'
            : '<div style="font-size:12px;color:var(--ink-muted);margin-bottom:8px;">將所有銅錢、等級、員工、菜單、供應商與日期重置回開張初始狀態。</div>' +
              '<button type="button" class="btn" data-action="request-restart">重新開始（清除進度）</button>') +
        '</div>' +
        '<div style="display:flex;justify-content:flex-end;">' +
          '<button type="button" class="btn btn-wood btn-sm" data-action="close-modal">關閉</button>' +
        '</div>';
    } else if (type === 'newspaper') {
      const adStats = window.TeahousePacman ? window.TeahousePacman.getAdStats() : null;
      titleEl.textContent = state.restaurantName + ' — 客棧風雲報';
      body.innerHTML =
        renderNoticeMarkup() +
        renderNewspaperMarkup() +
        (adStats
          ? '<div class="panel-box">' +
              '<h4>頭版廣告（吃豆小精靈 Pac-Man · 每級限登 ' + adStats.maxPerRank + ' 次）</h4>' +
              '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;font-size:13px;">' +
                '<div>' +
                  '本級已登：<strong>' + adStats.usedThisRank + ' / ' + adStats.maxPerRank + ' 次</strong>（累計 ' + adStats.totalAds + ' 次）<br/>' +
                  '<span style="font-size:12px;color:var(--ink-muted);">通關獎勵：茶樓評分 <b>+' + adStats.scoreReward + '</b>、銅錢 <b>+' + formatNum(adStats.moneyReward) + ' 文</b>（失敗不扣次數）</span>' +
                '</div>' +
                (adStats.remainingThisRank > 0
                  ? '<button type="button" class="btn btn-jade" data-action="newspaper-open-pacman">挑戰小精靈刊登廣告（剩 ' + adStats.remainingThisRank + '/' + adStats.maxPerRank + ' 次）</button>'
                  : '<button type="button" class="btn btn-wood" disabled>本級廣告已滿 (' + adStats.maxPerRank + '/' + adStats.maxPerRank + ')</button>') +
              '</div>' +
            '</div>'
          : '') +
        '<div style="display:flex;justify-content:flex-end;">' +
          '<button type="button" class="btn btn-jade" data-action="close-modal">知道了</button>' +
        '</div>';
    }
  }

  function saveRestaurantName() {
    const input = document.querySelector('#modal-body .overview-name-input');
    if (!input) return;
    const next = input.value.trim().slice(0, 14);
    if (!next) {
      modalNotice = { text: '茶樓名稱不可為空白！', kind: 'warn' };
      openModal('overview', true);
      return;
    }
    if (next !== state.restaurantName) {
      const oldName = state.restaurantName;
      state.restaurantName = next;
      addLog('茶樓招牌由「' + oldName + '」更名為「' + next + '」。');
      modalNotice = { text: '已將茶樓招牌更名為「' + next + '」！', kind: 'ok' };
      renderHUD();
      saveGame();
    } else {
      modalNotice = { text: '招牌名稱未變更。', kind: 'ok' };
    }
    openModal('overview', true);
  }

  function closeModal() {
    cleanupMinigames();
    editingStaffKey = null;
    modalNotice = null;
    activeModalType = null;
    confirmingRestart = false;
    document.getElementById('modal-backdrop').classList.remove('active');
    renderEventToast();
  }

  function orderStock(id, mult, returnModal) {
    const s = state.suppliers[id];
    if (!s || !s.unlocked) return;
    const maxStock = getClassLimits(state.restClass).maxStock;
    const curQty = state.stock[id] || 0;
    const room = Math.max(0, maxStock - curQty);
    if (room <= 0) {
      modalNotice = {
        text: ING_LABELS[id] + '已達 ' + state.restClass + ' 級庫容上限（' + curQty + '/' + maxStock + ' 份），請晉升茶樓等級擴充庫房！',
        kind: 'warn'
      };
      openModal(returnModal || 'suppliers', true);
      return;
    }
    const factor = mult === 2 ? 2 : 1;
    const requestedQty = s.qty * factor;
    const actualQty = Math.min(requestedQty, room);
    const bill = s.unitCost * actualQty;
    state.stock[id] = curQty + actualQty;
    state.pendingSupplierBill += bill;
    const capNote = actualQty < requestedQty ? '（已補至庫容上限 ' + maxStock + ' 份）' : '';
    addLog('向「' + s.name + '」訂購 ' + ING_LABELS[id] + ' +' + actualQty + capNote + '（月底記帳 ' + formatNum(bill) + ' 銅錢）。');
    modalNotice = {
      text: '已向「' + s.name + '」訂購 ' + ING_LABELS[id] + ' +' + actualQty + ' 份' + capNote + '（月底記帳 ' + formatNum(bill) + ' 銅錢）。',
      kind: 'ok'
    };
    openModal(returnModal || 'suppliers', true);
    renderHUD();
    saveGame();
  }

  function buyDecor(id) {
    const d = state.decorations.find(function (x) { return x.id === id; });
    if (!d || d.bought) return;
    if (!isDecorUnlocked(d, state.restClass)) {
      const reqRank = d.unlockRank || d.rank || 'F';
      modalNotice = { text: '「' + (d.supplier || '裝潢商') + '」需茶樓達 ' + reqRank + ' 級方可解鎖訂購！', kind: 'warn' };
      openModal('suppliers', true);
      return;
    }
    state.pendingSupplierBill += d.cost;
    state.ambience += d.ambience;
    const cap = CLASS_SCORE_CAP[state.restClass] || 100;
    const bonus = d.scoreBonus || 0;
    state.score = Math.min(cap, state.score + bonus);
    d.bought = true;
    addLog('向「' + (d.supplier || '裝潢商') + '」訂購「' + d.name + '」，環境值 +' + d.ambience + '，評分 +' + bonus + '（月底記帳 ' + formatNum(d.cost) + ' 銅錢）。');
    modalNotice = { text: '已訂購「' + d.name + '」，環境值 +' + d.ambience + '、茶樓評分 +' + bonus + '！（月底記帳 ' + formatNum(d.cost) + ' 銅錢）', kind: 'ok' };
    openModal('suppliers', true);
    renderHUD();
    saveGame();
  }

  function upgradeDish(id) {
    const d = state.menu.find(function (x) { return x.id === id; });
    if (!d) return;
    const lv = Math.max(1, Number(d.level) || 1);
    if (lv >= DISH_MAX_LEVEL) {
      modalNotice = { text: '「' + d.name + '」已達最高等級！', kind: 'warn' };
      openModal('kitchen', true);
      return;
    }
    const cost = getDishUpgradeCost(d);
    const costLabel = formatTierCost(cost, d.rank);
    if (state.money < cost) {
      modalNotice = { text: '財富不足！升級「' + d.name + '」需要 ' + costLabel + '。', kind: 'warn' };
      openModal('kitchen', true);
      return;
    }
    const delta = getDishUpgradeDelta(d);
    state.money -= cost;
    d.level = lv + 1;
    d.price += delta;
    addLog('菜譜升級！「' + d.name + '」升至 Lv.' + d.level + '，售價提升至 ' + d.price + ' 銅（花費 ' + costLabel + '）。');
    modalNotice = { text: '「' + d.name + '」升級至 Lv.' + d.level + '！售價 +' + delta + ' 銅 → ' + d.price + ' 銅（花費 ' + costLabel + '）。', kind: 'ok' };
    openModal('kitchen', true);
    renderHUD();
    saveGame();
  }

  function hireStaff(role) {
    const cost = role === 'chef' ? 600 : 500;
    const targetModal = role === 'chef' ? 'kitchen' : 'waiters';
    const limits = getClassLimits(state.restClass);
    const curCount = role === 'chef' ? state.chefs.length : state.waiters.length;
    const maxCount = role === 'chef' ? limits.maxChefs : limits.maxWaiters;
    if (curCount >= maxCount) {
      modalNotice = {
        text: state.restClass + ' 級茶樓' + (role === 'chef' ? '廚師' : '跑堂') + '編制已滿（' + curCount + '/' + maxCount + '），請晉升茶樓等級以解鎖更多名額！',
        kind: 'warn'
      };
      openModal(targetModal, true);
      return;
    }
    if (state.money < cost) {
      modalNotice = { text: '銅錢不足！招募新夥伴需要 ' + formatNum(cost) + ' 銅錢。', kind: 'warn' };
      openModal(targetModal, true);
      return;
    }
    const pool = role === 'chef' ? WATER_MARGIN_POOL : RED_CHAMBER_POOL;
    const used = state.chefs.concat(state.waiters).map(function (x) { return x.name; });
    const avail = pool.filter(function (n) { return used.indexOf(n) === -1; });
    const name = avail.length ? avail[0] : (role === 'chef' ? '新進好漢' : '新進丫鬟');
    state.money -= cost;
    if (role === 'chef') {
      const chef = { id: 'c' + Date.now(), name: name, role: 'chef', stats: { spd: 20, skill: 24, knowledge: 18, teamwork: 20 }, salary: 0, exp: 0 };
      chef.salary = calcStaffSalary(chef);
      state.chefs.push(chef);
      addLog('招募新廚師「' + name + '」加入後廚。');
      modalNotice = { text: '招募新廚師「' + name + '」成功！（等級 ' + calcRank(chef.stats) + '，月薪 ' + chef.salary + '）', kind: 'ok' };
    } else {
      const waiter = { id: 'w' + Date.now(), name: name, role: 'waiter', stats: { spd: 26, skill: 22, management: 20, teamwork: 22 }, salary: 0, exp: 0 };
      waiter.salary = calcStaffSalary(waiter);
      state.waiters.push(waiter);
      addLog('招募新跑堂「' + name + '」加入前廳。');
      modalNotice = { text: '招募新跑堂「' + name + '」成功！（等級 ' + calcRank(waiter.stats) + '，月薪 ' + waiter.salary + '）', kind: 'ok' };
    }
    if (window.TeahouseFloor) window.TeahouseFloor.syncStaff();
    openModal(targetModal, true);
    renderHUD();
    saveGame();
  }

  function startRename(role, id) {
    editingStaffKey = role + ':' + id;
    openModal(role === 'chef' ? 'kitchen' : 'waiters', true);
    const input = document.querySelector('#modal-body .inline-rename-input');
    if (input) {
      input.focus();
      input.select();
    }
  }

  function saveRename(role, id) {
    const arr = role === 'chef' ? state.chefs : state.waiters;
    const p = arr.find(function (x) { return x.id === id; });
    const targetModal = role === 'chef' ? 'kitchen' : 'waiters';
    const input = document.querySelector('#modal-body .inline-rename-input');
    if (p && input) {
      const next = input.value.trim().slice(0, 8);
      if (next) {
        const oldName = p.name;
        p.name = next;
        addLog('夥伴「' + oldName + '」更名為「' + p.name + '」。');
        modalNotice = { text: '已將「' + oldName + '」更名為「' + p.name + '」。', kind: 'ok' };
        if (window.TeahouseFloor) window.TeahouseFloor.syncStaff();
        saveGame();
        renderHUD();
      }
    }
    editingStaffKey = null;
    openModal(targetModal, true);
  }

  function cancelRename(role) {
    editingStaffKey = null;
    openModal(role === 'chef' ? 'kitchen' : 'waiters', true);
  }

  // ── Weekly Cycle, Random Events, Month-End & Newspaper ──
  function handleSimTick(simDt) {
    const startScreen = document.getElementById('start-screen');
    if (startScreen && startScreen.classList.contains('active')) return;
    const modalOpen = document.getElementById('modal-backdrop').classList.contains('active');
    const mapOpen = document.getElementById('city-map-view').classList.contains('active');
    if (modalOpen || mapOpen) return;

    state.weekProgress = (Number(state.weekProgress) || 0) + simDt / WEEK_DURATION_SEC;
    const fill = document.getElementById('week-progress-fill');
    if (fill) {
      const pct = Math.min(100, Math.max(4, state.weekProgress * 100));
      fill.style.width = pct.toFixed(1) + '%';
    }
    if (state.weekProgress >= 1) {
      state.weekProgress = 0;
      completeCurrentWeek(true);
    }
  }

  function completeCurrentWeek(isAuto) {
    if (isAuto) {
      const avgChef = state.chefs.reduce(function (a, c) { return a + avgStats(c.stats); }, 0) / Math.max(1, state.chefs.length);
      const passiveScore = Math.max(2, Math.min(6, Math.round(state.ambience * 0.1 + avgChef * 0.08)));
      const cap = CLASS_SCORE_CAP[state.restClass];
      state.score = Math.min(cap, state.score + passiveScore);

      if (state.week < 4) {
        if (window.TeahouseBank) window.TeahouseBank.tickMarket(false);
        addLog(formatChineseDate(state.month, state.week) + '結束，口碑評分 +' + passiveScore + '。');
        state.week++;
        spawnFloatingBubble(formatChineseDate(state.month, state.week), 0.5, 0.36, 'order');

        if (!state.activeEvent && Math.random() < 0.45) {
          const ev = RANDOM_EVENTS[Math.floor(Math.random() * RANDOM_EVENTS.length)];
          state.activeEvent = Object.assign({}, ev, { advanceAfter: false });
          addLog('前廳傳來消息：突發事件「' + ev.title + '」。');
          spawnFloatingBubble('突發事件：' + ev.title, 0.5, 0.44, '');
        }
        renderHUD();
        saveGame();
        maybePromptClassUpgrade();
      } else {
        doMonthEnd();
      }
    }
  }

  function advanceWeek() {
    if (state.activeEvent && state.activeEvent.advanceAfter) {
      showRandomEventModal(state.activeEvent, lastWeeklySummary);
      return;
    }

    const remainingRatio = Math.max(0.4, 1 - (Number(state.weekProgress) || 0));
    const tableFactor = 0.65 + getClassLimits(state.restClass).tables * 0.12;
    state.weekProgress = 0;
    if (window.TeahouseBank) window.TeahouseBank.tickMarket(false);

    const activeDishes = state.menu.filter(function (d) { return d.unlocked && d.enabled; });
    let revenue = 0;
    let soldCount = 0;

    activeDishes.forEach(function (d) {
      const mult = state.trends.mult[d.cat] || 1;
      const baseDemand = Math.max(1, Math.floor((2 + Math.random() * 3) * mult * remainingRatio * tableFactor));
      const canSell = Math.min(baseDemand, getDishMinStock(d));
      if (canSell > 0) {
        consumeDishStock(d, canSell);
        d.sold += canSell;
        revenue += canSell * d.price;
        soldCount += canSell;
      }
    });

    const avgChef = state.chefs.reduce(function (a, c) { return a + avgStats(c.stats); }, 0) / Math.max(1, state.chefs.length);
    const avgWaiter = state.waiters.reduce(function (a, w) { return a + avgStats(w.stats); }, 0) / Math.max(1, state.waiters.length);
    const tips = Math.floor(soldCount * (avgWaiter * 0.4));
    const totalGain = revenue + tips;
    state.money += totalGain;
    state.monthlyRevenue = (Number(state.monthlyRevenue) || 0) + totalGain;
    state.monthlyDishesSold = (Number(state.monthlyDishesSold) || 0) + soldCount;

    const scoreGain = soldCount > 0
      ? Math.max(4, Math.floor((soldCount * 1.4) + (state.ambience * 0.2) + (avgChef * 0.15)))
      : 0;
    const cap = CLASS_SCORE_CAP[state.restClass];
    state.score = Math.min(cap, state.score + scoreGain);

    if (soldCount > 0) {
      addLog('本週售出 ' + soldCount + ' 道菜，收入 ' + formatNum(totalGain) + ' 銅錢，評分 +' + scoreGain + '。');
      spawnFloatingBubble('本週結算 +' + formatNum(totalGain) + '文', 0.5, 0.4, 'coin');
    } else {
      addLog('本週食材不足，後廚未能出菜（售出 0 道，收入 0 銅錢）。');
      spawnFloatingBubble('食材不足，後廚未能出菜！', 0.5, 0.4, '');
    }

    const ev = RANDOM_EVENTS[Math.floor(Math.random() * RANDOM_EVENTS.length)];
    lastWeeklySummary = { rev: totalGain, sold: soldCount, scoreGain: scoreGain };
    state.activeEvent = Object.assign({}, ev, { advanceAfter: true });
    renderHUD();
    saveGame();
    showRandomEventModal(state.activeEvent, lastWeeklySummary);
  }

  function showRandomEventModal(ev, summary) {
    activeModalType = 'event';
    document.getElementById('modal-title').textContent = formatChineseDate(state.month, state.week) + ' — 突發事件';
    const body = document.getElementById('modal-body');
    const summaryHtml = summary
      ? '<div class="panel-box"><div>本週售出 <b>' + summary.sold + '</b> 份料理，總營收 <b>' + formatNum(summary.rev) + '</b> 銅錢，評分 <b>+' + summary.scoreGain + '</b>。</div></div>'
      : '';
    body.innerHTML = summaryHtml + renderActiveEventMarkup(ev);
    document.getElementById('modal-backdrop').classList.add('active');
    renderEventToast();
  }

  function resolveEvent(idx) {
    const ev = state.activeEvent;
    if (!ev || !ev.options[idx]) return;
    const opt = ev.options[idx];
    const shouldAdvance = Boolean(ev.advanceAfter);
    let ok = true;
    if (opt.safe) {
      ok = true;
    } else if (opt.cost) {
      if (state.money < opt.cost) ok = false;
      else state.money -= opt.cost;
    } else if (opt.check) {
      const checkInfo = getEventCheckSummary(opt.check);
      ok = checkInfo ? (checkInfo.bestVal + Math.random() * 12 >= opt.target) : false;
    }

    const cap = CLASS_SCORE_CAP[state.restClass];
    if (ok) {
      const rewardCash = Number(opt.okMoney) || 0;
      state.money += rewardCash;
      if (rewardCash > 0) state.monthlyRevenue = (Number(state.monthlyRevenue) || 0) + rewardCash;
      state.score = Math.min(cap, state.score + opt.okScore);
      const msg = '事件「' + ev.title + '」處理成功！銅錢 +' + rewardCash + '，評分 +' + opt.okScore + '。';
      addLog(msg);
      modalNotice = { text: msg, kind: 'ok' };
      spawnFloatingBubble('事件成功 評分+' + opt.okScore, 0.5, 0.38, 'order');
    } else {
      state.score = Math.max(0, state.score + opt.failScore);
      const msg = '事件「' + ev.title + '」處理失敗！評分 ' + opt.failScore + '。';
      addLog(msg);
      modalNotice = { text: msg, kind: 'warn' };
      spawnFloatingBubble('事件失誤 評分' + opt.failScore, 0.5, 0.38, '');
    }

    state.activeEvent = null;

    if (shouldAdvance) {
      lastWeeklySummary = null;
      if (state.week < 4) {
        state.week++;
        closeModal();
        checkClassUpgradePrompt();
      } else {
        doMonthEnd();
      }
    } else {
      openModal('waiters', true);
    }
    renderHUD();
    saveGame();
  }

  function doMonthEnd() {
    const settledMonth = state.month;
    const chefSalary = state.chefs.reduce(function (a, p) {
      p.salary = calcStaffSalary(p);
      return a + p.salary;
    }, 0);
    const waiterSalary = state.waiters.reduce(function (a, p) {
      p.salary = calcStaffSalary(p);
      return a + p.salary;
    }, 0);
    const salaryTotal = chefSalary + waiterSalary;
    const rent = CLASS_RENT[state.restClass];
    const suppBill = state.pendingSupplierBill;
    const loanInterest = window.TeahouseBank ? window.TeahouseBank.calcMonthlyLoanInterest() : 0;
    const totalExpense = salaryTotal + rent + suppBill + loanInterest;
    const income = Number(state.monthlyRevenue) || 0;
    const dishesSold = Number(state.monthlyDishesSold) || 0;
    const netProfit = income - totalExpense;

    state.money -= totalExpense;
    state.pendingSupplierBill = 0;
    state.monthlyRevenue = 0;
    state.monthlyDishesSold = 0;
    state.weekProgress = 0;

    // Shuffle all ingredient categories into hot (+40%), warm (+15%), neutral (0%), cold (-20%)
    const cats = ING_KEYS.slice();
    for (let i = cats.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = cats[i];
      cats[i] = cats[j];
      cats[j] = tmp;
    }
    const hot = cats[0];
    const warm = cats[1];
    const cold = cats[cats.length - 1];
    state.trends.mult = {};
    ING_KEYS.forEach(function (k) { state.trends.mult[k] = 1.0; });
    state.trends.mult[hot] = 1.4;
    state.trends.mult[warm] = 1.15;
    state.trends.mult[cold] = 0.8;

    const storyPool = NEWSPAPER_STORIES[hot] || [];
    const pick = storyPool.length ? storyPool[Math.floor(Math.random() * storyPool.length)] : null;
    state.trends.headline = pick
      ? pick.headline
      : '本月熱話：' + ING_LABELS[hot] + '料理大受歡迎（+40%），' + ING_LABELS[cold] + '稍顯冷清（-20%）！';
    state.trends.subline = pick
      ? pick.subline + '（熱賣：' + ING_LABELS[hot] + ' +40% ／ 暢銷：' + ING_LABELS[warm] + ' +15% ／ 偏冷：' + ING_LABELS[cold] + ' -20%）'
      : '下月來客偏好已隨報紙報導更新，請掌櫃適時調整菜單與庫存。';

    state.month++;
    state.week = 1;
    if (window.TeahouseBank) window.TeahouseBank.tickMarket(true);
    addLog(formatChineseMonth(settledMonth, true) + '底結算：營收 +' + formatNum(income) + '，支出 -' + formatNum(totalExpense) + '（薪資' + salaryTotal + '／租金' + rent + '／供應商' + suppBill + (loanInterest > 0 ? '／借貸利息' + loanInterest : '') + '），淨利 ' + (netProfit >= 0 ? '+' : '') + formatNum(netProfit) + '。');

    const deficitHtml = state.money < 0
      ? '<div class="upgrade-warning" style="margin-top:8px;">財富出現赤字（' + escapeHtml(formatCurrency(state.money)) + '），請儘速接客或調整菜單止損！</div>'
      : '';

    activeModalType = 'month-end';
    document.getElementById('modal-title').textContent = state.restaurantName + ' — ' + formatChineseMonth(settledMonth, true) + '底結算與客棧風雲報';
    document.getElementById('modal-body').innerHTML =
      '<div class="panel-box">' +
        '<h4>' + formatChineseMonth(settledMonth, true) + '帳單明細（共售出 ' + dishesSold + ' 份佳餚）</h4>' +
        '<div class="ledger-list">' +
          '<div class="ledger-row"><span>本月堂食與週結營收</span><span class="ledger-amount pos">+' + formatNum(income) + ' 銅錢</span></div>' +
          '<div class="ledger-row"><span>廚師薪資（' + state.chefs.length + ' 人，依 F→SS 等級）</span><span class="ledger-amount neg">-' + formatNum(chefSalary) + ' 銅錢</span></div>' +
          '<div class="ledger-row"><span>跑堂薪資（' + state.waiters.length + ' 人，依 F→SS 等級）</span><span class="ledger-amount neg">-' + formatNum(waiterSalary) + ' 銅錢</span></div>' +
          '<div class="ledger-row"><span>茶樓租金（' + escapeHtml(state.restClass) + ' 級）</span><span class="ledger-amount neg">-' + formatNum(rent) + ' 銅錢</span></div>' +
          '<div class="ledger-row"><span>供應商月底記帳</span><span class="ledger-amount neg">-' + formatNum(suppBill) + ' 銅錢</span></div>' +
          (loanInterest > 0 ? '<div class="ledger-row"><span>錢莊借貸月息</span><span class="ledger-amount neg">-' + escapeHtml(formatCurrency(loanInterest)) + '</span></div>' : '') +
          '<div class="ledger-row total"><span>本月淨利</span><span class="ledger-amount ' + (netProfit >= 0 ? 'pos' : 'neg') + '">' + (netProfit >= 0 ? '+' : '') + formatNum(netProfit) + ' 銅錢</span></div>' +
        '</div>' +
        deficitHtml +
      '</div>' +
      renderNewspaperMarkup() +
      '<div style="display:flex;justify-content:flex-end;">' +
        '<button type="button" class="btn btn-jade" data-action="close-modal-check-upgrade">迎向' + formatChineseMonth(state.month) + '</button>' +
      '</div>';
    document.getElementById('modal-backdrop').classList.add('active');
    renderHUD();
    saveGame();
  }

  function openClassUpgradeModal(isManual, preserveNotice) {
    if (!preserveNotice) modalNotice = null;
    const cap = CLASS_SCORE_CAP[state.restClass] || 100;
    const idx = RANKS.indexOf(state.restClass);
    const isMax = idx >= RANKS.length - 1;
    activeModalType = 'upgrade';
    document.getElementById('modal-title').textContent = state.restaurantName + ' — 茶樓評級與晉升';
    const body = document.getElementById('modal-body');

    if (isMax) {
      const ssLimits = CLASS_LIMITS.SS;
      body.innerHTML =
        renderNoticeMarkup() +
        '<div class="upgrade-hero">' +
          '<span class="rank-badge rank-SS">SS</span>' +
        '</div>' +
        '<div class="panel-box" style="text-align:center;">' +
          '<h4>天下第一樓！已達最高評級 SS</h4>' +
          '<div style="font-size:13px;color:var(--ink-muted);">目前評分：<b>' + state.score + '</b> ｜ 開放桌數：<b>' + ssLimits.tables + ' 桌</b> ｜ 編制：<b>' + ssLimits.maxChefs + ' 廚 / ' + ssLimits.maxWaiters + ' 堂</b> ｜ 單項庫容：<b>' + ssLimits.maxStock + ' 份</b> ｜ 農田：<b>' + ssLimits.farmSlots + ' 格</b> ｜ 每月租金：<b>' + formatNum(CLASS_RENT.SS) + '</b> 銅錢</div>' +
        '</div>' +
        '<div style="display:flex;justify-content:flex-end;">' +
          '<button type="button" class="btn btn-jade" data-action="close-modal">關閉</button>' +
        '</div>';
      document.getElementById('modal-backdrop').classList.add('active');
      return;
    }

    const nextRank = RANKS[idx + 1];
    const cost = CLASS_UPGRADE_COST[state.restClass];
    const nextCap = CLASS_SCORE_CAP[nextRank];
    const nextRent = CLASS_RENT[nextRank];
    const curLimits = getClassLimits(state.restClass);
    const nextLimits = getClassLimits(nextRank);
    const newlyUnlockedDecor = state.decorations.filter(function (d) { return (d.unlockRank || d.rank) === nextRank; });
    const newlyChallengeDishes = state.menu.filter(function (d) { return d.rank === nextRank && !d.unlocked; });
    const scoreReady = state.score >= cap;
    const cashReady = state.money >= cost;
    const canPromote = scoreReady && cashReady;

    if (!isManual) upgradePromptShownForClass = state.restClass;

    let statusNote = '';
    if (!scoreReady) {
      statusNote = '<div class="upgrade-warning">評分尚未達標（還差 ' + (cap - state.score) + ' 分），請多招待賓客或完成突發事件與裝潢！</div>';
    } else if (!cashReady) {
      statusNote = '<div class="upgrade-warning">財富不足（需 ' + escapeHtml(formatTierCost(cost, state.restClass)) + '，尚差 ' + escapeHtml(formatCurrency(cost - state.money)) + '），存夠後可隨時點擊頂部等級徽章晉升。</div>';
    }

    body.innerHTML =
      renderNoticeMarkup() +
      '<div class="upgrade-hero">' +
        '<span class="rank-badge rank-' + escapeHtml(state.restClass) + '">' + escapeHtml(state.restClass) + '</span>' +
        '<span class="upgrade-arrow">➔</span>' +
        '<span class="rank-badge rank-' + escapeHtml(nextRank) + '">' + escapeHtml(nextRank) + '</span>' +
      '</div>' +
      '<div class="upgrade-grid">' +
        '<div class="upgrade-stat"><span>目前評分 / 晉升門檻</span><strong>' + state.score + ' / ' + cap + '</strong></div>' +
        '<div class="upgrade-stat"><span>晉升費用 / 現有財富</span><strong>' + escapeHtml(formatTierCost(cost, state.restClass)) + ' / ' + escapeHtml(formatCurrency(state.money)) + '</strong></div>' +
        '<div class="upgrade-stat"><span>開放桌數</span><strong>' + curLimits.tables + ' 桌 ➔ ' + nextLimits.tables + ' 桌</strong></div>' +
        '<div class="upgrade-stat"><span>員工編制上限</span><strong>' + curLimits.maxChefs + '廚 ' + curLimits.maxWaiters + '堂 ➔ ' + nextLimits.maxChefs + '廚 ' + nextLimits.maxWaiters + '堂</strong></div>' +
        '<div class="upgrade-stat"><span>單項食材庫容</span><strong>' + curLimits.maxStock + ' 份 ➔ ' + nextLimits.maxStock + ' 份</strong></div>' +
        '<div class="upgrade-stat"><span>晉升後評分上限</span><strong>' + cap + ' ➔ ' + nextCap + '</strong></div>' +
        '<div class="upgrade-stat"><span>每月茶樓租金</span><strong>' + formatNum(CLASS_RENT[state.restClass]) + ' ➔ ' + formatNum(nextRent) + '</strong></div>' +
        (newlyUnlockedDecor.length
          ? '<div class="upgrade-stat"><span>解鎖裝潢供應商</span><strong>' + escapeHtml(newlyUnlockedDecor.map(function (d) { return d.supplier + '（' + d.name + '）'; }).join('、')) + '</strong></div>'
          : '') +
        (nextLimits.farmSlots > curLimits.farmSlots
          ? '<div class="upgrade-stat"><span>農田可開墾格數</span><strong>' + curLimits.farmSlots + ' 格 ➔ ' + nextLimits.farmSlots + ' 格（+' + (nextLimits.farmSlots - curLimits.farmSlots) + ' 格）</strong></div>'
          : '') +
        (newlyChallengeDishes.length
          ? '<div class="upgrade-stat"><span>可挑戰解鎖菜譜</span><strong>' + escapeHtml(newlyChallengeDishes.map(function (d) { return d.name; }).join('、')) + '</strong></div>'
          : '') +
        '<div class="upgrade-stat"><span>香料增香試煉</span><strong>晉升後刷新 ' + SPICE_TETRIS_PER_RANK + ' 次</strong></div>' +
        '<div class="upgrade-stat"><span>報紙頭版廣告</span><strong>晉升後刷新 ' + NEWSPAPER_AD_PER_RANK + ' 次</strong></div>' +
        (BANK_LOAN_TIERS && BANK_LOAN_TIERS[state.restClass] && BANK_LOAN_TIERS[nextRank]
          ? '<div class="upgrade-stat"><span>錢莊借貸額度與利率</span><strong>' + escapeHtml(formatCurrency(BANK_LOAN_TIERS[state.restClass].amount)) + ' (' + (BANK_LOAN_TIERS[state.restClass].rate * 100).toFixed(1).replace(/\.0$/, '') + '%) ➔ ' + escapeHtml(formatCurrency(BANK_LOAN_TIERS[nextRank].amount)) + ' (' + (BANK_LOAN_TIERS[nextRank].rate * 100).toFixed(1).replace(/\.0$/, '') + '%) · 刷新 ' + BANK_LOANS_PER_RANK + ' 次</strong></div>'
          : '') +
      '</div>' +
      statusNote +
      '<div style="display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap;">' +
        '<button type="button" class="btn btn-wood" data-action="close-modal">稍後再議</button>' +
        '<button type="button" class="btn btn-jade" data-action="confirm-class-upgrade"' + (canPromote ? '' : ' disabled') + '>' +
          '支付 ' + escapeHtml(formatTierCost(cost, state.restClass)) + ' 晉升「' + escapeHtml(nextRank) + ' 級」' +
        '</button>' +
      '</div>';
    document.getElementById('modal-backdrop').classList.add('active');
  }

  function confirmClassUpgrade() {
    const cap = CLASS_SCORE_CAP[state.restClass] || 100;
    const idx = RANKS.indexOf(state.restClass);
    if (idx >= RANKS.length - 1 || state.score < cap) {
      openClassUpgradeModal(true, false);
      return;
    }
    const nextRank = RANKS[idx + 1];
    const cost = CLASS_UPGRADE_COST[state.restClass];
    const costLabel = formatTierCost(cost, state.restClass);
    if (state.money < cost) {
      modalNotice = { text: '財富不足，尚差 ' + formatCurrency(cost - state.money) + '（需 ' + costLabel + '）。', kind: 'warn' };
      openClassUpgradeModal(true, true);
      return;
    }
    const oldLimits = getClassLimits(state.restClass);
    state.money -= cost;
    state.restClass = nextRank;
    upgradePromptShownForClass = null;
    const newLimits = getClassLimits(nextRank);
    const newlyUnlockedDecor = state.decorations.filter(function (d) { return (d.unlockRank || d.rank) === nextRank; });
    const newlyChallengeDishes = state.menu.filter(function (d) { return d.rank === nextRank && !d.unlocked; });
    const farmDelta = newLimits.farmSlots - oldLimits.farmSlots;
    const extraParts = [];
    if (farmDelta > 0) extraParts.push('農田可點擴增 +' + farmDelta + ' 格（共 ' + newLimits.farmSlots + ' 格）');
    if (newlyUnlockedDecor.length) extraParts.push('解鎖裝潢供應商：' + newlyUnlockedDecor.map(function (d) { return d.supplier + '（' + d.name + '）'; }).join('、'));
    if (newlyChallengeDishes.length) extraParts.push('開放挑戰菜譜：' + newlyChallengeDishes.map(function (d) { return d.name; }).join('、'));
    const decorLogNote = extraParts.length ? '，並' + extraParts.join('，') : '';
    addLog('茶樓正式晉升為「' + nextRank + ' 級」（開放 ' + newLimits.tables + ' 桌，編制上限 ' + newLimits.maxChefs + ' 廚 / ' + newLimits.maxWaiters + ' 堂，單項庫容 ' + newLimits.maxStock + ' 份' + decorLogNote + '，費用 ' + costLabel + '）！');
    modalNotice = {
      text: '恭喜掌櫃！晉升「' + nextRank + ' 級」成功！開放 ' + newLimits.tables + ' 桌、編制擴至 ' + newLimits.maxChefs + ' 廚 / ' + newLimits.maxWaiters + ' 堂、單項庫容升至 ' + newLimits.maxStock + ' 份' + decorLogNote + '。',
      kind: 'ok'
    };
    spawnFloatingBubble('晉升 ' + nextRank + ' 級！開放' + newLimits.tables + '桌', 0.5, 0.36, 'coin');
    if (window.TeahouseFloor && typeof window.TeahouseFloor.onClassPromoted === 'function') {
      window.TeahouseFloor.onClassPromoted();
    }
    renderHUD();
    saveGame();
    openClassUpgradeModal(true, true);
  }

  function maybePromptClassUpgrade() {
    const cap = CLASS_SCORE_CAP[state.restClass];
    const idx = RANKS.indexOf(state.restClass);
    if (idx >= RANKS.length - 1 || state.score < cap) return;
    if (upgradePromptShownForClass === state.restClass) return;
    if (document.getElementById('modal-backdrop').classList.contains('active')) return;
    openClassUpgradeModal(false, false);
  }

  function checkClassUpgradePrompt() {
    maybePromptClassUpgrade();
  }

  // ── FF10-Style CTB RPG Battle Bridge ──
  function launchBattle(supplierId) {
    if (!window.TeahouseBattle) return;
    window.TeahouseBattle.start(supplierId, {
      onComplete: function () {
        renderHUD();
        renderCityMap();
        saveGame();
      },
      onClose: function () {
        closeModal();
        renderCityMap();
        maybePromptClassUpgrade();
      }
    });
  }

  function formatSavedTime(ts) {
    if (!ts) return '尚未存檔';
    try {
      const d = new Date(ts);
      const pad = function (n) { return String(n).padStart(2, '0'); };
      return d.getFullYear() + '/' + pad(d.getMonth() + 1) + '/' + pad(d.getDate()) +
        ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
    } catch (e) {
      return '已存檔';
    }
  }

  // ── Starting Page ──
  function renderStartScreen() {
    const save = getSaveSummary();
    const saveBox = document.getElementById('start-save-box');
    const contBtn = document.getElementById('start-continue-btn');
    const newBtn = document.getElementById('start-new-btn');
    const confirmBox = document.getElementById('start-confirm-box');
    const nameInput = document.getElementById('start-name-input');

    if (confirmBox) confirmBox.hidden = true;
    if (nameInput && !nameInput.value.trim()) nameInput.value = '有間茶樓';

    if (save) {
      if (saveBox) {
        saveBox.hidden = false;
        saveBox.innerHTML =
          '<div><strong>現有存檔：' + escapeHtml(save.restaurantName) + '</strong> <span class="rank-badge rank-' + escapeHtml(save.restClass) + ' rank-badge-sm">' + escapeHtml(save.restClass) + '</span></div>' +
          '<div>' + formatChineseDate(save.month, save.week, true) + ' ｜ 財富 ' + escapeHtml(formatCurrency(save.money)) + ' ｜ 評分 ' + save.score + '</div>' +
          '<div style="font-size:11px;color:var(--ink-muted);">上次存檔：' + escapeHtml(formatSavedTime(save.lastSavedAt)) + '</div>';
      }
      if (contBtn) contBtn.hidden = false;
      if (newBtn) newBtn.textContent = '重新開張（新遊戲）';
    } else {
      if (saveBox) saveBox.hidden = true;
      if (contBtn) contBtn.hidden = true;
      if (newBtn) newBtn.textContent = '開張營業';
    }
  }

  function enterContinuedGame() {
    loadGame();
    if (window.TeahouseFloor) window.TeahouseFloor.syncStaff();
    const screen = document.getElementById('start-screen');
    if (screen) screen.classList.remove('active');
    renderHUD();
    spawnFloatingBubble('歡迎回到 ' + state.restaurantName + '！', 0.5, 0.36, 'order');
  }

  function startFreshGame(customName) {
    const chosenName = (typeof customName === 'string' && customName.trim())
      ? customName.trim().slice(0, 14)
      : '有間茶樓';
    resetGame(chosenName);
    editingStaffKey = null;
    modalNotice = null;
    lastWeeklySummary = null;
    upgradePromptShownForClass = null;
    mapNotice = null;
    confirmingRestart = false;

    closeModal();
    const map = document.getElementById('city-map-view');
    const mapBtn = document.getElementById('map-toggle-btn');
    if (map && map.classList.contains('active')) {
      map.classList.remove('active');
      if (mapBtn) {
        mapBtn.classList.remove('is-active');
        const labelEl = mapBtn.querySelector('.hud-icon-label');
        if (labelEl) labelEl.textContent = '城鎮地圖';
      }
    }

    saveGame();
    if (window.TeahouseFloor && typeof window.TeahouseFloor.resetFloor === 'function') {
      window.TeahouseFloor.resetFloor();
    }
    const screen = document.getElementById('start-screen');
    if (screen) screen.classList.remove('active');
    renderHUD();
    spawnFloatingBubble(state.restaurantName + ' 開張大吉！', 0.5, 0.36, 'coin');
  }

  function returnToStartScreen() {
    saveGame();
    closeModal();
    const map = document.getElementById('city-map-view');
    const mapBtn = document.getElementById('map-toggle-btn');
    if (map && map.classList.contains('active')) {
      map.classList.remove('active');
      if (mapBtn) {
        mapBtn.classList.remove('is-active');
        const labelEl = mapBtn.querySelector('.hud-icon-label');
        if (labelEl) labelEl.textContent = '城鎮地圖';
      }
    }
    if (window.TeahouseFloor) window.TeahouseFloor.closeOrderSlip();
    renderStartScreen();
    const screen = document.getElementById('start-screen');
    if (screen) screen.classList.add('active');
    renderEventToast();
  }

  // ── Floor Module Bridge ──
  function spawnFloatingBubble(text, rx, ry, variant) {
    if (window.TeahouseFloor && typeof window.TeahouseFloor.spawnBubble === 'function') {
      window.TeahouseFloor.spawnBubble(text, rx, ry, variant);
    }
  }

  // ── Event Wiring ──
  function handleDelegatedAction(e) {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const action = btn.getAttribute('data-action');
    if (action === 'order-stock') {
      orderStock(btn.getAttribute('data-id'), Number(btn.getAttribute('data-mult')) || 1, 'suppliers');
    } else if (action === 'inv-order-stock') {
      orderStock(btn.getAttribute('data-id'), Number(btn.getAttribute('data-mult')) || 1, 'inventory');
    } else if (action === 'goto-map') {
      closeModal();
      const map = document.getElementById('city-map-view');
      if (!map.classList.contains('active')) toggleCityMap();
    } else if (action === 'buy-decor') {
      buyDecor(btn.getAttribute('data-id'));
    } else if (action === 'upgrade-dish') {
      upgradeDish(btn.getAttribute('data-id'));
    } else if (action === 'hire-staff') {
      hireStaff(btn.getAttribute('data-role'));
    } else if (action === 'start-rename') {
      startRename(btn.getAttribute('data-role'), btn.getAttribute('data-id'));
    } else if (action === 'save-rename') {
      e.preventDefault();
      saveRename(btn.getAttribute('data-role'), btn.getAttribute('data-id'));
    } else if (action === 'cancel-rename') {
      cancelRename(btn.getAttribute('data-role'));
    } else if (action === 'open-active-event') {
      if (state.activeEvent) {
        showRandomEventModal(state.activeEvent, state.activeEvent.advanceAfter ? lastWeeklySummary : null);
      }
    } else if (action === 'map-order-stock') {
      orderStockFromMap(btn.getAttribute('data-id'));
    } else if (action === 'toggle-dish') {
      const dishId = btn.getAttribute('data-id');
      const dish = state.menu.find(function (x) { return x.id === dishId; });
      if (dish && dish.unlocked) {
        dish.enabled = !dish.enabled;
        openModal('kitchen', true);
        renderHUD();
        saveGame();
      }
    } else if (action === 'dish-open-minesweeper') {
      const dishId = btn.getAttribute('data-id');
      const dish = state.menu.find(function (x) { return x.id === dishId; });
      if (dish && !dish.unlocked && isDishRankReached(dish, state.restClass) && window.TeahouseMinesweeper) {
        cleanupMinigames();
        window.TeahouseMinesweeper.start(dish.id, {
          onUpdate: function () {
            renderHUD();
            saveGame();
          },
          onBack: function () {
            openModal('kitchen', true);
          }
        });
      }
    } else if (action === 'ms-cell' || action === 'ms-toggle-flag' || action === 'ms-retry' || action === 'ms-back') {
      if (window.TeahouseMinesweeper) window.TeahouseMinesweeper.handleAction(action, btn);
    } else if (action === 'spice-open-tetris') {
      const returnModal = btn.getAttribute('data-return') || 'suppliers';
      if (window.TeahouseTetris) {
        const sp = window.TeahouseTetris.getSpiceStats();
        if (sp.remainingThisRank <= 0) {
          modalNotice = {
            text: state.restClass + ' 級的俄羅斯方塊增香已完成 ' + sp.maxPerRank + '/' + sp.maxPerRank + ' 次，請晉升茶樓等級以獲得新次數！',
            kind: 'warn'
          };
          openModal(returnModal, true);
          return;
        }
        cleanupMinigames();
        window.TeahouseTetris.start({
          onUpdate: function () {
            renderHUD();
            saveGame();
          },
          onBack: function () {
            openModal(returnModal, true);
          }
        });
      }
    } else if (action === 'newspaper-open-pacman') {
      if (window.TeahousePacman) {
        const adStats = window.TeahousePacman.getAdStats();
        if (adStats.remainingThisRank <= 0) {
          modalNotice = {
            text: state.restClass + ' 級的報紙頭版廣告已完成 ' + adStats.maxPerRank + '/' + adStats.maxPerRank + ' 次，請晉升茶樓等級以獲得新次數！',
            kind: 'warn'
          };
          openModal('newspaper', true);
          return;
        }
        cleanupMinigames();
        window.TeahousePacman.start({
          onUpdate: function () {
            renderHUD();
            saveGame();
          },
          onBack: function () {
            openModal('newspaper', true);
          }
        });
      }
    } else if (action === 'pacman-dir' || action === 'pacman-retry' || action === 'pacman-back') {
      if (window.TeahousePacman) window.TeahousePacman.handleAction(action, btn);
    } else if (action === 'spice-harvest') {
      const returnModal = btn.getAttribute('data-return') || 'suppliers';
      if (window.TeahouseTetris) {
        const res = window.TeahouseTetris.harvestSpice();
        modalNotice = res.addedToStock > 0
          ? { text: '成功領取香料 +' + res.addedToStock + ' 份入庫！' + (res.pendingReady > 0 ? '（尚有 ' + res.pendingReady + ' 份待庫房騰出空間）' : ''), kind: 'ok' }
          : { text: '香料庫房已滿，尚有 ' + res.pendingReady + ' 份暫存於工坊。', kind: 'warn' };
        renderHUD();
        saveGame();
        openModal(returnModal, true);
      }
    } else if (action === 'farm-open-sudoku' || action === 'farm-harvest-all' || action === 'farm-tile-info' ||
               action === 'sudoku-select' || action === 'sudoku-input' || action === 'sudoku-clear' ||
               action === 'sudoku-check' || action === 'sudoku-retry' || action === 'sudoku-back') {
      if (window.TeahouseFarm) window.TeahouseFarm.handleAction(action, btn);
    } else if (action === 'tetris-ctrl' || action === 'tetris-retry' || action === 'tetris-back') {
      if (window.TeahouseTetris) window.TeahouseTetris.handleAction(action, btn);
    } else if (action === 'resolve-event') {
      resolveEvent(Number(btn.getAttribute('data-index')));
    } else if (action === 'close-modal') {
      closeModal();
    } else if (action === 'save-restaurant-name') {
      e.preventDefault();
      saveRestaurantName();
    } else if (action === 'open-class-upgrade') {
      openClassUpgradeModal(true, false);
    } else if (action === 'switch-modal') {
      confirmingRestart = false;
      openModal(btn.getAttribute('data-modal-target'));
    } else if (action === 'manual-save') {
      saveGame();
      modalNotice = { text: '已成功存檔！（' + formatSavedTime(state.lastSavedAt) + '）', kind: 'ok' };
      openModal('settings', true);
    } else if (action === 'return-to-title') {
      returnToStartScreen();
    } else if (action === 'request-restart') {
      confirmingRestart = true;
      openModal('settings', true);
    } else if (action === 'cancel-restart') {
      confirmingRestart = false;
      openModal('settings', true);
    } else if (action === 'confirm-restart') {
      startFreshGame('有間茶樓');
    } else if (action === 'close-modal-check-upgrade') {
      closeModal();
      checkClassUpgradePrompt();
    } else if (action === 'confirm-class-upgrade') {
      confirmClassUpgrade();
    } else if (action === 'open-casino') {
      if (window.TeahouseCasino) {
        cleanupMinigames();
        window.TeahouseCasino.open(btn.getAttribute('data-tab') || 'blackjack', {
          onUpdate: function () {
            renderHUD();
            renderCityMap();
            saveGame();
          }
        });
      }
    } else if (action && action.indexOf('casino-') === 0) {
      if (window.TeahouseCasino) window.TeahouseCasino.handleAction(action, btn);
    } else if (action && action.indexOf('bank-') === 0) {
      if (window.TeahouseBank) window.TeahouseBank.handleAction(action, btn);
    } else if (action === 'start-battle') {
      launchBattle(btn.getAttribute('data-id'));
    } else if (action === 'battle-action') {
      if (window.TeahouseBattle) window.TeahouseBattle.handleAction(action, btn.getAttribute('data-type'));
    } else if (action === 'retry-battle') {
      if (window.TeahouseBattle) window.TeahouseBattle.handleAction(action, btn.getAttribute('data-id'));
    } else if (action === 'flee-battle' || action === 'close-battle') {
      if (window.TeahouseBattle) window.TeahouseBattle.handleAction(action);
    }
  }

  function bindEvents() {
    window.addEventListener('resize', function () {
      if (window.TeahouseFloor) window.TeahouseFloor.resize();
    });

    document.getElementById('rename-rest-btn').addEventListener('click', function () {
      openModal('overview');
    });

    document.querySelectorAll('[data-modal]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        openModal(btn.getAttribute('data-modal'));
      });
    });

    document.getElementById('event-hud-btn').addEventListener('click', function () {
      if (state.activeEvent) {
        showRandomEventModal(state.activeEvent, state.activeEvent.advanceAfter ? lastWeeklySummary : null);
      }
    });

    document.getElementById('class-pill').addEventListener('click', function () {
      openClassUpgradeModal(true, false);
    });

    document.getElementById('map-toggle-btn').addEventListener('click', toggleCityMap);
    document.getElementById('map-close-btn').addEventListener('click', toggleCityMap);
    document.getElementById('speed-btn').addEventListener('click', cycleSpeed);
    document.getElementById('next-week-btn').addEventListener('click', advanceWeek);

    document.getElementById('modal-close-btn').addEventListener('click', closeModal);
    document.getElementById('modal-backdrop').addEventListener('click', function (e) {
      if (e.target === e.currentTarget) closeModal();
    });

    const modalBody = document.getElementById('modal-body');
    modalBody.addEventListener('click', handleDelegatedAction);
    modalBody.addEventListener('submit', function (e) {
      if (e.target.closest('.overview-rename-form')) {
        e.preventDefault();
        saveRestaurantName();
        return;
      }
      const form = e.target.closest('.inline-rename-form');
      if (!form) return;
      e.preventDefault();
      saveRename(form.getAttribute('data-role'), form.getAttribute('data-id'));
    });
    modalBody.addEventListener('keydown', function (e) {
      const input = e.target.closest('.inline-rename-input');
      if (!input) return;
      const form = input.closest('.inline-rename-form');
      if (!form) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        cancelRename(form.getAttribute('data-role'));
      }
    });
    document.getElementById('city-districts-grid').addEventListener('click', handleDelegatedAction);
    document.getElementById('event-toast-layer').addEventListener('click', handleDelegatedAction);

    document.getElementById('start-continue-btn').addEventListener('click', enterContinuedGame);
    document.getElementById('start-new-btn').addEventListener('click', function () {
      if (hasSaveGame()) {
        const confirmBox = document.getElementById('start-confirm-box');
        if (confirmBox) confirmBox.hidden = false;
      } else {
        const nameInput = document.getElementById('start-name-input');
        startFreshGame(nameInput ? nameInput.value : '有間茶樓');
      }
    });
    document.getElementById('start-confirm-new-btn').addEventListener('click', function () {
      const nameInput = document.getElementById('start-name-input');
      startFreshGame(nameInput ? nameInput.value : '有間茶樓');
    });
    document.getElementById('start-cancel-new-btn').addEventListener('click', function () {
      const confirmBox = document.getElementById('start-confirm-box');
      if (confirmBox) confirmBox.hidden = true;
    });

    window.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        const startScreen = document.getElementById('start-screen');
        if (startScreen && startScreen.classList.contains('active')) return;
        const backdrop = document.getElementById('modal-backdrop');
        if (backdrop.classList.contains('active')) {
          closeModal();
        } else if (window.TeahouseFloor) {
          window.TeahouseFloor.closeOrderSlip();
        }
      }
    });
  }

  // ── Bootstrap ──
  bindEvents();
  loadGame();
  if (window.TeahouseFarm) {
    const farmInitRes = window.TeahouseFarm.tickGrowth();
    if (farmInitRes.changed) saveGame();
  }
  if (window.TeahouseTetris) {
    const spiceInitRes = window.TeahouseTetris.tickSpiceGrowth();
    if (spiceInitRes.changed) saveGame();
  }
  renderHUD();
  renderStartScreen();
  let bankTickCount = 0;
  window.setInterval(function () {
    const startScreen = document.getElementById('start-screen');
    if (startScreen && startScreen.classList.contains('active')) return;
    let changed = false;
    if (window.TeahouseFarm && window.TeahouseFarm.tickGrowth().changed) changed = true;
    if (window.TeahouseTetris && window.TeahouseTetris.tickSpiceGrowth().changed) changed = true;
    bankTickCount++;
    if (bankTickCount >= 3) {
      bankTickCount = 0;
      if (window.TeahouseBank) {
        window.TeahouseBank.tickMarket(false);
        changed = true;
      }
    }
    if (changed) {
      renderHUD();
      saveGame();
    }
  }, 10000);
  if (window.TeahouseFloor) {
    window.TeahouseFloor.init({
      canvas: document.getElementById('gameCanvas'),
      bubblesLayer: document.getElementById('bubbles-layer'),
      slipLayer: document.getElementById('order-slip-layer'),
      onSale: function () {
        renderHUD();
        saveGame();
        maybePromptClassUpgrade();
      },
      onTick: handleSimTick,
      onHudUpdate: renderHUD,
      onOpenSuppliers: function () {
        openModal('suppliers');
      },
      onPenalty: function () {
        renderHUD();
        saveGame();
      }
    });
  }
})();
