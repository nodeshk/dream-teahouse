(function () {
  'use strict';

  const SCENES = {
    startToTeahouse: {
      src: './assets/transitions/start-teahouse.png',
      durationMs: 2700,
      holdMs: 250,
      midpointMs: 260,
      fadeOutMs: 360,
      fallbackTitle: '夢幻茶樓 · 開張大吉'
    }
  };

  const blobCache = {};
  let active = false;
  let midpointFired = false;
  let currentObjUrl = null;
  let currentCallbacks = null;
  let timers = [];
  let skipBound = false;

  function clearTimers() {
    while (timers.length) {
      window.clearTimeout(timers.pop());
    }
  }

  function revokeObjUrl() {
    if (currentObjUrl) {
      try {
        URL.revokeObjectURL(currentObjUrl);
      } catch (e) {}
      currentObjUrl = null;
    }
  }

  function getEls() {
    return {
      overlay: document.getElementById('scene-transition'),
      img: document.getElementById('scene-transition-img'),
      fallback: document.getElementById('scene-transition-fallback'),
      meta: document.getElementById('scene-transition-meta'),
      badge: document.getElementById('scene-transition-badge'),
      subtitle: document.getElementById('scene-transition-subtitle')
    };
  }

  function handleOverlayClick() {
    skip();
  }

  function handleKeySkip(e) {
    if (!active) return;
    if (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      skip();
    }
  }

  function bindSkip(overlay) {
    if (skipBound) return;
    if (overlay) overlay.addEventListener('click', handleOverlayClick);
    window.addEventListener('keydown', handleKeySkip, true);
    skipBound = true;
  }

  function unbindSkip(overlay) {
    if (!skipBound) return;
    if (overlay) overlay.removeEventListener('click', handleOverlayClick);
    window.removeEventListener('keydown', handleKeySkip, true);
    skipBound = false;
  }

  function fireMidpoint() {
    if (midpointFired) return;
    midpointFired = true;
    if (currentCallbacks && typeof currentCallbacks.onMidpoint === 'function') {
      currentCallbacks.onMidpoint();
    }
  }

  function finishTransition() {
    const els = getEls();
    const cb = currentCallbacks;
    clearTimers();
    unbindSkip(els.overlay);
    active = false;
    midpointFired = false;
    currentCallbacks = null;
    if (els.overlay) {
      els.overlay.classList.remove('active', 'is-fading');
      els.overlay.setAttribute('aria-hidden', 'true');
    }
    if (els.img) {
      els.img.onerror = null;
      els.img.removeAttribute('src');
      els.img.hidden = false;
    }
    if (els.fallback) {
      els.fallback.hidden = true;
      els.fallback.textContent = '';
    }
    if (els.meta) els.meta.hidden = true;
    if (els.badge) {
      els.badge.hidden = true;
      els.badge.textContent = '';
    }
    if (els.subtitle) els.subtitle.textContent = '';
    revokeObjUrl();
    if (cb && typeof cb.onComplete === 'function') {
      cb.onComplete();
    }
  }

  function preload(key) {
    const scene = SCENES[key];
    if (!scene || blobCache[key] || typeof window.fetch !== 'function') return;
    try {
      window.fetch(scene.src, { cache: 'force-cache' })
        .then(function (res) {
          if (!res || !res.ok) return null;
          return res.blob();
        })
        .then(function (blob) {
          if (blob && blob.size > 0) blobCache[key] = blob;
        })
        .catch(function () {
          // Silently fall back to cache-busted src on file:// or restricted origins.
        });
    } catch (e) {}
  }

  function play(key, options) {
    const scene = SCENES[key];
    const opts = options || {};
    const els = getEls();
    if (!scene || !els.overlay || !els.img) {
      if (typeof opts.onMidpoint === 'function') opts.onMidpoint();
      if (typeof opts.onComplete === 'function') opts.onComplete();
      return;
    }

    if (active) {
      fireMidpoint();
      finishTransition();
    }

    active = true;
    midpointFired = false;
    currentCallbacks = {
      onMidpoint: opts.onMidpoint,
      onComplete: opts.onComplete
    };

    els.overlay.classList.remove('is-fading');
    els.overlay.setAttribute('aria-hidden', 'false');

    if (els.fallback) {
      els.fallback.hidden = true;
      els.fallback.textContent = scene.fallbackTitle || '';
    }
    els.img.hidden = false;
    els.img.alt = scene.fallbackTitle || '場景過場';

    const badgeText = typeof opts.badge === 'string' ? opts.badge.trim() : '';
    const subText = typeof opts.subtitle === 'string' ? opts.subtitle.trim() : '';
    if (els.badge) {
      els.badge.textContent = badgeText;
      els.badge.hidden = !badgeText;
    }
    if (els.subtitle) {
      els.subtitle.textContent = subText;
    }
    if (els.meta) {
      els.meta.hidden = !(badgeText || subText);
    }

    els.img.onerror = function () {
      if (els.img) els.img.hidden = true;
      if (els.fallback) {
        els.fallback.textContent = scene.fallbackTitle || '夢幻茶樓';
        els.fallback.hidden = false;
      }
    };

    revokeObjUrl();
    if (blobCache[key] && typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
      currentObjUrl = URL.createObjectURL(blobCache[key]);
      els.img.src = currentObjUrl;
    } else {
      els.img.src = scene.src + '?t=' + Date.now();
    }

    els.overlay.classList.add('active');
    bindSkip(els.overlay);

    const midMs = Math.max(0, Number(scene.midpointMs) || 260);
    const totalMs = Math.max(midMs + 200, (Number(scene.durationMs) || 2700) + (Number(scene.holdMs) || 0));
    const fadeMs = Math.max(120, Number(scene.fadeOutMs) || 360);

    timers.push(window.setTimeout(fireMidpoint, midMs));
    timers.push(window.setTimeout(function () {
      if (!active) return;
      fireMidpoint();
      els.overlay.classList.add('is-fading');
      timers.push(window.setTimeout(finishTransition, fadeMs));
    }, totalMs));
  }

  function skip() {
    if (!active) return;
    const els = getEls();
    clearTimers();
    fireMidpoint();
    if (els.overlay) {
      els.overlay.classList.add('is-fading');
    }
    timers.push(window.setTimeout(finishTransition, 160));
  }

  function isActive() {
    return active;
  }

  window.TeahouseTransition = {
    SCENES: SCENES,
    preload: preload,
    play: play,
    skip: skip,
    isActive: isActive
  };
})();
