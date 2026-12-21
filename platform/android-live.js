/* AshRealm APK remote HUD: deploy via website, no new APK for UI updates. */
(function () {
  'use strict';
  const isApk = () => !!(window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform()) || !!document.getElementById('ashrealm-apk-layout');
  let active = false;
  function activate() {
    if (active || !isApk()) return;
    active = true;
    document.documentElement.setAttribute('data-ashrealm-platform', 'android-app');
    // Hot-update the APK-only stylesheet without navigating or resetting the game.
    // Fetch with no-store; swap the style only when its content actually changes.
    const oldLink = document.querySelector('link[href*="platform/android.css"]');
    if (oldLink) oldLink.remove();
    const liveStyle = document.createElement('style');
    liveStyle.id = 'ashrealm-apk-remote-css';
    document.head.appendChild(liveStyle);
    let lastCss = '';
    let fetching = false;
    async function refreshCss() {
      if (fetching || document.hidden) return;
      fetching = true;
      try {
        const response = await fetch('./platform/android.css?live=' + Date.now(), {cache:'no-store'});
        if (!response.ok) throw new Error('Android HUD CSS HTTP ' + response.status);
        const nextCss = await response.text();
        if (nextCss !== lastCss) {
          liveStyle.textContent = nextCss;
          lastCss = nextCss;
          window.dispatchEvent(new CustomEvent('ashrealm:android-ui-updated'));
        }
      } catch (error) {
        console.warn('[AshRealm Android UI] Update check failed:', error);
      } finally { fetching = false; }
    }
    refreshCss();
    setInterval(refreshCss, 12000);
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) refreshCss();
    });
    const existing = document.getElementById('ashrealm-apk-menu');
    const menu = existing || document.createElement('button');
    if (!existing) {
      menu.id = 'ashrealm-apk-menu';
      menu.type = 'button';
      menu.textContent = '☰';
      menu.setAttribute('aria-label', 'Показать меню');
      document.body.appendChild(menu);
    }
    // Replace old APK handler when present, so only one controller owns the menu.
    menu.onclick = function () {
      document.body.classList.remove('apk-menu-open');
      menu.textContent = '☰';
      const original = document.getElementById('rhMenu') || window.__rebornMenu;
      if (original) original.click();
    };
    const panel = document.getElementById('rhPanel');
    function syncMenu() {
      menu.hidden = !!panel && !panel.hidden;
      menu.style.setProperty('display', menu.hidden ? 'none' : '', menu.hidden ? 'important' : '');
      document.body.classList.remove('apk-menu-open');
    }
    if(panel) new MutationObserver(syncMenu).observe(panel,{attributes:true,attributeFilter:['hidden']});
    syncMenu();
    let queued = false;
    function syncControls() {
      queued = false;
      const radius = document.querySelector('select[aria-label="Радиус фарма"]');
      if (radius && radius.parentElement) {
        radius.parentElement.classList.add('apk-farm-panel');
        const label = radius.parentElement.querySelector('span');
        if (label) label.textContent = 'Фарм';
      }
      const nav = document.querySelector('.rh-nav');
      const editor = document.getElementById('weButton');
      if (nav && editor && !document.getElementById('ashrealm-apk-editor-menu')) {
        const entry = document.createElement('button');
        entry.id = 'ashrealm-apk-editor-menu';
        entry.type = 'button';
        entry.textContent = '⚙ Редактор';
        entry.onclick = function () { editor.click(); };
        nav.appendChild(entry);
      }
      const entry = document.getElementById('ashrealm-apk-editor-menu');
      if (entry && editor) entry.hidden = editor.hidden;
    }
    new MutationObserver(function () {
      if (!queued) {
        queued = true;
        requestAnimationFrame(syncControls);
      }
    }).observe(document.body, {childList: true, subtree: true});
    syncControls();
  }
  activate();
  let attempts = 0;
  const poll = setInterval(function () {
    activate();
    if (active || ++attempts >= 30) clearInterval(poll);
  }, 500);
})();
