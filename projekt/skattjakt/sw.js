// Skattjakt – service worker: appen startar utan täckning, kartrutor och bilder du sett sparas.
// Sidan hämtas från nätet först (så uppdateringar kommer direkt) och från cachen när nätet saknas.
const APP = 'skattjakt-app-v1', TILES = 'skattjakt-tiles-v1', IMGS = 'skattjakt-img-v1';
const MAX_TILES = 3000, MAX_IMGS = 300;
const SHELL = ['./', 'index.html', 'manifest.json', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png',
  'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css',
  'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js',
  'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/dist/umd/supabase.js',
  'https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;800&family=Barlow:wght@400;600&display=swap'];
const KEEP = [APP, TILES, IMGS];

self.addEventListener('install', e => e.waitUntil(
  caches.open(APP).then(c => Promise.allSettled(SHELL.map(u => c.add(u)))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('skattjakt-') && !KEEP.includes(k)).map(k => caches.delete(k))))
    .then(() => self.clients.claim())));

self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Konton, jakter och svar går alltid direkt mot Supabase – utom publika bilder.
  if (url.hostname.endsWith('.supabase.co')) {
    if (url.pathname.includes('/storage/v1/object/public/')) e.respondWith(cacheFirst(IMGS, req, MAX_IMGS));
    return;
  }
  if (url.origin === location.origin && url.pathname.endsWith('/admin.html')) return; // admin alltid färsk
  if (url.hostname.endsWith('tile.openstreetmap.org')) { e.respondWith(staleWhileRevalidate(TILES, req, MAX_TILES)); return; }
  if (req.mode === 'navigate') {
    // Nätet först; utan nät: den sparade sidan (också för länkar med ?j=…).
    e.respondWith(fetch(req).then(r => { if (r.ok) caches.open(APP).then(c => c.put('index.html', r.clone())); return r; })
      .catch(async () => (await caches.match('index.html', { ignoreSearch: true })) || (await caches.match('./')) || Response.error()));
    return;
  }
  if (url.hostname === 'fonts.gstatic.com') { e.respondWith(cacheFirst(APP, req)); return; }
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => {
    if (r.ok && (url.origin === location.origin || url.hostname.endsWith('cdnjs.cloudflare.com') || url.hostname.endsWith('jsdelivr.net') || url.hostname === 'fonts.googleapis.com'))
      caches.open(APP).then(c => c.put(req, r.clone()));
    return r;
  })));
});

async function cacheFirst(name, req, max) {
  const c = await caches.open(name), hit = await c.match(req);
  if (hit) return hit;
  try { const r = await fetch(req); if (r.ok || r.type === 'opaque') { c.put(req, r.clone()); if (max) trim(c, max); } return r; }
  catch (e) { return Response.error(); }
}
async function staleWhileRevalidate(name, req, max) {
  const c = await caches.open(name), hit = await c.match(req);
  const net = fetch(req).then(r => { if (r.ok) { c.put(req, r.clone()); trim(c, max); } return r; }).catch(() => hit || Response.error());
  return hit || net;
}
const trimming = {};
async function trim(c, max) {
  const key = String(max); if (trimming[key]) return; trimming[key] = true;
  try { const keys = await c.keys(); for (let i = 0; i < keys.length - max; i++) await c.delete(keys[i]); } finally { trimming[key] = false; }
}
