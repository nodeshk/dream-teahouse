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

  // Diamond courtyard corners (normalized 0..1) — 2:1 corner isometric inn
  const ISO = {
    apex: { x: 0.50, y: 0.14 },
    left: { x: 0.03, y: 0.56 },
    bottom: { x: 0.50, y: 0.97 },
    right: { x: 0.97, y: 0.56 }
  };

  const ENTRANCE = { x: 0.76, y: 0.67 };
  const KITCHEN_PASS = { x: 0.26, y: 0.42 };
  const MAX_BUBBLES = 16;
  const AUTO_SERVE_DELAY = 2.0; // seconds before idle waiters auto-pick a ready dish (hybrid mode)
  const MANUAL_SPEED_BONUS = 1.15;
  const MANUAL_TIP_BONUS = 5;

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
    { x: 0.42, y: 0.48 },
    { x: 0.57, y: 0.50 },
    { x: 0.49, y: 0.65 },
    { x: 0.66, y: 0.64 },
    { x: 0.36, y: 0.64 },
    { x: 0.27, y: 0.52 },
    { x: 0.60, y: 0.77 }
  ];

  const SEAT_OFFSETS = [
    { dx: -0.050, dy: 0.008 },
    { dx: 0.050, dy: 0.008 },
    { dx: -0.026, dy: -0.036 },
    { dx: 0.026, dy: -0.036 }
  ];

  // Diagonal isometric table layout cleanly inside the diamond courtyard
  const TABLE_LAYOUT = [
    { id: 1, x: 0.50, y: 0.35 },
    { id: 2, x: 0.37, y: 0.44 },
    { id: 3, x: 0.63, y: 0.44 },
    { id: 4, x: 0.50, y: 0.53 },
    { id: 5, x: 0.75, y: 0.54 },
    { id: 6, x: 0.29, y: 0.59 },
    { id: 7, x: 0.62, y: 0.62 },
    { id: 8, x: 0.39, y: 0.69 },
    { id: 9, x: 0.52, y: 0.79 },
    { id: 10, x: 0.70, y: 0.72 }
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
  let dockSyncTimer = 0;
  let autoRotateTimer = 0;
  let nextEntityId = 1;
  let nextOrderUid = 1;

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
      patrons: [],
      patron: null, // lead patron alias for compatibility
      orders: [], // [{ uid, tableId, dish, status, cookDuration, cookTimer, readyAge, manualBoost, waiterId }]
      dish: null, // lead dish alias for compatibility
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
      takenByWaiterName: '',
      manualBonusTotal: 0
    };
  });

  const patrons = [];
  const waiters = [];
  const bubbles = [];
  const steamPuffs = [];
  const particles = [];
  let wokSparkTimer = 0;

  for (let i = 0; i < 14; i++) {
    steamPuffs.push({
      xOffset: (i % 3) * 0.018 - 0.018,
      phase: Math.random(),
      speed: 0.34 + Math.random() * 0.25,
      size: 5 + Math.random() * 6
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

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function spawnParticles(rx, ry, kind, count) {
    const MAX_PARTICLES = 48;
    const total = Math.max(1, count || 6);
    for (let i = 0; i < total; i++) {
      if (particles.length >= MAX_PARTICLES) particles.shift();
      const angle = (Math.random() - 0.5) * 1.6;
      const spd = kind === 'spark' ? (0.04 + Math.random() * 0.05) : (0.07 + Math.random() * 0.09);
      particles.push({
        x: rx + (Math.random() - 0.5) * 0.025,
        y: ry + (Math.random() - 0.5) * 0.015,
        vx: Math.sin(angle) * spd * (kind === 'spark' ? 0.55 : 0.9),
        vy: -spd * (kind === 'coin' ? 1.25 : 1.0),
        kind: kind,
        age: 0,
        maxAge: kind === 'spark' ? (0.55 + Math.random() * 0.35) : (0.75 + Math.random() * 0.4),
        size: kind === 'coin' ? (4.5 + Math.random() * 2) : (3 + Math.random() * 2.5)
      });
    }
  }

  function updateParticles(simDt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.age += simDt;
      if (p.age >= p.maxAge) {
        particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * simDt;
      p.y += p.vy * simDt;
      if (p.kind === 'coin') p.vy += 0.16 * simDt;
      else if (p.kind === 'rush') p.vx *= 0.96;
    }
  }

  function drawParticles() {
    if (!particles.length) return;
    particles.forEach(function (p) {
      const px = p.x * cw;
      const py = p.y * ch;
      const alpha = Math.max(0, 1 - (p.age / p.maxAge));
      ctx.save();
      ctx.globalAlpha = alpha;
      if (p.kind === 'coin') {
        ctx.fillStyle = '#facc15';
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(px, py, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fef9c3';
        ctx.fillRect(px - 1.2, py - 1.2, 2.4, 2.4);
      } else if (p.kind === 'rush') {
        ctx.fillStyle = (p.size > 4) ? '#f0ca72' : '#34d399';
        ctx.beginPath();
        ctx.moveTo(px, py - p.size);
        ctx.lineTo(px + p.size * 0.7, py);
        ctx.lineTo(px, py + p.size);
        ctx.lineTo(px - p.size * 0.7, py);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillStyle = '#fb923c';
        ctx.beginPath();
        ctx.arc(px, py, p.size * 0.65, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    });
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

  function findOrderByUid(uid) {
    for (let i = 0; i < tables.length; i++) {
      const tbl = tables[i];
      for (let j = 0; j < tbl.orders.length; j++) {
        if (tbl.orders[j].uid === uid) return { table: tbl, order: tbl.orders[j] };
      }
    }
    return null;
  }

  function isCookingActive() {
    return getActiveTables().some(function (t) {
      return t.orders.some(function (o) { return o.status === 'cooking'; });
    });
  }

  function getDishArtImg(dish) {
    if (!dish || !window.TeahouseAssets || typeof window.TeahouseAssets.getLoadedImage !== 'function') return null;
    const src = window.TeahouseAssets.getDishArt(dish.id || dish);
    return src ? window.TeahouseAssets.getLoadedImage(src) : null;
  }

  function syncTableSummary(tbl) {
    tbl.patron = tbl.patrons.length ? tbl.patrons[0] : null;
    tbl.dish = tbl.orders.length ? tbl.orders[0].dish : null;
    tbl.foodReady = tbl.orders.some(function (o) { return o.status === 'ready'; });
    const cookingOrders = tbl.orders.filter(function (o) { return o.status === 'cooking'; });
    if (cookingOrders.length) {
      let shortest = cookingOrders[0];
      for (let i = 1; i < cookingOrders.length; i++) {
        if (cookingOrders[i].cookTimer < shortest.cookTimer) shortest = cookingOrders[i];
      }
      tbl.cookTimer = shortest.cookTimer;
      tbl.cookDuration = shortest.cookDuration;
    } else {
      tbl.cookTimer = 0;
      tbl.cookDuration = 0;
    }
  }

  // ── Staff Sync ──
  function syncStaff() {
    const source = state.waiters.filter(function (w) { return w && w.onDuty !== false; }).slice(0, 8);
    const nextIds = source.map(function (w) { return w.id; });

    for (let i = waiters.length - 1; i >= 0; i--) {
      if (nextIds.indexOf(waiters[i].id) === -1) {
        const removed = waiters.splice(i, 1)[0];
        clearWaiterTask(removed);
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
          task: null, // { type: 'take_order'|'pickup_food'|'deliver_food'|'collect_bill', tableId, orderUid, manualBoost }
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

  function getPartySizeForRank() {
    const r = state.restClass;
    if (r === 'F' || r === 'E') return Math.random() < 0.55 ? 1 : 2;
    if (r === 'D' || r === 'C') return 1 + Math.floor(Math.random() * 3); // 1–3
    return 1 + Math.floor(Math.random() * 4); // 1–4 for B..SS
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
    const partySize = isPicky ? Math.min(3, getPartySizeForRank()) : getPartySizeForRank();
    const basePatience = isPicky ? (13.0 + Math.random() * 2.5) : (20.0 + Math.random() * 4.0);
    const svcMult = typeof getWaiterServiceStats === 'function' ? getWaiterServiceStats().patienceMult : 1;
    const maxPatience = basePatience * svcMult;

    tbl.patrons = [];
    tbl.orders = [];
    for (let i = 0; i < partySize; i++) {
      const archetype = pool[Math.floor(Math.random() * pool.length)];
      const seatIdx = i % SEAT_OFFSETS.length;
      const seat = SEAT_OFFSETS[seatIdx];
      const p = {
        id: nextEntityId++,
        title: archetype.title,
        robe: archetype.robe,
        trim: archetype.trim,
        hair: archetype.hair,
        isPicky: isPicky && i === 0,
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
        x: ENTRANCE.x + (Math.random() - 0.5) * 0.03 + i * 0.012,
        y: ENTRANCE.y + i * 0.014,
        tx: tbl.x + seat.dx,
        ty: tbl.y + seat.dy,
        speed: isPicky ? (0.165 + Math.random() * 0.025) : (0.145 + Math.random() * 0.025),
        state: 'walking_in',
        facing: (seat.dx < 0) ? 1 : -1,
        bobPhase: Math.random() * Math.PI * 2
      };
      patrons.push(p);
      tbl.patrons.push(p);
    }

    tbl.status = 'walking_in';
    tbl.stockConsumed = false;
    tbl.noStockTimer = 0;
    tbl.eatTimer = 0;
    tbl.eatDuration = 0;
    tbl.praised = false;
    tbl.payWaitTimer = 0;
    tbl.assignedWaiterId = null;
    tbl.takenByWaiterName = '';
    tbl.manualBonusTotal = 0;
    syncTableSummary(tbl);

    if (selectedTableId === tbl.id) renderOrderSlip();
    return true;
  }

  function startCookingForTable(tbl, waiterName) {
    const desiredCount = Math.max(1, tbl.patrons.length || 1);
    const created = [];
    for (let i = 0; i < desiredCount; i++) {
      const dish = pickDishForPatron();
      if (!dish) break;
      consumeDishStock(dish, 1);
      const cookInfo = typeof getDishCookSpeedInfo === 'function' ? getDishCookSpeedInfo(dish) : null;
      const durationMult = cookInfo ? cookInfo.durationMult : (typeof getKitchenCookSpeedMult === 'function' ? getKitchenCookSpeedMult() : 1);
      const dur = Math.max(1.4, (3.8 + Math.random() * 2.0) * durationMult);
      created.push({
        uid: 'ord_' + (nextOrderUid++),
        tableId: tbl.id,
        dish: dish,
        status: 'cooking', // cooking | ready | picking | delivering | served
        cookDuration: dur,
        cookTimer: dur,
        readyAge: 0,
        manualBoost: false,
        waiterId: null
      });
    }

    if (!created.length) {
      tbl.orders = [];
      tbl.stockConsumed = false;
      tbl.status = 'no_stock';
      tbl.noStockTimer = 3.8;
      tbl.assignedWaiterId = null;
      tbl.takenByWaiterName = waiterName || '';
      syncTableSummary(tbl);
      spawnBubble('後廚缺料，無法做菜！', tbl.x, tbl.y - 0.08, '');
      if (selectedTableId === tbl.id) renderOrderSlip();
      return false;
    }

    tbl.orders = created;
    tbl.stockConsumed = true;
    tbl.noStockTimer = 0;
    tbl.status = 'waiting_food';
    tbl.assignedWaiterId = null;
    tbl.takenByWaiterName = waiterName || '';
    syncTableSummary(tbl);

    const summary = created.length === 1
      ? ('客官點了「' + created[0].dish.name + '」！')
      : ('點了 ' + created.length + ' 道菜！');
    spawnBubble(summary, tbl.x, tbl.y - 0.08, 'order');
    if (typeof onHudUpdateCb === 'function') onHudUpdateCb();
    if (selectedTableId === tbl.id) renderOrderSlip();
    return true;
  }

  function releaseTableEmpty(tbl, waiterName) {
    tbl.patrons.forEach(function (p, idx) {
      p.state = 'leaving';
      p.tx = ENTRANCE.x + (Math.random() - 0.5) * 0.03 + idx * 0.01;
      p.ty = ENTRANCE.y + 0.06;
      p.tableId = null;
    });
    waiters.forEach(function (w) {
      if (w.task && w.task.tableId === tbl.id) {
        w.task = null;
        w.carryingDish = null;
      }
    });
    tbl.patrons = [];
    tbl.orders = [];
    tbl.status = 'empty';
    tbl.stockConsumed = false;
    tbl.noStockTimer = 0;
    tbl.eatTimer = 0;
    tbl.eatDuration = 0;
    tbl.praised = false;
    tbl.payWaitTimer = 0;
    tbl.assignedWaiterId = null;
    tbl.takenByWaiterName = waiterName || '';
    tbl.manualBonusTotal = 0;
    syncTableSummary(tbl);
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
      : (p.isPicky ? '算了我找別家去！評分 -' + penalty + '！' : '這店怎麼回事！評分 -' + penalty + '！');
    spawnBubble(bubbleText, tbl.x, tbl.y - 0.08, 'angry');

    const logReason = reason === 'no_stock' ? '後廚缺料無法出菜' : '上菜過慢久候生怒';
    addLog('「' + p.title + '」因' + logReason + '拂袖離去，茶樓評分 -' + penalty + '。');

    if (window.TeahouseAudio && typeof window.TeahouseAudio.playSfx === 'function') {
      window.TeahouseAudio.playSfx('error');
    }
    releaseTableEmpty(tbl, '');
    if (selectedTableId === tbl.id) renderOrderSlip();
    if (typeof onPenaltyCb === 'function') onPenaltyCb();
  }

  function settleTable(tbl, waiterName) {
    if (!tbl || tbl.status !== 'paying') return;

    const orders = tbl.orders || [];
    if (!orders.length) {
      releaseTableEmpty(tbl, waiterName);
      if (selectedTableId === tbl.id) renderOrderSlip();
      return;
    }

    const p = tbl.patron;
    const isPicky = Boolean(p && p.isPicky);
    const payMult = p ? (p.payMult || 1.0) : 1.0;
    const scoreReward = p ? (p.scoreReward || 1) : 1;
    const qualMult = typeof getKitchenQualityMult === 'function' ? getKitchenQualityMult() : 1;

    let earned = 0;
    orders.forEach(function (ord) {
      earned += Math.round(ord.dish.price * payMult * qualMult);
      const liveDish = state.menu.find(function (d) { return d.id === ord.dish.id; });
      if (liveDish) liveDish.sold += 1;
    });

    const avgWaiter = state.waiters.length
      ? state.waiters.reduce(function (a, w) { return a + avgStats(w.stats); }, 0) / state.waiters.length
      : 20;
    const tip = Math.floor(4 + avgWaiter * 0.18 + Math.random() * 6) + (isPicky ? 15 : 0) + (tbl.manualBonusTotal || 0);
    earned += tip;

    state.money += earned;
    state.monthlyRevenue = (Number(state.monthlyRevenue) || 0) + earned;
    state.monthlyDishesSold = (Number(state.monthlyDishesSold) || 0) + orders.length;
    const cap = CLASS_SCORE_CAP[state.restClass] || 100;
    if (state.score < cap) state.score = Math.min(cap, state.score + scoreReward);

    const msg = (isPicky ? '貴客重賞 +' : '感謝奉茶 ') + earned + ' 銅錢' + (tbl.manualBonusTotal ? '（急送+' + tbl.manualBonusTotal + '）' : '');
    spawnBubble(msg, tbl.x, tbl.y - 0.08, 'coin');
    spawnParticles(tbl.x, tbl.y - 0.03, 'coin', 8);
    if (window.TeahouseAudio && typeof window.TeahouseAudio.playSfx === 'function') {
      window.TeahouseAudio.playSfx('coin');
    }

    releaseTableEmpty(tbl, waiterName);
    if (selectedTableId === tbl.id) renderOrderSlip();
    if (typeof onSaleCb === 'function') onSaleCb();
  }

  // ── Hybrid Ready Queue & Manual Dispatch ──
  function getReadyQueue() {
    const list = [];
    getActiveTables().forEach(function (tbl) {
      if (tbl.status !== 'waiting_food') return;
      const pRatio = tbl.patron && tbl.patron.maxPatience > 0 ? tbl.patron.patience / tbl.patron.maxPatience : 1;
      tbl.orders.forEach(function (ord) {
        if (ord.status === 'ready') {
          list.push({
            uid: ord.uid,
            tableId: tbl.id,
            dish: ord.dish,
            readyAge: ord.readyAge || 0,
            manualBoost: Boolean(ord.manualBoost),
            waiterId: ord.waiterId,
            status: ord.status,
            urgency: pRatio
          });
        }
      });
    });
    list.sort(function (a, b) {
      if (a.manualBoost !== b.manualBoost) return a.manualBoost ? -1 : 1;
      if (Math.abs(a.urgency - b.urgency) > 0.15) return a.urgency - b.urgency;
      return b.readyAge - a.readyAge;
    });
    return list;
  }

  function dispatchReadyDish(uid) {
    const found = findOrderByUid(uid);
    if (!found) return { ok: false, reason: 'not_found' };
    const tbl = found.table;
    const ord = found.order;
    if (tbl.status !== 'waiting_food' || ord.status !== 'ready') {
      return { ok: false, reason: 'not_ready' };
    }

    // Prefer nearest idle waiter; otherwise nearest waiter not carrying food
    let bestWaiter = null;
    let bestScore = Infinity;
    waiters.forEach(function (w) {
      if (w.carryingDish) return;
      const dPass = Math.hypot(w.x - KITCHEN_PASS.x, w.y - KITCHEN_PASS.y);
      const isIdle = !w.task;
      const score = isIdle ? dPass : (dPass + 0.65);
      if (score < bestScore) {
        bestScore = score;
        bestWaiter = w;
      }
    });

    if (!bestWaiter) {
      // Mark for priority pickup as soon as a waiter frees up
      ord.manualBoost = true;
      spawnBubble('急送「' + ord.dish.name + '」！', KITCHEN_PASS.x, KITCHEN_PASS.y - 0.08, 'order');
      if (window.TeahouseAudio && typeof window.TeahouseAudio.playSfx === 'function') {
        window.TeahouseAudio.playSfx('rush');
      }
      if (typeof onHudUpdateCb === 'function') onHudUpdateCb();
      return { ok: true, waiterName: '排隊急送', queued: true };
    }

    // Release any previous non-carrying task cleanly
    if (bestWaiter.task) {
      clearWaiterTask(bestWaiter);
    }

    ord.manualBoost = true;
    ord.status = 'picking';
    ord.waiterId = bestWaiter.id;
    bestWaiter.task = {
      type: 'pickup_food',
      tableId: tbl.id,
      orderUid: ord.uid,
      manualBoost: true
    };
    bestWaiter.idlePause = 0;
    syncTableSummary(tbl);
    spawnBubble(bestWaiter.name + ' 急送「' + ord.dish.name + '」！', tbl.x, tbl.y - 0.08, 'order');
    spawnParticles(tbl.x, tbl.y - 0.03, 'rush', 6);
    if (window.TeahouseAudio && typeof window.TeahouseAudio.playSfx === 'function') {
      window.TeahouseAudio.playSfx('rush');
    }
    if (selectedTableId === tbl.id) renderOrderSlip();
    if (typeof onHudUpdateCb === 'function') onHudUpdateCb();
    return { ok: true, waiterName: bestWaiter.name };
  }

  function getStaffActivityMap() {
    const map = {};
    const cookingOrders = [];
    getActiveTables().forEach(function (t) {
      t.orders.forEach(function (o) {
        if (o.status === 'cooking') cookingOrders.push(o);
      });
    });

    const onDutyChefs = state.chefs.filter(function (c) { return c.onDuty !== false; });
    onDutyChefs.forEach(function (c, idx) {
      if (cookingOrders.length) {
        const ord = cookingOrders[idx % cookingOrders.length];
        map[c.id] = { kind: 'cooking', dish: ord.dish, tableId: ord.tableId, label: '烹煮 ' + ord.dish.name };
      } else {
        map[c.id] = { kind: 'idle', dish: null, tableId: null, label: '後廚候單' };
      }
    });
    state.chefs.forEach(function (c) {
      if (c.onDuty === false) map[c.id] = { kind: 'rest', dish: null, tableId: null, label: '歇房休息中' };
    });

    state.waiters.forEach(function (w) {
      if (w.onDuty === false) {
        map[w.id] = { kind: 'rest', dish: null, tableId: null, label: '歇房休息中' };
        return;
      }
      const live = getWaiterById(w.id);
      if (!live || !live.task) {
        map[w.id] = { kind: 'idle', dish: null, tableId: null, label: '前廳巡視' };
        return;
      }
      if (live.task.type === 'deliver_food' || live.carryingDish) {
        const d = live.carryingDish || (findOrderByUid(live.task.orderUid) || {}).order && findOrderByUid(live.task.orderUid).order.dish;
        map[w.id] = { kind: 'carrying', dish: d || null, tableId: live.task.tableId, label: d ? ('送往 ' + live.task.tableId + '桌 · ' + d.name) : ('送往 ' + live.task.tableId + '桌') };
      } else if (live.task.type === 'pickup_food') {
        const fo = findOrderByUid(live.task.orderUid);
        const d = fo ? fo.order.dish : null;
        map[w.id] = { kind: 'pickup', dish: d, tableId: live.task.tableId, label: '領取 ' + (d ? d.name : '佳餚') };
      } else if (live.task.type === 'take_order') {
        map[w.id] = { kind: 'order', dish: null, tableId: live.task.tableId, label: live.task.tableId + '桌 點菜' };
      } else if (live.task.type === 'collect_bill') {
        map[w.id] = { kind: 'bill', dish: null, tableId: live.task.tableId, label: live.task.tableId + '桌 結帳' };
      } else {
        map[w.id] = { kind: 'idle', dish: null, tableId: null, label: '前廳巡視' };
      }
    });
    return map;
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
          const tbl = getTableById(p.tableId);
          if (tbl) {
            p.facing = (p.x <= tbl.x) ? 1 : -1;
            if (tbl.status === 'walking_in') {
              tbl.status = 'seated_waiting_order';
              spawnBubble(Math.random() < 0.5 ? '小二，點菜！' : '來壺好茶！', tbl.x, tbl.y - 0.08, '');
              if (selectedTableId === tbl.id) renderOrderSlip();
            }
          }
        }
      } else if (p.state === 'leaving') {
        p.bobPhase += simDt * 10;
        if (moveToward(p, p.tx, p.ty, p.speed * 1.12, simDt)) {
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
          spawnBubble(pt.isPicky ? '本座趕時間，快點上菜！' : '小二，我的菜好了沒？', tbl.x, tbl.y - 0.08, '');
        }
        if (ratio <= 0.24 && !pt.warnedAngry) {
          pt.warnedAngry = true;
          spawnBubble('這店怎麼回事！快點！', tbl.x, tbl.y - 0.08, 'angry');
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
      } else if (tbl.status === 'waiting_food') {
        const cookRate = 0.85 + avgChef * 0.014;
        let changed = false;
        tbl.orders.forEach(function (ord) {
          if (ord.status === 'cooking') {
            ord.cookTimer = Math.max(0, ord.cookTimer - simDt * cookRate);
            if (ord.cookTimer <= 0) {
              ord.status = 'ready';
              ord.readyAge = 0;
              changed = true;
            }
          } else if (ord.status === 'ready') {
            ord.readyAge = (ord.readyAge || 0) + simDt;
          } else if ((ord.status === 'picking' || ord.status === 'delivering') && (!ord.waiterId || !getWaiterById(ord.waiterId))) {
            ord.status = 'ready';
            ord.waiterId = null;
            changed = true;
          }
        });
        syncTableSummary(tbl);
        if (changed) {
          if (selectedTableId === tbl.id) renderOrderSlip();
          if (typeof onHudUpdateCb === 'function') onHudUpdateCb();
        }
      } else if (tbl.status === 'eating') {
        tbl.eatTimer = Math.max(0, tbl.eatTimer - simDt);
        if (!tbl.praised && tbl.eatTimer <= tbl.eatDuration * 0.55) {
          tbl.praised = true;
          const praiseLines = ['真美味！', '手藝絕了！', '好茶好菜！'];
          spawnBubble(praiseLines[Math.floor(Math.random() * praiseLines.length)], tbl.x, tbl.y - 0.08, '');
        }
        if (tbl.eatTimer <= 0) {
          tbl.status = 'paying';
          tbl.payWaitTimer = 0;
          tbl.assignedWaiterId = null;
          spawnBubble('結帳！', tbl.x, tbl.y - 0.08, '');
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

  function findNextTaskForWaiter(w) {
    const active = getActiveTables();
    const role = w.waiterRole || 'serve';

    // Hybrid ready foods: manualBoost OR impatient (<45%) OR waited >= AUTO_SERVE_DELAY
    const readyCandidates = [];
    active.forEach(function (t) {
      if (t.status !== 'waiting_food') return;
      const pRatio = t.patron && t.patron.maxPatience > 0 ? t.patron.patience / t.patron.maxPatience : 1;
      t.orders.forEach(function (ord) {
        if (ord.status !== 'ready') return;
        const eligible = ord.manualBoost || pRatio < 0.45 || (ord.readyAge || 0) >= AUTO_SERVE_DELAY;
        if (eligible) {
          readyCandidates.push({ table: t, order: ord, pRatio: pRatio });
        }
      });
    });
    readyCandidates.sort(function (a, b) {
      if (a.order.manualBoost !== b.order.manualBoost) return a.order.manualBoost ? -1 : 1;
      return a.pRatio - b.pRatio;
    });

    const waitingOrders = active.filter(function (t) {
      return t.status === 'seated_waiting_order' && !t.assignedWaiterId;
    }).sort(function (a, b) {
      return (a.patron ? a.patron.patience : 999) - (b.patron ? b.patron.patience : 999);
    });

    const payingTables = active.filter(function (t) {
      return t.status === 'paying' && !t.assignedWaiterId;
    });

    function assignTable(tbl, type) {
      tbl.assignedWaiterId = w.id;
      return { type: type, tableId: tbl.id, orderUid: null, manualBoost: false };
    }

    function assignOrder(cand) {
      cand.order.status = 'picking';
      cand.order.waiterId = w.id;
      return { type: 'pickup_food', tableId: cand.table.id, orderUid: cand.order.uid, manualBoost: Boolean(cand.order.manualBoost) };
    }

    if (role === 'cashier') {
      if (payingTables.length) return assignTable(payingTables[0], 'collect_bill');
      if (readyCandidates.length) return assignOrder(readyCandidates[0]);
      if (waitingOrders.length) return assignTable(waitingOrders[0], 'take_order');
      return null;
    }

    if (role === 'greet' || role === 'tea') {
      const urgent = readyCandidates.find(function (c) { return c.order.manualBoost || c.pRatio < 0.45; });
      if (urgent) return assignOrder(urgent);
      if (waitingOrders.length) return assignTable(waitingOrders[0], 'take_order');
      if (readyCandidates.length) return assignOrder(readyCandidates[0]);
      if (payingTables.length) return assignTable(payingTables[0], 'collect_bill');
      return null;
    }

    if (readyCandidates.length) return assignOrder(readyCandidates[0]);
    if (waitingOrders.length) return assignTable(waitingOrders[0], 'take_order');
    if (payingTables.length) return assignTable(payingTables[0], 'collect_bill');
    return null;
  }

  function clearWaiterTask(w) {
    if (w.task) {
      if (w.task.orderUid) {
        const found = findOrderByUid(w.task.orderUid);
        if (found && (found.order.status === 'picking' || found.order.status === 'delivering') && found.order.waiterId === w.id) {
          found.order.status = 'ready';
          found.order.waiterId = null;
          syncTableSummary(found.table);
        }
      }
      if (w.task.tableId) {
        const tbl = getTableById(w.task.tableId);
        if (tbl && tbl.assignedWaiterId === w.id) tbl.assignedWaiterId = null;
      }
    }
    w.task = null;
    w.carryingDish = null;
  }

  function getTableServicePos(tbl) {
    const side = (tbl.patron && tbl.patron.x > tbl.x) ? -0.048 : 0.048;
    return {
      x: clamp(tbl.x + side, 0.22, 0.84),
      y: clamp(tbl.y + 0.048, 0.30, 0.89)
    };
  }

  function updateWaiters(simDt) {
    const svc = typeof getWaiterServiceStats === 'function' ? getWaiterServiceStats() : null;
    const orderMult = svc ? svc.orderSpeedMult : 1;
    const serveMult = svc ? svc.serveSpeedMult : 1;
    const billMult = svc ? svc.billSpeedMult : 1;

    waiters.forEach(function (w) {
      const fatigueMult = typeof getStaffStaminaFactor === 'function' ? getStaffStaminaFactor(w.ref) : 1;
      const moveSpeed = (0.14 + (w.spd || 28) * 0.0022) * fatigueMult;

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
          const fo = w.task.orderUid ? findOrderByUid(w.task.orderUid) : null;
          if (!fo || tbl.status !== 'waiting_food' || (fo.order.status !== 'picking' && fo.order.status !== 'ready')) {
            clearWaiterTask(w);
            return;
          }
          const ord = fo.order;
          w.tx = KITCHEN_PASS.x;
          w.ty = KITCHEN_PASS.y;
          w.moving = true;
          w.bobPhase += simDt * 12;
          const boost = (w.task.manualBoost || ord.manualBoost) ? MANUAL_SPEED_BONUS : 1;
          const pickDelivMult = typeof getKitchenDeliverySpeedMult === 'function' ? getKitchenDeliverySpeedMult(ord.dish) : 1;
          if (moveToward(w, w.tx, w.ty, moveSpeed * pickDelivMult * serveMult * boost, simDt)) {
            w.carryingDish = ord.dish;
            ord.status = 'delivering';
            w.task.type = 'deliver_food';
            syncTableSummary(tbl);
            if (selectedTableId === tbl.id) renderOrderSlip();
            if (typeof onHudUpdateCb === 'function') onHudUpdateCb();
          }
        } else if (w.task.type === 'deliver_food') {
          const fo = w.task.orderUid ? findOrderByUid(w.task.orderUid) : null;
          if (!fo || tbl.status !== 'waiting_food') {
            clearWaiterTask(w);
            return;
          }
          const ord = fo.order;
          const svcPos = getTableServicePos(tbl);
          w.tx = svcPos.x;
          w.ty = svcPos.y;
          w.moving = true;
          w.bobPhase += simDt * 12;
          const boost = (w.task.manualBoost || ord.manualBoost) ? MANUAL_SPEED_BONUS : 1;
          const dropDelivMult = typeof getKitchenDeliverySpeedMult === 'function' ? getKitchenDeliverySpeedMult(ord.dish) : 1;
          if (moveToward(w, w.tx, w.ty, moveSpeed * dropDelivMult * serveMult * boost, simDt)) {
            const dishName = ord.dish.name || '招牌菜';
            ord.status = 'served';
            ord.waiterId = null;
            if (ord.manualBoost) {
              tbl.manualBonusTotal = (tbl.manualBonusTotal || 0) + MANUAL_TIP_BONUS;
            }
            w.task = null;
            w.carryingDish = null;
            tbl.takenByWaiterName = w.name;

            const allServed = tbl.orders.every(function (o) { return o.status === 'served'; });
            if (allServed) {
              tbl.status = 'eating';
              tbl.eatDuration = 6.2 + Math.random() * 2.5;
              tbl.eatTimer = tbl.eatDuration;
              tbl.praised = false;
              tbl.assignedWaiterId = null;
              spawnBubble(ord.manualBoost ? ('急送「' + dishName + '」上齊囉！') : (dishName + ' 來囉！'), tbl.x, tbl.y - 0.08, 'order');
            } else {
              spawnBubble(dishName + ' 先行奉上！', tbl.x, tbl.y - 0.08, 'order');
            }
            syncTableSummary(tbl);
            if (selectedTableId === tbl.id) renderOrderSlip();
            if (typeof onHudUpdateCb === 'function') onHudUpdateCb();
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

    // Pairwise separation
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
          a.x = clamp(a.x - sx * push, 0.22, 0.84);
          b.x = clamp(b.x + sx * push, 0.22, 0.84);
          a.y = clamp(a.y - sy * push * 0.6, 0.30, 0.89);
          b.y = clamp(b.y + sy * push * 0.6, 0.30, 0.89);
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
      const cookingCount = getActiveTables().reduce(function (sum, t) {
        return sum + t.orders.filter(function (o) { return o.status === 'cooking'; }).length;
      }, 0);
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

    dockSyncTimer += simDt;
    if (dockSyncTimer >= 0.45 && typeof onHudUpdateCb === 'function') {
      dockSyncTimer = 0;
      if (getReadyQueue().length > 0) onHudUpdateCb();
    }

    updateParticles(simDt);
    if (isCookingActive()) {
      wokSparkTimer += simDt;
      if (wokSparkTimer >= 0.35) {
        wokSparkTimer = 0;
        spawnParticles(0.19, 0.30, 'spark', 2);
      }
    } else {
      wokSparkTimer = 0;
    }

    if (selectedTableId !== null) {
      slipRefreshTimer += simDt;
      if (slipRefreshTimer >= 0.25) {
        slipRefreshTimer = 0;
        renderOrderSlip();
      }
    }
  }

  // ── Isometric Architecture Rendering ──
  function drawCornerWallPanel(x1, y1, x2, y2, wallH, isLeft) {
    // Wall face polygon going upward from floor edge
    const g = ctx.createLinearGradient(x1, y1 - wallH, x2, y2);
    if (isLeft) {
      g.addColorStop(0, '#3a1d11');
      g.addColorStop(0.55, '#5b2e1b');
      g.addColorStop(1, '#3d1f12');
    } else {
      g.addColorStop(0, '#4f2716');
      g.addColorStop(0.55, '#3b1c10');
      g.addColorStop(1, '#2a130b');
    }
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.lineTo(x2, y2 - wallH);
    ctx.lineTo(x1, y1 - wallH);
    ctx.closePath();
    ctx.fill();

    // Baseboard trim
    ctx.strokeStyle = '#d9a74a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    // 2nd floor mezzanine beam
    const railOff = wallH * 0.48;
    ctx.strokeStyle = '#25120a';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x1, y1 - railOff);
    ctx.lineTo(x2, y2 - railOff);
    ctx.stroke();

    ctx.strokeStyle = '#c8923a';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x1, y1 - railOff - 10);
    ctx.lineTo(x2, y2 - railOff - 10);
    ctx.moveTo(x1, y1 - railOff + 3);
    ctx.lineTo(x2, y2 - railOff + 3);
    ctx.stroke();

    // Balusters along mezzanine railing
    ctx.strokeStyle = '#6f3b21';
    ctx.lineWidth = 2;
    const balCount = 16;
    for (let i = 1; i < balCount; i++) {
      const t = i / balCount;
      const bx = lerp(x1, x2, t);
      const by = lerp(y1, y2, t);
      ctx.beginPath();
      ctx.moveTo(bx, by - railOff + 2);
      ctx.lineTo(bx, by - railOff - 10);
      ctx.stroke();
    }

    // Diagonal lattice windows (upper + lower stories)
    [0.24, 0.50, 0.76].forEach(function (t, idx) {
      const wx = lerp(x1, x2, t);
      const wy = lerp(y1, y2, t);
      const wSpan = 0.068;
      const xa = lerp(x1, x2, t - wSpan);
      const ya = lerp(y1, y2, t - wSpan);
      const xb = lerp(x1, x2, t + wSpan);
      const yb = lerp(y1, y2, t + wSpan);
      const wh = wallH * 0.28;
      const botOff = wallH * 0.62;
      ctx.fillStyle = idx === 1 ? '#ffe49e' : '#efc070';
      ctx.beginPath();
      ctx.moveTo(xa, ya - botOff);
      ctx.lineTo(xb, yb - botOff);
      ctx.lineTo(xb, yb - botOff - wh);
      ctx.lineTo(xa, ya - botOff - wh);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#3b1e12';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Cross lattice bars
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(wx, wy - botOff);
      ctx.lineTo(wx, wy - botOff - wh);
      ctx.moveTo(xa, ya - botOff - wh * 0.5);
      ctx.lineTo(xb, yb - botOff - wh * 0.5);
      ctx.stroke();

      // Festive indigo-crimson bunting drape beneath mezzanine
      const drapeCol = idx % 2 === 0 ? '#273a6b' : '#8d2228';
      ctx.fillStyle = drapeCol;
      ctx.beginPath();
      ctx.moveTo(xa, ya - railOff + 4);
      ctx.lineTo(xb, yb - railOff + 4);
      ctx.lineTo(xb, yb - railOff + 22);
      ctx.lineTo(wx, wy - railOff + 14);
      ctx.lineTo(xa, ya - railOff + 22);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(240, 202, 114, 0.75)';
      ctx.lineWidth = 1;
      ctx.stroke();
    });

    // Timber pillars
    [0.0, 0.35, 0.68, 1.0].forEach(function (t) {
      const px = lerp(x1, x2, t);
      const py = lerp(y1, y2, t);
      ctx.fillStyle = '#472113';
      ctx.fillRect(px - 5, py - wallH, 10, wallH + 2);
      ctx.fillStyle = '#d9a74a';
      ctx.fillRect(px - 6, py - 4, 12, 4);
    });
  }

  // Curated hanging red palace lantern coordinates extracted from assets/scenes/inn_floor_lights.json
  const PLATE_LANTERN_LIGHTS = [
    { u: 0.0163, v: 0.2454 },
    { u: 0.1264, v: 0.3718 },
    { u: 0.1774, v: 0.1544 },
    { u: 0.2594, v: 0.2928 },
    { u: 0.3296, v: 0.0670 },
    { u: 0.3936, v: 0.2055 },
    { u: 0.6436, v: 0.0703 },
    { u: 0.7193, v: 0.2979 },
    { u: 0.8021, v: 0.1644 },
    { u: 0.8656, v: 0.4003 },
    { u: 0.8851, v: 0.2190 }
  ];

  function getLoadedPlate() {
    if (!window.TeahouseAssets || typeof window.TeahouseAssets.getLoadedImage !== 'function' || typeof window.TeahouseAssets.getSceneArt !== 'function') {
      return null;
    }
    return window.TeahouseAssets.getLoadedImage(window.TeahouseAssets.getSceneArt('inn_floor_plate'));
  }

  function getFloorScale() {
    return clamp(Math.min(cw / 960, ch / 520), 0.54, 1.08);
  }

  function getPatronSpriteKey(p) {
    if (!p) return 'patron_scholar';
    if (p.isPicky) return 'patron_vip';
    const t = p.title || '';
    if (t === '行商掌櫃') return 'patron_merchant';
    if (t === '江湖俠客' || t === '女俠') return 'patron_hero';
    if (t === '大家閨秀') return 'patron_lady';
    if (t === '說書先生' || t === '茶客老翁') return 'patron_elder';
    return 'patron_scholar';
  }

  function drawFloorChibi(spriteKey, x, y, size, facing, label) {
    if (!window.TeahouseAssets || typeof window.TeahouseAssets.getLoadedImage !== 'function' || typeof window.TeahouseAssets.getFloorSpriteArt !== 'function') {
      return false;
    }
    const img = window.TeahouseAssets.getLoadedImage(window.TeahouseAssets.getFloorSpriteArt(spriteKey));
    if (!img) return false;

    ctx.fillStyle = 'rgba(0, 0, 0, 0.26)';
    ctx.beginPath();
    ctx.ellipse(x, y + 4, Math.max(10, size * 0.25), Math.max(4, size * 0.10), 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(x, y + 6);
    if (facing < 0) ctx.scale(-1, 1);
    ctx.drawImage(img, -size * 0.5, -size, size, size);
    ctx.restore();

    if (label) {
      ctx.font = 'bold 9.5px "Noto Serif TC", sans-serif';
      const tw = ctx.measureText(label).width + 7;
      ctx.fillStyle = 'rgba(246, 235, 212, 0.92)';
      ctx.strokeStyle = 'rgba(92, 52, 34, 0.45)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.roundRect(x - tw / 2, y + 6, tw, 12.5, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#2a1d17';
      ctx.textAlign = 'center';
      ctx.fillText(label, x, y + 15.5);
    }
    return true;
  }

  function drawArchitecture() {
    const plateImg = getLoadedPlate();
    const ax = ISO.apex.x * cw;
    const ay = ISO.apex.y * ch;
    const lx = ISO.left.x * cw;
    const ly = ISO.left.y * ch;
    const bx = ISO.bottom.x * cw;
    const by = ISO.bottom.y * ch;
    const rx = ISO.right.x * cw;
    const ry = ISO.right.y * ch;
    const wallH = Math.max(82, ch * 0.25);

    if (plateImg) {
      ctx.drawImage(plateImg, 0, 0, cw, ch);
    } else {
      // Rich dark lacquer exterior surround (procedural fallback while loading)
      const bgGrad = ctx.createRadialGradient(cw * 0.5, ch * 0.5, cw * 0.15, cw * 0.5, ch * 0.5, cw * 0.72);
      bgGrad.addColorStop(0, '#361d12');
      bgGrad.addColorStop(1, '#1a0c07');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, cw, ch);

      // Upper V-shaped 2-story timber balcony walls
      drawCornerWallPanel(lx, ly, ax, ay, wallH, true);
      drawCornerWallPanel(ax, ay, rx, ry, wallH, false);

      // Beveled diamond courtyard stone slab
      ctx.save();
      ctx.fillStyle = '#5c3c28';
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(bx, by + 10);
      ctx.lineTo(rx, ry);
      ctx.lineTo(bx, by);
      ctx.closePath();
      ctx.fill();

      // Main stone floor polygon
      const floorGrad = ctx.createLinearGradient(0, ay, 0, by);
      floorGrad.addColorStop(0, '#dfd4c2');
      floorGrad.addColorStop(0.5, '#cfc3ae');
      floorGrad.addColorStop(1, '#b8a890');
      ctx.fillStyle = floorGrad;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(rx, ry);
      ctx.lineTo(bx, by);
      ctx.lineTo(lx, ly);
      ctx.closePath();
      ctx.fill();

      // Clip to diamond for clean alternating isometric flagstones
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(rx, ry);
      ctx.lineTo(bx, by);
      ctx.lineTo(lx, ly);
      ctx.closePath();
      ctx.clip();

      const tileW = 64;
      const tileH = 32;
      const rows = Math.ceil((by - ay) / (tileH / 2)) + 2;
      const cols = Math.ceil(cw / tileW) + 2;
      for (let r = 0; r < rows; r++) {
        const cy = ay + r * (tileH / 2);
        const offsetX = (r % 2 === 0) ? 0 : tileW / 2;
        for (let c = -1; c < cols; c++) {
          const cx = c * tileW + offsetX;
          const shade = (r + c) % 3 === 0
            ? 'rgba(255, 250, 238, 0.24)'
            : (r + c) % 2 === 0
              ? 'rgba(92, 60, 38, 0.055)'
              : 'rgba(139, 114, 88, 0.09)';
          ctx.fillStyle = shade;
          ctx.beginPath();
          ctx.moveTo(cx, cy - tileH / 2);
          ctx.lineTo(cx + tileW / 2, cy);
          ctx.lineTo(cx, cy + tileH / 2);
          ctx.lineTo(cx - tileW / 2, cy);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = 'rgba(59, 35, 24, 0.10)';
          ctx.lineWidth = 0.85;
          ctx.stroke();
        }
      }

      // Soft cast shadows from upper V-walls onto stone floor
      ctx.strokeStyle = 'rgba(30, 14, 7, 0.26)';
      ctx.lineWidth = 18;
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(ax, ay);
      ctx.lineTo(rx, ry);
      ctx.stroke();

      // Bottom-left indigo ornate carpet for Cashier Counter (帳房)
      ctx.fillStyle = '#253564';
      ctx.strokeStyle = '#d9a74a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cw * 0.16, ch * 0.64);
      ctx.lineTo(cw * 0.26, ch * 0.55);
      ctx.lineTo(cw * 0.34, ch * 0.63);
      ctx.lineTo(cw * 0.24, ch * 0.72);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = 'rgba(240, 202, 114, 0.45)';
      ctx.lineWidth = 1;
      ctx.strokeRect(cw * 0.24, ch * 0.63, 1, 1);

      // Bottom-right crimson-jade welcome carpet at Entrance (迎賓正門)
      const exFb = ENTRANCE.x * cw;
      const eyFb = ENTRANCE.y * ch;
      ctx.fillStyle = '#7c2020';
      ctx.strokeStyle = '#e5be68';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(exFb - 42, eyFb - 8);
      ctx.lineTo(exFb + 6, eyFb - 42);
      ctx.lineTo(exFb + 42, eyFb - 10);
      ctx.lineTo(exFb - 6, eyFb + 24);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.restore();

      // Outer courtyard bevel outline
      ctx.strokeStyle = '#8b5e34';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(rx, ry);
      ctx.lineTo(bx, by);
      ctx.lineTo(lx, ly);
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    }

    // Centered antique-gold signboard mounted over the apex corner
    const hasImperialPlaque = Boolean(state.wantedBoard && state.wantedBoard.imperialPlaque);
    const signW = Math.min(188, Math.max(120, cw * 0.34));
    const signH = cw < 520 ? 30 : 38;
    const signX = ax - signW / 2;
    const signY = plateImg ? Math.max(6, ch * 0.025) : Math.max(8, ay - wallH * 0.62);
    if (hasImperialPlaque) {
      const plaqueGlow = ctx.createRadialGradient(ax, signY + signH / 2, 10, ax, signY + signH / 2, signW * 0.72);
      plaqueGlow.addColorStop(0, 'rgba(255, 232, 140, 0.48)');
      plaqueGlow.addColorStop(1, 'rgba(217, 167, 74, 0)');
      ctx.fillStyle = plaqueGlow;
      ctx.fillRect(signX - 30, signY - 16, signW + 60, signH + 32);
    }
    ctx.fillStyle = hasImperialPlaque ? '#3d1510' : '#26120a';
    ctx.strokeStyle = hasImperialPlaque ? '#fff4b8' : '#d9a74a';
    ctx.lineWidth = hasImperialPlaque ? 3 : 2.5;
    ctx.beginPath();
    ctx.roundRect(signX, signY, signW, signH, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = hasImperialPlaque ? '#fff8d6' : '#f0ca72';
    ctx.font = '900 ' + (cw < 520 ? 13 : 17) + 'px "Noto Serif TC", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(hasImperialPlaque ? '★ ' + state.restaurantName + ' ★' : state.restaurantName, ax, signY + signH / 2 + 1);
    ctx.textBaseline = 'alphabetic';

    if (hasImperialPlaque && window.TeahouseAssets && typeof window.TeahouseAssets.getLoadedImage === 'function') {
      const plaqueImg = window.TeahouseAssets.getLoadedImage(window.TeahouseAssets.getDecorArt('plaque', true));
      if (plaqueImg) {
        ctx.save();
        const shimmer = 0.32 + 0.14 * Math.sin(animTime * 3);
        const pg = ctx.createRadialGradient(ax, signY - 12, 2, ax, signY - 12, 28);
        pg.addColorStop(0, 'rgba(255, 232, 130, ' + shimmer.toFixed(3) + ')');
        pg.addColorStop(1, 'rgba(255, 232, 130, 0)');
        ctx.fillStyle = pg;
        ctx.beginPath();
        ctx.arc(ax, signY - 12, 28, 0, Math.PI * 2);
        ctx.fill();
        ctx.drawImage(plaqueImg, ax - 18, signY - 26, 36, 28);
        ctx.restore();
      }
    }

    // Cashier Desk sprite & label (centered on painted indigo carpet)
    const sp = getFloorScale();
    const isNarrow = cw < 520;
    const plaqueFont = (isNarrow ? 9 : 10) + 'px "Noto Serif TC", sans-serif';
    const deskX = plateImg ? cw * 0.269 : cw * 0.24;
    const deskY = plateImg ? ch * 0.648 : ch * 0.63;
    const ex = plateImg ? cw * 0.753 : ENTRANCE.x * cw;
    const ey = plateImg ? ch * 0.705 : ENTRANCE.y * ch;
    const deskImg = (window.TeahouseAssets && typeof window.TeahouseAssets.getLoadedImage === 'function')
      ? window.TeahouseAssets.getLoadedImage(window.TeahouseAssets.getFurnitureArt('cashier_desk'))
      : null;
    if (deskImg) {
      if (plateImg) {
        const dw = Math.round(72 * sp);
        const dh = Math.round(68 * sp);
        ctx.drawImage(deskImg, deskX - dw * 0.5, deskY - dh * 0.56, dw, dh);
      } else {
        const dw = Math.round(62 * sp);
        const dh = Math.round(52 * sp);
        ctx.drawImage(deskImg, deskX - dw * 0.45, deskY - dh * 0.5, dw, dh);
      }
    } else {
      ctx.fillStyle = '#5c3422';
      ctx.strokeStyle = '#d9a74a';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(deskX - 24 * sp, deskY - 10 * sp, 48 * sp, 22 * sp, 4);
      ctx.fill();
      ctx.stroke();
    }
    const deskTagW = isNarrow ? 48 : 56;
    const deskTagH = isNarrow ? 14 : 16;
    const deskTagY = deskY + (plateImg ? Math.round(26 * sp) : Math.round(20 * sp));
    ctx.fillStyle = '#26120a';
    ctx.strokeStyle = '#d9a74a';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(deskX - deskTagW / 2, deskTagY, deskTagW, deskTagH, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f0ca72';
    ctx.font = 'bold ' + plaqueFont;
    ctx.textAlign = 'center';
    ctx.fillText('帳房櫃檯', deskX, deskTagY + (isNarrow ? 10.5 : 12));

    // Entrance threshold sign (bottom-right)
    const entTagW = isNarrow ? 54 : 68;
    const entTagH = isNarrow ? 15 : 18;
    const entTagY = ey + (plateImg ? Math.round(26 * sp) : Math.round(18 * sp));
    ctx.fillStyle = '#26120a';
    ctx.strokeStyle = '#e5be68';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(ex - entTagW / 2, entTagY, entTagW, entTagH, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f6ebd4';
    ctx.font = 'bold ' + plaqueFont;
    ctx.textAlign = 'center';
    ctx.fillText('迎賓正門', ex, entTagY + (isNarrow ? 11 : 13));

    // Subtle perimeter furniture sprites (non-overlapping)
    if (window.TeahouseAssets && typeof window.TeahouseAssets.getLoadedImage === 'function') {
      const getF = function (k) { return window.TeahouseAssets.getLoadedImage(window.TeahouseAssets.getFurnitureArt(k)); };
      const cabImg = getF('tea_cabinet');
      if (cabImg) {
        if (plateImg) ctx.drawImage(cabImg, cw * 0.415, ch * 0.175, Math.round(52 * sp), Math.round(52 * sp));
        else ctx.drawImage(cabImg, cw * 0.40, ch * 0.16, Math.round(44 * sp), Math.round(44 * sp));
      }
      const cartImg = getF('serving_cart');
      if (cartImg) {
        if (plateImg) ctx.drawImage(cartImg, cw * 0.268, ch * 0.378, Math.round(48 * sp), Math.round(48 * sp));
        else ctx.drawImage(cartImg, cw * 0.25, ch * 0.42, Math.round(34 * sp), Math.round(34 * sp));
      }
      const chairImg = getF('armchair');
      if (chairImg) {
        if (plateImg) ctx.drawImage(chairImg, cw * 0.80, ch * 0.455, Math.round(42 * sp), Math.round(42 * sp));
        else ctx.drawImage(chairImg, cw * 0.80, ch * 0.44, Math.round(36 * sp), Math.round(36 * sp));
      }
      const bedImg = getF('rest_daybed');
      if (bedImg) {
        if (plateImg) ctx.drawImage(bedImg, cw * 0.325, ch * 0.745, Math.round(56 * sp), Math.round(40 * sp));
        else ctx.drawImage(bedImg, cw * 0.31, ch * 0.72, Math.round(52 * sp), Math.round(36 * sp));
      }
    }

    // Helper for drawing owned cutout decoration sprites with upgraded golden shimmer
    const drawOwnedDecor = function (id, dx, dy, dw, dh, fallbackFn) {
      if (!hasDecor(id)) return;
      const upgraded = isDecorUpgraded(id);
      if (upgraded) {
        const shimmer = 0.30 + 0.14 * Math.sin(animTime * 3);
        const aura = ctx.createRadialGradient(dx + dw * 0.5, dy + dh * 0.5, 4, dx + dw * 0.5, dy + dh * 0.5, Math.max(dw, dh) * 0.65);
        aura.addColorStop(0, 'rgba(255, 232, 130, ' + shimmer.toFixed(3) + ')');
        aura.addColorStop(1, 'rgba(255, 232, 130, 0)');
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(dx + dw * 0.5, dy + dh * 0.5, Math.max(dw, dh) * 0.65, 0, Math.PI * 2);
        ctx.fill();
      }
      const dImg = (window.TeahouseAssets && typeof window.TeahouseAssets.getLoadedImage === 'function' && typeof window.TeahouseAssets.getDecorArt === 'function')
        ? window.TeahouseAssets.getLoadedImage(window.TeahouseAssets.getDecorArt(id, upgraded))
        : null;
      if (dImg) {
        ctx.drawImage(dImg, dx, dy, dw, dh);
      } else if (typeof fallbackFn === 'function') {
        fallbackFn(upgraded);
      }
    };

    // Owned decoration: ink-wash folding screen (山水屏風 / 鎏金屏風)
    drawOwnedDecor('screen', cw * 0.31, plateImg ? ch * 0.25 : ch * 0.19, Math.round(56 * sp), Math.round(56 * sp), function (screenUp) {
      const sx = cw * 0.34;
      const sy = ch * 0.27;
      for (let i = 0; i < 3; i++) {
        const px = sx + i * 16;
        const py = sy - i * 6;
        ctx.fillStyle = screenUp ? '#fff8e1' : '#f6ebd4';
        ctx.fillRect(px, py - 24, 15, 28);
        ctx.strokeStyle = screenUp ? '#f0ca72' : '#5c3422';
        ctx.lineWidth = screenUp ? 2 : 1.5;
        ctx.strokeRect(px, py - 24, 15, 28);
      }
    });

    // Owned decoration: guzheng alcove stand (古箏雅座 / 御製古箏)
    drawOwnedDecor('guzheng', plateImg ? cw * 0.72 : cw * 0.66, plateImg ? ch * 0.37 : ch * 0.22, Math.round(54 * sp), Math.round(54 * sp), function (gzUp) {
      const gx = cw * 0.69;
      const gy = ch * 0.29;
      ctx.fillStyle = gzUp ? '#4a1525' : '#5c3422';
      ctx.strokeStyle = gzUp ? '#fff4b8' : '#d9a74a';
      ctx.lineWidth = gzUp ? 2 : 1.5;
      ctx.beginPath();
      ctx.roundRect(gx - 24, gy - 7, 48, 12, 4);
      ctx.fill();
      ctx.stroke();
    });

    // Owned decoration: blue-and-white porcelain tea set (青花名瓷茶具)
    drawOwnedDecor('porcelain', plateImg ? cw * 0.455 : cw * 0.42, plateImg ? ch * 0.225 : ch * 0.18, Math.round(38 * sp), Math.round(38 * sp), null);
  }

  function drawStaircase() {
    if (getLoadedPlate()) {
      const isNarrow = cw < 520;
      const px = cw * 0.668;
      const py = ch * 0.258;
      const pw = isNarrow ? 48 : 58;
      const ph = isNarrow ? 14 : 16;
      ctx.save();
      ctx.fillStyle = '#26120a';
      ctx.strokeStyle = '#d9a74a';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.roundRect(px - pw / 2, py, pw, ph, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f0ca72';
      ctx.font = 'bold ' + (isNarrow ? 9 : 10) + 'px "Noto Serif TC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('雅座樓梯', px, py + (isNarrow ? 10.5 : 12));
      ctx.restore();
      return;
    }

    const xStart = cw * 0.56;
    const yTop = ch * 0.16;
    const xEnd = cw * 0.69;
    const yBot = ch * 0.29;
    const steps = 7;

    ctx.save();
    for (let i = 0; i < steps; i++) {
      const t = i / steps;
      const sx = lerp(xStart, xEnd, t);
      const sy = lerp(yTop, yBot, t);
      ctx.fillStyle = i % 2 === 0 ? '#7a472e' : '#653823';
      ctx.strokeStyle = 'rgba(217, 167, 74, 0.42)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + 46, sy - 16);
      ctx.lineTo(sx + 56, sy - 8);
      ctx.lineTo(sx + 10, sy + 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.strokeStyle = '#d9a74a';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(xStart, yTop - 10);
    ctx.lineTo(xEnd + 10, yBot - 2);
    ctx.stroke();

    const stairImg = (window.TeahouseAssets && typeof window.TeahouseAssets.getLoadedImage === 'function')
      ? window.TeahouseAssets.getLoadedImage(window.TeahouseAssets.getFurnitureArt('staircase'))
      : null;
    if (stairImg) {
      ctx.drawImage(stairImg, xStart - 2, yTop - 18, 92, 68);
    }

    ctx.fillStyle = '#26120a';
    ctx.strokeStyle = '#d9a74a';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(xEnd + 2, yBot - 2, 58, 16, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f0ca72';
    ctx.font = 'bold 10px "Noto Serif TC", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('雅座樓梯', xEnd + 31, yBot + 10);
    ctx.restore();
  }

  function drawLanterns() {
    const extraLantern = hasDecor('lantern');
    const lanternUp = isDecorUpgraded('lantern');
    const weekNum = Math.max(1, Math.min(4, Number(state.week) || 1));
    const duskBoost = weekNum === 4 ? 16 : (weekNum === 3 ? 8 : 0);

    if (getLoadedPlate()) {
      ctx.save();
      PLATE_LANTERN_LIGHTS.forEach(function (lt, idx) {
        const px = lt.u * cw;
        const py = lt.v * ch;
        const pulse = 0.86 + Math.sin(animTime * 2.2 + idx * 0.9) * 0.14;
        const r = ((lanternUp ? 50 : (extraLantern ? 42 : 34)) + duskBoost) * (cw / 1280 * 0.45 + 0.55);
        const alpha = (lanternUp ? 0.46 : (extraLantern ? 0.36 : 0.28)) * pulse + (weekNum === 4 ? 0.10 : 0);
        const glow = ctx.createRadialGradient(px, py, 2, px, py, r);
        glow.addColorStop(0, lanternUp
          ? 'rgba(255, 232, 145, ' + Math.min(0.65, alpha).toFixed(3) + ')'
          : 'rgba(255, 178, 84, ' + Math.min(0.55, alpha).toFixed(3) + ')');
        glow.addColorStop(1, 'rgba(220, 82, 42, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
      return;
    }

    const perSide = extraLantern ? 4 : 3;
    const ax = ISO.apex.x * cw;
    const ay = ISO.apex.y * ch;
    const lx = ISO.left.x * cw;
    const ly = ISO.left.y * ch;
    const rx = ISO.right.x * cw;
    const ry = ISO.right.y * ch;
    const wallH = Math.max(82, ch * 0.25);

    const drawOne = function (px, py, seed) {
      const sway = Math.sin(animTime * 1.9 + seed) * 2.5;
      const weekNum = Math.max(1, Math.min(4, Number(state.week) || 1));
      const duskBoost = weekNum === 4 ? 14 : (weekNum === 3 ? 6 : 0);
      const glowR = (lanternUp ? 48 : (extraLantern ? 40 : 32)) + duskBoost;
      const glow = ctx.createRadialGradient(px + sway, py + 4, 2, px + sway, py + 4, glowR);
      glow.addColorStop(0, lanternUp ? 'rgba(255, 232, 140, 0.7)' : 'rgba(255, 196, 92, 0.56)');
      glow.addColorStop(1, 'rgba(220, 82, 42, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(px + sway, py + 4, glowR, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#24110a';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(px, py - 14);
      ctx.lineTo(px + sway * 0.4, py - 6);
      ctx.stroke();

      ctx.fillStyle = lanternUp ? '#d03a2a' : '#b83227';
      ctx.beginPath();
      ctx.ellipse(px + sway, py + 2, 9, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = lanternUp ? '#fff0a6' : '#d9a74a';
      ctx.fillRect(px + sway - 4, py - 9, 8, 3);
      ctx.fillRect(px + sway - 4, py + 12, 8, 3);
    };

    for (let i = 1; i <= perSide; i++) {
      const t = i / (perSide + 1);
      drawOne(lerp(lx, ax, t), lerp(ly, ay, t) - wallH * 0.46 + 12, i * 1.1);
      drawOne(lerp(ax, rx, t), lerp(ay, ry, t) - wallH * 0.46 + 12, (i + perSide) * 1.1);
    }
  }

  function drawKitchen() {
    const cooking = isCookingActive();
    const outOfStock = !hasAnyCookableDish() && !cooking;

    if (getLoadedPlate()) {
      const wokX = cw * 0.148;
      const wokY = ch * 0.428;
      const stX = cw * 0.184;
      const stY = ch * 0.398;

      // Dynamic flickering glow inside painted brick hearth fireboxes
      if (!outOfStock) {
        const flicker = 0.72 + Math.sin(animTime * 9.5) * 0.22;
        [
          { fx: cw * 0.155, fy: ch * 0.482 },
          { fx: cw * 0.180, fy: ch * 0.464 }
        ].forEach(function (fb) {
          const r = cooking ? 22 : 13;
          const fg = ctx.createRadialGradient(fb.fx, fb.fy, 1, fb.fx, fb.fy, r);
          fg.addColorStop(0, cooking
            ? 'rgba(255, 198, 92, ' + (0.72 * flicker).toFixed(3) + ')'
            : 'rgba(220, 96, 36, ' + (0.42 * flicker).toFixed(3) + ')');
          fg.addColorStop(1, 'rgba(200, 60, 20, 0)');
          ctx.fillStyle = fg;
          ctx.beginPath();
          ctx.arc(fb.fx, fb.fy, r, 0, Math.PI * 2);
          ctx.fill();
        });

        steamPuffs.forEach(function (puff, idx) {
          const baseY = idx % 2 === 0 ? wokY - 4 : stY - 8;
          const py = baseY - puff.phase * 42;
          const px = (idx % 2 === 0 ? wokX : stX) + puff.xOffset * cw + Math.sin(animTime * 2.5 + idx) * 5;
          const alpha = (1 - puff.phase) * (cooking ? 0.50 : 0.26);
          ctx.fillStyle = 'rgba(255, 250, 240, ' + alpha.toFixed(3) + ')';
          ctx.beginPath();
          ctx.arc(px, py, puff.size * (0.6 + puff.phase * 0.75), 0, Math.PI * 2);
          ctx.fill();
        });
      }

      // On-duty chefs positioned cleanly along the painted hearth & pass counter (no label clipping)
      const sp = getFloorScale();
      const isNarrow = cw < 520;
      const visibleChefs = state.chefs.filter(function (c) { return c.onDuty !== false; }).slice(0, 6);
      visibleChefs.forEach(function (chef, idx) {
        const col = idx % 3;
        const row = Math.floor(idx / 3);
        const chefX = cw * (0.168 + col * 0.036 + row * 0.014);
        const chefY = ch * (0.502 - col * 0.024 + row * 0.042);
        const bob = outOfStock ? 0 : (cooking ? Math.sin(animTime * 11 + idx) * 2.2 : Math.sin(animTime * 2.2 + idx) * 0.9);
        if (!drawFloorChibi('chef_cook', chefX, chefY + bob, Math.round(42 * sp), 1, chef.name)) {
          drawChibiSprite(chefX, chefY + bob, '#b83227', '#f6ebd4', '#2a1d17', chef.name, true, 1);
        }
      });

      // Ready dish icons neatly lined on painted pass counter
      const readyList = getReadyQueue();
      const passDishSz = Math.round(20 * sp);
      for (let i = 0; i < Math.min(readyList.length, 4); i++) {
        const px = cw * (0.214 + i * 0.011);
        const py = ch * (0.418 - i * 0.011);
        const dImg = getDishArtImg(readyList[i].dish);
        if (dImg) {
          ctx.drawImage(dImg, px - passDishSz * 0.5, py - passDishSz * 0.5, passDishSz, passDishSz);
        } else {
          ctx.fillStyle = '#f6ebd4';
          ctx.strokeStyle = '#2e6f5e';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.ellipse(px, py, 8 * sp, 5 * sp, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }

      if (outOfStock) {
        const ow = isNarrow ? 58 : 76;
        const oh = isNarrow ? 15 : 18;
        ctx.fillStyle = '#b83227';
        ctx.strokeStyle = '#f6ebd4';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.roundRect(cw * 0.12, ch * 0.325, ow, oh, 5);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fff';
        ctx.font = '900 ' + (isNarrow ? 9 : 10) + 'px "Noto Serif TC", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('缺料停炊', cw * 0.12 + ow / 2, ch * 0.325 + (isNarrow ? 11 : 13));
      }

      // Kitchen plaque cleanly tucked below brick hearth base (zero overlap with chef labels)
      const plX = cw * 0.132;
      const plY = ch * 0.545;
      const kwTag = isNarrow ? 54 : 72;
      const khTag = isNarrow ? 15 : 18;
      ctx.fillStyle = '#26120a';
      ctx.strokeStyle = '#d9a74a';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(plX - kwTag / 2, plY, kwTag, khTag, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f0ca72';
      ctx.font = 'bold ' + (isNarrow ? 9 : 11) + 'px "Noto Serif TC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('後廚灶台', plX, plY + (isNarrow ? 11 : 13));
      return;
    }

    const kx = cw * 0.145;
    const ky = ch * 0.25;
    const kw = cw * 0.135;
    const kh = ch * 0.175;
    const skew = -kw * 0.30; // 2:1 corner isometric slope matching upper-left wall
    const stoveW = kw * 0.72;
    const passW = kw * 0.28;

    // Ground cast shadow under angled hearth
    ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
    ctx.beginPath();
    ctx.moveTo(kx + 2, ky + kh + 2);
    ctx.lineTo(kx + kw + 6, ky + kh + skew + 4);
    ctx.lineTo(kx + kw + 2, ky + kh + skew + 12);
    ctx.lineTo(kx - 2, ky + kh + 10);
    ctx.closePath();
    ctx.fill();

    // Angled brick hearth body (front face skewed along wall)
    const bodyGrad = ctx.createLinearGradient(kx, ky, kx, ky + kh);
    bodyGrad.addColorStop(0, '#7c5a46');
    bodyGrad.addColorStop(1, '#4f3527');
    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = '#2d1910';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(kx, ky + 12);
    ctx.lineTo(kx + stoveW, ky + 12 + skew * 0.72);
    ctx.lineTo(kx + stoveW, ky + kh + skew * 0.72);
    ctx.lineTo(kx, ky + kh);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Angled stovetop bevel face
    ctx.fillStyle = '#3b2419';
    ctx.strokeStyle = '#8b5e34';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(kx - 2, ky + 12);
    ctx.lineTo(kx + stoveW, ky + 12 + skew * 0.72);
    ctx.lineTo(kx + stoveW - 14, ky + skew * 0.72);
    ctx.lineTo(kx - 14, ky);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Angled golden-trimmed timber pass counter
    const cx = kx + stoveW;
    const cSkewStart = skew * 0.72;
    ctx.fillStyle = '#5c3422';
    ctx.strokeStyle = '#d9a74a';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(cx, ky + 6 + cSkewStart);
    ctx.lineTo(cx + passW, ky + 6 + skew);
    ctx.lineTo(cx + passW, ky + kh + skew);
    ctx.lineTo(cx, ky + kh + cSkewStart);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Fire arch glow on angled front face
    const fireX = kx + stoveW * 0.48;
    const fireY = ky + kh - 14 + skew * 0.34;
    ctx.fillStyle = '#24130b';
    ctx.beginPath();
    ctx.arc(fireX, fireY, 10, Math.PI, 0);
    ctx.lineTo(fireX + 10, fireY + 10);
    ctx.lineTo(fireX - 10, fireY + 10);
    ctx.closePath();
    ctx.fill();
    if (!outOfStock) {
      const flicker = 0.78 + Math.sin(animTime * 9.5) * 0.2;
      ctx.fillStyle = cooking ? 'rgba(255, 130, 40, ' + flicker + ')' : 'rgba(200, 75, 25, 0.65)';
      ctx.beginPath();
      ctx.ellipse(fireX, fireY + 4, 7, cooking ? 8.5 : 5, 0, 0, Math.PI * 2);
      ctx.fill();
      if (cooking) {
        const lick = Math.sin(animTime * 14) * 2.5;
        ctx.fillStyle = 'rgba(255, 224, 120, 0.85)';
        ctx.beginPath();
        ctx.moveTo(fireX - 4, fireY + 6);
        ctx.quadraticCurveTo(fireX + lick, fireY - 7, fireX + 4, fireY + 6);
        ctx.fill();
      }
    }

    // On-duty chefs behind angled stove
    const visibleChefs = state.chefs.filter(function (c) { return c.onDuty !== false; }).slice(0, 6);
    visibleChefs.forEach(function (chef, idx) {
      const row = Math.floor(idx / 3);
      const col = idx % 3;
      const colsInRow = Math.min(3, visibleChefs.length - row * 3);
      const spacing = colsInRow > 1 ? Math.max(28, Math.min(38, (stoveW - 14) / (colsInRow - 1))) : 0;
      const chefX = kx + stoveW * 0.48 + (col - (colsInRow - 1) / 2) * spacing;
      const chefSlope = ((chefX - kx) / Math.max(1, stoveW)) * skew * 0.72;
      const chefY = ky + 10 + chefSlope + row * 24;
      const bob = outOfStock ? 0 : (cooking ? Math.sin(animTime * 11 + idx) * 2.2 : Math.sin(animTime * 2.2 + idx) * 0.9);
      drawChibiSprite(chefX, chefY + bob, '#b83227', '#f6ebd4', '#2a1d17', chef.name, true, 1);
    });

    // Equipment cutout sprites blended onto angled stovetop (stove / wok)
    const wokX = kx + stoveW * 0.38;
    const wokY = ky + 28 + skew * 0.28;
    const eqWok = (window.TeahouseAssets && typeof window.TeahouseAssets.getLoadedImage === 'function' && typeof window.TeahouseAssets.getEquipmentArt === 'function')
      ? window.TeahouseAssets.getLoadedImage(window.TeahouseAssets.getEquipmentArt('wok'))
      : null;
    if (eqWok) {
      ctx.drawImage(eqWok, wokX - 18, wokY - 16, 36, 32);
    } else {
      ctx.fillStyle = '#27272a';
      ctx.beginPath();
      ctx.ellipse(wokX, wokY, 14, 8, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    const stX = kx + stoveW * 0.72;
    const stY = ky + 24 + skew * 0.50;
    for (let i = 0; i < 2; i++) {
      ctx.fillStyle = '#d4a359';
      ctx.strokeStyle = '#7c4d1f';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(stX, stY - i * 7, 10, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    if (!outOfStock) {
      steamPuffs.forEach(function (puff, idx) {
        const baseY = idx % 2 === 0 ? wokY - 4 : stY - 10;
        const py = baseY - puff.phase * 38;
        const px = (idx % 2 === 0 ? wokX : stX) + puff.xOffset * cw + Math.sin(animTime * 2.5 + idx) * 5;
        const alpha = (1 - puff.phase) * (cooking ? 0.45 : 0.25);
        ctx.fillStyle = 'rgba(255, 250, 240, ' + alpha.toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(px, py, puff.size * (0.6 + puff.phase * 0.7), 0, Math.PI * 2);
        ctx.fill();
      });
    }

    if (outOfStock) {
      ctx.fillStyle = '#b83227';
      ctx.strokeStyle = '#f6ebd4';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(kx + kw * 0.08, ky + kh - 24, kw * 0.84, 18, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.font = '900 10px "Noto Serif TC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('缺料停炊', kx + kw * 0.5, ky + kh - 11);
    }

    // Ready dish icons stacked along angled pass counter
    const readyList = getReadyQueue();
    for (let i = 0; i < Math.min(readyList.length, 4); i++) {
      const px = cx + passW * 0.5;
      const py = ky + 20 + cSkewStart + i * 19;
      const dImg = getDishArtImg(readyList[i].dish);
      if (dImg) {
        ctx.drawImage(dImg, px - 10, py - 10, 20, 20);
      } else {
        ctx.fillStyle = '#f6ebd4';
        ctx.strokeStyle = '#2e6f5e';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(px, py, 8, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    // Kitchen plaque
    ctx.fillStyle = '#26120a';
    ctx.strokeStyle = '#d9a74a';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(kx + kw * 0.14, ky - 24, kw * 0.72, 18, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f0ca72';
    ctx.font = 'bold 11px "Noto Serif TC", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('後廚灶台', kx + kw * 0.5, ky - 11);
  }

  function drawStool(x, y) {
    const sp = getFloorScale();
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ctx.beginPath();
    ctx.ellipse(x, y + 5 * sp, 10 * sp, 4.5 * sp, 0, 0, Math.PI * 2);
    ctx.fill();
    const stoolImg = (window.TeahouseAssets && typeof window.TeahouseAssets.getLoadedImage === 'function')
      ? window.TeahouseAssets.getLoadedImage(window.TeahouseAssets.getFurnitureArt('wooden_stool'))
      : null;
    if (stoolImg) {
      if (getLoadedPlate()) {
        const ssz = Math.round(28 * sp);
        ctx.drawImage(stoolImg, x - ssz * 0.5, y - ssz * 0.57, ssz, ssz);
      } else {
        const ssz = Math.round(24 * sp);
        ctx.drawImage(stoolImg, x - ssz * 0.5, y - ssz * 0.42, ssz, ssz);
      }
      return;
    }
    ctx.fillStyle = '#4a2617';
    ctx.fillRect(x - 5 * sp, y, 10 * sp, 5 * sp);
    ctx.fillStyle = '#7a472e';
    ctx.strokeStyle = '#c9a462';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(x, y, 9.5 * sp, 5 * sp, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  function drawTable(tbl) {
    const sp = getFloorScale();
    const x = tbl.x * cw;
    const y = tbl.y * ch;
    const isHovered = tbl.id === hoveredTableId;
    const isSelected = tbl.id === selectedTableId;

    // 4 stools around isometric table
    SEAT_OFFSETS.forEach(function (off) {
      drawStool(x + off.dx * cw, y + off.dy * ch + 4 * sp);
    });

    if (isHovered || isSelected) {
      ctx.save();
      ctx.strokeStyle = isSelected ? '#f0ca72' : 'rgba(240, 202, 114, 0.78)';
      ctx.lineWidth = isSelected ? 3.5 : 2.5;
      ctx.beginPath();
      ctx.ellipse(x, y + 6 * sp, 46 * sp, 25 * sp, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
    ctx.beginPath();
    ctx.ellipse(x, y + 15 * sp, 39 * sp, 16 * sp, 0, 0, Math.PI * 2);
    ctx.fill();

    const tblArtKey = tbl.id >= 7 ? 'square_table' : 'round_table';
    const tblImg = (window.TeahouseAssets && typeof window.TeahouseAssets.getLoadedImage === 'function')
      ? window.TeahouseAssets.getLoadedImage(window.TeahouseAssets.getFurnitureArt(tblArtKey))
      : null;
    if (tblImg) {
      if (getLoadedPlate()) {
        const tw = Math.round(96 * sp);
        const th = Math.round(76 * sp);
        ctx.drawImage(tblImg, x - tw * 0.5, y - th * 0.5, tw, th);
      } else {
        const tw = Math.round(88 * sp);
        const th = Math.round(66 * sp);
        ctx.drawImage(tblImg, x - tw * 0.5, y - th * 0.45, tw, th);
      }
    } else {
      ctx.fillStyle = '#3b2318';
      ctx.fillRect(x - 9 * sp, y + 2 * sp, 18 * sp, 14 * sp);
      ctx.fillStyle = '#4a2617';
      ctx.beginPath();
      ctx.ellipse(x, y + 4 * sp, 36 * sp, 20 * sp, 0, 0, Math.PI * 2);
      ctx.fill();
      const topGrad = ctx.createRadialGradient(x - 8 * sp, y - 6 * sp, 4 * sp, x, y, 38 * sp);
      topGrad.addColorStop(0, '#854e33');
      topGrad.addColorStop(1, '#3b1f14');
      ctx.fillStyle = topGrad;
      ctx.strokeStyle = '#d9a74a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(x, y, 36 * sp, 20 * sp, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Plated dishes shown on tabletop while served / eating / paying
    const servedOrders = tbl.orders.filter(function (o) {
      return o.status === 'served' || tbl.status === 'eating' || tbl.status === 'paying';
    });
    const dishSz = Math.round(22 * sp);
    servedOrders.slice(0, 4).forEach(function (ord, idx) {
      const ox = x + (servedOrders.length === 1 ? 0 : (idx % 2 === 0 ? -11 * sp : 11 * sp));
      const oy = y + (servedOrders.length <= 2 ? -2 * sp : (idx < 2 ? -6 * sp : 4 * sp));
      const dImg = getDishArtImg(ord.dish);
      if (dImg) {
        ctx.drawImage(dImg, ox - dishSz * 0.5, oy - dishSz * 0.5, dishSz, dishSz);
      } else {
        ctx.fillStyle = '#f6ebd4';
        ctx.strokeStyle = '#2e6f5e';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(ox, oy, 9 * sp, 5.5 * sp, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    });

    // Vertical wooden table standee drawn AFTER table sprite so digits 1..10 stay crisp & unobstructed
    const sx = x - 34 * sp;
    const sy = y + 20 * sp;
    const stW = Math.max(13, Math.round(18 * sp));
    const stH = Math.max(24, Math.round(32 * sp));
    const stFontPx = Math.max(9, Math.round(10 * sp));
    ctx.fillStyle = '#efe2c6';
    ctx.strokeStyle = '#5c3422';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(sx - stW / 2, sy - stH / 2, stW, stH, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#2a1d17';
    ctx.font = 'bold ' + stFontPx + 'px "Noto Serif TC", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(tbl.id), sx, sy - Math.round(3 * sp));
    ctx.fillText('桌', sx, sy + Math.round(9 * sp));

    // Delicate rising steam wisps above active dining tables
    if (tbl.status === 'eating') {
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 252, 240, 0.55)';
      ctx.lineWidth = 1.4;
      for (let s = 0; s < 2; s++) {
        const sxOff = s === 0 ? -6 : 6;
        const ph = (animTime * 0.8 + s * 0.45 + tbl.id * 0.2) % 1;
        ctx.globalAlpha = (1 - ph) * 0.7;
        const sway = Math.sin(animTime * 3.5 + s + tbl.id) * 3;
        ctx.beginPath();
        ctx.moveTo(x + sxOff, y - 8 - ph * 10);
        ctx.quadraticCurveTo(x + sxOff + sway, y - 14 - ph * 12, x + sxOff - sway * 0.4, y - 20 - ph * 14);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Patience bar while waiting
    const pt = tbl.patron;
    const isWaiting = Boolean(pt && (tbl.status === 'seated_waiting_order' || tbl.status === 'waiting_food' || tbl.status === 'no_stock'));
    const pRatio = isWaiting && pt.maxPatience > 0 ? clamp(pt.patience / pt.maxPatience, 0, 1) : 1;

    if (isWaiting) {
      const barW = Math.round(36 * sp);
      const barH = Math.max(3, Math.round(4 * sp));
      const bx = x - barW / 2;
      const by = y + Math.round(20 * sp);
      ctx.fillStyle = 'rgba(26, 12, 6, 0.72)';
      ctx.fillRect(bx, by, barW, barH);
      ctx.fillStyle = pRatio > 0.5 ? '#22c55e' : pRatio > 0.24 ? '#f59e0b' : '#ef4444';
      ctx.fillRect(bx, by, Math.round(barW * pRatio), barH);
    }

    // Gold VIP crest
    if (pt && pt.isPicky && tbl.status !== 'empty') {
      const vx = x + 26 * sp;
      const vy = y - 16 * sp;
      const vr = Math.max(6.5, 8.5 * sp);
      ctx.fillStyle = '#d9a74a';
      ctx.strokeStyle = '#3b2318';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(vx, vy, vr, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#2a1d17';
      ctx.font = '900 ' + Math.max(8, Math.round(9 * sp)) + 'px "Noto Serif TC", sans-serif';
      ctx.fillText('貴', vx, vy + Math.round(3 * sp));
    }

    // Circular emotion / status badge above table (仙劍客棧 2 style)
    let badgeEmoji = '';
    let badgeBg = '';
    if (isWaiting && pRatio <= 0.24) {
      badgeEmoji = '😠';
      badgeBg = '#fee2e2';
    } else if (tbl.status === 'eating') {
      badgeEmoji = '😊';
      badgeBg = '#fef3c7';
    } else if (tbl.status === 'paying') {
      badgeEmoji = '💰';
      badgeBg = '#fde68a';
    } else if (tbl.status === 'seated_waiting_order') {
      badgeEmoji = '📜';
      badgeBg = '#fef9c3';
    } else if (tbl.status === 'no_stock') {
      badgeEmoji = '缺';
      badgeBg = '#b83227';
    } else if (tbl.status === 'waiting_food' && tbl.foodReady) {
      badgeEmoji = '菜';
      badgeBg = '#2e6f5e';
    }

    if (badgeEmoji) {
      const by = y - 34 * sp + Math.sin(animTime * (badgeEmoji === '😠' ? 10 : 3.6) + tbl.id) * 2.2;
      const br = Math.max(8.5, 11 * sp);
      ctx.fillStyle = badgeBg;
      ctx.strokeStyle = '#3b2318';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(x, by, br, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = (badgeEmoji === '缺' || badgeEmoji === '菜') ? '#fff' : '#2a1d17';
      ctx.font = (badgeEmoji === '缺' || badgeEmoji === '菜')
        ? ('900 ' + Math.max(8, Math.round(10 * sp)) + 'px "Noto Serif TC", sans-serif')
        : (Math.max(9, Math.round(12 * sp)) + 'px sans-serif');
      ctx.textAlign = 'center';
      ctx.fillText(badgeEmoji, x, by + Math.round(4 * sp));
    }
  }

  // Cute Q-version chibi sprite (2-head-tall, glossy eyes, rosy cheeks)
  function drawChibiSprite(x, y, robeColor, trimColor, hairColor, label, isChefHat, facing) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
    ctx.beginPath();
    ctx.ellipse(x, y + 4, 11, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Compact rounded body
    ctx.fillStyle = robeColor;
    ctx.strokeStyle = '#2a1d17';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x - 10, y + 3);
    ctx.quadraticCurveTo(x - 9.5, y - 12, x, y - 13);
    ctx.quadraticCurveTo(x + 9.5, y - 12, x + 10, y + 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Collar trim
    ctx.strokeStyle = trimColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 4, y - 11);
    ctx.lineTo(x + 1 * facing, y - 5);
    ctx.lineTo(x + 4, y - 11);
    ctx.stroke();

    // Big cute Q-version head (r = 11.5)
    ctx.fillStyle = '#ffe5c4';
    ctx.strokeStyle = '#4a2f1d';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(x, y - 22, 11.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Hair / bangs
    ctx.fillStyle = hairColor;
    ctx.beginPath();
    ctx.arc(x, y - 25, 11.2, Math.PI, 0);
    ctx.quadraticCurveTo(x + 8, y - 22, x + 5, y - 24);
    ctx.quadraticCurveTo(x, y - 21, x - 5, y - 24);
    ctx.quadraticCurveTo(x - 8, y - 22, x - 11.2, y - 25);
    ctx.closePath();
    ctx.fill();

    if (isChefHat) {
      ctx.fillStyle = '#f6ebd4';
      ctx.strokeStyle = '#c9a462';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(x - 9, y - 37, 18, 9, 4);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillStyle = hairColor;
      ctx.beginPath();
      ctx.arc(x, y - 34, 4.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Rosy cheeks
    const ex = facing * 1.4;
    ctx.fillStyle = 'rgba(244, 114, 114, 0.42)';
    ctx.beginPath();
    ctx.ellipse(x - 6 + ex, y - 18.5, 2.3, 1.3, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 6 + ex, y - 18.5, 2.3, 1.3, 0, 0, Math.PI * 2);
    ctx.fill();

    // Glossy anime chibi eyes
    ctx.fillStyle = '#231510';
    ctx.beginPath();
    ctx.ellipse(x - 4 + ex, y - 21, 1.9, 2.2, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 4 + ex, y - 21, 1.9, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x - 4.5 + ex, y - 21.8, 0.75, 0, Math.PI * 2);
    ctx.arc(x + 3.5 + ex, y - 21.8, 0.75, 0, Math.PI * 2);
    ctx.fill();

    if (label) {
      ctx.font = 'bold 9.5px "Noto Serif TC", sans-serif';
      const tw = ctx.measureText(label).width + 7;
      ctx.fillStyle = 'rgba(246, 235, 212, 0.90)';
      ctx.beginPath();
      ctx.roundRect(x - tw / 2, y + 6, tw, 12.5, 3);
      ctx.fill();
      ctx.fillStyle = '#2a1d17';
      ctx.textAlign = 'center';
      ctx.fillText(label, x, y + 15.5);
    }
  }

  function drawWaiter(w) {
    const sp = getFloorScale();
    const x = w.x * cw;
    const bob = w.moving ? Math.abs(Math.sin(w.bobPhase)) * 3.5 : Math.sin(w.bobPhase) * 0.8;
    const y = w.y * ch - bob;

    if (!drawFloorChibi('waiter_jade', x, y, Math.round(48 * sp), w.facing, w.name)) {
      drawChibiSprite(x, y, '#2e6f5e', '#d9a74a', '#231815', w.name, false, w.facing);
    }

    // Carried serving tray with actual dish PNG sprite
    if (w.carryingDish) {
      const tx = x + w.facing * 14 * sp;
      const ty = y - 12 * sp;
      ctx.fillStyle = '#5c3422';
      ctx.strokeStyle = '#d9a74a';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(tx, ty, 12 * sp, 5 * sp, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      const dImg = getDishArtImg(w.carryingDish);
      if (dImg) {
        const dsz = Math.round(22 * sp);
        ctx.drawImage(dImg, tx - dsz * 0.5, ty - Math.round(19 * sp), dsz, dsz);
      } else {
        ctx.fillStyle = '#f6ebd4';
        ctx.beginPath();
        ctx.ellipse(tx, ty - 2 * sp, 7.5 * sp, 3.5 * sp, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#c2410c';
        ctx.beginPath();
        ctx.arc(tx, ty - 4 * sp, 3.2 * sp, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawPatron(p) {
    const sp = getFloorScale();
    const x = p.x * cw;
    const bob = p.state === 'seated' ? 0 : Math.abs(Math.sin(p.bobPhase)) * 3;
    const y = p.y * ch - bob;
    const sprKey = getPatronSpriteKey(p);
    const usedSprite = drawFloorChibi(sprKey, x, y, Math.round((p.isPicky ? 50 : 46) * sp), p.facing, '');
    if (!usedSprite) {
      drawChibiSprite(x, y, p.robe, p.trim, p.hair, '', false, p.facing);
      if (p.isPicky) {
        ctx.fillStyle = '#f0ca72';
        ctx.strokeStyle = '#3b2318';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x - 5, y - 35);
        ctx.lineTo(x - 3, y - 41);
        ctx.lineTo(x, y - 37);
        ctx.lineTo(x + 3, y - 41);
        ctx.lineTo(x + 5, y - 35);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }
  }

  function renderScene() {
    if (!ctx) return;
    ctx.clearRect(0, 0, cw, ch);

    drawArchitecture();
    drawStaircase();
    drawLanterns();
    drawKitchen();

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

    drawParticles();

    // Subtle day -> dusk lantern lighting wash across weeks 1..4
    const wk = Math.max(1, Math.min(4, Number(state.week) || 1));
    if (wk === 3) {
      ctx.fillStyle = 'rgba(255, 168, 60, 0.05)';
      ctx.fillRect(0, 0, cw, ch);
    } else if (wk === 4) {
      ctx.fillStyle = 'rgba(36, 18, 10, 0.14)';
      ctx.fillRect(0, 0, cw, ch);
    }
  }

  // ── Hit-Testing & Redesigned Floating Parchment Order Slip (點單) ──
  function hitTestTable(px, py) {
    const active = getActiveTables();
    for (let i = active.length - 1; i >= 0; i--) {
      const t = active[i];
      const tx = t.x * cw;
      const ty = t.y * ch;
      const dx = (px - tx) / 48;
      const dy = (py - ty) / 32;
      if (dx * dx + dy * dy <= 1) return t;
    }
    return null;
  }

  function positionOrderSlip(tbl) {
    if (!slipEl || !tbl) return;
    const slipW = Math.min(slipEl.offsetWidth || 228, Math.max(168, cw - 20));
    const slipH = slipEl.offsetHeight || 200;
    const gap = cw < 520 ? 14 : 48;
    let left = tbl.x * cw + gap;
    if (left + slipW > cw - 10) left = tbl.x * cw - slipW - gap;
    left = clamp(left, 10, Math.max(10, cw - slipW - 10));
    const toastLayer = document.getElementById('event-toast-layer');
    const hasToast = Boolean(toastLayer && toastLayer.querySelector('.event-toast'));
    const minTop = hasToast ? 68 : 10;
    const top = clamp(tbl.y * ch - slipH * 0.5, minTop, Math.max(minTop, ch - slipH - 10));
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
      slipEl.className = 'order-slip order-slip-scroll';
      slipLayer.appendChild(slipEl);
    }

    const isPicky = Boolean(tbl.patron && tbl.patron.isPicky);
    const payMult = isPicky ? 1.6 : 1;
    const totalBill = tbl.orders.reduce(function (sum, ord) {
      return sum + Math.round(ord.dish.price * payMult);
    }, 0) + (tbl.manualBonusTotal || 0);

    let statusLabel = '空桌候客';
    let statusClass = 'status-empty';
    let actionHtml = '<button type="button" class="btn btn-jade btn-sm" data-action="invite-guest">招呼入座</button>';

    if (tbl.status === 'walking_in') {
      statusLabel = '入座中 (' + tbl.patrons.length + '人)';
      statusClass = 'status-waiting_order';
      actionHtml = '';
    } else if (tbl.status === 'no_stock') {
      statusLabel = '缺料停炊';
      statusClass = 'status-no_stock';
      actionHtml = '<button type="button" class="btn btn-sm" data-action="open-suppliers">前往採購食材</button>';
    } else if (tbl.status === 'seated_waiting_order') {
      statusLabel = '候客點菜 (' + tbl.patrons.length + '人)';
      statusClass = 'status-waiting_order';
      actionHtml = '<button type="button" class="btn btn-sm" data-action="nudge-order">立即點單</button>';
    } else if (tbl.status === 'waiting_food') {
      const readyOrd = tbl.orders.find(function (o) { return o.status === 'ready'; });
      statusLabel = readyOrd ? '有菜待送' : '後廚烹調中';
      statusClass = readyOrd ? 'status-ready' : 'status-cooking';
      actionHtml = readyOrd
        ? '<button type="button" class="btn btn-jade btn-sm" data-action="rush-dish" data-uid="' + escapeHtml(readyOrd.uid) + '">急送上菜</button>'
        : '<button type="button" class="btn btn-sm" data-action="nudge-order">催促後廚</button>';
    } else if (tbl.status === 'eating') {
      statusLabel = '享用佳餚';
      statusClass = 'status-eating';
      actionHtml = '';
    } else if (tbl.status === 'paying') {
      statusLabel = '等候結帳';
      statusClass = 'status-paying';
      actionHtml = '<button type="button" class="btn btn-jade btn-sm" data-action="collect-bill">立即結帳</button>';
    }

    const itemsHtml = tbl.orders.length
      ? tbl.orders.map(function (ord) {
          const stTxt = ord.status === 'cooking'
            ? ('烹調 ' + Math.ceil(ord.cookTimer) + 's')
            : ord.status === 'ready'
              ? '待送'
              : ord.status === 'picking' || ord.status === 'delivering'
                ? '端送中'
                : '已上';
          const stCls = ord.status === 'ready' ? 'is-ready' : ord.status === 'served' ? 'is-served' : '';
          const dSrc = (window.TeahouseAssets && typeof window.TeahouseAssets.getDishArt === 'function')
            ? window.TeahouseAssets.getDishArt(ord.dish.id)
            : null;
          return (
            '<div class="slip-dish-row">' +
              (dSrc ? '<img class="slip-dish-mini" src="' + escapeHtml(dSrc) + '" alt="" decoding="async" onerror="this.style.display=\'none\'" />' : '') +
              '<span class="slip-dish-name">' + escapeHtml(ord.dish.name) + '</span>' +
              '<span class="slip-dish-st ' + stCls + '">' + stTxt + '</span>' +
            '</div>'
          );
        }).join('')
      : '<div class="slip-empty-note">' + (tbl.patron ? '尚未點單…' : '空席候客中') + '</div>';

    let patienceHtml = '';
    if (tbl.patron && (tbl.status === 'seated_waiting_order' || tbl.status === 'waiting_food' || tbl.status === 'no_stock')) {
      const pPct = tbl.patron.maxPatience > 0 ? clamp((tbl.patron.patience / tbl.patron.maxPatience) * 100, 0, 100) : 0;
      const pCls = pPct > 50 ? '' : pPct > 24 ? 'patience-mid' : 'patience-low';
      patienceHtml = '<div class="slip-progress"><div class="slip-progress-fill ' + pCls + '" style="width:' + pPct.toFixed(0) + '%"></div></div>';
    }

    // Re-wire borderless chibi patron portraits + customer movement state icons
    let partyStripHtml = '';
    if (tbl.patrons && tbl.patrons.length && window.TeahouseAssets) {
      const avatarsHtml = tbl.patrons.slice(0, 4).map(function (pt) {
        const src = typeof window.TeahouseAssets.getPatronAvatar === 'function'
          ? window.TeahouseAssets.getPatronAvatar(pt)
          : null;
        return src
          ? '<img class="slip-patron-mini" src="' + escapeHtml(src) + '" alt="' + escapeHtml(pt.title) + '" decoding="async" onerror="this.style.display=\'none\'" />'
          : '';
      }).join('');
      const leadTitle = tbl.patrons[0].title || '茶客';
      const countText = tbl.patrons.length > 1 ? (leadTitle + ' 等 ' + tbl.patrons.length + ' 人') : leadTitle;
      partyStripHtml =
        '<div class="slip-party-strip">' +
          '<div class="slip-party-avatars">' + avatarsHtml + '</div>' +
          '<div class="slip-party-meta">' + escapeHtml(countText) + '</div>' +
        '</div>';
    }

    let moveIconHtml = '';
    if (tbl.patron && window.TeahouseAssets && typeof window.TeahouseAssets.getMovementArt === 'function') {
      const pRatioNow = tbl.patron.maxPatience > 0 ? tbl.patron.patience / tbl.patron.maxPatience : 1;
      const moveKey = tbl.status === 'walking_in'
        ? (isPicky ? 'vip_enter' : 'enter')
        : tbl.status === 'seated_waiting_order'
          ? 'seat'
          : (tbl.status === 'waiting_food' || tbl.status === 'no_stock')
            ? (pRatioNow < 0.35 ? 'angry' : 'wait')
            : tbl.status === 'eating'
              ? 'eat'
              : tbl.status === 'paying'
                ? 'pay'
                : 'happy';
      const mSrc = window.TeahouseAssets.getMovementArt('customer', moveKey);
      if (mSrc) {
        moveIconHtml = '<img class="slip-move-icon" src="' + escapeHtml(mSrc) + '" alt="" decoding="async" onerror="this.style.display=\'none\'" />';
      }
    }

    slipEl.innerHTML =
      '<div class="order-slip-head">' +
        '<div class="order-slip-title">' + tbl.id + '桌 · 點單</div>' +
        '<button type="button" class="order-slip-close" data-action="close-slip" aria-label="關閉點單">✕</button>' +
      '</div>' +
      '<div class="order-slip-body">' +
        '<div class="slip-status-row">' +
          '<span class="order-slip-status ' + statusClass + ' inline-art-row">' + moveIconHtml + statusLabel + '</span>' +
          (isPicky ? '<span class="slip-vip-badge">貴客×1.6</span>' : '') +
        '</div>' +
        partyStripHtml +
        '<div class="slip-dish-list">' + itemsHtml + '</div>' +
        patienceHtml +
        '<div class="slip-total-row"><span>合計</span><strong>🪙 ' + totalBill + ' 文</strong></div>' +
        (actionHtml ? '<div class="order-slip-actions">' + actionHtml + '</div>' : '') +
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
    if (action === 'rush-dish') {
      const uid = btn.getAttribute('data-uid');
      if (uid) dispatchReadyDish(uid);
      return;
    }
    if (!tbl) return;

    if (action === 'invite-guest' && tbl.status === 'empty') {
      if (spawnPatron(tbl)) {
        spawnBubble('客官裡面請！', tbl.x, tbl.y - 0.08, 'order');
        renderOrderSlip();
      }
    } else if (action === 'open-suppliers') {
      if (typeof onOpenSuppliersCb === 'function') onOpenSuppliersCb();
    } else if (action === 'nudge-order') {
      if (tbl.status === 'seated_waiting_order') {
        startCookingForTable(tbl, '掌櫃');
      } else if (tbl.status === 'waiting_food') {
        tbl.orders.forEach(function (ord) {
          if (ord.status === 'cooking') {
            ord.cookTimer = Math.max(0, ord.cookTimer - 2.0);
            if (ord.cookTimer <= 0) {
              ord.status = 'ready';
              ord.readyAge = 0;
            }
          }
        });
        syncTableSummary(tbl);
        if (tbl.patron && !tbl.patron.calmUsed) {
          tbl.patron.calmUsed = true;
          tbl.patron.patience = Math.min(tbl.patron.maxPatience, tbl.patron.patience + 2.5);
          tbl.patron.warnedAngry = false;
        }
        spawnBubble('客官稍候，馬上就來！', tbl.x, tbl.y - 0.08, 'order');
      }
      renderOrderSlip();
      if (typeof onHudUpdateCb === 'function') onHudUpdateCb();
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
      if (window.TeahouseAudio && typeof window.TeahouseAudio.playSfx === 'function') {
        window.TeahouseAudio.playSfx('paper');
      }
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
    if (window.TeahousePinball && typeof window.TeahousePinball.isActive === 'function' && window.TeahousePinball.isActive()) return true;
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
    particles.length = 0;
    wokSparkTimer = 0;
    tables.forEach(function (t) {
      t.status = 'empty';
      t.patrons = [];
      t.patron = null;
      t.orders = [];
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
      t.manualBonusTotal = 0;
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
    isPaused: isFloorPaused,
    getReadyQueue: getReadyQueue,
    dispatchReadyDish: dispatchReadyDish,
    getStaffActivityMap: getStaffActivityMap
  };
})();
