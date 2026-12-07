// Lokal lagring i webbläsarens IndexedDB: platser, bilder (som Blob) och rutter.
// Appen fungerar helt utan nät. sync.js skickar ändringar till kontot när man är inloggad.
// Varje post har `updated` (ms). `_s` är den version som senast bekräftats i molnet; skiljer de sig är posten osynkad.
(function () {
  const NAME = 'feskapp', VER = 2;
  const STORES = ['places', 'photos', 'tracks'];
  let dbp;
  function open() {
    if (dbp) return dbp;
    dbp = new Promise((res, rej) => {
      const r = indexedDB.open(NAME, VER);
      r.onupgradeneeded = () => {
        const d = r.result;
        for (const s of STORES) if (!d.objectStoreNames.contains(s)) d.createObjectStore(s, { keyPath: 'id' });
      };
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
    return dbp;
  }
  function tx(store, mode, fn) {
    return open().then(d => new Promise((res, rej) => {
      const t = d.transaction(store, mode), s = t.objectStore(store);
      let out;
      const r = fn(s, v => { out = v; });
      t.oncomplete = () => res(out !== undefined ? out : r && 'result' in r ? r.result : undefined);
      t.onerror = () => rej(t.error);
    }));
  }

  // Borttagningar av poster som redan finns i molnet köas här tills de har skickats.
  const TOMBS = 'feskapp.tombs';
  const tombs = () => { try { return JSON.parse(localStorage.getItem(TOMBS)) || []; } catch { return []; } };
  const setTombs = l => { try { localStorage.setItem(TOMBS, JSON.stringify(l)); } catch {} };
  const KIND = { places: 'place', photos: 'photo', tracks: 'track' };

  let changed = () => {};
  function put(store, rec) {
    if (store !== 'photos' || !rec.updated) rec.updated = Math.max(Date.now(), (rec.updated || 0) + 1);
    return tx(store, 'readwrite', s => s.put(rec)).then(r => { changed(store); return r; });
  }
  function del(store, id) {
    return tx(store, 'readwrite', (s, out) => {
      const g = s.get(id);
      g.onsuccess = () => { if (g.result) { out(g.result._s != null); s.delete(id); } };
    }).then(wasSynced => {
      if (wasSynced) { const l = tombs().filter(t => !(t.kind === KIND[store] && t.id === id)); l.push({ kind: KIND[store], id, t: Date.now() }); setTombs(l); }
      changed(store);
    });
  }

  window.DB = {
    allPlaces: () => tx('places', 'readonly', s => s.getAll()),
    putPlace: p => put('places', p),
    delPlace: id => del('places', id),
    getPhoto: id => tx('photos', 'readonly', s => s.get(id)),
    putPhoto: p => put('photos', p),
    delPhoto: id => del('photos', id),
    allTracks: () => tx('tracks', 'readonly', s => s.getAll()),
    putTrack: t => put('tracks', t),
    delTrack: id => del('tracks', id),

    // För synkningen
    STORES, KIND,
    all: store => tx(store, 'readonly', s => s.getAll()),
    get: (store, id) => tx(store, 'readonly', s => s.get(id)),
    putRemote: (store, rec) => tx(store, 'readwrite', s => s.put(rec)),
    delRemote: (store, id) => tx(store, 'readwrite', s => s.delete(id)),
    // Markera som synkad, men bara om posten inte hunnit ändras sedan den skickades.
    markSynced: (store, id, ver) => tx(store, 'readwrite', s => {
      const g = s.get(id);
      g.onsuccess = () => { const r = g.result; if (r && (r.updated || 1) === ver) { r.updated = ver; r._s = ver; s.put(r); } };
    }),
    // Återställning från backup: skrivs bara om backupens version är nyare än enhetens.
    // Får en ny ändringstid så att den synkas upp och vinner över en äldre borttagning i molnet.
    restore: (store, rec) => tx(store, 'readonly', s => s.get(rec.id)).then(local => {
      if (local && (local.updated || 0) >= (rec.updated || 0)) return false;
      const { _s, ...r } = rec;
      r.updated = Math.max(Date.now(), (local && local.updated || 0) + 1);
      setTombs(tombs().filter(t => !(t.kind === KIND[store] && t.id === rec.id)));
      return tx(store, 'readwrite', s => s.put(r)).then(() => { changed(store); return true; });
    }),
    clearAll:() => Promise.all(STORES.map(st => tx(st, 'readwrite', s => s.clear()))).then(() => setTombs([])),
    tombs, setTombs,
    onChange: fn => { changed = fn; },
  };
  window.uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
})();
