(function () {
  'use strict';

  const TS = window.TeahouseState;
  const state = TS.state;
  const isMidAutumnFestival = TS.isMidAutumnFestival;
  const getClassLimits = TS.getClassLimits;
  const calcRank = TS.calcRank;
  const formatRankLabel = TS.formatRankLabel || function (r) { return String(r || ''); };
  const formatRestRankLabel = TS.formatRestRankLabel || formatRankLabel;
  const calcStaffSalary = TS.calcStaffSalary;
  const formatCurrency = TS.formatCurrency;
  const addLog = TS.addLog;
  const FESTIVAL_SS_CHEFS = TS.FESTIVAL_SS_CHEFS || [];
  const FESTIVAL_SS_WAITERS = TS.FESTIVAL_SS_WAITERS || [];
  const STAMINA_MIN = TS.STAMINA_MIN || 100;
  const STAMINA_MAX = TS.STAMINA_MAX || 200;
  const YIHONG_SLOW_DRAIN_SEC = TS.YIHONG_SLOW_DRAIN_SEC || 90;
  const YIHONG_REST_ACTIVITIES = TS.YIHONG_REST_ACTIVITIES || [];
  const getYihongRestCost = TS.getYihongRestCost || function () { return 0; };
  const normalizeStaffStamina = TS.normalizeStaffStamina || function (m) { return m; };
  const getStaffProfile = TS.getStaffProfile || function (m) { return { nickname: '', gender: 'M' }; };
  const getStaffStaminaFactor = TS.getStaffStaminaFactor || function () { return 1; };
  const FAVOR_MAX = TS.FAVOR_MAX || 100;
  const getPartnerFavor = TS.getPartnerFavor || function () { return 0; };
  const getPartnerDiscountPct = TS.getPartnerDiscountPct || function () { return 0; };
  const applyPartnerDiscount = TS.applyPartnerDiscount || function (c) { return Number(c) || 0; };

  const QUIZ_LEN = 5;
  const SS_HIRE_FEE = 2000; // 2 銀（預設保底）

  const RIDDLE_BANK = [
    { q: '中秋佳節盼團圓，遠方遊子心所念（猜一中藥名）', options: ['當歸', '甘草', '人參', '連翹'], ans: 0 },
    { q: '有時落在山腰，有時掛在樹梢，有時像面圓鏡，有時像把鐮刀（猜一自然物）', options: ['白雲', '月亮', '風箏', '燈籠'], ans: 1 },
    { q: '麻屋子，紅帳子，裡面住著白胖子（猜一食物）', options: ['荔枝', '核桃', '花生', '蓮子'], ans: 2 },
    { q: '煮肉燉湯不可少，雪白結晶味道好，入水即化無影蹤（猜一調味品）', options: ['花椒', '白糖', '食鹽', '八角'], ans: 2 },
    { q: '身穿綠袍肚裡紅，吐出黑籽滿口甜（猜一瓜果）', options: ['西瓜', '蜜瓜', '苦瓜', '冬瓜'], ans: 0 },
    { q: '兄弟七八個，圍著柱子坐，大家一分手，衣服就扯破（猜一食材）', options: ['洋蔥', '大蒜', '竹筍', '蓮藕'], ans: 1 },
    { q: '形如滿月印金紋，甜鹹豆沙裹其身，八月十五案上擺（猜一節慶點心）', options: ['湯圓', '粽子', '年糕', '月餅'], ans: 3 },
    { q: '春種一粒粟，秋收萬顆子，去殼蒸煮香滿屋（猜一作物）', options: ['茶葉', '稻穀', '棉花', '芝麻'], ans: 1 },
    { q: '一口咬掉牛尾巴（猜一字）', options: ['告', '午', '生', '件'], ans: 0 },
    { q: '千里相逢（猜一字）', options: ['合', '重', '仲', '香'], ans: 1 }
  ];

  const POETRY_BANK = [
    { q: '蘇軾《水調歌頭》：「但願人長久，＿＿＿＿＿＿。」', options: ['千里共嬋娟', '天涯共此時', '明月照大江', '舉杯消愁難'], ans: 0 },
    { q: '張九齡《望月懷遠》：「海上生明月，＿＿＿＿＿＿。」', options: ['千里共嬋娟', '對影成三人', '天涯共此時', '把酒問青天'], ans: 2 },
    { q: '李白《月下獨酌》：「舉杯邀明月，＿＿＿＿＿＿。」', options: ['疑是地上霜', '對影成三人', '夜半鐘聲到', '月是故鄉明'], ans: 1 },
    { q: '杜甫《月夜憶舍弟》：「露從今夜白，＿＿＿＿＿＿。」', options: ['天氣晚來秋', '江楓漁火對', '月是故鄉明', '秋水共長天'], ans: 2 },
    { q: '蘇軾《水調歌頭》：「明月幾時有？＿＿＿＿＿＿。」', options: ['疑是地上霜', '把酒問青天', '不知秋思落', '人有悲歡離'], ans: 1 },
    { q: '王維《山居秋暝》：「空山新雨後，＿＿＿＿＿＿。」', options: ['天氣晚來秋', '明月松間照', '清泉石上流', '竹喧歸浣女'], ans: 0 },
    { q: '王勃《滕王閣序》：「落霞與孤鶩齊飛，＿＿＿＿＿＿。」', options: ['明月何時照我還', '秋水共長天一色', '霜葉紅於二月花', '千里江陵一日還'], ans: 1 },
    { q: '張繼《楓橋夜泊》：「月落烏啼霜滿天，＿＿＿＿＿＿。」', options: ['姑蘇城外寒山寺', '夜半鐘聲到客船', '江楓漁火對愁眠', '秋水共長天一色'], ans: 2 },
    { q: '王安石《泊船瓜洲》：「春風又綠江南岸，＿＿＿＿＿＿。」', options: ['明月何時照我還', '千里共嬋娟', '月是故鄉明', '疑是地上霜'], ans: 0 },
    { q: '李白《靜夜思》：「床前明月光，＿＿＿＿＿＿。」', options: ['舉頭望明月', '疑是地上霜', '低頭思故鄉', '對影成三人'], ans: 1 }
  ];

  const OPT_LETTERS = ['A', 'B', 'C', 'D'];

  let isOpen = false;
  let callbacks = {};
  let notice = null;
  let quiz = null;
  let hubTab = 'rest';

  function getCurrentWeekKey() {
    return String(state.month) + '-' + String(state.week);
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = a[i];
      a[i] = a[j];
      a[j] = t;
    }
    return a;
  }

  function isStaffHired(role, charName) {
    const arr = role === 'chef' ? state.chefs : state.waiters;
    if (!Array.isArray(arr)) return false;
    return arr.some(function (m) {
      return m && (m.profileKey === charName || m.name === charName);
    });
  }

  function ensureFestivalState() {
    if (!state.festival || typeof state.festival !== 'object') {
      state.festival = {
        riddlesDone: false,
        poetryDone: false,
        ssChefHired: false,
        ssWaiterHired: false,
        riddleTickets: 0,
        poetryTickets: 0
      };
    }
    const fv = state.festival;
    if (fv.riddleTickets === undefined || !isFinite(Number(fv.riddleTickets))) {
      fv.riddleTickets = (fv.riddlesDone && !fv.ssChefHired) ? 1 : 0;
    } else {
      fv.riddleTickets = Math.max(0, Math.floor(Number(fv.riddleTickets)));
    }
    if (fv.poetryTickets === undefined || !isFinite(Number(fv.poetryTickets))) {
      fv.poetryTickets = (fv.poetryDone && !fv.ssWaiterHired) ? 1 : 0;
    } else {
      fv.poetryTickets = Math.max(0, Math.floor(Number(fv.poetryTickets)));
    }
    return fv;
  }

  function getStats() {
    const fv = ensureFestivalState();
    const active = isMidAutumnFestival(state.month);
    const mIdx = (Math.max(1, Math.floor(Number(state.month) || 1)) - 1) % 12;
    const monthsUntil = mIdx === 6 ? 0 : ((6 - mIdx + 12) % 12);
    const totalChefs = FESTIVAL_SS_CHEFS.length;
    const totalWaiters = FESTIVAL_SS_WAITERS.length;
    const hiredChefs = FESTIVAL_SS_CHEFS.filter(function (c) { return isStaffHired('chef', c.name); }).length;
    const hiredWaiters = FESTIVAL_SS_WAITERS.filter(function (w) { return isStaffHired('waiter', w.name); }).length;
    const availChefs = Math.max(0, totalChefs - hiredChefs);
    const availWaiters = Math.max(0, totalWaiters - hiredWaiters);
    const riddleTickets = fv.riddleTickets;
    const poetryTickets = fv.poetryTickets;
    const canClaimChef = riddleTickets > 0 && availChefs > 0;
    const canClaimWaiter = poetryTickets > 0 && availWaiters > 0;
    const hasPending = (active && (availChefs > 0 || availWaiters > 0)) || canClaimChef || canClaimWaiter;
    return {
      active: active,
      monthsUntil: monthsUntil,
      riddlesDone: Boolean(fv.riddlesDone),
      poetryDone: Boolean(fv.poetryDone),
      ssChefHired: totalChefs > 0 && hiredChefs >= totalChefs,
      ssWaiterHired: totalWaiters > 0 && hiredWaiters >= totalWaiters,
      riddleTickets: riddleTickets,
      poetryTickets: poetryTickets,
      hiredChefs: hiredChefs,
      totalChefs: totalChefs,
      availChefs: availChefs,
      hiredWaiters: hiredWaiters,
      totalWaiters: totalWaiters,
      availWaiters: availWaiters,
      canClaimChef: canClaimChef,
      canClaimWaiter: canClaimWaiter,
      hasPending: hasPending
    };
  }

  function notifyUpdate() {
    if (typeof callbacks.onUpdate === 'function') callbacks.onUpdate();
  }

  function startQuiz(kind) {
    const st = getStats();
    if (!st.active) {
      notice = { text: '中秋節盛會僅於「立秋」當月開放！', kind: 'warn' };
      renderHub();
      return;
    }
    if (kind === 'riddle' && st.availChefs <= 0) {
      notice = { text: '怡紅院絕代潛力廚師已全數延攬入廚，無需再領取聘書！', kind: 'ok' };
      renderHub();
      return;
    }
    if (kind === 'poetry' && st.availWaiters <= 0) {
      notice = { text: '怡紅院絕代潛力跑堂已全數延攬入堂，無需再領取聘書！', kind: 'ok' };
      renderHub();
      return;
    }
    const bank = kind === 'poetry' ? POETRY_BANK : RIDDLE_BANK;
    const picked = shuffle(bank).slice(0, QUIZ_LEN).map(function (item) {
      const correctText = item.options[item.ans];
      const opts = shuffle(item.options);
      return {
        q: item.q,
        options: opts,
        ans: opts.indexOf(correctText)
      };
    });

    notice = null;
    quiz = {
      kind: kind,
      items: picked,
      idx: 0,
      correct: 0,
      chosen: null,
      status: 'playing'
    };
    renderQuiz();
  }

  function sfx(key) {
    if (window.TeahouseAudio && typeof window.TeahouseAudio.playSfx === 'function') {
      window.TeahouseAudio.playSfx(key);
    }
  }

  function answerQuestion(optIdx) {
    if (!quiz || quiz.status !== 'playing' || quiz.chosen !== null) return;
    const cur = quiz.items[quiz.idx];
    if (!cur || optIdx < 0 || optIdx >= cur.options.length) return;
    quiz.chosen = optIdx;
    if (optIdx === cur.ans) {
      quiz.correct += 1;
      sfx('success');
    } else {
      sfx('error');
    }
    renderQuiz();
  }

  function nextQuestion() {
    if (!quiz || quiz.status !== 'playing' || quiz.chosen === null) return;
    if (quiz.idx + 1 < quiz.items.length) {
      quiz.idx += 1;
      quiz.chosen = null;
      renderQuiz();
      return;
    }

    const fv = ensureFestivalState();
    const passed = quiz.correct >= QUIZ_LEN;
    quiz.status = passed ? 'won' : 'lost';
    if (passed) {
      if (quiz.kind === 'riddle') {
        fv.riddlesDone = true;
        fv.riddleTickets += 1;
        addLog('中秋節怡紅院「猜燈謎」5/5 滿分通關！獲得「絕代廚師聘書」×1（現有 ' + fv.riddleTickets + ' 張），可於怡紅院任選聘請絕代潛力大廚！');
      } else {
        fv.poetryDone = true;
        fv.poetryTickets += 1;
        addLog('中秋節怡紅院「對詩雅集」5/5 滿分通關！獲得「絕代跑堂聘書」×1（現有 ' + fv.poetryTickets + ' 張），可於怡紅院任選聘請絕代潛力跑堂！');
      }
      notifyUpdate();
    }
    renderQuiz();
  }

  function hireLegend(role, charName) {
    const fv = ensureFestivalState();
    const limits = getClassLimits(state.restClass);
    const isChef = role === 'chef';
    const pool = isChef ? FESTIVAL_SS_CHEFS : FESTIVAL_SS_WAITERS;
    const def = pool.find(function (item) { return item.name === charName; });
    if (!def) return;

    if (isStaffHired(role, def.name)) {
      sfx('knock');
      notice = { text: '「' + def.title + '·' + def.name + '」已在茶樓任職中！', kind: 'warn' };
      renderHub();
      return;
    }

    const tickets = isChef ? fv.riddleTickets : fv.poetryTickets;
    if (tickets <= 0) {
      sfx('knock');
      notice = {
        text: '尚無「絕代' + (isChef ? '廚師' : '跑堂') + '聘書」！請於立秋中秋節完成怡紅院「' + (isChef ? '猜燈謎' : '對詩雅集') + '」5 題滿分賺取聘書。',
        kind: 'warn'
      };
      renderHub();
      return;
    }

    const curCount = isChef ? state.chefs.length : state.waiters.length;
    const maxCount = isChef ? limits.maxChefs : limits.maxWaiters;
    if (curCount >= maxCount) {
      sfx('knock');
      notice = {
        text: '「' + formatRestRankLabel(state.restClass) + '」' + (isChef ? '廚師' : '跑堂') + '名額已滿（' + curCount + '/' + maxCount + '），請先晉升茶樓等級！聘書會永久保留。',
        kind: 'warn'
      };
      renderHub();
      return;
    }

    const baseFee = Number(isChef ? def.bail : def.fee) || SS_HIRE_FEE;
    const fee = applyPartnerDiscount(baseFee, 'yihong');
    const discPct = getPartnerDiscountPct('yihong');
    if (state.money < fee) {
      sfx('knock');
      notice = { text: '財富不足！聘請「' + def.name + '」需要 ' + formatCurrency(fee) + (discPct > 0 ? '（已享好感 ' + discPct + '% 折扣）' : '') + '。', kind: 'warn' };
      renderHub();
      return;
    }

    state.money -= fee;
    if (isChef) fv.riddleTickets = Math.max(0, fv.riddleTickets - 1);
    else fv.poetryTickets = Math.max(0, fv.poetryTickets - 1);

    const member = {
      id: (isChef ? 'c_ss_' : 'w_ss_') + Date.now() + '_' + Math.floor(Math.random() * 1000),
      name: def.name,
      profileKey: def.name,
      role: isChef ? 'chef' : 'waiter',
      level: 1,
      stats: Object.assign({}, def.stats),
      salary: 0,
      exp: 0
    };
    member.salary = calcStaffSalary(member);
    if (typeof TS.normalizeStaffStamina === 'function') TS.normalizeStaffStamina(member);
    if (isChef) {
      state.chefs.push(member);
      if (typeof TS.ensureChefKitchenRoles === 'function') TS.ensureChefKitchenRoles();
      fv.ssChefHired = FESTIVAL_SS_CHEFS.every(function (c) { return isStaffHired('chef', c.name); });
    } else {
      state.waiters.push(member);
      if (typeof TS.ensureWaiterRoles === 'function') TS.ensureWaiterRoles();
      fv.ssWaiterHired = FESTIVAL_SS_WAITERS.every(function (w) { return isStaffHired('waiter', w.name); });
    }

    if (window.TeahouseFloor && typeof window.TeahouseFloor.syncStaff === 'function') {
      window.TeahouseFloor.syncStaff();
    }
    addLog('中秋佳音！於怡紅院憑聘書成功聘請絕代潛力' + (isChef ? '廚師' : '跑堂') + '「' + def.title + '·' + def.name + '」加入茶樓！');
    notice = { text: '恭喜掌櫃！絕代潛力夥伴「' + def.title + '·' + def.name + '」已正式入職！', kind: 'ok' };
    quiz = null;
    sfx('celebration');
    notifyUpdate();
    renderHub();
  }

  function renderPoolRows(role, list, tickets, rosterFull) {
    const isChef = role === 'chef';
    const thirdKey = isChef ? 'knowledge' : 'management';
    const thirdLabel = isChef ? '知' : '管';
    const discPct = getPartnerDiscountPct('yihong');
    return list.map(function (ch) {
      const hired = isStaffHired(role, ch.name);
      const curRank = calcRank(ch.stats);
      const baseFee = Number(isChef ? ch.bail : ch.fee) || SS_HIRE_FEE;
      const fee = applyPartnerDiscount(baseFee, 'yihong');
      const canHire = !hired && tickets > 0 && !rosterFull && state.money >= fee;
      const metaTag = isChef ? ch.star : ch.group;
      const feeDisplay = fee < baseFee
        ? '<span class="price-orig">' + escapeHtml(formatCurrency(baseFee)) + '</span>' + escapeHtml(formatCurrency(fee)) + '（-' + discPct + '%）'
        : escapeHtml(formatCurrency(fee));
      const actionHtml = hired
        ? '<span class="inv-status-pill ok">✔ 已任職</span>'
        : '<button type="button" class="btn btn-jade btn-sm" data-action="fest-hire" data-role="' + role + '" data-name="' + escapeHtml(ch.name) + '"' + (canHire ? '' : ' disabled') + '>' +
            (tickets <= 0 ? '需聘書（' + formatCurrency(fee) + '）' : (rosterFull ? '名額已滿' : '聘請（1 聘書 + ' + formatCurrency(fee) + '）')) +
          '</button>';
      return (
        '<div class="list-item">' +
          '<div class="list-item-with-avatar" style="flex:1;min-width:220px;">' +
            (window.TeahouseAssets
              ? window.TeahouseAssets.renderAvatarHtml({ src: window.TeahouseAssets.getStaffAvatar(ch, role), alt: ch.name, fallbackText: ch.name.slice(0, 1), className: 'staff-row-avatar md ' + role, lazy: true })
              : '') +
            '<div style="flex:1;min-width:0;">' +
              '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">' +
                '<span class="rank-badge rank-' + escapeHtml(curRank) + ' rank-badge-sm">' + escapeHtml(formatRankLabel(curRank)) + '</span>' +
                '<span class="staff-nickname-badge sm"><span class="staff-nickname-shine">' + escapeHtml(ch.title) + '</span></span>' +
                '<strong>' + escapeHtml(ch.name) + '</strong>' +
                '<span class="gender-badge gender-' + (ch.gender === 'F' ? 'F' : 'M') + '" title="' + (ch.gender === 'F' ? '女性' : '男性') + '">' + (ch.gender === 'F' ? '♀ 女' : '♂ 男') + '</span>' +
                '<span class="staff-cap-tag">潛力 絕代</span>' +
                '<span style="font-size:11px;color:var(--ink-muted);">' + escapeHtml(metaTag) + '</span>' +
              '</div>' +
              '<div class="stat-grid">速 ' + ch.stats.spd + '/' + ch.statCaps.spd + ' ／ 技 ' + ch.stats.skill + '/' + ch.statCaps.skill + ' ／ ' + thirdLabel + ' ' + ch.stats[thirdKey] + '/' + ch.statCaps[thirdKey] + ' ／ 團 ' + ch.stats.teamwork + '/' + ch.statCaps.teamwork + ' ｜ ' + (isChef ? '保釋' : '聘銀') + ' ' + feeDisplay + '</div>' +
              '<div style="font-size:11px;color:var(--ink-muted);margin-top:2px;">' + escapeHtml(ch.intro) + '</div>' +
            '</div>' +
          '</div>' +
          '<div class="list-actions">' + actionHtml + '</div>' +
        '</div>'
      );
    }).join('');
  }

  function applyYihongRest(role, staffId, activityId) {
    const isChef = role === 'chef';
    const list = isChef ? state.chefs : state.waiters;
    if (!Array.isArray(list)) return;
    const member = list.find(function (m) { return m && m.id === staffId; });
    if (!member) return;
    normalizeStaffStamina(member);

    const act = YIHONG_REST_ACTIVITIES.find(function (a) { return a.id === activityId; });
    if (!act) return;

    const cost = getYihongRestCost(activityId, member);
    const weekKey = getCurrentWeekKey();
    const isFull = member.stamina >= member.maxStamina - 0.05;
    const hasFullBuff = (Number(member.staminaBuffSec) || 0) >= YIHONG_SLOW_DRAIN_SEC - 1;

    if (act.weeklyFreeLimit && member.lastFreeTeaKey === weekKey) {
      sfx('knock');
      notice = { text: '「' + member.name + '」本週已享用過「' + act.name + '」，下週再來或選用薰香午寐／雅集清歡。', kind: 'warn' };
      renderHub();
      return;
    }
    if (activityId !== 'music' && isFull) {
      sfx('knock');
      notice = { text: '「' + member.name + '」體力已滿，無需調養。', kind: 'warn' };
      renderHub();
      return;
    }
    if (activityId === 'music' && isFull && hasFullBuff) {
      sfx('knock');
      notice = { text: '「' + member.name + '」體力已滿且正享有雅集清歡緩耗效果。', kind: 'warn' };
      renderHub();
      return;
    }
    if (cost > 0 && state.money < cost) {
      sfx('knock');
      notice = { text: '財富不足！為「' + member.name + '」安排「' + act.name + '」需要 ' + formatCurrency(cost) + '。', kind: 'warn' };
      renderHub();
      return;
    }

    if (cost > 0) state.money -= cost;
    const before = member.stamina;
    const gain = Math.round(member.maxStamina * act.restorePct);
    member.stamina = Math.min(member.maxStamina, Math.round((member.stamina + gain) * 10) / 10);
    const actualGain = Math.round(member.stamina - before);

    if (act.weeklyFreeLimit) {
      member.lastFreeTeaKey = weekKey;
    }
    if (act.slowDrainSec > 0) {
      member.staminaBuffSec = Math.max(Number(member.staminaBuffSec) || 0, act.slowDrainSec);
    }

    const costLabel = cost > 0 ? ('花費 ' + formatCurrency(cost)) : '免銀';
    const buffNote = act.slowDrainSec > 0 ? ('，並獲下班次緩耗 -40%（' + act.slowDrainSec + ' 秒）') : '';
    addLog('於怡紅院安排' + (isChef ? '廚師' : '跑堂') + '「' + member.name + '」體驗「' + act.name + '」（' + costLabel + '），恢復體力 +' + actualGain + buffNote + '。');
    notice = {
      text: '「' + member.name + '」已享用「' + act.name + '」（' + costLabel + '），體力恢復 +' + actualGain + '（' + Math.round(member.stamina) + '/' + member.maxStamina + '）' + buffNote + '！',
      kind: 'ok'
    };
    sfx('rush');
    notifyUpdate();
    renderHub();
  }

  function renderRestTabsHtml() {
    const st = getStats();
    const recruitTabHtml = st.active
      ? '<button type="button" class="fest-tab-btn' + (hubTab === 'recruit' ? ' active' : '') + '" data-action="fest-tab" data-tab="recruit">' +
          '🏮 中秋雅集（絕代招募）' +
        '</button>'
      : '<span style="font-size:12px;color:var(--ink-muted);margin-left:auto;align-self:center;">🌙 中秋雅集於「立秋」開放（尚餘 ' + st.monthsUntil + ' 個月）</span>';
    return (
      '<div class="fest-tabs">' +
        '<button type="button" class="fest-tab-btn' + (hubTab === 'rest' ? ' active' : '') + '" data-action="fest-tab" data-tab="rest">' +
          '🍵 雅閣歇息（體力調養）' +
        '</button>' +
        recruitTabHtml +
      '</div>'
    );
  }

  function renderRestLegendHtml() {
    const rankOrder = ['F', 'C', 'S', 'SS'];
    const discPct = getPartnerDiscountPct('yihong');
    return (
      '<div class="fest-rest-legend">' +
        YIHONG_REST_ACTIVITIES.map(function (act) {
          const priceNote = act.weeklyFreeLimit
            ? '免銀（每人每週 1 次）'
            : rankOrder.map(function (rk) {
                const discounted = applyPartnerDiscount(Number(act.costsByRank[rk]) || 0, 'yihong');
                return formatRankLabel(rk) + ' ' + formatCurrency(discounted);
              }).join(' · ') + (discPct > 0 ? '（已享 -' + discPct + '%）' : '');
          return (
            '<div class="fest-rest-card">' +
              '<div class="fest-rest-card-top">' +
                '<strong>' + escapeHtml(act.icon + ' ' + act.name) + '</strong>' +
                '<span class="fest-rest-vibe">' + escapeHtml(act.vibe) + '</span>' +
              '</div>' +
              '<div class="fest-rest-effect">' + escapeHtml(act.effectText) + '</div>' +
              '<div class="fest-rest-price-hint">' + escapeHtml(priceNote) + '</div>' +
            '</div>'
          );
        }).join('') +
      '</div>'
    );
  }

  function renderRestStaffRows(role, list) {
    const isChef = role === 'chef';
    const weekKey = getCurrentWeekKey();
    if (!Array.isArray(list) || !list.length) {
      return '<div style="font-size:12px;color:var(--ink-muted);padding:8px 4px;">目前暫無' + (isChef ? '廚師' : '跑堂') + '。</div>';
    }
    return list.map(function (m) {
      normalizeStaffStamina(m);
      const r = calcRank(m.stats);
      const prof = getStaffProfile(m);
      const isResting = m.onDuty === false;
      const stCur = Math.round(Number(m.stamina) || 0);
      const stMax = Math.max(STAMINA_MIN, Number(m.maxStamina) || 100);
      const stPct = Math.max(0, Math.min(100, Math.round((stCur / stMax) * 100)));
      const stCls = stPct <= 0 ? 'exhausted' : (stPct <= 25 ? 'low' : '');
      const isFull = m.stamina >= m.maxStamina - 0.05;
      const buffSec = Math.ceil(Number(m.staminaBuffSec) || 0);
      const hasFullBuff = (Number(m.staminaBuffSec) || 0) >= YIHONG_SLOW_DRAIN_SEC - 1;
      const fatPct = Math.round(getStaffStaminaFactor(m) * 100);

      const actionBtns = YIHONG_REST_ACTIVITIES.map(function (act) {
        const cost = getYihongRestCost(act.id, m);
        const usedFree = Boolean(act.weeklyFreeLimit && m.lastFreeTeaKey === weekKey);
        const fullBlocked = (act.id !== 'music' && isFull) || (act.id === 'music' && isFull && hasFullBuff);
        const cantAfford = cost > 0 && state.money < cost;
        const disabled = usedFree || fullBlocked || cantAfford;
        let subLabel = cost > 0 ? formatCurrency(cost) : '免銀';
        if (usedFree) subLabel = '本週已用';
        else if (act.id === 'music' && isFull && hasFullBuff) subLabel = '已享滿效';
        else if (isFull && act.id !== 'music') subLabel = '體力已滿';
        const pctTag = '+' + Math.round(act.restorePct * 100) + '%' + (act.slowDrainSec > 0 ? '+緩耗' : '');
        const btnCls = act.id === 'breeze'
          ? 'btn btn-wood btn-sm fest-rest-btn'
          : (act.id === 'nap' ? 'btn btn-jade btn-sm fest-rest-btn' : 'btn btn-sm fest-rest-btn');
        return (
          '<button type="button" class="' + btnCls + '" data-action="fest-rest" data-role="' + role + '" data-id="' + escapeHtml(m.id) + '" data-activity="' + escapeHtml(act.id) + '"' + (disabled ? ' disabled' : '') + '>' +
            '<span class="fest-rest-btn-name">' + escapeHtml(act.icon + ' ' + act.name) + ' <small>(' + pctTag + ')</small></span>' +
            '<span class="fest-rest-btn-cost">' + escapeHtml(subLabel) + '</span>' +
          '</button>'
        );
      }).join('');

      return (
        '<div class="staff-card-row">' +
          '<div class="staff-card-top">' +
            '<div class="staff-card-meta">' +
              (window.TeahouseAssets
                ? window.TeahouseAssets.renderAvatarHtml({ src: window.TeahouseAssets.getStaffAvatar(m, role), alt: m.name, fallbackText: m.name.slice(0, 1), className: 'staff-row-avatar sm ' + role, lazy: true })
                : '') +
              '<span class="rank-badge rank-' + escapeHtml(r) + ' rank-badge-sm">' + escapeHtml(formatRankLabel(r)) + '</span>' +
              (prof.nickname ? '<span class="staff-nickname-badge sm"><span class="staff-nickname-shine">' + escapeHtml(prof.nickname) + '</span></span>' : '') +
              '<strong>' + escapeHtml(m.name) + '</strong>' +
              '<span class="gender-badge gender-' + (prof.gender === 'F' ? 'F' : 'M') + '" title="' + (prof.gender === 'F' ? '女性' : '男性') + '">' + (prof.gender === 'F' ? '♀ 女' : '♂ 男') + '</span>' +
              '<span class="duty-pill ' + (isResting ? 'resting' : 'onduty') + '">' + (isResting ? '💤 休息中' : '● 值班中') + '</span>' +
              (buffSec > 0 ? '<span class="stamina-buff-pill">🎵 清歡緩耗 ' + buffSec + 's</span>' : '') +
              '<span class="staff-sub-meta">' + (isResting ? '歇房恢復中' : ('效率 ' + fatPct + '%')) + '</span>' +
            '</div>' +
          '</div>' +
          '<div class="stamina-bar-row">' +
            '<span class="stamina-bar-label">體力</span>' +
            '<div class="stamina-track"><div class="stamina-fill ' + stCls + '" style="width:' + stPct + '%"></div></div>' +
            '<span class="stamina-val">' + stCur + '/' + stMax + '</span>' +
          '</div>' +
          '<div class="fest-rest-actions">' + actionBtns + '</div>' +
        '</div>'
      );
    }).join('');
  }

  function renderHub() {
    if (!isOpen) return;
    const titleEl = document.getElementById('modal-title');
    const body = document.getElementById('modal-body');
    if (!titleEl || !body) return;

    const st = getStats();
    const limits = getClassLimits(state.restClass);
    const noticeHtml = notice
      ? '<div class="modal-notice ' + (notice.kind === 'warn' ? 'warn' : 'ok') + '"><span>' + escapeHtml(notice.text) + '</span></div>'
      : '';
    const tabsHtml = renderRestTabsHtml();
    const yihongFavor = getPartnerFavor('yihong');
    const yihongDisc = getPartnerDiscountPct('yihong');
    const favorBannerHtml =
      '<div class="favor-pill-bar">' +
        '<span class="favor-pill">♥ 怡紅院好感度 ' + yihongFavor + '/' + FAVOR_MAX + (yihongDisc > 0 ? ' · 全館享 ' + yihongDisc + '% 折扣' : ' · 最高可享 50% 折扣') + '</span>' +
        '<span class="favor-pill-hint">完成怡紅院外送急單可提升好感度，調養與絕代聘銀同享折扣</span>' +
      '</div>';

    if (hubTab === 'rest') {
      titleEl.textContent = '怡紅院 — 雅閣歇息（廚師與跑堂體力調養）';
      body.innerHTML =
        (window.TeahouseAssets ? window.TeahouseAssets.renderSceneBannerHtml('festival_banner', '怡紅院', st.active ? '立秋中秋雅集 · 雅閣歇息與絕代名冊' : '雅閣歇息 · 廚師與跑堂體力調養') : '') +
        tabsHtml +
        favorBannerHtml +
        noticeHtml +
        '<div class="fest-banner active">🍵 <strong>雅閣歇息全年開放！</strong> 可為廚師與跑堂安排品茗、薰香或雅集調養體力。收費依各角色當前品階（<b>凡夫 → 絕代</b>）計算；「<b>雅集清歡</b>」另附下班次值班與戰鬥體力消耗 <b>-40%</b> 緩耗效果。</div>' +
        renderRestLegendHtml() +
        '<div class="panel-box">' +
          '<h4>後廚廚師調養（' + state.chefs.length + ' 位）</h4>' +
          '<div class="row-list" style="max-height:260px;overflow-y:auto;">' +
            renderRestStaffRows('chef', state.chefs) +
          '</div>' +
        '</div>' +
        '<div class="panel-box">' +
          '<h4>外堂跑堂調養（' + state.waiters.length + ' 位）</h4>' +
          '<div class="row-list" style="max-height:260px;overflow-y:auto;">' +
            renderRestStaffRows('waiter', state.waiters) +
          '</div>' +
        '</div>' +
        '<div class="overview-quick-bar">' +
          '<span style="font-size:12px;color:var(--ink-muted);">目前財富：<strong>' + escapeHtml(formatCurrency(state.money)) + '</strong> ｜ 體力上限：' + STAMINA_MIN + '–' + STAMINA_MAX + ' ' +
            (window.TeahouseHelp && typeof window.TeahouseHelp.renderHintLink === 'function' ? window.TeahouseHelp.renderHintLink('events', '怡紅院與絕代說明', 'festival') : '') +
          '</span>' +
          '<button type="button" class="btn btn-wood btn-sm" data-action="close-modal">離開怡紅院</button>' +
        '</div>';
      return;
    }

    const chefFull = state.chefs.length >= limits.maxChefs;
    const waiterFull = state.waiters.length >= limits.maxWaiters;

    titleEl.textContent = '怡紅院 — 絕代傳奇專屬招募池（中秋節盛會）';

    const bannerHtml = st.active
      ? '<div class="fest-banner active">🏮 <strong>立秋 · 中秋節盛會進行中！</strong> 全數絕代潛力角色僅出現於怡紅院。每完成 5 題「燈謎」獲 <b>+1 絕代廚師聘書</b>、5 題「對詩」獲 <b>+1 絕代跑堂聘書</b>，聘書永久保留！</div>'
      : '<div class="fest-banner offseason">🌙 非中秋節期（距離下次「立秋」尚餘 <b>' + st.monthsUntil + '</b> 個月）。全數絕代潛力角色均僅出現於此，已獲得的聘書永久保留！</div>';

    const riddleBtn = st.availChefs <= 0
      ? '<span class="inv-status-pill ok">✔ 已全數延攬</span>'
      : st.active
        ? '<button type="button" class="btn btn-sm" data-action="fest-start" data-kind="riddle">開始猜燈謎（5 題）</button>'
        : '<button type="button" class="btn btn-wood btn-sm" disabled>立秋中秋節開放</button>';

    const poetryBtn = st.availWaiters <= 0
      ? '<span class="inv-status-pill ok">✔ 已全數延攬</span>'
      : st.active
        ? '<button type="button" class="btn btn-sm" data-action="fest-start" data-kind="poetry">開始對詩（5 題）</button>'
        : '<button type="button" class="btn btn-wood btn-sm" disabled>立秋中秋節開放</button>';

    body.innerHTML =
      (window.TeahouseAssets ? window.TeahouseAssets.renderSceneBannerHtml('festival_banner', '怡紅院', st.active ? '立秋中秋雅集 · 雅閣歇息與絕代名冊' : '雅閣歇息 · 廚師與跑堂體力調養') : '') +
      tabsHtml +
      favorBannerHtml +
      noticeHtml +
      bannerHtml +
      '<div class="fest-cards-grid">' +
        '<div class="fest-activity-card' + (st.riddleTickets > 0 || st.availChefs <= 0 ? ' cleared' : '') + '">' +
          '<div class="fest-card-top">' +
            '<strong class="inline-art-row" style="font-size:16px;">' + (window.TeahouseAssets ? window.TeahouseAssets.renderIconHtml({ src: window.TeahouseAssets.getSystemArt('riddle'), alt: '', fallbackText: '🏮', className: 'sys-art-icon', lazy: false }) : '🏮') + '猜燈謎（5 題 → +1 廚師聘書）</strong>' +
            '<span class="rank-badge rank-SS">絕代廚師</span>' +
          '</div>' +
          '<div style="font-size:12px;color:var(--ink-muted);line-height:1.5;">' +
            '持有聘書：<strong style="color:var(--jade);">' + st.riddleTickets + ' 張</strong> ｜ 已任職：<strong>' + st.hiredChefs + ' / ' + st.totalChefs + ' 位</strong>（可重複挑戰賺取聘書）' +
          '</div>' +
          '<div class="fest-card-foot">' + riddleBtn + '</div>' +
        '</div>' +
        '<div class="fest-activity-card' + (st.poetryTickets > 0 || st.availWaiters <= 0 ? ' cleared' : '') + '">' +
          '<div class="fest-card-top">' +
            '<strong class="inline-art-row" style="font-size:16px;">' + (window.TeahouseAssets ? window.TeahouseAssets.renderIconHtml({ src: window.TeahouseAssets.getSystemArt('poetry'), alt: '', fallbackText: '📜', className: 'sys-art-icon', lazy: false }) : '📜') + '對詩雅集（5 題 → +1 跑堂聘書）</strong>' +
            '<span class="rank-badge rank-SS">絕代跑堂</span>' +
          '</div>' +
          '<div style="font-size:12px;color:var(--ink-muted);line-height:1.5;">' +
            '持有聘書：<strong style="color:var(--jade);">' + st.poetryTickets + ' 張</strong> ｜ 已任職：<strong>' + st.hiredWaiters + ' / ' + st.totalWaiters + ' 位</strong>（可重複挑戰賺取聘書）' +
          '</div>' +
          '<div class="fest-card-foot">' + poetryBtn + '</div>' +
        '</div>' +
      '</div>' +
      '<div class="panel-box">' +
        '<h4>怡紅院專屬 · 絕代潛力廚師名冊（已任職 ' + st.hiredChefs + ' / ' + st.totalChefs + ' 位 · 持有廚師聘書 ' + st.riddleTickets + ' 張）</h4>' +
        '<div class="row-list" style="max-height:240px;overflow-y:auto;">' +
          renderPoolRows('chef', FESTIVAL_SS_CHEFS, st.riddleTickets, chefFull) +
        '</div>' +
      '</div>' +
      '<div class="panel-box">' +
        '<h4>怡紅院專屬 · 絕代潛力跑堂名冊（已任職 ' + st.hiredWaiters + ' / ' + st.totalWaiters + ' 位 · 持有跑堂聘書 ' + st.poetryTickets + ' 張）</h4>' +
        '<div class="row-list" style="max-height:240px;overflow-y:auto;">' +
          renderPoolRows('waiter', FESTIVAL_SS_WAITERS, st.poetryTickets, waiterFull) +
        '</div>' +
      '</div>' +
      '<div class="overview-quick-bar">' +
        '<span style="font-size:12px;color:var(--ink-muted);">後廚：' + state.chefs.length + '/' + limits.maxChefs + ' ｜ 跑堂：' + state.waiters.length + '/' + limits.maxWaiters + ' ｜ 財富：' + escapeHtml(formatCurrency(state.money)) + ' ' +
          (window.TeahouseHelp && typeof window.TeahouseHelp.renderHintLink === 'function' ? window.TeahouseHelp.renderHintLink('events', '怡紅院與絕代說明', 'festival') : '') +
        '</span>' +
        '<button type="button" class="btn btn-wood btn-sm" data-action="close-modal">離開怡紅院</button>' +
      '</div>';
  }

  function renderQuiz() {
    if (!isOpen || !quiz) return;
    const titleEl = document.getElementById('modal-title');
    const body = document.getElementById('modal-body');
    if (!titleEl || !body) return;

    const isPoetry = quiz.kind === 'poetry';
    const label = isPoetry ? '對詩雅集' : '猜燈謎';
    titleEl.textContent = '怡紅院 — 中秋' + label + '（第 ' + (quiz.idx + 1) + ' / ' + QUIZ_LEN + ' 題）';

    if (quiz.status === 'won') {
      const st = getStats();
      const ticketCount = isPoetry ? st.poetryTickets : st.riddleTickets;
      const availCount = isPoetry ? st.availWaiters : st.availChefs;
      const ticketLabel = isPoetry ? '絕代跑堂聘書' : '絕代廚師聘書';
      body.innerHTML =
        '<div class="fest-result-box win">' +
          '<strong>才華橫溢！「' + label + '」5 / 5 滿分通關！</strong>' +
          '<div>獲得「<b>' + ticketLabel + '</b>」× 1（目前持有 <b>' + ticketCount + ' 張</b>），可至名冊任選尚待延攬的絕代潛力夥伴！</div>' +
          '<div class="overview-quick-links">' +
            '<button type="button" class="btn btn-jade btn-sm" data-action="fest-hub">前往名冊挑選絕代夥伴</button>' +
            (availCount > 0 && st.active
              ? '<button type="button" class="btn btn-sm" data-action="fest-retry">再挑戰一次（賺更多聘書）</button>'
              : '') +
          '</div>' +
        '</div>';
      return;
    }

    if (quiz.status === 'lost') {
      body.innerHTML =
        '<div class="fest-result-box lose">' +
          '<strong>答對 ' + quiz.correct + ' / ' + QUIZ_LEN + ' 題，尚未全對！</strong>' +
          '<div>再接再厲，全對 5 題方可贏取絕代級傳奇夥伴聘書。</div>' +
          '<div class="overview-quick-links">' +
            '<button type="button" class="btn btn-sm" data-action="fest-retry">重新挑戰</button>' +
            '<button type="button" class="btn btn-wood btn-sm" data-action="fest-hub">返回怡紅院</button>' +
          '</div>' +
        '</div>';
      return;
    }

    const cur = quiz.items[quiz.idx];
    const answered = quiz.chosen !== null;
    const isRight = answered && quiz.chosen === cur.ans;

    const optsHtml = cur.options.map(function (text, i) {
      const classes = ['fest-opt-btn'];
      if (answered) {
        if (i === cur.ans) classes.push('correct');
        else if (i === quiz.chosen) classes.push('wrong');
      }
      return (
        '<button type="button" class="' + classes.join(' ') + '" data-action="fest-answer" data-idx="' + i + '"' + (answered ? ' disabled' : '') + '>' +
          '<span class="fest-opt-key">' + OPT_LETTERS[i] + '</span>' +
          '<span>' + escapeHtml(text) + '</span>' +
        '</button>'
      );
    }).join('');

    body.innerHTML =
      '<div class="fest-quiz-box">' +
        '<div class="fest-quiz-meta">' +
          '<span>第 <strong>' + (quiz.idx + 1) + '</strong> / ' + QUIZ_LEN + ' 題</span>' +
          '<span>目前答對：<strong>' + quiz.correct + '</strong></span>' +
        '</div>' +
        '<div class="fest-prompt">' + escapeHtml(cur.q) + '</div>' +
        '<div class="fest-options-grid">' + optsHtml + '</div>' +
        (answered
          ? '<div class="modal-notice ' + (isRight ? 'ok' : 'warn') + '">' +
              (isRight ? '✔ 答對了！真乃才思敏捷。' : '✘ 答錯了，正解為「' + escapeHtml(cur.options[cur.ans]) + '」。') +
            '</div>'
          : '') +
        '<div class="sudoku-actions">' +
          '<button type="button" class="btn btn-wood btn-sm" data-action="fest-hub">放棄返回</button>' +
          (answered
            ? '<button type="button" class="btn btn-jade btn-sm" data-action="fest-next">' + (quiz.idx + 1 < QUIZ_LEN ? '下一題 ▶' : '查看成績') + '</button>'
            : '') +
        '</div>' +
      '</div>';
  }

  function open(mode, options) {
    callbacks = options || {};
    notice = null;
    quiz = null;
    isOpen = true;
    const st = getStats();
    document.getElementById('modal-backdrop').classList.add('active');
    if (st.active && (mode === 'riddle' || mode === 'poetry')) {
      hubTab = 'recruit';
      startQuiz(mode);
    } else if (st.active && mode === 'hub') {
      hubTab = 'recruit';
      renderHub();
    } else {
      hubTab = 'rest';
      renderHub();
    }
  }

  function handleAction(action, btn) {
    if (action === 'fest-tab') {
      const wantRecruit = btn.getAttribute('data-tab') === 'recruit';
      hubTab = (wantRecruit && getStats().active) ? 'recruit' : 'rest';
      quiz = null;
      notice = null;
      renderHub();
    } else if (action === 'fest-rest') {
      applyYihongRest(
        btn.getAttribute('data-role'),
        btn.getAttribute('data-id'),
        btn.getAttribute('data-activity')
      );
    } else if (action === 'fest-start') {
      startQuiz(btn.getAttribute('data-kind') === 'poetry' ? 'poetry' : 'riddle');
    } else if (action === 'fest-answer') {
      answerQuestion(Number(btn.getAttribute('data-idx')));
    } else if (action === 'fest-next') {
      nextQuestion();
    } else if (action === 'fest-retry') {
      if (!quiz) return;
      startQuiz(quiz.kind);
    } else if (action === 'fest-hub') {
      quiz = null;
      notice = null;
      hubTab = getStats().active ? 'recruit' : 'rest';
      renderHub();
    } else if (action === 'fest-hire') {
      hireLegend(btn.getAttribute('data-role'), btn.getAttribute('data-name'));
    }
  }

  function isQuizActive() {
    return Boolean(isOpen && quiz);
  }

  function isModalOpen() {
    return Boolean(isOpen);
  }

  function cleanup() {
    isOpen = false;
    quiz = null;
    notice = null;
    hubTab = 'rest';
  }

  window.TeahouseFestival = {
    open: open,
    handleAction: handleAction,
    getStats: getStats,
    isQuizActive: isQuizActive,
    isOpen: isModalOpen,
    cleanup: cleanup
  };
})();
