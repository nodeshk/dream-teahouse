(function () {
  'use strict';

  const TS = window.TeahouseState;
  const CLASS_SCORE_CAP = TS.CLASS_SCORE_CAP;
  const state = TS.state;
  const calcRank = TS.calcRank;
  const calcStaffSalary = TS.calcStaffSalary;
  const getStaffProfile = TS.getStaffProfile;
  const recordWantedBattleWin = TS.recordWantedBattleWin;
  const formatNum = TS.formatNum;
  const addLog = TS.addLog;

  const STAT_LABELS = {
    spd: '速度',
    skill: '技藝',
    knowledge: '知識',
    management: '管理',
    teamwork: '團隊'
  };

  let currentCallbacks = { onComplete: null, onClose: null };

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  function ctbCost(unit, mult) {
    const base = Math.max(16, Math.round(86 - unit.spd * 0.78));
    return Math.max(12, Math.round(base * (mult || 1)));
  }

  function buildChefUnit(c) {
    const st = c.stats;
    const maxHp = Math.round(135 + (st.teamwork || 0) * 2.4 + (st.knowledge || 0));
    return {
      ref: c,
      id: c.id,
      name: c.name,
      team: 'ally',
      role: 'chef',
      rank: calcRank(st),
      maxHp: maxHp,
      hp: maxHp,
      sp: 40,
      maxSp: 100,
      atk: 14 + Math.floor((st.skill || 0) * 0.55),
      def: 8 + Math.floor((st.teamwork || 0) * 0.35),
      spd: st.spd || 20,
      guarding: false,
      taunting: false,
      ctb: Math.max(8, Math.round(95 - (st.spd || 20) * 0.9))
    };
  }

  function buildWaiterUnit(w) {
    const st = w.stats;
    const maxHp = Math.round(82 + (st.management || 0) * 1.4);
    const effSpd = (st.spd || 24) + 6;
    return {
      ref: w,
      id: w.id,
      name: w.name,
      team: 'ally',
      role: 'waiter',
      rank: calcRank(st),
      maxHp: maxHp,
      hp: maxHp,
      sp: 40,
      maxSp: 100,
      atk: 22 + Math.floor((st.skill || 0) * 0.95),
      def: 3 + Math.floor((st.teamwork || 0) * 0.15),
      spd: effSpd,
      guarding: false,
      taunting: false,
      ctb: Math.max(8, Math.round(95 - effSpd * 0.9))
    };
  }

  function getTurnOrder(units, count) {
    const limit = count || 8;
    const alive = units.filter(function (u) { return u.hp > 0; });
    if (!alive.length) return [];
    const sim = alive.map(function (u) { return { u: u, t: u.ctb }; });
    const order = [];
    for (let i = 0; i < limit; i++) {
      sim.sort(function (a, b) { return a.t - b.t; });
      const pick = sim[0];
      order.push({ unit: pick.u, delta: Math.max(0, Math.round(pick.t)) });
      pick.t += ctbCost(pick.u, 1);
    }
    return order;
  }

  function start(supplierId, callbacks) {
    const s = state.suppliers[supplierId];
    if (!s) return;
    currentCallbacks = callbacks || { onComplete: null, onClose: null };

    const allies = state.chefs.slice(0, 2).map(buildChefUnit)
      .concat(state.waiters.slice(0, 2).map(buildWaiterUnit));
    if (!allies.length) return;

    const enemy = {
      id: 'boss',
      name: s.boss,
      team: 'enemy',
      role: 'boss',
      rank: s.rank,
      maxHp: s.bossHp,
      hp: s.bossHp,
      atk: s.bossAtk,
      def: Math.floor(s.bossAtk * 0.25),
      spd: s.bossSpd,
      turnCount: 0,
      charging: false,
      ctb: Math.max(12, Math.round(95 - s.bossSpd * 0.9))
    };

    state.battle = {
      supplierId: supplierId,
      units: allies.concat([enemy]),
      suppliesLeft: 3,
      log: ['遭遇「' + s.district + '」首領：' + s.boss + '！（廚師負責護衛坦傷，跑堂負責迅捷輸出）'],
      finished: false,
      victory: false,
      rewards: null,
      activeId: null
    };

    advanceTurn();
    renderModal();
    document.getElementById('modal-backdrop').classList.add('active');
  }

  function advanceTurn() {
    const b = state.battle;
    if (!b || b.finished) return;

    for (let guard = 0; guard < 16; guard++) {
      const enemy = b.units.find(function (u) { return u.team === 'enemy'; });
      const allies = b.units.filter(function (u) { return u.team === 'ally' && u.hp > 0; });

      if (enemy.hp <= 0) { finishBattle(true); return; }
      if (allies.length === 0) { finishBattle(false); return; }

      const alive = b.units.filter(function (u) { return u.hp > 0; });
      alive.sort(function (a, c) { return a.ctb - c.ctb; });
      const minT = alive[0].ctb;
      alive.forEach(function (u) { u.ctb -= minT; });
      const actor = alive[0];
      b.activeId = actor.id;

      if (actor.team !== 'enemy') return;

      enemy.turnCount++;
      if (!enemy.charging && enemy.turnCount % 3 === 0) {
        enemy.charging = true;
        b.log.unshift('⚠ ' + enemy.name + ' 正在蓄力準備重擊！建議廚師立即使用「護衛」！');
        actor.ctb += ctbCost(actor, 0.9);
        continue;
      }

      const taunters = allies.filter(function (u) { return u.role === 'chef' && u.taunting; });
      const defenders = allies.filter(function (u) { return u.role === 'chef'; });
      const target = taunters.length
        ? taunters[0]
        : (defenders.length && Math.random() < 0.7
            ? defenders[Math.floor(Math.random() * defenders.length)]
            : allies[Math.floor(Math.random() * allies.length)]);

      const isCharged = enemy.charging;
      let raw = Math.round(enemy.atk * (isCharged ? 1.55 : 1)) + Math.floor(Math.random() * 6);
      raw = Math.max(6, raw - (target.def || 0));
      let dmg = raw;
      if (target.guarding) {
        dmg = Math.max(4, Math.floor(raw * 0.4));
      }
      target.guarding = false;
      target.taunting = false;
      enemy.charging = false;

      target.hp = Math.max(0, target.hp - dmg);
      b.log.unshift(
        enemy.name + (isCharged ? ' 釋放蓄力重擊' : ' 襲擊') +
        ' ' + target.name + '，造成 ' + dmg + ' 點傷害' +
        (taunters.length ? '（護衛成功吸收）' : '') + '！'
      );
      actor.ctb += ctbCost(actor, 1);
    }
  }

  function performAction(type) {
    const b = state.battle;
    if (!b || b.finished) return;
    const actor = b.units.find(function (u) { return u.id === b.activeId; });
    const enemy = b.units.find(function (u) { return u.team === 'enemy'; });
    if (!actor || actor.team !== 'ally') return;

    let costMult = 1;

    if (actor.role === 'chef') {
      if (type === 'guard') {
        actor.guarding = true;
        actor.taunting = true;
        actor.sp = Math.min(actor.maxSp, actor.sp + 15);
        actor.hp = Math.min(actor.maxHp, actor.hp + 10);
        b.log.unshift(actor.name + ' 施展「護衛」！吸引敵方火力並減傷 60%，回氣 +15 SP、生命 +10。');
        costMult = 0.8;
      } else if (type === 'iron_wok') {
        if (actor.sp < 20) return;
        actor.sp -= 20;
        const dmg = Math.max(8, Math.floor(actor.atk * 1.35) + 8 - Math.floor(enemy.def * 0.5));
        enemy.hp = Math.max(0, enemy.hp - dmg);
        enemy.ctb += 24;
        b.log.unshift(actor.name + ' 施展「鐵鍋震擊」，造成 ' + dmg + ' 點傷害並震退敵方 CTB +24！');
        costMult = 1.05;
      } else if (type === 'chef_strike') {
        const dmg = Math.max(6, actor.atk + Math.floor(Math.random() * 6) - Math.floor(enemy.def * 0.5));
        enemy.hp = Math.max(0, enemy.hp - dmg);
        actor.sp = Math.min(actor.maxSp, actor.sp + 20);
        b.log.unshift(actor.name + ' 使出「鐵鏟重擊」，造成 ' + dmg + ' 點傷害，回氣 +20 SP。');
        costMult = 1.0;
      } else {
        return;
      }
    } else {
      if (type === 'swift_attack') {
        const critChance = Math.min(0.45, 0.12 + actor.spd * 0.005);
        const isCrit = Math.random() < critChance;
        const base = Math.max(8, actor.atk + Math.floor(Math.random() * 7) - Math.floor(enemy.def * 0.4));
        const dmg = isCrit ? Math.round(base * 1.4) : base;
        enemy.hp = Math.max(0, enemy.hp - dmg);
        actor.sp = Math.min(actor.maxSp, actor.sp + 25);
        b.log.unshift(actor.name + ' 發動「迅捷攻擊」' + (isCrit ? '（會心一擊！）' : '') + '，造成 ' + dmg + ' 點傷害，回氣 +25 SP。');
        costMult = 0.78;
      } else if (type === 'waiter_art') {
        if (actor.sp < 30) return;
        actor.sp -= 30;
        const dmg = Math.floor(actor.atk * 1.75) + 10;
        enemy.hp = Math.max(0, enemy.hp - dmg);
        b.log.unshift(actor.name + ' 施展跑堂絕技「穿花上菜連擊」，無視防禦造成 ' + dmg + ' 點傷害！');
        costMult = 1.1;
      } else if (type === 'serve_heal') {
        if (b.suppliesLeft <= 0) return;
        b.suppliesLeft -= 1;
        b.units.filter(function (u) { return u.team === 'ally' && u.hp > 0; }).forEach(function (u) {
          const heal = Math.round(u.maxHp * 0.35) + 12;
          u.hp = Math.min(u.maxHp, u.hp + heal);
          u.sp = Math.min(u.maxSp, u.sp + 10);
        });
        b.log.unshift(actor.name + ' 端上「上菜補給」，全體回復 35%+12 生命與 10 SP！（剩餘 ' + b.suppliesLeft + ' 次）');
        costMult = 0.9;
      } else {
        return;
      }
    }

    actor.ctb += ctbCost(actor, costMult);
    advanceTurn();
    renderModal();
  }

  function finishBattle(win) {
    const b = state.battle;
    b.finished = true;
    b.victory = win;
    const s = state.suppliers[b.supplierId];
    const cap = CLASS_SCORE_CAP[state.restClass] || 100;
    const unitRewards = [];

    if (win) {
      const newlyUnlocked = !s.unlocked;
      s.unlocked = true;
      const scoreGain = newlyUnlocked ? 18 : 10;
      const cashGain = 120 + Math.floor(s.bossHp * 0.8);
      state.score = Math.min(cap, state.score + scoreGain);
      state.money += cashGain;
      state.monthlyRevenue = (Number(state.monthlyRevenue) || 0) + cashGain;

      const expGain = 45 + Math.floor(s.bossHp * 0.25);

      b.units.filter(function (u) { return u.team === 'ally'; }).forEach(function (u) {
        const staff = u.ref;
        const st = staff.stats;
        const beforeRank = calcRank(st);
        const deltas = {};

        Object.keys(st).forEach(function (k) { deltas[k] = 0; });
        if (staff.role === 'chef') {
          deltas.teamwork = 2;
          deltas.skill = 2;
          deltas.spd = 1;
          deltas.knowledge = 1;
        } else {
          deltas.spd = 2;
          deltas.skill = 2;
          deltas.management = 1;
          deltas.teamwork = 1;
        }
        if (newlyUnlocked) {
          Object.keys(st).forEach(function (k) { deltas[k] += 1; });
        }

        staff.level = Math.max(1, Math.floor(Number(staff.level) || 1));
        staff.exp = Math.max(0, Number(staff.exp) || 0) + expGain;
        let leveledUp = false;
        while (staff.exp >= 100) {
          staff.exp -= 100;
          staff.level += 1;
          leveledUp = true;
          Object.keys(st).forEach(function (k) { deltas[k] += 2; });
        }

        const caps = getStaffProfile(staff).statCaps;
        const cappedKeys = [];
        Object.keys(st).forEach(function (k) {
          const capK = Math.min(100, Number(caps[k]) || 100);
          const prevVal = Number(st[k]) || 0;
          const nextVal = Math.min(capK, prevVal + deltas[k]);
          st[k] = nextVal;
          deltas[k] = nextVal - prevVal;
          if (nextVal >= capK) cappedKeys.push(k);
        });

        const afterRank = calcRank(st);
        staff.salary = calcStaffSalary(staff);

        unitRewards.push({
          name: staff.name,
          role: staff.role,
          expGain: expGain,
          expNow: staff.exp,
          levelNow: staff.level,
          leveledUp: leveledUp,
          beforeRank: beforeRank,
          afterRank: afterRank,
          deltas: deltas,
          cappedKeys: cappedKeys
        });
      });

      const wantedInfo = typeof recordWantedBattleWin === 'function'
        ? recordWantedBattleWin(b.supplierId)
        : null;

      b.rewards = {
        newlyUnlocked: newlyUnlocked,
        supplierName: s.name,
        cashGain: cashGain,
        scoreGain: scoreGain,
        unitRewards: unitRewards,
        wantedInfo: wantedInfo
      };
      const wantedLogNote = wantedInfo
        ? '｜通緝榜「' + wantedInfo.bossName + '」進度 +' + wantedInfo.gainedPct + '% → ' + wantedInfo.afterPct + '%' + (wantedInfo.afterPct >= 100 ? '（已滿100%！）' : '') + (wantedInfo.readyCount > 0 ? '（已有 ' + wantedInfo.readyCount + ' 項懸賞符合等級可領取！）' : '')
        : '';
      b.log.unshift('勝利！' + (newlyUnlocked ? '成功解鎖供應商「' + s.name + '」！' : '') + '賞銀 +' + cashGain + ' 文、評分 +' + scoreGain + '。' + wantedLogNote);
      addLog('戰勝「' + s.boss + '」，' + (newlyUnlocked ? '解鎖 ' + s.name + '，' : '') + '賞銀 +' + cashGain + ' 文，參戰夥伴獲得 EXP 與四維提升' + wantedLogNote + '。');
    } else {
      state.score = Math.max(0, state.score - 10);
      b.units.filter(function (u) { return u.team === 'ally'; }).forEach(function (u) {
        const staff = u.ref;
        const st = staff.stats;
        const beforeRank = calcRank(st);
        const deltas = {};
        const caps = getStaffProfile(staff).statCaps;
        const cappedKeys = [];
        Object.keys(st).forEach(function (k) { deltas[k] = 0; });
        staff.level = Math.max(1, Math.floor(Number(staff.level) || 1));
        staff.exp = Math.max(0, Number(staff.exp) || 0) + 15;
        let leveledUp = false;
        while (staff.exp >= 100) {
          staff.exp -= 100;
          staff.level += 1;
          leveledUp = true;
          Object.keys(st).forEach(function (k) { deltas[k] += 2; });
        }
        if (leveledUp) {
          Object.keys(st).forEach(function (k) {
            const capK = Math.min(100, Number(caps[k]) || 100);
            const prevVal = Number(st[k]) || 0;
            const nextVal = Math.min(capK, prevVal + deltas[k]);
            st[k] = nextVal;
            deltas[k] = nextVal - prevVal;
            if (nextVal >= capK) cappedKeys.push(k);
          });
          staff.salary = calcStaffSalary(staff);
        }
        const afterRank = calcRank(st);
        unitRewards.push({
          name: staff.name,
          role: staff.role,
          expGain: 15,
          expNow: staff.exp,
          levelNow: staff.level,
          leveledUp: leveledUp,
          beforeRank: beforeRank,
          afterRank: afterRank,
          deltas: deltas,
          cappedKeys: cappedKeys
        });
      });
      b.rewards = {
        newlyUnlocked: false,
        supplierName: s.name,
        cashGain: 0,
        scoreGain: -10,
        unitRewards: unitRewards
      };
      b.log.unshift('戰敗！請招募或鍛鍊夥伴後再戰。評分 -10，參戰夥伴獲得安慰經驗 +15 EXP。');
      addLog('挑戰「' + s.boss + '」失利，評分 -10。');
    }

    if (typeof currentCallbacks.onComplete === 'function') currentCallbacks.onComplete();
  }

  function renderActionButtons(b, activeUnit) {
    if (b.finished) {
      return (
        (b.victory ? '' : '<button type="button" class="btn" data-action="retry-battle" data-id="' + escapeHtml(b.supplierId) + '">再戰一場</button>') +
        '<button type="button" class="btn btn-jade" data-action="close-battle">返回九龍城</button>'
      );
    }
    if (!activeUnit || activeUnit.team !== 'ally') {
      return '<span>敵方行動中...</span>';
    }
    if (activeUnit.role === 'chef') {
      return (
        '<button type="button" class="btn battle-action-btn" data-action="battle-action" data-type="guard">' +
          '<span>護衛</span>' +
          '<span class="battle-action-sub">嘲諷減傷60% · +15SP</span>' +
        '</button>' +
        '<button type="button" class="btn btn-jade battle-action-btn" data-action="battle-action" data-type="iron_wok"' + (activeUnit.sp < 20 ? ' disabled' : '') + '>' +
          '<span>鐵鍋震擊</span>' +
          '<span class="battle-action-sub">20SP · 延後敵CTB</span>' +
        '</button>' +
        '<button type="button" class="btn btn-wood battle-action-btn" data-action="battle-action" data-type="chef_strike">' +
          '<span>鐵鏟重擊</span>' +
          '<span class="battle-action-sub">普攻 · +20SP</span>' +
        '</button>' +
        '<button type="button" class="btn btn-wood btn-sm" data-action="flee-battle">撤退</button>'
      );
    }
    return (
      '<button type="button" class="btn battle-action-btn" data-action="battle-action" data-type="swift_attack">' +
        '<span>迅捷攻擊</span>' +
        '<span class="battle-action-sub">快攻高暴擊 · +25SP</span>' +
      '</button>' +
      '<button type="button" class="btn btn-jade battle-action-btn" data-action="battle-action" data-type="waiter_art"' + (activeUnit.sp < 30 ? ' disabled' : '') + '>' +
        '<span>跑堂絕技</span>' +
        '<span class="battle-action-sub">30SP · 無視防禦連擊</span>' +
      '</button>' +
      '<button type="button" class="btn btn-wood battle-action-btn" data-action="battle-action" data-type="serve_heal"' + (b.suppliesLeft <= 0 ? ' disabled' : '') + '>' +
        '<span>上菜補給</span>' +
        '<span class="battle-action-sub">全體補血 · 剩' + b.suppliesLeft + '次</span>' +
      '</button>' +
      '<button type="button" class="btn btn-wood btn-sm" data-action="flee-battle">撤退</button>'
    );
  }

  function renderRewardsMarkup(b) {
    if (!b.finished || !b.rewards) return '';
    const r = b.rewards;
    const bannerText = b.victory
      ? (r.newlyUnlocked ? '🎉 首勝解鎖供應商「' + r.supplierName + '」！ ' : '✔ 練功勝利！ ') +
        '銅錢 +' + formatNum(r.cashGain) + ' 文 ｜ 茶樓評分 +' + r.scoreGain
      : '戰敗收場：茶樓評分 ' + r.scoreGain + '，參戰夥伴獲得安慰經驗。';

    const wantedStripHtml = (b.victory && r.wantedInfo)
      ? '<div class="battle-wanted-strip' + (r.wantedInfo.readyCount > 0 ? ' ready' : '') + '">' +
          '<span>⚖️ 通緝榜「<b>' + escapeHtml(r.wantedInfo.bossName) + '</b>」進度：<strong>+' + r.wantedInfo.gainedPct + '%</strong> ➔ <strong>' + r.wantedInfo.afterPct + '%</strong>' +
            (r.wantedInfo.afterPct >= 100 ? ' <b style="color:var(--jade);">（已達 100%！）</b>' : '') +
            (r.wantedInfo.readyCount > 0 ? ' · <b style="color:#b45309;">🎁 有 ' + r.wantedInfo.readyCount + ' 項懸賞可領取！</b>' : '') +
          '</span>' +
          '<button type="button" class="btn ' + (r.wantedInfo.readyCount > 0 ? 'btn-jade' : 'btn-wood') + ' btn-sm" data-action="open-yamen-wanted">' +
            (r.wantedInfo.readyCount > 0 ? '前往九龍司衙門領賞' : '查看通緝榜') +
          '</button>' +
        '</div>'
      : '';

    return (
      '<div class="battle-rewards">' +
        '<div class="reward-unlock-banner"' + (b.victory ? '' : ' style="border-color:var(--crimson);color:var(--crimson);background:rgba(184,50,39,0.1);"') + '>' +
          escapeHtml(bannerText) +
        '</div>' +
        wantedStripHtml +
        '<div class="reward-unit-list">' +
          r.unitRewards.map(function (u) {
            const rankChanged = u.beforeRank !== u.afterRank;
            const deltaPills = Object.keys(u.deltas).filter(function (k) { return u.deltas[k] > 0; }).map(function (k) {
              return '<span class="stat-delta-pill">' + escapeHtml(STAT_LABELS[k] || k) + ' +' + u.deltas[k] + '</span>';
            }).join('');
            const cappedNote = (u.cappedKeys && u.cappedKeys.length)
              ? '<span style="font-size:10px;color:#92400e;margin-left:4px;">部分屬性已達天賦上限</span>'
              : '';
            return (
              '<div class="reward-unit-row">' +
                '<div class="reward-unit-head">' +
                  '<span><strong>' + escapeHtml(u.name) + '</strong>（' + (u.role === 'chef' ? '護衛·廚師' : '先鋒·跑堂') + ' · Lv.' + (u.levelNow || 1) + '） EXP +' + u.expGain + ' → ' + u.expNow + '/100</span>' +
                  '<span>' +
                    (u.leveledUp ? '<span class="rank-up-pill" style="margin-right:4px;">LEVEL UP! +2全屬性</span>' : '') +
                    (rankChanged ? '<span class="rank-up-pill">晉升 ' + escapeHtml(u.beforeRank) + ' ➔ ' + escapeHtml(u.afterRank) + '</span>' : '<span class="rank-badge rank-' + escapeHtml(u.afterRank) + ' rank-badge-sm">' + escapeHtml(u.afterRank) + '</span>') +
                  '</span>' +
                '</div>' +
                (deltaPills || cappedNote ? '<div class="reward-deltas">' + deltaPills + cappedNote + '</div>' : '') +
              '</div>'
            );
          }).join('') +
        '</div>' +
      '</div>'
    );
  }

  function renderModal() {
    const b = state.battle;
    if (!b) return;
    const s = state.suppliers[b.supplierId];
    document.getElementById('modal-title').textContent = '九龍城事件戰鬥 — ' + s.district + '（FF10 CTB 行動條）';

    const enemy = b.units.find(function (u) { return u.team === 'enemy'; });
    const allies = b.units.filter(function (u) { return u.team === 'ally'; });
    const order = getTurnOrder(b.units, 8);
    const activeUnit = b.units.find(function (u) { return u.id === b.activeId; });

    const turnBanner = b.finished
      ? (b.victory ? '戰鬥結束 — 凱旋而歸！' : '戰鬥結束 — 暫且撤退')
      : activeUnit
        ? '<span>輪到：<strong>' + escapeHtml(activeUnit.name) + '</strong>（' + (activeUnit.role === 'chef' ? '護衛·坦克' : '先鋒·輸出') + '）</span><span>SP ' + activeUnit.sp + '/' + activeUnit.maxSp + '</span>'
        : '';

    document.getElementById('modal-body').innerHTML =
      '<div class="battle-layout">' +
        '<div class="battle-arena">' +
          '<div class="battle-turn-banner">' + turnBanner + '</div>' +
          '<div class="enemy-zone">' +
            '<div class="unit-box boss-unit ' + (b.activeId === enemy.id && !b.finished ? 'active-turn' : '') + ' ' + (enemy.hp <= 0 ? 'ko' : '') + '">' +
              '<div style="font-size:15px;font-weight:900;color:#fca5a5;">' + escapeHtml(enemy.name) + ' <span class="rank-badge rank-' + escapeHtml(enemy.rank) + ' rank-badge-sm">' + escapeHtml(enemy.rank) + '</span></div>' +
              '<div style="font-size:11px;">HP ' + enemy.hp + '/' + enemy.maxHp + ' ｜ 攻 ' + enemy.atk + ' ｜ 防 ' + enemy.def + '</div>' +
              '<div class="hp-bar"><div class="hp-fill enemy" style="width:' + ((enemy.hp / enemy.maxHp) * 100) + '%"></div></div>' +
              (enemy.charging ? '<div class="unit-tags"><span class="unit-tag charge">⚠ 蓄力重擊中</span></div>' : '') +
            '</div>' +
          '</div>' +
          '<div class="ally-zone">' +
            allies.map(function (a) {
              const roleCls = a.role === 'chef' ? 'chef-unit' : 'waiter-unit';
              return (
                '<div class="unit-box ' + roleCls + ' ' + (a.taunting ? 'taunting' : '') + ' ' + (b.activeId === a.id && !b.finished ? 'active-turn' : '') + ' ' + (a.hp <= 0 ? 'ko' : '') + '">' +
                  '<div style="font-weight:800;font-size:13px;">' + escapeHtml(a.name) + ' <span class="rank-badge rank-' + escapeHtml(a.rank) + ' rank-badge-sm">' + escapeHtml(a.rank) + '</span></div>' +
                  '<div style="font-size:10px;color:#F0CA72;">' + (a.role === 'chef' ? '護衛·廚師' : '先鋒·跑堂') + ' ｜ 防' + a.def + '</div>' +
                  '<div style="font-size:10px;">HP ' + a.hp + '/' + a.maxHp + '</div>' +
                  '<div class="hp-bar"><div class="hp-fill" style="width:' + ((a.hp / a.maxHp) * 100) + '%"></div></div>' +
                  '<div style="font-size:9px;color:#93c5fd;">SP ' + a.sp + '/' + a.maxSp + '</div>' +
                  '<div class="sp-bar"><div class="sp-fill" style="width:' + ((a.sp / a.maxSp) * 100) + '%"></div></div>' +
                  (a.guarding ? '<div class="unit-tags"><span class="unit-tag guard">護衛嘲諷</span></div>' : '') +
                '</div>'
              );
            }).join('') +
          '</div>' +
          renderRewardsMarkup(b) +
          '<div class="battle-log">' + b.log.slice(0, 5).map(function (l) { return '<div>• ' + escapeHtml(l) + '</div>'; }).join('') + '</div>' +
          '<div class="battle-actions">' + renderActionButtons(b, activeUnit) + '</div>' +
        '</div>' +
        '<div class="ctb-bar">' +
          '<div class="ctb-title">CTB 行動條（依速度）</div>' +
          order.map(function (entry, i) {
            const u = entry.unit;
            const roleCls = u.team === 'enemy' ? 'enemy' : u.role;
            return (
              '<div class="ctb-slot ' + roleCls + ' ' + (i === 0 ? 'first' : '') + '">' +
                '<span>' + (i + 1) + '. ' + escapeHtml(u.name) + '</span>' +
                '<span class="ctb-meta">速' + u.spd + '</span>' +
              '</div>'
            );
          }).join('') +
        '</div>' +
      '</div>';
  }

  function handleAction(action, payload) {
    if (action === 'battle-action') {
      performAction(payload);
    } else if (action === 'retry-battle') {
      start(payload, currentCallbacks);
    } else if (action === 'flee-battle' || action === 'close-battle') {
      state.battle = null;
      if (typeof currentCallbacks.onClose === 'function') currentCallbacks.onClose();
    }
  }

  function isActive() {
    return Boolean(state.battle && !state.battle.finished);
  }

  window.TeahouseBattle = {
    start: start,
    handleAction: handleAction,
    isActive: isActive
  };
})();
