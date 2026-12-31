(() => {
  'use strict';
  const playerSelector = ':is(#playerWrap, #bilibili-player) .bpx-player-container';
  const wideSelector = '.bpx-player-ctrl-btn.bpx-player-ctrl-wide';
  const modeControls = '.bpx-player-ctrl-wide, .bpx-player-ctrl-web, .bpx-player-ctrl-full, .bpx-player-ctrl-pip';
  const prefs = { ...biliFocusDefaults };
  let ready = false;
  let current = '';
  let stopped = false;
  let timer;
  let tries = 0;
  let automaticClick = false;
  let firstWide = 0;
  let lastClick = 0;
  let clicks = 0;
  let skipAlignment = false;

  function videoKey() {
    const match = location.pathname.match(/^\/(?:(?:en|zh-[a-z]{2,4})\/)?video\/((?:BV|av)[a-z0-9]+)(?:\/|$)/i);
    if (!match) return '';
    return match[1] + '/' + (new URLSearchParams(location.search).get('p') || '1');
  }

  function render() {
    const root = document.documentElement;
    if (!root) return;
    root.toggleAttribute('data-bf-show-ads', !prefs.blockAds || !current);
    root.toggleAttribute('data-bf-hide-related', Boolean(current && prefs.hideRelated));
  }

  function stop() {
    stopped = true;
    clearTimeout(timer);
  }

  function schedule(delay) {
    clearTimeout(timer);
    if (!ready || !current || stopped || !prefs.autoWide || document.hidden) return;
    timer = setTimeout(checkPlayer, delay);
  }

  function updatePage(force = false) {
    const next = videoKey();
    if (!force && next === current) return;
    current = next;
    stopped = false;
    skipAlignment = Boolean(location.hash);
    tries = firstWide = lastClick = clicks = 0;
    render();
    schedule(140);
  }

  function alignOnce(player) {
    // Some player builds expand before their own scroll handler is ready.
    // Fit the bottom controls while leaving the site's sticky header clear.
    if (skipAlignment || !clicks) return;
    const box = player.getBoundingClientRect();
    if (box.height <= 0 || box.top < 66 || box.top > 300) return;
    const delta = Math.min(Math.ceil(box.bottom - innerHeight + 3), Math.floor(box.top - 66));
    if (delta > 2) window.scrollBy({ top: delta, behavior: 'instant' });
    skipAlignment = true;
  }

  function checkPlayer() {
    if (current !== videoKey()) return updatePage();
    if (document.hidden || stopped || !prefs.autoWide) return;
    if (document.fullscreenElement || document.pictureInPictureElement) return stop();
    const player = document.querySelector(playerSelector);
    const button = player?.querySelector(wideSelector);
    const mode = player?.getAttribute('data-screen');
    if (mode && mode !== 'normal' && mode !== 'wide') return stop();
    const now = performance.now();
    if (mode === 'wide' || button?.classList.contains('bpx-state-entered')) {
      // A route change may briefly retain the previous player's wide state.
      if (!firstWide) firstWide = now;
      if (mode === 'wide' && now - firstWide >= 320) alignOnce(player);
      if (now - firstWide >= 1600) return stop();
    } else if (mode === 'normal' && button?.offsetWidth && player.offsetWidth &&
               !button.closest('a, [disabled], [aria-disabled="true"]') &&
               (clicks === 0 || now - lastClick > 1100)) {
      if (clicks >= 2) return stop();
      firstWide = 0;
      lastClick = now;
      clicks++;
      automaticClick = true;
      try {
        button.click();
      } finally {
        automaticClick = false;
      }
    }
    // Bounded startup checks. No permanent polling or observation of moving danmaku.
    if (++tries < 30) schedule(tries < 6 ? 180 : tries < 12 ? 400 : 1000);
  }

  // Respect manual choices for the current video, including the initial loading period.
  function modeClick(event) {
    if (!automaticClick && event.target.closest?.(modeControls)?.closest(playerSelector)) stop();
  }
  document.addEventListener('pointerdown', modeClick, true);
  document.addEventListener('click', modeClick, true);
  function leaveScrollAlone() { skipAlignment = true; }
  for (const type of ['wheel', 'touchmove', 'pointerdown']) {
    window.addEventListener(type, leaveScrollAlone, { capture: true, passive: true });
  }
  document.addEventListener('keydown', event => {
    if (['Space', 'PageDown', 'PageUp', 'Home', 'End', 'ArrowUp', 'ArrowDown'].includes(event.code)) leaveScrollAlone();
    if (event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return;
    if (event.target.isContentEditable || event.target.closest?.('input, textarea, select')) return;
    if (['KeyT', 'KeyW', 'KeyF', 'KeyP'].includes(event.code)) stop();
  }, true);

  const routeChanged = () => updatePage();
  window.navigation?.addEventListener('currententrychange', routeChanged);
  window.addEventListener('popstate', routeChanged);
  function wake() {
    updatePage();
    render();
    schedule(100);
  }
  document.addEventListener('DOMContentLoaded', wake, { once: true });
  document.addEventListener('visibilitychange', wake);
  document.addEventListener('loadedmetadata', event => {
    if (event.target.closest?.(playerSelector)) wake();
  }, true);

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local') return;
    for (const key of Object.keys(prefs)) {
      if (changes[key]) prefs[key] = changes[key].newValue ?? biliFocusDefaults[key];
    }
    if (changes.autoWide) updatePage(true);
    render();
  });
  chrome.runtime.onMessage.addListener((message, sender, reply) => {
    if (sender.id !== chrome.runtime.id || message?.type !== 'status') return;
    const player = document.querySelector(playerSelector);
    const slots = {
      '侧栏': '#slide_ad, #slide-ad-exp, .slide-ad-exp, .right-bottom-banner',
      '活动卡': '.left-container :is(.activity-m-v1, .activity-m, #activity_vote, #activity-m-v1, .activity-banner, .video-page-game-card)',
      '横幅': '.left-container :is(.strip-ad, .strip-ad-inner, .ad-report.left-banner)',
      '推荐推广': '.right-container :is(.video-page-special-card-small, .video-page-game-card-small, .video-card-ad-small, .video-card-ad-large, .rec-list > :has(a[href*="specialRecommendByOp"]))'
    };
    const hidden = prefs.blockAds ? Object.keys(slots).filter(name =>
      [...document.querySelectorAll(slots[name])].some(el => getComputedStyle(el).display === 'none')
    ) : [];
    reply({
      mode: player?.getAttribute('data-screen') || '',
      hidden
    });
  });
  chrome.storage.local.get(biliFocusDefaults).then(values => {
    Object.assign(prefs, values);
  }).catch(() => {}).finally(() => {
    ready = true;
    updatePage();
    wake();
  });
})();
