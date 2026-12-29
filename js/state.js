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
  const KITCHEN_EQUIPMENT_MAX_LEVEL = 5;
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
  const WANTED_BOSS_POINTS = { pig: 10, plant: 10, fish: 15, spice: 15, cow: 20 };
  const WANTED_BOUNTIES = [
    {
      id: 'bounty_25',
      threshold: 25,
      tierLabel: '銅榜懸賞',
      moneyAward: 1500,
      decoId: 'lantern',
      upgradeName: '鎏金大紅宮燈',
      ambienceBonus: 12,
      scoreBonus: 15,
      desc: '將「大紅宮燈」永久升級為「鎏金大紅宮燈」（環境值再 +12、評分 +15）'
    },
    {
      id: 'bounty_50',
      threshold: 50,
      tierLabel: '銀榜懸賞',
      moneyAward: 5000,
      decoId: 'screen',
      upgradeName: '描金山水屏風',
      ambienceBonus: 18,
      scoreBonus: 22,
      desc: '將「山水屏風」永久升級為「描金山水屏風」（環境值再 +18、評分 +22）'
    },
    {
      id: 'bounty_75',
      threshold: 75,
      tierLabel: '金榜懸賞',
      moneyAward: 15000,
      decoId: 'guzheng',
      upgradeName: '紫檀鳳首古箏',
      ambienceBonus: 26,
      scoreBonus: 32,
      desc: '將「古箏雅座」永久升級為「紫檀鳳首古箏」（環境值再 +26、評分 +32）'
    },
    {
      id: 'bounty_100',
      threshold: 100,
      tierLabel: '御賜天榜',
      moneyAward: 50000,
      decoId: 'porcelain',
      upgradeName: '御窯描金青花瓷',
      ambienceBonus: 38,
      scoreBonus: 50,
      desc: '將「青花名瓷茶具」永久升級為「御窯描金青花瓷」（環境值再 +38、評分 +50）'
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
  const WATER_MARGIN_INMATES = [
    { name: '宋江', title: '及時雨', crime: '私放晁蓋，聚眾梁山', bail: 700, stats: { spd: 22, skill: 26, knowledge: 30, teamwork: 34 } },
    { name: '林沖', title: '豹子頭', crime: '誤入白虎堂，怒殺陸謙', bail: 750, stats: { spd: 32, skill: 34, knowledge: 24, teamwork: 28 } },
    { name: '燕青', title: '浪子', crime: '夜闖東京，抗拒官府', bail: 720, stats: { spd: 36, skill: 30, knowledge: 26, teamwork: 30 } },
    { name: '孫二娘', title: '母夜叉', crime: '十字坡黑店案', bail: 680, stats: { spd: 26, skill: 36, knowledge: 24, teamwork: 22 } },
    { name: '李逵', title: '黑旋風', crime: '劫法場鬧江州', bail: 580, stats: { spd: 30, skill: 24, knowledge: 14, teamwork: 24 } },
    { name: '張青', title: '菜園子', crime: '包庇江湖逃犯', bail: 600, stats: { spd: 24, skill: 28, knowledge: 26, teamwork: 26 } },
    { name: '顧大嫂', title: '母大蟲', crime: '登州劫牢案', bail: 640, stats: { spd: 26, skill: 30, knowledge: 22, teamwork: 28 } },
    { name: '柴進', title: '小旋風', crime: '收容欽犯，私藏兵器', bail: 680, stats: { spd: 22, skill: 24, knowledge: 34, teamwork: 30 } },
    { name: '花榮', title: '小李廣', crime: '清風寨反官兵', bail: 720, stats: { spd: 34, skill: 32, knowledge: 24, teamwork: 28 } },
    { name: '吳用', title: '智多星', crime: '智取生辰綱主謀', bail: 780, stats: { spd: 24, skill: 28, knowledge: 42, teamwork: 34 } }
  ];
  const RED_CHAMBER_POOL = ['薛寶釵', '晴雯', '襲人', '史湘雲', '紫鵑', '探春', '迎春', '惜春', '香菱', '平兒'];

  const STAFF_PROFILES = {
    // ── 《水滸傳》廚師 (13) ──
    '魯智深': { nickname: '花和尚', origin: '《水滸傳》', intro: '原為渭州提轄，力能倒拔垂楊柳，性情豪爽仗義；入廚後擅以重鐵大鍋旺火快炒，護衛前廳寸步不讓。', statCaps: { spd: 78, skill: 90, knowledge: 68, teamwork: 92 } },
    '武松': { nickname: '行者', origin: '《水滸傳》', intro: '景陽岡打虎英雄，膽識過人且刀法凌厲；切配雕花乾脆俐落，遇惡客鬧事更是鎮場第一好手。', statCaps: { spd: 88, skill: 94, knowledge: 64, teamwork: 76 } },
    '宋江': { nickname: '及時雨', origin: '《水滸傳》', intro: '鄆城押司出身，疏財仗義、最重同袍情誼；調度後廚默契極佳，能將眾好漢之力凝聚一處。', statCaps: { spd: 72, skill: 80, knowledge: 88, teamwork: 96 } },
    '林沖': { nickname: '豹子頭', origin: '《水滸傳》', intro: '原八十萬禁軍教頭，槍法與廚藝皆嚴謹沉穩；刀工精準、火候穩定，乃後廚中流砥柱。', statCaps: { spd: 90, skill: 95, knowledge: 78, teamwork: 86 } },
    '燕青': { nickname: '浪子', origin: '《水滸傳》', intro: '聰敏機警、多才多藝，相撲吹彈樣樣精通；出菜身法極快，擅長精巧細膩的京師名菜。', statCaps: { spd: 95, skill: 88, knowledge: 84, teamwork: 88 } },
    '孫二娘': { nickname: '母夜叉', origin: '《水滸傳》', intro: '原十字坡客棧女掌櫃，熟諳老火滷味與秘製肉包；下手果決，火候與調味別具江湖奇香。', statCaps: { spd: 82, skill: 92, knowledge: 76, teamwork: 72 } },
    '李逵': { nickname: '黑旋風', origin: '《水滸傳》', intro: '手持雙板斧、嫉惡如仇的莽撞漢子；剁餡猛火勢如破竹，惟不耐繁複古譜，學識上限較低。', statCaps: { spd: 88, skill: 82, knowledge: 42, teamwork: 76 } },
    '張青': { nickname: '菜園子', origin: '《水滸傳》', intro: '種菜出身的江湖好漢，熟知時令鮮蔬與草木之性；性情敦厚穩重，各項本領均衡紮實。', statCaps: { spd: 76, skill: 82, knowledge: 84, teamwork: 82 } },
    '顧大嫂': { nickname: '母大蟲', origin: '《水滸傳》', intro: '登州開酒店出身，豪邁潑辣、嗓門洪亮；擅長大鍋硬菜與統籌後廚雜務，最不怕客潮湧至。', statCaps: { spd: 80, skill: 86, knowledge: 72, teamwork: 86 } },
    '柴進': { nickname: '小旋風', origin: '《水滸傳》', intro: '後周皇裔、素好結交天下豪傑；見識廣博，深諳宮廷御膳與名茶禮數，惟親手操刀略遜武將。', statCaps: { spd: 72, skill: 78, knowledge: 94, teamwork: 90 } },
    '花榮': { nickname: '小李廣', origin: '《水滸傳》', intro: '百步穿楊神箭手，眼明手快、心細如髮；擺盤調味分毫不差，出菜速度在後廚名列前茅。', statCaps: { spd: 94, skill: 90, knowledge: 78, teamwork: 84 } },
    '吳用': { nickname: '智多星', origin: '《水滸傳》', intro: '梁山軍師，足智多謀、博覽群書；精通各路古籍名菜配方與工序排程，能以巧勁補體力之不足。', statCaps: { spd: 74, skill: 82, knowledge: 98, teamwork: 94 } },
    '盧俊義': { nickname: '玉麒麟', origin: '《水滸傳》', intro: '河北第一名士，棍棒天下無雙、氣度雍容；中秋燈謎顯真才，入廚後四維皆達絕頂，乃傳奇大廚。', statCaps: { spd: 100, skill: 100, knowledge: 100, teamwork: 100 } },
    // ── 《紅樓夢》跑堂 (14) ──
    '林黛玉': { nickname: '瀟湘妃子', origin: '《紅樓夢》', intro: '寄居榮府的詩詞奇才，品味孤高清雅；泡茶點香技藝絕佳，惟體質纖弱，不喜繁瑣庶務管理。', statCaps: { spd: 84, skill: 94, management: 72, teamwork: 76 } },
    '賈寶玉': { nickname: '怡紅公子', origin: '《紅樓夢》', intro: '銜玉而生、溫潤多情，最善體貼賓客心意；與同僚相處融洽，能令雅座賓至如歸，惟無心算計經營。', statCaps: { spd: 84, skill: 82, management: 70, teamwork: 94 } },
    '王熙鳳': { nickname: '鳳辣子', origin: '《紅樓夢》', intro: '榮國府總管管家，口齒伶俐、雷厲風行；控場調度與帳目管理冠絕前廳，獨步江湖的女強人。', statCaps: { spd: 92, skill: 86, management: 96, teamwork: 78 } },
    '薛寶釵': { nickname: '蘅蕪君', origin: '《紅樓夢》', intro: '端莊大方、通達人情世故，深諳待客之道與持家理財；前廳管理與團隊協作皆屬上乘之材。', statCaps: { spd: 82, skill: 88, management: 94, teamwork: 92 } },
    '晴雯': { nickname: '芙蓉仙子', origin: '《紅樓夢》', intro: '心靈手巧、性情率真剛烈，奉茶手勢靈動飄逸；速度與技藝天賦極高，惟脾氣直爽較不擅圓融協作。', statCaps: { spd: 94, skill: 92, management: 68, teamwork: 70 } },
    '襲人': { nickname: '花解語', origin: '《紅樓夢》', intro: '溫柔賢淑、細心周到，處處為茶樓與賓客著想；團隊配合默契極高，是最可靠的前廳支柱。', statCaps: { spd: 82, skill: 84, management: 84, teamwork: 94 } },
    '史湘雲': { nickname: '枕霞舊友', origin: '《紅樓夢》', intro: '豪爽活潑、醉臥芍藥茵的才女；腳程輕快、言笑晏晏，最能炒熱大堂氣氛，令食客流連忘返。', statCaps: { spd: 92, skill: 86, management: 74, teamwork: 88 } },
    '紫鵑': { nickname: '慧心巧婢', origin: '《紅樓夢》', intro: '黛玉身邊最貼心的慧心侍女，察言觀色細膩入微；危機應對穩妥得體，深得挑剔茶客信賴。', statCaps: { spd: 84, skill: 86, management: 82, teamwork: 90 } },
    '探春': { nickname: '蕉下客', origin: '《紅樓夢》', intro: '精明能幹、志向高遠，曾興利除弊整頓大觀園；管理天賦卓越，善於梳理堂口秩序與提升營收。', statCaps: { spd: 86, skill: 86, management: 94, teamwork: 86 } },
    '迎春': { nickname: '二木頭', origin: '《紅樓夢》', intro: '溫順恬靜、與世無爭，待客和氣不急不躁；雖不擅快節奏搶單與強勢控場，仍能安穩照料雅座。', statCaps: { spd: 66, skill: 72, management: 60, teamwork: 78 } },
    '惜春': { nickname: '藕榭居士', origin: '《紅樓夢》', intro: '孤介清高、擅長工筆丹青，對茶席擺設講究美感；技藝獨具匠心，惟性喜清靜，不愛繁雜交際。', statCaps: { spd: 74, skill: 88, management: 66, teamwork: 68 } },
    '香菱': { nickname: '慕雅女史', origin: '《紅樓夢》', intro: '勤奮好學、癡迷吟詩品茗，雖歷經坎坷仍赤誠待人；勤能補拙，技藝與團隊成長空間頗為紮實。', statCaps: { spd: 80, skill: 86, management: 72, teamwork: 86 } },
    '平兒': { nickname: '俏平兒', origin: '《紅樓夢》', intro: '王熙鳳得力助手，處事公道圓融、八面玲瓏；既懂高超管理手腕，又深得上下人心，全能賢才。', statCaps: { spd: 88, skill: 86, management: 92, teamwork: 92 } },
    '賈元春': { nickname: '貴妃掌茶', origin: '《紅樓夢》', intro: '賢德貴妃親臨中秋雅集，儀態萬方、御賜茗禮冠絕京華；四維上限皆達滿值，乃傳世 SS 級前廳之首。', statCaps: { spd: 100, skill: 100, management: 100, teamwork: 100 } }
  };

  function getStaffProfile(member) {
    const m = member || {};
    const key = m.profileKey && STAFF_PROFILES[m.profileKey]
      ? m.profileKey
      : (m.name && STAFF_PROFILES[m.name] ? m.name : '');
    const base = key
      ? STAFF_PROFILES[key]
      : (m.role === 'chef'
          ? { nickname: '梁山新秀', origin: '《水滸傳》', intro: '慕名投奔茶樓的江湖好漢，勤練火候與刀工，誓要在京師食界闖出名堂。', statCaps: { spd: 80, skill: 82, knowledge: 74, teamwork: 80 } }
          : { nickname: '大觀新秀', origin: '《紅樓夢》', intro: '出身書香門第的茶樓新進跑堂，溫文有禮、手腳麻利，正虛心磨練茶藝與堂口禮數。', statCaps: { spd: 82, skill: 80, management: 78, teamwork: 82 } });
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
      kitchenEquipment: createInitialKitchenEquipment(),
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
        ssWaiterHired: false
      },
      chefs: [
        { id: 'c1', name: '魯智深', profileKey: '魯智深', role: 'chef', level: 1, stats: { spd: 24, skill: 32, knowledge: 22, teamwork: 28 }, salary: 310, exp: 0 },
        { id: 'c2', name: '武松', profileKey: '武松', role: 'chef', level: 1, stats: { spd: 28, skill: 35, knowledge: 18, teamwork: 24 }, salary: 310, exp: 0 }
      ],
      waiters: [
        { id: 'w1', name: '林黛玉', profileKey: '林黛玉', role: 'waiter', level: 1, stats: { spd: 32, skill: 28, management: 22, teamwork: 24 }, salary: 270, exp: 0 },
        { id: 'w2', name: '賈寶玉', profileKey: '賈寶玉', role: 'waiter', level: 1, stats: { spd: 30, skill: 24, management: 26, teamwork: 30 }, salary: 270, exp: 0 },
        { id: 'w3', name: '王熙鳳', profileKey: '王熙鳳', role: 'waiter', level: 1, stats: { spd: 36, skill: 30, management: 40, teamwork: 26 }, salary: 270, exp: 0 }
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

  function createInitialKitchenEquipment() {
    return [
      { id: 'stove', icon: '🔥', name: '磚砌猛火灶', category: '灶具', level: 1, maxLevel: KITCHEN_EQUIPMENT_MAX_LEVEL, baseCost: 450, desc: '強化灶火熱力，縮短每道菜品烹調時間（每級 -7% 烹調時間）。' },
      { id: 'wok', icon: '🍳', name: '玄鐵大炒鍋', category: '鍋具', level: 1, maxLevel: KITCHEN_EQUIPMENT_MAX_LEVEL, baseCost: 520, desc: '鍋氣醇厚均勻，提升堂食菜品收益（每級 +4% 售價加成）。' },
      { id: 'cleaver', icon: '🔪', name: '精鋼片菜刀', category: '刀工案板', level: 1, maxLevel: KITCHEN_EQUIPMENT_MAX_LEVEL, baseCost: 400, desc: '切配俐落迅速，加快備料出菜節奏（每級 -5% 烹調時間）。' },
      { id: 'pantry', icon: '🧊', name: '冰窖保鮮櫃', category: '儲鮮設備', level: 1, maxLevel: KITCHEN_EQUIPMENT_MAX_LEVEL, baseCost: 480, desc: '鎖住食材鮮度，額外提升菜品鮮美收益（每級 +3% 售價加成）。' }
    ];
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
    return Math.max(0.5, 1 - (stoveLv - 1) * 0.07 - (cleaverLv - 1) * 0.05);
  }

  function getKitchenQualityMult() {
    const list = Array.isArray(state.kitchenEquipment) ? state.kitchenEquipment : [];
    const wok = list.find(function (e) { return e.id === 'wok'; });
    const pantry = list.find(function (e) { return e.id === 'pantry'; });
    const wokLv = Math.max(1, Number(wok && wok.level) || 1);
    const pantryLv = Math.max(1, Number(pantry && pantry.level) || 1);
    return 1 + (wokLv - 1) * 0.04 + (pantryLv - 1) * 0.03;
  }

  function createInitialWantedBoard() {
    return {
      battlesWon: 0,
      progressPct: 0,
      defeats: { fish: 0, pig: 0, cow: 0, plant: 0, spice: 0 },
      claimedIds: []
    };
  }

  function ensureWantedBoard() {
    if (!state.wantedBoard || typeof state.wantedBoard !== 'object') {
      state.wantedBoard = createInitialWantedBoard();
    }
    const wb = state.wantedBoard;
    wb.battlesWon = Math.max(0, Math.floor(Number(wb.battlesWon) || 0));
    wb.progressPct = Math.max(0, Math.min(100, Math.round(Number(wb.progressPct) || 0)));
    if (!wb.defeats || typeof wb.defeats !== 'object') wb.defeats = {};
    ING_KEYS.forEach(function (k) {
      wb.defeats[k] = Math.max(0, Math.floor(Number(wb.defeats[k]) || 0));
    });
    if (!Array.isArray(wb.claimedIds)) wb.claimedIds = [];
    return wb;
  }

  function getClaimableBounties() {
    const wb = ensureWantedBoard();
    return WANTED_BOUNTIES.filter(function (b) {
      return wb.progressPct >= b.threshold && wb.claimedIds.indexOf(b.id) === -1;
    });
  }

  function recordWantedBattleWin(supplierId) {
    const wb = ensureWantedBoard();
    const beforePct = wb.progressPct;
    const gain = WANTED_BOSS_POINTS[supplierId] || 10;
    wb.battlesWon += 1;
    if (supplierId && wb.defeats[supplierId] !== undefined) {
      wb.defeats[supplierId] += 1;
    }
    wb.progressPct = Math.min(100, beforePct + gain);
    return {
      gainedPct: gain,
      beforePct: beforePct,
      afterPct: wb.progressPct,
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
      summary: '城鎮舉辦中秋節盛會，於「怡紅院」挑戰 5 題猜燈謎解鎖 SS 廚師「玉麒麟·盧俊義」，挑戰 5 題對詩解鎖 SS 跑堂「貴妃掌茶·賈元春」。',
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
          ING_KEYS.forEach(function (k) {
            defeats[k] = Math.max(0, Math.floor(Number(savedWb.defeats && savedWb.defeats[k]) || 0));
          });
          const validIds = WANTED_BOUNTIES.map(function (b) { return b.id; });
          const claimedIds = Array.isArray(savedWb.claimedIds)
            ? savedWb.claimedIds.filter(function (id, idx, arr) { return validIds.indexOf(id) !== -1 && arr.indexOf(id) === idx; })
            : [];
          state.wantedBoard = {
            battlesWon: Math.max(0, Math.floor(Number(savedWb.battlesWon) || 0)),
            progressPct: Math.max(0, Math.min(100, Math.round(Number(savedWb.progressPct) || 0))),
            defeats: defeats,
            claimedIds: claimedIds
          };
        } else if (key === 'kitchenEquipment' && Array.isArray(parsed.kitchenEquipment)) {
          const byId = {};
          parsed.kitchenEquipment.forEach(function (item) {
            if (item && item.id) byId[item.id] = item;
          });
          state.kitchenEquipment = defaults.kitchenEquipment.map(function (def) {
            const saved = byId[def.id];
            const lv = saved ? Math.floor(Number(saved.level) || 1) : def.level;
            return Object.assign({}, def, {
              level: Math.max(1, Math.min(def.maxLevel, lv))
            });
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
          state.festival = {
            riddlesDone: Boolean(fv.riddlesDone),
            poetryDone: Boolean(fv.poetryDone),
            ssChefHired: Boolean(fv.ssChefHired),
            ssWaiterHired: Boolean(fv.ssWaiterHired)
          };
        } else if ((key === 'chefs' || key === 'waiters') && Array.isArray(parsed[key])) {
          state[key] = parsed[key].map(function (p) {
            const item = Object.assign({}, p);
            item.exp = Math.max(0, Number(item.exp) || 0);
            item.level = Math.max(1, Math.floor(Number(item.level) || 1));
            item.profileKey = item.profileKey || item.name;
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
    KITCHEN_EQUIPMENT_MAX_LEVEL: KITCHEN_EQUIPMENT_MAX_LEVEL,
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
    WANTED_BOUNTIES: WANTED_BOUNTIES,
    ensureWantedBoard: ensureWantedBoard,
    getClaimableBounties: getClaimableBounties,
    recordWantedBattleWin: recordWantedBattleWin,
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
    WATER_MARGIN_INMATES: WATER_MARGIN_INMATES,
    RED_CHAMBER_POOL: RED_CHAMBER_POOL,
    STAFF_PROFILES: STAFF_PROFILES,
    getStaffProfile: getStaffProfile,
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
