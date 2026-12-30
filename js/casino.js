(function () {
  'use strict';

  const TS = window.TeahouseState;
  const COPPER_PER_SILVER = TS.COPPER_PER_SILVER || 1000;
  const state = TS.state;
  const splitCurrency = TS.splitCurrency;
  const formatCurrency = TS.formatCurrency;
  const addLog = TS.addLog;

  let activeTab = 'blackjack';
  let isOpen = false;
  let callbacks = {};
  let notice = null;

  // Game sub-states
  let bj = { phase: 'bet', betCopper: 10, deck: [], player: [], dealer: [], result: null };
  let mj = { phase: 'bet', betSilver: 5, wall: [], playerHand: [], playerMelds: [], bankerHand: [], bankerMelds: [], discards: [], bankerLastDiscard: null, drawnTile: null, turn: 'player', pendingClaim: null, result: null };
  let tx = { phase: 'bet', betSilver: 51, deck: [], playerHole: [], houseHole: [], community: [], street: 'preflop', pot: 0, playerIn: 0, houseIn: 0, houseBetToCall: 0, result: null };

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

  // ── Shared Playing Card Utilities ──
  const CARD_SUITS = [
    { sym: '♠', red: false },
    { sym: '♥', red: true },
    { sym: '♦', red: true },
    { sym: '♣', red: false }
  ];
  const CARD_RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];

  function createDeck() {
    const deck = [];
    CARD_SUITS.forEach(function (s) {
      CARD_RANKS.forEach(function (r, idx) {
        deck.push({ rank: r, val: idx + 2, sym: s.sym, red: s.red });
      });
    });
    return shuffle(deck);
  }

  function renderCardHtml(card, hidden) {
    if (hidden || !card) {
      return '<div class="poker-card back" aria-label="暗牌">?</div>';
    }
    return (
      '<div class="poker-card' + (card.red ? ' red' : '') + '">' +
        '<span class="pc-rank">' + escapeHtml(card.rank) + '</span>' +
        '<span class="pc-suit">' + escapeHtml(card.sym) + '</span>' +
      '</div>'
    );
  }

  // ── 1. Blackjack (< 50 Copper: 1..49 銅) ──
  function bjScore(hand) {
    let total = 0;
    let aces = 0;
    hand.forEach(function (c) {
      if (c.rank === 'A') { total += 11; aces++; }
      else if (c.rank === 'K' || c.rank === 'Q' || c.rank === 'J') total += 10;
      else total += Number(c.rank);
    });
    while (total > 21 && aces > 0) {
      total -= 10;
      aces--;
    }
    return total;
  }

  function sfx(key) {
    if (window.TeahouseAudio && typeof window.TeahouseAudio.playSfx === 'function') {
      window.TeahouseAudio.playSfx(key);
    }
  }

  function bjDeal(betCopper) {
    const b = Math.max(1, Math.min(49, Math.floor(Number(betCopper) || 10)));
    if (state.money < b) {
      sfx('knock');
      notice = { text: '財富不足！下注 ' + b + ' 銅需要至少 ' + b + ' 銅。', kind: 'warn' };
      render();
      return;
    }
    notice = null;
    state.money -= b;
    const deck = createDeck();
    bj = {
      phase: 'play',
      betCopper: b,
      deck: deck,
      player: [deck.pop(), deck.pop()],
      dealer: [deck.pop(), deck.pop()],
      result: null
    };
    const pSum = bjScore(bj.player);
    const dSum = bjScore(bj.dealer);
    if (pSum === 21 || dSum === 21) {
      bjResolve(pSum === 21 && dSum !== 21);
      return;
    }
    sfx('paper');
    notifyUpdate();
    render();
  }

  function bjHit() {
    if (bj.phase !== 'play') return;
    bj.player.push(bj.deck.pop());
    if (bjScore(bj.player) > 21) {
      bj.phase = 'done';
      bj.result = { kind: 'lose', text: '爆牌（' + bjScore(bj.player) + ' 點）！損失 ' + bj.betCopper + ' 銅。' };
      addLog('賭坊廿一點爆牌，損失 ' + bj.betCopper + ' 銅。');
      sfx('error');
      notifyUpdate();
    } else {
      sfx('pop');
    }
    render();
  }

  function bjStand() {
    if (bj.phase !== 'play') return;
    while (bjScore(bj.dealer) < 17) {
      bj.dealer.push(bj.deck.pop());
    }
    bjResolve(false);
  }

  function bjDouble() {
    if (bj.phase !== 'play' || bj.player.length !== 2) return;
    if (bj.betCopper * 2 >= 50) {
      notice = { text: '廿一點總注須低於 50 銅，無法雙倍！', kind: 'warn' };
      render();
      return;
    }
    if (state.money < bj.betCopper) {
      notice = { text: '財富不足，無法雙倍下注！', kind: 'warn' };
      render();
      return;
    }
    state.money -= bj.betCopper;
    bj.betCopper *= 2;
    bj.player.push(bj.deck.pop());
    if (bjScore(bj.player) > 21) {
      bj.phase = 'done';
      bj.result = { kind: 'lose', text: '雙倍爆牌（' + bjScore(bj.player) + ' 點）！損失 ' + bj.betCopper + ' 銅。' };
      addLog('賭坊廿一點雙倍爆牌，損失 ' + bj.betCopper + ' 銅。');
      notifyUpdate();
      render();
      return;
    }
    bjStand();
  }

  function bjResolve(naturalBJ) {
    const pSum = bjScore(bj.player);
    const dSum = bjScore(bj.dealer);
    bj.phase = 'done';

    if (naturalBJ) {
      const profit = Math.floor(bj.betCopper * 1.5);
      state.money += bj.betCopper + profit;
      bj.result = { kind: 'win', text: '天生廿一點（3:2）！淨贏 ' + profit + ' 銅！' };
      addLog('賭坊廿一點天生 21 點，淨贏 ' + profit + ' 銅！');
      sfx('coins_big');
    } else if (dSum > 21 || pSum > dSum) {
      state.money += bj.betCopper * 2;
      bj.result = { kind: 'win', text: '莊家 ' + dSum + ' 點，恭喜獲勝！淨贏 ' + bj.betCopper + ' 銅！' };
      addLog('賭坊廿一點獲勝，淨贏 ' + bj.betCopper + ' 銅！');
      sfx('coin');
    } else if (pSum === dSum) {
      state.money += bj.betCopper;
      bj.result = { kind: 'push', text: '雙方 ' + pSum + ' 點平手，退還本金 ' + bj.betCopper + ' 銅。' };
      sfx('knock');
    } else {
      bj.result = { kind: 'lose', text: '莊家 ' + dSum + ' 點勝出，損失 ' + bj.betCopper + ' 銅。' };
      addLog('賭坊廿一點惜敗，損失 ' + bj.betCopper + ' 銅。');
      sfx('error');
    }
    notifyUpdate();
    render();
  }

  // ── 2. Mahjong (< 50 Silver: 1..49 銀 = 1,000..49,000 銅) ──
  // Tile indices 0..33: 0..8 萬, 9..17 筒, 18..26 索, 27..30 東南西北, 31..33 中發白
  const MJ_LABELS = [
    '一萬', '二萬', '三萬', '四萬', '五萬', '六萬', '七萬', '八萬', '九萬',
    '一筒', '二筒', '三筒', '四筒', '五筒', '六筒', '七筒', '八筒', '九筒',
    '一索', '二索', '三索', '四索', '五索', '六索', '七索', '八索', '九索',
    '東', '南', '西', '北', '中', '發', '白'
  ];

  function createMahjongWall() {
    const wall = [];
    for (let t = 0; t < 34; t++) {
      for (let c = 0; c < 4; c++) wall.push(t);
    }
    return shuffle(wall);
  }

  function tileSuitClass(t) {
    if (t < 9) return 'suit-wan';
    if (t < 18) return 'suit-tong';
    if (t < 27) return 'suit-suo';
    return 'suit-honor';
  }

  function countTiles(tiles) {
    const cnt = new Array(34).fill(0);
    tiles.forEach(function (t) { cnt[t]++; });
    return cnt;
  }

  function canFormAllMelds(cnt, startIdx) {
    let i = startIdx || 0;
    while (i < 34 && cnt[i] === 0) i++;
    if (i >= 34) return true;

    // Pung (triplet)
    if (cnt[i] >= 3) {
      cnt[i] -= 3;
      if (canFormAllMelds(cnt, i)) { cnt[i] += 3; return true; }
      cnt[i] += 3;
    }
    // Chow (sequence, suited tiles only)
    if (i < 27 && (i % 9) <= 6 && cnt[i + 1] > 0 && cnt[i + 2] > 0) {
      cnt[i]--; cnt[i + 1]--; cnt[i + 2]--;
      if (canFormAllMelds(cnt, i)) { cnt[i]++; cnt[i + 1]++; cnt[i + 2]++; return true; }
      cnt[i]++; cnt[i + 1]++; cnt[i + 2]++;
    }
    return false;
  }

  function isMahjongWin(tiles, meldsCount) {
    const expected = (4 - meldsCount) * 3 + 2;
    if (tiles.length !== expected) return false;
    const cnt = countTiles(tiles);

    // Seven Pairs (七對子) when closed hand
    if (meldsCount === 0) {
      let pairs = 0;
      for (let t = 0; t < 34; t++) {
        if (cnt[t] === 2) pairs++;
        else if (cnt[t] === 4) pairs += 2;
      }
      if (pairs === 7) return true;
    }

    // Standard: choose any pair, then decompose remainder into melds
    for (let t = 0; t < 34; t++) {
      if (cnt[t] >= 2) {
        cnt[t] -= 2;
        if (canFormAllMelds(cnt, 0)) { cnt[t] += 2; return true; }
        cnt[t] += 2;
      }
    }
    return false;
  }

  function countMeldTiles(melds) {
    const cnt = new Array(34).fill(0);
    if (!Array.isArray(melds)) return cnt;
    melds.forEach(function (m) {
      if (!Array.isArray(m)) return;
      m.forEach(function (t) {
        if (t >= 0 && t < 34) cnt[t]++;
      });
    });
    return cnt;
  }

  function getTenpaiWaits(hand, meldsCount, extraCounts) {
    const waits = [];
    if (hand.length !== (4 - meldsCount) * 3 + 1) return waits;
    const ownCnt = countTiles(hand);
    for (let t = 0; t < 34; t++) {
      const held = ownCnt[t] + (extraCounts ? (extraCounts[t] || 0) : 0);
      if (held >= 4) continue;
      if (isMahjongWin(hand.concat([t]), meldsCount)) waits.push(t);
    }
    return waits;
  }

  function getDiscardTenpaiOptions(hand, meldsCount, extraCounts) {
    const options = [];
    if (hand.length !== (4 - meldsCount) * 3 + 2) return options;
    const seen = new Array(34).fill(false);
    for (let i = 0; i < hand.length; i++) {
      const t = hand[i];
      if (seen[t]) continue;
      seen[t] = true;
      const nextHand = hand.slice(0, i).concat(hand.slice(i + 1));
      const waits = getTenpaiWaits(nextHand, meldsCount, extraCounts);
      if (waits.length > 0) {
        options.push({ discard: t, waits: waits });
      }
    }
    options.sort(function (a, b) {
      if (b.waits.length !== a.waits.length) return b.waits.length - a.waits.length;
      return a.discard - b.discard;
    });
    return options;
  }

  function mjPickBankerDiscard(hand) {
    const cnt = countTiles(hand);
    let worstIdx = 0;
    let worstScore = 999;
    hand.forEach(function (t, idx) {
      let score = cnt[t] * 3;
      if (t < 27) {
        const rank = t % 9;
        if (rank > 0 && cnt[t - 1] > 0) score += 2;
        if (rank < 8 && cnt[t + 1] > 0) score += 2;
        if (rank > 1 && cnt[t - 2] > 0) score += 1;
        if (rank < 7 && cnt[t + 2] > 0) score += 1;
      }
      if (score < worstScore) {
        worstScore = score;
        worstIdx = idx;
      }
    });
    return worstIdx;
  }

  function mjDeal(betSilver) {
    const bs = Math.max(1, Math.min(49, Math.floor(Number(betSilver) || 5)));
    const cost = bs * COPPER_PER_SILVER;
    if (state.money < cost) {
      notice = { text: '財富不足！下注 ' + bs + ' 銀需要至少 ' + bs + ' 銀。', kind: 'warn' };
      render();
      return;
    }
    notice = null;
    state.money -= cost;
    const wall = createMahjongWall();
    const pHand = [];
    const bHand = [];
    for (let i = 0; i < 13; i++) {
      pHand.push(wall.pop());
      bHand.push(wall.pop());
    }
    pHand.sort(function (a, b) { return a - b; });
    bHand.sort(function (a, b) { return a - b; });

    const drawn = wall.pop();
    pHand.push(drawn);
    mj = {
      phase: 'play',
      betSilver: bs,
      wall: wall,
      playerHand: pHand,
      playerMelds: [],
      bankerHand: bHand,
      bankerMelds: [],
      discards: [],
      bankerLastDiscard: null,
      drawnTile: drawn,
      turn: 'player',
      pendingClaim: null,
      result: null
    };
    sfx('paper');
    notifyUpdate();
    render();
  }

  function mjPlayerDiscard(handIdx) {
    if (mj.phase !== 'play' || mj.turn !== 'player' || mj.pendingClaim) return;
    if (handIdx < 0 || handIdx >= mj.playerHand.length) return;
    const tile = mj.playerHand.splice(handIdx, 1)[0];
    mj.playerHand.sort(function (a, b) { return a - b; });
    mj.drawnTile = null;
    mj.discards.push({ who: '你', tile: tile });
    mj.turn = 'banker';
    sfx('pop');
    mjBankerTurn();
  }

  function mjBankerTurn() {
    if (mj.wall.length === 0) {
      mjFinish('push', 0, '牌牆已盡（流局），退還本金 ' + mj.betSilver + ' 銀。');
      return;
    }
    const drawn = mj.wall.pop();
    mj.bankerHand.push(drawn);
    if (isMahjongWin(mj.bankerHand, mj.bankerMelds.length)) {
      mjFinish('lose', 0, '莊家自摸胡牌！損失 ' + mj.betSilver + ' 銀。');
      return;
    }
    const dIdx = mjPickBankerDiscard(mj.bankerHand);
    const disc = mj.bankerHand.splice(dIdx, 1)[0];
    mj.bankerHand.sort(function (a, b) { return a - b; });
    mj.bankerLastDiscard = disc;
    mj.discards.push({ who: '莊', tile: disc });

    const canRon = isMahjongWin(mj.playerHand.concat([disc]), mj.playerMelds.length);
    const matchCount = mj.playerHand.filter(function (t) { return t === disc; }).length;
    const canPong = matchCount >= 2;
    if (canRon || canPong) {
      mj.pendingClaim = { tile: disc, canRon: canRon, canPong: canPong };
      render();
      return;
    }
    mjPlayerDraw();
  }

  function mjPlayerDraw() {
    if (mj.wall.length === 0) {
      mjFinish('push', 0, '牌牆已盡（流局），退還本金 ' + mj.betSilver + ' 銀。');
      return;
    }
    const drawn = mj.wall.pop();
    mj.playerHand.push(drawn);
    mj.drawnTile = drawn;
    mj.turn = 'player';
    mj.pendingClaim = null;
    render();
  }

  function mjClaim(kind) {
    if (mj.phase !== 'play' || !mj.pendingClaim) return;
    const claim = mj.pendingClaim;
    mj.pendingClaim = null;
    if (kind === 'ron' && claim.canRon) {
      const profitSilver = Math.round(mj.betSilver * 1.5);
      mjFinish('win', profitSilver, '截胡成功（×1.5）！獲得本金加淨贏 ' + profitSilver + ' 銀！');
      return;
    }
    if (kind === 'pong' && claim.canPong) {
      let removed = 0;
      mj.playerHand = mj.playerHand.filter(function (t) {
        if (t === claim.tile && removed < 2) { removed++; return false; }
        return true;
      });
      mj.playerMelds.push([claim.tile, claim.tile, claim.tile]);
      mj.turn = 'player';
      mj.drawnTile = null;
      render();
      return;
    }
    mjPlayerDraw();
  }

  function mjTsumo() {
    if (mj.phase !== 'play' || mj.turn !== 'player') return;
    if (!isMahjongWin(mj.playerHand, mj.playerMelds.length)) return;
    const profitSilver = mj.betSilver * 2;
    mjFinish('win', profitSilver, '自摸胡牌（×2）！淨贏 ' + profitSilver + ' 銀！');
  }

  function mjFinish(kind, profitSilver, msg) {
    mj.phase = 'done';
    mj.pendingClaim = null;
    const betCopper = mj.betSilver * COPPER_PER_SILVER;
    if (kind === 'win') {
      state.money += betCopper + profitSilver * COPPER_PER_SILVER;
      addLog('賭坊麻將獲勝，淨贏 ' + profitSilver + ' 銀！');
      sfx(profitSilver >= mj.betSilver * 2 ? 'coins_big' : 'coin');
    } else if (kind === 'push') {
      state.money += betCopper;
      sfx('knock');
    } else {
      addLog('賭坊麻將惜敗，損失 ' + mj.betSilver + ' 銀。');
      sfx('error');
    }
    mj.result = { kind: kind, text: msg };
    notifyUpdate();
    render();
  }

  // ── 3. Texas Hold'em (> 50 Silver: >= 51 銀 = >= 51,000 銅) ──
  const HAND_NAMES = ['高牌', '一對', '兩對', '三條', '順子', '同花', '葫蘆', '四條', '同花順'];

  function eval5Cards(cards) {
    const vals = cards.map(function (c) { return c.val; }).sort(function (a, b) { return b - a; });
    const suits = cards.map(function (c) { return c.sym; });
    const isFlush = suits.every(function (s) { return s === suits[0]; });
    const uniq = vals.filter(function (v, i) { return i === 0 || v !== vals[i - 1]; });

    let isStraight = false;
    let straightHigh = 0;
    if (uniq.length === 5) {
      if (uniq[0] - uniq[4] === 4) {
        isStraight = true;
        straightHigh = uniq[0];
      } else if (uniq[0] === 14 && uniq[1] === 5 && uniq[2] === 4 && uniq[3] === 3 && uniq[4] === 2) {
        isStraight = true;
        straightHigh = 5;
      }
    }

    const cnt = {};
    vals.forEach(function (v) { cnt[v] = (cnt[v] || 0) + 1; });
    const groups = Object.keys(cnt).map(function (k) {
      return { val: Number(k), count: cnt[k] };
    }).sort(function (a, b) {
      if (b.count !== a.count) return b.count - a.count;
      return b.val - a.val;
    });

    if (isStraight && isFlush) return { rank: 8, tie: [straightHigh] };
    if (groups[0].count === 4) return { rank: 7, tie: [groups[0].val, groups[1].val] };
    if (groups[0].count === 3 && groups[1].count === 2) return { rank: 6, tie: [groups[0].val, groups[1].val] };
    if (isFlush) return { rank: 5, tie: vals };
    if (isStraight) return { rank: 4, tie: [straightHigh] };
    if (groups[0].count === 3) return { rank: 3, tie: [groups[0].val, groups[1].val, groups[2].val] };
    if (groups[0].count === 2 && groups[1].count === 2) return { rank: 2, tie: [groups[0].val, groups[1].val, groups[2].val] };
    if (groups[0].count === 2) return { rank: 1, tie: [groups[0].val, groups[1].val, groups[2].val, groups[3].val] };
    return { rank: 0, tie: vals };
  }

  function compareHands(a, b) {
    if (a.rank !== b.rank) return a.rank - b.rank;
    const len = Math.max(a.tie.length, b.tie.length);
    for (let i = 0; i < len; i++) {
      const av = a.tie[i] || 0;
      const bv = b.tie[i] || 0;
      if (av !== bv) return av - bv;
    }
    return 0;
  }

  function evaluateHoldem(cards) {
    if (cards.length < 5) {
      const vals = cards.map(function (c) { return c.val; }).sort(function (a, b) { return b - a; });
      return { rank: (vals[0] === vals[1] ? 1 : 0), tie: vals };
    }
    let best = null;
    const n = cards.length;
    for (let a = 0; a < n - 4; a++) {
      for (let b = a + 1; b < n - 3; b++) {
        for (let c = b + 1; c < n - 2; c++) {
          for (let d = c + 1; d < n - 1; d++) {
            for (let e = d + 1; e < n; e++) {
              const ev = eval5Cards([cards[a], cards[b], cards[c], cards[d], cards[e]]);
              if (!best || compareHands(ev, best) > 0) best = ev;
            }
          }
        }
      }
    }
    return best;
  }

  function txDeal(betSilver) {
    const bs = Math.max(51, Math.floor(Number(betSilver) || 51));
    const cost = bs * COPPER_PER_SILVER;
    if (state.money < cost) {
      sfx('knock');
      notice = { text: '財富不足！德州撲克門檻須超過 50 銀（至少 ' + bs + ' 銀）。', kind: 'warn' };
      render();
      return;
    }
    notice = null;
    state.money -= cost;
    const deck = createDeck();
    tx = {
      phase: 'play',
      betSilver: bs,
      deck: deck,
      playerHole: [deck.pop(), deck.pop()],
      houseHole: [deck.pop(), deck.pop()],
      community: [],
      street: 'preflop',
      pot: bs * 2,
      playerIn: bs,
      houseIn: bs,
      result: null
    };
    sfx('paper');
    notifyUpdate();
    render();
  }

  function txAdvanceStreet() {
    if (tx.street === 'preflop') {
      tx.community.push(tx.deck.pop(), tx.deck.pop(), tx.deck.pop());
      tx.street = 'flop';
    } else if (tx.street === 'flop') {
      tx.community.push(tx.deck.pop());
      tx.street = 'turn';
    } else if (tx.street === 'turn') {
      tx.community.push(tx.deck.pop());
      tx.street = 'river';
    } else {
      txShowdown();
      return;
    }
    render();
  }

  function txRaise(extraSilver) {
    if (tx.phase !== 'play') return;
    const addSilver = Math.max(1, Math.floor(Number(extraSilver) || 10));
    const addCopper = addSilver * COPPER_PER_SILVER;
    if (state.money < addCopper) {
      sfx('knock');
      notice = { text: '財富不足，無法加注 ' + addSilver + ' 銀！', kind: 'warn' };
      render();
      return;
    }
    state.money -= addCopper;
    tx.playerIn += addSilver;
    tx.pot += addSilver;

    const houseEval = evaluateHoldem(tx.houseHole.concat(tx.community));
    const houseStrong = houseEval.rank >= 1 || Math.max(tx.houseHole[0].val, tx.houseHole[1].val) >= 11;
    if (!houseStrong && Math.random() < 0.35) {
      tx.phase = 'done';
      state.money += tx.pot * COPPER_PER_SILVER;
      tx.result = { kind: 'win', text: '莊家棄牌！你贏得底池 ' + tx.pot + ' 銀（淨贏 ' + tx.houseIn + ' 銀）！' };
      addLog('賭坊德州撲克逼退莊家，淨贏 ' + tx.houseIn + ' 銀！');
      sfx('coins_big');
      notifyUpdate();
      render();
      return;
    }
    tx.houseIn += addSilver;
    tx.pot += addSilver;
    notice = { text: '你加注 ' + addSilver + ' 銀，莊家選擇跟注！', kind: 'ok' };
    notifyUpdate();
    txAdvanceStreet();
  }

  function txFold() {
    if (tx.phase !== 'play') return;
    tx.phase = 'done';
    tx.result = { kind: 'lose', text: '你已棄牌，損失投入的 ' + tx.playerIn + ' 銀。' };
    addLog('賭坊德州撲克棄牌，損失 ' + tx.playerIn + ' 銀。');
    sfx('knock');
    notifyUpdate();
    render();
  }

  function txShowdown() {
    tx.phase = 'done';
    const pEval = evaluateHoldem(tx.playerHole.concat(tx.community));
    const hEval = evaluateHoldem(tx.houseHole.concat(tx.community));
    const cmp = compareHands(pEval, hEval);
    const pName = HAND_NAMES[pEval.rank];
    const hName = HAND_NAMES[hEval.rank];

    if (cmp > 0) {
      state.money += tx.pot * COPPER_PER_SILVER;
      tx.result = { kind: 'win', text: '你以「' + pName + '」擊敗莊家「' + hName + '」！贏得底池 ' + tx.pot + ' 銀（淨贏 ' + tx.houseIn + ' 銀）！' };
      addLog('賭坊德州撲克獲勝（' + pName + '），淨贏 ' + tx.houseIn + ' 銀！');
      sfx('coins_big');
    } else if (cmp === 0) {
      const refund = Math.floor(tx.pot / 2);
      state.money += refund * COPPER_PER_SILVER;
      tx.result = { kind: 'push', text: '雙方皆為「' + pName + '」平手，平分底池各得 ' + refund + ' 銀。' };
      sfx('knock');
    } else {
      tx.result = { kind: 'lose', text: '莊家以「' + hName + '」勝出（你為「' + pName + '」），損失 ' + tx.playerIn + ' 銀。' };
      addLog('賭坊德州撲克惜敗，損失 ' + tx.playerIn + ' 銀。');
      sfx('error');
    }
    notifyUpdate();
    render();
  }

  // ── Rendering ──
  function notifyUpdate() {
    if (typeof callbacks.onUpdate === 'function') callbacks.onUpdate();
  }

  function renderWealthBar() {
    const s = splitCurrency(state.money);
    const A = window.TeahouseAssets;
    const cIcon = function (k) {
      return (A && typeof A.renderIconHtml === 'function')
        ? A.renderIconHtml({ src: A.getCurrencyArt(k), alt: k, fallbackText: '', className: 'inline-art-icon', lazy: false })
        : '';
    };
    return (
      '<div class="casino-wealth-bar">' +
        '<span class="inline-art-row">持有財富：<strong>' + (s.sign < 0 ? '-' : '') + cIcon('gold') + s.gold.toLocaleString('zh-Hant') + ' 金 ' + cIcon('silver') + s.silver + ' 銀 ' + cIcon('copper') + s.copper + ' 銅</strong></span>' +
        '<span class="casino-rate-note">匯率：1,000 銅 = 1 銀 ｜ 1,000 銀 = 1 金</span>' +
      '</div>'
    );
  }

  function renderBlackjackBody() {
    const pSum = bj.player.length ? bjScore(bj.player) : 0;
    const hideHole = bj.phase === 'play';
    const dSum = bj.dealer.length ? (hideHole ? bjScore([bj.dealer[0]]) : bjScore(bj.dealer)) : 0;
    const canDouble = bj.phase === 'play' && bj.player.length === 2 && bj.betCopper * 2 < 50 && state.money >= bj.betCopper;

    if (bj.phase === 'bet') {
      return (
        '<div class="panel-box casino-bet-box">' +
          '<h4>廿一點（單局下注須低於 50 銅：1–49 銅）</h4>' +
          '<div class="casino-chip-row">' +
            [5, 10, 20, 49].map(function (v) {
              return '<button type="button" class="btn btn-sm ' + (bj.betCopper === v ? 'btn-jade' : 'btn-wood') + '" data-action="casino-bj-bet" data-val="' + v + '">' + v + ' 銅</button>';
            }).join('') +
            '<input type="number" id="casino-bj-input" class="inline-rename-input" style="width:74px;" min="1" max="49" value="' + bj.betCopper + '" />' +
            '<span style="font-size:12px;font-weight:700;">銅</span>' +
          '</div>' +
          '<button type="button" class="btn btn-jade" data-action="casino-bj-deal">發牌開局</button>' +
        '</div>'
      );
    }

    return (
      (bj.result ? '<div class="casino-result ' + bj.result.kind + '">' + escapeHtml(bj.result.text) + '</div>' : '') +
      '<div class="casino-table">' +
        '<div class="casino-hand-area">' +
          '<div class="casino-hand-label">莊家手牌（' + (hideHole ? dSum + '+?' : dSum + ' 點') + '）</div>' +
          '<div class="casino-cards-row">' + bj.dealer.map(function (c, i) { return renderCardHtml(c, hideHole && i === 1); }).join('') + '</div>' +
        '</div>' +
        '<div class="casino-hand-area">' +
          '<div class="casino-hand-label">你的手牌（' + pSum + ' 點 · 下注 ' + bj.betCopper + ' 銅）</div>' +
          '<div class="casino-cards-row">' + bj.player.map(function (c) { return renderCardHtml(c, false); }).join('') + '</div>' +
        '</div>' +
        '<div class="casino-action-row">' +
          (bj.phase === 'play'
            ? '<button type="button" class="btn btn-jade btn-sm" data-action="casino-bj-hit">要牌 (Hit)</button>' +
              '<button type="button" class="btn btn-wood btn-sm" data-action="casino-bj-stand">停牌 (Stand)</button>' +
              '<button type="button" class="btn btn-sm" data-action="casino-bj-double"' + (canDouble ? '' : ' disabled') + '>雙倍 (Double)</button>'
            : '<button type="button" class="btn btn-jade btn-sm" data-action="casino-bj-reset">再玩一局</button>') +
        '</div>' +
      '</div>'
    );
  }

  function renderMahjongBody() {
    if (mj.phase === 'bet') {
      return (
        '<div class="panel-box casino-bet-box">' +
          '<h4>麻將（單局下注須低於 50 銀：1–49 銀）</h4>' +
          '<div style="font-size:12px;color:var(--ink-muted);">標準四面子一將牌或七對子胡牌｜自摸 ×2、截胡 ×1.5</div>' +
          '<div class="casino-chip-row">' +
            [1, 5, 10, 25, 49].map(function (v) {
              return '<button type="button" class="btn btn-sm ' + (mj.betSilver === v ? 'btn-jade' : 'btn-wood') + '" data-action="casino-mj-bet" data-val="' + v + '">' + v + ' 銀</button>';
            }).join('') +
            '<input type="number" id="casino-mj-input" class="inline-rename-input" style="width:74px;" min="1" max="49" value="' + mj.betSilver + '" />' +
            '<span style="font-size:12px;font-weight:700;">銀</span>' +
          '</div>' +
          '<button type="button" class="btn btn-jade" data-action="casino-mj-deal">洗牌開局</button>' +
        '</div>'
      );
    }

    const meldCnt = countMeldTiles(mj.playerMelds);
    const waitHandLen = (4 - mj.playerMelds.length) * 3 + 1;
    const playHandLen = waitHandLen + 1;
    const canTsumo = mj.phase === 'play' && mj.turn === 'player' && !mj.pendingClaim && isMahjongWin(mj.playerHand, mj.playerMelds.length);
    const waits = mj.phase === 'play' && mj.playerHand.length === waitHandLen
      ? getTenpaiWaits(mj.playerHand, mj.playerMelds.length, meldCnt)
      : [];
    const discardTenpai = mj.phase === 'play' && mj.turn === 'player' && !mj.pendingClaim && !canTsumo && mj.playerHand.length === playHandLen
      ? getDiscardTenpaiOptions(mj.playerHand, mj.playerMelds.length, meldCnt)
      : [];
    const tenpaiByDiscard = {};
    discardTenpai.forEach(function (opt) {
      tenpaiByDiscard[opt.discard] = opt.waits;
    });
    let tenpaiHtml = '';
    if (canTsumo) {
      tenpaiHtml = '<span style="color:var(--gold-bright);">可自摸胡牌！</span>';
    } else if (waits.length) {
      tenpaiHtml = '<span style="color:var(--gold-bright);">聽牌：' + waits.map(function (t) { return MJ_LABELS[t]; }).join('、') + '</span>';
    } else if (discardTenpai.length) {
      const shown = discardTenpai.slice(0, 2).map(function (opt) {
        return '打「' + MJ_LABELS[opt.discard] + '」聽 ' + opt.waits.map(function (t) { return MJ_LABELS[t]; }).join('、');
      }).join('｜');
      tenpaiHtml = '<span style="color:var(--gold-bright);">聽牌提示：' + shown + (discardTenpai.length > 2 ? '…' : '') + '</span>';
    }
    const recentDiscards = mj.discards.slice(-14).map(function (d) {
      return '<span class="mj-river-tile ' + tileSuitClass(d.tile) + '"><small>' + d.who + '</small>' + MJ_LABELS[d.tile] + '</span>';
    }).join('');

    return (
      (mj.result ? '<div class="casino-result ' + mj.result.kind + '">' + escapeHtml(mj.result.text) + '</div>' : '') +
      '<div class="casino-table">' +
        '<div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px;font-size:12px;font-weight:800;color:#f6ebd4;">' +
          '<span>下注：' + mj.betSilver + ' 銀 ｜ 剩餘牌牆：' + mj.wall.length + ' 張</span>' +
          tenpaiHtml +
        '</div>' +
        '<div class="mj-river">' + (recentDiscards || '<span style="font-size:11px;opacity:0.7;">尚未打出牌</span>') + '</div>' +
        (mj.playerMelds.length
          ? '<div class="mj-melds">副露：' + mj.playerMelds.map(function (m) {
              return '<span class="mj-meld-group">' + m.map(function (t) { return '<span class="mj-mini ' + tileSuitClass(t) + '">' + MJ_LABELS[t] + '</span>'; }).join('') + '</span>';
            }).join('') + '</div>'
          : '') +
        '<div class="mj-hand">' +
          mj.playerHand.map(function (t, idx) {
            const isNew = mj.drawnTile === t && idx === mj.playerHand.lastIndexOf(t);
            const canClick = mj.phase === 'play' && mj.turn === 'player' && !mj.pendingClaim;
            const dWaits = tenpaiByDiscard[t];
            const tipAttr = dWaits ? ' title="打出可聽：' + dWaits.map(function (w) { return MJ_LABELS[w]; }).join('、') + '"' : '';
            return '<button type="button" class="mj-tile ' + tileSuitClass(t) + (isNew ? ' drawn' : '') + '" data-action="casino-mj-discard" data-idx="' + idx + '"' + tipAttr + (canClick ? '' : ' disabled') + '>' + MJ_LABELS[t] + '</button>';
          }).join('') +
        '</div>' +
        '<div class="casino-action-row">' +
          (canTsumo ? '<button type="button" class="btn btn-sm" data-action="casino-mj-tsumo">自摸胡牌！(×2)</button>' : '') +
          (mj.pendingClaim
            ? '<span style="color:var(--gold-bright);font-size:12px;font-weight:800;">莊家打出「' + MJ_LABELS[mj.pendingClaim.tile] + '」</span>' +
              (mj.pendingClaim.canRon ? '<button type="button" class="btn btn-sm" data-action="casino-mj-ron">截胡！(×1.5)</button>' : '') +
              (mj.pendingClaim.canPong ? '<button type="button" class="btn btn-jade btn-sm" data-action="casino-mj-pong">碰</button>' : '') +
              '<button type="button" class="btn btn-wood btn-sm" data-action="casino-mj-pass">過</button>'
            : '') +
          (mj.phase === 'done'
            ? '<button type="button" class="btn btn-jade btn-sm" data-action="casino-mj-reset">再玩一局</button>'
            : '<button type="button" class="btn btn-wood btn-sm" data-action="casino-mj-reset">放棄重來</button>') +
        '</div>' +
      '</div>'
    );
  }

  function renderTexasBody() {
    if (tx.phase === 'bet') {
      return (
        '<div class="panel-box casino-bet-box">' +
          '<h4>德州撲克（單局門檻須超過 50 銀：≥ 51 銀）</h4>' +
          '<div style="font-size:12px;color:var(--ink-muted);">翻牌前 → 翻牌 → 轉牌 → 河牌 → 攤牌（1 銀 = 1,000 銅）</div>' +
          '<div class="casino-chip-row">' +
            [51, 60, 80, 100, 200].map(function (v) {
              return '<button type="button" class="btn btn-sm ' + (tx.betSilver === v ? 'btn-jade' : 'btn-wood') + '" data-action="casino-tx-bet" data-val="' + v + '">' + v + ' 銀</button>';
            }).join('') +
            '<input type="number" id="casino-tx-input" class="inline-rename-input" style="width:74px;" min="51" value="' + tx.betSilver + '" />' +
            '<span style="font-size:12px;font-weight:700;">銀</span>' +
          '</div>' +
          '<button type="button" class="btn btn-jade" data-action="casino-tx-deal">入桌發牌</button>' +
        '</div>'
      );
    }

    const hideHouse = tx.phase === 'play';
    const commHtml = [];
    for (let i = 0; i < 5; i++) {
      commHtml.push(tx.community[i] ? renderCardHtml(tx.community[i], false) : '<div class="poker-card placeholder"></div>');
    }
    const streetLabel = { preflop: '翻牌前', flop: '翻牌圈', turn: '轉牌圈', river: '河牌圈' }[tx.street] || '攤牌';

    return (
      (tx.result ? '<div class="casino-result ' + tx.result.kind + '">' + escapeHtml(tx.result.text) + '</div>' : '') +
      '<div class="casino-table">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;font-size:12px;font-weight:800;color:#f6ebd4;">' +
          '<span>階段：' + streetLabel + '</span>' +
          '<span class="tx-pot-pill">底池：' + tx.pot + ' 銀</span>' +
        '</div>' +
        '<div class="casino-hand-area">' +
          '<div class="casino-hand-label">莊家底牌</div>' +
          '<div class="casino-cards-row">' + tx.houseHole.map(function (c) { return renderCardHtml(c, hideHouse); }).join('') + '</div>' +
        '</div>' +
        '<div class="casino-hand-area">' +
          '<div class="casino-hand-label">公共牌</div>' +
          '<div class="casino-cards-row tx-community">' + commHtml.join('') + '</div>' +
        '</div>' +
        '<div class="casino-hand-area">' +
          '<div class="casino-hand-label">你的底牌（已投入 ' + tx.playerIn + ' 銀）</div>' +
          '<div class="casino-cards-row">' + tx.playerHole.map(function (c) { return renderCardHtml(c, false); }).join('') + '</div>' +
        '</div>' +
        '<div class="casino-action-row">' +
          (tx.phase === 'play'
            ? '<button type="button" class="btn btn-jade btn-sm" data-action="casino-tx-check">過牌 / 下一街</button>' +
              '<button type="button" class="btn btn-sm" data-action="casino-tx-raise" data-val="10">加注 +10 銀</button>' +
              '<button type="button" class="btn btn-sm" data-action="casino-tx-raise" data-val="25">加注 +25 銀</button>' +
              '<button type="button" class="btn btn-wood btn-sm" data-action="casino-tx-fold">棄牌</button>'
            : '<button type="button" class="btn btn-jade btn-sm" data-action="casino-tx-reset">再戰一局</button>') +
        '</div>' +
      '</div>'
    );
  }

  function render() {
    if (!isOpen) return;
    const titleEl = document.getElementById('modal-title');
    const body = document.getElementById('modal-body');
    if (!titleEl || !body) return;

    titleEl.textContent = '金玉賭坊 — 九龍城賭場';
    const A = window.TeahouseAssets;
    const gIcon = function (k) {
      return (A && typeof A.renderIconHtml === 'function')
        ? A.renderIconHtml({ src: A.getCasinoArt(k), alt: k, fallbackText: '', className: 'inline-art-icon', lazy: false })
        : '';
    };
    const tabsHtml =
      '<div class="casino-tabs">' +
        '<button type="button" class="btn btn-sm ' + (activeTab === 'blackjack' ? 'btn-jade' : 'btn-wood') + '" data-action="casino-tab" data-tab="blackjack"><span class="inline-art-row">' + (gIcon('blackjack') || '🃏 ') + '廿一點 (&lt;50銅)</span></button>' +
        '<button type="button" class="btn btn-sm ' + (activeTab === 'mahjong' ? 'btn-jade' : 'btn-wood') + '" data-action="casino-tab" data-tab="mahjong"><span class="inline-art-row">' + (gIcon('mahjong') || '🀄 ') + '麻將 (&lt;50銀)</span></button>' +
        '<button type="button" class="btn btn-sm ' + (activeTab === 'texas' ? 'btn-jade' : 'btn-wood') + '" data-action="casino-tab" data-tab="texas"><span class="inline-art-row">' + (gIcon('texas') || '♠ ') + '德州撲克 (&gt;50銀)</span></button>' +
      '</div>';

    const noticeHtml = notice
      ? '<div class="modal-notice ' + (notice.kind === 'warn' ? 'warn' : 'ok') + '"><span>' + escapeHtml(notice.text) + '</span></div>'
      : '';

    const gameBody = activeTab === 'mahjong'
      ? renderMahjongBody()
      : activeTab === 'texas'
        ? renderTexasBody()
        : renderBlackjackBody();

    body.innerHTML =
      (window.TeahouseAssets ? window.TeahouseAssets.renderSceneBannerHtml('casino', '金玉賭坊', '廿一點 · 麻將 · 德州撲克') : '') +
      renderWealthBar() +
      tabsHtml +
      noticeHtml +
      gameBody +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">' +
        (window.TeahouseHelp && typeof window.TeahouseHelp.renderHintLink === 'function' ? window.TeahouseHelp.renderHintLink('casino', '賭坊規則說明', 'casino') : '<span></span>') +
        '<button type="button" class="btn btn-wood btn-sm" data-action="close-modal">離開賭坊</button>' +
      '</div>';
  }

  function open(tab, options) {
    callbacks = options || {};
    activeTab = (tab === 'mahjong' || tab === 'texas') ? tab : 'blackjack';
    notice = null;
    isOpen = true;
    document.getElementById('modal-backdrop').classList.add('active');
    render();
  }

  function handleAction(action, btn) {
    if (action === 'casino-tab') {
      const next = btn.getAttribute('data-tab');
      if (next === 'blackjack' || next === 'mahjong' || next === 'texas') {
        activeTab = next;
        notice = null;
        render();
      }
    } else if (action === 'casino-bj-bet') {
      bj.betCopper = Math.max(1, Math.min(49, Number(btn.getAttribute('data-val')) || 10));
      render();
    } else if (action === 'casino-bj-deal') {
      const inp = document.getElementById('casino-bj-input');
      bjDeal(inp ? Number(inp.value) : bj.betCopper);
    } else if (action === 'casino-bj-hit') {
      bjHit();
    } else if (action === 'casino-bj-stand') {
      bjStand();
    } else if (action === 'casino-bj-double') {
      bjDouble();
    } else if (action === 'casino-bj-reset') {
      bj.phase = 'bet';
      bj.result = null;
      notice = null;
      render();
    } else if (action === 'casino-mj-bet') {
      mj.betSilver = Math.max(1, Math.min(49, Number(btn.getAttribute('data-val')) || 5));
      render();
    } else if (action === 'casino-mj-deal') {
      const inp = document.getElementById('casino-mj-input');
      mjDeal(inp ? Number(inp.value) : mj.betSilver);
    } else if (action === 'casino-mj-discard') {
      mjPlayerDiscard(Number(btn.getAttribute('data-idx')));
    } else if (action === 'casino-mj-tsumo') {
      mjTsumo();
    } else if (action === 'casino-mj-ron') {
      mjClaim('ron');
    } else if (action === 'casino-mj-pong') {
      mjClaim('pong');
    } else if (action === 'casino-mj-pass') {
      mjClaim('pass');
    } else if (action === 'casino-mj-reset') {
      mj.phase = 'bet';
      mj.result = null;
      mj.pendingClaim = null;
      notice = null;
      render();
    } else if (action === 'casino-tx-bet') {
      tx.betSilver = Math.max(51, Number(btn.getAttribute('data-val')) || 51);
      render();
    } else if (action === 'casino-tx-deal') {
      const inp = document.getElementById('casino-tx-input');
      txDeal(inp ? Number(inp.value) : tx.betSilver);
    } else if (action === 'casino-tx-check') {
      notice = null;
      txAdvanceStreet();
    } else if (action === 'casino-tx-raise') {
      txRaise(Number(btn.getAttribute('data-val')) || 10);
    } else if (action === 'casino-tx-fold') {
      txFold();
    } else if (action === 'casino-tx-reset') {
      tx.phase = 'bet';
      tx.result = null;
      notice = null;
      render();
    }
  }

  function isActive() {
    return isOpen;
  }

  function cleanup() {
    isOpen = false;
    notice = null;
  }

  window.TeahouseCasino = {
    open: open,
    handleAction: handleAction,
    isActive: isActive,
    cleanup: cleanup
  };
})();
