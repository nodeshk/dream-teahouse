(function () {
  'use strict';

  const TS = window.TeahouseState;
  const state = TS.state;
  const isMidAutumnFestival = TS.isMidAutumnFestival;
  const getClassLimits = TS.getClassLimits;
  const calcRank = TS.calcRank;
  const calcStaffSalary = TS.calcStaffSalary;
  const formatCurrency = TS.formatCurrency;
  const addLog = TS.addLog;

  const QUIZ_LEN = 5;
  const SS_HIRE_FEE = 2000; // 2 銀

  const SS_CHEF = {
    name: '盧俊義',
    title: '玉麒麟',
    role: 'chef',
    stats: { spd: 92, skill: 96, knowledge: 90, teamwork: 94 },
    fee: SS_HIRE_FEE
  };

  const SS_WAITER = {
    name: '賈元春',
    title: '貴妃掌茶',
    role: 'waiter',
    stats: { spd: 94, skill: 92, management: 96, teamwork: 92 },
    fee: SS_HIRE_FEE
  };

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

  function ensureFestivalState() {
    if (!state.festival || typeof state.festival !== 'object') {
      state.festival = { riddlesDone: false, poetryDone: false, ssChefHired: false, ssWaiterHired: false };
    }
    return state.festival;
  }

  function getStats() {
    const fv = ensureFestivalState();
    const active = isMidAutumnFestival(state.month);
    const mIdx = (Math.max(1, Math.floor(Number(state.month) || 1)) - 1) % 12;
    const monthsUntil = mIdx === 6 ? 0 : ((6 - mIdx + 12) % 12);
    const hasPending = (active && (!fv.riddlesDone || !fv.poetryDone)) ||
                       (fv.riddlesDone && !fv.ssChefHired) ||
                       (fv.poetryDone && !fv.ssWaiterHired);
    return {
      active: active,
      monthsUntil: monthsUntil,
      riddlesDone: Boolean(fv.riddlesDone),
      poetryDone: Boolean(fv.poetryDone),
      ssChefHired: Boolean(fv.ssChefHired),
      ssWaiterHired: Boolean(fv.ssWaiterHired),
      hasPending: hasPending
    };
  }

  function notifyUpdate() {
    if (typeof callbacks.onUpdate === 'function') callbacks.onUpdate();
  }

  function startQuiz(kind) {
    const active = isMidAutumnFestival(state.month);
    if (!active) {
      notice = { text: '中秋節盛會僅於「立秋」當月開放！', kind: 'warn' };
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

  function answerQuestion(optIdx) {
    if (!quiz || quiz.status !== 'playing' || quiz.chosen !== null) return;
    const cur = quiz.items[quiz.idx];
    if (!cur || optIdx < 0 || optIdx >= cur.options.length) return;
    quiz.chosen = optIdx;
    if (optIdx === cur.ans) quiz.correct += 1;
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
        addLog('中秋節怡紅院「猜燈謎」5/5 滿分通關！已解鎖聘請 SS 級大廚「玉麒麟·盧俊義」資格！');
      } else {
        fv.poetryDone = true;
        addLog('中秋節怡紅院「對詩雅集」5/5 滿分通關！已解鎖聘請 SS 級跑堂「貴妃掌茶·賈元春」資格！');
      }
      notifyUpdate();
    }
    renderQuiz();
  }

  function hireLegend(role) {
    const fv = ensureFestivalState();
    const limits = getClassLimits(state.restClass);
    const isChef = role === 'chef';
    const def = isChef ? SS_CHEF : SS_WAITER;

    if (isChef && !fv.riddlesDone) {
      notice = { text: '需先完成怡紅院「猜燈謎」5 題滿分方可聘請！', kind: 'warn' };
      renderHub();
      return;
    }
    if (!isChef && !fv.poetryDone) {
      notice = { text: '需先完成怡紅院「對詩雅集」5 題滿分方可聘請！', kind: 'warn' };
      renderHub();
      return;
    }
    if (isChef && fv.ssChefHired) return;
    if (!isChef && fv.ssWaiterHired) return;

    const curCount = isChef ? state.chefs.length : state.waiters.length;
    const maxCount = isChef ? limits.maxChefs : limits.maxWaiters;
    if (curCount >= maxCount) {
      notice = {
        text: state.restClass + ' 級茶樓' + (isChef ? '廚師' : '跑堂') + '編制已滿（' + curCount + '/' + maxCount + '），請先晉升茶樓等級！聘請資格會永久保留。',
        kind: 'warn'
      };
      renderHub();
      return;
    }
    if (state.money < def.fee) {
      notice = { text: '財富不足！聘請「' + def.name + '」需要 ' + formatCurrency(def.fee) + '。', kind: 'warn' };
      renderHub();
      return;
    }

    state.money -= def.fee;
    const member = {
      id: (isChef ? 'c_ss_' : 'w_ss_') + Date.now(),
      name: def.name,
      profileKey: def.name,
      role: def.role,
      level: 1,
      stats: Object.assign({}, def.stats),
      salary: 0,
      exp: 0
    };
    member.salary = calcStaffSalary(member);
    if (isChef) {
      state.chefs.push(member);
      fv.ssChefHired = true;
    } else {
      state.waiters.push(member);
      fv.ssWaiterHired = true;
    }

    if (window.TeahouseFloor && typeof window.TeahouseFloor.syncStaff === 'function') {
      window.TeahouseFloor.syncStaff();
    }
    addLog('中秋佳音！成功聘請 SS 級傳奇' + (isChef ? '廚師' : '跑堂') + '「' + def.title + '·' + def.name + '」加入茶樓！');
    notice = { text: '恭喜掌櫃！SS 級傳奇「' + def.title + '·' + def.name + '」已正式入職！', kind: 'ok' };
    quiz = null;
    notifyUpdate();
    renderHub();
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

    titleEl.textContent = '怡紅院 — 中秋節盛會（燈謎 · 對詩）';

    const bannerHtml = st.active
      ? '<div class="fest-banner active">🏮 <strong>立秋 · 中秋節盛會進行中！</strong> 完成 5 題「燈謎」解鎖 SS 級廚師、完成 5 題「對詩」解鎖 SS 級跑堂！</div>'
      : '<div class="fest-banner offseason">🌙 非中秋節期（距離下次「立秋」尚餘 <b>' + st.monthsUntil + '</b> 個月）。已解鎖的 SS 夥伴聘請資格永久保留！</div>';

    const chefAction = st.ssChefHired
      ? '<span class="inv-status-pill ok">✔ 已任職於後廚</span>'
      : st.riddlesDone
        ? '<button type="button" class="btn btn-jade btn-sm" data-action="fest-hire" data-role="chef"' + (state.chefs.length >= limits.maxChefs || state.money < SS_CHEF.fee ? ' disabled' : '') + '>' +
            (state.chefs.length >= limits.maxChefs ? '後廚編制已滿' : '聘請 SS 廚師「' + SS_CHEF.name + '」（' + formatCurrency(SS_CHEF.fee) + '）') +
          '</button>'
        : st.active
          ? '<button type="button" class="btn btn-sm" data-action="fest-start" data-kind="riddle">開始猜燈謎（5 題）</button>'
          : '<button type="button" class="btn btn-wood btn-sm" disabled>立秋中秋節開放</button>';

    const waiterAction = st.ssWaiterHired
      ? '<span class="inv-status-pill ok">✔ 已任職於前廳</span>'
      : st.poetryDone
        ? '<button type="button" class="btn btn-jade btn-sm" data-action="fest-hire" data-role="waiter"' + (state.waiters.length >= limits.maxWaiters || state.money < SS_WAITER.fee ? ' disabled' : '') + '>' +
            (state.waiters.length >= limits.maxWaiters ? '跑堂編制已滿' : '聘請 SS 跑堂「' + SS_WAITER.name + '」（' + formatCurrency(SS_WAITER.fee) + '）') +
          '</button>'
        : st.active
          ? '<button type="button" class="btn btn-sm" data-action="fest-start" data-kind="poetry">開始對詩（5 題）</button>'
          : '<button type="button" class="btn btn-wood btn-sm" disabled>立秋中秋節開放</button>';

    body.innerHTML =
      noticeHtml +
      bannerHtml +
      '<div class="fest-cards-grid">' +
        '<div class="fest-activity-card' + (st.riddlesDone ? ' cleared' : '') + '">' +
          '<div class="fest-card-top">' +
            '<strong style="font-size:16px;">🏮 猜燈謎（5 題）</strong>' +
            '<span class="rank-badge rank-SS">SS 廚師</span>' +
          '</div>' +
          '<div style="font-size:12px;color:var(--ink-muted);line-height:1.5;">' +
            '全對 5 題即可獲得傳奇 <span class="staff-nickname-badge sm"><span class="staff-nickname-shine">' + escapeHtml(SS_CHEF.title) + '</span></span> <b>' + escapeHtml(SS_CHEF.name) + '</b>（' + calcRank(SS_CHEF.stats) + ' 級大廚，速92/技96/知90/團94）聘請資格！' +
          '</div>' +
          '<div class="fest-card-foot">' + chefAction + '</div>' +
        '</div>' +
        '<div class="fest-activity-card' + (st.poetryDone ? ' cleared' : '') + '">' +
          '<div class="fest-card-top">' +
            '<strong style="font-size:16px;">📜 對詩雅集（5 題選擇題）</strong>' +
            '<span class="rank-badge rank-SS">SS 跑堂</span>' +
          '</div>' +
          '<div style="font-size:12px;color:var(--ink-muted);line-height:1.5;">' +
            '全對 5 題即可獲得傳奇 <span class="staff-nickname-badge sm"><span class="staff-nickname-shine">' + escapeHtml(SS_WAITER.title) + '</span></span> <b>' + escapeHtml(SS_WAITER.name) + '</b>（' + calcRank(SS_WAITER.stats) + ' 級跑堂，速94/技92/管96/團92）聘請資格！' +
          '</div>' +
          '<div class="fest-card-foot">' + waiterAction + '</div>' +
        '</div>' +
      '</div>' +
      '<div class="overview-quick-bar">' +
        '<span style="font-size:12px;color:var(--ink-muted);">後廚：' + state.chefs.length + '/' + limits.maxChefs + ' ｜ 跑堂：' + state.waiters.length + '/' + limits.maxWaiters + ' ｜ 財富：' + escapeHtml(formatCurrency(state.money)) + '</span>' +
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
      const targetDef = isPoetry ? SS_WAITER : SS_CHEF;
      body.innerHTML =
        '<div class="fest-result-box win">' +
          '<strong>才華橫溢！「' + label + '」5 / 5 滿分通關！</strong>' +
          '<div>已解鎖聘請 SS 級傳奇' + (isPoetry ? '跑堂' : '廚師') + '「<b>' + escapeHtml(targetDef.title + ' · ' + targetDef.name) + '</b>」！</div>' +
          '<div class="overview-quick-links">' +
            '<button type="button" class="btn btn-jade btn-sm" data-action="fest-hire" data-role="' + targetDef.role + '">立即聘請（' + formatCurrency(targetDef.fee) + '）</button>' +
            '<button type="button" class="btn btn-wood btn-sm" data-action="fest-hub">返回怡紅院</button>' +
          '</div>' +
        '</div>';
      return;
    }

    if (quiz.status === 'lost') {
      body.innerHTML =
        '<div class="fest-result-box lose">' +
          '<strong>答對 ' + quiz.correct + ' / ' + QUIZ_LEN + ' 題，尚未全對！</strong>' +
          '<div>再接再厲，全對 5 題方可贏取 SS 級傳奇夥伴聘書。</div>' +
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
    document.getElementById('modal-backdrop').classList.add('active');
    if (mode === 'riddle' || mode === 'poetry') {
      startQuiz(mode);
    } else {
      renderHub();
    }
  }

  function handleAction(action, btn) {
    if (action === 'fest-start') {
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
      renderHub();
    } else if (action === 'fest-hire') {
      hireLegend(btn.getAttribute('data-role'));
    }
  }

  function isQuizActive() {
    return Boolean(isOpen && quiz && quiz.status === 'playing');
  }

  function cleanup() {
    isOpen = false;
    quiz = null;
    notice = null;
  }

  window.TeahouseFestival = {
    open: open,
    handleAction: handleAction,
    getStats: getStats,
    isQuizActive: isQuizActive,
    cleanup: cleanup
  };
})();
