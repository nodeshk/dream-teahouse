(function () {
  'use strict';

  const SAVE_KEY = 'dream_teahouse_save_v1';
  const RANKS = ['F', 'E', 'D', 'C', 'B', 'A', 'S', 'SS'];
  const RANK_SALARY = { F: 180, E: 220, D: 270, C: 340, B: 430, A: 550, S: 700, SS: 900 };
  const CLASS_SCORE_CAP = { F: 100, E: 180, D: 280, C: 400, B: 550, A: 720, S: 920, SS: 9999 };
  const CLASS_UPGRADE_COST = { F: 500, E: 750, D: 950, C: 5000, B: 18000, A: 50000, S: 2000000 };
  const COPPER_PER_SILVER = 1000;
  const SILVER_PER_GOLD = 1000;
  const COPPER_PER_GOLD = COPPER_PER_SILVER * SILVER_PER_GOLD;
  const CLASS_RENT = { F: 500, E: 800, D: 1200, C: 1800, B: 2600, A: 3800, S: 5200, SS: 7500 };
  const CLASS_LIMITS = {
    F: { tables: 3, maxChefs: 2, maxWaiters: 3, maxStock: 20, farmSlots: 6 },
    E: { tables: 4, maxChefs: 3, maxWaiters: 4, maxStock: 30, farmSlots: 12 },
    D: { tables: 5, maxChefs: 3, maxWaiters: 5, maxStock: 40, farmSlots: 18 },
    C: { tables: 6, maxChefs: 4, maxWaiters: 5, maxStock: 55, farmSlots: 24 },
    B: { tables: 7, maxChefs: 4, maxWaiters: 6, maxStock: 70, farmSlots: 30 },
    A: { tables: 8, maxChefs: 5, maxWaiters: 6, maxStock: 90, farmSlots: 36 },
    S: { tables: 9, maxChefs: 5, maxWaiters: 7, maxStock: 115, farmSlots: 36 },
    SS: { tables: 10, maxChefs: 6, maxWaiters: 8, maxStock: 150, farmSlots: 36 }
  };
  const DISH_MAX_LEVEL = 10;
  const WEEK_DURATION_SEC = 18;
  const FARM_TOTAL_PLOTS = 36;
  const FARM_GROW_INTERVAL_MS = 3600000;
  const FARM_SUDOKU_LIMIT_SEC = 300;
  const FARM_PLOT_READY_CAP = 24;
  const TETRIS_SURVIVE_SEC = 300;
  const TETRIS_DROP_MS = 200;
  const SPICE_TETRIS_PER_RANK = 2;
  const NEWSPAPER_AD_PER_RANK = 5;
  const BANK_LOANS_PER_RANK = 2;
  const STOCK_BASE_PRICES = { fish: 120, pig: 95, cow: 180, plant: 70, spice: 150 };
  const BANK_LOAN_TIERS = {
    F: { amount: 800, rate: 0.12 },
    E: { amount: 1500, rate: 0.105 },
    D: { amount: 3000, rate: 0.09 },
    C: { amount: 10000, rate: 0.075 },
    B: { amount: 30000, rate: 0.06 },
    A: { amount: 100000, rate: 0.045 },
    S: { amount: 1500000, rate: 0.03 },
    SS: { amount: 5000000, rate: 0.02 }
  };

  const NEWSPAPER_STORIES = {
    fish: [
      {
        headline: '江南海味大豐收！京華食客爭嚐名鮮',
        subline: '漁船滿載入港，各家酒樓海鮮菜品一位難求，掌櫃不妨趁勢備足海貨。'
      },
      {
        headline: '太白樓詩會點評：海鮮料理奪得本月魁首',
        subline: '文人墨客盛讚海鮮甘甜，城中茶樓海鮮銷量直線攀升。'
      }
    ],
    pig: [
      {
        headline: '名士撰寫《燉肉賦》，東坡風味風靡全城',
        subline: '肥而不膩的佳餚成為街談巷議焦點，豬肉菜品買氣暢旺。'
      },
      {
        headline: '城東廟會開市，糖醋排骨飄香十里',
        subline: '八方旅人湧入市集，紛紛點名要嚐一盤酥脆酸甜的豬肉招牌菜。'
      }
    ],
    cow: [
      {
        headline: '邊關駿馬驛道暢通，塞北黃牛肉口碑暴漲',
        subline: '行商鏢師絡繹不絕，大碗牛肉麵與蔥爆牛肉成了最搶手的硬菜。'
      },
      {
        headline: '秋風漸起進補熱潮，紅燒牛肉連日熱賣',
        subline: '食客們偏愛醇厚暖胃之味，提前補貨牛肉方能應付洶湧人潮。'
      }
    ],
    plant: [
      {
        headline: '國子監雅集倡導清淡養生，時令瓜菜大行其道',
        subline: '清爽翠綠的瓜菜與麻婆豆腐意外成為老少皆宜的熱門首選。'
      },
      {
        headline: '百草農莊雨潤豐收，鮮嫩瓜菜引爆清雅食尚',
        subline: '講究鮮脆原味的賓客倍增，瓜菜料理迎來本季最旺買氣。'
      }
    ],
    spice: [
      {
        headline: '西域商隊抵達京師，珍稀香料席捲茶樓後廚',
        subline: '椒麻濃香挑動食客味蕾，香料入菜的招牌佳餚日日售罄。'
      },
      {
        headline: '夜市麻辣風潮盛行，十三香與椒麻味成為新寵',
        subline: '年輕食客與江湖豪傑爭相點單，不妨提前備足西域香料！'
      }
    ]
  };

  const ING_KEYS = ['fish', 'pig', 'cow', 'plant', 'spice'];
  const ING_LABELS = { fish: '海鮮', pig: '豬肉', cow: '牛肉', plant: '瓜菜', spice: '香料' };

  const SPEED_MODES = [
    { value: 1, label: '1x', icon: '▶' },
    { value: 2, label: '2x', icon: '⏩' },
    { value: 0, label: '暫停', icon: '⏸' }
  ];

  const WATER_MARGIN_POOL = ['宋江', '林沖', '燕青', '孫二娘', '李逵', '張青', '顧大嫂', '柴進', '花榮', '吳用'];
  const RED_CHAMBER_POOL = ['薛寶釵', '晴雯', '襲人', '史湘雲', '紫鵑', '探春', '迎春', '惜春', '香菱', '平兒'];

  const RANDOM_EVENTS = [
    {
      title: '食神密探突訪',
      desc: '一位神秘食客點了招牌菜，似乎正在暗中評分。',
      options: [
        { label: '由最資深廚師親手掌勺 (檢定: 廚師技藝)', check: 'chef_skill', target: 28, okMoney: 450, okScore: 22, failScore: -15 },
        { label: '贈送精選茶點示好 (花費 250 銅錢)', cost: 250, okMoney: 200, okScore: 14, failScore: -5 }
      ]
    },
    {
      title: '醉漢大鬧茶樓',
      desc: '一名醉客拍桌喧嘩，周圍客人準備離席。',
      options: [
        { label: '派跑堂上前安撫協調 (檢定: 跑堂管理)', check: 'waiter_mgmt', target: 26, okMoney: 180, okScore: 18, failScore: -18 },
        { label: '請後廚護衛協同勸離 (檢定: 廚師團隊)', check: 'chef_team', target: 25, okMoney: 120, okScore: 14, failScore: -14 },
        { label: '請官差前來維持秩序 (花費 200 銅錢)', cost: 200, okMoney: 0, okScore: 10, failScore: -6 }
      ]
    },
    {
      title: '官府衛生稽查',
      desc: '差役前來檢查後廚與食材儲備。',
      options: [
        { label: '配合盤點食材與菜譜 (檢定: 廚師知識)', check: 'chef_know', target: 20, okMoney: 200, okScore: 16, failScore: -16 },
        { label: '現場徹底清潔整頓 (花費 300 銅錢)', cost: 300, okMoney: 0, okScore: 12, failScore: -5 }
      ]
    },
    {
      title: '商幫包場設宴',
      desc: '一支富商車隊臨時要求包下半廳設宴，報酬豐厚但考驗翻桌腳程！',
      options: [
        { label: '全力接單飛速上菜 (檢定: 跑堂速度)', check: 'waiter_spd', target: 32, okMoney: 520, okScore: 24, failScore: -18 },
        { label: '婉拒包場維持常客品質 (穩妥無風險)', safe: true, okMoney: 40, okScore: 4, failScore: 0 }
      ]
    },
    {
      title: '名士題詩雅集',
      desc: '城中詩社有意在本樓舉辦品茗題詩會，若籌辦得體將聲名大噪。',
      options: [
        { label: '動員前廳雅緻接待 (檢定: 跑堂團隊)', check: 'waiter_team', target: 26, okMoney: 220, okScore: 28, failScore: -14 },
        { label: '贊助上等徽墨與茶點 (花費 180 銅錢)', cost: 180, okMoney: 0, okScore: 16, failScore: -6 }
      ]
    },
    {
      title: '灶台突發火勢',
      desc: '旺火快炒時油鍋突然竄起火苗，必須立刻穩住局面！',
      options: [
        { label: '廚師聯手撲滅火勢 (檢定: 廚師團隊)', check: 'chef_team', target: 24, okMoney: 150, okScore: 18, failScore: -20 },
        { label: '停火修繕並更換灶具 (花費 260 銅錢)', cost: 260, okMoney: 0, okScore: 10, failScore: -8 }
      ]
    },
    {
      title: '行商推銷陳年珍茗',
      desc: '一位茶商帶著陳年烏龍登門兜售，不知是稀世珍品還是以次充好。',
      options: [
        { label: '憑眼力與口才砍價收購 (檢定: 跑堂管理)', check: 'waiter_mgmt', target: 30, okMoney: 360, okScore: 16, failScore: -12 },
        { label: '照價小批購置試泡 (花費 220 銅錢)', cost: 220, okMoney: 80, okScore: 18, failScore: -6 }
      ]
    }
  ];

  function createInitialState() {
    return {
      restaurantName: '有間茶樓',
      month: 1,
      week: 1,
      weekProgress: 0,
      speed: 1,
      money: 3500,
      restClass: 'F',
      score: 20,
      ambience: 10,
      pendingSupplierBill: 0,
      monthlyRevenue: 0,
      monthlyDishesSold: 0,
      stock: { fish: 12, pig: 14, cow: 10, plant: 18, spice: 14 },
      trends: {
        headline: '開張大吉！城中食客慕名而來。',
        subline: '四方賓客慕名而至，正是打響茶樓招牌的絕佳良機。',
        mult: { fish: 1.0, pig: 1.0, cow: 1.0, plant: 1.0, spice: 1.0 }
      },
      suppliers: {
        fish: { id: 'fish', icon: '⚓', district: '南灣碼頭', name: '浪裡魚行', rank: 'D', unlocked: false, unitCost: 38, qty: 10, boss: '漁霸黑龍', bossHp: 120, bossAtk: 18, bossSpd: 16, questTitle: '碼頭漁霸之亂', questDesc: '擊敗霸佔碼頭的「漁霸黑龍」，即可暢通海鮮水路供應！' },
        pig: { id: 'pig', icon: '🏮', district: '青石市集', name: '張記肉舖', rank: 'E', unlocked: false, unitCost: 32, qty: 10, boss: '市集惡霸', bossHp: 100, bossAtk: 15, bossSpd: 14, questTitle: '市集惡霸收租', questDesc: '驅離橫行青石街的「市集惡霸」，協助張記肉舖恢復供貨！' },
        cow: { id: 'cow', icon: '⛰', district: '邊關牛市', name: '塞北牧場', rank: 'C', unlocked: false, unitCost: 52, qty: 10, boss: '草原牛王', bossHp: 155, bossAtk: 22, bossSpd: 12, questTitle: '狂暴牛王闖關', questDesc: '制伏受驚狂奔的「草原牛王」，打通塞北上等牛肉商道！' },
        plant: { id: 'plant', icon: '🌿', district: '百草菜園', name: '青翠農莊', rank: 'E', unlocked: false, unitCost: 20, qty: 12, boss: '山野毒菇怪', bossHp: 95, bossAtk: 14, bossSpd: 18, questTitle: '山野毒菇作祟', questDesc: '清除侵擾田畦的「山野毒菇怪」，確保時令瓜菜源源不斷！' },
        spice: { id: 'spice', icon: '🌶', district: '西域香市', name: '天香商行', rank: 'D', unlocked: false, unitCost: 35, qty: 10, boss: '大漠盜賊頭目', bossHp: 130, bossAtk: 19, bossSpd: 17, questTitle: '香道商隊遇劫', questDesc: '擊退劫持香料商隊的「大漠盜賊頭目」，即可解鎖西域香料穩定供貨！' }
      },
      decorations: [
        { id: 'lantern', supplier: '蘇州花燈坊', rank: 'F', unlockRank: 'F', name: '大紅宮燈', cost: 450, ambience: 8, scoreBonus: 10, bought: false },
        { id: 'screen', supplier: '江南屏風社', rank: 'D', unlockRank: 'D', name: '山水屏風', cost: 900, ambience: 14, scoreBonus: 18, bought: false },
        { id: 'guzheng', supplier: '姑蘇雅樂齋', rank: 'B', unlockRank: 'B', name: '古箏雅座', cost: 1600, ambience: 22, scoreBonus: 28, bought: false },
        { id: 'porcelain', supplier: '景德鎮茶器坊', rank: 'S', unlockRank: 'S', name: '青花名瓷茶具', cost: 2400, ambience: 30, scoreBonus: 40, bought: false }
      ],
      menu: [
        { id: 'd8', name: '清炒時蔬', rank: 'F', cat: 'plant', ingredients: ['plant'], complexity: '簡易快炒', price: 82, level: 1, unlocked: true, enabled: true, sold: 0 },
        { id: 'd7', name: '麻婆豆腐', rank: 'F', cat: 'plant', ingredients: ['plant', 'spice'], complexity: '家常辣炒', price: 102, level: 1, unlocked: true, enabled: true, sold: 0 },
        { id: 'd4', name: '糖醋排骨', rank: 'E', cat: 'pig', ingredients: ['pig', 'spice'], complexity: '掛糊收汁', price: 132, level: 1, unlocked: false, enabled: false, sold: 0 },
        { id: 'd3', name: '東坡肉', rank: 'D', cat: 'pig', ingredients: ['pig', 'plant', 'spice'], complexity: '文火慢燉', price: 158, level: 1, unlocked: false, enabled: false, sold: 0 },
        { id: 'd9', name: '椒麻口水雞', rank: 'C', cat: 'spice', ingredients: ['spice', 'plant'], complexity: '秘製淋汁', price: 162, level: 1, unlocked: false, enabled: false, sold: 0 },
        { id: 'd5', name: '紅燒牛肉麵', rank: 'C', cat: 'cow', ingredients: ['cow', 'plant', 'spice'], complexity: '熬湯紅燒', price: 178, level: 1, unlocked: false, enabled: false, sold: 0 },
        { id: 'd6', name: '蔥爆牛肉', rank: 'B', cat: 'cow', ingredients: ['cow', 'plant', 'spice'], complexity: '猛火搶鍋', price: 195, level: 1, unlocked: false, enabled: false, sold: 0 },
        { id: 'd1', name: '西湖醋魚', rank: 'A', cat: 'fish', ingredients: ['fish', 'plant', 'spice'], complexity: '精準控火', price: 220, level: 1, unlocked: false, enabled: false, sold: 0 },
        { id: 'd2', name: '水煮魚', rank: 'S', cat: 'fish', ingredients: ['fish', 'plant', 'spice', 'pig'], complexity: '熱油熗鍋', price: 255, level: 1, unlocked: false, enabled: false, sold: 0 },
        { id: 'd10', name: '十三香小龍蝦', rank: 'SS', cat: 'spice', ingredients: ['fish', 'spice', 'plant', 'pig', 'cow'], complexity: '皇家秘製', price: 320, level: 1, unlocked: false, enabled: false, sold: 0 }
      ],
      farm: {
        plots: createInitialFarmPlots()
      },
      spiceWorkshop: {
        level: 0,
        lastGrowthAt: 0,
        ready: 0,
        usesByRank: {}
      },
      newspaperAds: {
        usesByRank: {},
        totalAds: 0
      },
      bank: createInitialBankState(),
      chefs: [
        { id: 'c1', name: '魯智深', role: 'chef', stats: { spd: 24, skill: 32, knowledge: 22, teamwork: 28 }, salary: 310, exp: 0 },
        { id: 'c2', name: '武松', role: 'chef', stats: { spd: 28, skill: 35, knowledge: 18, teamwork: 24 }, salary: 310, exp: 0 }
      ],
      waiters: [
        { id: 'w1', name: '林黛玉', role: 'waiter', stats: { spd: 32, skill: 28, management: 22, teamwork: 24 }, salary: 270, exp: 0 },
        { id: 'w2', name: '賈寶玉', role: 'waiter', stats: { spd: 30, skill: 24, management: 26, teamwork: 30 }, salary: 270, exp: 0 },
        { id: 'w3', name: '王熙鳳', role: 'waiter', stats: { spd: 36, skill: 30, management: 40, teamwork: 26 }, salary: 270, exp: 0 }
      ],
      eventLog: ['茶樓開張，歡迎掌櫃蒞臨。'],
      lastSavedAt: null,
      activeEvent: null,
      battle: null,
      _currentEvent: null
    };
  }

  const state = createInitialState();

  function avgStats(stats) {
    const vals = Object.values(stats);
    if (!vals.length) return 0;
    return vals.reduce(function (a, b) { return a + b; }, 0) / vals.length;
  }

  function calcRank(stats) {
    const avg = Math.max(0, Math.min(100, avgStats(stats)));
    const idx = Math.min(RANKS.length - 1, Math.floor(avg / 12.5));
    return RANKS[idx];
  }

  function calcStaffSalary(staff) {
    const rank = calcRank(staff.stats || {});
    const base = RANK_SALARY[rank] || RANK_SALARY.F;
    return base + (staff.role === 'chef' ? 40 : 0);
  }

  function getClassLimits(rank) {
    const key = rank || state.restClass;
    return CLASS_LIMITS[key] || CLASS_LIMITS.F;
  }

  function createInitialFarmPlots() {
    const plots = [];
    for (let i = 0; i < FARM_TOTAL_PLOTS; i++) {
      plots.push({ unlocked: false, lastGrowthAt: 0, ready: 0 });
    }
    return plots;
  }

  function createInitialBankState() {
    const stocks = {};
    ING_KEYS.forEach(function (k) {
      const base = STOCK_BASE_PRICES[k] || 100;
      stocks[k] = {
        price: base,
        prevPrice: base,
        shares: 0,
        avgCost: 0,
        history: [base, base, base]
      };
    });
    return {
      stocks: stocks,
      loans: [],
      loanUsesByRank: {}
    };
  }

  function isDecorUnlocked(decor, restClass) {
    if (!decor) return false;
    const req = decor.unlockRank || decor.rank || 'F';
    const curIdx = RANKS.indexOf(restClass || state.restClass);
    const reqIdx = RANKS.indexOf(req);
    return curIdx >= (reqIdx < 0 ? 0 : reqIdx);
  }

  function getDishIngredients(dish) {
    if (dish && Array.isArray(dish.ingredients) && dish.ingredients.length) {
      return dish.ingredients;
    }
    return dish && dish.cat ? [dish.cat] : [];
  }

  function isDishRankReached(dish, restClass) {
    const req = (dish && dish.rank) || 'F';
    const curIdx = RANKS.indexOf(restClass || state.restClass);
    const reqIdx = RANKS.indexOf(req);
    return curIdx >= (reqIdx < 0 ? 0 : reqIdx);
  }

  function hasDishStock(dish) {
    const ings = getDishIngredients(dish);
    if (!ings.length) return false;
    return ings.every(function (k) {
      return (state.stock[k] || 0) > 0;
    });
  }

  function getDishMinStock(dish) {
    const ings = getDishIngredients(dish);
    if (!ings.length) return 0;
    let minVal = Infinity;
    ings.forEach(function (k) {
      const q = Math.max(0, Number(state.stock[k]) || 0);
      if (q < minVal) minVal = q;
    });
    return minVal === Infinity ? 0 : minVal;
  }

  function consumeDishStock(dish, count) {
    const qty = Math.max(1, Number(count) || 1);
    getDishIngredients(dish).forEach(function (k) {
      state.stock[k] = Math.max(0, (Number(state.stock[k]) || 0) - qty);
    });
  }

  function splitCurrency(totalCopper) {
    const raw = Math.trunc(Number(totalCopper) || 0);
    const sign = raw < 0 ? -1 : 1;
    let abs = Math.abs(raw);
    const gold = Math.floor(abs / COPPER_PER_GOLD);
    abs -= gold * COPPER_PER_GOLD;
    const silver = Math.floor(abs / COPPER_PER_SILVER);
    const copper = abs - silver * COPPER_PER_SILVER;
    return { sign: sign, gold: gold, silver: silver, copper: copper };
  }

  function formatCurrency(totalCopper) {
    const s = splitCurrency(totalCopper);
    const parts = [];
    if (s.gold > 0) parts.push(s.gold.toLocaleString('zh-Hant') + '金');
    if (s.silver > 0) parts.push(s.silver + '銀');
    if (s.copper > 0 || !parts.length) parts.push(s.copper + '銅');
    return (s.sign < 0 ? '-' : '') + parts.join(' ');
  }

  function getUpgradeCurrencyTier(rank) {
    const idx = RANKS.indexOf(rank || state.restClass);
    if (idx < 3) return 'copper'; // F, E, D (< C)
    if (idx < 6) return 'silver'; // C, B, A (< S)
    return 'gold'; // S, SS
  }

  function formatTierCost(copperAmount, rank) {
    const tier = getUpgradeCurrencyTier(rank);
    const amt = Math.max(0, Math.round(Number(copperAmount) || 0));
    if (tier === 'gold') {
      const g = Math.max(1, Math.round(amt / COPPER_PER_GOLD));
      return g.toLocaleString('zh-Hant') + '金';
    }
    if (tier === 'silver') {
      const s = Math.max(1, Math.round(amt / COPPER_PER_SILVER));
      return s.toLocaleString('zh-Hant') + '銀';
    }
    return amt.toLocaleString('zh-Hant') + '銅';
  }

  function getDishUpgradeCost(dish) {
    const lv = Math.max(1, Number(dish && dish.level) || 1);
    const rank = (dish && dish.rank) || 'F';
    const rankIdx = Math.max(0, RANKS.indexOf(rank));
    const tier = getUpgradeCurrencyTier(rank);
    if (tier === 'copper') {
      return Math.min(990, 120 + lv * 75 + rankIdx * 60);
    }
    if (tier === 'silver') {
      return (1 + Math.floor(lv * 0.6) + (rankIdx - 3)) * COPPER_PER_SILVER;
    }
    return (1 + Math.floor((lv - 1) / 3) + (rankIdx - 6)) * COPPER_PER_GOLD;
  }

  function getDishUpgradeDelta(dish) {
    return Math.max(12, Math.round(dish.price * 0.15));
  }

  const CN_MONTHS = ['正月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '冬月', '臘月'];
  const CN_WEEKS = ['第一週', '第二週', '第三週', '第四週'];
  const CN_DIGITS = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九'];

  function toChineseNumber(n) {
    const num = Math.max(1, Math.floor(Number(n) || 1));
    if (num < 10) return CN_DIGITS[num];
    if (num === 10) return '十';
    if (num < 20) return '十' + CN_DIGITS[num - 10];
    if (num < 100) {
      const tens = Math.floor(num / 10);
      const ones = num % 10;
      return CN_DIGITS[tens] + '十' + (ones ? CN_DIGITS[ones] : '');
    }
    return String(num);
  }

  function formatChineseMonth(month, includeFirstYear) {
    const m = Math.max(1, Math.floor(Number(month) || 1));
    const yearIdx = Math.floor((m - 1) / 12) + 1;
    const monthName = CN_MONTHS[(m - 1) % 12];
    if (yearIdx === 1) {
      return (includeFirstYear ? '元年 ' : '') + monthName;
    }
    return toChineseNumber(yearIdx) + '年 ' + monthName;
  }

  function formatChineseWeek(week) {
    const w = Math.max(1, Math.min(4, Math.floor(Number(week) || 1)));
    return CN_WEEKS[w - 1];
  }

  function formatChineseDate(month, week, includeFirstYear) {
    return formatChineseMonth(month, includeFirstYear) + ' ' + formatChineseWeek(week);
  }

  function formatNum(n) {
    return Math.floor(n).toLocaleString('zh-Hant');
  }

  function addLog(msg) {
    state.eventLog.unshift('[' + formatChineseMonth(state.month) + '·' + formatChineseWeek(state.week) + '] ' + msg);
    if (state.eventLog.length > 20) state.eventLog.pop();
  }

  function saveGame() {
    try {
      state.lastSavedAt = Date.now();
      const payload = {};
      Object.keys(state).forEach(function (key) {
        if (key === 'battle' || key === '_currentEvent') return;
        payload[key] = state[key];
      });
      window.localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
    } catch (e) {
      // Ignore storage quota or private browsing errors.
    }
  }

  function hasSaveGame() {
    try {
      const raw = window.localStorage.getItem(SAVE_KEY);
      if (!raw) return false;
      const parsed = JSON.parse(raw);
      return Boolean(parsed && typeof parsed === 'object');
    } catch (e) {
      return false;
    }
  }

  function getSaveSummary() {
    try {
      const raw = window.localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return null;
      return {
        restaurantName: typeof parsed.restaurantName === 'string' && parsed.restaurantName.trim() ? parsed.restaurantName : '有間茶樓',
        restClass: RANKS.indexOf(parsed.restClass) !== -1 ? parsed.restClass : 'F',
        month: Number(parsed.month) || 1,
        week: Number(parsed.week) || 1,
        money: Number(parsed.money) || 0,
        score: Number(parsed.score) || 0,
        lastSavedAt: Number(parsed.lastSavedAt) || null
      };
    } catch (e) {
      return null;
    }
  }

  function resetGame(customName) {
    const fresh = createInitialState();
    Object.keys(fresh).forEach(function (key) {
      state[key] = fresh[key];
    });
    if (typeof customName === 'string' && customName.trim()) {
      state.restaurantName = customName.trim().slice(0, 14);
    }
    try {
      window.localStorage.removeItem(SAVE_KEY);
    } catch (e) {
      // Ignore storage access errors.
    }
  }

  function loadGame() {
    try {
      const raw = window.localStorage.getItem(SAVE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return;

      const defaults = createInitialState();
      Object.keys(defaults).forEach(function (key) {
        if (key === 'battle' || key === '_currentEvent') {
          state[key] = null;
          return;
        }
        if (!(key in parsed) || parsed[key] === undefined || parsed[key] === null) {
          state[key] = defaults[key];
          return;
        }
        if (key === 'stock' && typeof parsed.stock === 'object') {
          state.stock = Object.assign({}, defaults.stock, parsed.stock);
        } else if (key === 'trends' && typeof parsed.trends === 'object') {
          state.trends = {
            headline: typeof parsed.trends.headline === 'string' ? parsed.trends.headline : defaults.trends.headline,
            subline: typeof parsed.trends.subline === 'string' ? parsed.trends.subline : defaults.trends.subline,
            mult: Object.assign({}, defaults.trends.mult, parsed.trends.mult || {})
          };
        } else if (key === 'weekProgress') {
          const wp = Number(parsed.weekProgress);
          state.weekProgress = isFinite(wp) ? Math.max(0, Math.min(0.99, wp)) : 0;
        } else if (key === 'monthlyRevenue' || key === 'monthlyDishesSold') {
          const n = Number(parsed[key]);
          state[key] = isFinite(n) && n >= 0 ? n : 0;
        } else if (key === 'suppliers' && typeof parsed.suppliers === 'object') {
          const mergedSuppliers = {};
          Object.keys(defaults.suppliers).forEach(function (sid) {
            mergedSuppliers[sid] = Object.assign({}, defaults.suppliers[sid], parsed.suppliers[sid] || {}, {
              questDesc: defaults.suppliers[sid].questDesc
            });
          });
          state.suppliers = mergedSuppliers;
        } else if (key === 'pendingSupplierBill') {
          if (typeof parsed.pendingSupplierBill === 'number') {
            state.pendingSupplierBill = parsed.pendingSupplierBill;
          } else if (typeof parsed.pendingSupplierCost === 'number') {
            state.pendingSupplierBill = parsed.pendingSupplierCost;
          } else {
            state.pendingSupplierBill = defaults.pendingSupplierBill;
          }
        } else if (key === 'decorations' && Array.isArray(parsed.decorations)) {
          const byId = {};
          parsed.decorations.forEach(function (item) {
            if (item && item.id) byId[item.id] = item;
          });
          state.decorations = defaults.decorations.map(function (def) {
            const saved = byId[def.id];
            return Object.assign({}, def, saved ? { bought: Boolean(saved.bought) } : {});
          });
        } else if (key === 'menu' && Array.isArray(parsed.menu)) {
          const byId = {};
          parsed.menu.forEach(function (d) {
            if (d && d.id) byId[d.id] = Object.assign({}, d, { level: Math.max(1, Number(d.level) || 1) });
          });
          const merged = defaults.menu.map(function (def) {
            const saved = byId[def.id];
            if (!saved) return Object.assign({}, def);
            const unlocked = typeof saved.unlocked === 'boolean' ? saved.unlocked : def.unlocked;
            return Object.assign({}, def, saved, {
              rank: def.rank,
              cat: def.cat,
              ingredients: def.ingredients.slice(),
              complexity: def.complexity,
              unlocked: unlocked,
              enabled: unlocked ? Boolean(saved.enabled) : false
            });
          });
          parsed.menu.forEach(function (d) {
            if (d && d.id && !defaults.menu.some(function (def) { return def.id === d.id; })) {
              const unlocked = typeof d.unlocked === 'boolean' ? d.unlocked : true;
              merged.push(Object.assign({}, d, {
                level: Math.max(1, Number(d.level) || 1),
                rank: d.rank || 'F',
                ingredients: Array.isArray(d.ingredients) && d.ingredients.length ? d.ingredients.slice() : (d.cat ? [d.cat] : []),
                complexity: d.complexity || '特色料理',
                unlocked: unlocked,
                enabled: unlocked ? Boolean(d.enabled) : false
              }));
            }
          });
          state.menu = merged;
        } else if (key === 'farm') {
          const savedPlots = (parsed.farm && Array.isArray(parsed.farm.plots)) ? parsed.farm.plots : [];
          state.farm = {
            plots: defaults.farm.plots.map(function (def, idx) {
              const p = savedPlots[idx];
              if (!p || typeof p !== 'object') return def;
              const unlocked = Boolean(p.unlocked);
              const ts = Number(p.lastGrowthAt);
              const readyNum = Number(p.ready);
              return {
                unlocked: unlocked,
                lastGrowthAt: isFinite(ts) && ts >= 0 ? ts : 0,
                ready: isFinite(readyNum) ? Math.max(0, Math.min(FARM_PLOT_READY_CAP, Math.floor(readyNum))) : 0
              };
            })
          };
        } else if (key === 'spiceWorkshop') {
          const sw = (parsed.spiceWorkshop && typeof parsed.spiceWorkshop === 'object') ? parsed.spiceWorkshop : {};
          const lv = Number(sw.level);
          const ts = Number(sw.lastGrowthAt);
          const readyNum = Number(sw.ready);
          const cleanUses = {};
          if (sw.usesByRank && typeof sw.usesByRank === 'object') {
            RANKS.forEach(function (rk) {
              const u = Number(sw.usesByRank[rk]);
              if (isFinite(u) && u > 0) {
                cleanUses[rk] = Math.min(SPICE_TETRIS_PER_RANK, Math.floor(u));
              }
            });
          }
          state.spiceWorkshop = {
            level: isFinite(lv) && lv >= 0 ? Math.floor(lv) : 0,
            lastGrowthAt: isFinite(ts) && ts >= 0 ? ts : 0,
            ready: isFinite(readyNum) ? Math.max(0, Math.min(FARM_PLOT_READY_CAP, Math.floor(readyNum))) : 0,
            usesByRank: cleanUses
          };
        } else if (key === 'newspaperAds') {
          const na = (parsed.newspaperAds && typeof parsed.newspaperAds === 'object') ? parsed.newspaperAds : {};
          const cleanAdUses = {};
          if (na.usesByRank && typeof na.usesByRank === 'object') {
            RANKS.forEach(function (rk) {
              const u = Number(na.usesByRank[rk]);
              if (isFinite(u) && u > 0) {
                cleanAdUses[rk] = Math.min(NEWSPAPER_AD_PER_RANK, Math.floor(u));
              }
            });
          }
          const totalNum = Number(na.totalAds);
          state.newspaperAds = {
            usesByRank: cleanAdUses,
            totalAds: isFinite(totalNum) && totalNum >= 0 ? Math.floor(totalNum) : 0
          };
        } else if (key === 'bank') {
          const bk = (parsed.bank && typeof parsed.bank === 'object') ? parsed.bank : {};
          const savedStocks = (bk.stocks && typeof bk.stocks === 'object') ? bk.stocks : {};
          const normStocks = {};
          ING_KEYS.forEach(function (k) {
            const base = STOCK_BASE_PRICES[k] || 100;
            const s = savedStocks[k] && typeof savedStocks[k] === 'object' ? savedStocks[k] : {};
            const price = isFinite(Number(s.price)) && Number(s.price) > 0 ? Math.round(Number(s.price)) : base;
            const prevPrice = isFinite(Number(s.prevPrice)) && Number(s.prevPrice) > 0 ? Math.round(Number(s.prevPrice)) : price;
            const shares = isFinite(Number(s.shares)) && Number(s.shares) >= 0 ? Math.floor(Number(s.shares)) : 0;
            const avgCost = isFinite(Number(s.avgCost)) && Number(s.avgCost) >= 0 ? Number(s.avgCost) : 0;
            const hist = Array.isArray(s.history) && s.history.length
              ? s.history.slice(-8).map(function (v) { return isFinite(Number(v)) && Number(v) > 0 ? Math.round(Number(v)) : base; })
              : [base, prevPrice, price];
            normStocks[k] = { price: price, prevPrice: prevPrice, shares: shares, avgCost: avgCost, history: hist };
          });
          const normLoans = Array.isArray(bk.loans)
            ? bk.loans.filter(function (l) { return l && isFinite(Number(l.remaining)) && Number(l.remaining) > 0; })
                .map(function (l) {
                  return {
                    id: String(l.id || ('loan_' + Date.now())),
                    rank: RANKS.indexOf(l.rank) !== -1 ? l.rank : 'F',
                    principal: Math.max(1, Math.round(Number(l.principal) || Number(l.remaining))),
                    remaining: Math.max(1, Math.round(Number(l.remaining))),
                    rate: isFinite(Number(l.rate)) && Number(l.rate) > 0 ? Number(l.rate) : 0.12,
                    monthTaken: Math.max(1, Math.floor(Number(l.monthTaken) || 1))
                  };
                })
            : [];
          const cleanLoanUses = {};
          if (bk.loanUsesByRank && typeof bk.loanUsesByRank === 'object') {
            RANKS.forEach(function (rk) {
              const u = Number(bk.loanUsesByRank[rk]);
              if (isFinite(u) && u > 0) {
                cleanLoanUses[rk] = Math.min(BANK_LOANS_PER_RANK, Math.floor(u));
              }
            });
          }
          state.bank = { stocks: normStocks, loans: normLoans, loanUsesByRank: cleanLoanUses };
        } else if ((key === 'chefs' || key === 'waiters') && Array.isArray(parsed[key])) {
          state[key] = parsed[key].map(function (p) {
            const item = Object.assign({}, p);
            item.exp = Math.max(0, Number(item.exp) || 0);
            item.salary = calcStaffSalary(item);
            return item;
          });
        } else if (key === 'activeEvent') {
          state.activeEvent = (parsed.activeEvent && typeof parsed.activeEvent === 'object' && Array.isArray(parsed.activeEvent.options))
            ? parsed.activeEvent
            : null;
        } else if (key === 'speed') {
          state.speed = [0, 1, 2].indexOf(parsed.speed) !== -1 ? parsed.speed : defaults.speed;
        } else {
          state[key] = parsed[key];
        }
      });
    } catch (e) {
      // Keep default initial state if saved data is corrupted.
    }
  }

  window.TeahouseState = {
    SAVE_KEY: SAVE_KEY,
    RANKS: RANKS,
    RANK_SALARY: RANK_SALARY,
    CLASS_SCORE_CAP: CLASS_SCORE_CAP,
    CLASS_UPGRADE_COST: CLASS_UPGRADE_COST,
    CLASS_RENT: CLASS_RENT,
    CLASS_LIMITS: CLASS_LIMITS,
    DISH_MAX_LEVEL: DISH_MAX_LEVEL,
    WEEK_DURATION_SEC: WEEK_DURATION_SEC,
    FARM_TOTAL_PLOTS: FARM_TOTAL_PLOTS,
    FARM_GROW_INTERVAL_MS: FARM_GROW_INTERVAL_MS,
    FARM_SUDOKU_LIMIT_SEC: FARM_SUDOKU_LIMIT_SEC,
    FARM_PLOT_READY_CAP: FARM_PLOT_READY_CAP,
    TETRIS_SURVIVE_SEC: TETRIS_SURVIVE_SEC,
    TETRIS_DROP_MS: TETRIS_DROP_MS,
    SPICE_TETRIS_PER_RANK: SPICE_TETRIS_PER_RANK,
    NEWSPAPER_AD_PER_RANK: NEWSPAPER_AD_PER_RANK,
    BANK_LOANS_PER_RANK: BANK_LOANS_PER_RANK,
    BANK_LOAN_TIERS: BANK_LOAN_TIERS,
    STOCK_BASE_PRICES: STOCK_BASE_PRICES,
    COPPER_PER_SILVER: COPPER_PER_SILVER,
    SILVER_PER_GOLD: SILVER_PER_GOLD,
    COPPER_PER_GOLD: COPPER_PER_GOLD,
    splitCurrency: splitCurrency,
    formatCurrency: formatCurrency,
    getUpgradeCurrencyTier: getUpgradeCurrencyTier,
    formatTierCost: formatTierCost,
    NEWSPAPER_STORIES: NEWSPAPER_STORIES,
    ING_KEYS: ING_KEYS,
    ING_LABELS: ING_LABELS,
    SPEED_MODES: SPEED_MODES,
    WATER_MARGIN_POOL: WATER_MARGIN_POOL,
    RED_CHAMBER_POOL: RED_CHAMBER_POOL,
    RANDOM_EVENTS: RANDOM_EVENTS,
    createInitialState: createInitialState,
    state: state,
    avgStats: avgStats,
    calcRank: calcRank,
    calcStaffSalary: calcStaffSalary,
    getClassLimits: getClassLimits,
    isDecorUnlocked: isDecorUnlocked,
    getDishIngredients: getDishIngredients,
    isDishRankReached: isDishRankReached,
    hasDishStock: hasDishStock,
    getDishMinStock: getDishMinStock,
    consumeDishStock: consumeDishStock,
    getDishUpgradeCost: getDishUpgradeCost,
    getDishUpgradeDelta: getDishUpgradeDelta,
    formatChineseMonth: formatChineseMonth,
    formatChineseWeek: formatChineseWeek,
    formatChineseDate: formatChineseDate,
    formatNum: formatNum,
    addLog: addLog,
    saveGame: saveGame,
    loadGame: loadGame,
    hasSaveGame: hasSaveGame,
    getSaveSummary: getSaveSummary,
    resetGame: resetGame
  };
})();
