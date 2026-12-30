(function () {
  'use strict';

  const TS = window.TeahouseState;
  const RANKS = TS.RANKS;
  const CLASS_SCORE_CAP = TS.CLASS_SCORE_CAP;
  const ING_LABELS = TS.ING_LABELS;
  const state = TS.state;
  const avgStats = TS.avgStats;
  const addLog = TS.addLog;
  const getClassLimits = TS.getClassLimits;
  const hasDishStock = TS.hasDishStock;
  const consumeDishStock = TS.consumeDishStock;
  const getKitchenCookSpeedMult = TS.getKitchenCookSpeedMult;
  const getKitchenQualityMult = TS.getKitchenQualityMult;
  const KITCHEN_ROLES = TS.KITCHEN_ROLES || {};
  const getDishCookSpeedInfo = TS.getDishCookSpeedInfo;
  const getKitchenDeliverySpeedMult = TS.getKitchenDeliverySpeedMult;
  const getWaiterServiceStats = TS.getWaiterServiceStats;
  const tickStaffStamina = TS.tickStaffStamina;
  const applyAutoRestRoom = TS.applyAutoRestRoom;
  const getStaffStaminaFactor = TS.getStaffStaminaFactor;

  const ENTRANCE = { x: 0.50, y: 0.96 };
  const KITCHEN_PASS = { x: 0.21, y: 0.50 };
  const MAX_BUBBLES = 16;

  const PATRON_TYPES = [
    { title: '文人墨客', robe: '#3d5a80', trim: '#e0fbfc', hair: '#1e1b18' },
    { title: '行商掌櫃', robe: '#8d5524', trim: '#f1c27d', hair: '#2a1d17' },
    { title: '江湖俠客', robe: '#2b4c3f', trim: '#d9a74a', hair: '#1a1412' },
    { title: '大家閨秀', robe: '#a44a60', trim: '#f7d6e0', hair: '#231815' },
    { title: '富家公子', robe: '#5c4d7d', trim: '#e7c6ff', hair: '#1c1816' },
    { title: '說書先生', robe: '#6b4f3a', trim: '#efe2cb', hair: '#59534e' },
    { title: '茶客老翁', robe: '#5a6368', trim: '#d8d2c5', hair: '#cfd2d3' },
    { title: '女俠', robe: '#8c2f39', trim: '#f2cc8f', hair: '#1c1412' }
  ];

  const PICKY_PATRON_TYPES = [
    { title: '京城老饕', robe: '#7f1d1d', trim: '#f0ca72', hair: '#1c1917' },
    { title: '京城挑嘴貴公子', robe: '#4c1d95', trim: '#f0ca72', hair: '#1c1917' },
    { title: '御廚世家千金', robe: '#9f1239', trim: '#fde68a', hair: '#231815' }
  ];

  const IDLE_WAYPOINTS = [
    { x: 0.36, y: 0.52 },
    { x: 0.54, y: 0.52 },
    { x: 0.42, y: 0.74 },
    { x: 0.60, y: 0.76 },
    { x: 0.50, y: 0.86 },
    { x: 0.25, y: 0.56 }
  ];

  const SEAT_OFFSETS = [
    { dx: -0.056, dy: 0.004 },
    { dx: 0.056, dy: 0.004 },
    { dx: 0.0, dy: -0.044 }
  ];

  const TABLE_LAYOUT = [
    { id: 1, x: 0.50, y: 0.42 },
    { id: 2, x: 0.44, y: 0.61 },
    { id: 3, x: 0.61, y: 0.61 },
    { id: 4, x: 0.31, y: 0.43 },
    { id: 5, x: 0.69, y: 0.43 },
    { id: 6, x: 0.27, y: 0.62 },
    { id: 7, x: 0.78, y: 0.63 },
    { id: 8, x: 0.34, y: 0.81 },
    { id: 9, x: 0.66, y: 0.81 },
    { id: 10, x: 0.83, y: 0.81 }
  ];

  let canvas = null;
  let ctx = null;
  let bubblesLayer = null;
  let slipLayer = null;
  let onSaleCb = null;
  let onHudUpdateCb = null;
  let onTickCb = null;
  let onOpenSuppliersCb = null;
  let onPenaltyCb = null;

  let cw = 800;
  let ch = 500;
  let dpr = 1;
  let rafId = 0;
  let lastTs = 0;
  let animTime = 0;
  let spawnTimer = 1.1;
  let slipRefreshTimer = 0;
  let staminaSyncTimer = 0;
  let autoRotateTimer = 0;
  let nextEntityId = 1;

  let hoveredTableId = null;
  let selectedTableId = null;
  let slipEl = null;
  let stageResizeObserver = null;

  const tables = TABLE_LAYOUT.map(function (t) {
    return {
      id: t.id,
      x: t.x,
      y: t.y,
      status: 'empty', // empty | walking_in | seated_waiting_order | no_stock | waiting_food | eating | paying
      patron: null,
      dish: null,
      stockConsumed: false,
      noStockTimer: 0,
      cookTimer: 0,
      cookDuration: 0,
      foodReady: false,
      eatTimer: 0,
      eatDuration: 0,
      praised: false,
      payWaitTimer: 0,
      assignedWaiterId: null,
      takenByWaiterName: ''
    };
  });

  const patrons = [];
  const waiters = [];
  const bubbles = [];
  const steamPuffs = [];

  for (let i = 0; i < 14; i++) {
    steamPuffs.push({
      xOffset: (i % 3) * 0.022 - 0.022,
      phase: Math.random(),
      speed: 0.32 + Math.random() * 0.25,
      size: 6 + Math.random() * 7
    });
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function hasDecor(id) {
    return state.decorations.some(function (d) { return d.id === id && d.bought; });
  }

  function isDecorUpgraded(id) {
    return state.decorations.some(function (d) { return d.id === id && d.upgraded; });
  }

  function getActiveTables() {
    const count = Math.min(tables.length, getClassLimits().tables);
    return tables.slice(0, count);
  }

  function getMaxOccupiedTables() {
    return getActiveTables().length;
  }

  function getTableById(id) {
    for (let i = 0; i < tables.length; i++) {
      if (tables[i].id === id) return tables[i];
    }
    return null;
  }

  function getWaiterById(id) {
    for (let i = 0; i < waiters.length; i++) {
      if (waiters[i].id === id) return waiters[i];
    }
    return null;
  }

  function isCookingActive() {
    return getActiveTables().some(function (t) { return t.status === 'waiting_food' && !t.foodReady; });
  }

  // ── Staff Sync ──
  function syncStaff() {
    const source = state.waiters.filter(function (w) { return w && w.onDuty !== false; }).slice(0, 8);
    const nextIds = source.map(function (w) { return w.id; });

    for (let i = waiters.length - 1; i >= 0; i--) {
      if (nextIds.indexOf(waiters[i].id) === -1) {
        const removed = waiters.splice(i, 1)[0];
        if (removed.task && removed.task.tableId) {
          const tbl = getTableById(removed.task.tableId);
          if (tbl && tbl.assignedWaiterId === removed.id) tbl.assignedWaiterId = null;
        }
      }
    }

    source.forEach(function (w, idx) {
      const existing = getWaiterById(w.id);
      if (existing) {
        existing.name = w.name;
        existing.spd = (w.stats && w.stats.spd) || 28;
        existing.waiterRole = w.waiterRole || 'serve';
        existing.ref = w;
      } else {
        const wp = IDLE_WAYPOINTS[idx % IDLE_WAYPOINTS.length];
        waiters.push({
          id: w.id,
          name: w.name,
          spd: (w.stats && w.stats.spd) || 28,
          waiterRole: w.waiterRole || 'serve',
          ref: w,
          x: wp.x,
          y: wp.y,
          tx: wp.x,
          ty: wp.y,
          facing: 1,
          bobPhase: Math.random() * Math.PI * 2,
          moving: false,
          idlePause: 0.4 + Math.random() * 1.4,
          task: null, // { type: 'take_order'|'pickup_food'|'deliver_food'|'collect_bill', tableId }
          carryingDish: null
        });
      }
    });
  }

  // ── Bubbles (Pooled DOM elements) ──
  function spawnBubble(text, rx, ry, variant) {
    if (!bubblesLayer) return;
    while (bubbles.length >= MAX_BUBBLES) {
      const oldest = bubbles.shift();
      if (oldest.el && oldest.el.parentNode) oldest.el.parentNode.removeChild(oldest.el);
    }
    const rxVal = typeof rx === 'number' ? rx : 0.5;
    const ryVal = typeof ry === 'number' ? ry : 0.4;
    for (let i = 0; i < bubbles.length; i++) {
      const b = bubbles[i];
      if (Math.abs(b.rx - rxVal) < 0.095 && Math.abs(b.ry - ryVal) < 0.075) {
        b.ry = Math.max(0.06, b.ry - 0.052);
      }
    }
    const el = document.createElement('div');
    el.className = 'speech-bubble' + (variant ? ' bubble-' + variant : '');
    el.textContent = text;
    bubblesLayer.appendChild(el);

    bubbles.push({
      el: el,
      rx: rxVal,
      ry: ryVal,
      age: 0,
      maxAge: variant === 'coin' ? 2.4 : variant === 'angry' ? 2.6 : 2.1
    });
  }

  function updateBubbles(simDt) {
    for (let i = bubbles.length - 1; i >= 0; i--) {
      const b = bubbles[i];
      b.age += simDt;
      if (b.age >= b.maxAge) {
        if (b.el.parentNode) b.el.parentNode.removeChild(b.el);
        bubbles.splice(i, 1);
        continue;
      }
      const progress = b.age / b.maxAge;
      const yOffset = progress * 34;
      const opacity = progress > 0.65 ? Math.max(0, 1 - (progress - 0.65) / 0.35) : 1;
      b.el.style.left = (b.rx * cw) + 'px';
      b.el.style.top = (b.ry * ch - yOffset) + 'px';
      b.el.style.opacity = opacity.toFixed(2);
    }
  }

  // ── Dish Selection ──
  function hasAnyCookableDish() {
    return state.menu.some(function (d) {
      return d.unlocked && d.enabled && hasDishStock(d);
    });
  }

  function pickDishForPatron() {
    const enabled = state.menu.filter(function (d) { return d.unlocked && d.enabled; });
    const inStock = enabled.filter(function (d) { return hasDishStock(d); });
    if (!inStock.length) return null;

    let totalWeight = 0;
    const weights = inStock.map(function (d) {
      const w = Math.max(0.2, state.trends.mult[d.cat] || 1);
      totalWeight += w;
      return w;
    });
    let roll = Math.random() * totalWeight;
    for (let i = 0; i < inStock.length; i++) {
      roll -= weights[i];
      if (roll <= 0) return inStock[i];
    }
    return inStock[0];
  }

  // ── Spawning & Settlement ──
  function spawnPatron(targetTable) {
    const active = getActiveTables();
    const tbl = targetTable
      ? (active.indexOf(targetTable) !== -1 ? targetTable : null)
      : active.find(function (t) { return t.status === 'empty'; });
    if (!tbl || tbl.status !== 'empty') return false;

    const rankIdx = Math.max(0, RANKS.indexOf(state.restClass));
    const pickyChance = Math.min(0.45, 0.22 + rankIdx * 0.025);
    const isPicky = Math.random() < pickyChance;
    const pool = isPicky ? PICKY_PATRON_TYPES : PATRON_TYPES;
    const archetype = pool[Math.floor(Math.random() * pool.length)];
    const basePatience = isPicky ? (11.5 + Math.random() * 2.0) : (19.0 + Math.random() * 3.5);
    const svcMult = typeof getWaiterServiceStats === 'function' ? getWaiterServiceStats().patienceMult : 1;
    const maxPatience = basePatience * svcMult;
    const seatIdx = Math.floor(Math.random() * 2); // left or right stool looks best for seated patrons
    const seat = SEAT_OFFSETS[seatIdx];
    const p = {
      id: nextEntityId++,
      title: archetype.title,
      robe: archetype.robe,
      trim: archetype.trim,
      hair: archetype.hair,
      isPicky: isPicky,
      maxPatience: maxPatience,
      patience: maxPatience,
      payMult: isPicky ? 1.6 : 1.0,
      scoreReward: isPicky ? 2 : 1,
      angryPenalty: isPicky ? 6 : 3,
      noStockPenalty: isPicky ? 4 : 2,
      warnedImpatient: false,
      warnedAngry: false,
      calmUsed: false,
      tableId: tbl.id,
      seatIdx: seatIdx,
      x: ENTRANCE.x + (Math.random() - 0.5) * 0.04,
      y: ENTRANCE.y,
      tx: tbl.x + seat.dx,
      ty: tbl.y + seat.dy,
      speed: isPicky ? (0.16 + Math.random() * 0.03) : (0.14 + Math.random() * 0.03),
      state: 'walking_in', // walking_in | seated | leaving
      facing: seatIdx === 0 ? 1 : -1,
      bobPhase: Math.random() * Math.PI * 2
    };

    patrons.push(p);
    tbl.status = 'walking_in';
    tbl.patron = p;
    tbl.dish = null;
    tbl.stockConsumed = false;
    tbl.noStockTimer = 0;
    tbl.cookTimer = 0;
    tbl.cookDuration = 0;
    tbl.foodReady = false;
    tbl.eatTimer = 0;
    tbl.eatDuration = 0;
    tbl.praised = false;
    tbl.payWaitTimer = 0;
    tbl.assignedWaiterId = null;
    tbl.takenByWaiterName = '';

    if (selectedTableId === tbl.id) renderOrderSlip();
    return true;
  }

  function startCookingForTable(tbl, waiterName) {
    const dish = pickDishForPatron();
    if (!dish) {
      tbl.dish = null;
      tbl.stockConsumed = false;
      tbl.status = 'no_stock';
      tbl.noStockTimer = 3.6;
      tbl.assignedWaiterId = null;
      tbl.takenByWaiterName = waiterName || '';
      spawnBubble('後廚缺料，無法做菜！', tbl.x, tbl.y - 0.075, '');
      if (selectedTableId === tbl.id) renderOrderSlip();
      return false;
    }

    consumeDishStock(dish, 1);
    tbl.dish = dish;
    tbl.stockConsumed = true;
    tbl.noStockTimer = 0;
    tbl.status = 'waiting_food';
    const cookInfo = typeof getDishCookSpeedInfo === 'function' ? getDishCookSpeedInfo(dish) : null;
    const durationMult = cookInfo ? cookInfo.durationMult : (typeof getKitchenCookSpeedMult === 'function' ? getKitchenCookSpeedMult() : 1);
    tbl.cookDuration = Math.max(1.4, (4.2 + Math.random() * 2.0) * durationMult);
    tbl.cookTimer = tbl.cookDuration;
    tbl.foodReady = false;
    tbl.assignedWaiterId = null;
    tbl.takenByWaiterName = waiterName || '';
    spawnBubble('客官點了「' + dish.name + '」！', tbl.x, tbl.y - 0.075, 'order');
    if (typeof onHudUpdateCb === 'function') onHudUpdateCb();
    if (selectedTableId === tbl.id) renderOrderSlip();
    return true;
  }

  function releaseTableEmpty(tbl, waiterName) {
    const p = tbl.patron;
    if (p) {
      p.state = 'leaving';
      p.tx = ENTRANCE.x + (Math.random() - 0.5) * 0.03;
      p.ty = ENTRANCE.y + 0.04;
      p.tableId = null;
    }
    tbl.status = 'empty';
    tbl.patron = null;
    tbl.dish = null;
    tbl.stockConsumed = false;
    tbl.noStockTimer = 0;
    tbl.cookTimer = 0;
    tbl.cookDuration = 0;
    tbl.foodReady = false;
    tbl.eatTimer = 0;
    tbl.eatDuration = 0;
    tbl.praised = false;
    tbl.payWaitTimer = 0;
    tbl.assignedWaiterId = null;
    tbl.takenByWaiterName = waiterName || '';
  }

  function disappointPatron(tbl, reason) {
    if (!tbl || !tbl.patron) {
      releaseTableEmpty(tbl, '');
      return;
    }
    const p = tbl.patron;
    const penalty = reason === 'no_stock' ? p.noStockPenalty : p.angryPenalty;
    state.score = Math.max(0, state.score - penalty);

    const bubbleText = reason === 'no_stock'
      ? (p.isPicky ? '沒菜還敢開張？評分 -' + penalty + '！' : '沒菜可點太掃興！評分 -' + penalty + '！')
      : (p.isPicky ? '慢如蝸牛，再也不來！評分 -' + penalty + '！' : '太慢了！評分 -' + penalty + '！');
    spawnBubble(bubbleText, tbl.x, tbl.y - 0.075, 'angry');

    const logReason = reason === 'no_stock' ? '後廚缺料無法出菜' : '上菜過慢久候生怒';
    addLog('「' + p.title + '」因' + logReason + '拂袖離去，茶樓評分 -' + penalty + '。');

    releaseTableEmpty(tbl, '');
    if (selectedTableId === tbl.id) renderOrderSlip();
    if (typeof onPenaltyCb === 'function') onPenaltyCb();
  }

  function settleTable(tbl, waiterName) {
    if (!tbl || tbl.status !== 'paying') return;

    const dish = tbl.dish;
    if (!dish) {
      releaseTableEmpty(tbl, waiterName);
      if (selectedTableId === tbl.id) renderOrderSlip();
      return;
    }

    const p = tbl.patron;
    const isPicky = Boolean(p && p.isPicky);
    const payMult = p ? (p.payMult || 1.0) : 1.0;
    const scoreReward = p ? (p.scoreReward || 1) : 1;

    const qualMult = typeof getKitchenQualityMult === 'function' ? getKitchenQualityMult() : 1;
    let earned = Math.round(dish.price * payMult * qualMult);
    const avgWaiter = state.waiters.length
      ? state.waiters.reduce(function (a, w) { return a + avgStats(w.stats); }, 0) / state.waiters.length
      : 20;
    const tip = Math.floor(4 + avgWaiter * 0.18 + Math.random() * 6) + (isPicky ? 15 : 0);
    earned += tip;

    if (!tbl.stockConsumed) {
      consumeDishStock(dish, 1);
    }
    const liveDish = state.menu.find(function (d) { return d.id === dish.id; });
    if (liveDish) liveDish.sold += 1;

    state.money += earned;
    state.monthlyRevenue = (Number(state.monthlyRevenue) || 0) + earned;
    state.monthlyDishesSold = (Number(state.monthlyDishesSold) || 0) + 1;
    const cap = CLASS_SCORE_CAP[state.restClass] || 100;
    if (state.score < cap) state.score = Math.min(cap, state.score + scoreReward);

    spawnBubble((isPicky ? '貴客重賞 +' : '+') + earned + '文', tbl.x, tbl.y - 0.075, 'coin');

    releaseTableEmpty(tbl, waiterName);
    if (selectedTableId === tbl.id) renderOrderSlip();
    if (typeof onSaleCb === 'function') onSaleCb();
  }

  // ── Simulation Update ──
  function moveToward(entity, tx, ty, speed, dt) {
    const dx = tx - entity.x;
    const dy = ty - entity.y;
    const dist = Math.hypot(dx, dy);
    if (dist <= speed * dt || dist < 0.004) {
      entity.x = tx;
      entity.y = ty;
      return true;
    }
    entity.x += (dx / dist) * speed * dt;
    entity.y += (dy / dist) * speed * dt;
    if (Math.abs(dx) > 0.002) entity.facing = dx >= 0 ? 1 : -1;
    return false;
  }

  function updatePatrons(simDt) {
    for (let i = patrons.length - 1; i >= 0; i--) {
      const p = patrons[i];
      if (p.state === 'walking_in') {
        p.bobPhase += simDt * 10;
        if (moveToward(p, p.tx, p.ty, p.speed, simDt)) {
          p.state = 'seated';
          p.facing = p.seatIdx === 0 ? 1 : -1;
          const tbl = getTableById(p.tableId);
          if (tbl && tbl.status === 'walking_in') {
            tbl.status = 'seated_waiting_order';
            spawnBubble(Math.random() < 0.5 ? '小二，點菜！' : '來壺好茶！', tbl.x, tbl.y - 0.075, '');
            if (selectedTableId === tbl.id) renderOrderSlip();
          }
        }
      } else if (p.state === 'leaving') {
        p.bobPhase += simDt * 10;
        if (moveToward(p, p.tx, p.ty, p.speed * 1.1, simDt)) {
          patrons.splice(i, 1);
        }
      }
    }
  }

  function updateTables(simDt) {
    const avgChef = state.chefs.length
      ? state.chefs.reduce(function (a, c) { return a + (c.stats.spd + c.stats.skill) * 0.5; }, 0) / state.chefs.length
      : 22;

    getActiveTables().forEach(function (tbl) {
      if (tbl.assignedWaiterId && !getWaiterById(tbl.assignedWaiterId)) {
        tbl.assignedWaiterId = null;
      }

      // Patience countdown while waiting to be served
      if (tbl.patron && (tbl.status === 'seated_waiting_order' || tbl.status === 'waiting_food' || tbl.status === 'no_stock')) {
        const pt = tbl.patron;
        pt.patience = Math.max(0, pt.patience - simDt);
        const ratio = pt.maxPatience > 0 ? pt.patience / pt.maxPatience : 0;

        if (ratio <= 0.48 && !pt.warnedImpatient) {
          pt.warnedImpatient = true;
          spawnBubble(
            pt.isPicky ? '本座趕時間，快點上菜！' : '小二，我的菜好了沒？',
            tbl.x,
            tbl.y - 0.075,
            ''
          );
        }
        if (ratio <= 0.24 && !pt.warnedAngry) {
          pt.warnedAngry = true;
          spawnBubble('再不上菜我可要走了！', tbl.x, tbl.y - 0.075, 'angry');
        }
        if (pt.patience <= 0) {
          disappointPatron(tbl, tbl.status === 'no_stock' ? 'no_stock' : 'timeout');
          return;
        }
      }

      if (tbl.status === 'no_stock') {
        if (hasAnyCookableDish()) {
          tbl.status = 'seated_waiting_order';
          tbl.noStockTimer = 0;
          if (selectedTableId === tbl.id) renderOrderSlip();
        } else {
          tbl.noStockTimer = Math.max(0, tbl.noStockTimer - simDt);
          if (tbl.noStockTimer <= 0) {
            disappointPatron(tbl, 'no_stock');
          }
        }
      } else if (tbl.status === 'waiting_food' && !tbl.foodReady) {
        const cookRate = 0.85 + avgChef * 0.014;
        tbl.cookTimer = Math.max(0, tbl.cookTimer - simDt * cookRate);
        if (tbl.cookTimer <= 0) {
          tbl.foodReady = true;
          if (selectedTableId === tbl.id) renderOrderSlip();
        }
      } else if (tbl.status === 'eating') {
        tbl.eatTimer = Math.max(0, tbl.eatTimer - simDt);
        if (!tbl.praised && tbl.eatTimer <= tbl.eatDuration * 0.55) {
          tbl.praised = true;
          const praiseLines = ['真美味！', '手藝絕了！', '好茶好菜！'];
          spawnBubble(praiseLines[Math.floor(Math.random() * praiseLines.length)], tbl.x, tbl.y - 0.075, '');
        }
        if (tbl.eatTimer <= 0) {
          tbl.status = 'paying';
          tbl.payWaitTimer = 0;
          tbl.assignedWaiterId = null;
          spawnBubble('結帳！', tbl.x, tbl.y - 0.075, '');
          if (selectedTableId === tbl.id) renderOrderSlip();
        }
      } else if (tbl.status === 'paying') {
        tbl.payWaitTimer += simDt;
        const billMult = typeof getWaiterServiceStats === 'function' ? getWaiterServiceStats().billSpeedMult : 1;
        const autoPayDelay = Math.max(5.5, Math.min(16, 12 / billMult));
        if (tbl.payWaitTimer >= autoPayDelay) {
          settleTable(tbl, '櫃檯');
        }
      }
    });
  }

  function sortByUrgency(list) {
    return list.slice().sort(function (a, b) {
      const pa = a.patron ? a.patron.patience : 999;
      const pb = b.patron ? b.patron.patience : 999;
      return pa - pb;
    });
  }

  function findNextTaskForWaiter(w) {
    const active = getActiveTables();
    const role = w.waiterRole || 'serve';
    const readyFoods = sortByUrgency(active.filter(function (t) {
      return t.status === 'waiting_food' && t.foodReady && !t.assignedWaiterId;
    }));
    const waitingOrders = sortByUrgency(active.filter(function (t) {
      return t.status === 'seated_waiting_order' && !t.assignedWaiterId;
    }));
    const payingTables = active.filter(function (t) {
      return t.status === 'paying' && !t.assignedWaiterId;
    });

    function assign(tbl, type) {
      tbl.assignedWaiterId = w.id;
      return { type: type, tableId: tbl.id };
    }

    if (role === 'cashier') {
      if (payingTables.length) return assign(payingTables[0], 'collect_bill');
      if (readyFoods.length) return assign(readyFoods[0], 'pickup_food');
      if (waitingOrders.length) return assign(waitingOrders[0], 'take_order');
      return null;
    }

    if (role === 'greet' || role === 'tea') {
      const urgentFood = readyFoods.find(function (t) {
        return t.patron && t.patron.maxPatience > 0 && (t.patron.patience / t.patron.maxPatience) < 0.45;
      });
      if (urgentFood) return assign(urgentFood, 'pickup_food');
      if (waitingOrders.length) return assign(waitingOrders[0], 'take_order');
      if (readyFoods.length) return assign(readyFoods[0], 'pickup_food');
      if (payingTables.length) return assign(payingTables[0], 'collect_bill');
      return null;
    }

    // Default ('serve'): deliver ready food -> take order -> collect bill
    if (readyFoods.length) return assign(readyFoods[0], 'pickup_food');
    if (waitingOrders.length) return assign(waitingOrders[0], 'take_order');
    if (payingTables.length) return assign(payingTables[0], 'collect_bill');
    return null;
  }

  function clearWaiterTask(w) {
    if (w.task && w.task.tableId) {
      const tbl = getTableById(w.task.tableId);
      if (tbl && tbl.assignedWaiterId === w.id) tbl.assignedWaiterId = null;
    }
    w.task = null;
    w.carryingDish = null;
  }

  function getTableServicePos(tbl) {
    const side = (tbl.patron && tbl.patron.x > tbl.x) ? -0.046 : 0.046;
    return {
      x: Math.max(0.22, Math.min(0.84, tbl.x + side)),
      y: Math.min(0.88, tbl.y + 0.056)
    };
  }

  function updateWaiters(simDt) {
    const svc = typeof getWaiterServiceStats === 'function' ? getWaiterServiceStats() : null;
    const orderMult = svc ? svc.orderSpeedMult : 1;
    const serveMult = svc ? svc.serveSpeedMult : 1;
    const billMult = svc ? svc.billSpeedMult : 1;

    waiters.forEach(function (w) {
      const fatigueMult = typeof getStaffStaminaFactor === 'function' ? getStaffStaminaFactor(w.ref) : 1;
      const moveSpeed = (0.13 + (w.spd || 28) * 0.0022) * fatigueMult;

      if (!w.task) {
        const nextTask = findNextTaskForWaiter(w);
        if (nextTask) {
          w.task = nextTask;
          w.idlePause = 0;
        }
      }

      if (w.task) {
        const tbl = getTableById(w.task.tableId);
        if (!tbl) {
          clearWaiterTask(w);
          return;
        }

        if (w.task.type === 'pickup_food') {
          if (tbl.status !== 'waiting_food' || !tbl.foodReady || !tbl.dish) {
            clearWaiterTask(w);
            return;
          }
          w.tx = KITCHEN_PASS.x;
          w.ty = KITCHEN_PASS.y;
          w.moving = true;
          w.bobPhase += simDt * 12;
          const pickDelivMult = typeof getKitchenDeliverySpeedMult === 'function' ? getKitchenDeliverySpeedMult(tbl.dish) : 1;
          if (moveToward(w, w.tx, w.ty, moveSpeed * pickDelivMult * serveMult, simDt)) {
            w.carryingDish = tbl.dish;
            w.task.type = 'deliver_food';
            if (selectedTableId === tbl.id) renderOrderSlip();
          }
        } else if (w.task.type === 'deliver_food') {
          if (tbl.status !== 'waiting_food') {
            clearWaiterTask(w);
            return;
          }
          const svcPos = getTableServicePos(tbl);
          w.tx = svcPos.x;
          w.ty = svcPos.y;
          w.moving = true;
          w.bobPhase += simDt * 12;
          const dropDelivMult = typeof getKitchenDeliverySpeedMult === 'function' ? getKitchenDeliverySpeedMult(tbl.dish) : 1;
          if (moveToward(w, w.tx, w.ty, moveSpeed * dropDelivMult * serveMult, simDt)) {
            const dishName = (w.carryingDish && w.carryingDish.name) || (tbl.dish && tbl.dish.name) || '招牌菜';
            tbl.status = 'eating';
            tbl.eatDuration = 6.5 + Math.random() * 2.5;
            tbl.eatTimer = tbl.eatDuration;
            tbl.praised = false;
            tbl.foodReady = false;
            tbl.assignedWaiterId = null;
            tbl.takenByWaiterName = w.name;
            spawnBubble(Math.random() < 0.5 ? dishName + ' 來囉！' : '上菜真快！', tbl.x, tbl.y - 0.075, 'order');
            w.task = null;
            w.carryingDish = null;
            if (selectedTableId === tbl.id) renderOrderSlip();
          }
        } else if (w.task.type === 'take_order') {
          if (tbl.status !== 'seated_waiting_order') {
            clearWaiterTask(w);
            return;
          }
          const svcPos = getTableServicePos(tbl);
          w.tx = svcPos.x;
          w.ty = svcPos.y;
          w.moving = true;
          w.bobPhase += simDt * 12;
          if (moveToward(w, w.tx, w.ty, moveSpeed * orderMult, simDt)) {
            w.task = null;
            startCookingForTable(tbl, w.name);
          }
        } else if (w.task.type === 'collect_bill') {
          if (tbl.status !== 'paying') {
            clearWaiterTask(w);
            return;
          }
          const svcPos = getTableServicePos(tbl);
          w.tx = svcPos.x;
          w.ty = svcPos.y;
          w.moving = true;
          w.bobPhase += simDt * 12;
          if (moveToward(w, w.tx, w.ty, moveSpeed * billMult, simDt)) {
            w.task = null;
            settleTable(tbl, w.name);
          }
        }
      } else {
        // Idle patrol
        if (w.idlePause > 0) {
          w.idlePause -= simDt;
          w.moving = false;
          w.bobPhase += simDt * 2;
        } else {
          w.moving = true;
          w.bobPhase += simDt * 8;
          if (moveToward(w, w.tx, w.ty, moveSpeed * 0.62, simDt)) {
            const nextWp = IDLE_WAYPOINTS[Math.floor(Math.random() * IDLE_WAYPOINTS.length)];
            w.tx = nextWp.x + (Math.random() - 0.5) * 0.04;
            w.ty = nextWp.y + (Math.random() - 0.5) * 0.03;
            w.idlePause = 1.0 + Math.random() * 1.8;
            w.moving = false;
          }
        }
      }
    });

    // Gentle pairwise separation so waiters do not stack directly on top of each other
    const minDx = 0.036;
    const minDy = 0.042;
    const push = simDt * 0.14;
    for (let i = 0; i < waiters.length; i++) {
      for (let j = i + 1; j < waiters.length; j++) {
        const a = waiters[i];
        const b = waiters[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        if (Math.abs(dx) < minDx && Math.abs(dy) < minDy) {
          const sx = dx === 0 ? (i % 2 === 0 ? -1 : 1) : Math.sign(dx);
          const sy = dy === 0 ? 1 : Math.sign(dy);
          a.x = Math.max(0.22, Math.min(0.84, a.x - sx * push));
          b.x = Math.max(0.22, Math.min(0.84, b.x + sx * push));
          a.y = Math.max(0.34, Math.min(0.89, a.y - sy * push * 0.6));
          b.y = Math.max(0.34, Math.min(0.89, b.y + sy * push * 0.6));
        }
      }
    }
  }

  function updateSimulation(simDt) {
    animTime += simDt;

    spawnTimer -= simDt;
    const occupiedCount = getActiveTables().filter(function (t) { return t.status !== 'empty'; }).length;
    if (spawnTimer <= 0 && occupiedCount < getMaxOccupiedTables()) {
      spawnPatron();
      spawnTimer = 2.8 + Math.random() * 2.2;
    }

    steamPuffs.forEach(function (puff) {
      puff.phase = (puff.phase + simDt * puff.speed) % 1;
    });

    updatePatrons(simDt);
    updateTables(simDt);
    updateWaiters(simDt);
    updateBubbles(simDt);

    if (typeof tickStaffStamina === 'function') {
      const cookingCount = getActiveTables().filter(function (t) { return t.status === 'waiting_food' && !t.foodReady; }).length;
      const busyIds = waiters.filter(function (w) { return Boolean(w.task); }).map(function (w) { return w.id; });
      tickStaffStamina(simDt, cookingCount, busyIds);
    }

    autoRotateTimer += simDt;
    if (autoRotateTimer >= 1.5) {
      autoRotateTimer = 0;
      if (state.restRoom && state.restRoom.autoRotate && typeof applyAutoRestRoom === 'function') {
        const rot = applyAutoRestRoom(false);
        if (rot.changed) {
          syncStaff();
          const noteParts = [];
          if (rot.rotatedIn.length) noteParts.push(rot.rotatedIn.join('、') + ' 歸隊');
          if (rot.rotatedOut.length) noteParts.push(rot.rotatedOut.join('、') + ' 歇息');
          if (noteParts.length) spawnBubble('輪值：' + noteParts.join('／'), 0.5, 0.24, 'order');
          if (typeof onHudUpdateCb === 'function') onHudUpdateCb();
        }
      }
    }

    staminaSyncTimer += simDt;
    if (staminaSyncTimer >= 1.2) {
      staminaSyncTimer = 0;
      if (typeof onHudUpdateCb === 'function') onHudUpdateCb();
    }

    if (selectedTableId !== null) {
      slipRefreshTimer += simDt;
      if (slipRefreshTimer >= 0.25) {
        slipRefreshTimer = 0;
        renderOrderSlip();
      }
    }
  }

  // ── Canvas Rendering ──
  function drawArchitecture() {
    const wallBottom = ch * 0.30;

    // Upper lacquer wall
    const wallGrad = ctx.createLinearGradient(0, 0, 0, wallBottom);
    wallGrad.addColorStop(0, '#2a160d');
    wallGrad.addColorStop(0.55, '#4c2b1b');
    wallGrad.addColorStop(1, '#3B2318');
    ctx.fillStyle = wallGrad;
    ctx.fillRect(0, 0, cw, wallBottom);

    // Carved warm lattice windows (窗花)
    const winPositions = [0.16, 0.34, 0.66, 0.84];
    const winW = Math.min(82, cw * 0.085);
    const winH = wallBottom * 0.44;
    const winY = wallBottom * 0.16;
    winPositions.forEach(function (rx) {
      const wx = rx * cw - winW / 2;
      const glow = ctx.createRadialGradient(
        rx * cw, winY + winH / 2, 4,
        rx * cw, winY + winH / 2, winW * 0.9
      );
      glow.addColorStop(0, '#fde6a6');
      glow.addColorStop(1, '#b87634');
      ctx.fillStyle = glow;
      ctx.fillRect(wx, winY, winW, winH);

      ctx.strokeStyle = '#3B2318';
      ctx.lineWidth = 3;
      ctx.strokeRect(wx, winY, winW, winH);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(wx + winW / 2, winY);
      ctx.lineTo(wx + winW / 2, winY + winH);
      ctx.moveTo(wx, winY + winH / 2);
      ctx.lineTo(wx + winW, winY + winH / 2);
      ctx.stroke();

      // Inner diamond lattice
      ctx.beginPath();
      ctx.moveTo(wx + winW / 2, winY + 4);
      ctx.lineTo(wx + winW - 4, winY + winH / 2);
      ctx.lineTo(wx + winW / 2, winY + winH - 4);
      ctx.lineTo(wx + 4, winY + winH / 2);
      ctx.closePath();
      ctx.stroke();
    });

    // Centered antique-gold signboard (gilded Imperial Dragon Plaque when Yamen cow bounty claimed)
    const hasImperialPlaque = Boolean(state.wantedBoard && state.wantedBoard.imperialPlaque);
    const signW = Math.min(200, cw * 0.24);
    const signH = Math.min(44, wallBottom * 0.30);
    const signX = cw * 0.5 - signW / 2;
    const signY = wallBottom * 0.14;
    if (hasImperialPlaque) {
      const plaqueGlow = ctx.createRadialGradient(cw * 0.5, signY + signH / 2, 10, cw * 0.5, signY + signH / 2, signW * 0.72);
      plaqueGlow.addColorStop(0, 'rgba(255, 232, 140, 0.42)');
      plaqueGlow.addColorStop(1, 'rgba(217, 167, 74, 0)');
      ctx.fillStyle = plaqueGlow;
      ctx.fillRect(signX - 36, signY - 18, signW + 72, signH + 36);
    }
    ctx.fillStyle = hasImperialPlaque ? '#3d1510' : '#2a160d';
    ctx.strokeStyle = hasImperialPlaque ? '#fff4b8' : '#D9A74A';
    ctx.lineWidth = hasImperialPlaque ? 3.5 : 3;
    ctx.fillRect(signX, signY, signW, signH);
    ctx.strokeRect(signX, signY, signW, signH);
    ctx.strokeStyle = hasImperialPlaque ? '#f4c85b' : 'rgba(240, 202, 114, 0.45)';
    ctx.lineWidth = hasImperialPlaque ? 1.5 : 1;
    ctx.strokeRect(signX + 4, signY + 4, signW - 8, signH - 8);
    ctx.fillStyle = hasImperialPlaque ? '#fff8d6' : '#F0CA72';
    ctx.font = '900 ' + Math.max(14, Math.floor(signH * 0.52)) + 'px "Noto Serif TC", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(hasImperialPlaque ? '★ ' + state.restaurantName + ' ★' : state.restaurantName, cw * 0.5, signY + signH / 2 + 1);
    ctx.textBaseline = 'alphabetic';

    // Courtyard isometric stone floor
    const floorGrad = ctx.createLinearGradient(0, wallBottom, 0, ch);
    floorGrad.addColorStop(0, '#cfc2ad');
    floorGrad.addColorStop(0.55, '#C8BBA6');
    floorGrad.addColorStop(1, '#ae9c80');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, wallBottom, cw, ch - wallBottom);

    // Alternating isometric diamond flagstones
    const tileW = 76;
    const tileH = 38;
    const rows = Math.ceil((ch - wallBottom) / (tileH / 2)) + 2;
    const cols = Math.ceil(cw / tileW) + 2;

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, wallBottom, cw, ch - wallBottom);
    ctx.clip();

    const tileImg = (window.TeahouseAssets && typeof window.TeahouseAssets.getLoadedImage === 'function')
      ? window.TeahouseAssets.getLoadedImage(window.TeahouseAssets.getSceneArt('courtyard_tile'))
      : null;
    if (tileImg) {
      if (!drawArchitecture._floorPat || drawArchitecture._floorPatCtx !== ctx) {
        drawArchitecture._floorPat = ctx.createPattern(tileImg, 'repeat');
        drawArchitecture._floorPatCtx = ctx;
      }
      if (drawArchitecture._floorPat) {
        ctx.save();
        ctx.globalAlpha = 0.28;
        ctx.fillStyle = drawArchitecture._floorPat;
        ctx.fillRect(0, wallBottom, cw, ch - wallBottom);
        ctx.restore();
      }
    }

    for (let r = 0; r < rows; r++) {
      const cy = wallBottom + r * (tileH / 2);
      const offsetX = (r % 2 === 0) ? 0 : tileW / 2;
      for (let c = -1; c < cols; c++) {
        const cx = c * tileW + offsetX;
        const shade = (r + c) % 3 === 0
          ? 'rgba(255, 248, 232, 0.16)'
          : (r + c) % 2 === 0
            ? 'rgba(92, 52, 34, 0.055)'
            : 'rgba(139, 114, 88, 0.08)';
        ctx.fillStyle = shade;
        ctx.beginPath();
        ctx.moveTo(cx, cy - tileH / 2);
        ctx.lineTo(cx + tileW / 2, cy);
        ctx.lineTo(cx, cy + tileH / 2);
        ctx.lineTo(cx - tileW / 2, cy);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(59, 35, 24, 0.11)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }

    // Wall cast shadow onto courtyard floor
    const wallShadow = ctx.createLinearGradient(0, wallBottom, 0, wallBottom + 24);
    wallShadow.addColorStop(0, 'rgba(30, 15, 8, 0.34)');
    wallShadow.addColorStop(1, 'rgba(30, 15, 8, 0)');
    ctx.fillStyle = wallShadow;
    ctx.fillRect(0, wallBottom, cw, 24);
    ctx.restore();

    // Owned decoration: ink-wash folding screen (gold-rimmed when permanently upgraded via Yamen bounty)
    if (hasDecor('screen')) {
      const screenUp = isDecorUpgraded('screen');
      const sx = cw * 0.23;
      const sy = wallBottom + 2;
      const pw = 22;
      const ph = 38;
      for (let i = 0; i < 3; i++) {
        const px = sx + i * (pw + 1);
        ctx.fillStyle = screenUp ? '#fff8e1' : '#F6EBD4';
        ctx.fillRect(px, sy - ph + 16, pw, ph);
        ctx.strokeStyle = screenUp ? '#F0CA72' : '#5C3422';
        ctx.lineWidth = screenUp ? 2.5 : 2;
        ctx.strokeRect(px, sy - ph + 16, pw, ph);
        ctx.fillStyle = screenUp ? 'rgba(217, 167, 74, 0.58)' : 'rgba(46, 111, 94, 0.45)';
        ctx.beginPath();
        ctx.arc(px + pw / 2, sy - 6 + (i % 2) * 4, 6, Math.PI, 0);
        ctx.fill();
      }
    }

    // Owned decoration: guzheng alcove stand (rosewood & gold when upgraded via Yamen bounty)
    if (hasDecor('guzheng')) {
      const gzUp = isDecorUpgraded('guzheng');
      const gx = cw * 0.72;
      const gy = wallBottom + 18;
      ctx.fillStyle = gzUp ? '#4a1525' : '#5C3422';
      ctx.strokeStyle = gzUp ? '#fff4b8' : '#D9A74A';
      ctx.lineWidth = gzUp ? 2.2 : 1.5;
      ctx.beginPath();
      ctx.roundRect(gx - 28, gy - 8, 56, 14, 4);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = gzUp ? '#fff4b8' : 'rgba(240, 202, 114, 0.8)';
      ctx.lineWidth = 1;
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.moveTo(gx - 22, gy - 4 + i * 2.5);
        ctx.lineTo(gx + 22, gy - 4 + i * 2.5);
        ctx.stroke();
      }
    }

    // Wooden mezzanine balcony & railing
    const railTop = wallBottom - 26;
    const railBottom = wallBottom;
    ctx.fillStyle = '#3B2318';
    ctx.fillRect(0, railBottom - 8, cw, 10);

    // Balusters
    ctx.fillStyle = '#5C3422';
    for (let x = 14; x < cw; x += 26) {
      ctx.fillRect(x, railTop + 4, 5, railBottom - railTop - 10);
    }

    // Gold-rimmed mezzanine handrail
    ctx.fillStyle = '#6e3d26';
    ctx.fillRect(0, railTop, cw, 6);
    ctx.strokeStyle = '#D9A74A';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, railTop);
    ctx.lineTo(cw, railTop);
    ctx.moveTo(0, railBottom + 2);
    ctx.lineTo(cw, railBottom + 2);
    ctx.stroke();

    // Vertical structural pillars
    [0.03, 0.25, 0.75, 0.97].forEach(function (rx) {
      const px = rx * cw;
      ctx.fillStyle = '#4f281a';
      ctx.fillRect(px - 7, 0, 14, wallBottom + 6);
      ctx.fillStyle = '#D9A74A';
      ctx.fillRect(px - 8, wallBottom - 2, 16, 6);
    });

    // Entrance threshold mat (bottom center)
    const matX = ENTRANCE.x * cw;
    const matY = ch - 12;
    ctx.fillStyle = '#5C3422';
    ctx.strokeStyle = '#D9A74A';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(matX - 58, matY - 14, 116, 22, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F6EBD4';
    ctx.font = 'bold 11px "Noto Serif TC", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('迎賓正門', matX, matY + 1);
  }

  function drawStaircase() {
    const xStart = cw * 0.82;
    const xEnd = cw * 0.96;
    const yTop = ch * 0.28;
    const yBot = ch * 0.56;
    const steps = 8;

    ctx.save();
    // Side shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
    ctx.beginPath();
    ctx.moveTo(xStart - 10, yBot + 6);
    ctx.lineTo(xEnd + 6, yBot + 6);
    ctx.lineTo(xEnd + 6, yTop + 16);
    ctx.lineTo(xStart - 10, yTop + 16);
    ctx.closePath();
    ctx.fill();

    for (let i = 0; i < steps; i++) {
      const t = i / steps;
      const sx = xStart + (xEnd - xStart) * t * 0.12;
      const w = (xEnd - xStart) - t * 8;
      const y = yTop + (yBot - yTop) * t;
      const treadH = (yBot - yTop) / steps;

      // Riser
      ctx.fillStyle = '#3B2318';
      ctx.fillRect(sx, y + treadH * 0.45, w, treadH * 0.58);
      // Tread
      ctx.fillStyle = i % 2 === 0 ? '#7A472E' : '#6b3d27';
      ctx.fillRect(sx, y, w, treadH * 0.5);
      ctx.strokeStyle = 'rgba(217, 167, 74, 0.35)';
      ctx.lineWidth = 1;
      ctx.strokeRect(sx, y, w, treadH * 0.5);
    }

    // Sloped wooden handrails
    ctx.strokeStyle = '#D9A74A';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(xStart - 2, yTop - 16);
    ctx.lineTo(xStart + 8, yBot - 16);
    ctx.stroke();

    ctx.strokeStyle = '#4a2617';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(xStart - 2, yTop - 16);
    ctx.lineTo(xStart - 2, yTop + 8);
    ctx.moveTo(xStart + 8, yBot - 16);
    ctx.lineTo(xStart + 8, yBot + 6);
    ctx.stroke();

    const labelCx = (xStart + xEnd) / 2;
    ctx.fillStyle = '#2a160d';
    ctx.strokeStyle = '#D9A74A';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(labelCx - 34, yBot + 6, 68, 18, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F0CA72';
    ctx.font = 'bold 11px "Noto Serif TC", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('雅座樓梯', labelCx, yBot + 19);
    ctx.restore();
  }

  function drawLanterns() {
    const extraLantern = hasDecor('lantern');
    const lanternUp = isDecorUpgraded('lantern');
    const railY = ch * 0.30;
    const count = extraLantern ? 8 : 6;
    for (let i = 1; i <= count; i++) {
      const lx = (cw / (count + 1)) * i;
      const sway = Math.sin(animTime * 1.9 + i * 1.1) * 3;
      const ly = railY - 12;

      // Cord
      ctx.strokeStyle = '#2a160d';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(lx, railY - 28);
      ctx.lineTo(lx + sway * 0.4, ly - 12);
      ctx.stroke();

      // Warm radial glow
      const glowRadius = lanternUp ? 58 : (extraLantern ? 50 : 38);
      const glow = ctx.createRadialGradient(lx + sway, ly + 4, 2, lx + sway, ly + 4, glowRadius);
      glow.addColorStop(0, lanternUp ? 'rgba(255, 232, 140, 0.72)' : 'rgba(255, 196, 92, 0.58)');
      glow.addColorStop(0.5, lanternUp ? 'rgba(240, 180, 62, 0.28)' : 'rgba(220, 82, 42, 0.18)');
      glow.addColorStop(1, 'rgba(220, 82, 42, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(lx + sway, ly + 4, glowRadius, 0, Math.PI * 2);
      ctx.fill();

      // Lantern body
      ctx.fillStyle = lanternUp ? '#d03a2a' : '#B83227';
      ctx.beginPath();
      ctx.ellipse(lx + sway, ly + 4, 12, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = lanternUp ? '#fff4b8' : 'rgba(240, 202, 114, 0.55)';
      ctx.lineWidth = lanternUp ? 1.6 : 1;
      ctx.beginPath();
      ctx.ellipse(lx + sway, ly + 4, 6, 13.5, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Gold caps & swaying tassel
      ctx.fillStyle = lanternUp ? '#fff0a6' : '#D9A74A';
      ctx.fillRect(lx + sway - 5, ly - 11, 10, 4);
      ctx.fillRect(lx + sway - 5, ly + 16, 10, 4);
      ctx.strokeStyle = '#D9A74A';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(lx + sway, ly + 20);
      ctx.lineTo(lx + sway * 1.4, ly + 31);
      ctx.stroke();
    }
  }

  function drawKitchen() {
    const kx = cw * 0.03;
    const ky = ch * 0.36;
    const kw = cw * 0.165;
    const kh = ch * 0.28;
    const cooking = isCookingActive();
    const outOfStock = !hasAnyCookableDish() && !cooking;

    // Base shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
    ctx.fillRect(kx + 4, ky + kh - 6, kw + 8, 12);

    // Brick hearth stove body
    ctx.fillStyle = '#6f5140';
    ctx.fillRect(kx, ky + 12, kw * 0.72, kh - 12);
    ctx.strokeStyle = '#3B2318';
    ctx.lineWidth = 2;
    ctx.strokeRect(kx, ky + 12, kw * 0.72, kh - 12);

    // Stove fire arch
    const fireX = kx + kw * 0.36;
    const fireY = ky + kh - 18;
    ctx.fillStyle = '#24130b';
    ctx.beginPath();
    ctx.arc(fireX, fireY, 13, Math.PI, 0);
    ctx.lineTo(fireX + 13, fireY + 14);
    ctx.lineTo(fireX - 13, fireY + 14);
    ctx.closePath();
    ctx.fill();

    // Flickering ember glow (dimmed out when out of stock)
    if (!outOfStock) {
      const flicker = 0.75 + Math.sin(animTime * 9) * 0.2;
      ctx.fillStyle = cooking
        ? 'rgba(255, 130, 40, ' + flicker + ')'
        : 'rgba(200, 75, 25, 0.65)';
      ctx.beginPath();
      ctx.ellipse(fireX, fireY + 6, 9, cooking ? 10 : 6, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Wooden pass counter on right edge of kitchen
    const cx = kx + kw * 0.72;
    ctx.fillStyle = '#5C3422';
    ctx.fillRect(cx, ky, kw * 0.28, kh);
    ctx.strokeStyle = '#D9A74A';
    ctx.lineWidth = 2;
    ctx.strokeRect(cx, ky, kw * 0.28, kh);

    // Active on-duty kitchen chefs behind stove (up to 6 across 2 rows; idle when out of stock)
    const visibleChefs = state.chefs.filter(function (c) { return c.onDuty !== false; }).slice(0, 6);
    const stoveW = kw * 0.72;
    visibleChefs.forEach(function (chef, idx) {
      const row = Math.floor(idx / 3);
      const col = idx % 3;
      const colsInRow = Math.min(3, visibleChefs.length - row * 3);
      const spacing = colsInRow > 1 ? Math.max(36, Math.min(48, (stoveW - 26) / (colsInRow - 1))) : 0;
      const chefX = kx + stoveW * 0.5 + (col - (colsInRow - 1) / 2) * spacing;
      const chefY = ky + 22 + row * 34;
      const bob = outOfStock ? 0 : (cooking ? Math.sin(animTime * 11 + idx) * 2.5 : Math.sin(animTime * 2.2 + idx) * 1);
      drawChibiSprite(chefX, chefY + bob, '#B83227', '#F6EBD4', '#2a1d17', chef.name, true, 1);
    });

    // Iron wok & bamboo steamers on stove top
    const wokX = kx + kw * 0.36;
    const wokY = ky + 40;
    ctx.fillStyle = '#27272a';
    ctx.beginPath();
    ctx.ellipse(wokX, wokY, 17, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#52525b';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Stacked bamboo steamers
    const stX = kx + kw * 0.36;
    const stY = ky + kh * 0.56;
    for (let i = 0; i < 2; i++) {
      ctx.fillStyle = '#d4a359';
      ctx.strokeStyle = '#7c4d1f';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(stX, stY - i * 8, 13, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Rising steam puffs (suppressed when out of stock)
    if (!outOfStock) {
      steamPuffs.forEach(function (puff, idx) {
        const baseY = idx % 2 === 0 ? wokY - 4 : stY - 12;
        const py = baseY - puff.phase * 46;
        const px = wokX + puff.xOffset * cw + Math.sin(animTime * 2.5 + idx) * 6;
        const alpha = (1 - puff.phase) * (cooking ? 0.45 : 0.28);
        ctx.fillStyle = 'rgba(255, 250, 240, ' + alpha.toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(px, py, puff.size * (0.6 + puff.phase * 0.8), 0, Math.PI * 2);
        ctx.fill();
      });
    }

    // Out-of-stock warning pill
    if (outOfStock) {
      ctx.fillStyle = '#B83227';
      ctx.strokeStyle = '#F6EBD4';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(kx + kw * 0.08, ky + kh + 6, kw * 0.84, 22, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.font = '900 11px "Noto Serif TC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('缺料停炊', kx + kw * 0.5, ky + kh + 21);
    }

    // Ready dishes waiting on pass shelf
    const readyCount = tables.filter(function (t) { return t.status === 'waiting_food' && t.foodReady; }).length;
    for (let i = 0; i < Math.min(readyCount, 4); i++) {
      const px = cx + kw * 0.14;
      const py = ky + 28 + i * 24;
      ctx.fillStyle = '#F6EBD4';
      ctx.strokeStyle = '#2E6F5E';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(px, py, 9, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#c2410c';
      ctx.beginPath();
      ctx.ellipse(px, py - 1, 5, 3, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Kitchen sign label
    ctx.fillStyle = '#2a160d';
    ctx.strokeStyle = '#D9A74A';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(kx + kw * 0.15, ky - 14, kw * 0.70, 20, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F0CA72';
    ctx.font = 'bold 12px "Noto Serif TC", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('後廚灶台', kx + kw * 0.5, ky);
  }

  function drawStool(x, y) {
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath();
    ctx.ellipse(x, y + 6, 12, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4a2617';
    ctx.fillRect(x - 6, y, 12, 6);
    ctx.fillStyle = '#7A472E';
    ctx.strokeStyle = '#C9A462';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(x, y, 11, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  function drawTable(tbl) {
    const x = tbl.x * cw;
    const y = tbl.y * ch;
    const isHovered = tbl.id === hoveredTableId;
    const isSelected = tbl.id === selectedTableId;

    // Draw 3 round wooden stools around table
    drawStool(x - cw * 0.056, y + 6);
    drawStool(x + cw * 0.056, y + 6);
    drawStool(x, y - 24);

    // Selection/Hover highlight ring
    if (isHovered || isSelected) {
      ctx.save();
      ctx.strokeStyle = isSelected ? '#F0CA72' : 'rgba(240, 202, 114, 0.75)';
      ctx.lineWidth = isSelected ? 3.5 : 2.5;
      ctx.beginPath();
      ctx.ellipse(x, y + 8, 49, 27, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Ground shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
    ctx.beginPath();
    ctx.ellipse(x, y + 18, 42, 18, 0, 0, Math.PI * 2);
    ctx.fill();

    // Pedestal
    ctx.fillStyle = '#3B2318';
    ctx.fillRect(x - 10, y + 2, 20, 16);

    // Lacquered tabletop rim
    ctx.fillStyle = '#4a2617';
    ctx.beginPath();
    ctx.ellipse(x, y + 4, 40, 22, 0, 0, Math.PI * 2);
    ctx.fill();

    // Tabletop surface
    const topGrad = ctx.createRadialGradient(x - 10, y - 6, 4, x, y, 42);
    topGrad.addColorStop(0, '#854e33');
    topGrad.addColorStop(1, '#5C3422');
    ctx.fillStyle = topGrad;
    ctx.strokeStyle = '#D9A74A';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(x, y, 40, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Plated dish while eating or paying
    if (tbl.status === 'eating' || tbl.status === 'paying') {
      ctx.fillStyle = '#F6EBD4';
      ctx.strokeStyle = '#2E6F5E';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(x, y - 2, 12, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      const dishColor = tbl.dish && tbl.dish.cat === 'plant'
        ? '#2E6F5E'
        : tbl.dish && tbl.dish.cat === 'spice'
          ? '#ea580c'
          : '#B83227';
      ctx.fillStyle = dishColor;
      ctx.beginPath();
      ctx.ellipse(x, y - 3, 7, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      if (tbl.status === 'eating') {
        const sOff = Math.sin(animTime * 4 + tbl.id) * 2;
        ctx.strokeStyle = 'rgba(255, 250, 240, 0.7)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x - 2, y - 9);
        ctx.quadraticCurveTo(x + sOff, y - 15, x - 1, y - 20);
        ctx.stroke();
      }
    }

    // Crisp table number tag (1桌–8桌)
    ctx.fillStyle = '#F6EBD4';
    ctx.strokeStyle = '#5C3422';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(x - 16, y + 7, 32, 15, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#2A1D17';
    ctx.font = 'bold 10px "Noto Serif TC", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(tbl.id + '桌', x, y + 18);

    // Subtle status badge on active tables
    const pt = tbl.patron;
    const isWaiting = Boolean(pt && (tbl.status === 'seated_waiting_order' || tbl.status === 'waiting_food' || tbl.status === 'no_stock'));
    const pRatio = isWaiting && pt.maxPatience > 0 ? Math.max(0, Math.min(1, pt.patience / pt.maxPatience)) : 1;

    // Compact patience bar under table tag while waiting to be served
    if (isWaiting) {
      const barW = 36;
      const barH = 4;
      const bx = x - barW / 2;
      const by = y + 24;
      ctx.fillStyle = 'rgba(30, 15, 8, 0.7)';
      ctx.fillRect(bx, by, barW, barH);
      ctx.fillStyle = pRatio > 0.5 ? '#22c55e' : pRatio > 0.24 ? '#f59e0b' : '#ef4444';
      ctx.fillRect(bx, by, Math.round(barW * pRatio), barH);
    }

    // Gold VIP badge for picky customers
    if (pt && pt.isPicky && tbl.status !== 'empty') {
      const vx = x + 28;
      const vy = y - 16;
      ctx.fillStyle = '#D9A74A';
      ctx.strokeStyle = '#3B2318';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(vx, vy, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#2A1D17';
      ctx.font = '900 9px "Noto Serif TC", sans-serif';
      ctx.fillText('貴', vx, vy + 3);
    }

    let badgeText = '';
    let badgeBg = '';
    if (isWaiting && pRatio <= 0.24) {
      badgeText = '怒';
      badgeBg = '#991b1b';
    } else if (tbl.status === 'seated_waiting_order') {
      badgeText = '點';
      badgeBg = '#D9A74A';
    } else if (tbl.status === 'no_stock') {
      badgeText = '缺';
      badgeBg = '#B83227';
    } else if (tbl.status === 'waiting_food' && tbl.foodReady) {
      badgeText = '菜';
      badgeBg = '#2E6F5E';
    } else if (tbl.status === 'paying') {
      badgeText = '銀';
      badgeBg = '#B83227';
    }
    if (badgeText) {
      const by = y - 26 + Math.sin(animTime * (badgeText === '怒' ? 10 : 4) + tbl.id) * 2;
      ctx.fillStyle = badgeBg;
      ctx.strokeStyle = '#F6EBD4';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(x, by, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.font = '900 10px "Noto Serif TC", sans-serif';
      ctx.fillText(badgeText, x, by + 3.5);
    }
  }

  function drawChibiSprite(x, y, robeColor, trimColor, hairColor, label, isChefHat, facing) {
    // Ground shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
    ctx.beginPath();
    ctx.ellipse(x, y + 4, 11, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Robe torso
    ctx.fillStyle = robeColor;
    ctx.strokeStyle = '#2A1D17';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x - 11, y + 3);
    ctx.quadraticCurveTo(x - 10, y - 14, x, y - 15);
    ctx.quadraticCurveTo(x + 10, y - 14, x + 11, y + 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Collar trim
    ctx.strokeStyle = trimColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 4, y - 12);
    ctx.lineTo(x + 1 * facing, y - 5);
    ctx.lineTo(x + 4, y - 12);
    ctx.stroke();

    // Head
    ctx.fillStyle = '#fae0b8';
    ctx.strokeStyle = '#5c3e2a';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(x, y - 22, 9.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Hair / Hat
    ctx.fillStyle = hairColor;
    ctx.beginPath();
    ctx.arc(x, y - 24, 9.2, Math.PI, 0);
    ctx.fill();
    if (isChefHat) {
      ctx.fillStyle = '#F6EBD4';
      ctx.strokeStyle = '#C9A462';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(x - 8, y - 34, 16, 8, 3);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillStyle = hairColor;
      ctx.beginPath();
      ctx.arc(x, y - 32, 3.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Eyes
    ctx.fillStyle = '#2A1D17';
    const ex = facing * 1.4;
    ctx.beginPath();
    ctx.arc(x - 3 + ex, y - 21, 1.2, 0, Math.PI * 2);
    ctx.arc(x + 3 + ex, y - 21, 1.2, 0, Math.PI * 2);
    ctx.fill();

    // Name tag
    if (label) {
      ctx.font = 'bold 10px "Noto Serif TC", sans-serif';
      const tw = ctx.measureText(label).width + 8;
      ctx.fillStyle = 'rgba(246, 235, 212, 0.88)';
      ctx.beginPath();
      ctx.roundRect(x - tw / 2, y + 6, tw, 13, 3);
      ctx.fill();
      ctx.fillStyle = '#2A1D17';
      ctx.textAlign = 'center';
      ctx.fillText(label, x, y + 16);
    }
  }

  function drawWaiter(w) {
    const x = w.x * cw;
    const bob = w.moving ? Math.abs(Math.sin(w.bobPhase)) * 3.5 : Math.sin(w.bobPhase) * 0.8;
    const y = w.y * ch - bob;

    drawChibiSprite(x, y, '#2E6F5E', '#D9A74A', '#231815', w.name, false, w.facing);

    // Carried serving tray with dish
    if (w.carryingDish) {
      const tx = x + w.facing * 13;
      const ty = y - 10;
      ctx.fillStyle = '#5C3422';
      ctx.strokeStyle = '#D9A74A';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(tx, ty, 11, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#F6EBD4';
      ctx.beginPath();
      ctx.ellipse(tx, ty - 2, 7.5, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#c2410c';
      ctx.beginPath();
      ctx.arc(tx, ty - 4, 3.2, 0, Math.PI * 2);
      ctx.fill();

      // Tiny steam curl
      ctx.strokeStyle = 'rgba(255, 250, 240, 0.78)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(tx, ty - 8);
      ctx.quadraticCurveTo(tx + 3, ty - 12, tx - 1, ty - 16);
      ctx.stroke();
    }
  }

  function drawPatron(p) {
    const x = p.x * cw;
    const bob = p.state === 'seated' ? 0 : Math.abs(Math.sin(p.bobPhase)) * 3;
    const y = p.y * ch - bob;
    drawChibiSprite(x, y, p.robe, p.trim, p.hair, '', false, p.facing);
    // Gleaming gold ornament on Picky VIP patrons
    if (p.isPicky) {
      ctx.fillStyle = '#F0CA72';
      ctx.strokeStyle = '#3B2318';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x - 5, y - 34);
      ctx.lineTo(x - 3, y - 40);
      ctx.lineTo(x, y - 36);
      ctx.lineTo(x + 3, y - 40);
      ctx.lineTo(x + 5, y - 34);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  function renderScene() {
    if (!ctx) return;
    ctx.clearRect(0, 0, cw, ch);

    drawArchitecture();
    drawStaircase();
    drawLanterns();
    drawKitchen();

    // Y-sorted render pass for active tables, patrons, and waiters
    const renderList = [];
    getActiveTables().forEach(function (t) {
      renderList.push({ y: t.y, kind: 'table', item: t });
    });
    patrons.forEach(function (p) {
      renderList.push({ y: p.y + 0.002, kind: 'patron', item: p });
    });
    waiters.forEach(function (w) {
      renderList.push({ y: w.y + 0.004, kind: 'waiter', item: w });
    });
    renderList.sort(function (a, b) { return a.y - b.y; });

    renderList.forEach(function (entry) {
      if (entry.kind === 'table') drawTable(entry.item);
      else if (entry.kind === 'patron') drawPatron(entry.item);
      else drawWaiter(entry.item);
    });
  }

  // ── Hit-Testing & Floating Parchment Order Slip ──
  function hitTestTable(px, py) {
    const active = getActiveTables();
    for (let i = active.length - 1; i >= 0; i--) {
      const t = active[i];
      const tx = t.x * cw;
      const ty = t.y * ch;
      const dx = (px - tx) / 48;
      const dy = (py - ty) / 30;
      if (dx * dx + dy * dy <= 1) return t;
    }
    return null;
  }

  function positionOrderSlip(tbl) {
    if (!slipEl || !tbl) return;
    const slipW = Math.min(slipEl.offsetWidth || 236, Math.max(160, cw - 20));
    const slipH = slipEl.offsetHeight || 175;
    const gap = cw < 520 ? 16 : 52;
    let left = tbl.x * cw + gap;
    if (left + slipW > cw - 12) left = tbl.x * cw - slipW - gap;
    left = clamp(left, 10, Math.max(10, cw - slipW - 10));
    const top = clamp(tbl.y * ch - slipH * 0.5, 10, Math.max(10, ch - slipH - 10));
    slipEl.style.left = left + 'px';
    slipEl.style.top = top + 'px';
  }

  function closeOrderSlip() {
    selectedTableId = null;
    if (slipEl && slipEl.parentNode) slipEl.parentNode.removeChild(slipEl);
    slipEl = null;
  }

  function renderOrderSlip() {
    if (!slipLayer) return;
    const tbl = selectedTableId !== null ? getTableById(selectedTableId) : null;
    if (!tbl) {
      closeOrderSlip();
      return;
    }

    if (!slipEl) {
      slipEl = document.createElement('div');
      slipEl.className = 'order-slip';
      slipLayer.appendChild(slipEl);
    }

    let statusLabel = '空桌候客';
    let statusClass = 'status-empty';
    let progressHtml = '';
    let actionHtml = '<button type="button" class="btn btn-jade btn-sm" data-action="invite-guest">招呼入座</button>';

    if (tbl.status === 'walking_in') {
      statusLabel = '入座中';
      statusClass = 'status-waiting_order';
      actionHtml = '';
    } else if (tbl.status === 'no_stock') {
      statusLabel = '缺料停炊';
      statusClass = 'status-no_stock';
      actionHtml = '<button type="button" class="btn btn-sm" data-action="open-suppliers">前往採購食材</button>';
    } else if (tbl.status === 'seated_waiting_order') {
      statusLabel = '候客點菜';
      statusClass = 'status-waiting_order';
      actionHtml = '<button type="button" class="btn btn-sm" data-action="nudge-order">催促點菜</button>';
    } else if (tbl.status === 'waiting_food') {
      if (tbl.foodReady) {
        statusLabel = '出菜待送';
        statusClass = 'status-ready';
        progressHtml = '<div class="slip-progress"><div class="slip-progress-fill" style="width:100%"></div></div>';
      } else {
        const pct = tbl.cookDuration > 0 ? Math.min(100, ((tbl.cookDuration - tbl.cookTimer) / tbl.cookDuration) * 100) : 0;
        statusLabel = '後廚烹調中';
        statusClass = 'status-cooking';
        progressHtml = '<div class="slip-progress"><div class="slip-progress-fill cooking" style="width:' + pct.toFixed(0) + '%"></div></div>';
      }
      actionHtml = '<button type="button" class="btn btn-sm" data-action="nudge-order">催促上菜</button>';
    } else if (tbl.status === 'eating') {
      const pct = tbl.eatDuration > 0 ? Math.min(100, ((tbl.eatDuration - tbl.eatTimer) / tbl.eatDuration) * 100) : 0;
      statusLabel = '享用佳餚';
      statusClass = 'status-eating';
      progressHtml = '<div class="slip-progress"><div class="slip-progress-fill" style="width:' + pct.toFixed(0) + '%"></div></div>';
      actionHtml = '';
    } else if (tbl.status === 'paying') {
      statusLabel = '等候結帳';
      statusClass = 'status-paying';
      progressHtml = '<div class="slip-progress"><div class="slip-progress-fill paying" style="width:100%"></div></div>';
      actionHtml = '<button type="button" class="btn btn-jade btn-sm" data-action="collect-bill">立即結帳</button>';
    }

    const assignedWaiter = tbl.assignedWaiterId ? getWaiterById(tbl.assignedWaiterId) : null;
    const waiterText = assignedWaiter
      ? assignedWaiter.name
      : (tbl.takenByWaiterName || '待派跑堂');

    const dishText = tbl.dish
      ? tbl.dish.name + (tbl.dish.cat ? '（' + ING_LABELS[tbl.dish.cat] + '）' : '')
      : '尚未點菜';
    const isPicky = Boolean(tbl.patron && tbl.patron.isPicky);
    const estPrice = tbl.dish ? Math.round(tbl.dish.price * (isPicky ? 1.6 : 1)) : 0;
    const priceText = tbl.dish ? (estPrice + ' 文' + (isPicky ? ' (×1.6)' : '')) : '—';

    let patienceHtml = '';
    if (tbl.patron && (tbl.status === 'seated_waiting_order' || tbl.status === 'waiting_food' || tbl.status === 'no_stock')) {
      const pPct = tbl.patron.maxPatience > 0 ? Math.max(0, Math.min(100, (tbl.patron.patience / tbl.patron.maxPatience) * 100)) : 0;
      const pCls = pPct > 50 ? '' : pPct > 24 ? 'patience-mid' : 'patience-low';
      patienceHtml =
        '<div class="order-slip-row"><span>耐心</span><strong>' + Math.round(pPct) + '%（' + tbl.patron.patience.toFixed(0) + 's）</strong></div>' +
        '<div class="slip-progress"><div class="slip-progress-fill ' + pCls + '" style="width:' + pPct.toFixed(0) + '%"></div></div>';
    }

    let kitchenRoleHtml = '';
    if (tbl.dish && typeof getDishCookSpeedInfo === 'function') {
      const ci = getDishCookSpeedInfo(tbl.dish);
      const dm = typeof getKitchenDeliverySpeedMult === 'function' ? Math.round(getKitchenDeliverySpeedMult(tbl.dish) * 100) : 100;
      const sm = typeof getWaiterServiceStats === 'function' ? getWaiterServiceStats().servePct : 100;
      const roleLabels = ci.requiredRoles.map(function (rk) {
        const meta = KITCHEN_ROLES[rk] || { icon: '👨‍🍳', name: rk };
        const miss = ci.missingRoles.indexOf(rk) !== -1;
        return '<span class="dish-role-tag' + (miss ? ' missing' : '') + '">' + escapeHtml(meta.icon + meta.name) + (miss ? '(缺)' : '') + '</span>';
      }).join(' ');
      kitchenRoleHtml =
        '<div class="order-slip-row"><span>職司</span><strong style="display:flex;flex-wrap:wrap;gap:2px;justify-content:flex-end;">' + roleLabels + '</strong></div>' +
        '<div class="order-slip-row"><span>效率</span><strong>烹調 ' + ci.speedPct + '% · 傳菜 ' + dm + '% · 服務 ' + sm + '%</strong></div>';
    }

    const patronArtSrc = (tbl.patron && window.TeahouseAssets && typeof window.TeahouseAssets.getPatronAvatar === 'function')
      ? window.TeahouseAssets.getPatronAvatar(tbl.patron)
      : null;
    const patronArtHtml = patronArtSrc
      ? '<span class="order-slip-patron-art"><img class="avatar-art-img" src="' + escapeHtml(patronArtSrc) + '" alt="' + escapeHtml(tbl.patron.title) + '" decoding="async" onerror="this.parentElement.style.display=\'none\'" /></span>'
      : '';

    const dishArtSrc = (tbl.dish && window.TeahouseAssets && typeof window.TeahouseAssets.getDishArt === 'function')
      ? window.TeahouseAssets.getDishArt(tbl.dish)
      : null;
    const dishArtHtml = dishArtSrc
      ? '<span class="slip-dish-art"><img class="icon-art-img" src="' + escapeHtml(dishArtSrc) + '" alt="' + escapeHtml(tbl.dish.name) + '" decoding="async" onerror="this.parentElement.style.display=\'none\'" /></span>'
      : '';

    slipEl.innerHTML =
      '<div class="order-slip-head">' +
        '<div class="order-slip-title">第 ' + tbl.id + ' 桌 · 點菜單</div>' +
        '<button type="button" class="order-slip-close" data-action="close-slip" aria-label="關閉點菜單">✕</button>' +
      '</div>' +
      '<div class="order-slip-body">' +
        '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">' +
          '<span class="order-slip-status ' + statusClass + '">' + statusLabel + '</span>' +
          (isPicky ? '<span class="slip-vip-badge">挑剔貴客 · 賞銀×1.6</span>' : '') +
        '</div>' +
        '<div class="order-slip-patron-row">' +
          patronArtHtml +
          '<div class="order-slip-row" style="flex:1;"><span>賓客</span><strong>' + escapeHtml(tbl.patron ? tbl.patron.title : '空席') + '</strong></div>' +
        '</div>' +
        '<div class="order-slip-row"><span>餐點</span><strong style="display:inline-flex;align-items:center;gap:4px;">' + dishArtHtml + escapeHtml(dishText) + '</strong></div>' +
        '<div class="order-slip-row"><span>價銀</span><strong>' + escapeHtml(priceText) + '</strong></div>' +
        '<div class="order-slip-row"><span>跑堂</span><strong>' + escapeHtml(waiterText) + '</strong></div>' +
        kitchenRoleHtml +
        progressHtml +
        patienceHtml +
        (actionHtml ? '<div class="order-slip-actions">' + actionHtml + '</div>' : '') +
        '<div class="order-slip-seal">茶</div>' +
      '</div>';

    positionOrderSlip(tbl);
  }

  function handleSlipAction(e) {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const action = btn.getAttribute('data-action');
    const tbl = selectedTableId !== null ? getTableById(selectedTableId) : null;

    if (action === 'close-slip') {
      closeOrderSlip();
      return;
    }
    if (!tbl) return;

    if (action === 'invite-guest' && tbl.status === 'empty') {
      if (spawnPatron(tbl)) {
        spawnBubble('客官裡面請！', tbl.x, tbl.y - 0.075, 'order');
        renderOrderSlip();
      }
    } else if (action === 'open-suppliers') {
      if (typeof onOpenSuppliersCb === 'function') onOpenSuppliersCb();
    } else if (action === 'nudge-order') {
      if (tbl.status === 'seated_waiting_order') {
        startCookingForTable(tbl, '掌櫃');
      } else if (tbl.status === 'waiting_food') {
        if (!tbl.foodReady) {
          tbl.cookTimer = Math.max(0, tbl.cookTimer - 2.0);
          if (tbl.cookTimer <= 0) tbl.foodReady = true;
        }
        if (tbl.patron && !tbl.patron.calmUsed) {
          tbl.patron.calmUsed = true;
          tbl.patron.patience = Math.min(tbl.patron.maxPatience, tbl.patron.patience + 2.5);
          tbl.patron.warnedAngry = false;
        }
        spawnBubble('客官稍候，馬上就來！', tbl.x, tbl.y - 0.075, 'order');
      }
      renderOrderSlip();
    } else if (action === 'collect-bill' && tbl.status === 'paying') {
      settleTable(tbl, '掌櫃');
    }
  }

  function handleCanvasMove(e) {
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const hit = hitTestTable(e.clientX - rect.left, e.clientY - rect.top);
    hoveredTableId = hit ? hit.id : null;
    canvas.classList.toggle('table-hover', Boolean(hit));
  }

  function handleCanvasClick(e) {
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const hit = hitTestTable(e.clientX - rect.left, e.clientY - rect.top);
    if (hit) {
      selectedTableId = hit.id;
      slipRefreshTimer = 0;
      renderOrderSlip();
    } else {
      closeOrderSlip();
    }
  }

  function resize() {
    if (!canvas || !canvas.parentElement) return;
    const rect = canvas.parentElement.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) return;
    cw = Math.round(rect.width);
    ch = Math.round(rect.height);
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(cw * dpr);
    canvas.height = Math.round(ch * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (selectedTableId !== null) {
      const tbl = getTableById(selectedTableId);
      if (tbl) positionOrderSlip(tbl);
    }
  }

  function isFloorPaused() {
    if (window.TeahouseTransition && typeof window.TeahouseTransition.isActive === 'function' && window.TeahouseTransition.isActive()) return true;
    const startEl = document.getElementById('start-screen');
    if (startEl && startEl.classList.contains('active')) return true;
    const mapEl = document.getElementById('city-map-view');
    if (mapEl && mapEl.classList.contains('active')) return true;
    if (state.battle || (window.TeahouseBattle && typeof window.TeahouseBattle.isActive === 'function' && window.TeahouseBattle.isActive())) return true;
    const modalEl = document.getElementById('modal-backdrop');
    if (modalEl && modalEl.classList.contains('active') && modalEl.getAttribute('data-pause-sim') === '1') return true;
    if (window.TeahouseFarm && ((typeof window.TeahouseFarm.isOpen === 'function' && window.TeahouseFarm.isOpen()) || (typeof window.TeahouseFarm.isSudokuActive === 'function' && window.TeahouseFarm.isSudokuActive()))) return true;
    if (window.TeahouseTetris && typeof window.TeahouseTetris.isActive === 'function' && window.TeahouseTetris.isActive()) return true;
    if (window.TeahouseMinesweeper && typeof window.TeahouseMinesweeper.isActive === 'function' && window.TeahouseMinesweeper.isActive()) return true;
    if (window.TeahousePacman && typeof window.TeahousePacman.isActive === 'function' && window.TeahousePacman.isActive()) return true;
    if (window.TeahouseCasino && typeof window.TeahouseCasino.isActive === 'function' && window.TeahouseCasino.isActive()) return true;
    if (window.TeahouseFishPool && ((typeof window.TeahouseFishPool.isOpen === 'function' && window.TeahouseFishPool.isOpen()) || (typeof window.TeahouseFishPool.isGameActive === 'function' && window.TeahouseFishPool.isGameActive()))) return true;
    if (window.TeahouseFestival && ((typeof window.TeahouseFestival.isOpen === 'function' && window.TeahouseFestival.isOpen()) || (typeof window.TeahouseFestival.isQuizActive === 'function' && window.TeahouseFestival.isQuizActive()))) return true;
    return false;
  }

  function loop(ts) {
    if (!lastTs) lastTs = ts;
    const rawDt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000));
    lastTs = ts;

    const simScale = isFloorPaused() ? 0 : (state.speed === 0 ? 0 : state.speed === 2 ? 2 : 1);
    if (simScale > 0) {
      const simDt = rawDt * simScale;
      updateSimulation(simDt);
      if (typeof onTickCb === 'function') onTickCb(simDt);
    }
    renderScene();

    rafId = window.requestAnimationFrame(loop);
  }

  function init(options) {
    canvas = options.canvas;
    ctx = canvas.getContext('2d');
    bubblesLayer = options.bubblesLayer;
    slipLayer = options.slipLayer;
    onSaleCb = options.onSale || null;
    onHudUpdateCb = options.onHudUpdate || null;
    onTickCb = options.onTick || null;
    onOpenSuppliersCb = options.onOpenSuppliers || null;
    onPenaltyCb = options.onPenalty || null;

    syncStaff();
    resize();
    if (typeof window.ResizeObserver === 'function' && canvas.parentElement) {
      if (stageResizeObserver) stageResizeObserver.disconnect();
      stageResizeObserver = new window.ResizeObserver(function () {
        resize();
      });
      stageResizeObserver.observe(canvas.parentElement);
    }

    canvas.addEventListener('mousemove', handleCanvasMove);
    canvas.addEventListener('click', handleCanvasClick);
    canvas.addEventListener('mouseleave', function () {
      hoveredTableId = null;
      canvas.classList.remove('table-hover');
    });
    if (slipLayer) slipLayer.addEventListener('click', handleSlipAction);

    // Seed initial patrons onto tables always active at F class
    const active = getActiveTables();
    if (active[0]) spawnPatron(active[0]);
    if (active[1]) spawnPatron(active[1]);
    if (active[2]) spawnPatron(active[2]);

    if (typeof onHudUpdateCb === 'function') onHudUpdateCb();
    if (rafId) window.cancelAnimationFrame(rafId);
    lastTs = 0;
    rafId = window.requestAnimationFrame(loop);
  }

  function onClassPromoted() {
    const active = getActiveTables();
    if (selectedTableId !== null) {
      const stillActive = active.some(function (t) { return t.id === selectedTableId; });
      if (!stillActive) closeOrderSlip();
    }
    const newest = active[active.length - 1];
    if (newest && newest.status === 'empty') {
      spawnPatron(newest);
      spawnBubble('新桌開張！', newest.x, newest.y - 0.08, 'order');
    }
  }

  function resetFloor() {
    closeOrderSlip();
    hoveredTableId = null;
    while (bubbles.length) {
      const b = bubbles.pop();
      if (b && b.el && b.el.parentNode) b.el.parentNode.removeChild(b.el);
    }
    if (bubblesLayer) bubblesLayer.innerHTML = '';
    patrons.length = 0;
    waiters.length = 0;
    tables.forEach(function (t) {
      t.status = 'empty';
      t.patron = null;
      t.dish = null;
      t.stockConsumed = false;
      t.noStockTimer = 0;
      t.cookTimer = 0;
      t.cookDuration = 0;
      t.foodReady = false;
      t.eatTimer = 0;
      t.eatDuration = 0;
      t.praised = false;
      t.payWaitTimer = 0;
      t.assignedWaiterId = null;
      t.takenByWaiterName = '';
    });
    syncStaff();
    spawnTimer = 1.1;
    const active = getActiveTables();
    if (active[0]) spawnPatron(active[0]);
    if (active[1]) spawnPatron(active[1]);
    if (active[2]) spawnPatron(active[2]);
  }

  window.TeahouseFloor = {
    init: init,
    resize: resize,
    syncStaff: syncStaff,
    spawnBubble: spawnBubble,
    closeOrderSlip: closeOrderSlip,
    onClassPromoted: onClassPromoted,
    resetFloor: resetFloor,
    isPaused: isFloorPaused
  };
})();
