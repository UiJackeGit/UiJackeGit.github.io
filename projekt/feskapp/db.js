// Lokal lagring i webbläsarens IndexedDB: platser och bilder (bilderna sparas som Blob).
(function () {
  const NAME = 'feskapp', VER = 2;
  let dbp;
  function open() {
    if (dbp) return dbp;
    dbp = new Promise((res, rej) => {
      const r = indexedDB.open(NAME, VER);
      r.onupgradeneeded = () => {
        const d = r.result;
        if (!d.objectStoreNames.contains('places')) d.createObjectStore('places', { keyPath: 'id' });
        if (!d.objectStoreNames.contains('photos')) d.createObjectStore('photos', { keyPath: 'id' });
        if (!d.objectStoreNames.contains('tracks')) d.createObjectStore('tracks', { keyPath: 'id' }); // båtturer (v2)
      };
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
    return dbp;
  }
  function tx(store, mode, fn) {
    return open().then(d => new Promise((res, rej) => {
      const t = d.transaction(store, mode), s = t.objectStore(store);
      const r = fn(s);
      t.oncomplete = () => res(r && 'result' in r ? r.result : undefined);
      t.onerror = () => rej(t.error);
    }));
  }
  window.DB = {
    allPlaces: () => tx('places', 'readonly', s => s.getAll()),
    putPlace: p => tx('places', 'readwrite', s => s.put(p)),
    delPlace: id => tx('places', 'readwrite', s => s.delete(id)),
    getPhoto: id => tx('photos', 'readonly', s => s.get(id)),
    putPhoto: p => tx('photos', 'readwrite', s => s.put(p)),
    delPhoto: id => tx('photos', 'readwrite', s => s.delete(id)),
    allTracks: () => tx('tracks', 'readonly', s => s.getAll()),
    putTrack: t => tx('tracks', 'readwrite', s => s.put(t)),
    delTrack: id => tx('tracks', 'readwrite', s => s.delete(id)),
  };
  window.uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
})();
