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
    '京城老饕': './assets/patrons/vip_critic.png',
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
    courtyard_tile: './assets/scenes/courtyard_tile.png',
    interior_main_hall: './assets/interior/interior_main_hall.png',
    interior_restroom_lounge: './assets/interior/interior_restroom_lounge.png',
    interior_entrance_foyer: './assets/interior/interior_entrance_foyer.png',
    interior_mezzanine: './assets/interior/interior_mezzanine.png',
    interior_vip_box: './assets/interior/interior_vip_box.png',
    interior_front_counter: './assets/interior/interior_front_counter.png',
    kitchen_main_scene: './assets/kitchen/kitchen_main_scene.png',
    kitchen_pantry_cellar: './assets/kitchen/kitchen_pantry_cellar.png',
    kitchen_station_wok: './assets/kitchen/kitchen_station_wok.png',
    kitchen_station_prep: './assets/kitchen/kitchen_station_prep.png',
    kitchen_station_sauce: './assets/kitchen/kitchen_station_sauce.png',
    kitchen_station_pass: './assets/kitchen/kitchen_station_pass.png',
    yamen: './assets/map/kowloon_yamen.png',
    guild: './assets/map/guild_hall.png'
  };

  const STATIONS = {
    kitchen: {
      wok: './assets/kitchen/kitchen_station_wok.png',
      prep: './assets/kitchen/kitchen_station_prep.png',
      sauce: './assets/kitchen/kitchen_station_sauce.png',
      pass: './assets/kitchen/kitchen_station_pass.png'
    },
    waiter: {
      greet: './assets/interior/interior_entrance_foyer.png',
      serve: './assets/interior/interior_mezzanine.png',
      tea: './assets/interior/interior_vip_box.png',
      cashier: './assets/interior/interior_front_counter.png'
    }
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

  const BOSSES = {
    fish: './assets/bosses/fish_overlord.png',
    pig: './assets/bosses/market_bully.png',
    cow: './assets/bosses/cattle_king.png',
    plant: './assets/bosses/mushroom_fiend.png',
    spice: './assets/bosses/desert_bandit.png',
    '漁霸黑龍': './assets/bosses/fish_overlord.png',
    '市集惡霸': './assets/bosses/market_bully.png',
    '草原牛王': './assets/bosses/cattle_king.png',
    '山野毒菇怪': './assets/bosses/mushroom_fiend.png',
    '大漠盜賊頭目': './assets/bosses/desert_bandit.png'
  };

  const DISHES = {
    d1: './assets/icons/dishes/d1.png',
    d2: './assets/icons/dishes/d2.png',
    d3: './assets/icons/dishes/d3.png',
    d4: './assets/icons/dishes/d4.png',
    d5: './assets/icons/dishes/d5.png',
    d6: './assets/icons/dishes/d6.png',
    d7: './assets/icons/dishes/d7.png',
    d8: './assets/icons/dishes/d8.png',
    d9: './assets/icons/dishes/d9.png',
    d10: './assets/icons/dishes/d10.png'
  };

  const INGREDIENTS = {
    fish: './assets/icons/ingredients/fish.png',
    pig: './assets/icons/ingredients/pig.png',
    cow: './assets/icons/ingredients/cow.png',
    plant: './assets/icons/ingredients/plant.png',
    spice: './assets/icons/ingredients/spice.png'
  };

  const EQUIPMENT = {
    stove: './assets/icons/equipment/stove.png',
    wok: './assets/icons/equipment/wok.png',
    cleaver: './assets/icons/equipment/knife.png',
    knife: './assets/icons/equipment/knife.png',
    pantry: './assets/icons/equipment/icebox.png',
    icebox: './assets/icons/equipment/icebox.png'
  };

  const DECORATIONS = {
    lantern: './assets/icons/decoration/lantern.png',
    lantern_gilded: './assets/icons/decoration/lantern_gilded.png',
    screen: './assets/icons/decoration/screen.png',
    screen_gilded: './assets/icons/decoration/screen_gilded.png',
    guzheng: './assets/icons/decoration/guzheng.png',
    guzheng_gilded: './assets/icons/decoration/guzheng_gilded.png',
    porcelain: './assets/icons/decoration/porcelain.png',
    porcelain_gilded: './assets/icons/decoration/porcelain_gilded.png',
    plaque: './assets/icons/decoration/dragon_plaque.png',
    dragon_plaque: './assets/icons/decoration/dragon_plaque.png'
  };

  const FISH = {
    silver: './assets/icons/fish/fish_1.png',
    crucian: './assets/icons/fish/fish_2.png',
    bass: './assets/icons/fish/fish_3.png',
    bream: './assets/icons/fish/fish_4.png',
    dragon: './assets/icons/fish/fish_5.png',
    koi: './assets/icons/fish/fish_5.png',
    '1': './assets/icons/fish/fish_1.png',
    '2': './assets/icons/fish/fish_2.png',
    '3': './assets/icons/fish/fish_3.png',
    '4': './assets/icons/fish/fish_4.png',
    '5': './assets/icons/fish/fish_5.png'
  };

  const EVENTS = {
    '食神密探突訪': './assets/icons/events/ev_critic.png',
    '醉漢大鬧茶樓': './assets/icons/events/ev_drunk.png',
    '官府巡檢查驗': './assets/icons/events/ev_inspect.png',
    '官府衛生稽查': './assets/icons/events/ev_inspect.png',
    '商幫包場設宴': './assets/icons/events/ev_guild.png',
    '名士題詩雅集': './assets/icons/events/ev_poet.png',
    '灶台突發火勢': './assets/icons/events/ev_fire.png',
    '行商推銷陳年珍茗': './assets/icons/events/ev_tea.png'
  };

  const imageCache = {};
  function getLoadedImage(src) {
    if (!src) return null;
    let entry = imageCache[src];
    if (!entry) {
      const img = new Image();
      entry = { img: img, ok: false, failed: false };
      img.onload = function () { entry.ok = img.naturalWidth > 0; };
      img.onerror = function () { entry.failed = true; };
      img.src = src;
      imageCache[src] = entry;
      return null;
    }
    return entry.ok ? entry.img : null;
  }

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

  function getBossArt(idOrName) {
    return BOSSES[idOrName] || null;
  }

  function getDishArt(dishOrId) {
    if (!dishOrId) return null;
    const id = typeof dishOrId === 'string' ? dishOrId : (dishOrId.id || '');
    return DISHES[id] || null;
  }

  function getIngredientArt(key) {
    return INGREDIENTS[key] || null;
  }

  function getEquipmentArt(id) {
    return EQUIPMENT[id] || null;
  }

  function getDecorArt(id, upgraded) {
    if (!id) return null;
    if (upgraded && DECORATIONS[id + '_gilded']) return DECORATIONS[id + '_gilded'];
    return DECORATIONS[id] || null;
  }

  function getFishArt(idOrScore, scoreFallback) {
    if (idOrScore != null && FISH[String(idOrScore)]) return FISH[String(idOrScore)];
    if (scoreFallback != null && FISH[String(scoreFallback)]) return FISH[String(scoreFallback)];
    return null;
  }

  function getEventArt(title) {
    if (!title) return null;
    return EVENTS[title] || null;
  }

  function getStationArt(scope, roleKey) {
    const grp = STATIONS[scope];
    return (grp && grp[roleKey]) || null;
  }

  function renderStationBannerHtml(scope, roleKey, alt) {
    const src = getStationArt(scope, roleKey);
    if (!src) return '';
    return (
      '<div class="station-art-banner">' +
        '<img class="district-art-img" src="' + escapeHtml(src) + '" alt="' + escapeHtml(alt || roleKey) + '" decoding="async" loading="lazy" onerror="this.parentElement.style.display=\'none\'" />' +
      '</div>'
    );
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

  function renderIconHtml(opts) {
    const o = opts || {};
    const cls = escapeHtml(o.className || 'item-art-thumb');
    const alt = escapeHtml(o.alt || '');
    const fb = escapeHtml(o.fallbackText || '');
    if (!o.src) {
      return fb ? '<span class="' + cls + ' is-fallback">' + fb + '</span>' : '';
    }
    const loading = o.lazy ? 'lazy' : 'eager';
    return (
      '<span class="' + cls + ' has-art">' +
        '<img class="icon-art-img" src="' + escapeHtml(o.src) + '" alt="' + alt + '" decoding="async" loading="' + loading + '" onerror="this.style.display=\'none\';if(this.nextElementSibling)this.nextElementSibling.hidden=false;" />' +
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
    BOSSES: BOSSES,
    DISHES: DISHES,
    INGREDIENTS: INGREDIENTS,
    EQUIPMENT: EQUIPMENT,
    DECORATIONS: DECORATIONS,
    FISH: FISH,
    EVENTS: EVENTS,
    getLoadedImage: getLoadedImage,
    getStaffAvatar: getStaffAvatar,
    getPatronAvatar: getPatronAvatar,
    getSceneArt: getSceneArt,
    getMapCardArt: getMapCardArt,
    getBossArt: getBossArt,
    getDishArt: getDishArt,
    getIngredientArt: getIngredientArt,
    getEquipmentArt: getEquipmentArt,
    getDecorArt: getDecorArt,
    getFishArt: getFishArt,
    getEventArt: getEventArt,
    getStationArt: getStationArt,
    renderAvatarHtml: renderAvatarHtml,
    renderIconHtml: renderIconHtml,
    renderSceneBannerHtml: renderSceneBannerHtml,
    renderStationBannerHtml: renderStationBannerHtml,
    renderMapCardArtHtml: renderMapCardArtHtml
  };
})();
