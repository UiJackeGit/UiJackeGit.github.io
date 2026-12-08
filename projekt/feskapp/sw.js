// Service worker: appen fungerar offline, och kartrutor du redan tittat på sparas för användning utan täckning.
const APP = 'feskapp-app-v8', TILES = 'feskapp-tiles-v1', MAX_TILES = 3000;
const SHELL = ['./', 'index.html', 'style.css', 'app.js', 'config.js', 'supa.js', 'account.js', 'db.js', 'zip.js', 'sync.js', 'exif.js', 'manifest.json', 'icon.svg',
  'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css',
  'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js',
  'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/dist/umd/supabase.js'];
const TILE_HOSTS = ['tile.openstreetmap.org', 'tiles.openseamap.org', 'server.arcgisonline.com', 'ows.emodnet-bathymetry.eu'];

self.addEventListener('install', e => e.waitUntil(caches.open(APP).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k !== APP && k !== TILES).map(k => caches.delete(k)))).then(() => self.clients.claim())));

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (url.hostname.endsWith('.supabase.co')) return; // konton och data alltid direkt mot Supabase
  if (url.origin === location.origin && /\/admin(\.html|\.js)?$/.test(url.pathname)) return; // admin alltid färsk
  if (TILE_HOSTS.includes(url.hostname)) {
    e.respondWith(caches.open(TILES).then(async c => {
      const hit = await c.match(e.request);
      const net = fetch(e.request).then(r => { if (r.ok) { c.put(e.request, r.clone()); trim(c); } return r; }).catch(() => hit);
      return hit || net;
    }));
    return;
  }
  e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(r => {
    if (r.ok && url.origin === location.origin) caches.open(APP).then(c => c.put(e.request, r.clone()));
    return r;
  })));
});

let trimming = false;
async function trim(c) {
  if (trimming) return; trimming = true;
  const keys = await c.keys();
  for (let i = 0; i < keys.length - MAX_TILES; i++) await c.delete(keys[i]);
  trimming = false;
}
