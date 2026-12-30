(function () {
  'use strict';

  const TS = window.TeahouseState;
  const RANKS = TS.RANKS;
  const ING_KEYS = TS.ING_KEYS;
  const ING_LABELS = TS.ING_LABELS;
  const BANK_LOANS_PER_RANK = TS.BANK_LOANS_PER_RANK || 2;
  const BANK_LOAN_TIERS = TS.BANK_LOAN_TIERS;
  const BANK_DEPOSIT_RATES = TS.BANK_DEPOSIT_RATES || { F: 0.005, E: 0.006, D: 0.008, C: 0.01, B: 0.011, A: 0.012, S: 0.014, SS: 0.015 };
  const COPPER_PER_SILVER = TS.COPPER_PER_SILVER || 1000;
  const COPPER_PER_GOLD = TS.COPPER_PER_GOLD || 1000000;
  const STOCK_BASE_PRICES = TS.STOCK_BASE_PRICES;
  const state = TS.state;
  const splitCurrency = TS.splitCurrency;
  const formatCurrency = TS.formatCurrency;
  const formatRankLabel = TS.formatRankLabel || function (r) { return String(r || ''); };
  const formatRestRankLabel = TS.formatRestRankLabel || formatRankLabel;
  const formatNum = TS.formatNum;
  const addLog = TS.addLog;

  let isOpen = false;
  let activeTab = 'stocks';
  let notice = null;
  let callbacks = {};

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  function ensureBankState() {
    if (!state.bank || typeof state.bank !== 'object') {
      state.bank = { stocks: {}, loans: [], loanUsesByRank: {}, deposit: 0, totalDepositInterest: 0 };
    }
    if (!state.bank.stocks || typeof state.bank.stocks !== 'object') state.bank.stocks = {};
    ING_KEYS.forEach(function (k) {
      const base = STOCK_BASE_PRICES[k] || 100;
      const cur = state.bank.stocks[k];
      if (!cur || typeof cur !== 'object') {
        state.bank.stocks[k] = { price: base, prevPrice: base, shares: 0, avgCost: 0, history: [base, base, base] };
      } else {
        if (!isFinite(cur.price) || cur.price <= 0) cur.price = base;
        if (!isFinite(cur.prevPrice) || cur.prevPrice <= 0) cur.prevPrice = cur.price;
        if (!isFinite(cur.shares) || cur.shares < 0) cur.shares = 0;
        if (!isFinite(cur.avgCost) || cur.avgCost < 0) cur.avgCost = 0;
        if (!Array.isArray(cur.history) || !cur.history.length) cur.history = [base, cur.prevPrice, cur.price];
      }
    });
    if (!Array.isArray(state.bank.loans)) state.bank.loans = [];
    if (!state.bank.loanUsesByRank || typeof state.bank.loanUsesByRank !== 'object') state.bank.loanUsesByRank = {};
    if (!isFinite(Number(state.bank.deposit)) || Number(state.bank.deposit) < 0) state.bank.deposit = 0;
    else state.bank.deposit = Math.floor(Number(state.bank.deposit));
    if (!isFinite(Number(state.bank.totalDepositInterest)) || Number(state.bank.totalDepositInterest) < 0) state.bank.totalDepositInterest = 0;
    else state.bank.totalDepositInterest = Math.floor(Number(state.bank.totalDepositInterest));
    return state.bank;
  }

  function getDepositBalance() {
    return ensureBankState().deposit;
  }

  function getDepositRate(rank) {
    const rk = rank || state.restClass || 'F';
    return BANK_DEPOSIT_RATES[rk] || BANK_DEPOSIT_RATES.F || 0.005;
  }

  function calcMonthlyDepositInterest() {
    return Math.floor(getDepositBalance() * getDepositRate(state.restClass));
  }

  function getDepositStats() {
    const bk = ensureBankState();
    const rank = state.restClass || 'F';
    const rate = getDepositRate(rank);
    const loanRate = (BANK_LOAN_TIERS[rank] || BANK_LOAN_TIERS.F).rate;
    return {
      rank: rank,
      balance: bk.deposit,
      rate: rate,
      loanRate: loanRate,
      monthlyInterest: Math.floor(bk.deposit * rate),
      totalInterest: bk.totalDepositInterest
    };
  }

  function applyMonthlyDepositInterest() {
    const bk = ensureBankState();
    const interest = calcMonthlyDepositInterest();
    if (interest > 0) {
      bk.deposit += interest;
      bk.totalDepositInterest += interest;
    }
    return interest;
  }

  function sfx(key) {
    if (window.TeahouseAudio && typeof window.TeahouseAudio.playSfx === 'function') {
      window.TeahouseAudio.playSfx(key);
    }
  }

  function depositMoney(amount) {
    const bk = ensureBankState();
    const amt = Math.floor(Number(amount));
    if (!isFinite(amt) || amt <= 0) {
      sfx('knock');
      notice = { text: '請輸入大於 0 的存款金額！', kind: 'warn' };
      render();
      return;
    }
    if (state.money <= 0 || amt > state.money) {
      sfx('knock');
      notice = { text: '現金不足！存入 ' + formatCurrency(amt) + ' 超過目前持有現金（' + formatCurrency(state.money) + '）。', kind: 'warn' };
      render();
      return;
    }
    state.money -= amt;
    bk.deposit += amt;
    const ds = getDepositStats();
    const ratePct = (ds.rate * 100).toFixed(1).replace(/\.0$/, '');
    addLog('於京華錢莊存入 ' + formatCurrency(amt) + '（存款餘額 ' + formatCurrency(bk.deposit) + ' · 月息 ' + ratePct + '%）。');
    notice = { text: '成功存入 ' + formatCurrency(amt) + '！目前存款餘額 ' + formatCurrency(bk.deposit) + '（預估月息 +' + formatCurrency(ds.monthlyInterest) + '）。', kind: 'ok' };
    sfx('coin');
    notifyUpdate();
    render();
  }

  function withdrawMoney(amount) {
    const bk = ensureBankState();
    const amt = Math.floor(Number(amount));
    if (!isFinite(amt) || amt <= 0) {
      sfx('knock');
      notice = { text: '請輸入大於 0 的提領金額！', kind: 'warn' };
      render();
      return;
    }
    if (bk.deposit <= 0 || amt > bk.deposit) {
      sfx('knock');
      notice = { text: '存款餘額不足！提領 ' + formatCurrency(amt) + ' 超過目前存款（' + formatCurrency(bk.deposit) + '）。', kind: 'warn' };
      render();
      return;
    }
    bk.deposit -= amt;
    state.money += amt;
    addLog('自京華錢莊提領 ' + formatCurrency(amt) + '（剩餘存款 ' + formatCurrency(bk.deposit) + '）。');
    notice = { text: '成功提領 ' + formatCurrency(amt) + ' 入袋！剩餘存款 ' + formatCurrency(bk.deposit) + '。', kind: 'ok' };
    sfx('coin');
    notifyUpdate();
    render();
  }

  function getPortfolioValue() {
    const bk = ensureBankState();
    let total = 0;
    ING_KEYS.forEach(function (k) {
      const s = bk.stocks[k];
      total += (s.shares || 0) * (s.price || 0);
    });
    return Math.round(total);
  }

  function getPortfolioCost() {
    const bk = ensureBankState();
    let total = 0;
    ING_KEYS.forEach(function (k) {
      const s = bk.stocks[k];
      total += (s.shares || 0) * (s.avgCost || 0);
    });
    return Math.round(total);
  }

  function getTotalDebt() {
    const bk = ensureBankState();
    let total = 0;
    bk.loans.forEach(function (l) {
      if (l && l.remaining > 0) total += Math.round(l.remaining);
    });
    return total;
  }

  function calcMonthlyLoanInterest() {
    const bk = ensureBankState();
    let total = 0;
    bk.loans.forEach(function (l) {
      if (l && l.remaining > 0) {
        total += Math.ceil(l.remaining * (Number(l.rate) || 0.1));
      }
    });
    return total;
  }

  function getLoanStats() {
    const bk = ensureBankState();
    const rank = state.restClass || 'F';
    const tier = BANK_LOAN_TIERS[rank] || BANK_LOAN_TIERS.F;
    const usedThisRank = Math.max(0, Math.min(BANK_LOANS_PER_RANK, Math.floor(Number(bk.loanUsesByRank[rank]) || 0)));
    return {
      rank: rank,
      tier: tier,
      usedThisRank: usedThisRank,
      maxPerRank: BANK_LOANS_PER_RANK,
      remainingThisRank: Math.max(0, BANK_LOANS_PER_RANK - usedThisRank),
      activeLoans: bk.loans.slice(),
      totalDebt: getTotalDebt(),
      monthlyInterest: calcMonthlyLoanInterest()
    };
  }

  // ── 5-Supplier Stock Market Engine (Directly Linked to Newspaper News) ──
  function tickMarket(isMonthEnd) {
    const bk = ensureBankState();
    ING_KEYS.forEach(function (k) {
      const s = bk.stocks[k];
      const base = STOCK_BASE_PRICES[k] || 100;
      const minPrice = Math.max(1, Math.round(base * 0.45));
      const maxPrice = Math.round(base * 3.2);
      const trendMult = (state.trends && state.trends.mult && state.trends.mult[k]) || 1.0;

      let pct = 0;
      if (trendMult >= 1.3) {
        // Hot headline news: strictly rise
        pct = isMonthEnd ? (0.08 + Math.random() * 0.08) : (0.03 + Math.random() * 0.05);
      } else if (trendMult > 1.05) {
        // Warm bullish news: strictly rise moderately
        pct = isMonthEnd ? (0.04 + Math.random() * 0.05) : (0.015 + Math.random() * 0.03);
      } else if (trendMult < 0.95) {
        // Cold bearish news: strictly fall
        pct = isMonthEnd ? -(0.08 + Math.random() * 0.08) : -(0.03 + Math.random() * 0.04);
      } else {
        // Neutral news: gentle swing + light mean reversion
        const meanRev = ((base - s.price) / base) * 0.06;
        pct = meanRev + (Math.random() * 2 - 1) * 0.03;
      }

      s.prevPrice = s.price;
      let next = Math.round(s.price * (1 + pct));
      if (trendMult > 1.05 && next <= s.prevPrice && s.prevPrice < maxPrice) next = s.prevPrice + 1;
      if (trendMult < 0.95 && next >= s.prevPrice && s.prevPrice > minPrice) next = s.prevPrice - 1;

      s.price = Math.max(minPrice, Math.min(maxPrice, next));
      s.history.push(s.price);
      if (s.history.length > 8) s.history.shift();
    });
    if (isOpen) render();
  }

  function buyStock(id, qty) {
    const bk = ensureBankState();
    const s = bk.stocks[id];
    const sup = state.suppliers[id];
    if (!s || !sup) return;
    const count = Math.max(1, Math.floor(Number(qty) || 1));
    const cost = s.price * count;
    if (state.money < cost) {
      sfx('knock');
      notice = { text: '財富不足！買入 ' + sup.name + ' ' + count + ' 股需要 ' + formatCurrency(cost) + '。', kind: 'warn' };
      render();
      return;
    }
    const prevVal = s.shares * s.avgCost;
    s.shares += count;
    s.avgCost = (prevVal + cost) / s.shares;
    state.money -= cost;
    addLog('於京華錢莊買入「' + sup.name + '」股票 ' + count + ' 股（每股 ' + formatCurrency(s.price) + '，共 ' + formatCurrency(cost) + '）。');
    notice = { text: '成功買入「' + sup.name + '」' + count + ' 股！花費 ' + formatCurrency(cost) + '。', kind: 'ok' };
    sfx('coin');
    notifyUpdate();
    render();
  }

  function sellStock(id, qtyOrAll) {
    const bk = ensureBankState();
    const s = bk.stocks[id];
    const sup = state.suppliers[id];
    if (!s || !sup) return;
    if (s.shares <= 0) {
      sfx('knock');
      notice = { text: '尚未持有「' + sup.name + '」股票！', kind: 'warn' };
      render();
      return;
    }
    const count = qtyOrAll === 'all' ? s.shares : Math.min(s.shares, Math.max(1, Math.floor(Number(qtyOrAll) || 1)));
    const proceeds = s.price * count;
    const pnl = Math.round((s.price - s.avgCost) * count);
    s.shares -= count;
    if (s.shares === 0) s.avgCost = 0;
    state.money += proceeds;
    addLog('於京華錢莊賣出「' + sup.name + '」股票 ' + count + ' 股，入帳 ' + formatCurrency(proceeds) + '（損益 ' + (pnl >= 0 ? '+' : '') + formatCurrency(pnl) + '）。');
    notice = { text: '成功賣出「' + sup.name + '」' + count + ' 股！入帳 ' + formatCurrency(proceeds) + '（損益 ' + (pnl >= 0 ? '+' : '') + formatCurrency(pnl) + '）。', kind: 'ok' };
    sfx('coin');
    notifyUpdate();
    render();
  }

  // ── Bank Loans Engine (2 loans per rank, amount ↑ & rate ↓ with rank) ──
  function borrowLoan() {
    const bk = ensureBankState();
    const ls = getLoanStats();
    if (ls.remainingThisRank <= 0) {
      sfx('knock');
      notice = { text: '「' + formatRestRankLabel(ls.rank) + '」的借貸額度已用盡（' + ls.maxPerRank + '/' + ls.maxPerRank + ' 次），請晉升茶樓等級以獲得新額度！', kind: 'warn' };
      render();
      return;
    }
    const loan = {
      id: 'loan_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
      rank: ls.rank,
      principal: ls.tier.amount,
      remaining: ls.tier.amount,
      rate: ls.tier.rate,
      monthTaken: state.month
    };
    bk.loans.push(loan);
    bk.loanUsesByRank[ls.rank] = ls.usedThisRank + 1;
    state.money += ls.tier.amount;

    const ratePct = (ls.tier.rate * 100).toFixed(1).replace(/\.0$/, '');
    addLog('向京華錢莊借款 ' + formatCurrency(ls.tier.amount) + '（' + ls.rank + ' 級 · 月利率 ' + ratePct + '%，本級第 ' + bk.loanUsesByRank[ls.rank] + '/' + BANK_LOANS_PER_RANK + ' 次）。');
    notice = { text: '借款成功！入帳 ' + formatCurrency(ls.tier.amount) + '，月利率 ' + ratePct + '%（月底計息）。', kind: 'ok' };
    sfx('coin');
    notifyUpdate();
    render();
  }

  function repayLoan(loanId, mode) {
    const bk = ensureBankState();
    const idx = bk.loans.findIndex(function (l) { return l.id === loanId; });
    if (idx === -1) return;
    const loan = bk.loans[idx];
    const pay = mode === 'half' ? Math.ceil(loan.remaining / 2) : loan.remaining;
    if (state.money < pay) {
      sfx('knock');
      notice = { text: '財富不足！償還需要 ' + formatCurrency(pay) + '。', kind: 'warn' };
      render();
      return;
    }
    state.money -= pay;
    loan.remaining -= pay;
    if (loan.remaining <= 0) {
      bk.loans.splice(idx, 1);
      addLog('已全額清償京華錢莊借貸 ' + formatCurrency(pay) + '！');
      notice = { text: '借貸已全額清償！共償還 ' + formatCurrency(pay) + '。', kind: 'ok' };
      sfx('coins_big');
    } else {
      addLog('償還京華錢莊借貸 ' + formatCurrency(pay) + '，剩餘本金 ' + formatCurrency(loan.remaining) + '。');
      notice = { text: '已償還 ' + formatCurrency(pay) + '，剩餘待還 ' + formatCurrency(loan.remaining) + '。', kind: 'ok' };
      sfx('coin');
    }
    notifyUpdate();
    render();
  }

  // ── Rendering ──
  function renderSparkline(history, isUp) {
    const arr = Array.isArray(history) && history.length > 1 ? history : [1, 1];
    const min = Math.min.apply(null, arr);
    const max = Math.max.apply(null, arr);
    const span = Math.max(1, max - min);
    const pts = arr.map(function (v, i) {
      const x = ((i / (arr.length - 1)) * 60 + 2).toFixed(1);
      const y = (19 - ((v - min) / span) * 16).toFixed(1);
      return x + ',' + y;
    }).join(' ');
    const stroke = isUp > 0 ? '#B83227' : isUp < 0 ? '#2E6F5E' : '#8a641d';
    return '<svg class="stock-spark" viewBox="0 0 64 22" aria-hidden="true"><polyline fill="none" stroke="' + stroke + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" points="' + pts + '"/></svg>';
  }

  function renderSummaryGrid() {
    const s = splitCurrency(state.money);
    const portVal = getPortfolioValue();
    const portCost = getPortfolioCost();
    const pnl = portVal - portCost;
    const ds = getDepositStats();
    const depRatePct = (ds.rate * 100).toFixed(1).replace(/\.0$/, '');
    const ls = getLoanStats();
    const netWorth = state.money + ds.balance + portVal - ls.totalDebt;

    const A = window.TeahouseAssets;
    const cIcon = function (k) {
      return (A && typeof A.renderIconHtml === 'function')
        ? A.renderIconHtml({ src: A.getCurrencyArt(k), alt: k, fallbackText: '', className: 'inline-art-icon', lazy: false })
        : '';
    };
    return (
      '<div class="bank-summary-grid">' +
        '<div class="upgrade-stat">' +
          '<span>持有現金（1金=1,000銀=1,000,000銅）</span>' +
          '<strong class="inline-art-row">' + (s.sign < 0 ? '-' : '') + cIcon('gold') + s.gold.toLocaleString('zh-Hant') + '金 ' + cIcon('silver') + s.silver + '銀 ' + cIcon('copper') + s.copper + '銅</strong>' +
        '</div>' +
        '<div class="upgrade-stat">' +
          '<span>錢莊存款 / 預估月息（' + depRatePct + '%）</span>' +
          '<strong style="color:var(--jade);">' + escapeHtml(formatCurrency(ds.balance)) + (ds.monthlyInterest > 0 ? ' <small>(+月息 ' + escapeHtml(formatCurrency(ds.monthlyInterest)) + ')</small>' : '') + '</strong>' +
        '</div>' +
        '<div class="upgrade-stat">' +
          '<span>股市持倉市值（浮動損益）</span>' +
          '<strong>' + escapeHtml(formatCurrency(portVal)) + ' <small style="color:' + (pnl >= 0 ? 'var(--crimson)' : 'var(--jade)') + ';">(' + (pnl >= 0 ? '+' : '') + escapeHtml(formatCurrency(pnl)) + ')</small></strong>' +
        '</div>' +
        '<div class="upgrade-stat">' +
          '<span>未償借貸 / 預估月息</span>' +
          '<strong style="color:' + (ls.totalDebt > 0 ? 'var(--crimson)' : 'var(--jade)') + ';">' + escapeHtml(formatCurrency(ls.totalDebt)) + (ls.monthlyInterest > 0 ? ' / 月息 ' + escapeHtml(formatCurrency(ls.monthlyInterest)) : '') + '</strong>' +
        '</div>' +
        '<div class="upgrade-stat">' +
          '<span>茶樓淨資產（現金+存款+持股-負債）</span>' +
          '<strong>' + escapeHtml(formatCurrency(netWorth)) + '</strong>' +
        '</div>' +
      '</div>'
    );
  }

  function renderStocksTab() {
    const bk = ensureBankState();
    const headline = (state.trends && state.trends.headline) || '市場平穩運行中';
    return (
      '<div class="bank-news-banner">' +
        '<span>📰 本月《茶樓風雲報》：' + escapeHtml(headline) + '</span>' +
        '<button type="button" class="btn btn-wood btn-sm" data-action="switch-modal" data-modal-target="newspaper">查看報紙</button>' +
      '</div>' +
      '<div class="panel-box">' +
        '<h4>五行商號股市（漲跌直接連動《茶樓風雲報》新聞風向）</h4>' +
        '<div class="row-list">' +
          ING_KEYS.map(function (k) {
            const sup = state.suppliers[k];
            const st = bk.stocks[k];
            const diff = st.price - st.prevPrice;
            const pct = st.prevPrice > 0 ? ((diff / st.prevPrice) * 100).toFixed(1) : '0.0';
            const cls = diff > 0 ? 'up' : diff < 0 ? 'down' : 'flat';
            const sign = diff > 0 ? '▲+' : diff < 0 ? '▼' : '';
            const trendMult = (state.trends && state.trends.mult && state.trends.mult[k]) || 1;
            const newsCls = trendMult >= 1.3 ? 'hot' : trendMult > 1.05 ? 'warm' : trendMult < 0.95 ? 'cold' : 'flat';
            const newsTxt = trendMult >= 1.3 ? '頭條利多 ▲漲' : trendMult > 1.05 ? '報紙利多 ▲漲' : trendMult < 0.95 ? '報紙利空 ▼跌' : '持平盤整';
            const posPnl = st.shares > 0 ? Math.round((st.price - st.avgCost) * st.shares) : 0;

            return (
              '<div class="list-item stock-row">' +
                '<div class="stock-info">' +
                  '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">' +
                    '<span class="rank-badge rank-' + escapeHtml(sup.rank) + '">' + escapeHtml(formatRankLabel(sup.rank)) + '</span>' +
                    '<strong>' + escapeHtml(sup.name) + '</strong>' +
                    '<span style="font-size:11px;color:var(--ink-muted);">（' + escapeHtml(ING_LABELS[k]) + '）</span>' +
                    '<span class="stock-news-pill ' + newsCls + '">' + newsTxt + '</span>' +
                  '</div>' +
                  '<div class="stat-grid">' +
                    '股價：<b>' + escapeHtml(formatCurrency(st.price)) + '</b> ' +
                    '<span class="stock-chg ' + cls + '">' + sign + pct + '%</span> ｜ ' +
                    '持股：<b>' + st.shares + '</b> 股' +
                    (st.shares > 0 ? '（均價 ' + escapeHtml(formatCurrency(Math.round(st.avgCost))) + ' · 損益 ' + (posPnl >= 0 ? '+' : '') + escapeHtml(formatCurrency(posPnl)) + '）' : '') +
                  '</div>' +
                '</div>' +
                renderSparkline(st.history, diff) +
                '<div class="list-actions stock-actions">' +
                  '<button type="button" class="btn btn-jade btn-sm" data-action="bank-buy-stock" data-id="' + escapeHtml(k) + '" data-qty="1"' + (state.money < st.price ? ' disabled' : '') + '>買1</button>' +
                  '<button type="button" class="btn btn-jade btn-sm" data-action="bank-buy-stock" data-id="' + escapeHtml(k) + '" data-qty="10"' + (state.money < st.price * 10 ? ' disabled' : '') + '>買10</button>' +
                  '<button type="button" class="btn btn-jade btn-sm" data-action="bank-buy-stock" data-id="' + escapeHtml(k) + '" data-qty="100"' + (state.money < st.price * 100 ? ' disabled' : '') + '>買100</button>' +
                  '<button type="button" class="btn btn-wood btn-sm" data-action="bank-sell-stock" data-id="' + escapeHtml(k) + '" data-qty="1"' + (st.shares < 1 ? ' disabled' : '') + '>賣1</button>' +
                  '<button type="button" class="btn btn-wood btn-sm" data-action="bank-sell-stock" data-id="' + escapeHtml(k) + '" data-qty="10"' + (st.shares < 10 ? ' disabled' : '') + '>賣10</button>' +
                  '<button type="button" class="btn btn-sm" data-action="bank-sell-stock" data-id="' + escapeHtml(k) + '" data-qty="all"' + (st.shares < 1 ? ' disabled' : '') + '>全賣</button>' +
                '</div>' +
              '</div>'
            );
          }).join('') +
        '</div>' +
      '</div>'
    );
  }

  function renderLoansTab() {
    const ls = getLoanStats();
    const ratePct = (ls.tier.rate * 100).toFixed(1).replace(/\.0$/, '');
    const estOneInterest = Math.ceil(ls.tier.amount * ls.tier.rate);

    const activeLoansHtml = ls.activeLoans.length
      ? ls.activeLoans.map(function (l) {
          const rPct = (l.rate * 100).toFixed(1).replace(/\.0$/, '');
          const mInt = Math.ceil(l.remaining * l.rate);
          const halfPay = Math.ceil(l.remaining / 2);
          return (
            '<div class="list-item">' +
              '<div>' +
                '<span class="rank-badge rank-' + escapeHtml(l.rank) + '">' + escapeHtml(formatRestRankLabel(l.rank)) + '</span> ' +
                '<strong>待還本金：' + escapeHtml(formatCurrency(l.remaining)) + '</strong>' +
                '<div class="stat-grid">原借 ' + escapeHtml(formatCurrency(l.principal)) + ' ｜ 月利率 ' + rPct + '% ｜ 每月底利息 ' + escapeHtml(formatCurrency(mInt)) + '</div>' +
              '</div>' +
              '<div class="list-actions">' +
                '<button type="button" class="btn btn-wood btn-sm" data-action="bank-repay" data-id="' + escapeHtml(l.id) + '" data-mode="half"' + (state.money < halfPay ? ' disabled' : '') + '>還一半 (' + escapeHtml(formatCurrency(halfPay)) + ')</button>' +
                '<button type="button" class="btn btn-jade btn-sm" data-action="bank-repay" data-id="' + escapeHtml(l.id) + '" data-mode="full"' + (state.money < l.remaining ? ' disabled' : '') + '>全額還清</button>' +
              '</div>' +
            '</div>'
          );
        }).join('')
      : '<div style="font-size:13px;color:var(--ink-muted);">目前無未償借貸。</div>';

    const tiersHtml = RANKS.map(function (rk) {
      const t = BANK_LOAN_TIERS[rk];
      const rp = (t.rate * 100).toFixed(1).replace(/\.0$/, '');
      const isCur = rk === ls.rank;
      return (
        '<tr class="' + (isCur ? 'cur-tier' : '') + '">' +
          '<td><span class="rank-badge rank-' + escapeHtml(rk) + ' rank-badge-sm">' + escapeHtml(formatRestRankLabel(rk)) + '</span></td>' +
          '<td>' + escapeHtml(formatCurrency(t.amount)) + '</td>' +
          '<td>' + rp + '% / 月</td>' +
          '<td>' + BANK_LOANS_PER_RANK + ' 次</td>' +
        '</tr>'
      );
    }).join('');

    return (
      '<div class="loan-offer-box">' +
        '<div>' +
          '<div style="display:flex;align-items:center;gap:6px;margin-bottom:4px;">' +
            '<span class="rank-badge rank-' + escapeHtml(ls.rank) + '">' + escapeHtml(formatRestRankLabel(ls.rank)) + '</span>' +
            '<strong>本級可申借額度：' + escapeHtml(formatCurrency(ls.tier.amount)) + '</strong>' +
          '</div>' +
          '<div style="font-size:12px;color:var(--ink-muted);">' +
            '月利率：<b>' + ratePct + '%</b>（預估月息 ' + escapeHtml(formatCurrency(estOneInterest)) + '）｜ 本級剩餘次數：<b>' + ls.remainingThisRank + ' / ' + ls.maxPerRank + ' 次</b>（晉升後刷新）' +
          '</div>' +
        '</div>' +
        (ls.remainingThisRank > 0
          ? '<button type="button" class="btn btn-jade" data-action="bank-borrow">申請借貸（+' + escapeHtml(formatCurrency(ls.tier.amount)) + '）</button>'
          : '<button type="button" class="btn btn-wood" disabled>本級次數已滿 (' + ls.maxPerRank + '/' + ls.maxPerRank + ')</button>') +
      '</div>' +
      '<div class="panel-box">' +
        '<h4>未償借貸明細（共 ' + ls.activeLoans.length + ' 筆 · 月底自動計收利息）</h4>' +
        '<div class="row-list">' + activeLoansHtml + '</div>' +
      '</div>' +
      '<div class="panel-box">' +
        '<h4>各評級借貸額度與利率表（評級越高，額度越高、利率越低）</h4>' +
        '<table class="loan-tier-table">' +
          '<thead><tr><th>等級</th><th>單筆額度</th><th>月利率</th><th>可借次數</th></tr></thead>' +
          '<tbody>' + tiersHtml + '</tbody>' +
        '</table>' +
      '</div>'
    );
  }

  function renderDepositTab() {
    const ds = getDepositStats();
    const depPct = (ds.rate * 100).toFixed(1).replace(/\.0$/, '');
    const loanPct = (ds.loanRate * 100).toFixed(1).replace(/\.0$/, '');
    const rateRowsHtml = RANKS.map(function (rk) {
      const dr = BANK_DEPOSIT_RATES[rk] || BANK_DEPOSIT_RATES.F || 0.005;
      const lr = (BANK_LOAN_TIERS[rk] || BANK_LOAN_TIERS.F).rate;
      const spreadPct = ((lr - dr) * 100).toFixed(1).replace(/\.0$/, '');
      return (
        '<tr class="' + (rk === ds.rank ? 'cur-tier' : '') + '">' +
          '<td><span class="rank-badge rank-' + escapeHtml(rk) + ' rank-badge-sm">' + escapeHtml(formatRestRankLabel(rk)) + '</span></td>' +
          '<td style="color:var(--jade);font-weight:800;">' + (dr * 100).toFixed(1).replace(/\.0$/, '') + '% / 月</td>' +
          '<td style="color:var(--crimson);">' + (lr * 100).toFixed(1).replace(/\.0$/, '') + '% / 月</td>' +
          '<td>-' + spreadPct + '%</td>' +
        '</tr>'
      );
    }).join('');

    return (
      '<div class="deposit-offer-box">' +
        '<div>' +
          '<div style="display:flex;align-items:center;gap:6px;margin-bottom:4px;flex-wrap:wrap;">' +
            '<span class="rank-badge rank-' + escapeHtml(ds.rank) + '">' + escapeHtml(formatRestRankLabel(ds.rank)) + '</span>' +
            '<strong>目前存款餘額：' + escapeHtml(formatCurrency(ds.balance)) + '</strong>' +
          '</div>' +
          '<div style="font-size:12px;color:var(--ink-muted);">' +
            '本級存款月利率：<b style="color:var(--jade);">' + depPct + '%</b>（低於本級借貸月息 <b>' + loanPct + '%</b>）｜ 預估月底利息：<b style="color:var(--jade);">+' + escapeHtml(formatCurrency(ds.monthlyInterest)) + '</b>（滾入存款複利）' +
          '</div>' +
        '</div>' +
        '<div style="text-align:right;font-size:12px;color:var(--ink-muted);">' +
          '<div>累計領取利息</div>' +
          '<strong style="font-size:15px;color:var(--jade);">+' + escapeHtml(formatCurrency(ds.totalInterest)) + '</strong>' +
        '</div>' +
      '</div>' +
      '<div class="panel-box">' +
        '<h4>存取款作業（隨存隨領，月底自動計息滾存）</h4>' +
        '<div class="deposit-controls-row">' +
          '<input type="number" id="bank-deposit-amount" class="inline-rename-input" min="1" step="1" placeholder="輸入金額" style="max-width:160px;" />' +
          '<select id="bank-deposit-unit" class="inline-rename-input" style="width:auto;" aria-label="選擇貨幣單位">' +
            '<option value="1">銅</option>' +
            '<option value="' + COPPER_PER_SILVER + '">銀</option>' +
            '<option value="' + COPPER_PER_GOLD + '">金</option>' +
          '</select>' +
          '<button type="button" class="btn btn-jade btn-sm" data-action="bank-deposit-custom">存入錢莊</button>' +
          '<button type="button" class="btn btn-wood btn-sm" data-action="bank-withdraw-custom">提領現金</button>' +
        '</div>' +
        '<div class="deposit-quick-row">' +
          '<span style="font-size:12px;color:var(--ink-muted);min-width:64px;">快速存入：</span>' +
          '<button type="button" class="btn btn-jade btn-sm" data-action="bank-deposit-pct" data-pct="25"' + (state.money <= 0 ? ' disabled' : '') + '>存 25%</button>' +
          '<button type="button" class="btn btn-jade btn-sm" data-action="bank-deposit-pct" data-pct="50"' + (state.money <= 0 ? ' disabled' : '') + '>存 50%</button>' +
          '<button type="button" class="btn btn-jade btn-sm" data-action="bank-deposit-pct" data-pct="100"' + (state.money <= 0 ? ' disabled' : '') + '>全部存入</button>' +
        '</div>' +
        '<div class="deposit-quick-row">' +
          '<span style="font-size:12px;color:var(--ink-muted);min-width:64px;">快速提領：</span>' +
          '<button type="button" class="btn btn-wood btn-sm" data-action="bank-withdraw-pct" data-pct="25"' + (ds.balance <= 0 ? ' disabled' : '') + '>提 25%</button>' +
          '<button type="button" class="btn btn-wood btn-sm" data-action="bank-withdraw-pct" data-pct="50"' + (ds.balance <= 0 ? ' disabled' : '') + '>提 50%</button>' +
          '<button type="button" class="btn btn-wood btn-sm" data-action="bank-withdraw-pct" data-pct="100"' + (ds.balance <= 0 ? ' disabled' : '') + '>全部提領</button>' +
        '</div>' +
      '</div>' +
      '<div class="panel-box">' +
        '<h4>各評級存款與借貸月利率對照（存款利率恆低於借貸利率）</h4>' +
        '<table class="loan-tier-table">' +
          '<thead><tr><th>等級</th><th>存款月利率</th><th>借貸月利率</th><th>存貸利差</th></tr></thead>' +
          '<tbody>' + rateRowsHtml + '</tbody>' +
        '</table>' +
      '</div>'
    );
  }

  function render() {
    if (!isOpen) return;
    const titleEl = document.getElementById('modal-title');
    const body = document.getElementById('modal-body');
    if (!titleEl || !body) return;

    titleEl.textContent = state.restaurantName + ' — 京華錢莊（資產 · 股市 · 存款 · 借貸）';
    const noticeHtml = notice
      ? '<div class="modal-notice ' + (notice.kind === 'warn' ? 'warn' : 'ok') + '"><span>' + escapeHtml(notice.text) + '</span></div>'
      : '';
    const tabContent = activeTab === 'loans'
      ? renderLoansTab()
      : (activeTab === 'deposit' ? renderDepositTab() : renderStocksTab());

    body.innerHTML =
      (window.TeahouseAssets ? window.TeahouseAssets.renderSceneBannerHtml('bank', '京華錢莊', '九龍城官許大錢莊 · 五行商號股市 · 存息與借貸') : '') +
      renderSummaryGrid() +
      '<div class="bank-tabs">' +
        '<button type="button" class="btn btn-sm ' + (activeTab === 'stocks' ? 'btn-jade' : 'btn-wood') + '" data-action="bank-tab" data-tab="stocks">📈 五行商號股市</button>' +
        '<button type="button" class="btn btn-sm ' + (activeTab === 'deposit' ? 'btn-jade' : 'btn-wood') + '" data-action="bank-tab" data-tab="deposit">💰 錢莊存款（' + escapeHtml(formatCurrency(getDepositBalance())) + '）</button>' +
        '<button type="button" class="btn btn-sm ' + (activeTab === 'loans' ? 'btn-jade' : 'btn-wood') + '" data-action="bank-tab" data-tab="loans">🏦 錢莊借貸（剩 ' + getLoanStats().remainingThisRank + '/' + BANK_LOANS_PER_RANK + ' 次）</button>' +
      '</div>' +
      noticeHtml +
      tabContent +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">' +
        (window.TeahouseHelp && typeof window.TeahouseHelp.renderHintLink === 'function' ? window.TeahouseHelp.renderHintLink('bank', '股市、存款與借貸說明', 'bank') : '<span></span>') +
        '<button type="button" class="btn btn-wood btn-sm" data-action="close-modal">關閉</button>' +
      '</div>';
  }

  function notifyUpdate() {
    if (typeof callbacks.onUpdate === 'function') callbacks.onUpdate();
  }

  function open(tab, options) {
    callbacks = options || {};
    activeTab = (tab === 'loans' || tab === 'deposit') ? tab : 'stocks';
    notice = null;
    isOpen = true;
    document.getElementById('modal-backdrop').classList.add('active');
    render();
  }

  function handleAction(action, btn) {
    if (action === 'bank-tab') {
      const nextTab = btn.getAttribute('data-tab');
      activeTab = (nextTab === 'loans' || nextTab === 'deposit') ? nextTab : 'stocks';
      notice = null;
      render();
    } else if (action === 'bank-deposit-custom' || action === 'bank-withdraw-custom') {
      const amtEl = document.getElementById('bank-deposit-amount');
      const unitEl = document.getElementById('bank-deposit-unit');
      const rawVal = amtEl ? Number(amtEl.value) : 0;
      const unit = unitEl ? (Number(unitEl.value) || 1) : 1;
      const amount = Math.floor(rawVal * unit);
      if (action === 'bank-deposit-custom') depositMoney(amount);
      else withdrawMoney(amount);
    } else if (action === 'bank-deposit-pct') {
      const pct = Number(btn.getAttribute('data-pct')) || 0;
      if (state.money <= 0) return;
      const amt = pct >= 100 ? Math.floor(state.money) : Math.max(1, Math.floor(state.money * pct / 100));
      depositMoney(amt);
    } else if (action === 'bank-withdraw-pct') {
      const pct = Number(btn.getAttribute('data-pct')) || 0;
      const bal = getDepositBalance();
      if (bal <= 0) return;
      const amt = pct >= 100 ? bal : Math.max(1, Math.floor(bal * pct / 100));
      withdrawMoney(amt);
    } else if (action === 'bank-buy-stock') {
      buyStock(btn.getAttribute('data-id'), Number(btn.getAttribute('data-qty')) || 1);
    } else if (action === 'bank-sell-stock') {
      const q = btn.getAttribute('data-qty');
      sellStock(btn.getAttribute('data-id'), q === 'all' ? 'all' : (Number(q) || 1));
    } else if (action === 'bank-borrow') {
      borrowLoan();
    } else if (action === 'bank-repay') {
      repayLoan(btn.getAttribute('data-id'), btn.getAttribute('data-mode') || 'full');
    }
  }

  function cleanup() {
    isOpen = false;
    notice = null;
  }

  window.TeahouseBank = {
    open: open,
    handleAction: handleAction,
    tickMarket: tickMarket,
    getPortfolioValue: getPortfolioValue,
    getTotalDebt: getTotalDebt,
    getDepositBalance: getDepositBalance,
    getDepositStats: getDepositStats,
    calcMonthlyDepositInterest: calcMonthlyDepositInterest,
    applyMonthlyDepositInterest: applyMonthlyDepositInterest,
    calcMonthlyLoanInterest: calcMonthlyLoanInterest,
    getLoanStats: getLoanStats,
    cleanup: cleanup
  };
})();
