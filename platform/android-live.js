/* AshRealm APK remote HUD: deploy via website, no new APK for UI updates. */
(function () {
  'use strict';
  const isApk = () => !!(window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform()) || !!document.getElementById('ashrealm-apk-layout');
  let active = false;
  function activate() {
    if (active || !isApk()) return;
    active = true;
    document.documentElement.setAttribute('data-ashrealm-platform', 'android-app');
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = './platform/android.css?v=2';
    document.head.appendChild(link);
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
      const open = document.body.classList.toggle('apk-menu-open');
      menu.textContent = open ? '×' : '☰';
      menu.setAttribute('aria-label', open ? 'Скрыть меню' : 'Показать меню');
    };
    document.addEventListener('click', function (event) {
      if (event.target.closest('.rh-nav button')) {
        document.body.classList.remove('apk-menu-open');
        menu.textContent = '☰';
      }
    });
    let queued = false;
    function syncControls() {
      queued = false;
      const radius = document.querySelector('select[aria-label="Радиус фарма"]');
      if (radius && radius.parentElement) radius.parentElement.classList.add('apk-farm-panel');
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
