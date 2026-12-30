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
  const WANTED_BOSS_POINTS = TS.WANTED_BOSS_POINTS || {};
  const WANTED_BOUNTIES = TS.WANTED_BOUNTIES || [];
  const isWantedRankMet = TS.isWantedRankMet;
  const getWantedBountyCash = TS.getWantedBountyCash;
  const ensureWantedBoard = TS.ensureWantedBoard;
  const getClaimableBounties = TS.getClaimableBounties;
  const ensureMonthlyChronicle = TS.ensureMonthlyChronicle;
  const recordMonthlyBounty = TS.recordMonthlyBounty;
  const archiveMonthlyChronicle = TS.archiveMonthlyChronicle;
  const WEEK_DURATION_SEC = TS.WEEK_DURATION_SEC;
  const NEWSPAPER_STORIES = TS.NEWSPAPER_STORIES;
  const ING_KEYS = TS.ING_KEYS;
  const ING_LABELS = TS.ING_LABELS;
  const SPEED_MODES = TS.SPEED_MODES;
  const WATER_MARGIN_ALL = TS.WATER_MARGIN_ALL || [];
  const RED_CHAMBER_ALL = TS.RED_CHAMBER_ALL || [];
  const FESTIVAL_SS_CHEFS = TS.FESTIVAL_SS_CHEFS || [];
  const FESTIVAL_SS_WAITERS = TS.FESTIVAL_SS_WAITERS || [];
  const WATER_MARGIN_POOL = TS.WATER_MARGIN_POOL;
  const WATER_MARGIN_INMATES = TS.WATER_MARGIN_INMATES;
  const RED_CHAMBER_POOL = TS.RED_CHAMBER_POOL;
  const RED_CHAMBER_RECRUITS = TS.RED_CHAMBER_RECRUITS || [];
  const RANDOM_EVENTS = TS.RANDOM_EVENTS;
  const state = TS.state;
  const avgStats = TS.avgStats;
  const calcRank = TS.calcRank;
  const formatRankLabel = TS.formatRankLabel || function (r) { return String(r || ''); };
  const formatRestRankLabel = TS.formatRestRankLabel || formatRankLabel;
  const calcStaffSalary = TS.calcStaffSalary;
  const getStaffProfile = TS.getStaffProfile;
  const getClassLimits = TS.getClassLimits;
  const isDecorUnlocked = TS.isDecorUnlocked;
  const getDishIngredients = TS.getDishIngredients;
  const isDishRankReached = TS.isDishRankReached;
  const hasDishStock = TS.hasDishStock;
  const getDishMinStock = TS.getDishMinStock;
  const consumeDishStock = TS.consumeDishStock;
  const getDishUpgradeCost = TS.getDishUpgradeCost;
  const getDishUpgradeDelta = TS.getDishUpgradeDelta;
  const KITCHEN_EQUIPMENT_MAX_LEVEL = TS.KITCHEN_EQUIPMENT_MAX_LEVEL || 10;
  const KITCHEN_EQUIP_UPGRADES_PER_RANK = TS.KITCHEN_EQUIP_UPGRADES_PER_RANK || 2;
  const GUILD_MONTHLY_CANDIDATES = TS.GUILD_MONTHLY_CANDIDATES || 3;
  const ensureMonthlyGuildOffer = TS.ensureMonthlyGuildOffer;
  const getEquipmentUpgradeStats = TS.getEquipmentUpgradeStats;
  const getKitchenEquipmentUpgradeCost = TS.getKitchenEquipmentUpgradeCost;
  const getKitchenCookSpeedMult = TS.getKitchenCookSpeedMult;
  const getKitchenQualityMult = TS.getKitchenQualityMult;
  const KITCHEN_ROLE_KEYS = TS.KITCHEN_ROLE_KEYS || ['wok', 'prep', 'sauce', 'pass'];
  const KITCHEN_ROLES = TS.KITCHEN_ROLES || {};
  const getKitchenRoleSeats = TS.getKitchenRoleSeats;
  const getChefRoleScore = TS.getChefRoleScore;
  const getKitchenRoleCounts = TS.getKitchenRoleCounts;
  const ensureChefKitchenRoles = TS.ensureChefKitchenRoles;
  const setChefKitchenRole = TS.setChefKitchenRole;
  const getDishRequiredRoles = TS.getDishRequiredRoles;
  const getDishCookSpeedInfo = TS.getDishCookSpeedInfo;
  const getKitchenDeliverySpeedMult = TS.getKitchenDeliverySpeedMult;
  const getKitchenOverviewStats = TS.getKitchenOverviewStats;
  const WAITER_ROLE_KEYS = TS.WAITER_ROLE_KEYS || ['greet', 'serve', 'tea', 'cashier'];
  const WAITER_ROLES = TS.WAITER_ROLES || {};
  const getWaiterRoleSeats = TS.getWaiterRoleSeats;
  const getWaiterRoleScore = TS.getWaiterRoleScore;
  const getWaiterRoleCounts = TS.getWaiterRoleCounts;
  const ensureWaiterRoles = TS.ensureWaiterRoles;
  const setWaiterRole = TS.setWaiterRole;
  const getWaiterServiceStats = TS.getWaiterServiceStats;
  const STAMINA_MIN = TS.STAMINA_MIN || 100;
  const STAMINA_MAX = TS.STAMINA_MAX || 200;
  const normalizeStaffStamina = TS.normalizeStaffStamina;
  const getStaffStaminaFactor = TS.getStaffStaminaFactor;
  const FAVOR_MAX = TS.FAVOR_MAX || 100;
  const TAKEAWAY_MIN_QTY = TS.TAKEAWAY_MIN_QTY || 5;
  const TAKEAWAY_MAX_QTY = TS.TAKEAWAY_MAX_QTY || 10;
  const TAKEAWAY_REVENUE_BONUS = TS.TAKEAWAY_REVENUE_BONUS || 0.20;
  const getPartnerFavor = TS.getPartnerFavor || function () { return 0; };
  const getPartnerDiscountPct = TS.getPartnerDiscountPct || function () { return 0; };
  const addPartnerFavor = TS.addPartnerFavor || function () { return { before: 0, after: 0, gained: 0, discountPct: 0 }; };
  const getSupplierUnitCost = TS.getSupplierUnitCost || function (id) {
    const s = state.suppliers && state.suppliers[id];
    return s ? (Number(s.unitCost) || 0) : 0;
  };
  const getBattleParty = TS.getBattleParty;
  const setStaffDuty = TS.setStaffDuty;
  const applyAutoRestRoom = TS.applyAutoRestRoom;
  const setAllStaffOnDuty = TS.setAllStaffOnDuty;
  const getRestRoomStats = TS.getRestRoomStats;
  const formatCurrency = TS.formatCurrency;
  const formatTierCost = TS.formatTierCost;
  const CN_MONTHS = TS.CN_MONTHS;
  const CN_WEEKS = TS.CN_WEEKS;
  const CITY_FESTIVALS = TS.CITY_FESTIVALS;
  const toChineseNumber = TS.toChineseNumber;
  const formatChineseMonth = TS.formatChineseMonth;
  const isMidAutumnFestival = TS.isMidAutumnFestival;
  const formatChineseDate = TS.formatChineseDate;
  const formatNum = TS.formatNum;
  const addLog = TS.addLog;
  const saveGame = TS.saveGame;
  const loadGame = TS.loadGame;
  const hasSaveGame = TS.hasSaveGame;
  const getSaveSummary = TS.getSaveSummary;
  const resetGame = TS.resetGame;

  let editingStaffKey = null;
  let confirmingFireKey = null;
  let activeStaffCard = null;
  let guildTab = 'waiters';
  let helpTab = 'chars';
  let helpCharFilter = 'water';
  let helpTargetSection = null;
  let helpReturnModal = null;

  function renderHelpHintLink(sectionId, label, returnModal) {
    return (
      '<button type="button" class="help-redirect-pill" data-action="open-help-section" data-section="' +
      escapeHtml(sectionId) + '" data-return="' + escapeHtml(returnModal || '') + '">❔ ' +
      escapeHtml(label || '詳見幫助') + ' ↗</button>'
    );
  }

  function highlightHelpSection(sectionId) {
    if (!sectionId) return;
    window.requestAnimationFrame(function () {
      const target = document.getElementById('help-sec-' + sectionId);
      if (!target) return;
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      target.classList.remove('is-highlighted');
      void target.offsetWidth;
      target.classList.add('is-highlighted');
      window.setTimeout(function () {
        if (target) target.classList.remove('is-highlighted');
      }, 2400);
    });
  }

  function openHelpSection(sectionId, returnModal) {
    helpTab = 'guide';
    helpTargetSection = sectionId || null;
    helpReturnModal = returnModal || null;
    openModal('help', false);
    if (helpTargetSection) highlightHelpSection(helpTargetSection);
  }

  window.TeahouseHelp = {
    openSection: openHelpSection,
    renderHintLink: renderHelpHintLink
  };
  let modalNotice = null;
  let lastWeeklySummary = null;
  let upgradePromptShownForClass = null;
  let mapNotice = null;
  let confirmingRestart = false;
  let dockStaffRole = 'waiter'; // 'waiter' | 'chef'
  let dockCollapsed = false;

  function renderLogisticsTabs(active) {
    const items = [
      { key: 'suppliers', label: '商 · 供應商' },
      { key: 'inventory', label: '庫 · 庫存' },
      { key: 'farm', label: '田 · 農田' },
      { key: 'fishpool', label: '漁 · 魚塘' }
    ];
    return (
      '<div class="modal-group-tabs" role="tablist" aria-label="後勤管理">' +
        items.map(function (it) {
          return '<button type="button" class="modal-group-tab' + (active === it.key ? ' active' : '') + '" data-action="switch-modal" data-modal-target="' + it.key + '">' + it.label + '</button>';
        }).join('') +
      '</div>'
    );
  }

  function renderPersonnelTabs(active) {
    const items = [
      { key: 'kitchen', label: '廚 · 廚房' },
      { key: 'waiters', label: '堂 · 外堂' },
      { key: 'restroom', label: '歇 · 歇房' }
    ];
    return (
      '<div class="modal-group-tabs" role="tablist" aria-label="人事管理">' +
        items.map(function (it) {
          return '<button type="button" class="modal-group-tab' + (active === it.key ? ' active' : '') + '" data-action="switch-modal" data-modal-target="' + it.key + '">' + it.label + '</button>';
        }).join('') +
      '</div>'
    );
  }

  window.TeahouseMainTabs = {
    renderLogisticsTabs: renderLogisticsTabs,
    renderPersonnelTabs: renderPersonnelTabs
  };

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

  function renderGenderBadge(gender) {
    const g = gender === 'F' ? 'F' : 'M';
    return '<span class="gender-badge gender-' + g + '" title="' + (g === 'F' ? '女性' : '男性') + '">' + (g === 'F' ? '♀ 女' : '♂ 男') + '</span>';
  }

  function renderPortraitMarkup(staffObj, role, className, lazy, extraAttrs) {
    const name = staffObj && staffObj.name ? String(staffObj.name) : '？';
    const fb = name.slice(0, 1);
    const A = window.TeahouseAssets;
    if (!A || typeof A.renderAvatarHtml !== 'function') {
      return '<span class="' + escapeHtml(className) + '"' + (extraAttrs ? (' ' + extraAttrs) : '') + '>' + escapeHtml(fb) + '</span>';
    }
    return A.renderAvatarHtml({
      src: A.getStaffAvatar(staffObj, role),
      alt: name,
      fallbackText: fb,
      className: className,
      lazy: Boolean(lazy),
      attrs: extraAttrs || ''
    });
  }

  function renderMapCardArt(mapKey, alt) {
    const A = window.TeahouseAssets;
    return (A && typeof A.renderMapCardArtHtml === 'function') ? A.renderMapCardArtHtml(mapKey, alt) : '';
  }

  function renderSceneBanner(sceneKey, title, subtitle, extraClass) {
    const A = window.TeahouseAssets;
    return (A && typeof A.renderSceneBannerHtml === 'function') ? A.renderSceneBannerHtml(sceneKey, title, subtitle, extraClass) : '';
  }

  function renderIconMarkup(src, alt, fallback, className, lazy) {
    const A = window.TeahouseAssets;
    if (!A || typeof A.renderIconHtml !== 'function') {
      return fallback ? '<span class="' + escapeHtml(className) + '">' + escapeHtml(fallback) + '</span>' : '';
    }
    return A.renderIconHtml({
      src: src,
      alt: alt || '',
      fallbackText: fallback || '',
      className: className || 'item-art-thumb',
      lazy: Boolean(lazy)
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
    if (window.TeahousePinball && typeof window.TeahousePinball.cleanup === 'function') {
      window.TeahousePinball.cleanup();
    }
    if (window.TeahouseCasino && typeof window.TeahouseCasino.cleanup === 'function') {
      window.TeahouseCasino.cleanup();
    }
    if (window.TeahouseBank && typeof window.TeahouseBank.cleanup === 'function') {
      window.TeahouseBank.cleanup();
    }
    if (window.TeahouseFishPool && typeof window.TeahouseFishPool.cleanup === 'function') {
      window.TeahouseFishPool.cleanup();
    }
    if (window.TeahouseFestival && typeof window.TeahouseFestival.cleanup === 'function') {
      window.TeahouseFestival.cleanup();
    }
    const hadBattle = Boolean(state.battle || (window.TeahouseBattle && typeof window.TeahouseBattle.isActive === 'function' && window.TeahouseBattle.isActive()));
    if (window.TeahouseBattle && typeof window.TeahouseBattle.cleanup === 'function') {
      window.TeahouseBattle.cleanup();
    } else if (state.battle) {
      state.battle = null;
    }
    if (hadBattle) {
      saveGame();
      const mapEl = document.getElementById('city-map-view');
      if (mapEl && mapEl.classList.contains('active')) {
        renderCityMap();
      }
    }
  }

  // ── Top Bar & Split Bottom Dock Rendering ──
  function renderHUD() {
    document.getElementById('rest-name-display').textContent = state.restaurantName;
    document.getElementById('date-text').textContent = formatChineseDate(state.month, state.week);
    const progressPct = Math.min(100, Math.max(4, (Number(state.weekProgress) || 0) * 100));
    document.getElementById('week-progress-fill').style.width = progressPct.toFixed(1) + '%';
    const datePill = document.getElementById('date-pill');
    const dateCalHint = document.getElementById('date-cal-hint');
    const festNow = isMidAutumnFestival(state.month);
    if (datePill) {
      datePill.classList.toggle('festival-active', festNow);
      datePill.title = festNow
        ? '立秋 · 中秋節盛會進行中！點擊查看年度年曆與九龍城節慶'
        : '點擊查看年度節氣年曆與九龍城節慶活動';
    }
    if (dateCalHint) {
      dateCalHint.textContent = festNow ? '🏮' : '曆';
    }

    document.getElementById('money-text').textContent = formatCurrency(state.money);
    const moneyPill = document.getElementById('money-pill');
    if (moneyPill) {
      moneyPill.title = '匯率：1 金 = 1,000 銀 ｜ 1 銀 = 1,000 銅 ｜ 總計 ' + formatNum(state.money) + ' 銅';
    }
    const cap = CLASS_SCORE_CAP[state.restClass] || 100;
    document.getElementById('rest-score-text').textContent = state.score + '/' + cap;

    const badge = document.getElementById('rest-rank-badge');
    badge.textContent = formatRestRankLabel(state.restClass);
    badge.className = 'rank-badge rank-' + state.restClass;

    const limits = getClassLimits(state.restClass);
    const classPill = document.getElementById('class-pill');
    const isUpgradeReady = RANKS.indexOf(state.restClass) < RANKS.length - 1 && state.score >= cap;
    if (classPill) {
      classPill.classList.toggle('upgrade-ready', isUpgradeReady);
      classPill.title = '目前「' + formatRestRankLabel(state.restClass) + '」：開放 ' + limits.tables + ' 桌｜上限 ' + limits.maxChefs + ' 廚 / ' + limits.maxWaiters + ' 堂｜單項庫容 ' + limits.maxStock + ' 份｜農田 ' + limits.farmSlots + ' 格（點擊查看晉升）';
    }

    const speedMeta = getSpeedMeta(state.speed);
    const autoPaused = Boolean(window.TeahouseFloor && typeof window.TeahouseFloor.isPaused === 'function' && window.TeahouseFloor.isPaused());
    const speedBtn = document.getElementById('speed-btn');
    if (autoPaused && state.speed !== 0) {
      document.getElementById('speed-icon').textContent = '⏸';
      document.getElementById('speed-label').textContent = '自動暫停';
      speedBtn.classList.remove('is-active');
      speedBtn.title = '小遊戲或切換場景中，茶樓已自動暫停（返回茶樓即自動恢復 ' + speedMeta.label + '）';
    } else {
      document.getElementById('speed-icon').textContent = speedMeta.icon;
      document.getElementById('speed-label').textContent = speedMeta.label;
      speedBtn.classList.toggle('is-active', state.speed === 2);
      speedBtn.title = '切換速度 (1x / 2x / 暫停)';
    }

    const eventHudBtn = document.getElementById('event-hud-btn');
    if (eventHudBtn) {
      eventHudBtn.hidden = !state.activeEvent;
      if (state.activeEvent) {
        eventHudBtn.title = '突發事件：' + state.activeEvent.title + '（點擊立即處理）';
      }
    }

    const ambEl = document.getElementById('ambience-text');
    if (ambEl) ambEl.textContent = String(state.ambience || 0);

    const hasEmptyStock = ING_KEYS.some(function (k) { return (state.stock[k] || 0) <= 0; });
    const farmReady = Boolean(window.TeahouseFarm && window.TeahouseFarm.getStats().pendingReady > 0);
    const fishReady = Boolean(window.TeahouseFishPool && window.TeahouseFishPool.getStats().pendingReady > 0);
    const invBtn = document.querySelector('[data-modal="inventory"]');
    if (invBtn) invBtn.classList.toggle('has-alert', hasEmptyStock);
    const farmBtn = document.querySelector('[data-modal="farm"]');
    if (farmBtn) farmBtn.classList.toggle('has-alert', farmReady);
    const fishBtn = document.querySelector('[data-modal="fishpool"]');
    if (fishBtn) fishBtn.classList.toggle('has-alert', fishReady);
    const logisticsBtn = document.getElementById('logistics-hud-btn');
    if (logisticsBtn) {
      logisticsBtn.classList.toggle('has-alert', hasEmptyStock || farmReady || fishReady);
      logisticsBtn.title = hasEmptyStock
        ? '⚠ 有食材缺料！點擊進入後勤管理（供應商／庫存／農田／魚塘）'
        : (farmReady || fishReady)
          ? '農田／魚塘有待收成食材！點擊進入後勤管理'
          : '後勤管理：供應商／庫存／農田／魚塘';
    }

    const restBtn = document.getElementById('restroom-hud-btn');
    const rrStats = typeof getRestRoomStats === 'function' ? getRestRoomStats() : null;
    if (restBtn && rrStats) {
      restBtn.classList.toggle('has-alert', rrStats.lowStaminaOnDuty > 0);
      restBtn.title = rrStats.lowStaminaOnDuty > 0
        ? '⚠ 有 ' + rrStats.lowStaminaOnDuty + ' 位當值伙計體力偏低！點擊進入伙計歇房輪值'
        : '伙計歇房：值班 ' + (rrStats.onDutyChefs + rrStats.onDutyWaiters) + ' 人 · 休息 ' + (rrStats.restingChefs + rrStats.restingWaiters) + ' 人' + (rrStats.autoRotate ? '（自動輪值中）' : '');
    }
    const personnelBtn = document.getElementById('personnel-hud-btn');
    if (personnelBtn && rrStats) {
      personnelBtn.classList.toggle('has-alert', rrStats.lowStaminaOnDuty > 0);
      personnelBtn.title = rrStats.lowStaminaOnDuty > 0
        ? '⚠ 有 ' + rrStats.lowStaminaOnDuty + ' 位當值伙計體力偏低！點擊進入人事管理'
        : '人事管理：廚房／外堂／歇房';
    }

    const mapBtn = document.getElementById('map-toggle-btn');
    if (mapBtn) {
      const festStats = window.TeahouseFestival ? window.TeahouseFestival.getStats() : null;
      const festAlert = Boolean(festStats && festStats.hasPending);
      const bountyCount = typeof getClaimableBounties === 'function' ? getClaimableBounties().length : 0;
      mapBtn.classList.toggle('has-alert', festAlert || bountyCount > 0);
      if (bountyCount > 0 && festStats && festStats.active) {
        mapBtn.title = '⚖️ 廣南東道九龍司衙門有 ' + bountyCount + ' 項懸賞可領取！🏮 立秋中秋節盛會進行中！';
      } else if (bountyCount > 0) {
        mapBtn.title = '⚖️ 廣南東道九龍司衙門有 ' + bountyCount + ' 項通緝懸賞可領取！';
      } else if (festStats && festStats.active) {
        mapBtn.title = '🏮 立秋中秋節盛會進行中！快至「怡紅院」參加燈謎與對詩';
      } else {
        mapBtn.title = '開啟九龍城地圖';
      }
    }

    const bottomDock = document.getElementById('bottom-dock');
    if (bottomDock) bottomDock.classList.toggle('is-collapsed', dockCollapsed);
    const collapseIcon = document.getElementById('dock-collapse-icon');
    if (collapseIcon) collapseIcon.textContent = dockCollapsed ? '⌃' : '⌄';
    const roleLabel = document.getElementById('dock-role-label');
    if (roleLabel) roleLabel.textContent = dockStaffRole === 'chef' ? '廚師' : '跑堂';

    // Bottom-left Dock: Live Hybrid Ready-Dish Serving Queue (with fallback menu preview)
    const dishDock = document.getElementById('dock-dishes');
    const readyQueue = (window.TeahouseFloor && typeof window.TeahouseFloor.getReadyQueue === 'function')
      ? window.TeahouseFloor.getReadyQueue()
      : [];
    const unlockedDishes = state.menu.filter(function (d) { return d.unlocked; });

    if (readyQueue.length > 0) {
      dishDock.innerHTML = '<div class="dock-label is-clickable ready-mode" title="點擊待送菜牌可立即派跑堂急送（速度 +15% · 賞銀 +5文）">出菜佇列</div>';
      const qLabel = dishDock.querySelector('.dock-label');
      if (qLabel) qLabel.addEventListener('click', function () { openModal('menu'); });

      readyQueue.forEach(function (item) {
        const d = item.dish;
        const isRush = (item.readyAge || 0) > 1.2 || item.urgency < 0.45;
        const el = document.createElement('button');
        el.type = 'button';
        el.className = 'ready-dish-card' + (isRush ? ' rush-glow' : '') + (item.manualBoost ? ' boosted' : '');
        el.title = '點擊立即派跑堂急送至 ' + item.tableId + '桌（+15% 速度 · +5文賞銀）';
        el.innerHTML =
          '<div class="ready-dish-table">' + item.tableId + '<br/>桌</div>' +
          '<div class="ready-dish-body">' +
            (window.TeahouseAssets ? renderIconMarkup(window.TeahouseAssets.getDishArt(d.id), d.name, '🍲', 'ready-dish-art', false) : '<span class="ready-dish-emoji">🍲</span>') +
            '<div class="ready-dish-name">' + escapeHtml(d.name) + '</div>' +
          '</div>' +
          (isRush ? '<span class="ready-dish-rush-badge">急送</span>' : '');
        el.addEventListener('click', function () {
          if (window.TeahouseFloor && typeof window.TeahouseFloor.dispatchReadyDish === 'function') {
            window.TeahouseFloor.dispatchReadyDish(item.uid);
          }
        });
        dishDock.appendChild(el);
      });
    } else {
      dishDock.innerHTML = '<div class="dock-label is-clickable" title="出菜佇列候菜中 · 點擊開啟菜譜管理（已解鎖 ' + unlockedDishes.length + '/' + state.menu.length + ' 道）">候菜中</div>';
      const dishDockLabel = dishDock.querySelector('.dock-label');
      if (dishDockLabel) dishDockLabel.addEventListener('click', function () { openModal('menu'); });
      unlockedDishes.forEach(function (d) {
        const mult = state.trends.mult[d.cat] || 1;
        const stockCount = getDishMinStock(d);
        const lv = Math.max(1, Number(d.level) || 1);
        const isOutOfStock = !hasDishStock(d);
        const trendHtml = mult > 1.05 ? '<span class="dish-trend up">▲</span>' : mult < 0.95 ? '<span class="dish-trend down">▼</span>' : '';
        const el = document.createElement('div');
        el.className = 'dish-card ready-fallback' + (d.enabled ? '' : ' off') + (isOutOfStock ? ' out-of-stock' : '');
        el.title = isOutOfStock ? '部分食材已用盡，廚師無法製作' : (d.enabled ? '點擊暫停供應' : '點擊恢復供應');
        el.innerHTML =
          '<div class="dish-stock-badge' + (stockCount <= 3 ? ' low' : '') + '">' + (isOutOfStock ? '缺料' : ('可做 ' + stockCount)) + '</div>' +
          (window.TeahouseAssets ? renderIconMarkup(window.TeahouseAssets.getDishArt(d.id), d.name, '', 'dock-dish-art', false) : '') +
          '<div class="dish-name">' + escapeHtml(d.name) + '</div>' +
          '<div class="dish-sub"><span class="dish-lv-badge">Lv.' + lv + '</span> ' + d.price + '文 ' + trendHtml + '</div>';
        el.addEventListener('click', function () {
          d.enabled = !d.enabled;
          renderHUD();
          saveGame();
        });
        dishDock.appendChild(el);
      });
    }

    // Bottom-right Dock: Tall 仙劍客棧 2 Portrait Staff Cards filtered by role toggle
    const staffDock = document.getElementById('dock-staff');
    const activityMap = (window.TeahouseFloor && typeof window.TeahouseFloor.getStaffActivityMap === 'function')
      ? window.TeahouseFloor.getStaffActivityMap()
      : {};
    const dockList = dockStaffRole === 'chef' ? state.chefs : state.waiters;
    const dockTitleText = dockStaffRole === 'chef' ? '當值廚師' : '當值跑堂';
    staffDock.innerHTML = '<div class="dock-label is-clickable" title="點擊開啟伙計歇房輪值">' + dockTitleText + '</div>';
    const staffDockLabel = staffDock.querySelector('.dock-label');
    if (staffDockLabel) staffDockLabel.addEventListener('click', function () { openModal('restroom'); });

    dockList.forEach(function (p) {
      if (typeof normalizeStaffStamina === 'function') normalizeStaffStamina(p);
      const r = calcRank(p.stats);
      const prof = getStaffProfile(p);
      const lv = Math.max(1, Math.floor(Number(p.level) || 1));
      const isChef = p.role === 'chef';
      const isResting = p.onDuty === false;
      const stCur = Math.round(Number(p.stamina) || 0);
      const stMax = Math.max(STAMINA_MIN, Number(p.maxStamina) || 100);
      const stPct = Math.max(0, Math.min(100, Math.round((stCur / stMax) * 100)));
      const stCls = stPct <= 0 ? 'exhausted' : (stPct <= 25 ? 'low' : '');

      const act = activityMap[p.id] || null;
      let orbInner = '';
      let orbTitle = isResting ? '歇房休息中' : (isChef ? '後廚掌勺' : '前廳奉茶');
      let orbClass = 'staff-overhead-orb';
      if (isResting) {
        orbInner = '💤';
        orbClass += ' is-rest';
      } else if (act && act.dish && window.TeahouseAssets) {
        orbInner = renderIconMarkup(window.TeahouseAssets.getDishArt(act.dish.id), act.dish.name, '🍲', 'overhead-dish-art', false);
        orbTitle = act.label || act.dish.name;
        orbClass += ' is-dish';
      } else if (act && act.kind === 'order') {
        orbInner = '📜';
        orbTitle = act.label;
      } else if (act && act.kind === 'bill') {
        orbInner = '💰';
        orbTitle = act.label;
      } else {
        const orbMoveKey = isChef ? (p.kitchenRole || 'idle') : (p.waiterRole || 'walk');
        const orbArtSrc = (window.TeahouseAssets && typeof window.TeahouseAssets.getMovementArt === 'function')
          ? window.TeahouseAssets.getMovementArt(isChef ? 'chef' : 'waiter', orbMoveKey)
          : null;
        orbInner = orbArtSrc
          ? renderIconMarkup(orbArtSrc, orbMoveKey, isChef ? '🔥' : '🍵', 'overhead-dish-art', false)
          : (isChef ? '🔥' : '🍵');
      }

      const el = document.createElement('div');
      el.className = 'staff-card inn-card' + (isResting ? ' is-resting' : '');
      el.setAttribute('role', 'button');
      el.setAttribute('tabindex', '0');
      el.setAttribute('data-gender', prof.gender);
      el.title = prof.nickname + ' · ' + p.name + '（' + orbTitle + ' · 體力 ' + stCur + '/' + stMax + ' · Lv.' + lv + '）';
      el.innerHTML =
        '<div class="' + orbClass + '" title="' + escapeHtml(orbTitle) + '">' + orbInner + '</div>' +
        '<div class="inn-portrait-frame" data-gender="' + escapeHtml(prof.gender) + '">' +
          renderPortraitMarkup(p, p.role, 'inn-portrait-art ' + escapeHtml(p.role), false, '') +
          '<span class="inn-rank-corner rank-badge rank-' + escapeHtml(r) + ' rank-badge-sm">' + escapeHtml(formatRankLabel(r)) + '</span>' +
        '</div>' +
        '<div class="dock-stamina-bar inn-stamina" title="體力 ' + stCur + '/' + stMax + '"><div class="dock-stamina-fill ' + stCls + '" style="width:' + stPct + '%"></div></div>' +
        '<div class="inn-name-strip">' +
          '<span class="inn-name-text">' + escapeHtml(p.name) + '</span>' +
          '<span class="inn-lv-text">' + (isResting ? '休' : ('Lv.' + lv)) + '</span>' +
        '</div>';
      el.addEventListener('click', function () {
        openStaffCardModal(p.role, p.id, null);
      });
      el.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          openStaffCardModal(p.role, p.id, null);
        }
      });
      staffDock.appendChild(el);
    });

    renderEventToast();
    if (activeModalType === 'restroom' && document.getElementById('modal-backdrop').classList.contains('active')) {
      renderRestRoomModalBody();
    }
  }

  function isTransitionActive() {
    return Boolean(window.TeahouseTransition && typeof window.TeahouseTransition.isActive === 'function' && window.TeahouseTransition.isActive());
  }

  let lastAlertEventKey = null;

  function sfx(key, opts) {
    if (window.TeahouseAudio && typeof window.TeahouseAudio.playSfx === 'function') {
      window.TeahouseAudio.playSfx(key, opts);
    }
  }

  function syncBgmHud() {
    if (!window.TeahouseAudio || typeof window.TeahouseAudio.getState !== 'function') return;
    if (typeof window.TeahouseAudio.sync === 'function') window.TeahouseAudio.sync(activeModalType);
    const bgmBtn = document.getElementById('bgm-toggle-btn');
    if (!bgmBtn) return;
    const aState = window.TeahouseAudio.getState();
    const bgmIcon = document.getElementById('bgm-icon');
    const bgmLabel = document.getElementById('bgm-label');
    if (bgmIcon) bgmIcon.textContent = aState.muted ? '🔇' : '♪';
    if (bgmLabel) bgmLabel.textContent = aState.muted ? '靜音' : '音樂';
    bgmBtn.classList.toggle('is-muted', aState.muted);
    bgmBtn.title = aState.muted ? '已靜音（點擊開啟音樂）' : ('播放中：' + aState.label + '（點擊靜音）');
  }

  function renderEventToast() {
    syncBgmHud();
    const layer = document.getElementById('event-toast-layer');
    if (!layer) return;
    if (!state.activeEvent) {
      lastAlertEventKey = null;
      layer.innerHTML = '';
      return;
    }
    const startScreen = document.getElementById('start-screen');
    const startOpen = Boolean(startScreen && startScreen.classList.contains('active'));
    const modalOpen = document.getElementById('modal-backdrop').classList.contains('active');
    const mapOpen = document.getElementById('city-map-view').classList.contains('active');
    if (startOpen || modalOpen || mapOpen || isTransitionActive()) {
      layer.innerHTML = '';
      return;
    }
    const evKey = (state.activeEvent.id || state.activeEvent.title || 'ev') + '_' + state.month + '_' + state.week;
    if (evKey !== lastAlertEventKey) {
      lastAlertEventKey = evKey;
      sfx('alert');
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
    sfx(state.speed === 0 ? 'toggle_off' : 'toggle_on');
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
    if (labelEl) labelEl.textContent = active ? '返回茶樓' : '九龍城';
    if (active) {
      if (window.TeahouseFloor && typeof window.TeahouseFloor.closeOrderSlip === 'function') {
        window.TeahouseFloor.closeOrderSlip();
      }
      renderCityMap();
    } else {
      mapNotice = null;
    }
    renderHUD();
    renderEventToast();
  }

  function renderCityMap() {
    const hub = document.getElementById('map-hub-badge');
    if (hub) hub.textContent = state.restaurantName;

    const suppliers = Object.values(state.suppliers);
    const unlockedCount = suppliers.filter(function (s) { return s.unlocked; }).length;
    const battleParty = typeof getBattleParty === 'function'
      ? getBattleParty()
      : { chefs: state.chefs.slice(0, 2), waiters: state.waiters.slice(0, 2) };
    const formatPartyMember = function (m, roleLabel) {
      if (typeof normalizeStaffStamina === 'function') normalizeStaffStamina(m);
      const pct = m.maxStamina > 0 ? Math.round((m.stamina / m.maxStamina) * 100) : 100;
      const warn = pct < 25 ? '⚠' : '';
      return m.name + '(' + roleLabel + '·' + warn + '體' + pct + '%)';
    };
    const partyNames = battleParty.chefs.map(function (c) { return formatPartyMember(c, '護衛'); })
      .concat(battleParty.waiters.map(function (w) { return formatPartyMember(w, '先鋒'); }))
      .join('、');

    const summaryBar = document.getElementById('map-summary-bar');
    if (summaryBar) {
      const festActive = isMidAutumnFestival(state.month);
      summaryBar.innerHTML =
        '<span class="map-supplier-progress">供應商進度：<strong>' + unlockedCount + ' / ' + suppliers.length + '</strong> 已解鎖</span>' +
        '<span class="map-party-info">出戰編隊：<strong>' + escapeHtml(partyNames || '無') + '</strong></span>' +
        (festActive ? '<span class="map-festival-pill">🏮 中秋節盛會進行中！怡紅院開放燈謎與對詩</span>' : '') +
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
      const favorVal = getPartnerFavor(s.id);
      const discPct = getPartnerDiscountPct(s.id);
      const effUnitCost = getSupplierUnitCost(s.id);
      card.innerHTML =
        renderMapCardArt(s.id, s.district) +
        '<div class="district-top">' +
          '<div class="district-title"><span>' + escapeHtml(s.icon || '📍') + '</span><span>' + escapeHtml(s.district) + '</span></div>' +
          '<span class="rank-badge rank-' + escapeHtml(s.rank) + '">' + escapeHtml(formatRankLabel(s.rank)) + '</span>' +
        '</div>' +
        '<div class="district-meta">' +
          '供應商：<strong>' + escapeHtml(s.name) + '</strong>（' + escapeHtml(ING_LABELS[s.id]) + '）<br/>' +
          '狀態：<strong style="color:' + (s.unlocked ? '#2E6F5E' : '#B83227') + ';">' +
            (s.unlocked ? '商路已開通（可補貨或練功）' : '尚未解鎖（需完成地區事件）') +
          '</strong><br/>' +
          '<span class="favor-pill">♥ 好感度 ' + favorVal + '/' + FAVOR_MAX + (discPct > 0 ? ' · 折扣 ' + discPct + '%' : ' · 最高 50% 折') + '</span>' +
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
              : '<button type="button" class="btn btn-wood btn-sm" data-action="map-order-stock" data-id="' + escapeHtml(s.id) + '">快速訂購 +' + orderQty + '（記帳 ' + formatNum(effUnitCost * orderQty) + (discPct > 0 ? ' / -' + discPct + '%' : '') + '）</button>')
            : '') +
        '</div>';
      grid.appendChild(card);
    });

    // 6th City Map location: Casino (金玉賭坊)
    const casinoCard = document.createElement('div');
    casinoCard.className = 'district-card casino-card unlocked';
    casinoCard.innerHTML =
      renderMapCardArt('casino', '金玉賭坊') +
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
        '<button type="button" class="btn btn-wood btn-sm" data-action="open-casino" data-tab="blackjack"><span class="inline-art-row">' + (window.TeahouseAssets ? renderIconMarkup(window.TeahouseAssets.getCasinoArt('blackjack'), '', '', 'inline-art-icon', false) : '') + '廿一點 (&lt;50銅)</span></button>' +
        '<button type="button" class="btn btn-jade btn-sm" data-action="open-casino" data-tab="mahjong"><span class="inline-art-row">' + (window.TeahouseAssets ? renderIconMarkup(window.TeahouseAssets.getCasinoArt('mahjong'), '', '', 'inline-art-icon', false) : '') + '麻將 (&lt;50銀)</span></button>' +
        '<button type="button" class="btn btn-sm" data-action="open-casino" data-tab="texas"><span class="inline-art-row">' + (window.TeahouseAssets ? renderIconMarkup(window.TeahouseAssets.getCasinoArt('texas'), '', '', 'inline-art-icon', false) : '') + '德州撲克 (&gt;50金)</span></button>' +
      '</div>';
    grid.appendChild(casinoCard);

    // 7th City Map location: Bank (京華錢莊 — 五行股市 · 錢莊存款 · 錢莊借貸)
    const portfolioVal = window.TeahouseBank ? window.TeahouseBank.getPortfolioValue() : 0;
    const totalDebt = window.TeahouseBank ? window.TeahouseBank.getTotalDebt() : 0;
    const depositStats = window.TeahouseBank
      ? window.TeahouseBank.getDepositStats()
      : { balance: 0, rate: 0.005, monthlyInterest: 0 };
    const depRatePct = (depositStats.rate * 100).toFixed(1).replace(/\.0$/, '');
    const loanStats = window.TeahouseBank
      ? window.TeahouseBank.getLoanStats()
      : {
          remainingThisRank: BANK_LOANS_PER_RANK,
          maxPerRank: BANK_LOANS_PER_RANK,
          tier: BANK_LOAN_TIERS[state.restClass] || BANK_LOAN_TIERS.F,
          activeLoans: []
        };
    const ratePct = (loanStats.tier.rate * 100).toFixed(1).replace(/\.0$/, '');
    const bankCard = document.createElement('div');
    bankCard.className = 'district-card bank-card unlocked';
    bankCard.innerHTML =
      renderMapCardArt('bank', '京華錢莊') +
      '<div class="district-top">' +
        '<div class="district-title"><span>🏦</span><span>京華錢莊</span></div>' +
        '<span class="rank-badge rank-A">錢莊</span>' +
      '</div>' +
      '<div class="district-meta">' +
        '九龍城官許大錢莊，掌五行股市、存息與借貸！<br/>' +
        '存款月息：<strong>' + depRatePct + '%</strong> ｜ 借貸：<strong>' + escapeHtml(formatCurrency(loanStats.tier.amount)) + '</strong>（月息 <strong>' + ratePct + '%</strong> · 剩 <strong>' + loanStats.remainingThisRank + '/' + loanStats.maxPerRank + '</strong> 次）' +
      '</div>' +
      '<div class="district-stock-row">' +
        '<span>存款：' + escapeHtml(formatCurrency(depositStats.balance)) + '</span>' +
        '<span>持股：' + escapeHtml(formatCurrency(portfolioVal)) + '</span>' +
        '<span>負債：' + escapeHtml(formatCurrency(totalDebt)) + '</span>' +
      '</div>' +
      '<div class="district-actions">' +
        '<button type="button" class="btn btn-jade btn-sm" data-action="open-bank" data-tab="stocks">📈 五行股市</button>' +
        '<button type="button" class="btn btn-wood btn-sm" data-action="open-bank" data-tab="deposit">💰 錢莊存款（月息 ' + depRatePct + '%）</button>' +
        '<button type="button" class="btn btn-sm" data-action="open-bank" data-tab="loans">🏦 錢莊借貸（剩 ' + loanStats.remainingThisRank + '/' + loanStats.maxPerRank + ' 次）</button>' +
      '</div>';
    grid.appendChild(bankCard);

    // 8th City Map location: City Hall / Yamen (廣南東道九龍司衙門 — 懸賞通緝榜)
    const yLimits = getClassLimits(state.restClass);
    const wbMap = ensureWantedBoard();
    const readyBounties = getClaimableBounties();
    const completedBossCount = WANTED_BOUNTIES.filter(function (b) { return (wbMap.bossProgress[b.bossId] || 0) >= 100; }).length;
    const yamenCard = document.createElement('div');
    yamenCard.className = 'district-card yamen-card unlocked' + (readyBounties.length > 0 ? ' active-festival' : '');
    yamenCard.innerHTML =
      renderMapCardArt('yamen', '廣南東道九龍司衙門') +
      '<div class="district-top">' +
        '<div class="district-title"><span>⚖️</span><span>廣南東道九龍司衙門</span></div>' +
        '<span class="rank-badge ' + (readyBounties.length > 0 ? 'rank-SS' : 'rank-A') + '">' + (readyBounties.length > 0 ? '有賞可領' : '官府') + '</span>' +
      '</div>' +
      '<div class="district-meta">' +
        '每位要犯進度達 <strong>100%</strong> 且茶樓達標等級即可領賞！<br/>' +
        '（聘請廚師與跑堂請前往「官牙十三行」）' +
      '</div>' +
      '<div class="district-stock-row">' +
        '<span>滿百要犯：<b>' + completedBossCount + ' / ' + WANTED_BOUNTIES.length + ' 名</b>' + (readyBounties.length > 0 ? ' <b style="color:var(--crimson);">🎁 可領 ' + readyBounties.length + ' 項</b>' : '') + '</span>' +
        '<span>累計勝場：<b>' + wbMap.battlesWon + '</b> 場</span>' +
      '</div>' +
      '<div class="district-actions">' +
        '<button type="button" class="btn btn-sm" data-action="open-yamen-wanted">進入衙門（懸賞通緝榜 ' + completedBossCount + '/' + WANTED_BOUNTIES.length + (readyBounties.length > 0 ? ' · 可領' + readyBounties.length : '') + '）</button>' +
      '</div>';
    grid.appendChild(yamenCard);

    // 8th City Map location: Brokerage Guild (官牙十三行 — 延攬官奴 & 僱傭罪囚)
    const offerMap = ensureMonthlyGuildOffer();
    const availWaiters = offerMap.waiters.filter(function (nm) {
      return !state.waiters.some(function (w) { return w.profileKey === nm || w.name === nm; });
    }).length;
    const availChefs = offerMap.chefs.filter(function (nm) {
      return !state.chefs.some(function (c) { return c.profileKey === nm || c.name === nm; });
    }).length;
    const guildCard = document.createElement('div');
    guildCard.className = 'district-card guild-card unlocked';
    guildCard.innerHTML =
      renderMapCardArt('guild', '官牙十三行') +
      '<div class="district-top">' +
        '<div class="district-title"><span>🏛️</span><span>官牙十三行</span></div>' +
        '<span class="rank-badge rank-B">牙行</span>' +
      '</div>' +
      '<div class="district-meta">' +
        '九龍城官辦人牙總行！每月限量引薦 <strong>' + GUILD_MONTHLY_CANDIDATES + ' 位</strong>候選，<br/>' +
        '可「<strong>延攬官奴</strong>」聘跑堂，或「<strong>僱傭罪囚</strong>」保釋大廚！' +
      '</div>' +
      '<div class="district-stock-row">' +
        '<span>外堂：' + state.waiters.length + '/' + yLimits.maxWaiters + '（本月可延攬 ' + availWaiters + '/' + offerMap.waiters.length + '）</span>' +
        '<span>後廚：' + state.chefs.length + '/' + yLimits.maxChefs + '（本月可保釋 ' + availChefs + '/' + offerMap.chefs.length + '）</span>' +
      '</div>' +
      '<div class="district-actions">' +
        '<button type="button" class="btn btn-jade btn-sm" data-action="open-guild" data-tab="waiters">延攬官奴（跑堂）</button>' +
        '<button type="button" class="btn btn-sm" data-action="open-guild" data-tab="chefs">僱傭罪囚（廚師）</button>' +
      '</div>';
    grid.appendChild(guildCard);

    // 8th City Map location: Peony Pavilion / 怡紅院 (絕代傳奇專屬招募池 · 中秋節盛會 at 立秋)
    const fs = window.TeahouseFestival
      ? window.TeahouseFestival.getStats()
      : {
          active: isMidAutumnFestival(state.month),
          monthsUntil: 0,
          riddleTickets: 0,
          poetryTickets: 0,
          hiredChefs: 0,
          totalChefs: FESTIVAL_SS_CHEFS.length,
          hiredWaiters: 0,
          totalWaiters: FESTIVAL_SS_WAITERS.length,
          canClaimChef: false,
          canClaimWaiter: false
        };
    const festCard = document.createElement('div');
    festCard.className = 'district-card festival-card' + (fs.active ? ' active-festival unlocked' : ' offseason');
    const yihongFavor = getPartnerFavor('yihong');
    const yihongDisc = getPartnerDiscountPct('yihong');
    festCard.innerHTML =
      renderMapCardArt('festival', '怡紅院') +
      '<div class="district-top">' +
        '<div class="district-title"><span>🏮</span><span>怡紅院</span></div>' +
        '<span class="rank-badge ' + (fs.active ? 'rank-SS' : 'rank-A') + '">' + (fs.active ? '中秋節' : '雅閣歇息') + '</span>' +
      '</div>' +
      '<div class="district-meta">' +
        (fs.active
          ? '<strong>立秋 · 中秋節盛會已開鑼！</strong><br/>全年提供<b>雅閣歇息</b>（廚師與跑堂體力調養），且為絕代潛力人物專屬招募池，燈謎／對詩贏取聘書！'
          : '全年提供<b>雅閣歇息</b>（廚師與跑堂體力調養）<br/>中秋節盛會僅於「<b>立秋</b>」當月開放（尚餘 ' + fs.monthsUntil + ' 個月）') +
        '<br/><span class="favor-pill">♥ 好感度 ' + yihongFavor + '/' + FAVOR_MAX + (yihongDisc > 0 ? ' · 全館享 ' + yihongDisc + '% 折扣' : ' · 最高 50% 折') + '</span>' +
      '</div>' +
      (fs.active
        ? '<div class="district-stock-row">' +
            '<span>絕代廚師：' + fs.hiredChefs + '/' + fs.totalChefs + '（聘書 ' + fs.riddleTickets + '）</span>' +
            '<span>絕代跑堂：' + fs.hiredWaiters + '/' + fs.totalWaiters + '（聘書 ' + fs.poetryTickets + '）</span>' +
          '</div>'
        : '') +
      '<div class="district-actions">' +
        '<button type="button" class="btn btn-jade btn-sm" data-action="open-festival" data-mode="rest">雅閣歇息（補體力）</button>' +
        (fs.active
          ? '<button type="button" class="btn btn-sm" data-action="open-festival" data-mode="riddle">燈謎 (5題→聘書)</button>' +
            '<button type="button" class="btn btn-jade btn-sm" data-action="open-festival" data-mode="poetry">對詩 (5題→聘書)</button>' +
            '<button type="button" class="btn btn-wood btn-sm" data-action="open-festival" data-mode="hub">中秋雅集·絕代名冊</button>'
          : '') +
      '</div>';
    grid.appendChild(festCard);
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
    const effUnitCost = getSupplierUnitCost(id);
    const discPct = getPartnerDiscountPct(id);
    const bill = effUnitCost * actualQty;
    state.stock[id] = curQty + actualQty;
    state.pendingSupplierBill += bill;
    const capNote = actualQty < s.qty ? '（已補至上限 ' + maxStock + ' 份）' : '';
    const discNote = discPct > 0 ? '（好感折扣 -' + discPct + '%）' : '';
    addLog('於地圖向「' + s.name + '」訂購 ' + ING_LABELS[id] + ' +' + actualQty + capNote + discNote + '（月底記帳 ' + formatNum(bill) + ' 銅錢）。');
    mapNotice = '已訂購 ' + ING_LABELS[id] + ' +' + actualQty + ' 份' + capNote + discNote + '（記帳 ' + formatNum(bill) + ' 文）';
    renderCityMap();
    renderHUD();
    saveGame();
  }

  function renderChronicleBlock(label, battles, bounties) {
    const bList = Array.isArray(battles) ? battles : [];
    const aList = Array.isArray(bounties) ? bounties : [];
    if (!bList.length && !aList.length) return '';

    const wins = bList.filter(function (x) { return x.victory; });
    const losses = bList.length - wins.length;
    const totalCash = wins.reduce(function (sum, x) { return sum + (Number(x.cashGain) || 0); }, 0);

    const bossMap = {};
    wins.forEach(function (w) {
      const key = w.boss || w.district || '未知要犯';
      if (!bossMap[key]) {
        bossMap[key] = { boss: key, district: w.district, supplierName: w.supplierName, count: 0, unlocked: false, maxPct: 0 };
      }
      bossMap[key].count += 1;
      if (w.newlyUnlocked) bossMap[key].unlocked = true;
      if ((Number(w.wantedPct) || 0) > bossMap[key].maxPct) bossMap[key].maxPct = Number(w.wantedPct) || 0;
    });

    const lossMap = {};
    bList.filter(function (x) { return !x.victory; }).forEach(function (l) {
      const key = l.boss || l.district || '未知要犯';
      lossMap[key] = (lossMap[key] || 0) + 1;
    });

    let battleHtml = '';
    if (bList.length) {
      const bossTags = Object.keys(bossMap).map(function (k) {
        const info = bossMap[k];
        return (
          '<span class="news-chronicle-pill win">' +
            escapeHtml(info.boss) + (info.count > 1 ? ' ×' + info.count : '') +
            (info.unlocked ? ' · 已解鎖' + escapeHtml(info.supplierName) : '') +
          '</span>'
        );
      }).join('');
      const lossTags = Object.keys(lossMap).map(function (k) {
        return '<span class="news-chronicle-pill loss">' + escapeHtml(k) + ' 撤退' + (lossMap[k] > 1 ? ' ×' + lossMap[k] : '') + '</span>';
      }).join('');
      battleHtml =
        '<div class="news-chronicle-section">' +
          '<div class="news-chronicle-line">出戰簡報：共 <b>' + bList.length + '</b> 場（勝 <b style="color:var(--jade);">' + wins.length + '</b> · 敗 <b style="color:var(--crimson);">' + losses + '</b>）' +
          (totalCash > 0 ? ' ｜ 戰利賞銀 <b>+' + escapeHtml(formatCurrency(totalCash)) + '</b>' : '') + '</div>' +
          '<div class="news-chronicle-list">' + bossTags + lossTags + '</div>' +
        '</div>';
    }

    let bountyHtml = '';
    if (aList.length) {
      const rows = aList.map(function (a) {
        return (
          '<div class="news-chronicle-item">' +
            '<span class="news-chronicle-pill award">衙門領賞</span> ' +
            '<strong>' + escapeHtml(a.tierLabel) + '</strong>' +
            (a.bossName ? '（' + escapeHtml(a.bossName) + '）' : '') +
            '：賞銀 <b style="color:var(--jade);">+' + escapeHtml(formatCurrency(a.cashAward)) + '</b>' +
            (a.upgradeName ? ' ｜ 獲頒「<b>' + escapeHtml(a.upgradeName) + '</b>」' : '') +
            (a.scoreBonus > 0 ? ' ｜ 評分 +' + a.scoreBonus : '') +
          '</div>'
        );
      }).join('');
      bountyHtml =
        '<div class="news-chronicle-section">' +
          '<div class="news-chronicle-line">廣南東道九龍司衙門捷報（共領賞 <b>' + aList.length + '</b> 項）：</div>' +
          rows +
        '</div>';
    }

    return (
      '<div class="news-chronicle-sub">' +
        '<div class="news-chronicle-subhead">' + escapeHtml(label) + '</div>' +
        battleHtml +
        bountyHtml +
      '</div>'
    );
  }

  function renderNewspaperMarkup() {
    const cats = ING_KEYS;
    const subline = state.trends.subline || '本月來客偏好已隨報紙報導更新，請掌櫃適時調整菜單與庫存。';
    const stockItems = cats.filter(function (c) {
      const m = state.trends.mult[c] || 1;
      return m > 1.05 || m < 0.95;
    }).map(function (c) {
      const m = state.trends.mult[c] || 1;
      const sup = state.suppliers[c];
      const st = state.bank && state.bank.stocks && state.bank.stocks[c];
      const cls = m >= 1.3 ? 'hot' : m > 1.05 ? 'warm' : 'cold';
      const label = m >= 1.3 ? '領漲 ▲' : m > 1.05 ? '看漲 ▲' : '承壓 ▼';
      const priceTxt = st ? ('（現價 ' + formatCurrency(st.price) + '）') : '';
      return '<span class="stock-news-pill ' + cls + '">' + escapeHtml(sup ? sup.name : ING_LABELS[c]) + ' ' + label + escapeHtml(priceTxt) + '</span>';
    }).join('');
    const prevChron = state.newspaperChronicle;
    const curChron = typeof ensureMonthlyChronicle === 'function' ? ensureMonthlyChronicle() : { battles: [], bounties: [] };
    const prevHtml = prevChron
      ? renderChronicleBlock('上期月報（' + formatChineseMonth(prevChron.settledMonth, true) + '）', prevChron.battles, prevChron.bounties)
      : '';
    const curHtml = renderChronicleBlock('本月即時戰訊（' + formatChineseMonth(state.month, true) + '）', curChron.battles, curChron.bounties);
    const chronicleHtml =
      '<div class="news-chronicle-box">' +
        '<div class="news-chronicle-head">⚔ 江湖戰報與衙門捷報</div>' +
        ((prevHtml || curHtml)
          ? (prevHtml + curHtml)
          : '<div class="news-chronicle-empty">四境安寧，尚無江湖出戰與衙門領賞紀錄。</div>') +
      '</div>';
    return (
      '<div class="newspaper">' +
        renderSceneBanner('newspaper', '', '', 'newspaper-banner') +
        '<div class="news-masthead">茶樓風雲報 · ' + formatChineseMonth(state.month, true) + '號</div>' +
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
        (stockItems
          ? '<div class="news-stock-strip"><strong>📈 商號股行快報（股市漲跌連動本報）：</strong><div class="news-stock-items">' + stockItems + '</div></div>'
          : '') +
        chronicleHtml +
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

  function renderStatBarsMarkup(role, stats, statCaps) {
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
          const hasCap = statCaps && statCaps[item.key] !== undefined;
          const cap = hasCap ? Math.max(val, Math.min(100, Number(statCaps[item.key]) || 100)) : 100;
          const isCapped = hasCap && val >= cap;
          const capOverlay = hasCap && cap < 100
            ? '<div class="stat-bar-cap-zone" style="left:' + cap + '%;width:' + (100 - cap) + '%" title="天賦上限 ' + cap + '"></div>' +
              '<div class="stat-bar-cap-line" style="left:' + cap + '%"></div>'
            : '';
          return (
            '<div class="stat-bar-item">' +
              '<span>' + item.label + '</span>' +
              '<div class="stat-bar-track">' +
                '<div class="stat-bar-fill ' + (role === 'chef' ? 'chef' : '') + (isCapped ? ' is-capped' : '') + '" style="width:' + val + '%"></div>' +
                capOverlay +
              '</div>' +
              '<span class="stat-bar-val' + (isCapped ? ' is-capped' : '') + '">' + (hasCap ? (val + '/' + cap) : val) + '</span>' +
            '</div>'
          );
        }).join('') +
      '</div>'
    );
  }

  function renderStaffCardMarkup(role, p) {
    const r = calcRank(p.stats);
    const prof = getStaffProfile(p);
    const lv = Math.max(1, Math.floor(Number(p.level) || 1));
    const avg = Math.round(avgStats(p.stats));
    const salary = calcStaffSalary(p);
    p.salary = salary;
    const isEditing = editingStaffKey === role + ':' + p.id;
    const isConfirmingFire = confirmingFireKey === role + ':' + p.id;
    const rosterArr = role === 'chef' ? state.chefs : state.waiters;
    const canFire = rosterArr.length > 1;
    const returnTarget = role === 'chef' ? 'kitchen' : 'waiters';

    const nameBlock = isEditing
      ? '<form class="inline-rename-form" data-role="' + role + '" data-id="' + escapeHtml(p.id) + '">' +
          '<input type="text" class="inline-rename-input" value="' + escapeHtml(p.name) + '" maxlength="8" aria-label="輸入新名字" />' +
          '<button type="submit" class="btn btn-jade btn-sm" data-action="save-rename" data-role="' + role + '" data-id="' + escapeHtml(p.id) + '">儲存</button>' +
          '<button type="button" class="btn btn-wood btn-sm" data-action="cancel-rename" data-role="' + role + '">取消</button>' +
        '</form>'
      : '<strong>' + escapeHtml(p.name) + '</strong>';

    const actionBlock = (isEditing || isConfirmingFire)
      ? ''
      : '<div class="list-actions">' +
          '<button type="button" class="btn btn-jade btn-sm" data-action="open-staff-card" data-role="' + role + '" data-id="' + escapeHtml(p.id) + '" data-return="' + returnTarget + '">人物卡</button>' +
          '<button type="button" class="btn btn-wood btn-sm" data-action="start-rename" data-role="' + role + '" data-id="' + escapeHtml(p.id) + '">改名</button>' +
          '<button type="button" class="btn btn-sm" data-action="request-fire-staff" data-role="' + role + '" data-id="' + escapeHtml(p.id) + '" data-from="roster"' + (canFire ? '' : ' disabled title="至少須保留 1 位在職夥伴"') + '>辭退</button>' +
        '</div>';

    const fireConfirmBlock = isConfirmingFire
      ? '<div class="staff-fire-confirm">' +
          '<span>確定辭退「<b>' + escapeHtml(p.name) + '</b>」並放回招募池？（日後仍可於官牙十三行／怡紅院重新聘請）</span>' +
          '<div class="list-actions">' +
            '<button type="button" class="btn btn-sm" data-action="confirm-fire-staff" data-role="' + role + '" data-id="' + escapeHtml(p.id) + '" data-from="roster">確認辭退</button>' +
            '<button type="button" class="btn btn-wood btn-sm" data-action="cancel-fire-staff" data-role="' + role + '" data-from="roster">取消</button>' +
          '</div>' +
        '</div>'
      : '';

    const chefStationBadge = (role === 'chef' && KITCHEN_ROLES[p.kitchenRole])
      ? '<span class="dish-role-tag">' + escapeHtml(KITCHEN_ROLES[p.kitchenRole].icon + ' ' + KITCHEN_ROLES[p.kitchenRole].name) + '</span>'
      : ((role === 'waiter' && WAITER_ROLES[p.waiterRole])
        ? '<span class="dish-role-tag">' + escapeHtml(WAITER_ROLES[p.waiterRole].icon + ' ' + WAITER_ROLES[p.waiterRole].name) + '</span>'
        : '');
    let rolePickerHtml = '';
    if (role === 'chef' && typeof getKitchenRoleSeats === 'function' && typeof getKitchenRoleCounts === 'function') {
      const rSeats = getKitchenRoleSeats(state.restClass);
      const rCounts = getKitchenRoleCounts();
      rolePickerHtml =
        '<div class="kitchen-role-picker">' +
          '<span class="kitchen-role-picker-label">指派職司：</span>' +
          KITCHEN_ROLE_KEYS.map(function (rk) {
            const meta = KITCHEN_ROLES[rk];
            const isCur = p.kitchenRole === rk;
            const occ = rCounts[rk] || 0;
            const cap = rSeats[rk] || 1;
            const full = !isCur && occ >= cap;
            const fitScore = typeof getChefRoleScore === 'function' ? Math.round(getChefRoleScore(p, rk)) : 0;
            return '<button type="button" class="kitchen-role-btn' + (isCur ? ' active' : '') + '" data-action="set-kitchen-role" data-id="' + escapeHtml(p.id) + '" data-krole="' + escapeHtml(rk) + '"' + (full ? ' disabled' : '') + ' title="' + escapeHtml(meta.name + ' · 契合度 ' + fitScore) + '">' + escapeHtml(meta.icon + meta.name) + ' ' + occ + '/' + cap + '</button>';
          }).join('') +
        '</div>';
    } else if (role === 'waiter' && typeof getWaiterRoleSeats === 'function' && typeof getWaiterRoleCounts === 'function') {
      const wSeats = getWaiterRoleSeats(state.restClass);
      const wCounts = getWaiterRoleCounts();
      rolePickerHtml =
        '<div class="kitchen-role-picker">' +
          '<span class="kitchen-role-picker-label">指派職司：</span>' +
          WAITER_ROLE_KEYS.map(function (rk) {
            const meta = WAITER_ROLES[rk];
            const isCur = p.waiterRole === rk;
            const occ = wCounts[rk] || 0;
            const cap = wSeats[rk] || 1;
            const full = !isCur && occ >= cap;
            const fitScore = typeof getWaiterRoleScore === 'function' ? Math.round(getWaiterRoleScore(p, rk)) : 0;
            return '<button type="button" class="kitchen-role-btn' + (isCur ? ' active' : '') + '" data-action="set-waiter-role" data-id="' + escapeHtml(p.id) + '" data-wrole="' + escapeHtml(rk) + '"' + (full ? ' disabled' : '') + ' title="' + escapeHtml(meta.name + ' · 契合度 ' + fitScore) + '">' + escapeHtml(meta.icon + meta.name) + ' ' + occ + '/' + cap + '</button>';
          }).join('') +
        '</div>';
    }

    if (typeof normalizeStaffStamina === 'function') normalizeStaffStamina(p);
    const isResting = p.onDuty === false;
    const stCur = Math.round(Number(p.stamina) || 0);
    const stMax = Math.max(STAMINA_MIN, Number(p.maxStamina) || 100);
    const stPct = Math.max(0, Math.min(100, Math.round((stCur / stMax) * 100)));
    const stCls = stPct <= 0 ? 'exhausted' : (stPct <= 25 ? 'low' : '');
    const staminaRowHtml =
      '<div class="stamina-bar-row">' +
        '<span class="stamina-bar-label">體力</span>' +
        '<div class="stamina-track"><div class="stamina-fill ' + stCls + '" style="width:' + stPct + '%"></div></div>' +
        '<span class="stamina-val">' + stCur + '/' + stMax + '</span>' +
        '<button type="button" class="btn ' + (isResting ? 'btn-jade' : 'btn-wood') + ' btn-sm" data-action="restroom-toggle-staff" data-role="' + role + '" data-id="' + escapeHtml(p.id) + '" data-duty="' + (isResting ? '1' : '0') + '" data-return="' + returnTarget + '">' + (isResting ? '派往值班' : '安排休息') + '</button>' +
      '</div>';

    return (
      '<div class="staff-card-row">' +
        '<div class="staff-card-top">' +
          '<div class="staff-card-meta">' +
            renderPortraitMarkup(p, role, 'staff-row-avatar ' + role, true, 'role="button" tabindex="0" data-action="open-staff-card" data-role="' + role + '" data-id="' + escapeHtml(p.id) + '" data-return="' + returnTarget + '" title="點擊查看人物卡"') +
            '<span class="rank-badge rank-' + escapeHtml(r) + '">' + escapeHtml(formatRankLabel(r)) + '</span>' +
            '<span class="staff-nickname-badge"><span class="staff-nickname-shine">' + escapeHtml(prof.nickname) + '</span></span>' +
            nameBlock +
            renderGenderBadge(prof.gender) +
            chefStationBadge +
            '<span class="duty-pill ' + (isResting ? 'resting' : 'onduty') + '">' + (isResting ? '💤 休息中' : '● 值班中') + '</span>' +
            '<span class="staff-lv-pill">Lv.' + lv + '</span>' +
            '<span class="staff-cap-tag">潛力 ' + escapeHtml(formatRankLabel(prof.maxRank)) + '</span>' +
            '<span class="staff-sub-meta">均分 ' + avg + ' ｜ EXP ' + (Number(p.exp) || 0) + '/100 ｜ 月薪 ' + escapeHtml(formatCurrency(salary)) + '</span>' +
          '</div>' +
          actionBlock +
        '</div>' +
        fireConfirmBlock +
        staminaRowHtml +
        rolePickerHtml +
        renderStatBarsMarkup(role, p.stats, prof.statCaps) +
      '</div>'
    );
  }

  function openStaffCardModal(role, id, returnModal) {
    cleanupMinigames();
    const arr = role === 'chef' ? state.chefs : state.waiters;
    const p = arr.find(function (x) { return x.id === id; });
    if (!p) return;

    const allStaff = state.chefs.concat(state.waiters);
    const curIdx = allStaff.findIndex(function (x) { return x.role === role && x.id === id; });
    const prevStaff = allStaff.length > 1 ? allStaff[(curIdx - 1 + allStaff.length) % allStaff.length] : null;
    const nextStaff = allStaff.length > 1 ? allStaff[(curIdx + 1) % allStaff.length] : null;

    const prof = getStaffProfile(p);
    const curRank = calcRank(p.stats);
    const avg = Math.round(avgStats(p.stats));
    const capAvg = Math.round(avgStats(prof.statCaps));
    const lv = Math.max(1, Math.floor(Number(p.level) || 1));
    const exp = Math.max(0, Number(p.exp) || 0);
    const expPct = Math.min(100, Math.round((exp / 100) * 100));
    const salary = calcStaffSalary(p);
    p.salary = salary;
    const isChef = role === 'chef';
    const defs = isChef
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

    activeStaffCard = { role: role, id: id, returnModal: returnModal || null };
    activeModalType = 'staff-card';
    editingStaffKey = null;
    document.getElementById('modal-title').textContent = '人物名片 — ' + prof.nickname + ' · ' + p.name;
    const body = document.getElementById('modal-body');

    const backTarget = activeStaffCard.returnModal || (isChef ? 'kitchen' : 'waiters');
    const backLabel = activeStaffCard.returnModal
      ? (activeStaffCard.returnModal === 'kitchen' ? '返回廚房名冊' : '返回外堂名冊')
      : (isChef ? '前往廚房名冊' : '前往外堂名冊');

    body.innerHTML =
      '<div class="char-card-hero ' + (isChef ? 'chef' : 'waiter') + '">' +
        '<div class="char-card-avatar-wrap" data-gender="' + escapeHtml(prof.gender) + '">' +
          renderPortraitMarkup(p, role, 'char-card-avatar ' + (isChef ? 'chef' : 'waiter'), false, 'data-gender="' + escapeHtml(prof.gender) + '"') +
          '<span class="char-card-orb">' + (isChef ? '🔥' : '🍵') + '</span>' +
        '</div>' +
        '<div class="char-card-identity">' +
          '<div class="char-card-nick-row">' +
            '<span class="staff-nickname-badge lg"><span class="staff-nickname-shine">' + escapeHtml(prof.nickname) + '</span></span>' +
            '<span class="char-card-origin">' + escapeHtml(prof.origin) + ' · ' + (isChef ? ('護衛·廚師' + (KITCHEN_ROLES[p.kitchenRole] ? (' · ' + KITCHEN_ROLES[p.kitchenRole].icon + KITCHEN_ROLES[p.kitchenRole].name) : '')) : ('先鋒·跑堂' + (WAITER_ROLES[p.waiterRole] ? (' · ' + WAITER_ROLES[p.waiterRole].icon + WAITER_ROLES[p.waiterRole].name) : ''))) + '</span>' +
          '</div>' +
          '<div class="char-card-name-row">' +
            '<strong class="char-card-name">' + escapeHtml(p.name) + '</strong>' +
            renderGenderBadge(prof.gender) +
            '<span class="staff-lv-pill lg">Lv.' + lv + '</span>' +
          '</div>' +
      '<div class="char-card-rank-row">' +
        '<span>目前評級 ' + (window.TeahouseAssets ? renderIconMarkup(window.TeahouseAssets.getRankArt(curRank), formatRankLabel(curRank), '', 'rank-art-icon', false) : '') + '<span class="rank-badge rank-' + escapeHtml(curRank) + '">' + escapeHtml(formatRankLabel(curRank)) + '</span></span>' +
        '<span class="char-rank-arrow">➔</span>' +
        '<span>潛力上限 ' + (window.TeahouseAssets ? renderIconMarkup(window.TeahouseAssets.getRankArt(prof.maxRank), formatRankLabel(prof.maxRank), '', 'rank-art-icon', false) : '') + '<span class="rank-badge rank-' + escapeHtml(prof.maxRank) + '">' + escapeHtml(formatRankLabel(prof.maxRank)) + '</span></span>' +
      '</div>' +
        '</div>' +
      '</div>' +

      '<div class="char-card-intro-box">' +
        '<div class="char-section-label">人物小傳</div>' +
        '<p class="char-card-intro-text">' + escapeHtml(prof.intro) + '</p>' +
      '</div>' +

      '<div class="char-card-level-box">' +
        '<div class="char-level-head">' +
          '<span><strong>鍛鍊等級</strong> <span class="staff-lv-pill">Lv.' + lv + '</span></span>' +
          '<span class="char-level-exp-text">EXP <b>' + exp + '</b> / 100（距下級還需 ' + Math.max(0, 100 - exp) + '）</span>' +
        '</div>' +
        '<div class="char-exp-track"><div class="char-exp-fill" style="width:' + Math.max(exp > 0 ? 4 : 0, expPct) + '%"></div></div>' +
        '<div class="char-level-meta">' +
          '<span>目前月薪：<b>' + escapeHtml(formatCurrency(salary)) + '</b></span>' +
          '<span>每升 1 級全屬性 +2（受個人天賦上限限制）</span>' +
        '</div>' +
      '</div>' +

      '<div class="char-card-abilities-box">' +
        '<div class="char-abilities-head">' +
          '<strong>四維能力與天賦上限</strong>' +
          '<span>目前均分 <b>' + avg + '</b> ／ 上限均分 <b>' + capAvg + '</b></span>' +
        '</div>' +
        '<div class="char-ability-list">' +
          (function () {
            if (typeof normalizeStaffStamina === 'function') normalizeStaffStamina(p);
            const stCur = Math.round(Number(p.stamina) || 0);
            const stMax = Math.max(STAMINA_MIN, Number(p.maxStamina) || 100);
            const stPct = Math.max(0, Math.min(100, Math.round((stCur / stMax) * 100)));
            const stCls = stPct <= 0 ? 'exhausted' : (stPct <= 25 ? 'low' : '');
            const stMaxCapped = stMax >= STAMINA_MAX;
            return (
              '<div class="char-ability-row">' +
                '<div class="char-ability-top">' +
                  '<span class="char-ability-label">體力（' + (p.onDuty === false ? '休息中' : '值班中') + '）</span>' +
                  '<span class="char-ability-vals">' +
                    '<b>' + stCur + '</b> / ' + stMax + ' ' +
                    (stMaxCapped
                      ? '<span class="char-cap-pill capped">上限已滿 (' + STAMINA_MAX + ')</span>'
                      : '<span class="char-cap-pill open">可鍛鍊至 ' + STAMINA_MAX + '</span>') +
                  '</span>' +
                '</div>' +
                '<div class="char-ability-track">' +
                  '<div class="stamina-fill ' + stCls + '" style="width:' + stPct + '%"></div>' +
                '</div>' +
              '</div>'
            );
          })() +
          defs.map(function (item) {
            const val = Math.max(0, Math.min(100, Number(p.stats[item.key]) || 0));
            const cap = Math.max(val, Math.min(100, Number(prof.statCaps[item.key]) || 100));
            const isCapped = val >= cap;
            const remain = Math.max(0, cap - val);
            const capOverlay = cap < 100
              ? '<div class="stat-bar-cap-zone" style="left:' + cap + '%;width:' + (100 - cap) + '%" title="天賦上限 ' + cap + '"></div>' +
                '<div class="stat-bar-cap-line" style="left:' + cap + '%"></div>'
              : '';
            return (
              '<div class="char-ability-row">' +
                '<div class="char-ability-top">' +
                  '<span class="char-ability-label">' + item.label + '</span>' +
                  '<span class="char-ability-vals">' +
                    '<b class="' + (isCapped ? 'is-capped' : '') + '">' + val + '</b> / ' + cap + ' ' +
                    (isCapped
                      ? '<span class="char-cap-pill capped">已達天賦上限</span>'
                      : '<span class="char-cap-pill open">可成長 +' + remain + '</span>') +
                  '</span>' +
                '</div>' +
                '<div class="char-ability-track">' +
                  '<div class="stat-bar-fill ' + (isChef ? 'chef' : '') + (isCapped ? ' is-capped' : '') + '" style="width:' + val + '%"></div>' +
                  capOverlay +
                '</div>' +
              '</div>'
            );
          }).join('') +
        '</div>' +
        '<div class="char-cap-legend"><span class="char-cap-swatch"></span> 斜線陰影區代表該角色的天賦上限以外（無法再透過升級突破）</div>' +
      '</div>' +

      (confirmingFireKey === role + ':' + p.id
        ? '<div class="staff-fire-confirm">' +
            '<span>確定辭退「<b>' + escapeHtml(p.name) + '</b>」並放回招募池？</span>' +
            '<div class="list-actions">' +
              '<button type="button" class="btn btn-sm" data-action="confirm-fire-staff" data-role="' + role + '" data-id="' + escapeHtml(p.id) + '" data-from="card">確認辭退</button>' +
              '<button type="button" class="btn btn-wood btn-sm" data-action="cancel-fire-staff" data-role="' + role + '" data-id="' + escapeHtml(p.id) + '" data-from="card">取消</button>' +
            '</div>' +
          '</div>'
        : '') +

      '<div class="char-card-footer">' +
        '<div class="char-card-nav-group">' +
          (prevStaff
            ? '<button type="button" class="btn btn-wood btn-sm" data-action="staff-card-nav" data-role="' + prevStaff.role + '" data-id="' + escapeHtml(prevStaff.id) + '">◀ ' + escapeHtml(prevStaff.name) + '</button>'
            : '') +
          (nextStaff
            ? '<button type="button" class="btn btn-wood btn-sm" data-action="staff-card-nav" data-role="' + nextStaff.role + '" data-id="' + escapeHtml(nextStaff.id) + '">' + escapeHtml(nextStaff.name) + ' ▶</button>'
            : '') +
        '</div>' +
        '<div class="char-card-nav-group">' +
          (confirmingFireKey === role + ':' + p.id
            ? ''
            : '<button type="button" class="btn btn-sm" data-action="request-fire-staff" data-role="' + role + '" data-id="' + escapeHtml(p.id) + '" data-from="card"' + (arr.length > 1 ? '' : ' disabled title="至少須保留 1 位在職夥伴"') + '>辭退</button>') +
          '<button type="button" class="btn btn-jade btn-sm" data-action="switch-modal" data-modal-target="' + backTarget + '">' + backLabel + '</button>' +
          '<button type="button" class="btn btn-wood btn-sm" data-action="close-modal">關閉</button>' +
        '</div>' +
      '</div>';

    document.getElementById('modal-backdrop').classList.add('active');
    renderEventToast();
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
    if (ev.kind === 'takeaway') {
      const dish = state.menu.find(function (d) { return d.id === ev.dishId; });
      const ingKeys = dish ? getDishIngredients(dish) : [];
      const minStock = dish ? getDishMinStock(dish) : 0;
      const canFulfill = Boolean(dish && minStock >= ev.qty);
      const curFavor = getPartnerFavor(ev.partnerId);
      const curDisc = getPartnerDiscountPct(ev.partnerId);
      const nextFavor = Math.min(FAVOR_MAX, curFavor + (Number(ev.favorGain) || 0));
      const nextDisc = Math.round(Math.min(0.50, (nextFavor / FAVOR_MAX) * 0.50) * 100);
      const ingPills = ingKeys.map(function (k) {
        const have = Math.floor(Number(state.stock[k]) || 0);
        const ok = have >= ev.qty;
        return '<span class="takeaway-ing-pill ' + (ok ? 'ok' : 'short') + '">' +
          escapeHtml(ING_LABELS[k] || k) + '：' + have + ' / ' + ev.qty + ' 份' +
        '</span>';
      }).join('');
      const evDishArt = (window.TeahouseAssets && dish)
        ? renderIconMarkup(window.TeahouseAssets.getDishArt(dish.id), dish.name, '🥡', 'item-art-thumb', false)
        : '';
      return (
        '<div class="event-card-active takeaway-event-card">' +
          '<div class="list-item-with-avatar">' +
            evDishArt +
            '<div style="min-width:0;flex:1;">' +
              '<div class="event-card-title">' + escapeHtml(ev.title) + '</div>' +
              '<div class="event-card-desc">' + escapeHtml(ev.desc) + '</div>' +
            '</div>' +
          '</div>' +
          '<div class="takeaway-summary-grid">' +
            '<div class="upgrade-stat"><span>委託夥伴</span><strong>' + escapeHtml((ev.partnerIcon || '📦') + ' ' + ev.partnerName) + '</strong></div>' +
            '<div class="upgrade-stat"><span>需求菜品與數量</span><strong>' + escapeHtml(ev.dishName) + ' × ' + ev.qty + ' 份</strong></div>' +
            '<div class="upgrade-stat"><span>預期總營收（含 +20% 加成）</span><strong style="color:var(--jade);">' + escapeHtml(formatCurrency(ev.totalRevenue)) + '（+' + escapeHtml(formatCurrency(ev.bonusRevenue)) + '）</strong></div>' +
            '<div class="upgrade-stat"><span>好感度獎勵</span><strong style="color:#a4283b;">' + curFavor + ' → ' + nextFavor + '/' + FAVOR_MAX + '（折扣 ' + curDisc + '% → ' + nextDisc + '%）</strong></div>' +
          '</div>' +
          '<div class="takeaway-ing-list">' + ingPills + '</div>' +
          '<div class="takeaway-no-penalty-note">♥ 完成可得好感度折扣（<b>食材不足或婉拒無懲罰</b>） ' + renderHelpHintLink('events', '外送與好感說明', '') + '</div>' +
          '<div style="display:flex;flex-direction:column;gap:8px;">' +
            '<button type="button" class="btn ' + (canFulfill ? 'btn-jade' : 'btn-wood') + '" data-action="resolve-event" data-index="0" style="text-align:left;display:flex;flex-direction:column;gap:2px;">' +
              '<span>' + (canFulfill
                ? ('接單出餐（消耗 ' + escapeHtml(ev.dishName) + ' × ' + ev.qty + ' 份）')
                : ('食材不足（現有 ' + minStock + '/' + ev.qty + ' 份）— 無法接單（無懲罰）')) + '</span>' +
              '<span class="event-option-meta">完成可得：' + escapeHtml(formatCurrency(ev.totalRevenue)) + '（含 +20% 加成）｜ 好感度 +' + ev.favorGain + '</span>' +
            '</button>' +
            '<button type="button" class="btn btn-wood" data-action="resolve-event" data-index="1" style="text-align:left;display:flex;flex-direction:column;gap:2px;">' +
              '<span>婉拒外送請求</span>' +
              '<span class="event-option-meta">對方表示體諒，不扣財富、不扣評分、不扣好感度</span>' +
            '</button>' +
            (!canFulfill && !ev.advanceAfter
              ? '<button type="button" class="btn btn-sm" data-action="switch-modal" data-modal-target="inventory">前往庫存／供應商補貨（稍後再回來接單）</button>'
              : '') +
          '</div>' +
        '</div>'
      );
    }
    const evArtSrc = window.TeahouseAssets ? window.TeahouseAssets.getEventArt(ev.title) : null;
    const evArtBanner = evArtSrc
      ? '<div class="event-art-banner"><img class="scene-banner-img" src="' + escapeHtml(evArtSrc) + '" alt="' + escapeHtml(ev.title) + '" decoding="async" onerror="this.parentElement.style.display=\'none\'" /></div>'
      : '';
    return (
      '<div class="event-card-active">' +
        evArtBanner +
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

  // ── Staff Rest Room Renderer ──
  function renderRestRoomRosterRows(role, list) {
    const isChef = role === 'chef';
    return list.map(function (m) {
      if (typeof normalizeStaffStamina === 'function') normalizeStaffStamina(m);
      const r = calcRank(m.stats);
      const prof = getStaffProfile(m);
      const isResting = m.onDuty === false;
      const stCur = Math.round(Number(m.stamina) || 0);
      const stMax = Math.max(STAMINA_MIN, Number(m.maxStamina) || 100);
      const stPct = Math.max(0, Math.min(100, Math.round((stCur / stMax) * 100)));
      const stCls = stPct <= 0 ? 'exhausted' : (stPct <= 25 ? 'low' : '');
      const stationMeta = isChef ? KITCHEN_ROLES[m.kitchenRole] : WAITER_ROLES[m.waiterRole];
      const stationBadge = stationMeta ? '<span class="dish-role-tag">' + escapeHtml(stationMeta.icon + ' ' + stationMeta.name) + '</span>' : '';
      const fatPct = typeof getStaffStaminaFactor === 'function' ? Math.round(getStaffStaminaFactor(m) * 100) : 100;
      const onDutyCount = list.filter(function (x) { return x.onDuty !== false; }).length;
      const disableRest = !isResting && onDutyCount <= 1;
      return (
        '<div class="staff-card-row">' +
          '<div class="staff-card-top">' +
            '<div class="staff-card-meta">' +
              renderPortraitMarkup(m, role, 'staff-row-avatar sm ' + role, true, '') +
              '<span class="rank-badge rank-' + escapeHtml(r) + '">' + escapeHtml(formatRankLabel(r)) + '</span>' +
              '<span class="staff-nickname-badge sm"><span class="staff-nickname-shine">' + escapeHtml(prof.nickname) + '</span></span>' +
              '<strong>' + escapeHtml(m.name) + '</strong>' +
              renderGenderBadge(prof.gender) +
              stationBadge +
              '<span class="duty-pill ' + (isResting ? 'resting' : 'onduty') + '">' + (isResting ? '💤 休息中' : '● 值班中') + '</span>' +
              ((Number(m.staminaBuffSec) || 0) > 0 ? '<span class="stamina-buff-pill">🎵 清歡緩耗 ' + Math.ceil(Number(m.staminaBuffSec) || 0) + 's</span>' : '') +
              '<span class="staff-sub-meta">' + (isResting ? '休息恢復 +5.5/秒' : ('當值效率 ' + fatPct + '%')) + ' ｜ 上限 ' + stMax + '/' + STAMINA_MAX + '</span>' +
            '</div>' +
            '<div class="list-actions">' +
              '<button type="button" class="btn ' + (isResting ? 'btn-jade' : 'btn-wood') + ' btn-sm" data-action="restroom-toggle-staff" data-role="' + role + '" data-id="' + escapeHtml(m.id) + '" data-duty="' + (isResting ? '1' : '0') + '" data-return="restroom"' + (disableRest ? ' disabled title="至少須保留 1 位當值夥伴"' : '') + '>' + (isResting ? '派往值班' : '安排休息') + '</button>' +
            '</div>' +
          '</div>' +
          '<div class="stamina-bar-row">' +
            '<span class="stamina-bar-label">體力</span>' +
            '<div class="stamina-track"><div class="stamina-fill ' + stCls + '" style="width:' + stPct + '%"></div></div>' +
            '<span class="stamina-val">' + stCur + '/' + stMax + '</span>' +
          '</div>' +
        '</div>'
      );
    }).join('');
  }

  function renderRestRoomModalBody() {
    const body = document.getElementById('modal-body');
    if (!body) return;
    const rr = typeof getRestRoomStats === 'function'
      ? getRestRoomStats()
      : { onDutyChefs: state.chefs.length, restingChefs: 0, onDutyWaiters: state.waiters.length, restingWaiters: 0, lowStaminaOnDuty: 0, avgOnDutyPct: 100, autoRotate: false };
    body.innerHTML =
      renderPersonnelTabs('restroom') +
      renderSceneBanner('interior_restroom_lounge', '伙計歇房', '輪值調養 · 恢復體力（+5.5/秒）') +
      renderNoticeMarkup() +
      '<div class="inv-summary-bar">' +
        '<div class="upgrade-stat"><span class="inline-art-row">' + (window.TeahouseAssets ? renderIconMarkup(window.TeahouseAssets.getSystemArt('restroom'), '', '', 'inline-art-icon md', false) : '') + '後廚值班 / 休息</span><strong>' + rr.onDutyChefs + ' 值班 ｜ ' + rr.restingChefs + ' 休息</strong></div>' +
        '<div class="upgrade-stat"><span>外堂值班 / 休息</span><strong>' + rr.onDutyWaiters + ' 值班 ｜ ' + rr.restingWaiters + ' 休息</strong></div>' +
        '<div class="upgrade-stat"><span>當值平均體力</span><strong style="color:' + (rr.lowStaminaOnDuty > 0 ? 'var(--crimson)' : 'var(--jade)') + ';">' + rr.avgOnDutyPct + '%' + (rr.lowStaminaOnDuty > 0 ? '（' + rr.lowStaminaOnDuty + ' 人疲勞）' : '') + '</strong></div>' +
      '</div>' +
      '<div class="restroom-controls-bar">' +
        '<div style="font-size:12px;line-height:1.45;color:var(--wood-dark);">' +
          '<strong>輪值模式：' + (rr.autoRotate ? '自動輪值中' : '手動輪值') + '</strong><br/>' +
          '<span style="color:var(--ink-muted);">體力上限 <b>' + STAMINA_MIN + '–' + STAMINA_MAX + '</b> · 當值 ≤25% 疲勞減速、歇房每秒 +5.5 恢復。 ' + renderHelpHintLink('staff', '職司與體力詳解', 'restroom') + '</span>' +
        '</div>' +
        '<div class="restroom-controls-actions">' +
          '<button type="button" class="btn ' + (rr.autoRotate ? 'btn-jade' : 'btn-wood') + ' btn-sm" data-action="restroom-toggle-auto">' + (rr.autoRotate ? '自動輪值：已開啟' : '自動輪值：已關閉') + '</button>' +
          '<button type="button" class="btn btn-sm" data-action="restroom-apply-auto">立即自動輪值</button>' +
          '<button type="button" class="btn btn-wood btn-sm" data-action="restroom-all-duty">全員值班</button>' +
        '</div>' +
      '</div>' +
      '<div class="panel-box">' +
        '<h4>後廚廚師輪值（' + rr.onDutyChefs + ' 值班 / ' + state.chefs.length + ' 總數）</h4>' +
        '<div class="row-list">' + renderRestRoomRosterRows('chef', state.chefs) + '</div>' +
      '</div>' +
      '<div class="panel-box">' +
        '<h4>外堂跑堂輪值（' + rr.onDutyWaiters + ' 值班 / ' + state.waiters.length + ' 總數）</h4>' +
        '<div class="row-list">' + renderRestRoomRosterRows('waiter', state.waiters) + '</div>' +
      '</div>' +
      '<div class="overview-quick-bar">' +
        '<div class="overview-quick-links">' +
          '<button type="button" class="btn btn-wood btn-sm" data-action="switch-modal" data-modal-target="kitchen">前往廚房</button>' +
          '<button type="button" class="btn btn-wood btn-sm" data-action="switch-modal" data-modal-target="waiters">前往外堂</button>' +
          '<button type="button" class="btn btn-sm" data-action="open-festival" data-mode="rest">前往怡紅院雅閣歇息</button>' +
        '</div>' +
        '<button type="button" class="btn btn-wood btn-sm" data-action="close-modal">關閉</button>' +
      '</div>';
  }

  // ── Generic Modal Helpers ──
  const PAUSE_MODAL_TYPES = {
    farm: 1,
    fishpool: 1,
    casino: 1,
    festival: 1,
    bank: 1,
    yamen: 1,
    guild: 1,
    battle: 1,
    minesweeper: 1,
    tetris: 1,
    pinball: 1
  };
  function setModalPauseSim(flag) {
    const el = document.getElementById('modal-backdrop');
    if (!el) return;
    if (flag) {
      el.setAttribute('data-pause-sim', '1');
      if (window.TeahouseFloor && typeof window.TeahouseFloor.closeOrderSlip === 'function') {
        window.TeahouseFloor.closeOrderSlip();
      }
    } else {
      el.removeAttribute('data-pause-sim');
    }
  }
  let activeModalType = null;
  function openModal(type, preserveNotice) {
    cleanupMinigames();
    const backdropEl = document.getElementById('modal-backdrop');
    const wasOpen = backdropEl.classList.contains('active');
    const prevType = activeModalType;
    if (!preserveNotice) modalNotice = null;
    if (activeModalType !== type) {
      editingStaffKey = null;
      confirmingFireKey = null;
    }
    activeModalType = type;

    const titleEl = document.getElementById('modal-title');
    const body = document.getElementById('modal-body');
    setModalPauseSim(Boolean(PAUSE_MODAL_TYPES[type]));
    backdropEl.classList.add('active');
    if (!wasOpen || prevType !== type) {
      sfx('paper');
    }
    renderHUD();
    renderEventToast();

    if (type === 'restroom') {
      titleEl.textContent = '伙計歇房 — 值班安排、自動輪值與體力恢復';
      renderRestRoomModalBody();
    } else if (type === 'suppliers') {
      const sLimits = getClassLimits(state.restClass);
      const maxStock = sLimits.maxStock;
      titleEl.textContent = '供應商與裝潢';
      const cats = ING_KEYS;
      body.innerHTML =
        renderLogisticsTabs('suppliers') +
        renderNoticeMarkup() +
        '<div class="panel-box">' +
          '<h4>五大核心食材庫存與供應商（單項庫容上限 ' + maxStock + ' 份 · ' + escapeHtml(formatRestRankLabel(state.restClass)) + '｜月底統一扣款）</h4>' +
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
              const favorVal = getPartnerFavor(s.id);
              const discPct = getPartnerDiscountPct(s.id);
              const effUnitCost = getSupplierUnitCost(s.id);
              const unitCostHtml = discPct > 0
                ? '<span class="price-orig">' + s.unitCost + '</span><b>' + effUnitCost + '</b> 文/份（-' + discPct + '%）'
                : s.unitCost + ' 文/份';
              return (
                '<div class="list-item">' +
                  '<div class="list-item-with-avatar">' +
                    (window.TeahouseAssets ? renderIconMarkup(window.TeahouseAssets.getIngredientArt(s.id), ING_LABELS[s.id], s.icon || '📦', 'item-art-thumb', true) : '') +
                    '<div>' +
                      '<span class="rank-badge rank-' + escapeHtml(s.rank) + '">' + escapeHtml(formatRankLabel(s.rank)) + '</span> ' +
                      '<strong>' + escapeHtml(s.name) + '</strong>（' + escapeHtml(s.district) + '·' + escapeHtml(ING_LABELS[s.id]) + '） ' +
                      '<span class="favor-pill">♥ 好感度 ' + favorVal + '/' + FAVOR_MAX + (discPct > 0 ? ' · -' + discPct + '%' : '') + '</span>' +
                      '<div class="stat-grid">' +
                        (s.unlocked
                          ? '單價 ' + unitCostHtml + ' ｜ 訂購 +' + s.qty + ' 份記帳 ' + formatNum(effUnitCost * s.qty) + ' 銅錢 ｜ 目前 ' + curQty + '/' + maxStock + ' 份'
                          : '🔒 請先至「九龍城」完成事件解鎖') +
                        (sp
                          ? ' ｜ 香料工坊：每小時 +' + sp.level + ' 份 ｜ 本級增香 ' + sp.usedThisRank + '/' + sp.maxPerRank + ' 次'
                          : '') +
                      '</div>' +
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
              const dispName = d.upgraded && d.upgradeName ? d.upgradeName : d.name;
              const totalAmb = d.ambience + (d.upgraded ? (d.upgradeAmbience || 0) : 0);
              return (
                '<div class="list-item">' +
                  '<div class="list-item-with-avatar">' +
                    (window.TeahouseAssets ? renderIconMarkup(window.TeahouseAssets.getDecorArt(d.id, d.upgraded), dispName, '🏮', 'item-art-thumb', true) : '') +
                    '<div>' +
                      '<span class="rank-badge rank-' + escapeHtml(rank) + '">' + escapeHtml(formatRestRankLabel(rank)) + '</span> ' +
                      '<strong>' + escapeHtml(dispName) + '</strong>（' + escapeHtml(supplier) + '）' +
                      (d.upgraded ? ' <span class="decor-upgraded-badge">★ 衙門永久升級</span>' : '') +
                      '<div class="stat-grid">' +
                        (d.bought || unlocked
                          ? '環境值 +' + totalAmb + (d.upgraded ? '（含升級 +' + (d.upgradeAmbience || 0) + '）' : '') + ' ｜ 茶樓評分 +' + scoreBonus + ' ｜ 月底記帳 ' + formatNum(d.cost) + ' 銅錢'
                          : '🔒 需茶樓達「' + escapeHtml(formatRestRankLabel(reqRank)) + '」解鎖 ｜ 環境值 +' + d.ambience + ' ｜ 評分 +' + scoreBonus + ' ｜ 記帳 ' + formatNum(d.cost) + ' 銅錢') +
                      '</div>' +
                    '</div>' +
                  '</div>' +
                  (d.bought
                    ? '<span style="color:#2E6F5E;font-weight:800;font-size:12px;">' + (d.upgraded ? '已升級陳設' : '已配置') + '</span>'
                    : (!unlocked
                      ? '<button type="button" class="btn btn-wood btn-sm" disabled>需達「' + escapeHtml(formatRestRankLabel(reqRank)) + '」解鎖</button>'
                      : '<button type="button" class="btn btn-sm" data-action="buy-decor" data-id="' + escapeHtml(d.id) + '">訂購（月底記帳 ' + formatNum(d.cost) + '）</button>')) +
                '</div>'
              );
            }).join('') +
          '</div>' +
        '</div>' +
        '<div class="overview-quick-bar">' +
          '<div class="overview-quick-links">' +
            '<button type="button" class="btn btn-wood btn-sm" data-action="switch-modal" data-modal-target="inventory">前往庫存</button>' +
            renderHelpHintLink('inventory', '食材、時產與裝潢說明', 'suppliers') +
          '</div>' +
          '<button type="button" class="btn btn-wood btn-sm" data-action="close-modal">關閉</button>' +
        '</div>';
    } else if (type === 'kitchen') {
      if (typeof ensureChefKitchenRoles === 'function') ensureChefKitchenRoles();
      const kLimits = getClassLimits(state.restClass);
      const chefFull = state.chefs.length >= kLimits.maxChefs;
      const eqList = Array.isArray(state.kitchenEquipment) ? state.kitchenEquipment : [];
      const eqQuota = getEquipmentUpgradeStats();
      const totalEqLv = eqList.reduce(function (sum, eq) { return sum + (Number(eq.level) || 1); }, 0);
      const maxEqLv = eqList.reduce(function (sum, eq) { return sum + (Number(eq.maxLevel) || KITCHEN_EQUIPMENT_MAX_LEVEL); }, 0);
      const speedBonusPct = Math.round((1 - getKitchenCookSpeedMult()) * 100);
      const qualityBonusPct = Math.round((getKitchenQualityMult() - 1) * 100);
      const kOverview = typeof getKitchenOverviewStats === 'function' ? getKitchenOverviewStats() : { seats: {}, counts: {}, deliveryPct: 100, avgCookPct: 100, coveredDishes: 0, enabledDishes: 0 };
      const roleCardsHtml = KITCHEN_ROLE_KEYS.map(function (rk) {
        const meta = KITCHEN_ROLES[rk];
        const cap = (kOverview.seats && kOverview.seats[rk]) || 1;
        const assigned = state.chefs.filter(function (c) { return c.kitchenRole === rk; });
        const chipsHtml = assigned.length
          ? assigned.map(function (c) {
              const fit = typeof getChefRoleScore === 'function' ? Math.round(getChefRoleScore(c, rk)) : 0;
              return '<span class="kitchen-role-chip">' + escapeHtml(c.name) + ' <small>(' + fit + ')</small></span>';
            }).join('')
          : '<span class="stock-empty-tag">目前空缺</span>';
        return (
          '<div class="kitchen-role-card' + (assigned.length === 0 ? ' empty' : '') + '">' +
            (window.TeahouseAssets && typeof window.TeahouseAssets.renderStationBannerHtml === 'function' ? window.TeahouseAssets.renderStationBannerHtml('kitchen', rk, meta.name) : '') +
            '<div class="kitchen-role-head">' +
              '<div class="kitchen-role-title">' + (window.TeahouseAssets ? renderIconMarkup(window.TeahouseAssets.getRoleArt(rk), meta.name, meta.icon, 'role-art-icon', false) : '<span>' + escapeHtml(meta.icon) + '</span>') + '<span>' + escapeHtml(meta.name) + '</span></div>' +
              '<span class="inv-status-pill ' + (assigned.length >= cap ? 'full' : (assigned.length > 0 ? 'ok' : 'empty')) + '">' + assigned.length + ' / ' + cap + ' 席</span>' +
            '</div>' +
            '<div class="kitchen-role-meta">主副屬性：<b>' + escapeHtml(meta.statLabel) + '</b><br/>' + escapeHtml(meta.desc) + '</div>' +
            '<div class="kitchen-role-chefs">' + chipsHtml + '</div>' +
          '</div>'
        );
      }).join('');
      titleEl.textContent = '廚房 — 職司席位、廚師與灶具狀況';
      body.innerHTML =
        renderPersonnelTabs('kitchen') +
        renderSceneBanner('kitchen_main_scene', '後廚重地', '職司席位 · 梁山大廚 · 後廚灶具') +
        renderNoticeMarkup() +
        '<div class="panel-box">' +
          '<h4>後廚職司與席位編排（' + escapeHtml(formatRestRankLabel(state.restClass)) + ' · 依職司計算烹調與傳菜速度）</h4>' +
          '<div class="inv-summary-bar" style="margin-bottom:10px;">' +
            '<div class="upgrade-stat"><span>啟用菜譜職司覆蓋</span><strong style="color:' + (kOverview.coveredDishes === kOverview.enabledDishes ? 'var(--jade)' : 'var(--crimson)') + ';">' + kOverview.coveredDishes + ' / ' + kOverview.enabledDishes + ' 道</strong></div>' +
            '<div class="upgrade-stat"><span>啟用菜品平均烹調效率</span><strong>' + kOverview.avgCookPct + '%</strong></div>' +
            '<div class="upgrade-stat"><span>傳菜口傳遞速度</span><strong style="color:var(--jade);">' + kOverview.deliveryPct + '%</strong></div>' +
          '</div>' +
          '<div class="kitchen-roles-grid">' + roleCardsHtml + '</div>' +
        '</div>' +
        '<div class="panel-box">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;gap:8px;flex-wrap:wrap;">' +
            '<h4 style="margin:0;">廚師狀況（' + state.chefs.length + '/' + kLimits.maxChefs + ' 人 · 《水滸傳》名錄 · 護衛／坦克）</h4>' +
            (chefFull
              ? '<button type="button" class="btn btn-wood btn-sm" disabled>已達「' + escapeHtml(formatRestRankLabel(state.restClass)) + '」上限（需晉升）</button>'
              : '<button type="button" class="btn btn-wood btn-sm" data-action="goto-guild" data-tab="chefs">前往官牙十三行「僱傭罪囚」</button>') +
          '</div>' +
          '<div class="row-list">' +
            state.chefs.map(function (c) {
              return renderStaffCardMarkup('chef', c);
            }).join('') +
          '</div>' +
        '</div>' +
        '<div class="panel-box">' +
          '<h4>後廚灶具狀況（本級剩餘升級 ' + eqQuota.remainingThisRank + '/' + eqQuota.maxPerRank + ' 次 · 最高 Lv.' + KITCHEN_EQUIPMENT_MAX_LEVEL + '）</h4>' +
          '<div class="inv-summary-bar" style="margin-bottom:10px;">' +
            '<div class="upgrade-stat"><span>灶具總等級</span><strong>' + totalEqLv + ' / ' + maxEqLv + '</strong></div>' +
            '<div class="upgrade-stat"><span>本級已升級（每級限 ' + eqQuota.maxPerRank + ' 次）</span><strong style="color:' + (eqQuota.remainingThisRank > 0 ? 'var(--jade)' : 'var(--crimson)') + ';">' + eqQuota.usedThisRank + ' / ' + eqQuota.maxPerRank + ' 次</strong></div>' +
            '<div class="upgrade-stat"><span>烹調時間 / 品質收益</span><strong>-' + speedBonusPct + '% / +' + qualityBonusPct + '%</strong></div>' +
          '</div>' +
          '<div class="row-list">' +
            eqList.map(function (eq) {
              const lv = Math.max(1, Number(eq.level) || 1);
              const maxLv = Math.max(1, Number(eq.maxLevel) || KITCHEN_EQUIPMENT_MAX_LEVEL);
              const isMax = lv >= maxLv;
              const cost = getKitchenEquipmentUpgradeCost(eq);
              const pct = Math.min(100, Math.round((lv / maxLv) * 100));
              const quotaOut = eqQuota.remainingThisRank <= 0;
              return (
                '<div class="equip-card">' +
                  '<div class="equip-top">' +
                    '<div class="equip-title">' +
                      (window.TeahouseAssets ? renderIconMarkup(window.TeahouseAssets.getEquipmentArt(eq.id), eq.name, eq.icon || '🛠', 'item-art-thumb sm', true) : '<span class="equip-icon">' + escapeHtml(eq.icon || '🛠') + '</span>') +
                      '<strong>' + escapeHtml(eq.name) + '</strong>' +
                      '<span class="equip-cat-tag">' + escapeHtml(eq.category) + '</span>' +
                      '<span class="staff-lv-pill">Lv.' + lv + '/' + maxLv + '</span>' +
                      '<span class="inv-status-pill ' + (isMax ? 'full' : 'ok') + '">' + (isMax ? '精良滿級' : '正常運作') + '</span>' +
                    '</div>' +
                    '<div class="list-actions">' +
                      (isMax
                        ? '<button type="button" class="btn btn-wood btn-sm" disabled>已達頂級 (Lv.' + maxLv + ')</button>'
                        : (quotaOut
                          ? '<button type="button" class="btn btn-wood btn-sm" disabled>本級次數已滿 (' + eqQuota.maxPerRank + '/' + eqQuota.maxPerRank + ')</button>'
                          : '<button type="button" class="btn btn-jade btn-sm" data-action="upgrade-equipment" data-id="' + escapeHtml(eq.id) + '"' + (state.money < cost ? ' disabled' : '') + '>升級 Lv.' + (lv + 1) + '（' + escapeHtml(formatCurrency(cost)) + '）</button>')) +
                    '</div>' +
                  '</div>' +
                  '<div class="equip-meter"><div class="equip-meter-fill' + (isMax ? ' maxed' : '') + '" style="width:' + pct + '%"></div></div>' +
                  '<div class="equip-desc">' + escapeHtml(eq.desc) + '</div>' +
                '</div>'
              );
            }).join('') +
            (state.wantedBoard && state.wantedBoard.imperialPlaque
              ? '<div class="list-item">' +
                  '<div class="list-item-with-avatar">' +
                    (window.TeahouseAssets ? renderIconMarkup(window.TeahouseAssets.getDecorArt('plaque', true), '御賜金龍匾額', '匾', 'item-art-thumb', true) : '') +
                    '<div>' +
                      '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">' +
                        '<span class="rank-badge rank-SS">御賜</span>' +
                        '<strong>御賜金龍匾額</strong>' +
                        '<span class="decor-upgraded-badge">★ 衙門永久升級</span>' +
                        '<span class="inv-status-pill ok">★ 永久陳設</span>' +
                      '</div>' +
                      '<div class="stat-grid">環境值 +22 ｜ 邊關平亂懸賞獲頒，懸於大堂正中招牌！</div>' +
                    '</div>' +
                  '</div>' +
                  '<div class="list-actions"><span style="color:#b45309;font-weight:800;font-size:12px;">永久懸掛中</span></div>' +
                '</div>'
              : '') +
          '</div>' +
        '</div>' +
        '<div class="overview-quick-bar">' +
          '<div class="overview-quick-links">' +
            '<button type="button" class="btn btn-wood btn-sm" data-action="switch-modal" data-modal-target="menu">查看菜譜管理</button>' +
            '<button type="button" class="btn btn-wood btn-sm" data-action="switch-modal" data-modal-target="inventory">查看食材庫存</button>' +
            renderHelpHintLink('menu', '菜譜與踩地雷說明', 'menu') +
          '</div>' +
          '<button type="button" class="btn btn-wood btn-sm" data-action="close-modal">關閉</button>' +
        '</div>';
    } else if (type === 'menu') {
      titleEl.textContent = '經典中華菜譜（茶攤 → 御樓）';
      body.innerHTML =
        renderNoticeMarkup() +
        '<div class="panel-box">' +
          '<h4>經典中華菜譜（已解鎖 ' + state.menu.filter(function (d) { return d.unlocked; }).length + '/' + state.menu.length + ' 道 · 依複雜度與食材 茶攤→御樓 分級，達等級後挑戰 20×20 踩地雷解鎖 · 限時 10 分鐘）</h4>' +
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
              const cookInfo = typeof getDishCookSpeedInfo === 'function' ? getDishCookSpeedInfo(d) : { requiredRoles: ['wok'], missingRoles: [], speedPct: 100 };
              const delivPct = typeof getKitchenDeliverySpeedMult === 'function' ? Math.round(getKitchenDeliverySpeedMult(d) * 100) : 100;
              const roleTags = cookInfo.requiredRoles.map(function (rk) {
                const meta = KITCHEN_ROLES[rk] || { icon: '👨‍🍳', name: rk };
                const miss = cookInfo.missingRoles.indexOf(rk) !== -1;
                return '<span class="dish-role-tag' + (miss ? ' missing' : '') + '">' + escapeHtml(meta.icon + ' ' + meta.name) + (miss ? '（缺員）' : '') + '</span>';
              }).join('');
              return (
                '<div class="list-item">' +
                  '<div class="list-item-with-avatar">' +
                    (window.TeahouseAssets ? renderIconMarkup(window.TeahouseAssets.getDishArt(d.id), d.name, '🍜', 'item-art-thumb md', true) : '') +
                    '<div>' +
                      '<span class="rank-badge rank-' + escapeHtml(dishRank) + '">' + escapeHtml(formatRestRankLabel(dishRank)) + '</span> ' +
                      (d.unlocked ? '<span class="dish-lv-badge">Lv.' + lv + '</span> ' : '') +
                      '<strong>' + escapeHtml(d.name) + '</strong>' +
                      ' <span class="dish-complexity-tag">' + escapeHtml(d.complexity || '特色料理') + '</span>' +
                      (trendTxt ? '<span style="font-size:11px;font-weight:800;color:' + (mult > 1.05 ? 'var(--crimson)' : '#475569') + ';">' + trendTxt + '</span>' : '') +
                      (d.unlocked && !canCook ? ' <span class="stock-empty-tag">缺料無法製作</span>' : '') +
                      (d.unlocked && cookInfo.missingRoles.length > 0 ? ' <span class="stock-empty-tag">缺員減速</span>' : '') +
                      '<div class="dish-ing-list">' + ingTags + '</div>' +
                      '<div class="dish-role-list"><span style="font-size:10px;font-weight:800;color:var(--ink-muted);">所需職司 (' + cookInfo.requiredRoles.length + ')：</span>' + roleTags + '</div>' +
                      '<div class="stat-grid">售價 ' + d.price + ' 銅錢 ｜ 烹調效率 <b>' + cookInfo.speedPct + '%</b> · 傳菜 <b>' + delivPct + '%</b> ｜ ' + (d.unlocked ? '可做 ' + minStock + ' 份 ｜ 累計售出 ' + d.sold + ' 份' : (rankReady ? '已達解鎖等級，可挑戰 20×20 踩地雷（10 分鐘）解鎖' : '🔒 需茶樓達「' + escapeHtml(formatRestRankLabel(dishRank)) + '」後挑戰解鎖')) + '</div>' +
                    '</div>' +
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
                          ? '<button type="button" class="btn btn-jade btn-sm" data-action="dish-open-minesweeper" data-id="' + escapeHtml(d.id) + '">挑戰 20×20 踩地雷解鎖（10分鐘）</button>'
                          : '<button type="button" class="btn btn-wood btn-sm" disabled>需達「' + escapeHtml(formatRestRankLabel(dishRank)) + '」解鎖</button>')) +
                  '</div>' +
                '</div>'
              );
            }).join('') +
            (state.wantedBoard && state.wantedBoard.imperialPlaque
              ? '<div class="list-item">' +
                  '<div class="list-item-with-avatar">' +
                    (window.TeahouseAssets ? renderIconMarkup(window.TeahouseAssets.getDecorArt('plaque', true), '御賜金龍匾額', '匾', 'item-art-thumb', true) : '') +
                    '<div>' +
                      '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">' +
                        '<span class="rank-badge rank-SS">御賜</span>' +
                        '<strong>御賜金龍匾額</strong>' +
                        '<span class="decor-upgraded-badge">★ 衙門永久升級</span>' +
                        '<span class="inv-status-pill ok">★ 永久陳設</span>' +
                      '</div>' +
                      '<div class="stat-grid">環境值 +22 ｜ 邊關平亂懸賞獲頒，懸於大堂正中招牌！</div>' +
                    '</div>' +
                  '</div>' +
                  '<div class="list-actions"><span style="color:#b45309;font-weight:800;font-size:12px;">永久懸掛中</span></div>' +
                '</div>'
              : '') +
          '</div>' +
        '</div>' +
        '<div class="overview-quick-bar">' +
          '<div class="overview-quick-links">' +
            '<button type="button" class="btn btn-wood btn-sm" data-action="switch-modal" data-modal-target="kitchen">前往廚房</button>' +
            '<button type="button" class="btn btn-wood btn-sm" data-action="switch-modal" data-modal-target="inventory">前往庫存</button>' +
            renderHelpHintLink('staff', '職司與席位說明', 'kitchen') +
          '</div>' +
          '<button type="button" class="btn btn-wood btn-sm" data-action="close-modal">關閉</button>' +
        '</div>';
    } else if (type === 'waiters') {
      if (typeof ensureWaiterRoles === 'function') ensureWaiterRoles();
      const wLimits = getClassLimits(state.restClass);
      const waiterFull = state.waiters.length >= wLimits.maxWaiters;
      const boughtDecorCount = state.decorations.filter(function (d) { return d.bought; }).length;
      const wSvc = typeof getWaiterServiceStats === 'function'
        ? getWaiterServiceStats()
        : { seats: {}, counts: {}, orderPct: 100, servePct: 100, billPct: 100, patienceBonusPct: 0, overallServePct: 100, coveredRoles: 0 };
      const wRoleCardsHtml = WAITER_ROLE_KEYS.map(function (rk) {
        const meta = WAITER_ROLES[rk];
        const cap = (wSvc.seats && wSvc.seats[rk]) || 1;
        const assigned = state.waiters.filter(function (w) { return w.waiterRole === rk; });
        const chipsHtml = assigned.length
          ? assigned.map(function (w) {
              const fit = typeof getWaiterRoleScore === 'function' ? Math.round(getWaiterRoleScore(w, rk)) : 0;
              return '<span class="kitchen-role-chip">' + escapeHtml(w.name) + ' <small>(' + fit + ')</small></span>';
            }).join('')
          : '<span class="stock-empty-tag">目前空缺</span>';
        return (
          '<div class="kitchen-role-card' + (assigned.length === 0 ? ' empty' : '') + '">' +
            (window.TeahouseAssets && typeof window.TeahouseAssets.renderStationBannerHtml === 'function' ? window.TeahouseAssets.renderStationBannerHtml('waiter', rk, meta.name) : '') +
            '<div class="kitchen-role-head">' +
              '<div class="kitchen-role-title">' + (window.TeahouseAssets ? renderIconMarkup(window.TeahouseAssets.getRoleArt(rk), meta.name, meta.icon, 'role-art-icon', false) : '<span>' + escapeHtml(meta.icon) + '</span>') + '<span>' + escapeHtml(meta.name) + '</span></div>' +
              '<span class="inv-status-pill ' + (assigned.length >= cap ? 'full' : (assigned.length > 0 ? 'ok' : 'empty')) + '">' + assigned.length + ' / ' + cap + ' 席</span>' +
            '</div>' +
            '<div class="kitchen-role-meta">主副屬性：<b>' + escapeHtml(meta.statLabel) + '</b><br/>' + escapeHtml(meta.desc) + '</div>' +
            '<div class="kitchen-role-chefs">' + chipsHtml + '</div>' +
          '</div>'
        );
      }).join('');
      titleEl.textContent = '外堂 — 職司席位、跑堂與裝潢狀況';
      body.innerHTML =
        renderPersonnelTabs('waiters') +
        renderSceneBanner('interior_main_hall', '茶樓外堂', '迎賓奉茶 · 紅樓跑堂 · 雅室裝潢') +
        renderNoticeMarkup() +
        '<div class="panel-box">' +
          '<h4>外堂職司與席位編排（' + escapeHtml(formatRestRankLabel(state.restClass)) + ' · 依職司計算服務與翻桌速度）</h4>' +
          '<div class="inv-summary-bar" style="margin-bottom:10px;">' +
            '<div class="upgrade-stat"><span>外堂綜合服務速度</span><strong style="color:var(--jade);">' + wSvc.overallServePct + '%</strong></div>' +
            '<div class="upgrade-stat"><span>點單 / 端菜速度</span><strong>' + wSvc.orderPct + '% / ' + wSvc.servePct + '%</strong></div>' +
            '<div class="upgrade-stat"><span>收銀翻桌 / 賓客耐心</span><strong>' + wSvc.billPct + '% / +' + Math.max(0, wSvc.patienceBonusPct) + '%</strong></div>' +
          '</div>' +
          '<div class="kitchen-roles-grid">' + wRoleCardsHtml + '</div>' +
        '</div>' +
        '<div class="panel-box">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;gap:8px;flex-wrap:wrap;">' +
            '<h4 style="margin:0;">跑堂狀況（' + state.waiters.length + '/' + wLimits.maxWaiters + ' 人 · 《紅樓夢》名錄 · 先鋒／輸出）</h4>' +
            (waiterFull
              ? '<button type="button" class="btn btn-wood btn-sm" disabled>已達「' + escapeHtml(formatRestRankLabel(state.restClass)) + '」上限（需晉升）</button>'
              : '<button type="button" class="btn btn-jade btn-sm" data-action="goto-guild" data-tab="waiters">前往官牙十三行「延攬官奴」</button>') +
          '</div>' +
          '<div class="row-list">' +
            state.waiters.map(function (w) {
              return renderStaffCardMarkup('waiter', w);
            }).join('') +
          '</div>' +
        '</div>' +
        '<div class="panel-box">' +
          '<h4>外堂裝潢狀況（每升 2 級解鎖新匠坊）</h4>' +
          '<div class="inv-summary-bar" style="margin-bottom:10px;">' +
            '<div class="upgrade-stat"><span>外堂環境值</span><strong style="color:var(--jade);">' + state.ambience + '</strong></div>' +
            '<div class="upgrade-stat"><span>已配置裝潢</span><strong>' + boughtDecorCount + ' / ' + state.decorations.length + ' 件</strong></div>' +
            '<div class="upgrade-stat"><span>開放雅座桌數</span><strong>' + wLimits.tables + ' 桌</strong></div>' +
          '</div>' +
          '<div class="row-list">' +
            state.decorations.map(function (d) {
              const rank = d.rank || 'F';
              const reqRank = d.unlockRank || rank;
              const unlocked = isDecorUnlocked(d, state.restClass);
              const supplier = d.supplier || '京都匠坊';
              const scoreBonus = d.scoreBonus || 0;
              const statusCls = d.bought ? 'ok' : (unlocked ? 'low' : 'empty');
              const statusTxt = d.upgraded ? '★ 永久升級中' : (d.bought ? '✔ 已配置' : (unlocked ? '已解鎖可訂購' : '🔒 需「' + formatRestRankLabel(reqRank) + '」'));
              const dispName = d.upgraded && d.upgradeName ? d.upgradeName : d.name;
              const totalAmb = d.ambience + (d.upgraded ? (d.upgradeAmbience || 0) : 0);
              return (
                '<div class="list-item">' +
                  '<div class="list-item-with-avatar">' +
                    (window.TeahouseAssets ? renderIconMarkup(window.TeahouseAssets.getDecorArt(d.id, d.upgraded), dispName, '🏮', 'item-art-thumb', true) : '') +
                    '<div>' +
                      '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">' +
                        '<span class="rank-badge rank-' + escapeHtml(rank) + '">' + escapeHtml(formatRestRankLabel(rank)) + '</span>' +
                        '<strong>' + escapeHtml(dispName) + '</strong>' +
                        (d.upgraded ? '<span class="decor-upgraded-badge">★ 衙門永久升級</span>' : '') +
                        '<span style="font-size:12px;color:var(--ink-muted);">（' + escapeHtml(supplier) + '）</span>' +
                        '<span class="inv-status-pill ' + statusCls + '">' + escapeHtml(statusTxt) + '</span>' +
                      '</div>' +
                      '<div class="stat-grid">' +
                        '環境值 +' + totalAmb + (d.upgraded ? '（含懸賞升級 +' + (d.upgradeAmbience || 0) + '）' : '') + ' ｜ 茶樓評分 +' + scoreBonus + ' ｜ 月底記帳 ' + formatNum(d.cost) + ' 銅錢' +
                      '</div>' +
                    '</div>' +
                  '</div>' +
                  '<div class="list-actions">' +
                    (d.bought
                      ? '<span style="color:#2E6F5E;font-weight:800;font-size:12px;">' + (d.upgraded ? '已升級陳設' : '陳設中') + '</span>'
                      : (!unlocked
                        ? '<button type="button" class="btn btn-wood btn-sm" disabled>需達「' + escapeHtml(formatRestRankLabel(reqRank)) + '」解鎖</button>'
                        : '<button type="button" class="btn btn-sm" data-action="buy-decor" data-id="' + escapeHtml(d.id) + '" data-return="waiters">訂購（月底記帳 ' + formatNum(d.cost) + '）</button>')) +
                  '</div>' +
                '</div>'
              );
            }).join('') +
            (state.wantedBoard && state.wantedBoard.imperialPlaque
              ? '<div class="list-item">' +
                  '<div class="list-item-with-avatar">' +
                    (window.TeahouseAssets ? renderIconMarkup(window.TeahouseAssets.getDecorArt('plaque', true), '御賜金龍匾額', '匾', 'item-art-thumb', true) : '') +
                    '<div>' +
                      '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">' +
                        '<span class="rank-badge rank-SS">御賜</span>' +
                        '<strong>御賜金龍匾額</strong>' +
                        '<span class="decor-upgraded-badge">★ 衙門永久升級</span>' +
                        '<span class="inv-status-pill ok">★ 永久陳設</span>' +
                      '</div>' +
                      '<div class="stat-grid">環境值 +22 ｜ 邊關平亂懸賞獲頒，懸於大堂正中招牌！</div>' +
                    '</div>' +
                  '</div>' +
                  '<div class="list-actions"><span style="color:#b45309;font-weight:800;font-size:12px;">永久懸掛中</span></div>' +
                '</div>'
              : '') +
          '</div>' +
        '</div>' +
        '<div class="overview-quick-bar">' +
          '<div class="overview-quick-links">' +
            '<button type="button" class="btn btn-wood btn-sm" data-action="switch-modal" data-modal-target="suppliers">前往供應商與裝潢</button>' +
            '<button type="button" class="btn btn-wood btn-sm" data-action="switch-modal" data-modal-target="overview">查看茶樓總覽</button>' +
            renderHelpHintLink('staff', '職司與席位說明', 'waiters') +
          '</div>' +
          '<button type="button" class="btn btn-wood btn-sm" data-action="close-modal">關閉</button>' +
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
        renderSceneBanner('interior_entrance_foyer', state.restaurantName, formatRestRankLabel(state.restClass) + ' · ' + formatChineseDate(state.month, state.week, true)) +
        renderNoticeMarkup() +
        '<div class="overview-signboard">' +
          '<div class="overview-signboard-top">' +
            '<span class="overview-signboard-label">茶樓招牌名稱（可於此處直接修改）</span>' +
            '<span class="rank-badge rank-' + escapeHtml(state.restClass) + '">' + escapeHtml(formatRestRankLabel(state.restClass)) + '</span>' +
          '</div>' +
          '<form class="overview-rename-form">' +
            '<input type="text" class="inline-rename-input overview-name-input" value="' + escapeHtml(state.restaurantName) + '" maxlength="14" aria-label="輸入新的茶樓名稱" />' +
            '<button type="submit" class="btn btn-jade btn-sm" data-action="save-restaurant-name">儲存招牌</button>' +
          '</form>' +
        '</div>' +
        '<div class="upgrade-grid">' +
          '<div class="upgrade-stat"><span>茶樓評級與評分</span><strong>' + escapeHtml(formatRestRankLabel(state.restClass)) + ' · ' + state.score + ' / ' + cap + '</strong></div>' +
          '<div class="upgrade-stat"><span>營業時辰</span><strong>' + formatChineseDate(state.month, state.week, true) + '</strong></div>' +
          '<div class="upgrade-stat"><span>現有財富 / 本月營收</span><strong>' + escapeHtml(formatCurrency(state.money)) + ' / +' + escapeHtml(formatCurrency(state.monthlyRevenue)) + '</strong></div>' +
          '<div class="upgrade-stat"><span>開放桌數 / 環境值</span><strong>' + limits.tables + ' 桌 · 環境 ' + state.ambience + '</strong></div>' +
          '<div class="upgrade-stat"><span>伙計名額</span><strong>廚師 ' + state.chefs.length + '/' + limits.maxChefs + ' ｜ 跑堂 ' + state.waiters.length + '/' + limits.maxWaiters + '</strong></div>' +
          '<div class="upgrade-stat"><span>預估月底支出（薪資+租金+記帳）</span><strong style="color:var(--crimson);">-' + formatNum(estExpense) + ' 文</strong></div>' +
        '</div>' +
        '<div class="panel-box">' +
          '<h4>經營進度一覽</h4>' +
          '<div class="ledger-list">' +
            '<div class="ledger-row"><span>食材庫存 / 總庫容</span><strong>' + totalStock + ' / ' + totalCap + ' 份（單項上限 ' + limits.maxStock + '）</strong></div>' +
            '<div class="ledger-row"><span>錢莊資產（存款 / 股市 / 借貸）</span><strong>' + (window.TeahouseBank ? ('存款 ' + escapeHtml(formatCurrency(window.TeahouseBank.getDepositBalance())) + ' / 股市 ' + escapeHtml(formatCurrency(window.TeahouseBank.getPortfolioValue())) + ' / 負債 ' + escapeHtml(formatCurrency(window.TeahouseBank.getTotalDebt()))) : '存款 0銅 / 股市 0銅 / 負債 0銅') + '</strong></div>' +
            '<div class="ledger-row"><span>農田開墾進度</span><strong>' + (window.TeahouseFarm ? (window.TeahouseFarm.getStats().unlockedCount + ' / ' + window.TeahouseFarm.getStats().total + ' 格（每小時 +' + window.TeahouseFarm.getStats().unlockedCount + ' 瓜菜）') : '0 / 36 格') + '</strong></div>' +
            '<div class="ledger-row"><span>魚塘海鮮時產</span><strong>' + (window.TeahouseFishPool ? ('每小時 +' + window.TeahouseFishPool.getStats().hourlyRate + ' 份（本級 ' + window.TeahouseFishPool.getStats().clearedThisRank + '/5 處）') : '每小時 +0 份') + '</strong></div>' +
            '<div class="ledger-row"><span>香料工坊時產</span><strong>' + (window.TeahouseTetris ? ('每小時 +' + window.TeahouseTetris.getSpiceStats().level + ' 份（完成 ' + window.TeahouseTetris.getSpiceStats().level + ' 次俄羅斯方塊增香）') : '每小時 +0 份') + '</strong></div>' +
            '<div class="ledger-row"><span>報紙頭版招貼</span><strong>' + (window.TeahousePinball ? ('本級 ' + window.TeahousePinball.getAdStats().usedThisRank + '/' + window.TeahousePinball.getAdStats().maxPerRank + ' 次 · 累計 ' + window.TeahousePinball.getAdStats().totalAds + ' 次') : '本級 0/5 次') + '</strong></div>' +
            '<div class="ledger-row"><span>菜譜解鎖進度</span><strong>' + state.menu.filter(function (d) { return d.unlocked; }).length + ' / ' + state.menu.length + ' 道</strong></div>' +
            '<div class="ledger-row"><span>供應商商路解鎖</span><strong>' + unlockedCount + ' / ' + suppliersList.length + ' 家</strong></div>' +
            '<div class="ledger-row"><span>裝潢添購</span><strong>' + boughtDecor + ' / ' + state.decorations.length + ' 件（已解鎖 ' + unlockedDecor + ' 家供應商）</strong></div>' +
            '<div class="ledger-row"><span>累計售出佳餚</span><strong>' + formatNum(totalSold) + ' 份</strong></div>' +
            '<div class="ledger-row"><span>最暢銷招牌菜</span><strong>' + (topDish ? escapeHtml(topDish.name) + '（' + topDish.sold + ' 份）' : '尚無銷售紀錄') + '</strong></div>' +
          '</div>' +
        '</div>' +
        '<div class="panel-box">' +
          '<h4>近期紀錄與事件日誌</h4>' +
          '<div class="row-list" style="font-size:12px;">' +
            state.eventLog.slice(0, 8).map(function (l) {
              return '<div class="list-item">' + escapeHtml(l) + '</div>';
            }).join('') +
          '</div>' +
        '</div>' +
        '<div class="overview-quick-bar">' +
          '<div class="overview-quick-links">' +
            '<button type="button" class="btn btn-jade btn-sm" data-action="open-class-upgrade">查看評級晉升</button>' +
            '<button type="button" class="btn btn-wood btn-sm" data-action="switch-modal" data-modal-target="inventory">庫存</button>' +
            '<button type="button" class="btn btn-wood btn-sm" data-action="switch-modal" data-modal-target="bank">錢莊</button>' +
            '<button type="button" class="btn btn-wood btn-sm" data-action="switch-modal" data-modal-target="farm">農田</button>' +
            '<button type="button" class="btn btn-wood btn-sm" data-action="switch-modal" data-modal-target="fishpool">魚塘</button>' +
            '<button type="button" class="btn btn-wood btn-sm" data-action="switch-modal" data-modal-target="suppliers">供應商</button>' +
            '<button type="button" class="btn btn-wood btn-sm" data-action="switch-modal" data-modal-target="menu">菜譜</button>' +
            '<button type="button" class="btn btn-wood btn-sm" data-action="switch-modal" data-modal-target="kitchen">廚房</button>' +
            '<button type="button" class="btn btn-wood btn-sm" data-action="switch-modal" data-modal-target="waiters">外堂</button>' +
            renderHelpHintLink('ranks', '品級與貨幣說明', 'overview') +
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
        renderLogisticsTabs('inventory') +
        renderSceneBanner('kitchen_pantry_cellar', '茶樓庫房', '五大核心食材存量與庫容上限') +
        renderNoticeMarkup() +
        '<div class="inv-summary-bar">' +
          '<div class="upgrade-stat"><span>總食材存量 / 總庫容</span><strong>' + totalStock + ' / ' + totalCap + ' 份</strong></div>' +
          '<div class="upgrade-stat"><span>單項庫容上限（' + escapeHtml(formatRestRankLabel(state.restClass)) + '）</span><strong>' + maxStock + ' 份</strong></div>' +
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
                    (window.TeahouseAssets ? renderIconMarkup(window.TeahouseAssets.getIngredientArt(k), ING_LABELS[k], (s && s.icon) || '📦', 'item-art-thumb sm', true) : '<span>' + escapeHtml((s && s.icon) || '📦') + '</span>') +
                    '<span>' + escapeHtml(ING_LABELS[k]) + '</span>' +
                    '<span style="color:var(--ink-muted);font-size:12px;">' + qty + ' / ' + maxStock + ' 份</span>' +
                    '<span class="inv-status-pill ' + stateCls + '">' + stateTxt + '</span>' +
                    '<span style="font-size:11px;color:' + (mult > 1.05 ? 'var(--crimson)' : mult < 0.95 ? '#475569' : 'var(--ink-muted)') + ';">' + trendTxt + '</span>' +
                  '</div>' +
                  '<div class="list-actions">' +
                    (s && s.unlocked
                      ? (room <= 0
                        ? '<button type="button" class="btn btn-wood btn-sm" disabled>庫房已滿</button>'
                        : '<button type="button" class="btn btn-jade btn-sm" data-action="inv-order-stock" data-id="' + escapeHtml(k) + '" data-mult="1">+' + q1 + ' 份（記帳 ' + formatNum(getSupplierUnitCost(k) * q1) + (getPartnerDiscountPct(k) > 0 ? ' / -' + getPartnerDiscountPct(k) + '%' : '') + '）</button>' +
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
            '<button type="button" class="btn btn-jade btn-sm" data-action="switch-modal" data-modal-target="fishpool">前往魚塘釣魚</button>' +
            '<button type="button" class="btn btn-wood btn-sm" data-action="switch-modal" data-modal-target="suppliers">前往供應商與裝潢</button>' +
            '<button type="button" class="btn btn-wood btn-sm" data-action="switch-modal" data-modal-target="menu">前往菜譜管理</button>' +
            renderHelpHintLink('inventory', '食材與時產說明', 'inventory') +
          '</div>' +
          '<button type="button" class="btn btn-wood btn-sm" data-action="close-modal">關閉</button>' +
        '</div>';
    } else if (type === 'bank') {
      if (window.TeahouseBank) {
        window.TeahouseBank.open('stocks', {
          onUpdate: function () {
            renderHUD();
            renderCityMap();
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
    } else if (type === 'fishpool') {
      if (window.TeahouseFishPool) {
        window.TeahouseFishPool.openPoolModal({
          onUpdate: function () {
            renderHUD();
            saveGame();
          }
        });
      }
    } else if (type === 'guild') {
      const gLimits = getClassLimits(state.restClass);
      const waiterFull = state.waiters.length >= gLimits.maxWaiters;
      const chefFull = state.chefs.length >= gLimits.maxChefs;
      const offer = ensureMonthlyGuildOffer();
      const monthLabel = formatChineseMonth(state.month, true);
      const offerChefs = offer.chefs.map(function (nm) {
        return WATER_MARGIN_INMATES.find(function (x) { return x.name === nm; });
      }).filter(Boolean);
      const offerWaiters = offer.waiters.map(function (nm) {
        return RED_CHAMBER_RECRUITS.find(function (x) { return x.name === nm; });
      }).filter(Boolean);
      const totalAvailChefs = WATER_MARGIN_INMATES.filter(function (inm) {
        return !state.chefs.some(function (c) { return c.profileKey === inm.name || c.name === inm.name; });
      }).length;
      const totalAvailWaiters = RED_CHAMBER_RECRUITS.filter(function (rec) {
        return !state.waiters.some(function (w) { return w.profileKey === rec.name || w.name === rec.name; });
      }).length;
      const tabBarHtml =
        '<div class="yamen-tabs">' +
          '<button type="button" class="yamen-tab-btn' + (guildTab === 'waiters' ? ' active' : '') + '" data-action="guild-tab" data-tab="waiters">' +
            '📜 延攬官奴（本月 ' + offerWaiters.length + ' 位）' +
          '</button>' +
          '<button type="button" class="yamen-tab-btn' + (guildTab === 'chefs' ? ' active' : '') + '" data-action="guild-tab" data-tab="chefs">' +
            '⛓ 僱傭罪囚（本月 ' + offerChefs.length + ' 位）' +
          '</button>' +
        '</div>';

      if (guildTab === 'chefs') {
        const availInOfferChefs = offerChefs.filter(function (inm) {
          return !state.chefs.some(function (c) { return c.profileKey === inm.name || c.name === inm.name; });
        }).length;
        titleEl.textContent = '官牙十三行 — 僱傭罪囚（' + monthLabel + '限額名單）';
        body.innerHTML =
          renderSceneBanner('guild', '官牙十三行', '九龍城官辦牙行 · 每月限量引薦候選') +
          renderNoticeMarkup() +
          tabBarHtml +
          '<div class="inv-summary-bar">' +
            '<div class="upgrade-stat"><span class="inline-art-row">' + (window.TeahouseAssets ? renderIconMarkup(window.TeahouseAssets.getSystemArt('guild'), '', '', 'inline-art-icon md', false) : '') + '後廚名額（' + escapeHtml(formatRestRankLabel(state.restClass)) + '上限）</span><strong>' + state.chefs.length + ' / ' + gLimits.maxChefs + ' 人</strong></div>' +
            '<div class="upgrade-stat"><span>持有財富</span><strong>' + escapeHtml(formatCurrency(state.money)) + '</strong></div>' +
            '<div class="upgrade-stat"><span>本月候選 / 總待募</span><strong>' + availInOfferChefs + ' / ' + offerChefs.length + ' 位（總餘 ' + totalAvailChefs + ' 位）</strong></div>' +
          '</div>' +
          '<div style="font-size:12px;color:var(--ink-muted);line-height:1.5;">' +
            '本月（<b>' + escapeHtml(monthLabel) + '</b>）官牙十三行限量引薦 <b>' + GUILD_MONTHLY_CANDIDATES + ' 位</b>罪囚大廚候選（F～S 潛力），每月月初自動換新！全數絕代潛力人物僅出現於「怡紅院」。' +
          '</div>' +
          '<div class="row-list">' +
            (offerChefs.length
              ? offerChefs.map(function (inm) {
                  const hired = state.chefs.some(function (c) { return c.profileKey === inm.name || c.name === inm.name; });
                  const rank = calcRank(inm.stats);
                  const prof = getStaffProfile({ name: inm.name, profileKey: inm.name, role: 'chef', stats: inm.stats });
                  const estSal = calcStaffSalary({ role: 'chef', stats: inm.stats });
                  return (
                    '<div class="list-item">' +
                      '<div class="list-item-with-avatar">' +
                        renderPortraitMarkup(inm, 'chef', 'staff-row-avatar md chef', true, '') +
                        '<div>' +
                          '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">' +
                            '<span class="rank-badge rank-' + escapeHtml(rank) + '">' + escapeHtml(formatRankLabel(rank)) + '</span>' +
                            '<span class="staff-nickname-badge sm"><span class="staff-nickname-shine">' + escapeHtml(inm.title) + '</span></span>' +
                            '<strong>' + escapeHtml(inm.name) + '</strong>' +
                            renderGenderBadge(inm.gender) +
                            '<span class="staff-cap-tag">潛力 ' + escapeHtml(formatRankLabel(prof.maxRank)) + '</span>' +
                            '<span class="yamen-crime-tag">案由：' + escapeHtml(inm.crime) + '</span>' +
                          '</div>' +
                          '<div class="stat-grid">速 ' + inm.stats.spd + ' ／ 技 ' + inm.stats.skill + ' ／ 知 ' + inm.stats.knowledge + ' ／ 團 ' + inm.stats.teamwork + ' ｜ 預估月薪 ' + formatCurrency(estSal) + '</div>' +
                        '</div>' +
                      '</div>' +
                      '<div class="list-actions">' +
                        (hired
                          ? '<span class="inv-status-pill ok">已保釋在職</span>'
                          : '<button type="button" class="btn btn-jade btn-sm" data-action="guild-hire-convict" data-name="' + escapeHtml(inm.name) + '"' + ((chefFull || state.money < inm.bail) ? ' disabled' : '') + '>' +
                              (chefFull ? '名額已滿' : '僱傭罪囚（保釋 ' + escapeHtml(formatCurrency(inm.bail)) + '）') +
                            '</button>') +
                      '</div>' +
                    '</div>'
                  );
                }).join('')
              : '<div class="list-item" style="justify-content:center;color:var(--ink-muted);">所有名冊大廚皆已納入麾下！</div>') +
          '</div>' +
          '<div class="overview-quick-bar">' +
            '<div class="overview-quick-links">' +
              '<button type="button" class="btn btn-wood btn-sm" data-action="switch-modal" data-modal-target="kitchen">前往廚房查看</button>' +
              '<button type="button" class="btn btn-wood btn-sm" data-action="switch-modal" data-modal-target="help">人物圖鑑（' + (WATER_MARGIN_ALL.length + RED_CHAMBER_ALL.length) + '）</button>' +
              renderHelpHintLink('city', '牙行與懸賞說明', 'guild') +
            '</div>' +
            '<button type="button" class="btn btn-wood btn-sm" data-action="close-modal">離開牙行</button>' +
          '</div>';
      } else {
        const availInOfferWaiters = offerWaiters.filter(function (rec) {
          return !state.waiters.some(function (w) { return w.profileKey === rec.name || w.name === rec.name; });
        }).length;
        titleEl.textContent = '官牙十三行 — 延攬官奴（' + monthLabel + '限額名單）';
        body.innerHTML =
          renderSceneBanner('guild', '官牙十三行', '九龍城官辦牙行 · 每月限量引薦候選') +
          renderNoticeMarkup() +
          tabBarHtml +
          '<div class="inv-summary-bar">' +
            '<div class="upgrade-stat"><span class="inline-art-row">' + (window.TeahouseAssets ? renderIconMarkup(window.TeahouseAssets.getSystemArt('guild'), '', '', 'inline-art-icon md', false) : '') + '外堂名額（' + escapeHtml(formatRestRankLabel(state.restClass)) + '上限）</span><strong>' + state.waiters.length + ' / ' + gLimits.maxWaiters + ' 人</strong></div>' +
            '<div class="upgrade-stat"><span>持有財富</span><strong>' + escapeHtml(formatCurrency(state.money)) + '</strong></div>' +
            '<div class="upgrade-stat"><span>本月候選 / 總待募</span><strong>' + availInOfferWaiters + ' / ' + offerWaiters.length + ' 位（總餘 ' + totalAvailWaiters + ' 位）</strong></div>' +
          '</div>' +
          '<div style="font-size:12px;color:var(--ink-muted);line-height:1.5;">' +
            '本月（<b>' + escapeHtml(monthLabel) + '</b>）官牙十三行限量引薦 <b>' + GUILD_MONTHLY_CANDIDATES + ' 位</b>官奴跑堂候選（F～S 潛力），每月月初自動換新！全數絕代潛力人物僅出現於「怡紅院」。' +
          '</div>' +
          '<div class="row-list">' +
            (offerWaiters.length
              ? offerWaiters.map(function (rec) {
                  const hired = state.waiters.some(function (w) { return w.profileKey === rec.name || w.name === rec.name; });
                  const rank = calcRank(rec.stats);
                  const prof = getStaffProfile({ name: rec.name, profileKey: rec.name, role: 'waiter', stats: rec.stats });
                  const estSal = calcStaffSalary({ role: 'waiter', stats: rec.stats });
                  return (
                    '<div class="list-item">' +
                      '<div class="list-item-with-avatar">' +
                        renderPortraitMarkup(rec, 'waiter', 'staff-row-avatar md waiter', true, '') +
                        '<div>' +
                          '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">' +
                            '<span class="rank-badge rank-' + escapeHtml(rank) + '">' + escapeHtml(formatRankLabel(rank)) + '</span>' +
                            '<span class="staff-nickname-badge sm"><span class="staff-nickname-shine">' + escapeHtml(rec.title) + '</span></span>' +
                            '<strong>' + escapeHtml(rec.name) + '</strong>' +
                            renderGenderBadge(rec.gender) +
                            '<span class="staff-cap-tag">潛力 ' + escapeHtml(formatRankLabel(prof.maxRank)) + '</span>' +
                            '<span style="font-size:11px;color:var(--ink-muted);">' + escapeHtml(rec.originNote) + '</span>' +
                          '</div>' +
                          '<div class="stat-grid">速 ' + rec.stats.spd + ' ／ 技 ' + rec.stats.skill + ' ／ 管 ' + rec.stats.management + ' ／ 團 ' + rec.stats.teamwork + ' ｜ 預估月薪 ' + formatCurrency(estSal) + '</div>' +
                        '</div>' +
                      '</div>' +
                      '<div class="list-actions">' +
                        (hired
                          ? '<span class="inv-status-pill ok">已在職</span>'
                          : '<button type="button" class="btn btn-jade btn-sm" data-action="guild-hire-waiter" data-name="' + escapeHtml(rec.name) + '"' + ((waiterFull || state.money < rec.fee) ? ' disabled' : '') + '>' +
                              (waiterFull ? '名額已滿' : '延攬官奴（聘銀 ' + escapeHtml(formatCurrency(rec.fee)) + '）') +
                            '</button>') +
                      '</div>' +
                    '</div>'
                  );
                }).join('')
              : '<div class="list-item" style="justify-content:center;color:var(--ink-muted);">所有名冊跑堂皆已納入麾下！</div>') +
          '</div>' +
          '<div class="overview-quick-bar">' +
            '<div class="overview-quick-links">' +
              '<button type="button" class="btn btn-wood btn-sm" data-action="switch-modal" data-modal-target="waiters">前往外堂查看</button>' +
              '<button type="button" class="btn btn-wood btn-sm" data-action="switch-modal" data-modal-target="help">人物圖鑑（' + (WATER_MARGIN_ALL.length + RED_CHAMBER_ALL.length) + '）</button>' +
              renderHelpHintLink('city', '牙行與懸賞說明', 'guild') +
            '</div>' +
            '<button type="button" class="btn btn-wood btn-sm" data-action="close-modal">離開牙行</button>' +
          '</div>';
      }
    } else if (type === 'yamen') {
      const wb = ensureWantedBoard();
      const readyBounties = getClaimableBounties();
      const completedBossCount = WANTED_BOUNTIES.filter(function (b) { return (wb.bossProgress[b.bossId] || 0) >= 100; }).length;
      titleEl.textContent = '廣南東道九龍司衙門 — 懸賞通緝榜（各要犯須達 100% 且符茶樓等級）';
      const bountyCardsHtml = WANTED_BOUNTIES.map(function (b) {
        const s = state.suppliers[b.bossId];
        const bossName = s ? s.boss : b.bossId;
        const district = s ? s.district : '';
        const ptsPerWin = WANTED_BOSS_POINTS[b.bossId] || 20;
        const defeats = wb.defeats[b.bossId] || 0;
        const bossPct = wb.bossProgress[b.bossId] || 0;
        const claimed = wb.claimedIds.indexOf(b.id) !== -1;
        const rankMet = isWantedRankMet(b, state.restClass);
        const ready = !claimed && bossPct >= 100 && rankMet;
        const needRankOnly = !claimed && bossPct >= 100 && !rankMet;
        const dynCash = getWantedBountyCash(b, state.restClass);
        const targetDecor = b.decoId === 'plaque' ? null : state.decorations.find(function (d) { return d.id === b.decoId; });
        const upgradeDesc = b.decoId === 'plaque'
          ? '永久獲頒「<b>' + escapeHtml(b.upgradeName) + '</b>」（環境 +' + b.ambienceBonus + ' ／ 評分 +' + b.scoreBonus + '）'
          : '<b>' + escapeHtml(targetDecor ? targetDecor.name : b.decoId) + ' ➔ ' + escapeHtml(b.upgradeName) + '</b>（環境 +' + b.ambienceBonus + ' ／ 評分 +' + b.scoreBonus + '）';

        let pillCls = 'empty';
        let pillTxt = '進度 ' + bossPct + '% / 100%';
        if (claimed) { pillCls = 'ok'; pillTxt = '✔ 已領取'; }
        else if (ready) { pillCls = 'full'; pillTxt = '🎁 可領取懸賞'; }
        else if (needRankOnly) { pillCls = 'low'; pillTxt = '待升至「' + formatRestRankLabel(b.reqRank) + '」'; }

        let actionHtml = '';
        if (claimed) {
          actionHtml = '<span style="color:var(--jade);font-weight:800;font-size:12px;">已頒發賞銀與永久升級</span>';
        } else if (ready) {
          actionHtml = '<button type="button" class="btn btn-jade btn-sm" data-action="yamen-claim-bounty" data-id="' + escapeHtml(b.id) + '">領取懸賞（' + escapeHtml(formatCurrency(dynCash)) + '）</button>';
        } else if (needRankOnly) {
          actionHtml = '<button type="button" class="btn btn-wood btn-sm" disabled>需茶樓達「' + escapeHtml(formatRestRankLabel(b.reqRank)) + '」領賞</button>';
        } else {
          actionHtml = '<button type="button" class="btn btn-wood btn-sm" disabled>尚差 ' + (100 - bossPct) + '%（約 ' + Math.ceil((100 - bossPct) / ptsPerWin) + ' 勝）</button>';
        }

        return (
          '<div class="wanted-bounty-card' + (claimed ? ' claimed' : (ready ? ' ready' : '')) + '">' +
            '<div class="wanted-bounty-head">' +
              '<div class="wanted-bounty-title">' +
                (window.TeahouseAssets ? renderIconMarkup(window.TeahouseAssets.getBossArt(b.bossId), bossName, '⚔', 'wanted-boss-avatar', true) : '') +
                '<span class="rank-badge rank-' + escapeHtml(b.reqRank) + '">需 ' + escapeHtml(formatRestRankLabel(b.reqRank)) + '</span>' +
                '<strong>' + escapeHtml(b.tierLabel) + ' — ' + escapeHtml(bossName) + '</strong>' +
                '<span style="font-size:11px;color:var(--ink-muted);">（' + escapeHtml(district) + ' · 每勝 +' + ptsPerWin + '% · 已討伐 ' + defeats + ' 次）</span>' +
                '<span class="inv-status-pill ' + pillCls + '">' + escapeHtml(pillTxt) + '</span>' +
              '</div>' +
              '<div class="list-actions">' + actionHtml + '</div>' +
            '</div>' +
            '<div class="equip-meter"><div class="equip-meter-fill' + (bossPct >= 100 ? ' maxed' : '') + '" style="width:' + bossPct + '%"></div></div>' +
            '<div class="wanted-bounty-rewards">' +
              '<span>💰 賞銀（依目前「<b>' + escapeHtml(formatRestRankLabel(state.restClass)) + '</b>」核算）：<b>' + escapeHtml(formatCurrency(dynCash)) + '</b></span>' +
              '<span>🏮 永久裝潢升級：' + upgradeDesc + '</span>' +
            '</div>' +
          '</div>'
        );
      }).join('');

      body.innerHTML =
        renderSceneBanner('yamen', '廣南東道九龍司衙門', '懸賞通緝榜 · 討伐要犯領賞升級裝潢') +
        renderNoticeMarkup() +
        '<div class="inv-summary-bar">' +
          '<div class="upgrade-stat"><span class="inline-art-row">' + (window.TeahouseAssets ? renderIconMarkup(window.TeahouseAssets.getSystemArt('yamen'), '', '', 'inline-art-icon md', false) : '') + '累計討伐勝場</span><strong>' + wb.battlesWon + ' 場</strong></div>' +
          '<div class="upgrade-stat"><span>要犯達 100% 進度</span><strong style="color:var(--crimson);">' + completedBossCount + ' / ' + WANTED_BOUNTIES.length + ' 名</strong></div>' +
          '<div class="upgrade-stat"><span>可領取 / 已領取懸賞</span><strong>' + readyBounties.length + ' 可領 ｜ ' + wb.claimedIds.length + ' / ' + WANTED_BOUNTIES.length + ' 已領</strong></div>' +
        '</div>' +
        '<div style="font-size:12px;color:var(--ink-muted);line-height:1.5;">' +
          '每名在逃要犯皆須個別討伐達 <b>100%</b>，且茶樓評級須達該懸賞要求，方可領取依<b>目前茶樓等級核算</b>的賞銀與永久裝潢升級！' +
        '</div>' +
        '<div class="panel-box">' +
          '<h4>五方要犯通緝進度與懸賞獎勵</h4>' +
          '<div class="row-list">' + bountyCardsHtml + '</div>' +
        '</div>' +
        '<div class="overview-quick-bar">' +
          '<div class="overview-quick-links">' +
            '<button type="button" class="btn btn-wood btn-sm" data-action="switch-modal" data-modal-target="waiters">前往外堂查看裝潢</button>' +
            '<button type="button" class="btn btn-wood btn-sm" data-action="goto-map">返回九龍城討伐</button>' +
            renderHelpHintLink('city', '懸賞與戰鬥說明', 'yamen') +
          '</div>' +
          '<button type="button" class="btn btn-wood btn-sm" data-action="close-modal">離開衙門</button>' +
        '</div>';
    } else if (type === 'calendar') {
      const monthTotal = Math.max(1, Math.floor(Number(state.month) || 1));
      const yearIdx = Math.floor((monthTotal - 1) / 12) + 1;
      const yearLabel = yearIdx === 1 ? '元年' : toChineseNumber(yearIdx) + '年';
      const curMonthIdx = (monthTotal - 1) % 12;
      const curWeek = Math.max(1, Math.min(4, Number(state.week) || 1));
      const festStats = window.TeahouseFestival
        ? window.TeahouseFestival.getStats()
        : {
            active: isMidAutumnFestival(monthTotal),
            monthsUntil: (6 - curMonthIdx + 12) % 12,
            riddleTickets: 0,
            poetryTickets: 0,
            hiredChefs: 0,
            totalChefs: FESTIVAL_SS_CHEFS.length,
            hiredWaiters: 0,
            totalWaiters: FESTIVAL_SS_WAITERS.length,
            canClaimChef: false,
            canClaimWaiter: false
          };
      const seasonMeta = [
        { key: 'spring', label: '春' },
        { key: 'summer', label: '夏' },
        { key: 'autumn', label: '秋' },
        { key: 'winter', label: '冬' }
      ];

      titleEl.textContent = state.restaurantName + ' — ' + yearLabel + ' 歲時年曆與九龍城節慶';

      const bannerHtml = festStats.active
        ? '<div class="fest-banner active cal-banner">' +
            '<span>🏮 <strong>立秋 · 中秋節盛會進行中！</strong> 前往九龍城「怡紅院」完成燈謎與對詩，贏取 絕代級傳奇夥伴！</span>' +
            '<button type="button" class="btn btn-sm" data-action="open-festival" data-mode="hub">前往怡紅院參加中秋節</button>' +
          '</div>'
        : '<div class="fest-banner offseason cal-banner">' +
            '<span>🌙 每逢「<b>立秋</b>」九龍城舉辦 <b>中秋節盛會</b>（怡紅院）。距離下次中秋節尚餘 <b>' + festStats.monthsUntil + '</b> 個月。</span>' +
          '</div>';

      const monthCardsHtml = CN_MONTHS.map(function (mName, idx) {
        const sMeta = seasonMeta[Math.floor(idx / 3)];
        const isCurrent = idx === curMonthIdx;
        const isPast = idx < curMonthIdx;
        const monthFests = CITY_FESTIVALS.filter(function (f) { return f.monthIndex === idx; });
        const hasFest = monthFests.length > 0;
        const isFestNow = hasFest && isCurrent;
        const statusText = isCurrent
          ? '本月 · ' + CN_WEEKS[curWeek - 1]
          : (isPast ? '已過' : ((idx - curMonthIdx) + ' 個月後'));

        const pipsHtml = isCurrent
          ? '<div class="cal-week-pips">' +
              CN_WEEKS.map(function (wLabel, wi) {
                const wNum = wi + 1;
                const cls = wNum < curWeek ? 'done' : (wNum === curWeek ? 'now' : '');
                return '<span class="cal-week-pip ' + cls + '" title="' + escapeHtml(wLabel) + '">' + toChineseNumber(wNum) + '</span>';
              }).join('') +
            '</div>'
          : '';

        const festsHtml = monthFests.map(function (f) {
          return (
            '<div class="cal-fest-pill' + (isFestNow ? ' active' : '') + '">' +
              '<span>' + escapeHtml(f.icon) + ' ' + escapeHtml(f.name.replace('盛會', '')) + ' · ' + escapeHtml(f.location) + '</span>' +
            '</div>' +
            '<div class="cal-fest-sub">' + (isFestNow ? '進行中！' : '燈謎 / 對詩 → 絕代夥伴') + '</div>'
          );
        }).join('');

        return (
          '<div class="cal-month-card ' + sMeta.key +
            (isCurrent ? ' is-current' : '') +
            (isPast ? ' is-past' : '') +
            (hasFest ? ' has-festival' : '') +
            (isFestNow ? ' is-festival-now' : '') + '">' +
            '<div class="cal-month-top">' +
              '<span class="cal-season-badge ' + sMeta.key + ' inline-art-row">' + (window.TeahouseAssets ? renderIconMarkup(window.TeahouseAssets.getSeasonArt(sMeta.key), sMeta.label, '', 'inline-art-icon', false) : '') + sMeta.label + '</span>' +
              '<span class="cal-month-num">第' + toChineseNumber(idx + 1) + '月</span>' +
            '</div>' +
            '<div class="cal-month-name">' + escapeHtml(mName) + '</div>' +
            '<div class="cal-month-status">' + escapeHtml(statusText) + '</div>' +
            pipsHtml +
            festsHtml +
          '</div>'
        );
      }).join('');

      const festCardsHtml = CITY_FESTIVALS.map(function (f) {
        const isActive = curMonthIdx === f.monthIndex;
        const rightCtrlHtml = isActive
          ? '<button type="button" class="btn btn-sm" data-action="' + escapeHtml(f.action) + '" data-mode="' + escapeHtml(f.actionMode) + '">前往' + escapeHtml(f.location) + '參加</button>'
          : '<span class="inv-status-pill low">立秋開放（尚餘 ' + festStats.monthsUntil + ' 個月）</span>';
        return (
          '<div class="cal-festival-card' + (isActive ? ' active' : '') + '">' +
            '<div class="cal-festival-head">' +
              '<div class="cal-festival-title">' +
                (window.TeahouseAssets ? renderIconMarkup(window.TeahouseAssets.getSeasonArt('midautumn'), f.name, f.icon, 'sys-art-icon', false) : '<span>' + escapeHtml(f.icon) + '</span>') +
                '<strong>' + escapeHtml(f.name) + '</strong>' +
                '<span class="rank-badge rank-SS rank-badge-sm">' + escapeHtml(f.monthName) + ' · 第' + toChineseNumber(f.monthIndex + 1) + '月</span>' +
                '<span class="cal-festival-loc">地點：九龍城 · ' + escapeHtml(f.location) + '</span>' +
              '</div>' +
              rightCtrlHtml +
            '</div>' +
            '<div class="cal-festival-desc">' + escapeHtml(f.summary) + '</div>' +
            '<div class="cal-festival-progress">' +
              '<span class="inv-status-pill ' + (festStats.hiredChefs >= festStats.totalChefs || festStats.riddleTickets > 0 ? 'ok' : 'low') + '">絕代廚師：' + festStats.hiredChefs + '/' + festStats.totalChefs + '（聘書 ' + festStats.riddleTickets + ' 張）</span>' +
              '<span class="inv-status-pill ' + (festStats.hiredWaiters >= festStats.totalWaiters || festStats.poetryTickets > 0 ? 'ok' : 'low') + '">絕代跑堂：' + festStats.hiredWaiters + '/' + festStats.totalWaiters + '（聘書 ' + festStats.poetryTickets + ' 張）</span>' +
            '</div>' +
          '</div>'
        );
      }).join('');

      body.innerHTML =
        '<div class="inv-summary-bar">' +
          '<div class="upgrade-stat"><span>目前時辰</span><strong>' + escapeHtml(yearLabel + ' ' + CN_MONTHS[curMonthIdx] + ' · ' + CN_WEEKS[curWeek - 1]) + '</strong></div>' +
          '<div class="upgrade-stat"><span>年度進度</span><strong>' + (curMonthIdx + 1) + ' / 12 個月</strong></div>' +
          '<div class="upgrade-stat"><span>下次九龍城節慶</span><strong style="color:' + (festStats.active ? 'var(--crimson)' : 'var(--wood-dark)') + ';">' +
            (festStats.active ? '🏮 中秋節進行中！' : ('立秋 · 中秋節（尚餘 ' + festStats.monthsUntil + ' 個月）')) +
          '</strong></div>' +
        '</div>' +
        bannerHtml +
        '<div class="panel-box">' +
          '<h4>' + escapeHtml(yearLabel) + ' · 十二節氣月曆（四週為一月）</h4>' +
          '<div class="cal-year-grid">' + monthCardsHtml + '</div>' +
        '</div>' +
        '<div class="panel-box">' +
          '<h4>九龍城年度節慶活動</h4>' +
          '<div class="row-list">' + festCardsHtml + '</div>' +
        '</div>' +
        '<div class="overview-quick-bar">' +
          renderHelpHintLink('events', '節氣、報紙與急單說明', 'calendar') +
          '<div class="overview-quick-links">' +
            '<button type="button" class="btn btn-wood btn-sm" data-action="switch-modal" data-modal-target="newspaper">查看茶樓風雲報</button>' +
            '<button type="button" class="btn btn-wood btn-sm" data-action="goto-map">前往九龍城</button>' +
            '<button type="button" class="btn btn-jade btn-sm" data-action="close-modal">關閉</button>' +
          '</div>' +
        '</div>';
    } else if (type === 'help') {
      const totalChars = WATER_MARGIN_ALL.length + RED_CHAMBER_ALL.length;
      const ssTotal = FESTIVAL_SS_CHEFS.length + FESTIVAL_SS_WAITERS.length;
      const helpTabsHtml =
        '<div class="yamen-tabs">' +
          '<button type="button" class="yamen-tab-btn' + (helpTab === 'chars' ? ' active' : '') + '" data-action="help-tab" data-tab="chars">' +
            '📖 人物名冊圖鑑（水滸' + WATER_MARGIN_ALL.length + '／紅樓' + RED_CHAMBER_ALL.length + '）' +
          '</button>' +
          '<button type="button" class="yamen-tab-btn' + (helpTab === 'guide' ? ' active' : '') + '" data-action="help-tab" data-tab="guide">' +
            '❔ 玩法與系統說明' +
          '</button>' +
        '</div>';

      if (helpTab === 'guide') {
        const tocItems = [
          { id: 'ranks', label: '品級與貨幣' },
          { id: 'floor', label: '大堂與急送' },
          { id: 'staff', label: '職司與體力' },
          { id: 'inventory', label: '食材與時產' },
          { id: 'menu', label: '菜譜踩地雷' },
          { id: 'bank', label: '京華錢莊' },
          { id: 'casino', label: '金玉賭坊' },
          { id: 'city', label: '九龍城戰鬥' },
          { id: 'events', label: '事件與節慶' }
        ];
        const tocHtml =
          '<div class="help-toc-bar" role="navigation" aria-label="幫助章節">' +
            tocItems.map(function (it) {
              return '<button type="button" class="help-toc-chip' + (helpTargetSection === it.id ? ' active' : '') + '" data-action="help-jump-section" data-section="' + it.id + '">' + it.label + '</button>';
            }).join('') +
          '</div>';
        const backBtnHtml = helpReturnModal
          ? '<button type="button" class="btn btn-jade btn-sm" data-action="help-return-back">← 返回原本視窗</button>'
          : '';
        titleEl.textContent = '遊戲幫助 — 玩法與系統說明';
        body.innerHTML =
          renderNoticeMarkup() +
          helpTabsHtml +
          tocHtml +
          '<div class="row-list help-guide-scroll">' +
            '<div class="panel-box" id="help-sec-ranks">' +
              '<h4>茶樓品級、角色品階與三階貨幣</h4>' +
              '<div style="font-size:12.5px;line-height:1.65;">' +
                '<strong>茶樓品級（開放桌數 3→10、伙計上限、庫容 20→150 與農田格數）：</strong><br/>' +
                '茶攤 → 茶鋪 → 茶館 → 茶居 → 茶樓 → 名樓 → 金閣 → 御樓<br/>' +
                '<strong>角色品階（薪資、戰力與怡紅院調養費用）：</strong><br/>' +
                '凡夫 → 庸人 → 平實 → 能手 → 出眾 → 超群 → 名家 → 絕代<br/>' +
                '<strong>三階貨幣換算：</strong><strong>1,000 銅 = 1 銀 ｜ 1,000 銀 = 1 金</strong>（低於 C 以銅計價、C–A 用銀、S–SS 用金）。' +
              '</div>' +
            '</div>' +
            '<div class="panel-box" id="help-sec-floor">' +
              '<h4>轉角等距大堂、多人點單與混合急送上菜</h4>' +
              '<div style="font-size:12.5px;line-height:1.65;">' +
                '• <strong>多人同桌與多菜點單：</strong>隨茶樓品級提升，每桌最多可坐 4 位賓客並各自點菜；點擊餐桌可查看直式「點單」、各菜烹調狀態、耐心條與總價銀。<br/>' +
                '• <strong>混合上菜（出菜佇列）：</strong>做好的菜會出現在左下底欄；點擊菜牌可<b>立即派跑堂急送（速度 +15%、賞銀 +5文）</b>；空閒跑堂亦會於 2.0 秒後自動送餐。<br/>' +
                '• <strong>全域自動暫停：</strong>開啟戰鬥、小遊戲、城鎮地圖或轉場時，大堂模擬與週時鐘自動暫停，返回後恢復原速。' +
              '</div>' +
            '</div>' +
            '<div class="panel-box" id="help-sec-staff">' +
              '<h4>後廚／外堂職司分工與伙計體力輪值</h4>' +
              '<div style="font-size:12.5px;line-height:1.65;">' +
                '• <strong>後廚職司：</strong>炒鍋、執碼、打荷、傳菜口（菜品越複雜所需職司越多，缺員會減慢烹調或傳菜速度）。灶具 Lv.1–10 每品級限升 2 次。<br/>' +
                '• <strong>外堂職司：</strong>迎賓知客、跑堂端菜、茶藝奉茶、帳房收銀（影響點單、上菜、收銀與賓客耐心）。<br/>' +
                '• <strong>體力（100–200）：</strong>隨戰鬥勝場與升級提升。當值 ≤25% 陷入疲勞減速；於「歇房」休息每秒 +5.5 恢復，自動輪值會於 ≤25% 換休、≥85% 歸隊。亦可至「怡紅院 · 雅閣歇息」調養（雅集清歡全滿並獲 90s -40% 緩耗）。' +
              '</div>' +
            '</div>' +
            '<div class="panel-box" id="help-sec-inventory">' +
              '<h4>五大食材庫存、供應商、農田與魚塘時產</h4>' +
              '<div style="font-size:12.5px;line-height:1.65;">' +
                '• <strong>嚴格扣料與月底記帳：</strong>烹調開火即扣料，全缺時進入「缺料停炊」。向已解鎖供應商補貨統一於月底扣款。<br/>' +
                '• <strong>農田（瓜菜）：</strong>共 36 格（6×6），每升 1 品級開放 6 格；完成 5 分鐘 <b>9×9 數獨（1–9）</b>永久 <b>+1 瓜菜/小時</b>。<br/>' +
                '• <strong>魚塘（海鮮）：</strong>每品級刷新 5 處釣點；<b>2 分鐘內達 20 分</b>永久 <b>+1 海鮮/小時</b>。<br/>' +
                '• <strong>香料工坊（供應商）：</strong>每品級限 2 次 10×20 <b>俄羅斯方塊</b>，堅守 5 分鐘獲即時香料並 <b>+1 香料/小時</b>。' +
              '</div>' +
            '</div>' +
            '<div class="panel-box" id="help-sec-menu">' +
              '<h4>經典中華菜譜解鎖與升級</h4>' +
              '<div style="font-size:12.5px;line-height:1.65;">' +
                '共 10 道多食材中華佳餚（茶攤→御樓）。達對應茶樓品級後可挑戰 <b>20×20 踩地雷（10 分鐘倒數，支援插旗與首次點擊安全）</b>永久解鎖該菜色。升級菜譜可提升售價與利潤，搭配當月報紙熱賣行情可賺更多。' +
              '</div>' +
            '</div>' +
            '<div class="panel-box" id="help-sec-bank">' +
              '<h4>京華錢莊（五行商號股市、存款與借貸）</h4>' +
              '<div style="font-size:12.5px;line-height:1.65;">' +
                '點擊頂部「財富」或九龍城「京華錢莊」開啟：<br/>' +
                '• <strong>五行商號股市：</strong>5 家供應商股票即時買賣，漲跌直接連動《茶樓風雲報》。<br/>' +
                '• <strong>錢莊存款：</strong>自由存提，月息（0.5%–1.5%）低於借貸並於月底自動複利滾入。<br/>' +
                '• <strong>錢莊借貸：</strong>每品級限借 2 次，品級越高額度越大、月息越低（12% → 2%）。' +
              '</div>' +
            '</div>' +
            '<div class="panel-box" id="help-sec-casino">' +
              '<h4>金玉賭坊（三階賭局）</h4>' +
              '<div style="font-size:12.5px;line-height:1.65;">' +
                '• <strong>廿一點（Blackjack）：</strong>單局下注 &lt; 50 銅（1–49 銅）。<br/>' +
                '• <strong>麻將（136 張）：</strong>單局下注 &lt; 50 銀（1–49 銀），含碰、自摸、榮和與聽牌提示。<br/>' +
                '• <strong>德州撲克（Texas Hold\'em）：</strong>單局下注 &gt; 50 金（≥51 金），完整七張比牌。' +
              '</div>' +
            '</div>' +
            '<div class="panel-box" id="help-sec-city">' +
              '<h4>九龍城商路戰鬥、官牙十三行與九龍司衙門</h4>' +
              '<div style="font-size:12.5px;line-height:1.65;">' +
                '• <strong>CTB 回合制戰鬥：</strong>廚師擔任「護衛（坦克）」、跑堂擔任「先鋒（輸出）」。首勝解鎖對應供應商；重複挑戰可持續練功升四維與體力上限。<br/>' +
                '• <strong>官牙十三行：</strong>每月隨機輪換 3 位非絕代候選人，分為「延攬官奴」（紅樓跑堂）與「僱傭罪囚」（水滸大廚）；辭退夥伴會放歸池中。<br/>' +
                '• <strong>廣南東道九龍司衙門：</strong>討伐五大首領各自累滿 <b>100%</b> 且達對應茶樓品級後，可領賞銀與<b>永久裝潢升級</b>（含御賜金龍匾額）。' +
              '</div>' +
            '</div>' +
            '<div class="panel-box" id="help-sec-events">' +
              '<h4>突發事件、外送急單、茶樓風雲報與怡紅院節慶</h4>' +
              '<div style="font-size:12.5px;line-height:1.65;">' +
                '• <strong>外送急單與好感度折扣：</strong>五大供應商與怡紅院會隨機派發 5–10 份外送急單；達成享 <b>+20% 額外營收</b>與好感度（最高 <b>50% 折扣</b>，適用補貨／歇息／絕代聘禮）；食材不足或婉拒<b>零懲罰</b>。<br/>' +
                '• <strong>茶樓風雲報與月結：</strong>每 4 週結算營收／薪資／租金／利息，發布食材行情連動股市，並彙整「⚔ 江湖戰報與衙門捷報」。頭版招貼（<b>古風彈珠台</b>）每品級限 5 次。<br/>' +
                '• <strong>怡紅院中秋雅集：</strong>全年開放「雅閣歇息」；僅於每年「<b>立秋</b>」開放燈謎／對詩（各 5 題），贏取全站限定 <b>12 位絕代人物</b>聘書。' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="overview-quick-bar">' +
            '<div class="overview-quick-links">' +
              backBtnHtml +
              '<span style="font-size:12px;color:var(--ink-muted);">提示：點擊各介面「❔」按鈕可快速直達對應章節。</span>' +
            '</div>' +
            '<button type="button" class="btn btn-wood btn-sm" data-action="close-modal">關閉幫助</button>' +
          '</div>';
      } else {
        const filterMode = (helpCharFilter === 'red' || helpCharFilter === 'ss') ? helpCharFilter : 'water';
        let list = [];
        let listTitle = '';
        if (filterMode === 'water') {
          list = WATER_MARGIN_ALL.map(function (ch) { return Object.assign({ _isChef: true }, ch); });
          listTitle = '《水滸傳》' + WATER_MARGIN_ALL.length + ' 好漢（廚師）';
        } else if (filterMode === 'red') {
          list = RED_CHAMBER_ALL.map(function (ch) { return Object.assign({ _isChef: false }, ch); });
          listTitle = '《紅樓夢》' + RED_CHAMBER_ALL.length + ' 人物（跑堂）';
        } else {
          list = FESTIVAL_SS_CHEFS.map(function (ch) { return Object.assign({ _isChef: true }, ch); })
            .concat(FESTIVAL_SS_WAITERS.map(function (ch) { return Object.assign({ _isChef: false }, ch); }));
          listTitle = '怡紅院 絕代限定（' + ssTotal + ' 位）';
        }
        titleEl.textContent = '遊戲幫助 — 人物名冊圖鑑（' + listTitle + '）';
        body.innerHTML =
          renderNoticeMarkup() +
          helpTabsHtml +
          '<div class="inv-summary-bar">' +
            '<div class="upgrade-stat"><span>總人物數</span><strong>' + totalChars + ' 位（水滸 ' + WATER_MARGIN_ALL.length + ' ／ 紅樓 ' + RED_CHAMBER_ALL.length + '）</strong></div>' +
            '<div class="upgrade-stat"><span>目前在職夥伴</span><strong>' + (state.chefs.length + state.waiters.length) + ' 位（' + state.chefs.length + ' 廚 / ' + state.waiters.length + ' 堂）</strong></div>' +
            '<div class="upgrade-stat"><span>怡紅院絕代限定</span><strong>' + ssTotal + ' 位（' + FESTIVAL_SS_CHEFS.length + ' 廚 / ' + FESTIVAL_SS_WAITERS.length + ' 堂）</strong></div>' +
          '</div>' +
          '<div class="yamen-tabs">' +
            '<button type="button" class="yamen-tab-btn' + (filterMode === 'water' ? ' active' : '') + '" data-action="help-char-filter" data-filter="water">《水滸傳》' + WATER_MARGIN_ALL.length + ' 好漢（廚師）</button>' +
            '<button type="button" class="yamen-tab-btn' + (filterMode === 'red' ? ' active' : '') + '" data-action="help-char-filter" data-filter="red">《紅樓夢》' + RED_CHAMBER_ALL.length + ' 人物（跑堂）</button>' +
            '<button type="button" class="yamen-tab-btn' + (filterMode === 'ss' ? ' active' : '') + '" data-action="help-char-filter" data-filter="ss">🏮 怡紅院 絕代限定（' + ssTotal + '）</button>' +
          '</div>' +
          '<div class="row-list" style="max-height:400px;overflow-y:auto;">' +
            list.map(function (ch) {
              const isChef = Boolean(ch._isChef);
              const rosterArr = isChef ? state.chefs : state.waiters;
              const isHired = rosterArr.some(function (m) { return m.profileKey === ch.name || m.name === ch.name; });
              const curRank = calcRank(ch.stats);
              const maxRank = calcRank(ch.statCaps);
              const thirdKey = isChef ? 'knowledge' : 'management';
              const thirdLabel = isChef ? '知' : '管';
              const statusPill = isHired
                ? '<span class="inv-status-pill ok">在職中</span>'
                : (ch.tag === 'starter'
                  ? '<span class="inv-status-pill low">初始夥伴</span>'
                  : (ch.tag === 'festival'
                    ? '<span class="inv-status-pill full">怡紅院 絕代限定</span>'
                    : '<span class="inv-status-pill empty">待延攬</span>'));
              return (
                '<div class="list-item">' +
                  '<div class="list-item-with-avatar" style="width:100%;">' +
                    renderPortraitMarkup(ch, isChef ? 'chef' : 'waiter', 'staff-row-avatar ' + (isChef ? 'chef' : 'waiter'), true, '') +
                    '<div style="flex:1;min-width:0;">' +
                      '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">' +
                        '<span style="font-size:11px;font-weight:900;color:var(--ink-muted);min-width:28px;">#' + (ch.order || '') + '</span>' +
                        '<span class="rank-badge rank-' + escapeHtml(curRank) + ' rank-badge-sm">' + escapeHtml(formatRankLabel(curRank)) + '</span>' +
                        '<span class="staff-nickname-badge sm"><span class="staff-nickname-shine">' + escapeHtml(ch.title) + '</span></span>' +
                        '<strong>' + escapeHtml(ch.name) + '</strong>' +
                        renderGenderBadge(ch.gender) +
                        '<span class="staff-cap-tag">' + (isChef ? '廚師' : '跑堂') + ' · 潛力 ' + escapeHtml(formatRankLabel(maxRank)) + '</span>' +
                        '<span style="font-size:11px;color:var(--ink-muted);">' + escapeHtml(isChef ? (ch.star || '') : (ch.group || '')) + '</span>' +
                        statusPill +
                      '</div>' +
                      '<div class="stat-grid">速 ' + ch.stats.spd + '/' + ch.statCaps.spd + ' ／ 技 ' + ch.stats.skill + '/' + ch.statCaps.skill + ' ／ ' + thirdLabel + ' ' + ch.stats[thirdKey] + '/' + ch.statCaps[thirdKey] + ' ／ 團 ' + ch.stats.teamwork + '/' + ch.statCaps.teamwork + ' ｜ ' + (isChef ? ('保釋 ' + formatCurrency(ch.bail)) : ('聘銀 ' + formatCurrency(ch.fee))) + '</div>' +
                      '<div style="font-size:11px;color:var(--ink-muted);margin-top:2px;">' + escapeHtml(ch.intro) + '</div>' +
                    '</div>' +
                  '</div>' +
                '</div>'
              );
            }).join('') +
          '</div>' +
          '<div class="overview-quick-bar">' +
            '<span style="font-size:12px;color:var(--ink-muted);">官牙十三行每月隨機引薦 ' + GUILD_MONTHLY_CANDIDATES + ' 位（凡夫～名家潛力）候選人；全數絕代潛力人物僅於「立秋」怡紅院中秋雅集開放招募。</span>' +
            '<button type="button" class="btn btn-wood btn-sm" data-action="close-modal">關閉幫助</button>' +
          '</div>';
      }
    } else if (type === 'settings') {
      const bgmInfo = (window.TeahouseAudio && typeof window.TeahouseAudio.getState === 'function')
        ? window.TeahouseAudio.getState()
        : { muted: false, volume: 0.45, sfxMuted: false, sfxVolume: 0.75, label: '未載入' };
      const bgmPct = Math.round((bgmInfo.volume || 0) * 100);
      const sfxPct = Math.round((typeof bgmInfo.sfxVolume === 'number' ? bgmInfo.sfxVolume : 0.75) * 100);
      const sfxMuted = Boolean(bgmInfo.sfxMuted);
      titleEl.textContent = state.restaurantName + ' — 遊戲設定';
      body.innerHTML =
        renderNoticeMarkup() +
        '<div class="panel-box">' +
          '<h4>背景音樂（BGM）</h4>' +
          '<div class="bgm-settings-row">' +
            '<div style="font-size:13px;line-height:1.5;">' +
              '目前曲目：<strong id="settings-bgm-track">' + escapeHtml(bgmInfo.label) + '</strong><br/>' +
              '<span style="font-size:12px;color:var(--ink-muted);">依場景自動切換 8 首古風器樂曲目（淡入淡出）</span>' +
            '</div>' +
            '<button type="button" class="btn ' + (bgmInfo.muted ? 'btn-wood' : 'btn-jade') + ' btn-sm" data-action="toggle-bgm">' + (bgmInfo.muted ? '🔇 已靜音（點此開啟）' : '♪ 播放中（點此靜音）') + '</button>' +
          '</div>' +
          '<label class="bgm-volume-row" for="settings-bgm-volume">' +
            '<span>音量</span>' +
            '<input type="range" id="settings-bgm-volume" class="bgm-volume-slider" min="0" max="100" step="5" value="' + bgmPct + '" />' +
            '<strong id="settings-bgm-pct">' + bgmPct + '%</strong>' +
          '</label>' +
        '</div>' +
        '<div class="panel-box">' +
          '<h4>音效（SFX）</h4>' +
          '<div class="bgm-settings-row">' +
            '<div style="font-size:13px;line-height:1.5;">' +
              '操作與結果回饋音效（點擊、翻頁、結帳、急送、戰報與小遊戲）<br/>' +
              '<span style="font-size:12px;color:var(--ink-muted);">C 大調五聲調式音效，與古風背景音樂和諧搭配</span>' +
            '</div>' +
            '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
              '<button type="button" class="btn btn-wood btn-sm" data-action="test-sfx">試聽音效</button>' +
              '<button type="button" class="btn ' + (sfxMuted ? 'btn-wood' : 'btn-jade') + ' btn-sm" data-action="toggle-sfx">' + (sfxMuted ? '🔇 已靜音（點此開啟）' : '🔔 開啟中（點此靜音）') + '</button>' +
            '</div>' +
          '</div>' +
          '<label class="bgm-volume-row" for="settings-sfx-volume">' +
            '<span>音量</span>' +
            '<input type="range" id="settings-sfx-volume" class="bgm-volume-slider" min="0" max="100" step="5" value="' + sfxPct + '" />' +
            '<strong id="settings-sfx-pct">' + sfxPct + '%</strong>' +
          '</label>' +
        '</div>' +
        '<div class="panel-box">' +
          '<h4>存檔管理（瀏覽器本地存檔）</h4>' +
          '<div style="font-size:13px;line-height:1.65;margin-bottom:10px;">' +
            '目前茶樓：<strong>' + escapeHtml(state.restaurantName) + '</strong>（' + escapeHtml(formatRestRankLabel(state.restClass)) + '）<br/>' +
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
            : '<div style="font-size:12px;color:var(--ink-muted);margin-bottom:8px;">將所有銅錢、等級、伙計、菜單、供應商與日期重置回開張初始狀態。</div>' +
              '<button type="button" class="btn" data-action="request-restart">重新開始（清除進度）</button>') +
        '</div>' +
        '<div class="panel-box">' +
          '<h4>素材鳴謝</h4>' +
          '<div style="font-size:12px;color:var(--ink-muted);line-height:1.6;">' +
            '過場文字動畫素材：<strong>文字画像APNGメーカー / くま。TRPG WEBツール観測所</strong><br/>' +
            '遊戲音效素材：<strong>wyzowl/sfx-kit（CC0 公眾領域）</strong>' +
          '</div>' +
        '</div>' +
        '<div style="display:flex;justify-content:flex-end;">' +
          '<button type="button" class="btn btn-wood btn-sm" data-action="close-modal">關閉</button>' +
        '</div>';
    } else if (type === 'newspaper') {
      const adStats = window.TeahousePinball ? window.TeahousePinball.getAdStats() : null;
      titleEl.textContent = state.restaurantName + ' — 茶樓風雲報';
      body.innerHTML =
        renderNoticeMarkup() +
        renderNewspaperMarkup() +
        (adStats
          ? '<div class="panel-box">' +
              '<h4>頭版招貼（古風彈珠台 Pinball · 每級限登 ' + adStats.maxPerRank + ' 次）</h4>' +
              '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;font-size:13px;">' +
                '<div>' +
                  '本級已登：<strong>' + adStats.usedThisRank + ' / ' + adStats.maxPerRank + ' 次</strong>（累計 ' + adStats.totalAds + ' 次）<br/>' +
                  '<span style="font-size:12px;color:var(--ink-muted);">通關獎勵：茶樓評分 <b>+' + adStats.scoreReward + '</b>、銅錢 <b>+' + formatNum(adStats.moneyReward) + ' 文</b>（失敗不扣次數）</span>' +
                '</div>' +
                (adStats.remainingThisRank > 0
                  ? '<button type="button" class="btn btn-jade" data-action="newspaper-open-pinball">挑戰彈珠台刊登招貼（剩 ' + adStats.remainingThisRank + '/' + adStats.maxPerRank + ' 次）</button>'
                  : '<button type="button" class="btn btn-wood" disabled>本級招貼已滿 (' + adStats.maxPerRank + '/' + adStats.maxPerRank + ')</button>') +
              '</div>' +
            '</div>'
          : '') +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">' +
          renderHelpHintLink('events', '報紙、急單與招貼說明', 'newspaper') +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
            '<button type="button" class="btn btn-wood" data-action="switch-modal" data-modal-target="bank">前往錢莊交易股市</button>' +
            '<button type="button" class="btn btn-jade" data-action="close-modal">知道了</button>' +
          '</div>' +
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
    confirmingFireKey = null;
    activeStaffCard = null;
    modalNotice = null;
    activeModalType = null;
    confirmingRestart = false;
    setModalPauseSim(false);
    document.getElementById('modal-backdrop').classList.remove('active');
    renderHUD();
    renderEventToast();
  }

  function orderStock(id, mult, returnModal) {
    const s = state.suppliers[id];
    if (!s || !s.unlocked) return;
    const maxStock = getClassLimits(state.restClass).maxStock;
    const curQty = state.stock[id] || 0;
    const room = Math.max(0, maxStock - curQty);
    if (room <= 0) {
      sfx('knock');
      modalNotice = {
        text: ING_LABELS[id] + '已達「' + formatRestRankLabel(state.restClass) + '」庫容上限（' + curQty + '/' + maxStock + ' 份），請晉升茶樓等級擴充庫房！',
        kind: 'warn'
      };
      openModal(returnModal || 'suppliers', true);
      return;
    }
    const factor = mult === 2 ? 2 : 1;
    const requestedQty = s.qty * factor;
    const actualQty = Math.min(requestedQty, room);
    const effUnitCost = getSupplierUnitCost(id);
    const discPct = getPartnerDiscountPct(id);
    const bill = effUnitCost * actualQty;
    state.stock[id] = curQty + actualQty;
    state.pendingSupplierBill += bill;
    const capNote = actualQty < requestedQty ? '（已補至庫容上限 ' + maxStock + ' 份）' : '';
    const discNote = discPct > 0 ? '（好感折扣 -' + discPct + '%）' : '';
    addLog('向「' + s.name + '」訂購 ' + ING_LABELS[id] + ' +' + actualQty + capNote + discNote + '（月底記帳 ' + formatNum(bill) + ' 銅錢）。');
    modalNotice = {
      text: '已向「' + s.name + '」訂購 ' + ING_LABELS[id] + ' +' + actualQty + ' 份' + capNote + discNote + '（月底記帳 ' + formatNum(bill) + ' 銅錢）。',
      kind: 'ok'
    };
    sfx('coin');
    openModal(returnModal || 'suppliers', true);
    renderHUD();
    saveGame();
  }

  function buyDecor(id, returnModal) {
    const dest = returnModal || 'suppliers';
    const d = state.decorations.find(function (x) { return x.id === id; });
    if (!d || d.bought) return;
    if (!isDecorUnlocked(d, state.restClass)) {
      const reqRank = d.unlockRank || d.rank || 'F';
      sfx('knock');
      modalNotice = { text: '「' + (d.supplier || '裝潢商') + '」需茶樓達「' + formatRestRankLabel(reqRank) + '」方可解鎖訂購！', kind: 'warn' };
      openModal(dest, true);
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
    sfx('coin');
    openModal(dest, true);
    renderHUD();
    saveGame();
  }

  function upgradeEquipment(id) {
    const list = Array.isArray(state.kitchenEquipment) ? state.kitchenEquipment : [];
    const eq = list.find(function (x) { return x.id === id; });
    if (!eq) return;
    const lv = Math.max(1, Number(eq.level) || 1);
    const maxLv = Math.max(1, Number(eq.maxLevel) || KITCHEN_EQUIPMENT_MAX_LEVEL);
    if (lv >= maxLv) {
      sfx('knock');
      modalNotice = { text: '「' + eq.name + '」已達最高等級（Lv.' + maxLv + '）！', kind: 'warn' };
      openModal('kitchen', true);
      return;
    }
    const eqQuota = getEquipmentUpgradeStats();
    if (eqQuota.remainingThisRank <= 0) {
      sfx('knock');
      modalNotice = { text: '「' + formatRestRankLabel(state.restClass) + '」後廚灶具升級已達上限（' + eqQuota.maxPerRank + '/' + eqQuota.maxPerRank + ' 次），請晉升茶樓等級刷新次數！', kind: 'warn' };
      openModal('kitchen', true);
      return;
    }
    const cost = getKitchenEquipmentUpgradeCost(eq);
    if (state.money < cost) {
      sfx('knock');
      modalNotice = { text: '財富不足！升級「' + eq.name + '」需要 ' + formatCurrency(cost) + '。', kind: 'warn' };
      openModal('kitchen', true);
      return;
    }
    state.money -= cost;
    eq.level = lv + 1;
    state.equipmentUpgradesByRank[state.restClass] = eqQuota.usedThisRank + 1;
    const left = Math.max(0, eqQuota.maxPerRank - state.equipmentUpgradesByRank[state.restClass]);
    addLog('後廚灶具升級！「' + eq.name + '」升至 Lv.' + eq.level + '（花費 ' + formatCurrency(cost) + '，本級剩餘 ' + left + '/' + eqQuota.maxPerRank + ' 次）。');
    modalNotice = { text: '「' + eq.name + '」升級至 Lv.' + eq.level + '！（花費 ' + formatCurrency(cost) + '，本級剩餘升級次數 ' + left + '/' + eqQuota.maxPerRank + '）', kind: 'ok' };
    sfx('coin');
    openModal('kitchen', true);
    renderHUD();
    saveGame();
  }

  function upgradeDish(id) {
    const d = state.menu.find(function (x) { return x.id === id; });
    if (!d) return;
    const lv = Math.max(1, Number(d.level) || 1);
    if (lv >= DISH_MAX_LEVEL) {
      sfx('knock');
      modalNotice = { text: '「' + d.name + '」已達最高等級！', kind: 'warn' };
      openModal('menu', true);
      return;
    }
    const cost = getDishUpgradeCost(d);
    const costLabel = formatTierCost(cost, d.rank);
    if (state.money < cost) {
      sfx('knock');
      modalNotice = { text: '財富不足！升級「' + d.name + '」需要 ' + costLabel + '。', kind: 'warn' };
      openModal('menu', true);
      return;
    }
    const delta = getDishUpgradeDelta(d);
    state.money -= cost;
    d.level = lv + 1;
    d.price += delta;
    addLog('菜譜升級！「' + d.name + '」升至 Lv.' + d.level + '，售價提升至 ' + d.price + ' 銅（花費 ' + costLabel + '）。');
    modalNotice = { text: '「' + d.name + '」升級至 Lv.' + d.level + '！售價 +' + delta + ' 銅 → ' + d.price + ' 銅（花費 ' + costLabel + '）。', kind: 'ok' };
    sfx('coin');
    openModal('menu', true);
    renderHUD();
    saveGame();
  }

  function claimWantedBounty(bountyId) {
    const wb = ensureWantedBoard();
    const b = WANTED_BOUNTIES.find(function (x) { return x.id === bountyId; });
    if (!b || wb.claimedIds.indexOf(b.id) !== -1) return;

    const bossPct = wb.bossProgress[b.bossId] || 0;
    if (bossPct < 100) {
      sfx('knock');
      modalNotice = { text: '該要犯通緝進度尚未達 100%（目前 ' + bossPct + '%）！', kind: 'warn' };
      openModal('yamen', true);
      return;
    }
    if (!isWantedRankMet(b, state.restClass)) {
      sfx('knock');
      modalNotice = { text: '茶樓等級未達標！領取「' + b.tierLabel + '」須茶樓達「' + formatRestRankLabel(b.reqRank) + '」。', kind: 'warn' };
      openModal('yamen', true);
      return;
    }

    const cashAward = getWantedBountyCash(b, state.restClass);
    wb.claimedIds.push(b.id);
    state.money += cashAward;
    state.monthlyRevenue = (Number(state.monthlyRevenue) || 0) + cashAward;

    let decoMsg = '';
    if (b.decoId === 'plaque') {
      wb.imperialPlaque = true;
      state.ambience += b.ambienceBonus;
      decoMsg = '永久獲頒「' + b.upgradeName + '」（環境值 +' + b.ambienceBonus + '、評分 +' + b.scoreBonus + '）';
    } else {
      const decor = state.decorations.find(function (d) { return d.id === b.decoId; });
      let installedBase = false;
      if (decor) {
        if (!decor.bought) {
          decor.bought = true;
          state.ambience += decor.ambience;
          installedBase = true;
        }
        decor.upgraded = true;
        decor.upgradeName = b.upgradeName;
        decor.upgradeAmbience = b.ambienceBonus;
      }
      state.ambience += b.ambienceBonus;
      decoMsg = '將「' + (decor ? decor.name : '') + '」永久升級為「' + b.upgradeName + '」（環境值 +' + (b.ambienceBonus + (installedBase && decor ? decor.ambience : 0)) + '、評分 +' + b.scoreBonus + '）';
    }

    const cap = CLASS_SCORE_CAP[state.restClass] || 100;
    state.score = Math.min(cap, state.score + b.scoreBonus);

    if (typeof recordMonthlyBounty === 'function') {
      const targetSup = state.suppliers && state.suppliers[b.bossId];
      recordMonthlyBounty({
        month: state.month,
        week: state.week,
        tierLabel: b.tierLabel,
        bossName: targetSup ? targetSup.boss : b.bossId,
        cashAward: cashAward,
        upgradeName: b.upgradeName,
        scoreBonus: b.scoreBonus
      });
    }

    const msg = '領取「' + b.tierLabel + '」成功！依「' + formatRestRankLabel(state.restClass) + '」獲賞銀 ' + formatCurrency(cashAward) + '，並' + decoMsg + '！';
    addLog(msg);
    modalNotice = { text: msg, kind: 'ok' };
    spawnFloatingBubble('領賞 +' + formatCurrency(cashAward) + '！', 0.5, 0.36, 'coin');
    sfx('coins_big');
    renderCityMap();
    renderHUD();
    saveGame();
    openModal('yamen', true);
  }

  function hireGuildWaiter(waiterName) {
    guildTab = 'waiters';
    const limits = getClassLimits(state.restClass);
    if (state.waiters.length >= limits.maxWaiters) {
      sfx('knock');
      modalNotice = {
        text: '「' + formatRestRankLabel(state.restClass) + '」跑堂名額已滿（' + state.waiters.length + '/' + limits.maxWaiters + '），請晉升茶樓等級！',
        kind: 'warn'
      };
      openModal('guild', true);
      return;
    }
    const rec = RED_CHAMBER_RECRUITS.find(function (x) { return x.name === waiterName; });
    if (!rec) return;
    const offer = ensureMonthlyGuildOffer();
    if (offer.waiters.indexOf(rec.name) === -1) {
      sfx('knock');
      modalNotice = { text: '「' + rec.name + '」不在本月官牙十三行引薦名單中！', kind: 'warn' };
      openModal('guild', true);
      return;
    }
    if (state.waiters.some(function (w) { return w.profileKey === rec.name || w.name === rec.name; })) {
      sfx('knock');
      modalNotice = { text: '「' + rec.name + '」已在外堂任職！', kind: 'warn' };
      openModal('guild', true);
      return;
    }
    if (state.money < rec.fee) {
      sfx('knock');
      modalNotice = { text: '財富不足！延攬「' + rec.name + '」需要 ' + formatCurrency(rec.fee) + '。', kind: 'warn' };
      openModal('guild', true);
      return;
    }
    state.money -= rec.fee;
    const waiter = {
      id: 'w' + Date.now() + '_' + Math.floor(Math.random() * 1000),
      name: rec.name,
      profileKey: rec.name,
      role: 'waiter',
      level: 1,
      stats: Object.assign({}, rec.stats),
      salary: 0,
      exp: 0
    };
    waiter.salary = calcStaffSalary(waiter);
    if (typeof normalizeStaffStamina === 'function') normalizeStaffStamina(waiter);
    state.waiters.push(waiter);
    if (typeof ensureWaiterRoles === 'function') ensureWaiterRoles();
    const assignedWaiterMeta = WAITER_ROLES[waiter.waiterRole];
    addLog('於官牙十三行花費 ' + formatCurrency(rec.fee) + '，延攬官奴「' + rec.title + '·' + rec.name + '」入外堂當差' + (assignedWaiterMeta ? ('（自動編入「' + assignedWaiterMeta.name + '」）') : '') + '！');
    modalNotice = { text: '延攬成功！「' + rec.title + '·' + rec.name + '」已加入外堂（' + formatRankLabel(calcRank(waiter.stats)) + '級 · 月薪 ' + formatCurrency(waiter.salary) + '）。', kind: 'ok' };
    sfx('success');
    if (window.TeahouseFloor) window.TeahouseFloor.syncStaff();
    renderCityMap();
    renderHUD();
    saveGame();
    openModal('guild', true);
  }

  function hireConvictChef(convictName) {
    guildTab = 'chefs';
    const limits = getClassLimits(state.restClass);
    if (state.chefs.length >= limits.maxChefs) {
      sfx('knock');
      modalNotice = {
        text: '「' + formatRestRankLabel(state.restClass) + '」廚師名額已滿（' + state.chefs.length + '/' + limits.maxChefs + '），請晉升茶樓等級！',
        kind: 'warn'
      };
      openModal('guild', true);
      return;
    }
    const inm = WATER_MARGIN_INMATES.find(function (x) { return x.name === convictName; });
    if (!inm) return;
    const offer = ensureMonthlyGuildOffer();
    if (offer.chefs.indexOf(inm.name) === -1) {
      sfx('knock');
      modalNotice = { text: '「' + inm.name + '」不在本月官牙十三行引薦名單中！', kind: 'warn' };
      openModal('guild', true);
      return;
    }
    if (state.chefs.some(function (c) { return c.profileKey === inm.name || c.name === inm.name; })) {
      sfx('knock');
      modalNotice = { text: '「' + inm.name + '」已在後廚任職！', kind: 'warn' };
      openModal('guild', true);
      return;
    }
    if (state.money < inm.bail) {
      sfx('knock');
      modalNotice = { text: '財富不足！保釋「' + inm.name + '」需要 ' + formatCurrency(inm.bail) + '。', kind: 'warn' };
      openModal('guild', true);
      return;
    }
    state.money -= inm.bail;
    const chef = {
      id: 'c' + Date.now() + '_' + Math.floor(Math.random() * 1000),
      name: inm.name,
      profileKey: inm.name,
      role: 'chef',
      level: 1,
      stats: Object.assign({}, inm.stats),
      salary: 0,
      exp: 0
    };
    chef.salary = calcStaffSalary(chef);
    if (typeof normalizeStaffStamina === 'function') normalizeStaffStamina(chef);
    state.chefs.push(chef);
    if (typeof ensureChefKitchenRoles === 'function') ensureChefKitchenRoles();
    const assignedMeta = KITCHEN_ROLES[chef.kitchenRole];
    addLog('於官牙十三行繳交保釋金 ' + formatCurrency(inm.bail) + '，僱傭罪囚「' + inm.title + '·' + inm.name + '」入廚掌勺' + (assignedMeta ? ('（自動編入「' + assignedMeta.name + '」）') : '') + '！');
    modalNotice = { text: '保釋成功！「' + inm.title + '·' + inm.name + '」已出獄加入後廚（' + formatRankLabel(calcRank(chef.stats)) + '級 · 月薪 ' + formatCurrency(chef.salary) + '）。', kind: 'ok' };
    sfx('success');
    if (window.TeahouseFloor) window.TeahouseFloor.syncStaff();
    renderCityMap();
    renderHUD();
    saveGame();
    openModal('guild', true);
  }

  function hireStaff(role) {
    guildTab = role === 'chef' ? 'chefs' : 'waiters';
    openModal('guild');
  }

  function fireStaff(role, id) {
    const isChef = role === 'chef';
    const arr = isChef ? state.chefs : state.waiters;
    const targetModal = isChef ? 'kitchen' : 'waiters';
    if (arr.length <= 1) {
      confirmingFireKey = null;
      modalNotice = {
        text: '至少須保留 1 位在職' + (isChef ? '廚師' : '跑堂') + '，無法辭退最後一位夥伴！',
        kind: 'warn'
      };
      openModal(targetModal, true);
      return;
    }
    const idx = arr.findIndex(function (x) { return x.id === id; });
    if (idx === -1) return;
    const removed = arr.splice(idx, 1)[0];
    const prof = getStaffProfile(removed);
    const key = removed.profileKey || removed.name;
    let poolLabel = '官牙十三行';
    const isFestChef = isChef && FESTIVAL_SS_CHEFS.some(function (x) { return x.name === key; });
    const isFestWaiter = !isChef && FESTIVAL_SS_WAITERS.some(function (x) { return x.name === key; });
    if (isFestChef) {
      if (state.festival) state.festival.ssChefHired = false;
      poolLabel = '怡紅院';
    } else if (isFestWaiter) {
      if (state.festival) state.festival.ssWaiterHired = false;
      poolLabel = '怡紅院';
    }

    if (isChef && typeof ensureChefKitchenRoles === 'function') ensureChefKitchenRoles();
    if (!isChef && typeof ensureWaiterRoles === 'function') ensureWaiterRoles();
    confirmingFireKey = null;
    editingStaffKey = null;
    activeStaffCard = null;
    const msg = '已辭退「' + prof.nickname + '·' + removed.name + '」，並已放回「' + poolLabel + '」招募池！';
    addLog(msg);
    modalNotice = { text: msg, kind: 'ok' };
    if (window.TeahouseFloor && typeof window.TeahouseFloor.syncStaff === 'function') {
      window.TeahouseFloor.syncStaff();
    }
    renderHUD();
    renderCityMap();
    saveGame();
    openModal(targetModal, true);
  }

  function startRename(role, id) {
    confirmingFireKey = null;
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
    if (isTransitionActive()) return;
    if (window.TeahouseFloor && typeof window.TeahouseFloor.isPaused === 'function' && window.TeahouseFloor.isPaused()) return;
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

  function createTakeawayEvent(advanceAfter) {
    const enabledDishes = state.menu.filter(function (d) { return d.unlocked && d.enabled; });
    const dishPool = enabledDishes.length ? enabledDishes : state.menu.filter(function (d) { return d.unlocked; });
    if (!dishPool.length) return null;

    const partners = ING_KEYS.map(function (k) {
      const s = state.suppliers[k];
      return { id: k, name: s ? s.name : ING_LABELS[k], icon: (s && s.icon) || '📦' };
    }).concat([{ id: 'yihong', name: '怡紅院', icon: '🏮' }]);
    const partner = partners[Math.floor(Math.random() * partners.length)];
    const dish = dishPool[Math.floor(Math.random() * dishPool.length)];
    const qty = TAKEAWAY_MIN_QTY + Math.floor(Math.random() * (TAKEAWAY_MAX_QTY - TAKEAWAY_MIN_QTY + 1));
    const unitPrice = Math.round(dish.price * (typeof getKitchenQualityMult === 'function' ? getKitchenQualityMult() : 1));
    const baseRevenue = unitPrice * qty;
    const bonusRevenue = Math.round(baseRevenue * TAKEAWAY_REVENUE_BONUS);
    const totalRevenue = baseRevenue + bonusRevenue;
    const favorGain = qty * 2;
    const isYihong = partner.id === 'yihong';
    return {
      kind: 'takeaway',
      title: '外送急單：' + partner.name + '訂購「' + dish.name + '」×' + qty,
      desc: isYihong
        ? '怡紅院晚間雅集急需外送「' + dish.name + '」' + qty + ' 份，允諾另加 20% 酬金並記一份人情（提升好感度，全館最高可享 50% 折扣）！'
        : partner.name + '夥計聚會急需外帶「' + dish.name + '」' + qty + ' 份，願多付 20% 酬金並提升雙方交情（提升好感度，採購最高可享 50% 折扣）！',
      partnerId: partner.id,
      partnerName: partner.name,
      partnerIcon: partner.icon,
      dishId: dish.id,
      dishName: dish.name,
      qty: qty,
      unitPrice: unitPrice,
      baseRevenue: baseRevenue,
      bonusRevenue: bonusRevenue,
      totalRevenue: totalRevenue,
      favorGain: favorGain,
      advanceAfter: Boolean(advanceAfter),
      options: [
        { id: 'fulfill', label: '接單出餐（消耗 ' + dish.name + ' × ' + qty + ' 份）' },
        { id: 'decline', label: '婉拒外送請求（無任何懲罰）' }
      ]
    };
  }

  function pickRandomEvent(advanceAfter) {
    if (Math.random() < 0.42) {
      const ta = createTakeawayEvent(advanceAfter);
      if (ta) return ta;
    }
    const ev = RANDOM_EVENTS[Math.floor(Math.random() * RANDOM_EVENTS.length)];
    return Object.assign({}, ev, { advanceAfter: Boolean(advanceAfter) });
  }

  function completeCurrentWeek(isAuto) {
    if (isAuto) {
      const avgChef = state.chefs.reduce(function (a, c) { return a + avgStats(c.stats); }, 0) / Math.max(1, state.chefs.length);
      const passiveScore = Math.max(2, Math.min(6, Math.round(state.ambience * 0.1 + avgChef * 0.08)));
      const cap = CLASS_SCORE_CAP[state.restClass];
      state.score = Math.min(cap, state.score + passiveScore);

      if (state.week < 4) {
        if (window.TeahouseBank) window.TeahouseBank.tickMarket(false);
        state.chefs.concat(state.waiters).forEach(function (m) {
          if (typeof normalizeStaffStamina === 'function') normalizeStaffStamina(m);
          if (m.onDuty === false) m.stamina = Math.min(m.maxStamina, m.stamina + 35);
        });
        addLog(formatChineseDate(state.month, state.week) + '結束，口碑評分 +' + passiveScore + '。');
        state.week++;
        spawnFloatingBubble(formatChineseDate(state.month, state.week), 0.5, 0.36, 'order');

        if (!state.activeEvent && Math.random() < 0.45) {
          const ev = pickRandomEvent(false);
          state.activeEvent = ev;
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

    const ev = pickRandomEvent(true);
    lastWeeklySummary = { rev: totalGain, sold: soldCount, scoreGain: scoreGain };
    state.activeEvent = ev;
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

    if (ev.kind === 'takeaway') {
      if (opt.id === 'fulfill') {
        const dish = state.menu.find(function (d) { return d.id === ev.dishId; });
        if (dish && getDishMinStock(dish) >= ev.qty) {
          consumeDishStock(dish, ev.qty);
          dish.sold = (Number(dish.sold) || 0) + ev.qty;
          state.money += ev.totalRevenue;
          state.monthlyRevenue = (Number(state.monthlyRevenue) || 0) + ev.totalRevenue;
          state.monthlyDishesSold = (Number(state.monthlyDishesSold) || 0) + ev.qty;
          const favRes = addPartnerFavor(ev.partnerId, ev.favorGain);
          const msg = '完成「' + ev.partnerName + '」外送急單（' + ev.dishName + '×' + ev.qty + '）！獲得 ' + formatCurrency(ev.totalRevenue) + '（含 +20% 加成 ' + formatCurrency(ev.bonusRevenue) + '），好感度 +' + favRes.gained + '（' + favRes.after + '/' + FAVOR_MAX + '，折扣 ' + favRes.discountPct + '%）。';
          addLog(msg);
          modalNotice = { text: msg, kind: 'ok' };
          spawnFloatingBubble('外送完成 +' + formatNum(ev.totalRevenue) + '文 好感+' + favRes.gained, 0.5, 0.38, 'coin');
          sfx('success');
        } else {
          const msg = '食材不足，未能完成「' + ev.partnerName + '」的外送急單（' + ev.dishName + '×' + ev.qty + '），對方表示體諒，無任何懲罰。';
          addLog(msg);
          modalNotice = { text: msg, kind: 'ok' };
          spawnFloatingBubble('食材不足，無懲罰取消', 0.5, 0.38, '');
          sfx('knock');
        }
      } else {
        const msg = '已婉拒「' + ev.partnerName + '」的外送急單，對方表示理解，無任何懲罰。';
        addLog(msg);
        modalNotice = { text: msg, kind: 'ok' };
        spawnFloatingBubble('已婉拒外送（無懲罰）', 0.5, 0.38, '');
        sfx('click');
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
        activeModalType = 'event-result';
        document.getElementById('modal-title').textContent = '外送急單結果';
        document.getElementById('modal-body').innerHTML =
          renderNoticeMarkup() +
          '<div style="display:flex;justify-content:flex-end;">' +
            '<button type="button" class="btn btn-jade btn-sm" data-action="close-modal-check-upgrade">知道了</button>' +
          '</div>';
        document.getElementById('modal-backdrop').classList.add('active');
      }
      renderHUD();
      saveGame();
      return;
    }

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
      sfx('success');
    } else {
      state.score = Math.max(0, state.score + opt.failScore);
      const msg = '事件「' + ev.title + '」處理失敗！評分 ' + opt.failScore + '。';
      addLog(msg);
      modalNotice = { text: msg, kind: 'warn' };
      spawnFloatingBubble('事件失誤 評分' + opt.failScore, 0.5, 0.38, '');
      sfx('error');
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
      activeModalType = 'event-result';
      document.getElementById('modal-title').textContent = '突發事件結果';
      document.getElementById('modal-body').innerHTML =
        renderNoticeMarkup() +
        '<div style="display:flex;justify-content:flex-end;">' +
          '<button type="button" class="btn btn-jade btn-sm" data-action="close-modal-check-upgrade">知道了</button>' +
        '</div>';
      document.getElementById('modal-backdrop').classList.add('active');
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
    const depositInterest = window.TeahouseBank ? window.TeahouseBank.applyMonthlyDepositInterest() : 0;
    const totalExpense = salaryTotal + rent + suppBill + loanInterest;
    const income = Number(state.monthlyRevenue) || 0;
    const dishesSold = Number(state.monthlyDishesSold) || 0;
    const netProfit = income + depositInterest - totalExpense;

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

    if (typeof archiveMonthlyChronicle === 'function') {
      archiveMonthlyChronicle(settledMonth);
    }

    state.month++;
    state.week = 1;
    state.chefs.concat(state.waiters).forEach(function (m) {
      if (typeof normalizeStaffStamina === 'function') normalizeStaffStamina(m);
      if (m.onDuty === false) m.stamina = m.maxStamina;
      else m.stamina = Math.min(m.maxStamina, m.stamina + 25);
    });
    ensureMonthlyGuildOffer();
    const isNowMidAutumn = isMidAutumnFestival(state.month);
    if (isNowMidAutumn) {
      addLog('🏮 立秋已至！九龍城舉辦「中秋節」盛會，快至九龍城「怡紅院」挑戰燈謎與對詩，贏取 絕代級傳奇夥伴！');
    }
    if (window.TeahouseBank) window.TeahouseBank.tickMarket(true);
    const hotSupName = (state.suppliers[hot] && state.suppliers[hot].name) || ING_LABELS[hot];
    const coldSupName = (state.suppliers[cold] && state.suppliers[cold].name) || ING_LABELS[cold];
    addLog(formatChineseMonth(settledMonth, true) + '底結算：營收 +' + formatNum(income) + (depositInterest > 0 ? '，存款月息 +' + formatNum(depositInterest) : '') + '，支出 -' + formatNum(totalExpense) + '（薪資' + salaryTotal + '／租金' + rent + '／供應商' + suppBill + (loanInterest > 0 ? '／借貸利息' + loanInterest : '') + '），淨利 ' + (netProfit >= 0 ? '+' : '') + formatNum(netProfit) + '。股市隨報紙波動：' + hotSupName + '領漲、' + coldSupName + '走跌；官牙十三行本月候選名冊已換新。');

    const festBannerHtml = isNowMidAutumn
      ? '<div class="fest-banner active">🏮 <strong>立秋已至 · 中秋節盛會開鑼！</strong>快前往「九龍城 → 怡紅院」參加 5 題燈謎與對詩，解鎖 絕代級大廚與跑堂！</div>'
      : '';
    const deficitHtml = state.money < 0
      ? '<div class="upgrade-warning" style="margin-top:8px;">財富出現赤字（' + escapeHtml(formatCurrency(state.money)) + '），請儘速接客或調整菜單止損！</div>'
      : '';

    activeModalType = 'month-end';
    document.getElementById('modal-title').textContent = state.restaurantName + ' — ' + formatChineseMonth(settledMonth, true) + '底結算與茶樓風雲報';
    document.getElementById('modal-body').innerHTML =
      festBannerHtml +
      '<div class="panel-box">' +
        '<h4>' + formatChineseMonth(settledMonth, true) + '帳單明細（共售出 ' + dishesSold + ' 份佳餚）</h4>' +
        '<div class="ledger-list">' +
          '<div class="ledger-row"><span>本月堂食與週結營收</span><span class="ledger-amount pos">+' + formatNum(income) + ' 銅錢</span></div>' +
          (depositInterest > 0 ? '<div class="ledger-row"><span>錢莊存款月息（滾入存款）</span><span class="ledger-amount pos">+' + escapeHtml(formatCurrency(depositInterest)) + '</span></div>' : '') +
          '<div class="ledger-row"><span>廚師薪資（' + state.chefs.length + ' 人，依 凡夫→絕代 等級）</span><span class="ledger-amount neg">-' + formatNum(chefSalary) + ' 銅錢</span></div>' +
          '<div class="ledger-row"><span>跑堂薪資（' + state.waiters.length + ' 人，依 凡夫→絕代 等級）</span><span class="ledger-amount neg">-' + formatNum(waiterSalary) + ' 銅錢</span></div>' +
          '<div class="ledger-row"><span>茶樓租金（' + escapeHtml(formatRestRankLabel(state.restClass)) + '）</span><span class="ledger-amount neg">-' + formatNum(rent) + ' 銅錢</span></div>' +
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
          '<span class="rank-badge rank-SS">御樓</span>' +
        '</div>' +
        '<div class="panel-box" style="text-align:center;">' +
          '<h4>天下第一樓！已達最高評級「御樓」</h4>' +
          '<div style="font-size:13px;color:var(--ink-muted);">目前評分：<b>' + state.score + '</b> ｜ 開放桌數：<b>' + ssLimits.tables + ' 桌</b> ｜ 名額：<b>' + ssLimits.maxChefs + ' 廚 / ' + ssLimits.maxWaiters + ' 堂</b> ｜ 單項庫容：<b>' + ssLimits.maxStock + ' 份</b> ｜ 農田：<b>' + ssLimits.farmSlots + ' 格</b> ｜ 每月租金：<b>' + formatNum(CLASS_RENT.SS) + '</b> 銅錢</div>' +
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
        '<span class="rank-badge rank-' + escapeHtml(state.restClass) + '">' + escapeHtml(formatRestRankLabel(state.restClass)) + '</span>' +
        '<span class="upgrade-arrow">➔</span>' +
        '<span class="rank-badge rank-' + escapeHtml(nextRank) + '">' + escapeHtml(formatRestRankLabel(nextRank)) + '</span>' +
      '</div>' +
      '<div class="upgrade-grid">' +
        '<div class="upgrade-stat"><span>目前評分 / 晉升門檻</span><strong>' + state.score + ' / ' + cap + '</strong></div>' +
        '<div class="upgrade-stat"><span>晉升費用 / 現有財富</span><strong>' + escapeHtml(formatTierCost(cost, state.restClass)) + ' / ' + escapeHtml(formatCurrency(state.money)) + '</strong></div>' +
        '<div class="upgrade-stat"><span>開放桌數</span><strong>' + curLimits.tables + ' 桌 ➔ ' + nextLimits.tables + ' 桌</strong></div>' +
        '<div class="upgrade-stat"><span>伙計名額上限</span><strong>' + curLimits.maxChefs + '廚 ' + curLimits.maxWaiters + '堂 ➔ ' + nextLimits.maxChefs + '廚 ' + nextLimits.maxWaiters + '堂</strong></div>' +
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
        '<div class="upgrade-stat"><span>後廚灶具升級</span><strong>晉升後刷新 ' + KITCHEN_EQUIP_UPGRADES_PER_RANK + ' 次（上限 Lv.' + KITCHEN_EQUIPMENT_MAX_LEVEL + '）</strong></div>' +
        '<div class="upgrade-stat"><span>香料增香試煉</span><strong>晉升後刷新 ' + SPICE_TETRIS_PER_RANK + ' 次</strong></div>' +
        '<div class="upgrade-stat"><span>報紙頭版招貼</span><strong>晉升後刷新 ' + NEWSPAPER_AD_PER_RANK + ' 次</strong></div>' +
        '<div class="upgrade-stat"><span>茶樓魚塘釣點</span><strong>晉升後刷新 5 處釣點</strong></div>' +
        (BANK_LOAN_TIERS && BANK_LOAN_TIERS[state.restClass] && BANK_LOAN_TIERS[nextRank]
          ? '<div class="upgrade-stat"><span>錢莊借貸額度與利率</span><strong>' + escapeHtml(formatCurrency(BANK_LOAN_TIERS[state.restClass].amount)) + ' (' + (BANK_LOAN_TIERS[state.restClass].rate * 100).toFixed(1).replace(/\.0$/, '') + '%) ➔ ' + escapeHtml(formatCurrency(BANK_LOAN_TIERS[nextRank].amount)) + ' (' + (BANK_LOAN_TIERS[nextRank].rate * 100).toFixed(1).replace(/\.0$/, '') + '%) · 刷新 ' + BANK_LOANS_PER_RANK + ' 次</strong></div>'
          : '') +
      '</div>' +
      statusNote +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">' +
        renderHelpHintLink('ranks', '品級與貨幣說明', 'upgrade') +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
          '<button type="button" class="btn btn-wood" data-action="close-modal">稍後再議</button>' +
          '<button type="button" class="btn btn-jade" data-action="confirm-class-upgrade"' + (canPromote ? '' : ' disabled') + '>' +
            '支付 ' + escapeHtml(formatTierCost(cost, state.restClass)) + ' 晉升「' + escapeHtml(formatRestRankLabel(nextRank)) + '」' +
          '</button>' +
        '</div>' +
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
      sfx('knock');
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
    addLog('茶樓正式晉升為「' + formatRestRankLabel(nextRank) + '」（開放 ' + newLimits.tables + ' 桌，名額上限 ' + newLimits.maxChefs + ' 廚 / ' + newLimits.maxWaiters + ' 堂，單項庫容 ' + newLimits.maxStock + ' 份' + decorLogNote + '，費用 ' + costLabel + '）！');
    modalNotice = {
      text: '恭喜掌櫃！晉升「' + formatRestRankLabel(nextRank) + '」成功！開放 ' + newLimits.tables + ' 桌、名額擴至 ' + newLimits.maxChefs + ' 廚 / ' + newLimits.maxWaiters + ' 堂、單項庫容升至 ' + newLimits.maxStock + ' 份' + decorLogNote + '。',
      kind: 'ok'
    };
    spawnFloatingBubble('晉升「' + formatRestRankLabel(nextRank) + '」！開放' + newLimits.tables + '桌', 0.5, 0.36, 'coin');
    sfx('celebration');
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
    cleanupMinigames();
    activeModalType = 'battle';
    setModalPauseSim(true);
    window.TeahouseBattle.start(supplierId, {
      onComplete: function () {
        renderHUD();
        renderCityMap();
        saveGame();
      },
      onClose: function () {
        closeModal();
        renderHUD();
        renderCityMap();
        saveGame();
        maybePromptClassUpgrade();
      }
    });
    renderHUD();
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
          '<div><strong>現有存檔：' + escapeHtml(save.restaurantName) + '</strong> <span class="rank-badge rank-' + escapeHtml(save.restClass) + ' rank-badge-sm">' + escapeHtml(formatRestRankLabel(save.restClass)) + '</span></div>' +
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
    const revealTeahouse = function () {
      if (window.TeahouseFloor) window.TeahouseFloor.syncStaff();
      const screen = document.getElementById('start-screen');
      if (screen) screen.classList.remove('active');
      renderHUD();
    };
    const finishEnter = function () {
      renderEventToast();
      spawnFloatingBubble('歡迎回到 ' + state.restaurantName + '！', 0.5, 0.36, 'order');
    };
    if (window.TeahouseTransition && typeof window.TeahouseTransition.play === 'function') {
      window.TeahouseTransition.play('startToTeahouse', {
        badge: '繼續經營 · ' + formatRestRankLabel(state.restClass),
        subtitle: state.restaurantName + ' ｜ ' + formatChineseDate(state.month, state.week, true),
        onMidpoint: revealTeahouse,
        onComplete: finishEnter
      });
    } else {
      revealTeahouse();
      finishEnter();
    }
  }

  function startFreshGame(customName) {
    const chosenName = (typeof customName === 'string' && customName.trim())
      ? customName.trim().slice(0, 14)
      : '有間茶樓';
    resetGame(chosenName);
    editingStaffKey = null;
    confirmingFireKey = null;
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
        if (labelEl) labelEl.textContent = '九龍城';
      }
    }

    saveGame();
    const revealFresh = function () {
      if (window.TeahouseFloor && typeof window.TeahouseFloor.resetFloor === 'function') {
        window.TeahouseFloor.resetFloor();
      }
      const screen = document.getElementById('start-screen');
      if (screen) screen.classList.remove('active');
      renderHUD();
    };
    const finishFresh = function () {
      renderEventToast();
      spawnFloatingBubble(state.restaurantName + ' 開張大吉！', 0.5, 0.36, 'coin');
    };
    if (window.TeahouseTransition && typeof window.TeahouseTransition.play === 'function') {
      window.TeahouseTransition.play('startToTeahouse', {
        badge: '新店開張 · 茶攤',
        subtitle: state.restaurantName + ' ｜ ' + formatChineseDate(state.month, state.week, true),
        onMidpoint: revealFresh,
        onComplete: finishFresh
      });
    } else {
      revealFresh();
      finishFresh();
    }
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
        if (labelEl) labelEl.textContent = '九龍城';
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
    } else if (action === 'open-guild') {
      guildTab = btn.getAttribute('data-tab') === 'chefs' ? 'chefs' : 'waiters';
      openModal('guild');
    } else if (action === 'goto-guild') {
      guildTab = btn.getAttribute('data-tab') === 'chefs' ? 'chefs' : 'waiters';
      const map = document.getElementById('city-map-view');
      if (!map.classList.contains('active')) toggleCityMap();
      openModal('guild');
    } else if (action === 'guild-tab') {
      const t = btn.getAttribute('data-tab');
      guildTab = t === 'chefs' ? 'chefs' : 'waiters';
      openModal('guild', false);
    } else if (action === 'help-tab') {
      helpTab = btn.getAttribute('data-tab') === 'guide' ? 'guide' : 'chars';
      helpTargetSection = null;
      openModal('help', false);
    } else if (action === 'open-help-section') {
      openHelpSection(btn.getAttribute('data-section'), btn.getAttribute('data-return'));
    } else if (action === 'help-jump-section') {
      const sec = btn.getAttribute('data-section');
      helpTargetSection = sec;
      highlightHelpSection(sec);
    } else if (action === 'help-return-back') {
      const ret = helpReturnModal;
      helpReturnModal = null;
      helpTargetSection = null;
      if (!ret) {
        closeModal();
      } else if (ret === 'city-map') {
        closeModal();
        const map = document.getElementById('city-map-view');
        if (map && !map.classList.contains('active')) toggleCityMap();
      } else if (ret === 'upgrade') {
        openClassUpgradeModal(true, false);
      } else if (ret === 'bank' && window.TeahouseBank) {
        activeModalType = 'bank';
        setModalPauseSim(true);
        window.TeahouseBank.open('stocks', { onUpdate: function () { renderHUD(); renderCityMap(); saveGame(); } });
        document.getElementById('modal-backdrop').classList.add('active');
        renderHUD();
      } else if (ret === 'casino' && window.TeahouseCasino) {
        activeModalType = 'casino';
        setModalPauseSim(true);
        window.TeahouseCasino.open('blackjack', { onUpdate: function () { renderHUD(); renderCityMap(); saveGame(); } });
        document.getElementById('modal-backdrop').classList.add('active');
        renderHUD();
      } else if (ret === 'festival' && window.TeahouseFestival) {
        activeModalType = 'festival';
        setModalPauseSim(true);
        window.TeahouseFestival.open('rest', { onUpdate: function () { renderHUD(); renderCityMap(); saveGame(); } });
        document.getElementById('modal-backdrop').classList.add('active');
        renderHUD();
      } else {
        openModal(ret);
      }
    } else if (action === 'help-char-filter') {
      const flt = btn.getAttribute('data-filter');
      helpCharFilter = (flt === 'red' || flt === 'ss') ? flt : 'water';
      helpTab = 'chars';
      openModal('help', false);
    } else if (action === 'guild-hire-waiter') {
      hireGuildWaiter(btn.getAttribute('data-name'));
    } else if (action === 'guild-hire-convict') {
      hireConvictChef(btn.getAttribute('data-name'));
    } else if (action === 'open-yamen' || action === 'open-yamen-wanted') {
      state.battle = null;
      cleanupMinigames();
      openModal('yamen');
    } else if (action === 'yamen-claim-bounty') {
      claimWantedBounty(btn.getAttribute('data-id'));
    } else if (action === 'goto-map') {
      closeModal();
      const map = document.getElementById('city-map-view');
      if (!map.classList.contains('active')) toggleCityMap();
    } else if (action === 'buy-decor') {
      buyDecor(btn.getAttribute('data-id'), btn.getAttribute('data-return') || 'suppliers');
    } else if (action === 'upgrade-equipment') {
      upgradeEquipment(btn.getAttribute('data-id'));
    } else if (action === 'set-kitchen-role') {
      const res = typeof setChefKitchenRole === 'function'
        ? setChefKitchenRole(btn.getAttribute('data-id'), btn.getAttribute('data-krole'))
        : { ok: false, reason: '職司系統尚未就緒。' };
      if (res.ok) {
        if (!res.unchanged && res.chef && res.role) {
          modalNotice = { text: '已將「' + res.chef.name + '」調任至「' + res.role.icon + ' ' + res.role.name + '」職司！烹調與傳菜速度已即時更新。', kind: 'ok' };
        }
        renderHUD();
        saveGame();
      } else {
        modalNotice = { text: res.reason || '無法調整職司。', kind: 'warn' };
      }
      openModal('kitchen', true);
    } else if (action === 'set-waiter-role') {
      const res = typeof setWaiterRole === 'function'
        ? setWaiterRole(btn.getAttribute('data-id'), btn.getAttribute('data-wrole'))
        : { ok: false, reason: '外堂職司系統尚未就緒。' };
      if (res.ok) {
        if (!res.unchanged && res.waiter && res.role) {
          modalNotice = { text: '已將「' + res.waiter.name + '」調任至「' + res.role.icon + ' ' + res.role.name + '」職司！服務與翻桌速度已即時更新。', kind: 'ok' };
        }
        if (window.TeahouseFloor && typeof window.TeahouseFloor.syncStaff === 'function') {
          window.TeahouseFloor.syncStaff();
        }
        renderHUD();
        saveGame();
      } else {
        modalNotice = { text: res.reason || '無法調整職司。', kind: 'warn' };
      }
      openModal('waiters', true);
    } else if (action === 'restroom-toggle-auto') {
      if (!state.restRoom || typeof state.restRoom !== 'object') state.restRoom = { autoRotate: false };
      state.restRoom.autoRotate = !state.restRoom.autoRotate;
      if (state.restRoom.autoRotate && typeof applyAutoRestRoom === 'function') {
        const rot = applyAutoRestRoom(false);
        if (rot.changed && window.TeahouseFloor && typeof window.TeahouseFloor.syncStaff === 'function') {
          window.TeahouseFloor.syncStaff();
        }
      }
      modalNotice = {
        text: state.restRoom.autoRotate
          ? '已開啟「自動輪值」：體力 ≤ 25% 將自動安排休息，恢復至 ≥ 85% 自動歸隊！'
          : '已切換為「手動輪值」，掌櫃可自行決定誰值班與誰休息。',
        kind: 'ok'
      };
      renderHUD();
      saveGame();
      openModal('restroom', true);
    } else if (action === 'restroom-apply-auto') {
      const rot = typeof applyAutoRestRoom === 'function' ? applyAutoRestRoom(true) : { changed: false, rotatedIn: [], rotatedOut: [] };
      if (window.TeahouseFloor && typeof window.TeahouseFloor.syncStaff === 'function') window.TeahouseFloor.syncStaff();
      modalNotice = {
        text: rot.changed
          ? '已完成自動輪值！' + (rot.rotatedIn.length ? ' 歸隊：' + rot.rotatedIn.join('、') : '') + (rot.rotatedOut.length ? ' 休息：' + rot.rotatedOut.join('、') : '')
          : '目前班表已是最佳狀態，無需調整。',
        kind: 'ok'
      };
      renderHUD();
      saveGame();
      openModal('restroom', true);
    } else if (action === 'restroom-all-duty') {
      if (typeof setAllStaffOnDuty === 'function') setAllStaffOnDuty();
      if (window.TeahouseFloor && typeof window.TeahouseFloor.syncStaff === 'function') window.TeahouseFloor.syncStaff();
      modalNotice = { text: '已召集全員返崗值班！', kind: 'ok' };
      renderHUD();
      saveGame();
      openModal('restroom', true);
    } else if (action === 'restroom-toggle-staff') {
      const rRole = btn.getAttribute('data-role') === 'chef' ? 'chef' : 'waiter';
      const rId = btn.getAttribute('data-id');
      const wantOn = btn.getAttribute('data-duty') === '1';
      const retTarget = btn.getAttribute('data-return') || 'restroom';
      const res = typeof setStaffDuty === 'function' ? setStaffDuty(rRole, rId, wantOn) : { ok: false, reason: '歇房系統尚未就緒。' };
      if (res.ok) {
        if (!res.unchanged && res.member) {
          modalNotice = {
            text: wantOn
              ? '已派「' + res.member.name + '」前往值班！'
              : '已安排「' + res.member.name + '」進入歇房恢復體力！',
            kind: 'ok'
          };
        }
        if (window.TeahouseFloor && typeof window.TeahouseFloor.syncStaff === 'function') window.TeahouseFloor.syncStaff();
        renderHUD();
        saveGame();
      } else {
        modalNotice = { text: res.reason || '無法調整班次。', kind: 'warn' };
      }
      openModal(retTarget, true);
    } else if (action === 'upgrade-dish') {
      upgradeDish(btn.getAttribute('data-id'));
    } else if (action === 'hire-staff') {
      hireStaff(btn.getAttribute('data-role'));
    } else if (action === 'open-staff-card') {
      openStaffCardModal(btn.getAttribute('data-role'), btn.getAttribute('data-id'), btn.getAttribute('data-return') || null);
    } else if (action === 'staff-card-nav') {
      confirmingFireKey = null;
      openStaffCardModal(btn.getAttribute('data-role'), btn.getAttribute('data-id'), activeStaffCard ? activeStaffCard.returnModal : null);
    } else if (action === 'request-fire-staff') {
      const fRole = btn.getAttribute('data-role');
      const fId = btn.getAttribute('data-id');
      confirmingFireKey = fRole + ':' + fId;
      editingStaffKey = null;
      if (btn.getAttribute('data-from') === 'card') {
        openStaffCardModal(fRole, fId, activeStaffCard ? activeStaffCard.returnModal : null);
      } else {
        openModal(fRole === 'chef' ? 'kitchen' : 'waiters', true);
      }
    } else if (action === 'cancel-fire-staff') {
      const fRole = btn.getAttribute('data-role');
      const fId = btn.getAttribute('data-id');
      confirmingFireKey = null;
      if (btn.getAttribute('data-from') === 'card' && fId) {
        openStaffCardModal(fRole, fId, activeStaffCard ? activeStaffCard.returnModal : null);
      } else {
        openModal(fRole === 'chef' ? 'kitchen' : 'waiters', true);
      }
    } else if (action === 'confirm-fire-staff') {
      fireStaff(btn.getAttribute('data-role'), btn.getAttribute('data-id'));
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
        openModal('menu', true);
        renderHUD();
        saveGame();
      }
    } else if (action === 'dish-open-minesweeper') {
      const dishId = btn.getAttribute('data-id');
      const dish = state.menu.find(function (x) { return x.id === dishId; });
      if (dish && !dish.unlocked && isDishRankReached(dish, state.restClass) && window.TeahouseMinesweeper) {
        cleanupMinigames();
        activeModalType = 'minesweeper';
        setModalPauseSim(true);
        window.TeahouseMinesweeper.start(dish.id, {
          onUpdate: function () {
            renderHUD();
            saveGame();
          },
          onBack: function () {
            openModal('menu', true);
          }
        });
        renderHUD();
      }
    } else if (action === 'ms-cell' || action === 'ms-toggle-flag' || action === 'ms-retry' || action === 'ms-back') {
      if (window.TeahouseMinesweeper) window.TeahouseMinesweeper.handleAction(action, btn);
    } else if (action === 'spice-open-tetris') {
      const returnModal = btn.getAttribute('data-return') || 'suppliers';
      if (window.TeahouseTetris) {
        const sp = window.TeahouseTetris.getSpiceStats();
        if (sp.remainingThisRank <= 0) {
          modalNotice = {
            text: '「' + formatRestRankLabel(state.restClass) + '」的俄羅斯方塊增香已完成 ' + sp.maxPerRank + '/' + sp.maxPerRank + ' 次，請晉升茶樓等級以獲得新次數！',
            kind: 'warn'
          };
          openModal(returnModal, true);
          return;
        }
        cleanupMinigames();
        activeModalType = 'tetris';
        setModalPauseSim(true);
        window.TeahouseTetris.start({
          onUpdate: function () {
            renderHUD();
            saveGame();
          },
          onBack: function () {
            openModal(returnModal, true);
          }
        });
        renderHUD();
      }
    } else if (action === 'newspaper-open-pinball') {
      if (window.TeahousePinball) {
        const adStats = window.TeahousePinball.getAdStats();
        if (adStats.remainingThisRank <= 0) {
          modalNotice = {
            text: '「' + formatRestRankLabel(state.restClass) + '」的報紙頭版招貼已完成 ' + adStats.maxPerRank + '/' + adStats.maxPerRank + ' 次，請晉升茶樓等級以獲得新次數！',
            kind: 'warn'
          };
          openModal('newspaper', true);
          return;
        }
        cleanupMinigames();
        activeModalType = 'pinball';
        setModalPauseSim(true);
        window.TeahousePinball.start({
          onUpdate: function () {
            renderHUD();
            saveGame();
          },
          onBack: function () {
            openModal('newspaper', true);
          }
        });
        renderHUD();
      }
    } else if (action === 'pinball-retry' || action === 'pinball-back' || action === 'pinball-launch') {
      if (window.TeahousePinball) window.TeahousePinball.handleAction(action, btn);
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
      sfx('success');
      modalNotice = { text: '已成功存檔！（' + formatSavedTime(state.lastSavedAt) + '）', kind: 'ok' };
      openModal('settings', true);
    } else if (action === 'toggle-bgm') {
      if (window.TeahouseAudio && typeof window.TeahouseAudio.toggleMute === 'function') {
        const nextAudio = window.TeahouseAudio.toggleMute();
        sfx(nextAudio && nextAudio.muted ? 'toggle_off' : 'toggle_on');
        renderHUD();
        if (activeModalType === 'settings') openModal('settings', true);
      }
    } else if (action === 'toggle-sfx') {
      if (window.TeahouseAudio && typeof window.TeahouseAudio.toggleSfxMute === 'function') {
        window.TeahouseAudio.toggleSfxMute();
        renderHUD();
        if (activeModalType === 'settings') openModal('settings', true);
      }
    } else if (action === 'test-sfx') {
      sfx('success');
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
        setModalPauseSim(true);
        window.TeahouseCasino.open(btn.getAttribute('data-tab') || 'blackjack', {
          onUpdate: function () {
            renderHUD();
            renderCityMap();
            saveGame();
          }
        });
        renderHUD();
      }
    } else if (action && action.indexOf('casino-') === 0) {
      if (window.TeahouseCasino) window.TeahouseCasino.handleAction(action, btn);
    } else if (action === 'open-bank') {
      if (window.TeahouseBank) {
        cleanupMinigames();
        activeModalType = 'bank';
        setModalPauseSim(true);
        window.TeahouseBank.open(btn.getAttribute('data-tab') || 'stocks', {
          onUpdate: function () {
            renderHUD();
            renderCityMap();
            saveGame();
          }
        });
        renderHUD();
      }
    } else if (action && action.indexOf('bank-') === 0) {
      if (window.TeahouseBank) window.TeahouseBank.handleAction(action, btn);
    } else if (action && action.indexOf('fish-') === 0) {
      if (window.TeahouseFishPool) window.TeahouseFishPool.handleAction(action, btn);
    } else if (action === 'open-festival') {
      if (window.TeahouseFestival) {
        cleanupMinigames();
        activeModalType = 'festival';
        setModalPauseSim(true);
        window.TeahouseFestival.open(btn.getAttribute('data-mode') || 'hub', {
          onUpdate: function () {
            renderHUD();
            renderCityMap();
            saveGame();
          }
        });
        renderHUD();
      }
    } else if (action && action.indexOf('fest-') === 0) {
      if (window.TeahouseFestival) window.TeahouseFestival.handleAction(action, btn);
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
    const bgmBtn = document.getElementById('bgm-toggle-btn');
    if (bgmBtn) {
      bgmBtn.addEventListener('click', function () {
        if (window.TeahouseAudio && typeof window.TeahouseAudio.toggleMute === 'function') {
          const nextAudio = window.TeahouseAudio.toggleMute();
          sfx(nextAudio && nextAudio.muted ? 'toggle_off' : 'toggle_on');
          renderHUD();
          if (activeModalType === 'settings') openModal('settings', true);
        }
      });
    }
    const modalBodyAudio = document.getElementById('modal-body');
    if (modalBodyAudio) {
      modalBodyAudio.addEventListener('input', function (e) {
        if (e.target && e.target.id === 'settings-bgm-volume') {
          const pct = Math.max(0, Math.min(100, Number(e.target.value) || 0));
          if (window.TeahouseAudio && typeof window.TeahouseAudio.setVolume === 'function') {
            window.TeahouseAudio.setVolume(pct / 100);
          }
          const pctEl = document.getElementById('settings-bgm-pct');
          if (pctEl) pctEl.textContent = pct + '%';
          renderHUD();
        } else if (e.target && e.target.id === 'settings-sfx-volume') {
          const pct = Math.max(0, Math.min(100, Number(e.target.value) || 0));
          if (window.TeahouseAudio && typeof window.TeahouseAudio.setSfxVolume === 'function') {
            window.TeahouseAudio.setSfxVolume(pct / 100);
          }
          const pctEl = document.getElementById('settings-sfx-pct');
          if (pctEl) pctEl.textContent = pct + '%';
        }
      });
      modalBodyAudio.addEventListener('change', function (e) {
        if (e.target && e.target.id === 'settings-sfx-volume') {
          sfx('pop');
        }
      });
    }
    document.getElementById('next-week-btn').addEventListener('click', advanceWeek);

    const roleToggleBtn = document.getElementById('dock-role-toggle');
    if (roleToggleBtn) {
      roleToggleBtn.addEventListener('click', function () {
        dockStaffRole = dockStaffRole === 'chef' ? 'waiter' : 'chef';
        renderHUD();
      });
    }
    const collapseBtn = document.getElementById('dock-collapse-btn');
    if (collapseBtn) {
      collapseBtn.addEventListener('click', function () {
        dockCollapsed = !dockCollapsed;
        sfx(dockCollapsed ? 'toggle_off' : 'toggle_on');
        renderHUD();
        if (window.TeahouseFloor && typeof window.TeahouseFloor.resize === 'function') {
          window.requestAnimationFrame(function () { window.TeahouseFloor.resize(); });
        }
      });
    }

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
    const cityMapHint = document.querySelector('#city-map-view .map-hint');
    if (cityMapHint) cityMapHint.addEventListener('click', handleDelegatedAction);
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
        if (isTransitionActive()) {
          window.TeahouseTransition.skip();
          return;
        }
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
  if (window.TeahouseAudio && typeof window.TeahouseAudio.init === 'function') {
    window.TeahouseAudio.init();
  }
  if (window.TeahouseFarm) {
    const farmInitRes = window.TeahouseFarm.tickGrowth();
    if (farmInitRes.changed) saveGame();
  }
  if (window.TeahouseTetris) {
    const spiceInitRes = window.TeahouseTetris.tickSpiceGrowth();
    if (spiceInitRes.changed) saveGame();
  }
  if (window.TeahouseFishPool) {
    const fishInitRes = window.TeahouseFishPool.tickGrowth();
    if (fishInitRes.changed) saveGame();
  }
  renderHUD();
  renderStartScreen();
  if (window.TeahouseTransition && typeof window.TeahouseTransition.preload === 'function') {
    window.TeahouseTransition.preload('startToTeahouse');
  }
  let bankTickCount = 0;
  window.setInterval(function () {
    const startScreen = document.getElementById('start-screen');
    if (startScreen && startScreen.classList.contains('active')) return;
    if (window.TeahouseFloor && typeof window.TeahouseFloor.isPaused === 'function' && window.TeahouseFloor.isPaused()) return;
    let changed = false;
    if (window.TeahouseFarm && window.TeahouseFarm.tickGrowth().changed) changed = true;
    if (window.TeahouseTetris && window.TeahouseTetris.tickSpiceGrowth().changed) changed = true;
    if (window.TeahouseFishPool && window.TeahouseFishPool.tickGrowth().changed) changed = true;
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
