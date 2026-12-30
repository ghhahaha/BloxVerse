/* BlockVerse storage: localStorage for player state, IndexedDB for projects and published games. */
(function () {
  'use strict';
  const KEY = 'blockverse_state_v1';
  const DB_NAME = 'blockverse', DB_VER = 1, STORES = ['projects', 'published'];

  const defaults = () => ({
    version: 1,
    user: { username: 'Player' + Math.floor(1000 + Math.random() * 9000), bio: 'New to BlockVerse.', created: Date.now() },
    blocks: 500,
    transactions: [{ t: Date.now(), amount: 500, reason: 'Welcome bonus' }],
    daily: { last: '', streak: 0 },
    achievements: {}, favorites: [], reactions: {}, plays: {}, recent: [],
    playtime: 0, inventory: [], equipped: {}, outfits: [], avatar: {}, progress: {}, notifications: [],
    settings: { quality: 'high', sound: 70, music: 50, camSens: 50, touchSens: 50, perf: false, dark: true }
  });

  let state, ok = true;
  const listeners = [];

  function load() {
    const base = defaults();
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const saved = JSON.parse(raw);
        state = Object.assign(base, saved);
        state.settings = Object.assign(base.settings, saved.settings || {});
        state.user = Object.assign(base.user, saved.user || {});
      } else { state = base; save(); }
    } catch (e) { console.error('Storage load failed', e); ok = false; state = base; }
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); }
    catch (e) { ok = false; console.error('Storage save failed', e); }
    listeners.forEach(fn => { try { fn(state); } catch (e) { console.error(e); } });
  }

  let dbp = null;
  function db() {
    if (dbp) return dbp;
    dbp = new Promise((res, rej) => {
      if (!window.indexedDB) return rej(new Error('IndexedDB unavailable'));
      const r = indexedDB.open(DB_NAME, DB_VER);
      r.onupgradeneeded = () => STORES.forEach(s => { if (!r.result.objectStoreNames.contains(s)) r.result.createObjectStore(s, { keyPath: 'id' }); });
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
    return dbp;
  }
  function tx(store, mode, fn) {
    return db().then(d => new Promise((res, rej) => {
      const t = d.transaction(store, mode), s = t.objectStore(store), req = fn(s);
      t.oncomplete = () => res(req && req.result);
      t.onerror = () => rej(t.error);
      t.onabort = () => rej(t.error);
    }));
  }
  const idb = {
    all: s => tx(s, 'readonly', st => st.getAll()).then(r => r || []).catch(e => { console.error(e); return []; }),
    get: (s, id) => tx(s, 'readonly', st => st.get(id)),
    put: (s, obj) => tx(s, 'readwrite', st => st.put(obj)),
    del: (s, id) => tx(s, 'readwrite', st => st.delete(id)),
    clear: s => tx(s, 'readwrite', st => st.clear())
  };

  async function exportAll() {
    const data = { app: 'BlockVerse', version: 1, exported: new Date().toISOString(), state };
    for (const s of STORES) data[s] = await idb.all(s);
    return data;
  }
  async function importAll(data) {
    if (!data || data.app !== 'BlockVerse' || !data.state || typeof data.state.blocks !== 'number') throw new Error('This file is not a BlockVerse backup.');
    const base = defaults();
    const s = Object.assign(base, data.state);
    s.settings = Object.assign(base.settings, data.state.settings || {});
    s.user = Object.assign(base.user, data.state.user || {});
    s.blocks = Math.max(0, Math.floor(s.blocks));
    state = s; save();
    for (const st of STORES) { await idb.clear(st); for (const o of (data[st] || [])) if (o && o.id) await idb.put(st, o); }
  }
  async function wipe() {
    try { localStorage.removeItem(KEY); } catch (e) { console.error(e); }
    for (const st of STORES) { try { await idb.clear(st); } catch (e) { console.error(e); } }
    state = defaults(); save();
  }
  function download(name, obj) {
    const blob = new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  load();
  window.BV = window.BV || {};
  BV.Storage = { get state() { return state; }, save, idb, exportAll, importAll, wipe, download, onChange: fn => listeners.push(fn), get healthy() { return ok; }, defaults };
})();
