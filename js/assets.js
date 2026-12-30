(function () {
  'use strict';

  const ROSTER = window.TeahouseRoster || {};
  const WATER_MARGIN_ALL = Array.isArray(ROSTER.WATER_MARGIN_ALL) ? ROSTER.WATER_MARGIN_ALL : [];
  const RED_CHAMBER_ALL = Array.isArray(ROSTER.RED_CHAMBER_ALL) ? ROSTER.RED_CHAMBER_ALL : [];

  function escapeHtml(str) {
    return String(str == null ? '' : str).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  function pad3(n) {
    const num = Math.max(1, Math.floor(Number(n) || 1));
    return num < 10 ? '00' + num : (num < 100 ? '0' + num : String(num));
  }

  const CHEF_AVATAR_BY_NAME = {};
  const WAITER_AVATAR_BY_NAME = {};
  const ALL_AVATAR_BY_NAME = {};

  WATER_MARGIN_ALL.forEach(function (c, idx) {
    if (!c || !c.name) return;
    const path = './assets/avatars/water_margin/wm_' + pad3(c.order || (idx + 1)) + '.png';
    CHEF_AVATAR_BY_NAME[c.name] = path;
    ALL_AVATAR_BY_NAME[c.name] = path;
  });

  RED_CHAMBER_ALL.forEach(function (w, idx) {
    if (!w || !w.name) return;
    const path = './assets/avatars/red_chamber/rc_' + pad3(w.order || (idx + 1)) + '.png';
    WAITER_AVATAR_BY_NAME[w.name] = path;
    if (!ALL_AVATAR_BY_NAME[w.name]) ALL_AVATAR_BY_NAME[w.name] = path;
  });

  const PATRON_AVATAR_BY_TITLE = {
    '文人墨客': './assets/patrons/patron_1.png',
    '行商掌櫃': './assets/patrons/patron_2.png',
    '江湖俠客': './assets/patrons/patron_3.png',
    '大家閨秀': './assets/patrons/patron_4.png',
    '富家公子': './assets/patrons/patron_5.png',
    '說書先生': './assets/patrons/patron_6.png',
    '茶客老翁': './assets/patrons/patron_7.png',
    '女俠': './assets/patrons/patron_8.png',
    '美食評論家': './assets/patrons/vip_critic.png',
    '京城挑嘴貴公子': './assets/patrons/vip_noble.png',
    '御廚世家千金': './assets/patrons/vip_heiress.png'
  };

  const SCENES = {
    start_hero: './assets/scenes/start_hero.png',
    battle_arena: './assets/scenes/battle_arena.png',
    festival_banner: './assets/scenes/festival_banner.png',
    bank: './assets/scenes/bank.png',
    casino: './assets/scenes/casino.png',
    farmland: './assets/scenes/farmland.png',
    fishpool: './assets/scenes/fishpool.png',
    newspaper: './assets/scenes/newspaper.png',
    courtyard_tile: './assets/scenes/courtyard_tile.png'
  };

  const MAP_CARDS = {
    fish: './assets/map/south_pier.png',
    pig: './assets/map/stone_market.png',
    cow: './assets/map/border_cattle.png',
    plant: './assets/map/herb_garden.png',
    spice: './assets/map/spice_bazaar.png',
    casino: './assets/map/jade_casino.png',
    bank: './assets/map/capital_bank.png',
    yamen: './assets/map/kowloon_yamen.png',
    guild: './assets/map/guild_hall.png',
    festival: './assets/map/red_pavilion.png'
  };

  function getStaffAvatar(staffOrName, roleHint) {
    if (!staffOrName) return null;
    let role = roleHint || '';
    const keys = [];
    if (typeof staffOrName === 'string') {
      keys.push(staffOrName);
    } else if (typeof staffOrName === 'object') {
      if (staffOrName.profileKey) keys.push(staffOrName.profileKey);
      if (staffOrName.name && staffOrName.name !== staffOrName.profileKey) keys.push(staffOrName.name);
      if (!role) {
        if (staffOrName.role === 'chef' || staffOrName.role === 'waiter') {
          role = staffOrName.role;
        } else if (staffOrName._isChef === true) {
          role = 'chef';
        } else if (staffOrName._isChef === false) {
          role = 'waiter';
        }
      }
    }
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      if (role === 'chef' && CHEF_AVATAR_BY_NAME[k]) return CHEF_AVATAR_BY_NAME[k];
      if (role === 'waiter' && WAITER_AVATAR_BY_NAME[k]) return WAITER_AVATAR_BY_NAME[k];
      if (ALL_AVATAR_BY_NAME[k]) return ALL_AVATAR_BY_NAME[k];
    }
    return null;
  }

  function getPatronAvatar(patronOrTitle) {
    if (!patronOrTitle) return null;
    const title = typeof patronOrTitle === 'string' ? patronOrTitle : (patronOrTitle.title || '');
    return PATRON_AVATAR_BY_TITLE[title] || null;
  }

  function getSceneArt(key) {
    return SCENES[key] || null;
  }

  function getMapCardArt(key) {
    return MAP_CARDS[key] || null;
  }

  function renderAvatarHtml(opts) {
    const o = opts || {};
    const cls = escapeHtml(o.className || 'staff-avatar');
    const alt = escapeHtml(o.alt || '');
    const fb = escapeHtml(o.fallbackText || '？');
    const extraAttrs = o.attrs ? (' ' + o.attrs) : '';
    if (!o.src) {
      return '<span class="' + cls + '"' + extraAttrs + '>' + fb + '</span>';
    }
    const loading = o.lazy ? 'lazy' : 'eager';
    return (
      '<span class="' + cls + ' has-art"' + extraAttrs + '>' +
        '<img class="avatar-art-img" src="' + escapeHtml(o.src) + '" alt="' + alt + '" decoding="async" loading="' + loading + '" onerror="this.style.display=\'none\';if(this.nextElementSibling)this.nextElementSibling.hidden=false;" />' +
        '<span class="avatar-fallback" hidden>' + fb + '</span>' +
      '</span>'
    );
  }

  function renderSceneBannerHtml(sceneKey, title, subtitle, extraClass) {
    const src = getSceneArt(sceneKey);
    if (!src) return '';
    const hasCaption = Boolean(title || subtitle);
    const cls = 'scene-banner' + (extraClass ? (' ' + escapeHtml(extraClass)) : '');
    return (
      '<div class="' + cls + '">' +
        '<img class="scene-banner-img" src="' + escapeHtml(src) + '" alt="' + escapeHtml(title || sceneKey) + '" decoding="async" loading="lazy" onerror="this.parentElement.style.display=\'none\'" />' +
        (hasCaption
          ? '<div class="scene-banner-scrim"></div>' +
            '<div class="scene-banner-caption">' +
              (title ? '<strong>' + escapeHtml(title) + '</strong>' : '') +
              (subtitle ? '<span>' + escapeHtml(subtitle) + '</span>' : '') +
            '</div>'
          : '') +
      '</div>'
    );
  }

  function renderMapCardArtHtml(mapKey, alt) {
    const src = getMapCardArt(mapKey);
    if (!src) return '';
    return (
      '<div class="district-art-banner">' +
        '<img class="district-art-img" src="' + escapeHtml(src) + '" alt="' + escapeHtml(alt || mapKey) + '" decoding="async" loading="lazy" onerror="this.parentElement.style.display=\'none\'" />' +
      '</div>'
    );
  }

  window.TeahouseAssets = {
    CHEF_AVATAR_BY_NAME: CHEF_AVATAR_BY_NAME,
    WAITER_AVATAR_BY_NAME: WAITER_AVATAR_BY_NAME,
    PATRON_AVATAR_BY_TITLE: PATRON_AVATAR_BY_TITLE,
    SCENES: SCENES,
    MAP_CARDS: MAP_CARDS,
    getStaffAvatar: getStaffAvatar,
    getPatronAvatar: getPatronAvatar,
    getSceneArt: getSceneArt,
    getMapCardArt: getMapCardArt,
    renderAvatarHtml: renderAvatarHtml,
    renderSceneBannerHtml: renderSceneBannerHtml,
    renderMapCardArtHtml: renderMapCardArtHtml
  };
})();
