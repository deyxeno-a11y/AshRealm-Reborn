/* AshRealm live runtime: resource updates and opt-in disposable modules.
   Never eval arbitrary code or restart the game loop. */
(() => {
  'use strict';
  if (window.rebornHotRuntime) return;
  const state = new Map();
  const listeners = new Map();
  const modules = new Map();
  const base = new URL('./', document.baseURI);
  const allowed = url => {
    const u = new URL(url, base);
    if (u.origin !== base.origin || !u.pathname.startsWith(base.pathname)) throw Error('Untrusted live resource');
    return u;
  };
  const emit = (key, value) => {
    for (const fn of listeners.get(key) || []) {
      try { fn(value); } catch (e) { console.warn('[Live]', key, e); }
    }
    window.dispatchEvent(new CustomEvent('ashrealm:live-resource', {detail: {id:key,value}}));
  };
  const api = {
    on(id, fn) {
      if (!listeners.has(id)) listeners.set(id,new Set());
      listeners.get(id).add(fn);
      if (state.has(id)) fn(state.get(id).value);
      return () => listeners.get(id)?.delete(fn);
    },
    get(id) { return state.get(id)?.value; },
    // A module must explicitly register a cleanup function before it may be replaced.
    register(id, dispose) {
      if (typeof dispose !== 'function') throw Error('Module must provide dispose()');
      modules.set(id,{dispose,loaded:true});
    },
    refresh: refresh,
    status: () => [...state].map(([id,v])=>({id,updatedAt:v.updatedAt}))
  };
  window.rebornHotRuntime = api;
  let busy = false;
  async function refresh() {
    if (busy || document.hidden) return;
    busy = true;
    try {
      const response = await fetch(allowed('live-manifest.json').href + '?t=' + Date.now(), {cache:'no-store'});
      if (!response.ok) throw Error('Manifest HTTP ' + response.status);
      const manifest = await response.json();
      if (!manifest || !Array.isArray(manifest.resources) || manifest.resources.length > 60) throw Error('Invalid manifest');
      for (const resource of manifest.resources) {
        if (!resource || typeof resource.id !== 'string' || typeof resource.url !== 'string') continue;
        if (resource.platform === 'android-app') continue; // Android HUD has its own live controller.
        if (resource.type !== 'json' && resource.type !== 'css') continue;
        try {
          const url = allowed(resource.url);
          url.searchParams.set('live',Date.now());
          const file = await fetch(url.href,{cache:'no-store'});
          if (!file.ok) throw Error('HTTP '+file.status);
          const body = await file.text();
          if (body.length > 1000000) throw Error('Resource too large');
          const previous = state.get(resource.id);
          if (previous?.raw === body) continue;
          let value;
          if (resource.type === 'json') value = JSON.parse(body);
          else {
            let style = document.getElementById('reborn-live-'+resource.id);
            if (!style) {
              style = document.createElement('style');
              style.id = 'reborn-live-'+resource.id;
              document.head.appendChild(style);
            }
            style.textContent = body;
            value = body;
          }
          state.set(resource.id,{raw:body,value,updatedAt:Date.now()});
          emit(resource.id,value);
          if (resource.event) window.dispatchEvent(new CustomEvent(resource.event,{detail:value}));
        } catch (error) { console.warn('[Live] Resource',resource.id,error); }
      }
    } catch (error) { console.warn('[Live] Manifest',error); }
    finally {busy=false}
  }
  setInterval(refresh,10000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
  refresh();
})();
