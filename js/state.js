(function () {
  'use strict';

  const SAVE_KEY = 'dream_teahouse_save_v1';
  const RANKS = ['F', 'E', 'D', 'C', 'B', 'A', 'S', 'SS'];
  const RANK_LABELS = { F: '凡夫', E: '庸人', D: '平實', C: '能手', B: '出眾', A: '超群', S: '名家', SS: '絕代' };
  function formatRankLabel(rank) {
    return RANK_LABELS[rank] || String(rank || '凡夫');
  }
  const RESTAURANT_RANK_LABELS = { F: '茶攤', E: '茶鋪', D: '茶館', C: '茶居', B: '茶樓', A: '名樓', S: '金閣', SS: '御樓' };
  function formatRestRankLabel(rank) {
    return RESTAURANT_RANK_LABELS[rank] || String(rank || '茶攤');
  }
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
  const KITCHEN_EQUIPMENT_MAX_LEVEL = 10;
  const KITCHEN_EQUIP_UPGRADES_PER_RANK = 2;
  const KITCHEN_ROLE_KEYS = ['wok', 'prep', 'sauce', 'pass'];
  const KITCHEN_ROLES = {
    wok: {
      id: 'wok',
      name: '炒鍋',
      icon: '🔥',
      primaryStat: 'skill',
      secondaryStat: 'spd',
      statLabel: '技藝 / 速度',
      desc: '掌管猛火快炒、嗆鍋與主菜收汁，核心影響烹調速度。'
    },
    prep: {
      id: 'prep',
      name: '執碼',
      icon: '🔪',
      primaryStat: 'spd',
      secondaryStat: 'skill',
      statLabel: '速度 / 技藝',
      desc: '負責洗切配料、刀工切片與醃製備料，大幅縮短前置時間。'
    },
    sauce: {
      id: 'sauce',
      name: '打荷',
      icon: '🏺',
      primaryStat: 'knowledge',
      secondaryStat: 'skill',
      statLabel: '學識 / 技藝',
      desc: '專司高湯慢燉、醬料調配與香料掌控，複雜名菜必備職司。'
    },
    pass: {
      id: 'pass',
      name: '傳菜口',
      icon: '🛎️',
      primaryStat: 'teamwork',
      secondaryStat: 'spd',
      statLabel: '團隊 / 速度',
      desc: '掌理擺盤出餐與喊單交接，直接加速跑堂取菜與上菜速度。'
    }
  };
  const KITCHEN_ROLE_SEATS = {
    F: { wok: 2, prep: 1, sauce: 1, pass: 1 },
    E: { wok: 2, prep: 2, sauce: 1, pass: 1 },
    D: { wok: 2, prep: 2, sauce: 2, pass: 1 },
    C: { wok: 2, prep: 2, sauce: 2, pass: 2 },
    B: { wok: 3, prep: 2, sauce: 2, pass: 2 },
    A: { wok: 3, prep: 3, sauce: 2, pass: 2 },
    S: { wok: 3, prep: 3, sauce: 3, pass: 2 },
    SS: { wok: 4, prep: 3, sauce: 3, pass: 3 }
  };
  const WAITER_ROLE_KEYS = ['greet', 'serve', 'tea', 'cashier'];
  const WAITER_ROLES = {
    greet: {
      id: 'greet',
      name: '迎賓知客',
      icon: '👋',
      primaryStat: 'teamwork',
      secondaryStat: 'management',
      statLabel: '團隊 / 管理',
      desc: '招呼入座並協助點菜，提升點單速度與賓客耐心。'
    },
    serve: {
      id: 'serve',
      name: '跑堂端菜',
      icon: '🍵',
      primaryStat: 'spd',
      secondaryStat: 'skill',
      statLabel: '速度 / 技藝',
      desc: '專責傳遞菜餚，直接加速取菜與上菜服務速度。'
    },
    tea: {
      id: 'tea',
      name: '茶藝奉茶',
      icon: '🫖',
      primaryStat: 'skill',
      secondaryStat: 'teamwork',
      statLabel: '技藝 / 團隊',
      desc: '斟茶侍席舒緩客情，全面加成點單、端菜速度與耐心。'
    },
    cashier: {
      id: 'cashier',
      name: '帳房收銀',
      icon: '🧮',
      primaryStat: 'management',
      secondaryStat: 'spd',
      statLabel: '管理 / 速度',
      desc: '結算銀兩與清理桌面，直接加速結帳翻桌效率。'
    }
  };
  const WAITER_ROLE_SEATS = {
    F: { greet: 1, serve: 2, tea: 1, cashier: 1 },
    E: { greet: 2, serve: 2, tea: 1, cashier: 1 },
    D: { greet: 2, serve: 2, tea: 2, cashier: 1 },
    C: { greet: 2, serve: 3, tea: 2, cashier: 2 },
    B: { greet: 2, serve: 3, tea: 2, cashier: 2 },
    A: { greet: 3, serve: 3, tea: 2, cashier: 2 },
    S: { greet: 3, serve: 4, tea: 3, cashier: 2 },
    SS: { greet: 3, serve: 4, tea: 3, cashier: 3 }
  };
  const GUILD_MONTHLY_CANDIDATES = 3;
  const STAMINA_MIN = 100;
  const STAMINA_MAX = 200;
  const REST_AUTO_OFF_RATIO = 0.25;
  const REST_AUTO_ON_RATIO = 0.85;
  const YIHONG_SLOW_DRAIN_MULT = 0.6;
  const YIHONG_SLOW_DRAIN_SEC = 90;
  const YIHONG_REST_ACTIVITIES = [
    {
      id: 'breeze',
      icon: '🍃',
      name: '海棠聽風',
      subtitle: '清風茗茶 · 免銀快捷',
      vibe: '免銀／小憩',
      effectText: '體力 +20%（每人每週免銀 1 次）',
      restorePct: 0.20,
      slowDrainSec: 0,
      weeklyFreeLimit: true,
      costsByRank: { F: 0, E: 0, D: 0, C: 0, B: 0, A: 0, S: 0, SS: 0 }
    },
    {
      id: 'nap',
      icon: '🕯',
      name: '薰香午寐',
      subtitle: '焚香小憩 · 適中費用',
      vibe: '溫潤調養',
      effectText: '體力 +55%',
      restorePct: 0.55,
      slowDrainSec: 0,
      weeklyFreeLimit: false,
      costsByRank: { F: 60, E: 90, D: 140, C: 220, B: 340, A: 520, S: 800, SS: 1200 }
    },
    {
      id: 'music',
      icon: '🎵',
      name: '雅集清歡',
      subtitle: '絲竹茶點 · 高階雅席',
      vibe: '盛情款待',
      effectText: '體力 +100% 且下班次緩耗 -40%（' + YIHONG_SLOW_DRAIN_SEC + ' 秒）',
      restorePct: 1.0,
      slowDrainSec: YIHONG_SLOW_DRAIN_SEC,
      weeklyFreeLimit: false,
      costsByRank: { F: 150, E: 220, D: 340, C: 520, B: 800, A: 1200, S: 1800, SS: 2800 }
    }
  ];
  const FAVOR_PARTNER_KEYS = ['fish', 'pig', 'cow', 'plant', 'spice', 'yihong'];
  const FAVOR_MAX = 100;
  const FAVOR_MAX_DISCOUNT = 0.50;
  const TAKEAWAY_MIN_QTY = 5;
  const TAKEAWAY_MAX_QTY = 10;
  const TAKEAWAY_REVENUE_BONUS = 0.20;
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
  const FISH_POOL_SPOTS = 5;
  const FISH_TARGET_SCORE = 20;
  const FISH_GAME_LIMIT_SEC = 120;
  const WANTED_BOSS_POINTS = { pig: 20, plant: 20, fish: 20, spice: 20, cow: 20 };
  const WANTED_RANK_BASE_AWARD = {
    F: 600,
    E: 950,
    D: 1500,
    C: 5000,
    B: 15000,
    A: 45000,
    S: 1500000,
    SS: 4000000
  };
  const WANTED_BOUNTIES = [
    {
      id: 'bounty_pig',
      bossId: 'pig',
      reqRank: 'F',
      tierLabel: '青石清鄉懸賞',
      cashMult: 1.0,
      decoId: 'lantern',
      upgradeName: '鎏金大紅宮燈',
      ambienceBonus: 12,
      scoreBonus: 15,
      desc: '市集惡霸進度達 100% 且茶樓達「茶攤」，永久升級「大紅宮燈 ➔ 鎏金大紅宮燈」（環境 +12、評分 +15）'
    },
    {
      id: 'bounty_plant',
      bossId: 'plant',
      reqRank: 'D',
      tierLabel: '百草除瘴懸賞',
      cashMult: 1.1,
      decoId: 'screen',
      upgradeName: '描金山水屏風',
      ambienceBonus: 18,
      scoreBonus: 22,
      desc: '山野毒菇怪進度達 100% 且茶樓達「茶館」，永久升級「山水屏風 ➔ 描金山水屏風」（環境 +18、評分 +22）'
    },
    {
      id: 'bounty_cow',
      bossId: 'cow',
      reqRank: 'C',
      tierLabel: '邊關平亂懸賞',
      cashMult: 1.25,
      decoId: 'plaque',
      upgradeName: '御賜金龍匾額',
      ambienceBonus: 22,
      scoreBonus: 28,
      desc: '草原牛王進度達 100% 且茶樓達「茶居」，永久獲頒「御賜金龍匾額」（環境 +22、評分 +28）'
    },
    {
      id: 'bounty_fish',
      bossId: 'fish',
      reqRank: 'B',
      tierLabel: '南灣靖海懸賞',
      cashMult: 1.35,
      decoId: 'guzheng',
      upgradeName: '紫檀鳳首古箏',
      ambienceBonus: 26,
      scoreBonus: 32,
      desc: '漁霸黑龍進度達 100% 且茶樓達「茶樓」，永久升級「古箏雅座 ➔ 紫檀鳳首古箏」（環境 +26、評分 +32）'
    },
    {
      id: 'bounty_spice',
      bossId: 'spice',
      reqRank: 'S',
      tierLabel: '西域護商天榜',
      cashMult: 1.5,
      decoId: 'porcelain',
      upgradeName: '御窯描金青花瓷',
      ambienceBonus: 38,
      scoreBonus: 50,
      desc: '大漠盜賊頭目進度達 100% 且茶樓達「金閣」，永久升級「青花名瓷茶具 ➔ 御窯描金青花瓷」（環境 +38、評分 +50）'
    }
  ];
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
  const BANK_DEPOSIT_RATES = {
    F: 0.005,
    E: 0.006,
    D: 0.008,
    C: 0.01,
    B: 0.011,
    A: 0.012,
    S: 0.014,
    SS: 0.015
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

  const ROSTER = window.TeahouseRoster || {};
  const WATER_MARGIN_ALL = ROSTER.WATER_MARGIN_ALL || [];
  const RED_CHAMBER_ALL = ROSTER.RED_CHAMBER_ALL || [];
  const FESTIVAL_SS_CHEFS = ROSTER.FESTIVAL_SS_CHEFS || [];
  const FESTIVAL_SS_WAITERS = ROSTER.FESTIVAL_SS_WAITERS || [];
  const WATER_MARGIN_POOL = ROSTER.WATER_MARGIN_POOL || [];
  const WATER_MARGIN_INMATES = ROSTER.WATER_MARGIN_INMATES || [];
  const RED_CHAMBER_POOL = ROSTER.RED_CHAMBER_POOL || [];
  const RED_CHAMBER_RECRUITS = ROSTER.RED_CHAMBER_RECRUITS || [];
  const STAFF_PROFILES = ROSTER.STAFF_PROFILES || {};

  function getStaffProfile(member) {
    const m = member || {};
    const key = m.profileKey && STAFF_PROFILES[m.profileKey]
      ? m.profileKey
      : (m.name && STAFF_PROFILES[m.name] ? m.name : '');
    const base = key
      ? STAFF_PROFILES[key]
      : (m.role === 'chef'
          ? { nickname: '梁山新秀', origin: '《水滸傳》', gender: 'M', intro: '慕名投奔茶樓的江湖好漢，勤練火候與刀工，誓要在九龍城食界闖出名堂。', statCaps: { spd: 80, skill: 82, knowledge: 74, teamwork: 80 } }
          : { nickname: '大觀新秀', origin: '《紅樓夢》', gender: 'F', intro: '出身書香門第的茶樓新進跑堂，溫文有禮、手腳麻利，正虛心磨練茶藝與堂口禮數。', statCaps: { spd: 82, skill: 80, management: 78, teamwork: 82 } });
    const statCaps = Object.assign({}, base.statCaps);
    if (m.stats && typeof m.stats === 'object') {
      Object.keys(m.stats).forEach(function (k) {
        const cur = Math.max(0, Math.min(100, Number(m.stats[k]) || 0));
        const rawCap = statCaps[k] !== undefined ? Number(statCaps[k]) : 85;
        statCaps[k] = Math.min(100, Math.max(cur, rawCap));
      });
    }
    return {
      key: key || m.name || '',
      nickname: base.nickname,
      origin: base.origin,
      gender: base.gender || (m.role === 'chef' ? 'M' : 'F'),
      baseMaxStamina: Math.max(STAMINA_MIN, Math.min(STAMINA_MAX, Math.round(Number(base.maxStamina) || 110))),
      staminaCap: STAMINA_MAX,
      intro: base.intro,
      statCaps: statCaps,
      maxRank: calcRank(statCaps)
    };
  }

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
      title: '官府巡檢查驗',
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
      monthlyChronicle: createInitialMonthlyChronicle(),
      newspaperChronicle: null,
      stock: { fish: 12, pig: 14, cow: 10, plant: 18, spice: 14 },
      trends: {
        headline: '百草農莊雨潤豐收，鮮嫩瓜菜引爆清雅食尚！',
        subline: '青翠農莊與天香商行買氣看漲，塞北牧場行情暫偏冷清，股市與菜品人氣隨之連動。',
        mult: { fish: 1.0, pig: 1.0, cow: 0.8, plant: 1.4, spice: 1.15 }
      },
      suppliers: {
        fish: { id: 'fish', icon: '⚓', district: '南灣碼頭', name: '浪裡魚行', rank: 'D', unlocked: false, unitCost: 38, qty: 10, boss: '漁霸黑龍', bossHp: 120, bossAtk: 18, bossSpd: 16, questTitle: '碼頭漁霸之亂', questDesc: '擊敗霸佔碼頭的「漁霸黑龍」，即可暢通海鮮水路供應！' },
        pig: { id: 'pig', icon: '🏮', district: '青石市集', name: '張記肉舖', rank: 'E', unlocked: false, unitCost: 32, qty: 10, boss: '市集惡霸', bossHp: 100, bossAtk: 15, bossSpd: 14, questTitle: '市集惡霸收租', questDesc: '驅離橫行青石街的「市集惡霸」，協助張記肉舖恢復供貨！' },
        cow: { id: 'cow', icon: '⛰', district: '邊關牛市', name: '塞北牧場', rank: 'C', unlocked: false, unitCost: 52, qty: 10, boss: '草原牛王', bossHp: 155, bossAtk: 22, bossSpd: 12, questTitle: '狂暴牛王闖關', questDesc: '制伏受驚狂奔的「草原牛王」，打通塞北上等牛肉商道！' },
        plant: { id: 'plant', icon: '🌿', district: '百草菜園', name: '青翠農莊', rank: 'E', unlocked: false, unitCost: 20, qty: 12, boss: '山野毒菇怪', bossHp: 95, bossAtk: 14, bossSpd: 18, questTitle: '山野毒菇作祟', questDesc: '清除侵擾田畦的「山野毒菇怪」，確保時令瓜菜源源不斷！' },
        spice: { id: 'spice', icon: '🌶', district: '西域香市', name: '天香商行', rank: 'D', unlocked: false, unitCost: 35, qty: 10, boss: '大漠盜賊頭目', bossHp: 130, bossAtk: 19, bossSpd: 17, questTitle: '香道商隊遇劫', questDesc: '擊退劫持香料商隊的「大漠盜賊頭目」，即可解鎖西域香料穩定供貨！' }
      },
      decorations: [
        { id: 'lantern', supplier: '蘇州花燈坊', rank: 'F', unlockRank: 'F', name: '大紅宮燈', cost: 450, ambience: 8, scoreBonus: 10, bought: false, upgraded: false, upgradeName: '', upgradeAmbience: 0 },
        { id: 'screen', supplier: '江南屏風社', rank: 'D', unlockRank: 'D', name: '山水屏風', cost: 900, ambience: 14, scoreBonus: 18, bought: false, upgraded: false, upgradeName: '', upgradeAmbience: 0 },
        { id: 'guzheng', supplier: '姑蘇雅樂齋', rank: 'B', unlockRank: 'B', name: '古箏雅座', cost: 1600, ambience: 22, scoreBonus: 28, bought: false, upgraded: false, upgradeName: '', upgradeAmbience: 0 },
        { id: 'porcelain', supplier: '景德鎮茶器坊', rank: 'S', unlockRank: 'S', name: '青花名瓷茶具', cost: 2400, ambience: 30, scoreBonus: 40, bought: false, upgraded: false, upgradeName: '', upgradeAmbience: 0 }
      ],
      wantedBoard: createInitialWantedBoard(),
      guildOffer: null,
      kitchenEquipment: createInitialKitchenEquipment(),
      equipmentUpgradesByRank: {},
      menu: [
        { id: 'd8', name: '清炒時蔬', rank: 'F', cat: 'plant', ingredients: ['plant'], requiredRoles: ['wok'], complexity: '簡易快炒', price: 82, level: 1, unlocked: true, enabled: true, sold: 0 },
        { id: 'd7', name: '麻婆豆腐', rank: 'F', cat: 'plant', ingredients: ['plant', 'spice'], requiredRoles: ['wok', 'prep'], complexity: '家常辣炒', price: 102, level: 1, unlocked: true, enabled: true, sold: 0 },
        { id: 'd4', name: '糖醋排骨', rank: 'E', cat: 'pig', ingredients: ['pig', 'spice'], requiredRoles: ['wok', 'prep'], complexity: '掛糊收汁', price: 132, level: 1, unlocked: false, enabled: false, sold: 0 },
        { id: 'd3', name: '東坡肉', rank: 'D', cat: 'pig', ingredients: ['pig', 'plant', 'spice'], requiredRoles: ['wok', 'sauce'], complexity: '文火慢燉', price: 158, level: 1, unlocked: false, enabled: false, sold: 0 },
        { id: 'd9', name: '椒麻口水雞', rank: 'C', cat: 'spice', ingredients: ['spice', 'plant'], requiredRoles: ['prep', 'sauce'], complexity: '秘製淋汁', price: 162, level: 1, unlocked: false, enabled: false, sold: 0 },
        { id: 'd5', name: '紅燒牛肉麵', rank: 'C', cat: 'cow', ingredients: ['cow', 'plant', 'spice'], requiredRoles: ['wok', 'prep', 'sauce'], complexity: '熬湯紅燒', price: 178, level: 1, unlocked: false, enabled: false, sold: 0 },
        { id: 'd6', name: '蔥爆牛肉', rank: 'B', cat: 'cow', ingredients: ['cow', 'plant', 'spice'], requiredRoles: ['wok', 'prep', 'pass'], complexity: '猛火搶鍋', price: 195, level: 1, unlocked: false, enabled: false, sold: 0 },
        { id: 'd1', name: '西湖醋魚', rank: 'A', cat: 'fish', ingredients: ['fish', 'plant', 'spice'], requiredRoles: ['wok', 'prep', 'sauce'], complexity: '精準控火', price: 220, level: 1, unlocked: false, enabled: false, sold: 0 },
        { id: 'd2', name: '水煮魚', rank: 'S', cat: 'fish', ingredients: ['fish', 'plant', 'spice', 'pig'], requiredRoles: ['wok', 'prep', 'sauce', 'pass'], complexity: '熱油熗鍋', price: 255, level: 1, unlocked: false, enabled: false, sold: 0 },
        { id: 'd10', name: '十三香小龍蝦', rank: 'SS', cat: 'spice', ingredients: ['fish', 'spice', 'plant', 'pig', 'cow'], requiredRoles: ['wok', 'prep', 'sauce', 'pass'], complexity: '皇家秘製', price: 320, level: 1, unlocked: false, enabled: false, sold: 0 }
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
      fishPool: {
        hourlyRate: 0,
        lastGrowthAt: 0,
        ready: 0,
        clearedByRank: {}
      },
      festival: {
        riddlesDone: false,
        poetryDone: false,
        ssChefHired: false,
        ssWaiterHired: false,
        riddleTickets: 0,
        poetryTickets: 0
      },
      restRoom: {
        autoRotate: false
      },
      favor: createInitialFavorState(),
      chefs: [
        { id: 'c1', name: '白勝', profileKey: '白勝', role: 'chef', kitchenRole: 'wok', level: 1, stats: { spd: 18, skill: 20, knowledge: 14, teamwork: 18 }, maxStamina: 109, stamina: 109, onDuty: true, salary: 260, exp: 0 },
        { id: 'c2', name: '王定六', profileKey: '王定六', role: 'chef', kitchenRole: 'prep', level: 1, stats: { spd: 22, skill: 18, knowledge: 14, teamwork: 16 }, maxStamina: 109, stamina: 109, onDuty: true, salary: 260, exp: 0 }
      ],
      waiters: [
        { id: 'w1', name: '傻大姐', profileKey: '傻大姐', role: 'waiter', waiterRole: 'greet', level: 1, stats: { spd: 20, skill: 16, management: 12, teamwork: 22 }, maxStamina: 109, stamina: 109, onDuty: true, salary: 220, exp: 0 },
        { id: 'w2', name: '墜兒', profileKey: '墜兒', role: 'waiter', waiterRole: 'serve', level: 1, stats: { spd: 24, skill: 18, management: 14, teamwork: 16 }, maxStamina: 109, stamina: 109, onDuty: true, salary: 220, exp: 0 },
        { id: 'w3', name: '焦大', profileKey: '焦大', role: 'waiter', waiterRole: 'cashier', level: 1, stats: { spd: 20, skill: 18, management: 16, teamwork: 20 }, maxStamina: 109, stamina: 109, onDuty: true, salary: 220, exp: 0 }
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

  function calcInitialMaxStamina(stats) {
    const avg = stats ? avgStats(stats) : 20;
    return Math.max(STAMINA_MIN, Math.min(STAMINA_MAX, Math.round(STAMINA_MIN + avg * 0.5)));
  }

  function normalizeStaffStamina(member) {
    if (!member) return member;
    const rawMax = Number(member.maxStamina);
    const defaultMax = calcInitialMaxStamina(member.stats || {});
    const maxSt = isFinite(rawMax) && rawMax > 0
      ? Math.max(STAMINA_MIN, Math.min(STAMINA_MAX, Math.round(rawMax)))
      : defaultMax;
    const rawCur = Number(member.stamina);
    member.maxStamina = maxSt;
    member.stamina = isFinite(rawCur) ? Math.max(0, Math.min(maxSt, rawCur)) : maxSt;
    member.onDuty = member.onDuty !== false;
    member.staminaBuffSec = isFinite(Number(member.staminaBuffSec)) ? Math.max(0, Number(member.staminaBuffSec)) : 0;
    member.lastFreeTeaKey = typeof member.lastFreeTeaKey === 'string' ? member.lastFreeTeaKey : '';
    return member;
  }

  function createInitialFavorState() {
    const map = {};
    FAVOR_PARTNER_KEYS.forEach(function (k) { map[k] = 0; });
    return map;
  }

  function ensureFavorState() {
    if (!state.favor || typeof state.favor !== 'object') {
      state.favor = createInitialFavorState();
    }
    FAVOR_PARTNER_KEYS.forEach(function (k) {
      const v = Number(state.favor[k]);
      state.favor[k] = isFinite(v) ? Math.max(0, Math.min(FAVOR_MAX, Math.round(v))) : 0;
    });
    return state.favor;
  }

  function getPartnerFavor(partnerId) {
    const fav = ensureFavorState();
    if (!(partnerId in fav)) return 0;
    return Math.max(0, Math.min(FAVOR_MAX, Math.round(Number(fav[partnerId]) || 0)));
  }

  function getPartnerDiscountRate(partnerId) {
    const f = getPartnerFavor(partnerId);
    return Math.min(FAVOR_MAX_DISCOUNT, (f / FAVOR_MAX) * FAVOR_MAX_DISCOUNT);
  }

  function getPartnerDiscountPct(partnerId) {
    return Math.round(getPartnerDiscountRate(partnerId) * 100);
  }

  function applyPartnerDiscount(baseCost, partnerId) {
    const base = Number(baseCost) || 0;
    if (base <= 0) return 0;
    const rate = getPartnerDiscountRate(partnerId);
    return Math.max(1, Math.round(base * (1 - rate)));
  }

  function addPartnerFavor(partnerId, delta) {
    const fav = ensureFavorState();
    if (FAVOR_PARTNER_KEYS.indexOf(partnerId) === -1) {
      return { before: 0, after: 0, gained: 0, discountPct: 0 };
    }
    const before = getPartnerFavor(partnerId);
    const add = Math.max(0, Math.round(Number(delta) || 0));
    const after = Math.max(0, Math.min(FAVOR_MAX, before + add));
    fav[partnerId] = after;
    return {
      before: before,
      after: after,
      gained: after - before,
      discountPct: getPartnerDiscountPct(partnerId)
    };
  }

  function getSupplierUnitCost(supplierId) {
    const s = state.suppliers && state.suppliers[supplierId];
    const base = s ? (Number(s.unitCost) || 0) : 0;
    return applyPartnerDiscount(base, supplierId);
  }

  function getYihongRestCost(activityId, member) {
    const act = YIHONG_REST_ACTIVITIES.find(function (a) { return a.id === activityId; });
    if (!act) return 0;
    const rank = calcRank(member && member.stats ? member.stats : {});
    const base = Number(act.costsByRank[rank]) || 0;
    return applyPartnerDiscount(base, 'yihong');
  }

  function getStaffStaminaFactor(member) {
    if (!member) return 1;
    normalizeStaffStamina(member);
    const ratio = member.maxStamina > 0 ? (member.stamina / member.maxStamina) : 1;
    if (ratio <= 0) return 0.55;
    if (ratio < REST_AUTO_OFF_RATIO) return 0.78;
    return 1.0;
  }

  function getBattleParty() {
    function pickTopTwo(list) {
      if (!Array.isArray(list) || !list.length) return [];
      return list.map(function (m, idx) {
        normalizeStaffStamina(m);
        return {
          member: m,
          idx: idx,
          onDuty: m.onDuty !== false ? 1 : 0,
          ratio: m.maxStamina > 0 ? (m.stamina / m.maxStamina) : 1
        };
      }).sort(function (a, b) {
        if (b.onDuty !== a.onDuty) return b.onDuty - a.onDuty;
        if (Math.abs(b.ratio - a.ratio) > 0.001) return b.ratio - a.ratio;
        return a.idx - b.idx;
      }).slice(0, 2).map(function (entry) {
        return entry.member;
      });
    }
    return {
      chefs: pickTopTwo(state.chefs),
      waiters: pickTopTwo(state.waiters)
    };
  }

  function ensureRestRoomState() {
    if (!state.restRoom || typeof state.restRoom !== 'object') {
      state.restRoom = { autoRotate: false };
    } else {
      state.restRoom.autoRotate = Boolean(state.restRoom.autoRotate);
    }
    return state.restRoom;
  }

  function ensureOnDutyMinimums() {
    [state.chefs, state.waiters].forEach(function (arr) {
      if (!Array.isArray(arr) || !arr.length) return;
      arr.forEach(normalizeStaffStamina);
      const anyOn = arr.some(function (m) { return m.onDuty !== false; });
      if (!anyOn) {
        let best = arr[0];
        arr.forEach(function (m) {
          const bestR = best.maxStamina > 0 ? best.stamina / best.maxStamina : 0;
          const mR = m.maxStamina > 0 ? m.stamina / m.maxStamina : 0;
          if (mR > bestR) best = m;
        });
        best.onDuty = true;
      }
    });
  }

  function setStaffDuty(role, id, onDuty) {
    const arr = role === 'chef' ? state.chefs : state.waiters;
    if (!Array.isArray(arr)) return { ok: false, reason: '找不到伙計名冊。' };
    const member = arr.find(function (m) { return m.id === id; });
    if (!member) return { ok: false, reason: '找不到指定伙計。' };
    normalizeStaffStamina(member);
    const wantOn = Boolean(onDuty);
    if (member.onDuty === wantOn) return { ok: true, unchanged: true, member: member };
    if (!wantOn) {
      const otherOn = arr.filter(function (m) { return m.id !== id && m.onDuty !== false; });
      if (!otherOn.length) {
        return { ok: false, reason: '至少須保留 1 位' + (role === 'chef' ? '廚師' : '跑堂') + '當值！' };
      }
    }
    member.onDuty = wantOn;
    if (role === 'chef') ensureChefKitchenRoles();
    else ensureWaiterRoles();
    return { ok: true, member: member };
  }

  function applyAutoRestRoom(forceRebalance) {
    ensureRestRoomState();
    const rotatedIn = [];
    const rotatedOut = [];
    [state.chefs, state.waiters].forEach(function (arr) {
      if (!Array.isArray(arr) || !arr.length) return;
      arr.forEach(normalizeStaffStamina);
      // 1. Return rested staff to duty
      arr.forEach(function (m) {
        const ratio = m.maxStamina > 0 ? m.stamina / m.maxStamina : 1;
        if (m.onDuty === false && ratio >= REST_AUTO_ON_RATIO) {
          m.onDuty = true;
          rotatedIn.push(m.name);
        }
      });
      // 2. Rest tired on-duty staff when healthier or alternate staff can cover
      if (forceRebalance) {
        const sortedByRatio = arr.slice().sort(function (a, b) {
          return (b.stamina / Math.max(1, b.maxStamina)) - (a.stamina / Math.max(1, a.maxStamina));
        });
        arr.forEach(function (m) {
          const ratio = m.maxStamina > 0 ? m.stamina / m.maxStamina : 1;
          if (m.onDuty !== false && ratio <= REST_AUTO_OFF_RATIO && m.id !== sortedByRatio[0].id) {
            m.onDuty = false;
            rotatedOut.push(m.name);
          } else if (m.onDuty === false && ratio > 0.35) {
            m.onDuty = true;
            rotatedIn.push(m.name);
          }
        });
        if (!arr.some(function (m) { return m.onDuty !== false; })) {
          sortedByRatio[0].onDuty = true;
          rotatedIn.push(sortedByRatio[0].name);
        }
      } else {
        arr.forEach(function (m) {
          const ratio = m.maxStamina > 0 ? m.stamina / m.maxStamina : 1;
          if (m.onDuty !== false && ratio <= REST_AUTO_OFF_RATIO) {
            const otherOn = arr.some(function (o) { return o.id !== m.id && o.onDuty !== false; });
            const standby = arr.filter(function (o) { return o.id !== m.id && o.onDuty === false; })
              .sort(function (a, b) { return (b.stamina / Math.max(1, b.maxStamina)) - (a.stamina / Math.max(1, a.maxStamina)); })[0];
            if (otherOn) {
              m.onDuty = false;
              rotatedOut.push(m.name);
            } else if (standby && (standby.stamina / Math.max(1, standby.maxStamina)) > ratio + 0.15) {
              standby.onDuty = true;
              m.onDuty = false;
              rotatedIn.push(standby.name);
              rotatedOut.push(m.name);
            }
          }
        });
      }
    });
    ensureOnDutyMinimums();
    return {
      changed: rotatedIn.length > 0 || rotatedOut.length > 0,
      rotatedIn: rotatedIn,
      rotatedOut: rotatedOut
    };
  }

  function setAllStaffOnDuty() {
    [state.chefs, state.waiters].forEach(function (arr) {
      if (!Array.isArray(arr)) return;
      arr.forEach(function (m) {
        normalizeStaffStamina(m);
        m.onDuty = true;
      });
    });
  }

  function tickStaffStamina(simDt, activeCookingCount, activeWaiterIds) {
    const dt = Math.max(0, Number(simDt) || 0);
    if (dt <= 0) return;
    const busySet = {};
    if (Array.isArray(activeWaiterIds)) {
      activeWaiterIds.forEach(function (id) { busySet[id] = true; });
    }
    const chefDrain = (0.55 + (activeCookingCount > 0 ? 0.45 : 0)) * dt;
    (Array.isArray(state.chefs) ? state.chefs : []).forEach(function (c) {
      normalizeStaffStamina(c);
      if (c.onDuty === false) {
        c.stamina = Math.min(c.maxStamina, c.stamina + 5.5 * dt);
      } else {
        const buffMult = c.staminaBuffSec > 0 ? YIHONG_SLOW_DRAIN_MULT : 1;
        c.stamina = Math.max(0, c.stamina - chefDrain * buffMult);
        if (c.staminaBuffSec > 0) {
          c.staminaBuffSec = Math.max(0, c.staminaBuffSec - dt);
        }
      }
    });
    (Array.isArray(state.waiters) ? state.waiters : []).forEach(function (w) {
      normalizeStaffStamina(w);
      if (w.onDuty === false) {
        w.stamina = Math.min(w.maxStamina, w.stamina + 5.5 * dt);
      } else {
        const wDrain = (0.50 + (busySet[w.id] ? 0.40 : 0)) * dt;
        const buffMult = w.staminaBuffSec > 0 ? YIHONG_SLOW_DRAIN_MULT : 1;
        w.stamina = Math.max(0, w.stamina - wDrain * buffMult);
        if (w.staminaBuffSec > 0) {
          w.staminaBuffSec = Math.max(0, w.staminaBuffSec - dt);
        }
      }
    });
  }

  function getRestRoomStats() {
    ensureRestRoomState();
    ensureOnDutyMinimums();
    const chefs = Array.isArray(state.chefs) ? state.chefs : [];
    const waiters = Array.isArray(state.waiters) ? state.waiters : [];
    const onDutyChefs = chefs.filter(function (c) { return c.onDuty !== false; });
    const onDutyWaiters = waiters.filter(function (w) { return w.onDuty !== false; });
    const allOnDuty = onDutyChefs.concat(onDutyWaiters);
    const lowStaminaOnDuty = allOnDuty.filter(function (m) {
      return m.maxStamina > 0 && (m.stamina / m.maxStamina) <= REST_AUTO_OFF_RATIO;
    }).length;
    const avgOnDutyPct = allOnDuty.length
      ? Math.round((allOnDuty.reduce(function (sum, m) { return sum + (m.maxStamina > 0 ? m.stamina / m.maxStamina : 1); }, 0) / allOnDuty.length) * 100)
      : 100;
    return {
      onDutyChefs: onDutyChefs.length,
      restingChefs: chefs.length - onDutyChefs.length,
      onDutyWaiters: onDutyWaiters.length,
      restingWaiters: waiters.length - onDutyWaiters.length,
      lowStaminaOnDuty: lowStaminaOnDuty,
      avgOnDutyPct: avgOnDutyPct,
      autoRotate: Boolean(state.restRoom.autoRotate)
    };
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

  function createInitialKitchenEquipment() {
    return [
      { id: 'stove', icon: '🔥', name: '磚砌猛火灶', category: '灶具', level: 1, maxLevel: KITCHEN_EQUIPMENT_MAX_LEVEL, baseCost: 450, desc: '強化灶火熱力，縮短每道菜品烹調時間（每級 -4% 烹調時間）。' },
      { id: 'wok', icon: '🍳', name: '玄鐵大炒鍋', category: '鍋具', level: 1, maxLevel: KITCHEN_EQUIPMENT_MAX_LEVEL, baseCost: 520, desc: '鍋氣醇厚均勻，提升堂食菜品收益（每級 +3% 售價加成）。' },
      { id: 'cleaver', icon: '🔪', name: '精鋼片菜刀', category: '刀工案板', level: 1, maxLevel: KITCHEN_EQUIPMENT_MAX_LEVEL, baseCost: 400, desc: '切配俐落迅速，加快備料出菜節奏（每級 -3% 烹調時間）。' },
      { id: 'pantry', icon: '🧊', name: '冰窖保鮮櫃', category: '儲鮮器具', level: 1, maxLevel: KITCHEN_EQUIPMENT_MAX_LEVEL, baseCost: 480, desc: '鎖住食材鮮度，額外提升菜品鮮美收益（每級 +2% 售價加成）。' }
    ];
  }

  function getEquipmentUpgradeStats() {
    if (!state.equipmentUpgradesByRank || typeof state.equipmentUpgradesByRank !== 'object') {
      state.equipmentUpgradesByRank = {};
    }
    const used = Math.max(0, Math.min(KITCHEN_EQUIP_UPGRADES_PER_RANK, Math.floor(Number(state.equipmentUpgradesByRank[state.restClass]) || 0)));
    return {
      usedThisRank: used,
      maxPerRank: KITCHEN_EQUIP_UPGRADES_PER_RANK,
      remainingThisRank: Math.max(0, KITCHEN_EQUIP_UPGRADES_PER_RANK - used)
    };
  }

  function getKitchenEquipmentUpgradeCost(eq) {
    const lv = Math.max(1, Number(eq && eq.level) || 1);
    const base = Math.max(100, Number(eq && eq.baseCost) || 400);
    return Math.round(base * lv);
  }

  function getKitchenCookSpeedMult() {
    const list = Array.isArray(state.kitchenEquipment) ? state.kitchenEquipment : [];
    const stove = list.find(function (e) { return e.id === 'stove'; });
    const cleaver = list.find(function (e) { return e.id === 'cleaver'; });
    const stoveLv = Math.max(1, Number(stove && stove.level) || 1);
    const cleaverLv = Math.max(1, Number(cleaver && cleaver.level) || 1);
    return Math.max(0.4, 1 - (stoveLv - 1) * 0.04 - (cleaverLv - 1) * 0.03);
  }

  function getKitchenQualityMult() {
    const list = Array.isArray(state.kitchenEquipment) ? state.kitchenEquipment : [];
    const wok = list.find(function (e) { return e.id === 'wok'; });
    const pantry = list.find(function (e) { return e.id === 'pantry'; });
    const wokLv = Math.max(1, Number(wok && wok.level) || 1);
    const pantryLv = Math.max(1, Number(pantry && pantry.level) || 1);
    return 1 + (wokLv - 1) * 0.03 + (pantryLv - 1) * 0.02;
  }

  function getKitchenRoleSeats(rank) {
    return KITCHEN_ROLE_SEATS[rank || state.restClass] || KITCHEN_ROLE_SEATS.F;
  }

  function getChefRoleScore(chef, roleId) {
    const role = KITCHEN_ROLES[roleId];
    if (!chef || !role || !chef.stats) return 0;
    const p = Math.max(0, Math.min(100, Number(chef.stats[role.primaryStat]) || 0));
    const s = Math.max(0, Math.min(100, Number(chef.stats[role.secondaryStat]) || 0));
    return p * 0.65 + s * 0.35;
  }

  function getKitchenRoleCounts(excludeChefId) {
    const counts = { wok: 0, prep: 0, sauce: 0, pass: 0 };
    (Array.isArray(state.chefs) ? state.chefs : []).forEach(function (c) {
      if (!c || (excludeChefId && c.id === excludeChefId)) return;
      if (counts[c.kitchenRole] !== undefined) counts[c.kitchenRole] += 1;
    });
    return counts;
  }

  function pickBestKitchenRoleForChef(chef, seats, counts) {
    const useSeats = seats || getKitchenRoleSeats(state.restClass);
    const useCounts = counts || getKitchenRoleCounts(chef && chef.id);
    const openRoles = KITCHEN_ROLE_KEYS.filter(function (rk) {
      return (useCounts[rk] || 0) < (useSeats[rk] || 1);
    });
    if (!openRoles.length) return 'wok';
    const emptyOpen = openRoles.filter(function (rk) { return (useCounts[rk] || 0) === 0; });
    const pool = emptyOpen.length ? emptyOpen : openRoles;
    let bestRole = pool[0];
    let bestScore = -1;
    pool.forEach(function (rk) {
      const sc = getChefRoleScore(chef, rk);
      if (sc > bestScore) {
        bestScore = sc;
        bestRole = rk;
      }
    });
    return bestRole;
  }

  function ensureChefKitchenRoles() {
    if (!Array.isArray(state.chefs)) return;
    const seats = getKitchenRoleSeats(state.restClass);
    const counts = { wok: 0, prep: 0, sauce: 0, pass: 0 };
    const needAssign = [];
    state.chefs.forEach(function (c) {
      if (!c) return;
      const rk = c.kitchenRole;
      if (rk && KITCHEN_ROLES[rk] && counts[rk] < (seats[rk] || 1)) {
        counts[rk] += 1;
      } else {
        c.kitchenRole = '';
        needAssign.push(c);
      }
    });
    needAssign.forEach(function (c) {
      const picked = pickBestKitchenRoleForChef(c, seats, counts);
      c.kitchenRole = picked;
      counts[picked] = (counts[picked] || 0) + 1;
    });
  }

  function setChefKitchenRole(chefId, roleId) {
    if (!KITCHEN_ROLES[roleId]) return { ok: false, reason: '無效的後廚職司。' };
    ensureChefKitchenRoles();
    const chef = (Array.isArray(state.chefs) ? state.chefs : []).find(function (c) { return c.id === chefId; });
    if (!chef) return { ok: false, reason: '找不到指定廚師。' };
    if (chef.kitchenRole === roleId) return { ok: true, unchanged: true, chef: chef, role: KITCHEN_ROLES[roleId] };
    const seats = getKitchenRoleSeats(state.restClass);
    const counts = getKitchenRoleCounts(chef.id);
    if ((counts[roleId] || 0) >= (seats[roleId] || 1)) {
      return { ok: false, reason: '「' + KITCHEN_ROLES[roleId].name + '」席位已滿（' + counts[roleId] + '/' + seats[roleId] + '），請先調動其他廚師或晉升茶樓等級。' };
    }
    chef.kitchenRole = roleId;
    return { ok: true, chef: chef, role: KITCHEN_ROLES[roleId] };
  }

  function getDishRequiredRoles(dish) {
    if (dish && Array.isArray(dish.requiredRoles) && dish.requiredRoles.length) {
      const clean = dish.requiredRoles.filter(function (rk, idx, arr) {
        return Boolean(KITCHEN_ROLES[rk]) && arr.indexOf(rk) === idx;
      });
      if (clean.length) return clean;
    }
    return ['wok'];
  }

  function getDishCookSpeedInfo(dish) {
    ensureChefKitchenRoles();
    const req = getDishRequiredRoles(dish);
    const missingRoles = [];
    let effSum = 0;
    req.forEach(function (rk) {
      const assigned = (Array.isArray(state.chefs) ? state.chefs : [])
        .filter(function (c) { return c && c.onDuty !== false && c.kitchenRole === rk; })
        .sort(function (a, b) {
          return (getChefRoleScore(b, rk) * getStaffStaminaFactor(b)) - (getChefRoleScore(a, rk) * getStaffStaminaFactor(a));
        });
      if (!assigned.length) {
        missingRoles.push(rk);
        effSum += 0.45;
      } else {
        const topF = getStaffStaminaFactor(assigned[0]);
        let roleEff = (0.85 + (getChefRoleScore(assigned[0], rk) / 100) * 0.55) * topF;
        for (let i = 1; i < assigned.length; i++) {
          roleEff += (0.25 + (getChefRoleScore(assigned[i], rk) / 100) * 0.15) * getStaffStaminaFactor(assigned[i]);
        }
        effSum += roleEff;
      }
    });
    const rawFactor = req.length ? (effSum / req.length) : 1;
    const stationFactor = Math.max(0.40, Math.min(2.20, rawFactor));
    const equipMult = getKitchenCookSpeedMult();
    const durationMult = Math.max(0.32, Math.min(2.25, equipMult / stationFactor));
    return {
      requiredRoles: req,
      missingRoles: missingRoles,
      coveredCount: req.length - missingRoles.length,
      totalRequired: req.length,
      stationFactor: stationFactor,
      durationMult: durationMult,
      speedPct: Math.round((1 / durationMult) * 100)
    };
  }

  function getKitchenDeliverySpeedMult(dish) {
    ensureChefKitchenRoles();
    const chefs = (Array.isArray(state.chefs) ? state.chefs : []).filter(function (c) { return c && c.onDuty !== false; });
    const passChefs = chefs.filter(function (c) { return c && c.kitchenRole === 'pass'; });
    let mult = 1;
    if (passChefs.length > 0) {
      passChefs.forEach(function (c) {
        mult += (0.16 + (getChefRoleScore(c, 'pass') / 100) * 0.20) * getStaffStaminaFactor(c);
      });
    } else {
      const avgTw = chefs.length
        ? chefs.reduce(function (sum, c) { return sum + (Number(c && c.stats && c.stats.teamwork) || 0); }, 0) / chefs.length
        : 20;
      mult = 0.94 + (avgTw / 100) * 0.10;
      if (dish && getDishRequiredRoles(dish).indexOf('pass') !== -1) {
        mult *= 0.78;
      }
    }
    return Math.max(0.70, Math.min(1.85, mult));
  }

  function getKitchenOverviewStats() {
    ensureChefKitchenRoles();
    const seats = getKitchenRoleSeats(state.restClass);
    const counts = getKitchenRoleCounts();
    const deliveryMult = getKitchenDeliverySpeedMult(null);
    const enabledDishes = (Array.isArray(state.menu) ? state.menu : []).filter(function (d) { return d.unlocked && d.enabled; });
    let sumCookPct = 0;
    let coveredDishes = 0;
    enabledDishes.forEach(function (d) {
      const info = getDishCookSpeedInfo(d);
      sumCookPct += info.speedPct;
      if (info.missingRoles.length === 0) coveredDishes += 1;
    });
    return {
      seats: seats,
      counts: counts,
      deliveryMult: deliveryMult,
      deliveryPct: Math.round(deliveryMult * 100),
      avgCookPct: enabledDishes.length ? Math.round(sumCookPct / enabledDishes.length) : 100,
      coveredDishes: coveredDishes,
      enabledDishes: enabledDishes.length
    };
  }

  function getWaiterRoleSeats(rank) {
    return WAITER_ROLE_SEATS[rank || state.restClass] || WAITER_ROLE_SEATS.F;
  }

  function getWaiterRoleScore(waiter, roleId) {
    const role = WAITER_ROLES[roleId];
    if (!waiter || !role || !waiter.stats) return 0;
    const p = Math.max(0, Math.min(100, Number(waiter.stats[role.primaryStat]) || 0));
    const s = Math.max(0, Math.min(100, Number(waiter.stats[role.secondaryStat]) || 0));
    return p * 0.65 + s * 0.35;
  }

  function getWaiterRoleCounts(excludeWaiterId) {
    const counts = { greet: 0, serve: 0, tea: 0, cashier: 0 };
    (Array.isArray(state.waiters) ? state.waiters : []).forEach(function (w) {
      if (!w || (excludeWaiterId && w.id === excludeWaiterId)) return;
      if (counts[w.waiterRole] !== undefined) counts[w.waiterRole] += 1;
    });
    return counts;
  }

  function pickBestWaiterRoleForStaff(waiter, seats, counts) {
    const useSeats = seats || getWaiterRoleSeats(state.restClass);
    const useCounts = counts || getWaiterRoleCounts(waiter && waiter.id);
    const openRoles = WAITER_ROLE_KEYS.filter(function (rk) {
      return (useCounts[rk] || 0) < (useSeats[rk] || 1);
    });
    if (!openRoles.length) return 'serve';
    const emptyOpen = openRoles.filter(function (rk) { return (useCounts[rk] || 0) === 0; });
    const pool = emptyOpen.length ? emptyOpen : openRoles;
    let bestRole = pool[0];
    let bestScore = -1;
    pool.forEach(function (rk) {
      const sc = getWaiterRoleScore(waiter, rk);
      if (sc > bestScore) {
        bestScore = sc;
        bestRole = rk;
      }
    });
    return bestRole;
  }

  function ensureWaiterRoles() {
    if (!Array.isArray(state.waiters)) return;
    const seats = getWaiterRoleSeats(state.restClass);
    const counts = { greet: 0, serve: 0, tea: 0, cashier: 0 };
    const needAssign = [];
    state.waiters.forEach(function (w) {
      if (!w) return;
      const rk = w.waiterRole;
      if (rk && WAITER_ROLES[rk] && counts[rk] < (seats[rk] || 1)) {
        counts[rk] += 1;
      } else {
        w.waiterRole = '';
        needAssign.push(w);
      }
    });
    needAssign.forEach(function (w) {
      const picked = pickBestWaiterRoleForStaff(w, seats, counts);
      w.waiterRole = picked;
      counts[picked] = (counts[picked] || 0) + 1;
    });
  }

  function setWaiterRole(waiterId, roleId) {
    if (!WAITER_ROLES[roleId]) return { ok: false, reason: '無效的外堂職司。' };
    ensureWaiterRoles();
    const waiter = (Array.isArray(state.waiters) ? state.waiters : []).find(function (w) { return w.id === waiterId; });
    if (!waiter) return { ok: false, reason: '找不到指定跑堂。' };
    if (waiter.waiterRole === roleId) return { ok: true, unchanged: true, waiter: waiter, role: WAITER_ROLES[roleId] };
    const seats = getWaiterRoleSeats(state.restClass);
    const counts = getWaiterRoleCounts(waiter.id);
    if ((counts[roleId] || 0) >= (seats[roleId] || 1)) {
      return { ok: false, reason: '「' + WAITER_ROLES[roleId].name + '」席位已滿（' + counts[roleId] + '/' + seats[roleId] + '），請先調動其他跑堂或晉升茶樓等級。' };
    }
    waiter.waiterRole = roleId;
    return { ok: true, waiter: waiter, role: WAITER_ROLES[roleId] };
  }

  function getWaiterServiceStats() {
    ensureWaiterRoles();
    const seats = getWaiterRoleSeats(state.restClass);
    const counts = getWaiterRoleCounts();
    const factors = {};
    let coveredRoles = 0;
    WAITER_ROLE_KEYS.forEach(function (rk) {
      const assigned = (Array.isArray(state.waiters) ? state.waiters : [])
        .filter(function (w) { return w && w.onDuty !== false && w.waiterRole === rk; })
        .sort(function (a, b) {
          return (getWaiterRoleScore(b, rk) * getStaffStaminaFactor(b)) - (getWaiterRoleScore(a, rk) * getStaffStaminaFactor(a));
        });
      if (!assigned.length) {
        factors[rk] = 0.72;
      } else {
        coveredRoles += 1;
        let f = (0.95 + (getWaiterRoleScore(assigned[0], rk) / 100) * 0.45) * getStaffStaminaFactor(assigned[0]);
        for (let i = 1; i < assigned.length; i++) {
          f += (0.20 + (getWaiterRoleScore(assigned[i], rk) / 100) * 0.14) * getStaffStaminaFactor(assigned[i]);
        }
        factors[rk] = f;
      }
    });
    const orderSpeedMult = Math.max(0.65, Math.min(1.95, 0.65 * factors.greet + 0.35 * factors.tea));
    const serveSpeedMult = Math.max(0.65, Math.min(2.00, 0.70 * factors.serve + 0.30 * factors.tea));
    const billSpeedMult = Math.max(0.65, Math.min(1.95, 0.75 * factors.cashier + 0.25 * factors.greet));
    const patienceMult = Math.max(0.85, Math.min(1.55, 0.85 + 0.15 * factors.greet + 0.12 * factors.tea));
    const overallServePct = Math.round(((orderSpeedMult + serveSpeedMult + billSpeedMult) / 3) * 100);
    return {
      seats: seats,
      counts: counts,
      factors: factors,
      orderSpeedMult: orderSpeedMult,
      serveSpeedMult: serveSpeedMult,
      billSpeedMult: billSpeedMult,
      patienceMult: patienceMult,
      orderPct: Math.round(orderSpeedMult * 100),
      servePct: Math.round(serveSpeedMult * 100),
      billPct: Math.round(billSpeedMult * 100),
      patienceBonusPct: Math.round((patienceMult - 1) * 100),
      overallServePct: overallServePct,
      coveredRoles: coveredRoles
    };
  }

  function pickRandomSample(arr, count) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy.slice(0, Math.max(0, count));
  }

  function createMonthlyGuildOffer(month, chefsList, waitersList) {
    const curChefs = Array.isArray(chefsList) ? chefsList : [];
    const curWaiters = Array.isArray(waitersList) ? waitersList : [];
    const availWaiters = RED_CHAMBER_RECRUITS.filter(function (rec) {
      return !curWaiters.some(function (w) { return w.profileKey === rec.name || w.name === rec.name; });
    }).map(function (rec) { return rec.name; });
    const availChefs = WATER_MARGIN_INMATES.filter(function (inm) {
      return !curChefs.some(function (c) { return c.profileKey === inm.name || c.name === inm.name; });
    }).map(function (inm) { return inm.name; });
    return {
      month: Math.max(1, Math.floor(Number(month) || 1)),
      waiters: pickRandomSample(availWaiters, GUILD_MONTHLY_CANDIDATES),
      chefs: pickRandomSample(availChefs, GUILD_MONTHLY_CANDIDATES)
    };
  }

  function ensureMonthlyGuildOffer() {
    const curMonth = Math.max(1, Math.floor(Number(state.month) || 1));
    if (!state.guildOffer || typeof state.guildOffer !== 'object' || Number(state.guildOffer.month) !== curMonth) {
      state.guildOffer = createMonthlyGuildOffer(curMonth, state.chefs, state.waiters);
    } else {
      const validW = RED_CHAMBER_RECRUITS.map(function (r) { return r.name; });
      const validC = WATER_MARGIN_INMATES.map(function (c) { return c.name; });
      const rawW = Array.isArray(state.guildOffer.waiters) ? state.guildOffer.waiters : [];
      const rawC = Array.isArray(state.guildOffer.chefs) ? state.guildOffer.chefs : [];
      const cleanW = rawW.filter(function (n, idx, arr) { return validW.indexOf(n) !== -1 && arr.indexOf(n) === idx; }).slice(0, GUILD_MONTHLY_CANDIDATES);
      const cleanC = rawC.filter(function (n, idx, arr) { return validC.indexOf(n) !== -1 && arr.indexOf(n) === idx; }).slice(0, GUILD_MONTHLY_CANDIDATES);
      if (cleanW.length < rawW.length && cleanW.length < GUILD_MONTHLY_CANDIDATES) {
        const curWaiters = Array.isArray(state.waiters) ? state.waiters : [];
        const extrasW = RED_CHAMBER_RECRUITS.filter(function (rec) {
          return cleanW.indexOf(rec.name) === -1 && !curWaiters.some(function (w) { return w.profileKey === rec.name || w.name === rec.name; });
        }).map(function (rec) { return rec.name; });
        cleanW.push.apply(cleanW, pickRandomSample(extrasW, GUILD_MONTHLY_CANDIDATES - cleanW.length));
      }
      if (cleanC.length < rawC.length && cleanC.length < GUILD_MONTHLY_CANDIDATES) {
        const curChefs = Array.isArray(state.chefs) ? state.chefs : [];
        const extrasC = WATER_MARGIN_INMATES.filter(function (inm) {
          return cleanC.indexOf(inm.name) === -1 && !curChefs.some(function (c) { return c.profileKey === inm.name || c.name === inm.name; });
        }).map(function (inm) { return inm.name; });
        cleanC.push.apply(cleanC, pickRandomSample(extrasC, GUILD_MONTHLY_CANDIDATES - cleanC.length));
      }
      state.guildOffer.waiters = cleanW;
      state.guildOffer.chefs = cleanC;
    }
    return state.guildOffer;
  }

  function createInitialMonthlyChronicle() {
    return { battles: [], bounties: [] };
  }

  function sanitizeChronicleBattle(raw) {
    if (!raw || typeof raw !== 'object') return null;
    return {
      month: Math.max(1, Math.floor(Number(raw.month) || 1)),
      week: Math.max(1, Math.min(4, Math.floor(Number(raw.week) || 1))),
      district: String(raw.district || ''),
      boss: String(raw.boss || ''),
      supplierName: String(raw.supplierName || ''),
      victory: Boolean(raw.victory),
      newlyUnlocked: Boolean(raw.newlyUnlocked),
      cashGain: Math.max(0, Math.floor(Number(raw.cashGain) || 0)),
      scoreGain: Math.floor(Number(raw.scoreGain) || 0),
      wantedPct: Math.max(0, Math.min(100, Math.round(Number(raw.wantedPct) || 0)))
    };
  }

  function sanitizeChronicleBounty(raw) {
    if (!raw || typeof raw !== 'object') return null;
    return {
      month: Math.max(1, Math.floor(Number(raw.month) || 1)),
      week: Math.max(1, Math.min(4, Math.floor(Number(raw.week) || 1))),
      tierLabel: String(raw.tierLabel || ''),
      bossName: String(raw.bossName || ''),
      cashAward: Math.max(0, Math.floor(Number(raw.cashAward) || 0)),
      upgradeName: String(raw.upgradeName || ''),
      scoreBonus: Math.max(0, Math.floor(Number(raw.scoreBonus) || 0))
    };
  }

  function ensureMonthlyChronicle() {
    if (!state.monthlyChronicle || typeof state.monthlyChronicle !== 'object') {
      state.monthlyChronicle = createInitialMonthlyChronicle();
    }
    const mc = state.monthlyChronicle;
    if (!Array.isArray(mc.battles)) mc.battles = [];
    if (!Array.isArray(mc.bounties)) mc.bounties = [];
    return mc;
  }

  function recordMonthlyBattle(entry) {
    const mc = ensureMonthlyChronicle();
    const clean = sanitizeChronicleBattle(entry);
    if (!clean) return;
    mc.battles.push(clean);
    if (mc.battles.length > 30) mc.battles = mc.battles.slice(-30);
  }

  function recordMonthlyBounty(entry) {
    const mc = ensureMonthlyChronicle();
    const clean = sanitizeChronicleBounty(entry);
    if (!clean) return;
    mc.bounties.push(clean);
    if (mc.bounties.length > 20) mc.bounties = mc.bounties.slice(-20);
  }

  function archiveMonthlyChronicle(settledMonth) {
    const cur = ensureMonthlyChronicle();
    state.newspaperChronicle = {
      settledMonth: Math.max(1, Math.floor(Number(settledMonth) || state.month)),
      battles: cur.battles.slice(),
      bounties: cur.bounties.slice()
    };
    state.monthlyChronicle = createInitialMonthlyChronicle();
  }

  function createInitialWantedBoard() {
    return {
      battlesWon: 0,
      progressPct: 0,
      bossProgress: { fish: 0, pig: 0, cow: 0, plant: 0, spice: 0 },
      defeats: { fish: 0, pig: 0, cow: 0, plant: 0, spice: 0 },
      claimedIds: [],
      imperialPlaque: false
    };
  }

  function isWantedRankMet(bounty, restClass) {
    if (!bounty) return false;
    const curIdx = RANKS.indexOf(restClass || state.restClass);
    const reqIdx = RANKS.indexOf(bounty.reqRank || 'F');
    return curIdx >= (reqIdx < 0 ? 0 : reqIdx);
  }

  function getWantedBountyCash(bounty, restClass) {
    const rk = restClass || state.restClass;
    const base = WANTED_RANK_BASE_AWARD[rk] || WANTED_RANK_BASE_AWARD.F;
    return Math.round(base * (Number(bounty && bounty.cashMult) || 1));
  }

  function ensureWantedBoard() {
    if (!state.wantedBoard || typeof state.wantedBoard !== 'object') {
      state.wantedBoard = createInitialWantedBoard();
    }
    const wb = state.wantedBoard;
    wb.battlesWon = Math.max(0, Math.floor(Number(wb.battlesWon) || 0));
    if (!wb.defeats || typeof wb.defeats !== 'object') wb.defeats = {};
    if (!wb.bossProgress || typeof wb.bossProgress !== 'object') wb.bossProgress = {};
    let sumPct = 0;
    ING_KEYS.forEach(function (k) {
      const defCount = Math.max(0, Math.floor(Number(wb.defeats[k]) || 0));
      wb.defeats[k] = defCount;
      const rawPct = wb.bossProgress[k] !== undefined
        ? Number(wb.bossProgress[k])
        : (defCount * (WANTED_BOSS_POINTS[k] || 20));
      const clamped = Math.max(0, Math.min(100, Math.round(isFinite(rawPct) ? rawPct : 0)));
      wb.bossProgress[k] = clamped;
      sumPct += clamped;
    });
    wb.progressPct = Math.round(sumPct / ING_KEYS.length);
    wb.imperialPlaque = Boolean(wb.imperialPlaque);
    if (!Array.isArray(wb.claimedIds)) wb.claimedIds = [];
    return wb;
  }

  function getClaimableBounties() {
    const wb = ensureWantedBoard();
    return WANTED_BOUNTIES.filter(function (b) {
      return (wb.bossProgress[b.bossId] || 0) >= 100 &&
        isWantedRankMet(b, state.restClass) &&
        wb.claimedIds.indexOf(b.id) === -1;
    });
  }

  function recordWantedBattleWin(supplierId) {
    const wb = ensureWantedBoard();
    const key = (supplierId && wb.bossProgress[supplierId] !== undefined) ? supplierId : '';
    const beforePct = key ? wb.bossProgress[key] : wb.progressPct;
    const gain = (key && WANTED_BOSS_POINTS[key]) ? WANTED_BOSS_POINTS[key] : 20;
    wb.battlesWon += 1;
    if (key) {
      wb.defeats[key] += 1;
      wb.bossProgress[key] = Math.min(100, wb.bossProgress[key] + gain);
    }
    let sumPct = 0;
    ING_KEYS.forEach(function (k) { sumPct += wb.bossProgress[k] || 0; });
    wb.progressPct = Math.round(sumPct / ING_KEYS.length);
    const bossName = (key && state.suppliers[key] && state.suppliers[key].boss) || '目標要犯';
    return {
      bossId: key,
      bossName: bossName,
      gainedPct: gain,
      beforePct: beforePct,
      afterPct: key ? wb.bossProgress[key] : wb.progressPct,
      overallPct: wb.progressPct,
      readyCount: getClaimableBounties().length
    };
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
      loanUsesByRank: {},
      deposit: 0,
      totalDepositInterest: 0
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

  const CN_MONTHS = ['立春', '驚蟄', '清明', '立夏', '芒種', '小暑', '立秋', '白露', '寒露', '立冬', '大雪', '小寒'];
  const CN_WEEKS = ['第一週', '第二週', '第三週', '第四週'];
  const CN_DIGITS = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
  const CITY_FESTIVALS = [
    {
      id: 'mid_autumn',
      monthIndex: 6,
      monthName: '立秋',
      icon: '🏮',
      name: '中秋節盛會',
      location: '怡紅院',
      summary: '九龍城舉辦中秋節盛會，全數絕代潛力傳奇人物均僅出現於「怡紅院」！挑戰 5 題猜燈謎贏取絕代廚師聘書，挑戰 5 題對詩贏取絕代跑堂聘書。',
      action: 'open-festival',
      actionMode: 'hub'
    }
  ];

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

  function isMidAutumnFestival(month) {
    const m = Math.max(1, Math.floor(Number(month || state.month) || 1));
    return ((m - 1) % 12) === 6; // 立秋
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
        } else if (key === 'monthlyChronicle') {
          const mc = (parsed.monthlyChronicle && typeof parsed.monthlyChronicle === 'object') ? parsed.monthlyChronicle : {};
          state.monthlyChronicle = {
            battles: Array.isArray(mc.battles) ? mc.battles.map(sanitizeChronicleBattle).filter(Boolean).slice(-30) : [],
            bounties: Array.isArray(mc.bounties) ? mc.bounties.map(sanitizeChronicleBounty).filter(Boolean).slice(-20) : []
          };
        } else if (key === 'newspaperChronicle') {
          const nc = (parsed.newspaperChronicle && typeof parsed.newspaperChronicle === 'object') ? parsed.newspaperChronicle : null;
          state.newspaperChronicle = nc ? {
            settledMonth: Math.max(1, Math.floor(Number(nc.settledMonth) || 1)),
            battles: Array.isArray(nc.battles) ? nc.battles.map(sanitizeChronicleBattle).filter(Boolean).slice(-30) : [],
            bounties: Array.isArray(nc.bounties) ? nc.bounties.map(sanitizeChronicleBounty).filter(Boolean).slice(-20) : []
          } : null;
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
            return Object.assign({}, def, saved ? {
              bought: Boolean(saved.bought),
              upgraded: Boolean(saved.upgraded),
              upgradeName: typeof saved.upgradeName === 'string' ? saved.upgradeName : '',
              upgradeAmbience: Math.max(0, Math.floor(Number(saved.upgradeAmbience) || 0))
            } : {});
          });
        } else if (key === 'wantedBoard') {
          const savedWb = (parsed.wantedBoard && typeof parsed.wantedBoard === 'object') ? parsed.wantedBoard : {};
          const defeats = {};
          const bossProgress = {};
          let sumPct = 0;
          ING_KEYS.forEach(function (k) {
            const dc = Math.max(0, Math.floor(Number(savedWb.defeats && savedWb.defeats[k]) || 0));
            defeats[k] = dc;
            const rawBp = (savedWb.bossProgress && savedWb.bossProgress[k] !== undefined)
              ? Number(savedWb.bossProgress[k])
              : (dc * (WANTED_BOSS_POINTS[k] || 20));
            const bp = Math.max(0, Math.min(100, Math.round(isFinite(rawBp) ? rawBp : 0)));
            bossProgress[k] = bp;
            sumPct += bp;
          });
          const validIds = WANTED_BOUNTIES.map(function (b) { return b.id; });
          const claimedIds = Array.isArray(savedWb.claimedIds)
            ? savedWb.claimedIds.filter(function (id, idx, arr) { return validIds.indexOf(id) !== -1 && arr.indexOf(id) === idx; })
            : [];
          state.wantedBoard = {
            battlesWon: Math.max(0, Math.floor(Number(savedWb.battlesWon) || 0)),
            progressPct: Math.round(sumPct / ING_KEYS.length),
            bossProgress: bossProgress,
            defeats: defeats,
            claimedIds: claimedIds,
            imperialPlaque: Boolean(savedWb.imperialPlaque)
          };
        } else if (key === 'guildOffer') {
          const go = (parsed.guildOffer && typeof parsed.guildOffer === 'object') ? parsed.guildOffer : null;
          if (go && isFinite(Number(go.month))) {
            const validW = RED_CHAMBER_RECRUITS.map(function (r) { return r.name; });
            const validC = WATER_MARGIN_INMATES.map(function (c) { return c.name; });
            const wList = Array.isArray(go.waiters)
              ? go.waiters.filter(function (n, idx, arr) { return validW.indexOf(n) !== -1 && arr.indexOf(n) === idx; }).slice(0, GUILD_MONTHLY_CANDIDATES)
              : [];
            const cList = Array.isArray(go.chefs)
              ? go.chefs.filter(function (n, idx, arr) { return validC.indexOf(n) !== -1 && arr.indexOf(n) === idx; }).slice(0, GUILD_MONTHLY_CANDIDATES)
              : [];
            state.guildOffer = {
              month: Math.max(1, Math.floor(Number(go.month))),
              waiters: wList,
              chefs: cList
            };
          } else {
            state.guildOffer = null;
          }
        } else if (key === 'kitchenEquipment' && Array.isArray(parsed.kitchenEquipment)) {
          const byId = {};
          parsed.kitchenEquipment.forEach(function (item) {
            if (item && item.id) byId[item.id] = item;
          });
          state.kitchenEquipment = defaults.kitchenEquipment.map(function (def) {
            const saved = byId[def.id];
            const lv = saved ? Math.floor(Number(saved.level) || 1) : def.level;
            return Object.assign({}, def, {
              level: Math.max(1, Math.min(KITCHEN_EQUIPMENT_MAX_LEVEL, lv)),
              maxLevel: KITCHEN_EQUIPMENT_MAX_LEVEL
            });
          });
        } else if (key === 'equipmentUpgradesByRank') {
          const cleanEqUses = {};
          if (parsed.equipmentUpgradesByRank && typeof parsed.equipmentUpgradesByRank === 'object') {
            RANKS.forEach(function (rk) {
              const u = Number(parsed.equipmentUpgradesByRank[rk]);
              if (isFinite(u) && u > 0) {
                cleanEqUses[rk] = Math.min(KITCHEN_EQUIP_UPGRADES_PER_RANK, Math.floor(u));
              }
            });
          }
          state.equipmentUpgradesByRank = cleanEqUses;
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
              requiredRoles: def.requiredRoles.slice(),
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
                requiredRoles: Array.isArray(d.requiredRoles) && d.requiredRoles.length ? d.requiredRoles.slice() : ['wok'],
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
          const depositNum = Number(bk.deposit);
          const totalDepIntNum = Number(bk.totalDepositInterest);
          state.bank = {
            stocks: normStocks,
            loans: normLoans,
            loanUsesByRank: cleanLoanUses,
            deposit: isFinite(depositNum) && depositNum > 0 ? Math.floor(depositNum) : 0,
            totalDepositInterest: isFinite(totalDepIntNum) && totalDepIntNum > 0 ? Math.floor(totalDepIntNum) : 0
          };
        } else if (key === 'fishPool') {
          const fp = (parsed.fishPool && typeof parsed.fishPool === 'object') ? parsed.fishPool : {};
          const rateNum = Number(fp.hourlyRate);
          const ts = Number(fp.lastGrowthAt);
          const readyNum = Number(fp.ready);
          const cleanCleared = {};
          if (fp.clearedByRank && typeof fp.clearedByRank === 'object') {
            RANKS.forEach(function (rk) {
              if (Array.isArray(fp.clearedByRank[rk])) {
                cleanCleared[rk] = [];
                for (let i = 0; i < FISH_POOL_SPOTS; i++) {
                  cleanCleared[rk].push(Boolean(fp.clearedByRank[rk][i]));
                }
              }
            });
          }
          state.fishPool = {
            hourlyRate: isFinite(rateNum) && rateNum >= 0 ? Math.floor(rateNum) : 0,
            lastGrowthAt: isFinite(ts) && ts >= 0 ? ts : 0,
            ready: isFinite(readyNum) ? Math.max(0, Math.min(FARM_PLOT_READY_CAP, Math.floor(readyNum))) : 0,
            clearedByRank: cleanCleared
          };
        } else if (key === 'festival') {
          const fv = (parsed.festival && typeof parsed.festival === 'object') ? parsed.festival : {};
          const hasRT = fv.riddleTickets !== undefined && isFinite(Number(fv.riddleTickets));
          const hasPT = fv.poetryTickets !== undefined && isFinite(Number(fv.poetryTickets));
          const rDone = Boolean(fv.riddlesDone);
          const pDone = Boolean(fv.poetryDone);
          const cHired = Boolean(fv.ssChefHired);
          const wHired = Boolean(fv.ssWaiterHired);
          state.festival = {
            riddlesDone: rDone,
            poetryDone: pDone,
            ssChefHired: cHired,
            ssWaiterHired: wHired,
            riddleTickets: hasRT ? Math.max(0, Math.floor(Number(fv.riddleTickets))) : ((rDone && !cHired) ? 1 : 0),
            poetryTickets: hasPT ? Math.max(0, Math.floor(Number(fv.poetryTickets))) : ((pDone && !wHired) ? 1 : 0)
          };
        } else if ((key === 'chefs' || key === 'waiters') && Array.isArray(parsed[key])) {
          state[key] = parsed[key].map(function (p) {
            const item = Object.assign({}, p);
            item.exp = Math.max(0, Number(item.exp) || 0);
            item.level = Math.max(1, Math.floor(Number(item.level) || 1));
            item.profileKey = item.profileKey || item.name;
            if (key === 'chefs' && (!item.kitchenRole || !KITCHEN_ROLES[item.kitchenRole])) {
              item.kitchenRole = '';
            }
            if (key === 'waiters' && (!item.waiterRole || !WAITER_ROLES[item.waiterRole])) {
              item.waiterRole = '';
            }
            normalizeStaffStamina(item);
            item.salary = calcStaffSalary(item);
            return item;
          });
          if (key === 'chefs') ensureChefKitchenRoles();
          if (key === 'waiters') ensureWaiterRoles();
          ensureOnDutyMinimums();
        } else if (key === 'restRoom') {
          state.restRoom = {
            autoRotate: Boolean(parsed.restRoom && parsed.restRoom.autoRotate)
          };
        } else if (key === 'favor') {
          const cleanFavor = createInitialFavorState();
          if (parsed.favor && typeof parsed.favor === 'object') {
            FAVOR_PARTNER_KEYS.forEach(function (fk) {
              const v = Number(parsed.favor[fk]);
              if (isFinite(v)) cleanFavor[fk] = Math.max(0, Math.min(FAVOR_MAX, Math.round(v)));
            });
          }
          state.favor = cleanFavor;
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
    KITCHEN_EQUIPMENT_MAX_LEVEL: KITCHEN_EQUIPMENT_MAX_LEVEL,
    KITCHEN_EQUIP_UPGRADES_PER_RANK: KITCHEN_EQUIP_UPGRADES_PER_RANK,
    KITCHEN_ROLE_KEYS: KITCHEN_ROLE_KEYS,
    KITCHEN_ROLES: KITCHEN_ROLES,
    KITCHEN_ROLE_SEATS: KITCHEN_ROLE_SEATS,
    getKitchenRoleSeats: getKitchenRoleSeats,
    getChefRoleScore: getChefRoleScore,
    getKitchenRoleCounts: getKitchenRoleCounts,
    ensureChefKitchenRoles: ensureChefKitchenRoles,
    setChefKitchenRole: setChefKitchenRole,
    getDishRequiredRoles: getDishRequiredRoles,
    getDishCookSpeedInfo: getDishCookSpeedInfo,
    getKitchenDeliverySpeedMult: getKitchenDeliverySpeedMult,
    getKitchenOverviewStats: getKitchenOverviewStats,
    WAITER_ROLE_KEYS: WAITER_ROLE_KEYS,
    WAITER_ROLES: WAITER_ROLES,
    WAITER_ROLE_SEATS: WAITER_ROLE_SEATS,
    getWaiterRoleSeats: getWaiterRoleSeats,
    getWaiterRoleScore: getWaiterRoleScore,
    getWaiterRoleCounts: getWaiterRoleCounts,
    ensureWaiterRoles: ensureWaiterRoles,
    setWaiterRole: setWaiterRole,
    getWaiterServiceStats: getWaiterServiceStats,
    STAMINA_MIN: STAMINA_MIN,
    STAMINA_MAX: STAMINA_MAX,
    YIHONG_SLOW_DRAIN_MULT: YIHONG_SLOW_DRAIN_MULT,
    YIHONG_SLOW_DRAIN_SEC: YIHONG_SLOW_DRAIN_SEC,
    YIHONG_REST_ACTIVITIES: YIHONG_REST_ACTIVITIES,
    getYihongRestCost: getYihongRestCost,
    FAVOR_PARTNER_KEYS: FAVOR_PARTNER_KEYS,
    FAVOR_MAX: FAVOR_MAX,
    FAVOR_MAX_DISCOUNT: FAVOR_MAX_DISCOUNT,
    TAKEAWAY_MIN_QTY: TAKEAWAY_MIN_QTY,
    TAKEAWAY_MAX_QTY: TAKEAWAY_MAX_QTY,
    TAKEAWAY_REVENUE_BONUS: TAKEAWAY_REVENUE_BONUS,
    getPartnerFavor: getPartnerFavor,
    getPartnerDiscountRate: getPartnerDiscountRate,
    getPartnerDiscountPct: getPartnerDiscountPct,
    applyPartnerDiscount: applyPartnerDiscount,
    addPartnerFavor: addPartnerFavor,
    getSupplierUnitCost: getSupplierUnitCost,
    calcInitialMaxStamina: calcInitialMaxStamina,
    normalizeStaffStamina: normalizeStaffStamina,
    getStaffStaminaFactor: getStaffStaminaFactor,
    ensureOnDutyMinimums: ensureOnDutyMinimums,
    setStaffDuty: setStaffDuty,
    applyAutoRestRoom: applyAutoRestRoom,
    setAllStaffOnDuty: setAllStaffOnDuty,
    tickStaffStamina: tickStaffStamina,
    getRestRoomStats: getRestRoomStats,
    getBattleParty: getBattleParty,
    GUILD_MONTHLY_CANDIDATES: GUILD_MONTHLY_CANDIDATES,
    ensureMonthlyGuildOffer: ensureMonthlyGuildOffer,
    getEquipmentUpgradeStats: getEquipmentUpgradeStats,
    getKitchenEquipmentUpgradeCost: getKitchenEquipmentUpgradeCost,
    getKitchenCookSpeedMult: getKitchenCookSpeedMult,
    getKitchenQualityMult: getKitchenQualityMult,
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
    FISH_POOL_SPOTS: FISH_POOL_SPOTS,
    FISH_TARGET_SCORE: FISH_TARGET_SCORE,
    FISH_GAME_LIMIT_SEC: FISH_GAME_LIMIT_SEC,
    WANTED_BOSS_POINTS: WANTED_BOSS_POINTS,
    WANTED_RANK_BASE_AWARD: WANTED_RANK_BASE_AWARD,
    WANTED_BOUNTIES: WANTED_BOUNTIES,
    isWantedRankMet: isWantedRankMet,
    getWantedBountyCash: getWantedBountyCash,
    ensureWantedBoard: ensureWantedBoard,
    getClaimableBounties: getClaimableBounties,
    recordWantedBattleWin: recordWantedBattleWin,
    createInitialMonthlyChronicle: createInitialMonthlyChronicle,
    ensureMonthlyChronicle: ensureMonthlyChronicle,
    recordMonthlyBattle: recordMonthlyBattle,
    recordMonthlyBounty: recordMonthlyBounty,
    archiveMonthlyChronicle: archiveMonthlyChronicle,
    BANK_LOAN_TIERS: BANK_LOAN_TIERS,
    BANK_DEPOSIT_RATES: BANK_DEPOSIT_RATES,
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
    WATER_MARGIN_ALL: WATER_MARGIN_ALL,
    RED_CHAMBER_ALL: RED_CHAMBER_ALL,
    FESTIVAL_SS_CHEFS: FESTIVAL_SS_CHEFS,
    FESTIVAL_SS_WAITERS: FESTIVAL_SS_WAITERS,
    WATER_MARGIN_POOL: WATER_MARGIN_POOL,
    WATER_MARGIN_INMATES: WATER_MARGIN_INMATES,
    RED_CHAMBER_POOL: RED_CHAMBER_POOL,
    RED_CHAMBER_RECRUITS: RED_CHAMBER_RECRUITS,
    STAFF_PROFILES: STAFF_PROFILES,
    getStaffProfile: getStaffProfile,
    RANDOM_EVENTS: RANDOM_EVENTS,
    createInitialState: createInitialState,
    state: state,
    avgStats: avgStats,
    calcRank: calcRank,
    RANK_LABELS: RANK_LABELS,
    formatRankLabel: formatRankLabel,
    RESTAURANT_RANK_LABELS: RESTAURANT_RANK_LABELS,
    formatRestRankLabel: formatRestRankLabel,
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
    CN_MONTHS: CN_MONTHS,
    CN_WEEKS: CN_WEEKS,
    CITY_FESTIVALS: CITY_FESTIVALS,
    toChineseNumber: toChineseNumber,
    formatChineseMonth: formatChineseMonth,
    isMidAutumnFestival: isMidAutumnFestival,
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
