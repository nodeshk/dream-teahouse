(function () {
  'use strict';

  const TS = window.TeahouseState;
  const RANKS = TS.RANKS;
  const CLASS_SCORE_CAP = TS.CLASS_SCORE_CAP;
  const NEWSPAPER_AD_PER_RANK = TS.NEWSPAPER_AD_PER_RANK || 5;
  const state = TS.state;
  const formatRankLabel = TS.formatRankLabel || function (r) { return String(r || ''); };
  const formatRestRankLabel = TS.formatRestRankLabel || formatRankLabel;
  const formatNum = TS.formatNum;
  const addLog = TS.addLog;

  // Logical playfield dimensions
  const W = 340;
  const H = 520;
  const BALL_R = 8.5;
  const GRAVITY = 640;
  const MAX_SPEED = 960;
  const SUBSTEPS = 6;
  const TARGET_SCORE = 2500;
  const TOTAL_BALLS = 3;

  // Cabinet & top dome arch
  const ARCH_CX = 170;
  const ARCH_CY = 140;
  const ARCH_R = 158;
  const WALL_LEFT = 12;
  const WALL_RIGHT = 328;
  const DIVIDER_X = 304;
  const LANE_X = 316;
  const PLUNGER_REST_Y = 476;

  // Flippers (pivots symmetrically centered inside main field x=12..304 -> center=158)
  const FLIPPER_LEN = 52;
  const FLIPPER_R = 6.5;
  const FLIPPER_SPEED = 18; // rad/s
  const LEFT_PIVOT = { x: 92, y: 452, rest: 26 * Math.PI / 180, active: -30 * Math.PI / 180 };
  const RIGHT_PIVOT = { x: 224, y: 452, rest: Math.PI - 26 * Math.PI / 180, active: Math.PI + 30 * Math.PI / 180 };

  // Static segments inside main playfield
  const STATIC_SEGMENTS = [
    // Outer left wall below arch
    { x1: WALL_LEFT, y1: 140, x2: WALL_LEFT, y2: 385, bounce: 0.65, kind: 'wall' },
    // Plunger inner divider (lower main section)
    { x1: DIVIDER_X, y1: 135, x2: DIVIDER_X, y2: 508, bounce: 0.65, kind: 'wall' },
    // Right outer wall (shooter lane)
    { x1: WALL_RIGHT, y1: 140, x2: WALL_RIGHT, y2: 508, bounce: 0.65, kind: 'wall' },
    // Bottom floor of shooter lane
    { x1: DIVIDER_X, y1: 508, x2: WALL_RIGHT, y2: 508, bounce: 0.35, kind: 'wall' },
    // Upper rollover lane dividers (茶 · 香 · 樓)
    { x1: 112, y1: 66, x2: 112, y2: 106, bounce: 0.72, kind: 'pin' },
    { x1: 152, y1: 66, x2: 152, y2: 106, bounce: 0.72, kind: 'pin' },
    { x1: 192, y1: 66, x2: 192, y2: 106, bounce: 0.72, kind: 'pin' },
    { x1: 232, y1: 66, x2: 232, y2: 106, bounce: 0.72, kind: 'pin' },
    // Lower angled inlane guides feeding smoothly onto flippers
    { x1: WALL_LEFT, y1: 385, x2: 90, y2: 444, bounce: 0.55, kind: 'guide' },
    { x1: DIVIDER_X, y1: 385, x2: 226, y2: 444, bounce: 0.55, kind: 'guide' },
    // Left slingshot triangle (parallel to inlane guide with ~32–34px ball clearance)
    { x1: 44, y1: 316, x2: 86, y2: 398, bounce: 1.05, kick: 340, pts: 80, kind: 'sling', slingIdx: 0 },
    { x1: 44, y1: 316, x2: 44, y2: 368, bounce: 0.65, kind: 'wall' },
    { x1: 44, y1: 368, x2: 86, y2: 398, bounce: 0.65, kind: 'wall' },
    // Right slingshot triangle (exact mirror around x=158)
    { x1: 272, y1: 316, x2: 230, y2: 398, bounce: 1.05, kick: 340, pts: 80, kind: 'sling', slingIdx: 1 },
    { x1: 272, y1: 316, x2: 272, y2: 368, bounce: 0.65, kind: 'wall' },
    { x1: 272, y1: 368, x2: 230, y2: 398, bounce: 0.65, kind: 'wall' }
  ];

  // One-way gate segment (blocks ball from re-entering shooter lane once ball.inPlay = true)
  const ONE_WAY_GATE = { x1: DIVIDER_X, y1: 78, x2: DIVIDER_X, y2: 135, bounce: 0.72 };

  const LANE_DEFS = [
    { x: 132, y: 86, label: '茶', pts: 150 },
    { x: 172, y: 86, label: '香', pts: 150 },
    { x: 212, y: 86, label: '樓', pts: 150 }
  ];

  const BUMPER_DEFS = [
    { x: 102, y: 178, r: 20, pts: 120, color: '#b83227', rim: '#f0ca72', glyph: '燈', artKey: 'bumper_lantern', sfx: 'pop' },
    { x: 218, y: 178, r: 20, pts: 120, color: '#b83227', rim: '#f0ca72', glyph: '燈', artKey: 'bumper_lantern', sfx: 'pop' },
    { x: 160, y: 224, r: 24, pts: 200, color: '#d99728', rim: '#fff4b8', glyph: '鑼', artKey: 'bumper_gong', sfx: 'coin' },
    { x: 160, y: 294, r: 18, pts: 150, color: '#2e6f5e', rim: '#f0ca72', glyph: '壺', artKey: 'bumper_teapot', sfx: 'pop' }
  ];

  const TARGET_DEFS = [
    { x: 24,  y: 205, label: '酒', pts: 180, side: 'left' },
    { x: 24,  y: 250, label: '茶', pts: 180, side: 'left' },
    { x: 292, y: 205, label: '香', pts: 180, side: 'right' },
    { x: 292, y: 250, label: '滿', pts: 180, side: 'right' }
  ];

  let game = null;
  let rafId = null;
  let lastTs = 0;
  let callbacks = {};
  let keyListenersAttached = false;
  let controlsBound = false;

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  function sfx(key) {
    if (window.TeahouseAudio && typeof window.TeahouseAudio.playSfx === 'function') {
      window.TeahouseAudio.playSfx(key);
    }
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  // ── Newspaper Ad Stats & Persistence (100% compatible with state.newspaperAds) ──
  function ensureNewspaperAds() {
    if (!state.newspaperAds || typeof state.newspaperAds !== 'object') {
      state.newspaperAds = { usesByRank: {}, totalAds: 0 };
    }
    if (!state.newspaperAds.usesByRank || typeof state.newspaperAds.usesByRank !== 'object') {
      state.newspaperAds.usesByRank = {};
    }
    state.newspaperAds.totalAds = Math.max(0, Math.floor(Number(state.newspaperAds.totalAds) || 0));
    return state.newspaperAds;
  }

  function getAdStats() {
    const na = ensureNewspaperAds();
    const rankIdx = Math.max(0, RANKS.indexOf(state.restClass));
    const usedThisRank = Math.max(0, Math.min(NEWSPAPER_AD_PER_RANK, Math.floor(Number(na.usesByRank[state.restClass]) || 0)));
    return {
      usedThisRank: usedThisRank,
      maxPerRank: NEWSPAPER_AD_PER_RANK,
      remainingThisRank: Math.max(0, NEWSPAPER_AD_PER_RANK - usedThisRank),
      totalAds: na.totalAds,
      scoreReward: 12 + rankIdx * 2,
      moneyReward: 180 + rankIdx * 60
    };
  }

  function createGameState() {
    return {
      status: 'playing', // 'playing' | 'won' | 'lost'
      score: 0,
      ballsLeft: TOTAL_BALLS,
      comboCount: 0,
      comboTimer: 0,
      bannerText: '',
      bannerTimer: 0,
      stuckTimer: 0,
      rewardScore: 0,
      rewardMoney: 0,
      elapsed: 0,
      ball: {
        x: LANE_X,
        y: PLUNGER_REST_Y,
        vx: 0,
        vy: 0,
        onPlunger: true,
        inPlay: false,
        trail: []
      },
      leftHeld: false,
      rightHeld: false,
      launchHeld: false,
      launchCharge: 0,
      leftFlip: {
        angle: LEFT_PIVOT.rest,
        prevAngle: LEFT_PIVOT.rest,
        omega: 0
      },
      rightFlip: {
        angle: RIGHT_PIVOT.rest,
        prevAngle: RIGHT_PIVOT.rest,
        omega: 0
      },
      lanesLit: [false, false, false],
      laneCooldown: [0, 0, 0],
      bumperHit: [0, 0, 0, 0],
      targetLit: [false, false, false, false],
      targetCooldown: [0, 0, 0, 0],
      slingHit: [0, 0],
      popups: [],
      sparks: []
    };
  }

  function resetBallToPlunger() {
    if (!game) return;
    game.ball.x = LANE_X;
    game.ball.y = PLUNGER_REST_Y;
    game.ball.vx = 0;
    game.ball.vy = 0;
    game.ball.onPlunger = true;
    game.ball.inPlay = false;
    game.ball.trail = [];
    game.launchCharge = 0;
    game.launchHeld = false;
    game.stuckTimer = 0;
  }

  function addScore(pts, x, y, color) {
    if (!game || game.status !== 'playing') return;
    game.score += pts;
    game.popups.push({
      text: '+' + pts,
      x: x,
      y: y,
      vy: -38,
      life: 0.72,
      maxLife: 0.72,
      color: color || '#fff4b8'
    });
    if (game.score >= TARGET_SCORE) {
      finishGame('won');
    }
  }

  function spawnBanner(text) {
    if (!game) return;
    game.bannerText = text;
    game.bannerTimer = 1.6;
  }

  function spawnSparks(x, y, color, count) {
    if (!game) return;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 60 + Math.random() * 140;
      game.sparks.push({
        x: x,
        y: y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 30,
        r: 1.5 + Math.random() * 2.2,
        life: 0.35 + Math.random() * 0.25,
        maxLife: 0.6,
        color: color
      });
    }
  }

  function firePlunger() {
    if (!game || game.status !== 'playing' || !game.ball.onPlunger) return;
    const rawCharge = game.launchCharge;
    const effCharge = rawCharge < 0.18 ? 0.80 : clamp(rawCharge, 0.25, 1);
    const vy = -(720 + effCharge * 240) + (Math.random() - 0.5) * 18;
    game.ball.onPlunger = false;
    game.ball.vx = 0;
    game.ball.vy = vy;
    game.launchCharge = 0;
    game.launchHeld = false;
    game.stuckTimer = 0;
    sfx('rush');
    spawnSparks(LANE_X, PLUNGER_REST_Y + 6, '#f0ca72', 8);
  }

  // ── Collision Helpers ──
  function clampBallSpeed() {
    const b = game.ball;
    const spd = Math.hypot(b.vx, b.vy);
    if (spd > MAX_SPEED) {
      const s = MAX_SPEED / spd;
      b.vx *= s;
      b.vy *= s;
    }
  }

  function resolveSegment(x1, y1, x2, y2, bounce, kickSpeed) {
    const b = game.ball;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq <= 0.0001) return false;
    const t = clamp(((b.x - x1) * dx + (b.y - y1) * dy) / lenSq, 0, 1);
    const cx = x1 + t * dx;
    const cy = y1 + t * dy;
    let nx = b.x - cx;
    let ny = b.y - cy;
    const dist = Math.hypot(nx, ny);
    if (dist >= BALL_R) return false;

    if (dist < 0.0001) {
      const invLen = 1 / Math.sqrt(lenSq);
      nx = -dy * invLen;
      ny = dx * invLen;
    } else {
      nx /= dist;
      ny /= dist;
    }
    // Push ball outside segment
    b.x = cx + nx * (BALL_R + 0.05);
    b.y = cy + ny * (BALL_R + 0.05);

    const vn = b.vx * nx + b.vy * ny;
    if (vn < 0) {
      b.vx -= (1 + bounce) * vn * nx;
      b.vy -= (1 + bounce) * vn * ny;
      if (kickSpeed) {
        const curOut = b.vx * nx + b.vy * ny;
        if (curOut < kickSpeed) {
          b.vx += (kickSpeed - curOut) * nx;
          b.vy += (kickSpeed - curOut) * ny;
        }
      }
      clampBallSpeed();
      return true;
    }
    return false;
  }

  function resolveFlipper(pivot, flip) {
    const b = game.ball;
    const cosA = Math.cos(flip.angle);
    const sinA = Math.sin(flip.angle);
    const x1 = pivot.x;
    const y1 = pivot.y;
    const x2 = x1 + cosA * FLIPPER_LEN;
    const y2 = y1 + sinA * FLIPPER_LEN;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    const t = clamp(((b.x - x1) * dx + (b.y - y1) * dy) / lenSq, 0, 1);
    const cx = x1 + t * dx;
    const cy = y1 + t * dy;
    const minDist = BALL_R + FLIPPER_R;
    let nx = b.x - cx;
    let ny = b.y - cy;
    const dist = Math.hypot(nx, ny);
    if (dist >= minDist) return;

    if (dist < 0.0001) {
      nx = 0;
      ny = -1;
    } else {
      nx /= dist;
      ny /= dist;
    }
    b.x = cx + nx * (minDist + 0.08);
    b.y = cy + ny * (minDist + 0.08);

    // Flipper contact point velocity from rotation around pivot
    const rx = cx - x1;
    const ry = cy - y1;
    const vpx = -flip.omega * ry;
    const vpy = flip.omega * rx;

    const rvx = b.vx - vpx;
    const rvy = b.vy - vpy;
    const vn = rvx * nx + rvy * ny;
    if (vn < 0) {
      const restitution = Math.abs(flip.omega) > 2 ? 0.85 : 0.45;
      b.vx -= (1 + restitution) * vn * nx;
      b.vy -= (1 + restitution) * vn * ny;
      // Extra crisp upward snap when actively swinging upward
      if (Math.abs(flip.omega) > 2) {
        const distLever = Math.hypot(rx, ry);
        const boost = 140 + distLever * 3.4;
        b.vx += nx * boost * 0.25 + vpx * 0.35;
        b.vy = Math.min(b.vy, -Math.max(360, boost));
        spawnSparks(cx, cy, '#ffe49e', 4);
      }
      clampBallSpeed();
    }
  }

  function resolveArch() {
    const b = game.ball;
    if (b.y > ARCH_CY) return;
    const dx = b.x - ARCH_CX;
    const dy = b.y - ARCH_CY;
    const dist = Math.hypot(dx, dy);
    const maxR = ARCH_R - BALL_R;
    if (dist > maxR && dist > 0.0001) {
      const nx = dx / dist;
      const ny = dy / dist;
      b.x = ARCH_CX + nx * maxR;
      b.y = ARCH_CY + ny * maxR;
      const vn = b.vx * nx + b.vy * ny;
      if (vn > 0) {
        b.vx -= 1.65 * vn * nx;
        b.vy -= 1.65 * vn * ny;
        clampBallSpeed();
      }
    }
  }

  function resolveBumpers() {
    const b = game.ball;
    for (let i = 0; i < BUMPER_DEFS.length; i++) {
      const bmp = BUMPER_DEFS[i];
      const dx = b.x - bmp.x;
      const dy = b.y - bmp.y;
      const minDist = bmp.r + BALL_R;
      const dist = Math.hypot(dx, dy);
      if (dist < minDist) {
        const nx = dist > 0.0001 ? dx / dist : 0;
        const ny = dist > 0.0001 ? dy / dist : -1;
        b.x = bmp.x + nx * (minDist + 0.15);
        b.y = bmp.y + ny * (minDist + 0.15);
        const vn = b.vx * nx + b.vy * ny;
        if (vn < 0) {
          b.vx -= 1.9 * vn * nx;
          b.vy -= 1.9 * vn * ny;
        }
        const curOut = b.vx * nx + b.vy * ny;
        const targetOut = 430 + (bmp.pts >= 200 ? 45 : 0);
        if (curOut < targetOut) {
          b.vx += (targetOut - curOut) * nx;
          b.vy += (targetOut - curOut) * ny;
        }
        clampBallSpeed();
        game.bumperHit[i] = 0.22;
        sfx(bmp.sfx);
        spawnSparks(bmp.x + nx * bmp.r, bmp.y + ny * bmp.r, bmp.rim, 7);
        addScore(bmp.pts, bmp.x, bmp.y - bmp.r - 4, bmp.rim);
        if (!game || game.status !== 'playing') return;
      }
    }
  }

  function checkSensors() {
    const b = game.ball;
    // 3 Upper Rollover Lanes (茶 · 香 · 樓)
    for (let i = 0; i < LANE_DEFS.length; i++) {
      if (game.laneCooldown[i] > 0) continue;
      const ln = LANE_DEFS[i];
      if (Math.hypot(b.x - ln.x, b.y - ln.y) < 16) {
        game.laneCooldown[i] = 0.45;
        game.lanesLit[i] = true;
        sfx('pop');
        addScore(ln.pts, ln.x, ln.y - 10, '#fff4b8');
        if (!game || game.status !== 'playing') return;
        if (game.lanesLit.every(Boolean)) {
          game.lanesLit = [false, false, false];
          sfx('coin');
          spawnBanner('滿堂彩！+600');
          spawnSparks(172, 86, '#fff4b8', 14);
          addScore(600, 172, 108, '#fde68a');
          if (!game || game.status !== 'playing') return;
        }
      }
    }

    // 4 Side Drop Targets (酒 · 茶 · 香 · 滿)
    for (let i = 0; i < TARGET_DEFS.length; i++) {
      if (game.targetCooldown[i] > 0) continue;
      const tg = TARGET_DEFS[i];
      if (Math.abs(b.x - tg.x) < BALL_R + 7 && Math.abs(b.y - tg.y) < BALL_R + 14) {
        game.targetCooldown[i] = 0.35;
        const bounceDir = tg.side === 'left' ? 1 : -1;
        b.vx = bounceDir * Math.max(220, Math.abs(b.vx) * 0.9);
        b.vy -= 40;
        game.targetLit[i] = true;
        sfx('pop');
        spawnSparks(tg.x, tg.y, '#7be0c3', 6);
        addScore(tg.pts, tg.x + bounceDir * 16, tg.y - 8, '#a7f3d0');
        if (!game || game.status !== 'playing') return;
        if (game.targetLit.every(Boolean)) {
          game.targetLit = [false, false, false, false];
          sfx('coin');
          spawnBanner('四喜臨門！+500');
          spawnSparks(160, 224, '#f0ca72', 16);
          addScore(500, 160, 160, '#fde68a');
          if (!game || game.status !== 'playing') return;
        }
      }
    }
  }

  function stepFlippers(subDt) {
    const lf = game.leftFlip;
    lf.prevAngle = lf.angle;
    const lTarget = game.leftHeld ? LEFT_PIVOT.active : LEFT_PIVOT.rest;
    const lDiff = lTarget - lf.angle;
    const lStep = FLIPPER_SPEED * subDt;
    lf.angle = Math.abs(lDiff) <= lStep ? lTarget : lf.angle + Math.sign(lDiff) * lStep;
    lf.omega = subDt > 0 ? (lf.angle - lf.prevAngle) / subDt : 0;

    const rf = game.rightFlip;
    rf.prevAngle = rf.angle;
    const rTarget = game.rightHeld ? RIGHT_PIVOT.active : RIGHT_PIVOT.rest;
    const rDiff = rTarget - rf.angle;
    const rStep = FLIPPER_SPEED * subDt;
    rf.angle = Math.abs(rDiff) <= rStep ? rTarget : rf.angle + Math.sign(rDiff) * rStep;
    rf.omega = subDt > 0 ? (rf.angle - rf.prevAngle) / subDt : 0;
  }

  function updateSimulation(dt) {
    if (!game || game.status !== 'playing') return;
    game.elapsed += dt;

    // Timers
    if (game.bannerTimer > 0) game.bannerTimer = Math.max(0, game.bannerTimer - dt);
    for (let i = 0; i < game.laneCooldown.length; i++) {
      if (game.laneCooldown[i] > 0) game.laneCooldown[i] = Math.max(0, game.laneCooldown[i] - dt);
    }
    for (let i = 0; i < game.targetCooldown.length; i++) {
      if (game.targetCooldown[i] > 0) game.targetCooldown[i] = Math.max(0, game.targetCooldown[i] - dt);
    }
    for (let i = 0; i < game.bumperHit.length; i++) {
      if (game.bumperHit[i] > 0) game.bumperHit[i] = Math.max(0, game.bumperHit[i] - dt);
    }
    for (let i = 0; i < game.slingHit.length; i++) {
      if (game.slingHit[i] > 0) game.slingHit[i] = Math.max(0, game.slingHit[i] - dt);
    }

    // Popups & sparks
    for (let i = game.popups.length - 1; i >= 0; i--) {
      const p = game.popups[i];
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) game.popups.splice(i, 1);
    }
    for (let i = game.sparks.length - 1; i >= 0; i--) {
      const s = game.sparks[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 260 * dt;
      s.life -= dt;
      if (s.life <= 0) game.sparks.splice(i, 1);
    }

    // Plunger charging
    if (game.ball.onPlunger && game.launchHeld) {
      game.launchCharge = Math.min(1, game.launchCharge + dt / 0.85);
    }

    const subDt = dt / SUBSTEPS;
    for (let step = 0; step < SUBSTEPS; step++) {
      stepFlippers(subDt);
      if (game.ball.onPlunger) continue;

      const b = game.ball;
      b.vy += GRAVITY * subDt;
      b.vx *= 0.9992;
      b.vy *= 0.9992;
      clampBallSpeed();

      b.x += b.vx * subDt;
      b.y += b.vy * subDt;

      // Once ball clears the top opening into main field, shut one-way gate
      if (!b.inPlay && b.x < 296) {
        b.inPlay = true;
      }

      resolveArch();
      if (b.inPlay) {
        resolveSegment(ONE_WAY_GATE.x1, ONE_WAY_GATE.y1, ONE_WAY_GATE.x2, ONE_WAY_GATE.y2, ONE_WAY_GATE.bounce, 0);
      }

      for (let i = 0; i < STATIC_SEGMENTS.length; i++) {
        const seg = STATIC_SEGMENTS[i];
        const hit = resolveSegment(seg.x1, seg.y1, seg.x2, seg.y2, seg.bounce, seg.kick || 0);
        if (hit && seg.kind === 'sling') {
          game.slingHit[seg.slingIdx] = 0.18;
          sfx('pop');
          const midX = (seg.x1 + seg.x2) * 0.5;
          const midY = (seg.y1 + seg.y2) * 0.5;
          spawnSparks(midX, midY, '#f0ca72', 5);
          addScore(seg.pts, midX, midY - 12, '#fde68a');
          if (!game || game.status !== 'playing') return;
        }
      }

      // Re-dock cleanly onto the plunger if a weak shot falls back down the shooter lane
      if (!b.inPlay && !b.onPlunger && b.x > DIVIDER_X && b.y >= PLUNGER_REST_Y && b.vy >= 0) {
        b.x = LANE_X;
        b.y = PLUNGER_REST_Y;
        b.vx = 0;
        b.vy = 0;
        b.onPlunger = true;
        b.trail = [];
        game.launchCharge = 0;
        game.launchHeld = false;
        game.stuckTimer = 0;
        sfx('click');
        break;
      }

      resolveFlipper(LEFT_PIVOT, game.leftFlip);
      resolveFlipper(RIGHT_PIVOT, game.rightFlip);
      resolveBumpers();
      if (!game || game.status !== 'playing') return;
      checkSensors();
      if (!game || game.status !== 'playing') return;
    }

    // Comet trail
    if (!game.ball.onPlunger) {
      game.ball.trail.unshift({ x: game.ball.x, y: game.ball.y });
      if (game.ball.trail.length > 8) game.ball.trail.pop();
    }

    // Anti-stuck failsafe
    if (!game.ball.onPlunger) {
      const spd = Math.hypot(game.ball.vx, game.ball.vy);
      if (game.ball.inPlay) {
        if (spd < 28) {
          game.stuckTimer += dt;
          if (game.stuckTimer > 1.2) {
            game.ball.vy = Math.min(game.ball.vy, -260);
            game.ball.vx += (158 - game.ball.x) * 1.4 + (Math.random() - 0.5) * 80;
            game.stuckTimer = 0;
          }
        } else {
          game.stuckTimer = 0;
        }
      } else if (game.ball.x > DIVIDER_X && spd < 28) {
        game.stuckTimer += dt;
        if (game.stuckTimer > 0.8) {
          resetBallToPlunger();
          sfx('click');
        }
      } else {
        game.stuckTimer = 0;
      }
    }

    // Drain check
    if (game.ball.y > H + 12) {
      sfx('knock');
      game.ballsLeft -= 1;
      if (game.ballsLeft <= 0) {
        finishGame('lost');
      } else {
        spawnBanner('玉珠落槽！剩餘 ' + game.ballsLeft + ' 顆');
        resetBallToPlunger();
      }
    }
  }

  function finishGame(outcome) {
    if (!game || game.status !== 'playing') return;
    game.status = outcome;
    stopLoop();
    detachKeyListeners();

    sfx(outcome === 'won' ? 'success' : 'error');

    if (outcome === 'won') {
      const na = ensureNewspaperAds();
      const adStats = getAdStats();
      na.usesByRank[state.restClass] = Math.min(NEWSPAPER_AD_PER_RANK, adStats.usedThisRank + 1);
      na.totalAds += 1;

      const cap = CLASS_SCORE_CAP[state.restClass] || 100;
      const prevScore = state.score;
      state.score = Math.min(cap, state.score + adStats.scoreReward);
      const actualScoreGain = state.score - prevScore;
      state.money += adStats.moneyReward;
      state.monthlyRevenue = (Number(state.monthlyRevenue) || 0) + adStats.moneyReward;

      game.rewardScore = actualScoreGain;
      game.rewardMoney = adStats.moneyReward;

      addLog('報紙頭版招貼刊登成功（古風彈珠台通關）！評分 +' + adStats.scoreReward + '，銅錢 +' + formatNum(adStats.moneyReward) + ' 文（' + formatRestRankLabel(state.restClass) + '已登 ' + na.usesByRank[state.restClass] + '/' + NEWSPAPER_AD_PER_RANK + ' 次）。');
      if (typeof callbacks.onUpdate === 'function') callbacks.onUpdate();
    }
    renderModal();
    renderCanvas();
  }

  // ── Canvas Rendering ──
  function renderCanvas() {
    if (!game) return;
    const canvas = document.getElementById('pinball-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const A = window.TeahouseAssets;

    // Deep mahogany lacquer backdrop
    const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
    bgGrad.addColorStop(0, '#241009');
    bgGrad.addColorStop(0.55, '#34190f');
    bgGrad.addColorStop(1, '#190b06');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Clipped playfield surface (inlaid mahogany board art + vignette or fallback lattice)
    ctx.save();
    ctx.beginPath();
    ctx.arc(ARCH_CX, ARCH_CY, ARCH_R, Math.PI, Math.PI * 2);
    ctx.lineTo(WALL_RIGHT, H - 10);
    ctx.lineTo(WALL_LEFT, H - 10);
    ctx.closePath();
    ctx.clip();

    const boardImg = (A && typeof A.getLoadedImage === 'function' && typeof A.getMinigameArt === 'function')
      ? A.getLoadedImage(A.getMinigameArt('pinball_board'))
      : null;

    if (boardImg) {
      ctx.save();
      ctx.globalAlpha = 0.84;
      ctx.drawImage(boardImg, 0, 0, W, H);
      ctx.restore();

      // Subtle moody inner vignette so bright gold ball & bumpers pop cleanly
      const vig = ctx.createRadialGradient(160, 236, 60, 160, 260, 290);
      vig.addColorStop(0, 'rgba(20, 8, 4, 0)');
      vig.addColorStop(1, 'rgba(14, 5, 2, 0.42)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, W, H);
    } else {
      ctx.strokeStyle = 'rgba(217, 167, 74, 0.08)';
      ctx.lineWidth = 1;
      for (let y = 0; y < H; y += 36) {
        for (let x = 0; x < W; x += 36) {
          ctx.beginPath();
          ctx.moveTo(x + 18, y);
          ctx.lineTo(x + 36, y + 18);
          ctx.lineTo(x + 18, y + 36);
          ctx.lineTo(x, y + 18);
          ctx.closePath();
          ctx.stroke();
        }
      }
    }

    // Center decorative medallion ring guiding eye to main gong bumper
    ctx.strokeStyle = 'rgba(240, 202, 114, 0.16)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(160, 224, 62, 0, Math.PI * 2);
    ctx.stroke();

    // Shooter lane recessed track
    ctx.fillStyle = 'rgba(14, 6, 3, 0.62)';
    ctx.fillRect(DIVIDER_X, 135, WALL_RIGHT - DIVIDER_X, H - 145);

    // Drain danger glow at bottom center
    const drainGrad = ctx.createRadialGradient(158, H, 6, 158, H, 88);
    drainGrad.addColorStop(0, 'rgba(184, 50, 39, 0.38)');
    drainGrad.addColorStop(1, 'rgba(184, 50, 39, 0)');
    ctx.fillStyle = drainGrad;
    ctx.fillRect(68, H - 80, 180, 80);
    ctx.restore();

    // Beveled walnut & brushed antique-gold outer dome arch
    ctx.strokeStyle = '#1b0b05';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(ARCH_CX, ARCH_CY, ARCH_R, Math.PI, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#c99136';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.arc(ARCH_CX, ARCH_CY, ARCH_R, Math.PI, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#f6d98c';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(ARCH_CX, ARCH_CY, ARCH_R - 1, Math.PI, Math.PI * 2);
    ctx.stroke();

    // Carved crimson-lacquer slingshot pads (drawn before rail trims)
    [
      { pts: [[44, 316], [86, 398], [44, 368]], hit: game.slingHit[0] > 0 },
      { pts: [[272, 316], [230, 398], [272, 368]], hit: game.slingHit[1] > 0 }
    ].forEach(function (sl) {
      const grad = ctx.createLinearGradient(sl.pts[0][0], sl.pts[0][1], sl.pts[1][0], sl.pts[1][1]);
      if (sl.hit) {
        grad.addColorStop(0, '#e3533d');
        grad.addColorStop(1, '#a8261c');
      } else {
        grad.addColorStop(0, '#7c231a');
        grad.addColorStop(1, '#44140d');
      }
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(sl.pts[0][0], sl.pts[0][1]);
      ctx.lineTo(sl.pts[1][0], sl.pts[1][1]);
      ctx.lineTo(sl.pts[2][0], sl.pts[2][1]);
      ctx.closePath();
      ctx.fill();
    });

    // Beveled metallic rails & pins
    STATIC_SEGMENTS.forEach(function (seg) {
      ctx.lineCap = 'round';
      // Dark bronze under-bevel
      ctx.strokeStyle = 'rgba(20, 8, 4, 0.78)';
      ctx.lineWidth = (seg.kind === 'sling' ? 7 : 6);
      ctx.beginPath();
      ctx.moveTo(seg.x1, seg.y1);
      ctx.lineTo(seg.x2, seg.y2);
      ctx.stroke();

      if (seg.kind === 'sling') {
        const hit = game.slingHit[seg.slingIdx] > 0;
        ctx.strokeStyle = hit ? '#fff7cc' : '#f0ca72';
        ctx.lineWidth = hit ? 5 : 3.6;
      } else if (seg.kind === 'pin') {
        ctx.strokeStyle = '#d9a74a';
        ctx.lineWidth = 4;
      } else {
        ctx.strokeStyle = seg.kind === 'guide' ? '#e5be68' : '#c8923a';
        ctx.lineWidth = 3.2;
      }
      ctx.beginPath();
      ctx.moveTo(seg.x1, seg.y1);
      ctx.lineTo(seg.x2, seg.y2);
      ctx.stroke();

      // Thin specular gold highlight on guides & pins
      if (seg.kind === 'guide' || seg.kind === 'pin') {
        ctx.strokeStyle = 'rgba(255, 245, 200, 0.55)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(seg.x1, seg.y1);
        ctx.lineTo(seg.x2, seg.y2);
        ctx.stroke();
      }
    });

    // Domed brass pin caps on upper rollover lane dividers & guide posts
    [
      [112, 66], [112, 106], [152, 66], [152, 106],
      [192, 66], [192, 106], [232, 66], [232, 106],
      [44, 316], [86, 398], [44, 368],
      [272, 316], [230, 398], [272, 368],
      [WALL_LEFT, 385], [DIVIDER_X, 385], [DIVIDER_X, 135]
    ].forEach(function (pt) {
      ctx.fillStyle = '#3b1c10';
      ctx.beginPath();
      ctx.arc(pt[0], pt[1], 4.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f0ca72';
      ctx.beginPath();
      ctx.arc(pt[0], pt[1], 3.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fffce6';
      ctx.beginPath();
      ctx.arc(pt[0] - 1, pt[1] - 1, 1.1, 0, Math.PI * 2);
      ctx.fill();
    });

    // One-way gate visual indicator
    ctx.strokeStyle = game.ball.inPlay ? 'rgba(240, 202, 114, 0.78)' : 'rgba(240, 202, 114, 0.28)';
    ctx.lineWidth = 2;
    ctx.setLineDash(game.ball.inPlay ? [] : [4, 4]);
    ctx.beginPath();
    ctx.moveTo(ONE_WAY_GATE.x1, ONE_WAY_GATE.y1);
    ctx.lineTo(ONE_WAY_GATE.x2, ONE_WAY_GATE.y2);
    ctx.stroke();
    ctx.setLineDash([]);

    // 3 Upper Rollover Lanes (茶 · 香 · 樓)
    for (let i = 0; i < LANE_DEFS.length; i++) {
      const ln = LANE_DEFS[i];
      const lit = game.lanesLit[i];
      if (lit) {
        const lg = ctx.createRadialGradient(ln.x, ln.y, 2, ln.x, ln.y, 18);
        lg.addColorStop(0, 'rgba(255, 240, 166, 0.55)');
        lg.addColorStop(1, 'rgba(255, 200, 90, 0)');
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.arc(ln.x, ln.y, 18, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = lit ? '#f0ca72' : 'rgba(34, 15, 8, 0.88)';
      ctx.strokeStyle = lit ? '#fff8d6' : '#9c6c39';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(ln.x, ln.y, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = lit ? '#3b1c10' : '#e6bc68';
      ctx.font = '900 11px "Noto Serif TC", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(ln.label, ln.x, ln.y + 0.5);
    }

    // 4 Side Drop Targets (酒 · 茶 · 香 · 滿)
    for (let i = 0; i < TARGET_DEFS.length; i++) {
      const tg = TARGET_DEFS[i];
      const lit = game.targetLit[i];
      ctx.fillStyle = lit ? '#2e6f5e' : '#35190f';
      ctx.strokeStyle = lit ? '#a7f3d0' : '#d9a74a';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(tg.x - 9, tg.y - 14, 18, 28, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = lit ? '#fff' : '#f0ca72';
      ctx.font = '900 11px "Noto Serif TC", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(tg.label, tg.x, tg.y + 0.5);
    }

    // 4 Pop Bumpers (upgraded circular painted sprites + hit flash + crisp calligraphy glyph)
    for (let i = 0; i < BUMPER_DEFS.length; i++) {
      const bmp = BUMPER_DEFS[i];
      const hitAmt = game.bumperHit[i] / 0.22;
      const r = bmp.r + hitAmt * 4.5;

      // Ambient contact shadow
      ctx.fillStyle = 'rgba(12, 4, 2, 0.50)';
      ctx.beginPath();
      ctx.arc(bmp.x, bmp.y + 3.5, r + 2, 0, Math.PI * 2);
      ctx.fill();

      if (hitAmt > 0) {
        const glow = ctx.createRadialGradient(bmp.x, bmp.y, bmp.r * 0.4, bmp.x, bmp.y, bmp.r + 20);
        glow.addColorStop(0, 'rgba(255, 240, 166, ' + (0.72 * hitAmt).toFixed(2) + ')');
        glow.addColorStop(1, 'rgba(255, 200, 90, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(bmp.x, bmp.y, bmp.r + 20, 0, Math.PI * 2);
        ctx.fill();
      }

      const bmpImg = (A && typeof A.getLoadedImage === 'function' && typeof A.getMinigameArt === 'function' && bmp.artKey)
        ? A.getLoadedImage(A.getMinigameArt(bmp.artKey))
        : null;

      if (bmpImg) {
        const diam = r * 2.28;
        ctx.drawImage(bmpImg, bmp.x - diam / 2, bmp.y - diam / 2, diam, diam);
        if (hitAmt > 0) {
          ctx.strokeStyle = 'rgba(255, 248, 200, ' + (0.85 * hitAmt).toFixed(2) + ')';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(bmp.x, bmp.y, r + 1, 0, Math.PI * 2);
          ctx.stroke();
        }
        // Subtle center medallion backing so glyph stays razor-sharp
        ctx.fillStyle = hitAmt > 0 ? 'rgba(255, 244, 184, 0.82)' : 'rgba(26, 11, 6, 0.56)';
        ctx.beginPath();
        ctx.arc(bmp.x, bmp.y, bmp.r * 0.46, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = hitAmt > 0 ? '#fff4b8' : bmp.color;
        ctx.strokeStyle = bmp.rim;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(bmp.x, bmp.y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = 'rgba(26, 12, 6, 0.45)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(bmp.x, bmp.y, r - 4, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.font = '900 ' + (bmp.r >= 22 ? 14 : 12) + 'px "Noto Serif TC", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = hitAmt > 0 ? '#3b1c10' : '#fff8e1';
      ctx.fillText(bmp.glyph, bmp.x, bmp.y + 0.5);
    }

    // Machined brass plunger spring & grooved head
    const comp = game.launchCharge * 22;
    const plungerTop = PLUNGER_REST_Y + BALL_R + 1 + comp;
    ctx.strokeStyle = '#3b1c10';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    const coils = 5;
    for (let i = 0; i <= coils; i++) {
      const py = plungerTop + ((506 - plungerTop) * i) / coils;
      const px = i % 2 === 0 ? LANE_X - 5 : LANE_X + 5;
      if (i === 0) ctx.moveTo(LANE_X, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    ctx.strokeStyle = game.launchCharge > 0.7 ? '#fbbf24' : '#d9a74a';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    const plGrad = ctx.createLinearGradient(LANE_X - 7, plungerTop - 5, LANE_X + 7, plungerTop + 3);
    plGrad.addColorStop(0, '#fff3bf');
    plGrad.addColorStop(0.5, '#d9a74a');
    plGrad.addColorStop(1, '#8c5a1a');
    ctx.fillStyle = plGrad;
    ctx.strokeStyle = '#2b130a';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(LANE_X - 7.5, plungerTop - 4.5, 15, 7.5, 2.5);
    ctx.fill();
    ctx.stroke();

    // Tapered carved brass-and-crimson flippers
    [
      { p: LEFT_PIVOT, f: game.leftFlip },
      { p: RIGHT_PIVOT, f: game.rightFlip }
    ].forEach(function (item) {
      ctx.save();
      ctx.translate(item.p.x, item.p.y);
      ctx.rotate(item.f.angle);

      const r0 = 8;
      const r1 = 5;
      const L = FLIPPER_LEN;

      // Drop shadow
      ctx.fillStyle = 'rgba(12, 4, 2, 0.45)';
      ctx.beginPath();
      ctx.arc(0, 3, r0, Math.PI * 0.5, Math.PI * 1.5);
      ctx.arc(L, 3, r1, -Math.PI * 0.5, Math.PI * 0.5);
      ctx.closePath();
      ctx.fill();

      // Tapered brass body
      const flGrad = ctx.createLinearGradient(0, -r0, 0, r0);
      flGrad.addColorStop(0, '#fff2bc');
      flGrad.addColorStop(0.45, '#e2b554');
      flGrad.addColorStop(1, '#9c6821');
      ctx.fillStyle = flGrad;
      ctx.strokeStyle = '#24110a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, r0, Math.PI * 0.5, Math.PI * 1.5);
      ctx.arc(L, 0, r1, -Math.PI * 0.5, Math.PI * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Crimson lacquer spine inlay
      ctx.strokeStyle = '#a82920';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(10, 0);
      ctx.lineTo(L - 5, 0);
      ctx.stroke();

      // Domed brass & crimson pivot rivet
      ctx.fillStyle = '#3b1c10';
      ctx.beginPath();
      ctx.arc(0, 0, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#b83227';
      ctx.beginPath();
      ctx.arc(0, 0, 3.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f6d98c';
      ctx.beginPath();
      ctx.arc(-1, -1, 1.3, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    });

    // Golden comet trail
    for (let i = 0; i < game.ball.trail.length; i++) {
      const t = game.ball.trail[i];
      const alpha = (1 - i / game.ball.trail.length) * 0.34;
      const r = BALL_R * (1 - i * 0.08);
      ctx.fillStyle = 'rgba(255, 228, 158, ' + alpha.toFixed(3) + ')';
      ctx.beginPath();
      ctx.arc(t.x, t.y, Math.max(2, r), 0, Math.PI * 2);
      ctx.fill();
    }

    // Jade-gold pinball (玉珠) with soft contact drop shadow
    const b = game.ball;
    ctx.fillStyle = 'rgba(12, 4, 2, 0.48)';
    ctx.beginPath();
    ctx.arc(b.x + 2, b.y + 3.5, BALL_R, 0, Math.PI * 2);
    ctx.fill();

    const ballGrad = ctx.createRadialGradient(b.x - 3, b.y - 3, 1.5, b.x, b.y, BALL_R);
    ballGrad.addColorStop(0, '#ffffff');
    ballGrad.addColorStop(0.4, '#fef08a');
    ballGrad.addColorStop(1, '#b45309');
    ctx.fillStyle = ballGrad;
    ctx.strokeStyle = '#3b1c10';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(b.x, b.y, BALL_R, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Subtle glass-cover diagonal sheen across upper cabinet
    ctx.save();
    ctx.beginPath();
    ctx.arc(ARCH_CX, ARCH_CY, ARCH_R - 2, Math.PI, Math.PI * 2);
    ctx.lineTo(WALL_RIGHT - 2, H - 12);
    ctx.lineTo(WALL_LEFT + 2, H - 12);
    ctx.closePath();
    ctx.clip();
    ctx.fillStyle = 'rgba(255, 248, 224, 0.045)';
    ctx.beginPath();
    ctx.moveTo(0, 88);
    ctx.lineTo(240, 0);
    ctx.lineTo(310, 0);
    ctx.lineTo(0, 148);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Sparks
    for (let i = 0; i < game.sparks.length; i++) {
      const s = game.sparks[i];
      ctx.globalAlpha = Math.max(0, s.life / s.maxLife);
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Score popups
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < game.popups.length; i++) {
      const p = game.popups[i];
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.font = '900 12px "Noto Serif TC", sans-serif';
      ctx.fillStyle = '#24110a';
      ctx.fillText(p.text, p.x + 1, p.y + 1);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, p.x, p.y);
    }
    ctx.globalAlpha = 1;

    // Hint overlay when ball sits ready on plunger
    if (game.status === 'playing' && b.onPlunger) {
      ctx.fillStyle = 'rgba(26, 12, 6, 0.78)';
      ctx.strokeStyle = '#f0ca72';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(78, 308, 160, 26, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fff4b8';
      ctx.font = 'bold 12px "Noto Serif TC", sans-serif';
      ctx.fillText(game.launchHeld ? ('蓄力中 ' + Math.round(game.launchCharge * 100) + '%') : '按住「發射 / 空白鍵」彈珠', 158, 321);
    }

    // Combo / status banner
    if (game.bannerTimer > 0 && game.bannerText) {
      ctx.globalAlpha = Math.min(1, game.bannerTimer * 1.4);
      ctx.fillStyle = 'rgba(184, 50, 39, 0.92)';
      ctx.strokeStyle = '#fff4b8';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(70, 130, 180, 28, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fff8d6';
      ctx.font = '900 13px "Noto Serif TC", sans-serif';
      ctx.fillText(game.bannerText, 160, 144);
      ctx.globalAlpha = 1;
    }

    ctx.textBaseline = 'alphabetic';
  }

  function updateSidebarStats() {
    if (!game) return;
    const scoreEl = document.getElementById('pinball-score-val');
    if (scoreEl) scoreEl.textContent = formatNum(game.score);
    const barEl = document.getElementById('pinball-progress-fill');
    if (barEl) barEl.style.width = Math.min(100, (game.score / TARGET_SCORE) * 100).toFixed(1) + '%';
    const ballsEl = document.getElementById('pinball-balls-val');
    if (ballsEl) ballsEl.textContent = '●'.repeat(Math.max(0, game.ballsLeft)) || '0';
    const laneEl = document.getElementById('pinball-lanes-val');
    if (laneEl) {
      laneEl.textContent = LANE_DEFS.map(function (ln, idx) {
        return game.lanesLit[idx] ? ('[' + ln.label + ']') : ln.label;
      }).join(' ');
    }
    const launchBtn = document.getElementById('pinball-btn-launch');
    if (launchBtn) {
      launchBtn.classList.toggle('is-ready', Boolean(game.ball.onPlunger && game.status === 'playing'));
    }
  }

  function tick(ts) {
    if (!game || game.status !== 'playing') return;
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.033, Math.max(0, (ts - lastTs) / 1000));
    lastTs = ts;

    updateSimulation(dt);
    updateSidebarStats();
    renderCanvas();

    if (game && game.status === 'playing') {
      rafId = window.requestAnimationFrame(tick);
    }
  }

  function stopLoop() {
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
    lastTs = 0;
  }

  function detachKeyListeners() {
    if (keyListenersAttached) {
      window.removeEventListener('keydown', handleKeydown);
      window.removeEventListener('keyup', handleKeyup);
      keyListenersAttached = false;
    }
  }

  function handleKeydown(e) {
    if (!game || game.status !== 'playing') return;
    const tag = e.target && e.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;

    const k = e.key;
    const code = e.code;
    if (k === 'ArrowLeft' || k === 'a' || k === 'A' || k === 'z' || k === 'Z' || code === 'ShiftLeft') {
      e.preventDefault();
      if (!game.leftHeld) sfx('click');
      game.leftHeld = true;
    } else if (k === 'ArrowRight' || k === 'd' || k === 'D' || k === '/' || code === 'ShiftRight') {
      e.preventDefault();
      if (!game.rightHeld) sfx('click');
      game.rightHeld = true;
    } else if (k === ' ' || k === 'ArrowDown' || k === 's' || k === 'S' || k === 'Enter') {
      e.preventDefault();
      if (game.ball.onPlunger) {
        game.launchHeld = true;
      }
    }
  }

  function handleKeyup(e) {
    if (!game) return;
    const k = e.key;
    const code = e.code;
    if (k === 'ArrowLeft' || k === 'a' || k === 'A' || k === 'z' || k === 'Z' || code === 'ShiftLeft') {
      game.leftHeld = false;
    } else if (k === 'ArrowRight' || k === 'd' || k === 'D' || k === '/' || code === 'ShiftRight') {
      game.rightHeld = false;
    } else if (k === ' ' || k === 'ArrowDown' || k === 's' || k === 'S' || k === 'Enter') {
      if (game.ball.onPlunger && game.launchHeld) {
        firePlunger();
      }
      game.launchHeld = false;
    }
  }

  function bindArcadeControls() {
    if (controlsBound) return;
    const btnL = document.getElementById('pinball-btn-left');
    const btnR = document.getElementById('pinball-btn-right');
    const btnLaunch = document.getElementById('pinball-btn-launch');
    const canvas = document.getElementById('pinball-canvas');
    if (!btnL || !btnR || !btnLaunch || !canvas) return;
    controlsBound = true;

    const bindHold = function (el, onDown, onUp) {
      el.addEventListener('pointerdown', function (e) {
        e.preventDefault();
        if (typeof el.setPointerCapture === 'function') {
          try { el.setPointerCapture(e.pointerId); } catch (err) {}
        }
        onDown();
      });
      ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (evName) {
        el.addEventListener(evName, function () { onUp(); });
      });
    };

    bindHold(btnL, function () {
      if (!game || game.status !== 'playing') return;
      if (!game.leftHeld) sfx('click');
      game.leftHeld = true;
    }, function () {
      if (game) game.leftHeld = false;
    });

    bindHold(btnR, function () {
      if (!game || game.status !== 'playing') return;
      if (!game.rightHeld) sfx('click');
      game.rightHeld = true;
    }, function () {
      if (game) game.rightHeld = false;
    });

    bindHold(btnLaunch, function () {
      if (!game || game.status !== 'playing') return;
      if (game.ball.onPlunger) game.launchHeld = true;
    }, function () {
      if (game && game.ball.onPlunger && game.launchHeld) firePlunger();
      if (game) game.launchHeld = false;
    });

    // Tapping directly on left/right half of canvas works as quick touch flippers (or launches ball)
    canvas.addEventListener('pointerdown', function (e) {
      if (!game || game.status !== 'playing') return;
      if (game.ball.onPlunger) {
        game.launchHeld = true;
        return;
      }
      const rect = canvas.getBoundingClientRect();
      const relX = (e.clientX - rect.left) / Math.max(1, rect.width);
      if (relX < 0.5) {
        if (!game.leftHeld) sfx('click');
        game.leftHeld = true;
      } else {
        if (!game.rightHeld) sfx('click');
        game.rightHeld = true;
      }
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (evName) {
      canvas.addEventListener(evName, function () {
        if (!game) return;
        if (game.ball.onPlunger && game.launchHeld) firePlunger();
        game.leftHeld = false;
        game.rightHeld = false;
        game.launchHeld = false;
      });
    });
  }

  function renderModal() {
    if (!game) return;
    const titleEl = document.getElementById('modal-title');
    const body = document.getElementById('modal-body');
    if (!titleEl || !body) return;

    controlsBound = false;
    const adStats = getAdStats();
    const canRetry = adStats.remainingThisRank > 0;
    const isPlaying = game.status === 'playing';
    const pct = Math.min(100, (game.score / TARGET_SCORE) * 100).toFixed(1);
    titleEl.textContent = '茶樓風雲報 — 古風彈珠台頭版招貼';

    let resultHtml = '';
    if (game.status === 'won') {
      resultHtml =
        '<div class="pinball-result-box win">' +
          '<strong>刊登成功！茶樓頭版招貼轟動全城</strong>' +
          '<div>獲得評分 <b>+' + adStats.scoreReward + '</b>、銅錢 <b>+' + formatNum(game.rewardMoney) + ' 文</b> ｜ 本級剩餘招貼次數：<b>' + adStats.remainingThisRank + ' / ' + adStats.maxPerRank + '</b></div>' +
          '<button type="button" class="btn btn-jade btn-sm" data-action="pinball-back">返回報紙</button>' +
        '</div>';
    } else if (game.status === 'lost') {
      resultHtml =
        '<div class="pinball-result-box lose">' +
          '<strong>招貼宣傳失敗！（得分 ' + formatNum(game.score) + ' / ' + formatNum(TARGET_SCORE) + '，未扣除次數，剩餘 ' + adStats.remainingThisRank + '/' + adStats.maxPerRank + ' 次）</strong>' +
          '<div class="overview-quick-links">' +
            '<button type="button" class="btn btn-sm" data-action="pinball-retry">再試一次</button>' +
            '<button type="button" class="btn btn-wood btn-sm" data-action="pinball-back">返回報紙</button>' +
          '</div>' +
        '</div>';
    }

    const iconHtml = window.TeahouseAssets
      ? window.TeahouseAssets.renderIconHtml({
          src: window.TeahouseAssets.getSystemArt('pinball') || window.TeahouseAssets.getSystemArt('pacman'),
          alt: '',
          fallbackText: '',
          className: 'inline-art-icon md',
          lazy: false
        })
      : '';

    body.innerHTML =
      resultHtml +
      '<div class="pinball-layout">' +
        '<div class="pinball-board-col">' +
          '<div class="pinball-canvas-wrap">' +
            '<canvas id="pinball-canvas" width="' + W + '" height="' + H + '"></canvas>' +
          '</div>' +
          '<div class="pinball-controls">' +
            '<button type="button" class="btn btn-wood pinball-ctrl-btn" id="pinball-btn-left"' + (isPlaying ? '' : ' disabled') + '>◀ 左擋板</button>' +
            '<button type="button" class="btn btn-jade pinball-ctrl-btn pinball-launch-btn' + (game.ball.onPlunger && isPlaying ? ' is-ready' : '') + '" id="pinball-btn-launch"' + (isPlaying ? '' : ' disabled') + '>發射</button>' +
            '<button type="button" class="btn btn-wood pinball-ctrl-btn" id="pinball-btn-right"' + (isPlaying ? '' : ' disabled') + '>右擋板 ▶</button>' +
          '</div>' +
        '</div>' +
        '<div class="pinball-sidebar">' +
          '<div class="tetris-stat-card">' +
            '<div class="tetris-stat-label inline-art-row">' + iconHtml + '頭版招貼目標</div>' +
            '<div style="font-size:12px;font-weight:800;margin-top:3px;">3 顆玉珠內達成 <b>' + formatNum(TARGET_SCORE) + ' 分</b>即可刊登！成功：評分 <b>+' + adStats.scoreReward + '</b>、銅錢 <b>+' + formatNum(adStats.moneyReward) + '</b></div>' +
            '<div style="font-size:11px;color:var(--ink-muted);margin-top:2px;">「' + escapeHtml(formatRestRankLabel(state.restClass)) + '」剩餘：<strong>' + adStats.remainingThisRank + ' / ' + adStats.maxPerRank + ' 次</strong></div>' +
          '</div>' +
          '<div class="tetris-stat-card">' +
            '<div class="tetris-stat-label">得分進度（目標 ' + formatNum(TARGET_SCORE) + '）</div>' +
            '<div style="font-size:20px;font-weight:900;margin-top:2px;"><span id="pinball-score-val">' + formatNum(game.score) + '</span> 分</div>' +
            '<div class="pinball-progress-track"><div class="pinball-progress-fill" id="pinball-progress-fill" style="width:' + pct + '%;"></div></div>' +
          '</div>' +
          '<div class="tetris-stat-card">' +
            '<div class="tetris-stat-label">剩餘玉珠 / 上方燈籠道</div>' +
            '<div style="font-size:16px;font-weight:900;color:var(--gold-dark);margin-top:2px;"><span id="pinball-balls-val">' + ('●'.repeat(Math.max(0, game.ballsLeft)) || '0') + '</span> <span id="pinball-lanes-val" style="font-size:12px;color:var(--jade);margin-left:8px;">茶 香 樓</span></div>' +
          '</div>' +
          '<div class="tetris-stat-card" style="font-size:11.5px;line-height:1.55;color:var(--ink-muted);">' +
            '<strong style="color:var(--wood-dark);">操作與加分</strong><br/>' +
            '• 左/右擋板：<code>←/→</code>、<code>A/D</code>、<code>Z/Shift</code> 或點擊兩側<br/>' +
            '• 蓄力發射：按住 <code>空白鍵</code> / <code>↓</code> / <code>發射</code><br/>' +
            '• 全亮「<b>茶·香·樓</b>」：<b>+600 滿堂彩</b><br/>' +
            '• 全亮「<b>酒·茶·香·滿</b>」：<b>+500 四喜臨門</b>' +
          '</div>' +
          '<div class="overview-quick-links" style="justify-content:center;">' +
            '<button type="button" class="btn btn-wood btn-sm" data-action="pinball-retry"' + (canRetry ? '' : ' disabled title="本階頭版招貼次數已達上限，請晉升茶樓等級"') + '>' + (canRetry ? '重新開局' : '本階已達上限') + '</button>' +
            '<button type="button" class="btn btn-wood btn-sm" data-action="pinball-back">' + (game.status === 'won' ? '返回報紙' : '放棄返回報紙') + '</button>' +
          '</div>' +
        '</div>' +
      '</div>';

    bindArcadeControls();
    renderCanvas();
  }

  function start(options) {
    if (getAdStats().remainingThisRank <= 0) return;
    callbacks = options || {};
    stopLoop();
    detachKeyListeners();
    controlsBound = false;

    game = createGameState();

    if (!keyListenersAttached) {
      window.addEventListener('keydown', handleKeydown);
      window.addEventListener('keyup', handleKeyup);
      keyListenersAttached = true;
    }

    document.getElementById('modal-backdrop').classList.add('active');
    renderModal();
    lastTs = 0;
    rafId = window.requestAnimationFrame(tick);
  }

  function handleAction(action) {
    if (action === 'pinball-retry') {
      if (!game) return;
      start(callbacks);
    } else if (action === 'pinball-back') {
      const cb = callbacks.onBack;
      cleanup();
      if (typeof cb === 'function') cb();
    } else if (action === 'pinball-launch') {
      if (game && game.status === 'playing' && game.ball.onPlunger) {
        firePlunger();
      }
    }
  }

  function isActive() {
    return Boolean(game);
  }

  function cleanup() {
    stopLoop();
    detachKeyListeners();
    controlsBound = false;
    game = null;
  }

  window.TeahousePinball = {
    start: start,
    handleAction: handleAction,
    isActive: isActive,
    cleanup: cleanup,
    getAdStats: getAdStats
  };
})();
