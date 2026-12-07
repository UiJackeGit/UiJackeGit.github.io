// FeskApp – sjökort med exakt position, grynnor, fiskeplatser och taggade fångstbilder.
{
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const store = {
  get(k, d) { try { const v = localStorage.getItem('feskapp.' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('feskapp.' + k, JSON.stringify(v)); } catch {} },
};

// ---------- Typer av markeringar ----------
const TYPES = {
  grynna: { label: 'Grynna / fara', color: '#c2187a', glyph: '<path d="M10 17l7-9 7 9z" fill="#fff"/><path d="M17 11v3" stroke="#c2187a" stroke-width="2"/>' },
  fiske:  { label: 'Fiskeplats',    color: '#0b7fa8', glyph: '<path d="M9 15c3-4 9-5 13-1l3-2v7l-3-2c-4 4-10 3-13-2z" fill="#fff"/>' },
  fangst: { label: 'Fångst',        color: '#e0631b', glyph: '<circle cx="17" cy="15" r="5" fill="none" stroke="#fff" stroke-width="2.4"/><rect x="13" y="9" width="8" height="3" rx="1" fill="#fff"/>' },
};
const pinSvg = t => `<svg viewBox="0 0 34 42"><path d="M17 41S3 26 3 16a14 14 0 0 1 28 0c0 10-14 25-14 25z" fill="${TYPES[t].color}" stroke="#fff" stroke-width="2"/>${TYPES[t].glyph}</svg>`;
const pinIcon = t => L.divIcon({ className: 'pin', html: pinSvg(t), iconSize: [34, 42], iconAnchor: [17, 41], popupAnchor: [0, -38] });

// ---------- Koordinater i sjöfartsformat (grader + decimalminuter) ----------
function ddm(v, pos, neg, degW) {
  const h = v >= 0 ? pos : neg; v = Math.abs(v);
  let d = Math.floor(v), m = (v - d) * 60;
  if (m >= 59.9995) { d++; m = 0; }
  return `${String(d).padStart(degW, '0')}°${m.toFixed(3).padStart(6, '0').replace('.', ',')}'${h}`;
}
const fmtLat = v => ddm(v, 'N', 'S', 2), fmtLon = v => ddm(v, 'E', 'W', 3);
const fmtPos = (lat, lon) => `${fmtLat(lat)} ${fmtLon(lon)}`;
function distBearing(a, b) { // nautiska mil + kurs
  const R = 3440.065, r = Math.PI / 180;
  const dLat = (b.lat - a.lat) * r, dLon = (b.lon - a.lon) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLon / 2) ** 2;
  const y = Math.sin(dLon) * Math.cos(b.lat * r);
  const x = Math.cos(a.lat * r) * Math.sin(b.lat * r) - Math.sin(a.lat * r) * Math.cos(b.lat * r) * Math.cos(dLon);
  return { nm: 2 * R * Math.asin(Math.sqrt(h)), brg: (Math.atan2(y, x) / r + 360) % 360 };
}
const localNow = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 16); };

// ---------- Karta och lager ----------
const map = L.map('map', { zoomControl: true, attributionControl: true })
  .setView(store.get('view', [59.33, 18.55]), store.get('zoom', 10));
map.on('moveend', () => { const c = map.getCenter(); store.set('view', [c.lat, c.lng]); store.set('zoom', map.getZoom()); });
L.control.scale({ metric: true, imperial: false }).addTo(map);

const BASES = {
  osm: { label: 'Karta (OpenStreetMap)', layer: L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap-bidragsgivare' }) },
  sat: { label: 'Flygfoto (Esri)', layer: L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19, attribution: 'Bild © Esri, Maxar, Earthstar Geographics' }) },
};
const seamarks = L.tileLayer('https://tiles.openseamap.org/seamark/{z}/{x}/{y}.png', { maxZoom: 18, opacity: 1, attribution: 'Sjömärken © OpenSeaMap' });
let svvLayer = null;
const settings = Object.assign({ base: 'osm', seamarks: true, svvUrl: '', svvLayers: '', svvOn: false, follow: true, track: false, showTracks: true }, store.get('settings', {}));
function applyLayers() {
  Object.entries(BASES).forEach(([k, b]) => k === settings.base ? b.layer.addTo(map) : map.removeLayer(b.layer));
  settings.seamarks ? seamarks.addTo(map) : map.removeLayer(seamarks);
  if (svvLayer) { map.removeLayer(svvLayer); svvLayer = null; }
  if (settings.svvOn && settings.svvUrl && settings.svvLayers) {
    svvLayer = L.tileLayer.wms(settings.svvUrl, { layers: settings.svvLayers, format: 'image/png', transparent: true, version: '1.3.0', attribution: 'Sjökort © Sjöfartsverket' }).addTo(map);
  }
  store.set('settings', settings);
}
applyLayers();

// ---------- Exakt position (GPS) ----------
let fix = null, meMarker = null, accCircle = null, watchId = null;
const btnLocate = $('btnLocate');
function meIcon(heading) {
  const arrow = heading != null ? `<div class="me-arrow" style="transform:rotate(${heading}deg);transform-origin:6px 25px"></div>` : '';
  return L.divIcon({ className: '', html: `<div class="me">${arrow}</div>`, iconSize: [22, 22], iconAnchor: [11, 11] });
}
function onFix(p) {
  const { latitude: lat, longitude: lon, accuracy, speed, heading } = p.coords;
  const first = !fix;
  fix = { lat, lon, acc: accuracy, t: p.timestamp };
  $('posLat').textContent = fmtLat(lat);
  $('posLon').textContent = fmtLon(lon);
  $('sog').textContent = speed != null && !isNaN(speed) ? (speed * 1.943844).toFixed(1) : '–';
  $('cog').textContent = heading != null && !isNaN(heading) && speed > 0.3 ? String(Math.round(heading)).padStart(3, '0') : '–';
  $('acc').textContent = `±${Math.round(accuracy)} m`;
  const ll = [lat, lon];
  const hd = heading != null && !isNaN(heading) && speed > 0.3 ? heading : null;
  if (!meMarker) {
    accCircle = L.circle(ll, { radius: accuracy, color: '#1a73e8', weight: 1, fillOpacity: .12, interactive: false }).addTo(map);
    meMarker = L.marker(ll, { icon: meIcon(hd), zIndexOffset: 1000, interactive: false }).addTo(map);
  } else {
    meMarker.setLatLng(ll).setIcon(meIcon(hd));
    accCircle.setLatLng(ll).setRadius(accuracy);
  }
  if (settings.follow) map.setView(ll, first ? Math.max(map.getZoom(), 14) : map.getZoom(), { animate: !first });
  addTrackPoint(fix);
}
function onFixErr(e) {
  const msg = { 1: 'Appen fick inte använda din position. Tillåt plats i webbläsaren.', 2: 'Ingen GPS-position tillgänglig just nu.', 3: 'GPS:en svarade inte i tid – försöker igen.' }[e.code] || 'Positionsfel.';
  toast(msg);
  if (e.code === 1) stopWatch();
}
function startWatch() {
  if (!('geolocation' in navigator)) return toast('Den här enheten kan inte ge position.');
  if (watchId == null) watchId = navigator.geolocation.watchPosition(onFix, onFixErr, { enableHighAccuracy: true, maximumAge: 2000, timeout: 20000 });
}
function stopWatch() { if (watchId != null) navigator.geolocation.clearWatch(watchId); watchId = null; }
btnLocate.onclick = () => {
  startWatch();
  settings.follow = !settings.follow || !fix ? true : false;
  btnLocate.classList.toggle('on', settings.follow);
  if (settings.follow && fix) map.setView([fix.lat, fix.lon], Math.max(map.getZoom(), 14));
  toast(settings.follow ? 'Kartan följer din position' : 'Följ position av');
  store.set('settings', settings);
};
map.on('dragstart', () => { if (settings.follow && fix) { settings.follow = false; btnLocate.classList.remove('on'); } });
btnLocate.classList.toggle('on', settings.follow);
startWatch();

// ---------- Markeringar ----------
let places = [];
const markers = new Map();
async function loadPlaces() {
  try { places = await DB.allPlaces(); } catch { places = []; toast('Kunde inte öppna lagringen i den här webbläsaren.'); }
  markers.forEach(m => map.removeLayer(m)); markers.clear();
  places.forEach(addMarker);
}
function addMarker(p) {
  if (markers.has(p.id)) map.removeLayer(markers.get(p.id));
  const m = L.marker([p.lat, p.lon], { icon: pinIcon(p.type), draggable: false, title: p.name || TYPES[p.type].label })
    .on('click', () => showPlace(p.id)).addTo(map);
  markers.set(p.id, m);
}
async function savePlace(p) {
  await DB.putPlace(p);
  const i = places.findIndex(x => x.id === p.id);
  i >= 0 ? (places[i] = p) : places.push(p);
  addMarker(p);
}

// ---------- Bottenark ----------
const sheet = $('sheet');
const urls = [];
function openSheet(title, html) {
  urls.splice(0).forEach(u => URL.revokeObjectURL(u));
  $('sheetTitle').textContent = title;
  $('sheetBody').innerHTML = html;
  sheet.hidden = false;
}
function closeSheet() { sheet.hidden = true; urls.splice(0).forEach(u => URL.revokeObjectURL(u)); }
$('sheetClose').onclick = closeSheet;
document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeSheet(); endPlacing(); } });

let toastT;
function toast(msg) { const t = $('toast'); t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => t.hidden = true, 3200); }

// ---------- Placera ny markering med hårkors ----------
let placing = null; // callback(lat, lon)
function beginPlacing(cb) {
  closeSheet(); placing = cb;
  if (settings.follow) { settings.follow = false; btnLocate.classList.remove('on'); }
  $('crosshair').hidden = false; $('placebar').hidden = false;
}
function endPlacing() { placing = null; $('crosshair').hidden = true; $('placebar').hidden = true; }
$('placeCancel').onclick = endPlacing;
$('placeOk').onclick = () => { const c = map.getCenter(), cb = placing; endPlacing(); cb && cb(c.lat, c.lng); };
$('placeHere').onclick = () => {
  if (!fix) return toast('Väntar på GPS-position …');
  const cb = placing; endPlacing(); cb && cb(fix.lat, fix.lon);
};
$('btnMark').onclick = () => beginPlacing((lat, lon) => editPlace({ id: uid(), type: 'fiske', lat, lon, date: localNow(), photos: [] }, true));
map.on('contextmenu', e => editPlace({ id: uid(), type: 'fiske', lat: e.latlng.lat, lon: e.latlng.lng, date: localNow(), photos: [] }, true));

// ---------- Formulär ----------
function editPlace(p, isNew, pendingFiles = []) {
  const typeRadios = Object.entries(TYPES).map(([k, t]) =>
    `<label><input type="radio" name="type" value="${k}" ${p.type === k ? 'checked' : ''}>${pinSvg(k).replace('<svg', '<svg width="26" height="32"')}${t.label}</label>`).join('');
  openSheet(isNew ? 'Ny markering' : 'Redigera', `
    <form id="pf">
      <div class="types" role="radiogroup" aria-label="Typ">${typeRadios}</div>
      <p class="meta" id="pfPos">${fmtPos(p.lat, p.lon)}</p>
      <label class="f" for="pfName">Namn</label>
      <input class="inp" id="pfName" value="${esc(p.name)}" placeholder="t.ex. Abborrgrundet">
      <div id="fishFields" class="grid2">
        <div><label class="f" for="pfSpecies">Art</label><input class="inp" id="pfSpecies" list="speciesList" value="${esc(p.species)}"></div>
        <div><label class="f" for="pfWeight">Vikt (kg)</label><input class="inp" id="pfWeight" inputmode="decimal" value="${esc(p.weight)}"></div>
        <div><label class="f" for="pfLength">Längd (cm)</label><input class="inp" id="pfLength" inputmode="decimal" value="${esc(p.length)}"></div>
        <div><label class="f" for="pfBait">Bete / metod</label><input class="inp" id="pfBait" value="${esc(p.bait)}"></div>
      </div>
      <div class="grid2">
        <div><label class="f" for="pfDepth">Djup (m)</label><input class="inp" id="pfDepth" inputmode="decimal" value="${esc(p.depth)}"></div>
        <div><label class="f" for="pfDate">Datum och tid</label><input class="inp" type="datetime-local" id="pfDate" value="${esc(p.date)}"></div>
      </div>
      <label class="f" for="pfNotes">Anteckningar</label>
      <textarea class="inp" id="pfNotes" placeholder="Vind, vattentemperatur, botten …">${esc(p.notes)}</textarea>
      <label class="f">Bilder</label>
      <div class="thumbs" id="pfThumbs"></div>
      <label class="btn ghost" style="display:inline-flex;align-items:center">+ Lägg till bild<input type="file" id="pfAdd" accept="image/*" multiple hidden></label>
      <div class="actions">
        <button class="btn primary" type="submit">Spara</button>
        <button class="btn" type="button" id="pfMove">Flytta på kartan</button>
        ${isNew ? '' : '<button class="btn danger" type="button" id="pfDel">Ta bort</button>'}
      </div>
    </form>
    <datalist id="speciesList">${['Abborre', 'Gädda', 'Gös', 'Havsöring', 'Lax', 'Sik', 'Strömming', 'Torsk', 'Piggvar', 'Flundra', 'Id', 'Braxen'].map(s => `<option value="${s}">`).join('')}</datalist>`);

  const form = $('pf');
  const keep = [...(p.photos || [])];     // befintliga bild-id
  const add = [...pendingFiles];           // nya File-objekt
  const syncType = () => { $('fishFields').hidden = form.type.value === 'grynna'; };
  form.querySelectorAll('input[name=type]').forEach(r => r.onchange = syncType); syncType();

  async function drawThumbs() {
    const box = $('pfThumbs'); box.innerHTML = '';
    for (const id of keep) {
      const ph = await DB.getPhoto(id).catch(() => null); if (!ph) continue;
      box.append(thumb(ph.blob, () => { keep.splice(keep.indexOf(id), 1); drawThumbs(); }));
    }
    add.forEach((f, i) => box.append(thumb(f, () => { add.splice(i, 1); drawThumbs(); })));
    if (!box.children.length) box.innerHTML = '<span class="meta">Inga bilder än.</span>';
  }
  function thumb(blob, onRemove) {
    const u = URL.createObjectURL(blob); urls.push(u);
    const fig = document.createElement('figure');
    fig.innerHTML = `<img alt="Bild" src="${u}"><button type="button" aria-label="Ta bort bild">×</button>`;
    fig.querySelector('button').onclick = onRemove;
    return fig;
  }
  drawThumbs();
  $('pfAdd').onchange = e => { add.push(...e.target.files); e.target.value = ''; drawThumbs(); };
  $('pfMove').onclick = () => {
    const draft = collect();
    beginPlacing((lat, lon) => editPlace({ ...draft, lat, lon, photos: keep }, isNew, add));
    map.setView([p.lat, p.lon]);
  };
  if (!isNew) $('pfDel').onclick = () => confirmDelete(p);

  function collect() {
    const v = id => $(id).value.trim();
    return { ...p, type: form.type.value, name: v('pfName'), species: v('pfSpecies'), weight: v('pfWeight'), length: v('pfLength'),
      bait: v('pfBait'), depth: v('pfDepth'), date: v('pfDate'), notes: v('pfNotes') };
  }
  form.onsubmit = async e => {
    e.preventDefault();
    const np = collect();
    try {
      const removed = (p.photos || []).filter(id => !keep.includes(id));
      for (const id of removed) await DB.delPhoto(id);
      const newIds = [];
      for (const f of add) { const id = uid(); await DB.putPhoto({ id, placeId: np.id, blob: await shrink(f), name: f.name }); newIds.push(id); }
      np.photos = [...keep, ...newIds];
      np.updated = Date.now(); np.created = p.created || Date.now();
      await savePlace(np);
      toast('Sparat'); showPlace(np.id);
    } catch (err) { toast('Kunde inte spara: ' + err.message); }
  };
}

function confirmDelete(p) {
  openSheet('Ta bort markering?', `<p>${esc(p.name || TYPES[p.type].label)} och dess bilder tas bort${window.FeskSync && FeskSync.user ? ', även från ditt konto' : ''}.</p>
    <div class="actions"><button class="btn danger" id="delYes">Ta bort</button><button class="btn" id="delNo">Avbryt</button></div>`);
  $('delNo').onclick = () => showPlace(p.id);
  $('delYes').onclick = async () => {
    for (const id of p.photos || []) await DB.delPhoto(id).catch(() => {});
    await DB.delPlace(p.id);
    places = places.filter(x => x.id !== p.id);
    map.removeLayer(markers.get(p.id)); markers.delete(p.id);
    closeSheet(); toast('Borttagen');
  };
}

// Förminska bilder till max 1600 px så att lagringen räcker länge
async function shrink(file) {
  try {
    const bmp = await createImageBitmap(file);
    const s = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    if (s === 1 && file.size < 900000) return file;
    const c = document.createElement('canvas'); c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    return await new Promise(r => c.toBlob(b => r(b || file), 'image/jpeg', .85));
  } catch { return file; }
}

// ---------- Visa en plats ----------
async function showPlace(id) {
  const p = places.find(x => x.id === id); if (!p) return;
  const t = TYPES[p.type];
  const rows = [
    p.species && `<b>${esc(p.species)}</b>${p.weight ? ` · ${esc(p.weight)} kg` : ''}${p.length ? ` · ${esc(p.length)} cm` : ''}`,
    p.bait && `Bete: ${esc(p.bait)}`,
    p.depth && `Djup: ${esc(p.depth)} m`,
    p.date && new Date(p.date).toLocaleString('sv-SE', { dateStyle: 'medium', timeStyle: 'short' }),
  ].filter(Boolean).map(r => `<div>${r}</div>`).join('');
  let rel = '';
  if (fix) { const d = distBearing(fix, p); rel = `<div class="meta">${d.nm < 0.1 ? Math.round(d.nm * 1852) + ' m' : d.nm.toFixed(2).replace('.', ',') + ' M'} bort, kurs ${String(Math.round(d.brg)).padStart(3, '0')}°</div>`; }
  openSheet(p.name || t.label, `
    <div class="meta" style="color:${t.color};font-weight:700">${t.label}</div>
    <div class="meta">${fmtPos(p.lat, p.lon)}</div>${rel}
    <div style="margin-top:8px">${rows}</div>
    ${p.notes ? `<p style="white-space:pre-wrap">${esc(p.notes)}</p>` : ''}
    <div class="thumbs" id="spThumbs"></div>
    <div class="actions">
      <button class="btn primary" id="spEdit">Redigera</button>
      <button class="btn" id="spGo">Visa på kartan</button>
      <button class="btn" id="spCopy">Kopiera position</button>
      <a class="btn" id="spSvv" href="https://geokatalog.sjofartsverket.se/kartvisarefyren/" target="_blank" rel="noopener" style="display:inline-flex;align-items:center;text-decoration:none">Visa i Sjöfartsverkets sjökort</a>
    </div>`);
  const box = $('spThumbs');
  for (const pid of p.photos || []) {
    const ph = await DB.getPhoto(pid).catch(() => null); if (!ph) continue;
    const u = URL.createObjectURL(ph.blob); urls.push(u);
    const fig = document.createElement('figure'); fig.innerHTML = `<img alt="Fångstbild" src="${u}">`;
    fig.onclick = () => {
      openSheet(p.name || t.label, `<div class="big"><img alt="Fångstbild"></div><div class="actions"><button class="btn" id="bkBack">Tillbaka</button></div>`);
      const big = URL.createObjectURL(ph.blob); urls.push(big);
      $('sheetBody').querySelector('img').src = big;
      $('bkBack').onclick = () => showPlace(id);
    };
    box.append(fig);
  }
  $('spEdit').onclick = () => editPlace(p, false);
  $('spSvv').addEventListener('click', () => openSvv(p.lat, p.lon, p.name || 'Platsen'));
  $('spGo').onclick = () => { settings.follow = false; btnLocate.classList.remove('on'); map.setView([p.lat, p.lon], Math.max(map.getZoom(), 15)); };
  $('spCopy').onclick = () => navigator.clipboard.writeText(fmtPos(p.lat, p.lon)).then(() => toast('Position kopierad'), () => toast(fmtPos(p.lat, p.lon)));
}

// ---------- Fångstbild: tagga plats från bildens GPS, annars min position ----------
$('photoIn').onchange = async e => {
  const files = [...e.target.files]; e.target.value = '';
  if (!files.length) return;
  const ex = await readExif(files[0]);
  const base = { id: uid(), type: 'fangst', photos: [], date: ex.date || localNow() };
  if (ex.lat != null) {
    toast('Platsen hämtades från bildens GPS-data');
    map.setView([ex.lat, ex.lon], Math.max(map.getZoom(), 14));
    return editPlace({ ...base, lat: ex.lat, lon: ex.lon }, true, files);
  }
  if (fix && Date.now() - fix.t < 120000) {
    toast('Bilden saknar GPS – taggad på din position');
    return editPlace({ ...base, lat: fix.lat, lon: fix.lon }, true, files);
  }
  toast('Bilden saknar GPS – välj platsen på kartan');
  beginPlacing((lat, lon) => editPlace({ ...base, lat, lon }, true, files));
};


// ---------- Öppna Sjöfartsverkets officiella sjökort (kartvisaren Fyren) ----------
// Kartvisaren tar inte emot position i länken, så positionen kopieras för att hitta rätt ställe.
function openSvv(lat, lon, label) {
  const pos = fmtPos(lat, lon);
  const done = () => toast(`${label} ${pos} är kopierad. Leta upp platsen i Sjöfartsverkets sjökort.`);
  try { navigator.clipboard.writeText(pos).then(done, () => toast(`${label}: ${pos}`)); } catch { toast(`${label}: ${pos}`); }
}
$('btnSvv').addEventListener('click', () => {
  if (fix && settings.follow) return openSvv(fix.lat, fix.lon, 'Din position');
  const c = map.getCenter(); openSvv(c.lat, c.lng, 'Kartans mitt');
});

// ---------- Lista med filter och sök ----------
let listFilter = 'alla', listQuery = '';
function showList() {
  const chips = [['alla', 'Alla'], ...Object.entries(TYPES).map(([k, t]) => [k, t.label])]
    .map(([k, l]) => `<button class="chip ${listFilter === k ? 'on' : ''}" data-f="${k}">${l}</button>`).join('');
  openSheet('Mina platser', `
    <input class="inp" id="lq" type="search" placeholder="Sök namn, art, anteckning" value="${esc(listQuery)}">
    <div class="chips">${chips}</div>
    <ul class="list" id="lst"></ul>
    <div class="actions"><button class="btn" id="exp">Exportera</button><label class="btn" style="display:inline-flex;align-items:center">Importera<input type="file" id="imp" accept=".json,application/json" hidden></label></div>
    <p class="meta" data-sync-status></p>`);
  if (window.FeskSync) FeskSync.renderStatus();
  const draw = () => {
    const q = listQuery.toLowerCase();
    const rows = places
      .filter(p => listFilter === 'alla' || p.type === listFilter)
      .filter(p => !q || [p.name, p.species, p.notes, p.bait].join(' ').toLowerCase().includes(q))
      .map(p => ({ p, d: fix ? distBearing(fix, p).nm : null }))
      .sort((a, b) => a.d != null ? a.d - b.d : (b.p.date || '').localeCompare(a.p.date || ''));
    $('lst').innerHTML = rows.length ? rows.map(({ p, d }) => `<li data-id="${esc(p.id)}">
      <span class="dot" style="background:${TYPES[p.type].color}"></span>
      <span class="t"><b>${esc(p.name || TYPES[p.type].label)}</b><span class="meta">${esc([p.species, p.weight && p.weight + ' kg', p.date && p.date.slice(0, 10)].filter(Boolean).join(' · '))}</span></span>
      <span class="d">${d != null ? d.toFixed(1).replace('.', ',') + ' M' : ''}${(p.photos || []).length ? ' · ' + p.photos.length + ' bild' : ''}</span></li>`).join('')
      : `<li class="empty">${places.length ? 'Inget matchar.' : 'Inga platser än. Tryck på <b>Markera</b> eller <b>Fångst</b> för att lägga till din första.'}</li>`;
  };
  draw();
  $('lq').oninput = e => { listQuery = e.target.value; draw(); };
  $('sheetBody').querySelectorAll('.chip').forEach(c => c.onclick = () => { listFilter = c.dataset.f; showList(); });
  $('lst').onclick = e => { const li = e.target.closest('li[data-id]'); if (li) { const p = places.find(x => x.id === li.dataset.id); map.setView([p.lat, p.lon], Math.max(map.getZoom(), 14)); showPlace(p.id); } };
  $('exp').onclick = exportAll;
  $('imp').onchange = importAll;
}
$('btnList').onclick = showList;

const blobToData = b => new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); });
async function exportAll() {
  if (curTrack) await saveTrack(curTrack);
  const out = { app: 'FeskApp', version: 2, exported: new Date().toISOString(), places: [], photos: [], tracks: tracks.filter(t => t.points.length > 1) };
  for (const p of places) {
    out.places.push(p);
    for (const id of p.photos || []) { const ph = await DB.getPhoto(id).catch(() => null); if (ph) out.photos.push({ id, placeId: p.id, name: ph.name, data: await blobToData(ph.blob) }); }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(out)], { type: 'application/json' }));
  a.download = `feskapp-${new Date().toLocaleDateString('sv-SE')}.json`;
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  toast(`Exporterade ${out.places.length} platser, ${out.photos.length} bilder och ${out.tracks.length} rutter`);
}
async function importAll(e) {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try {
    const data = JSON.parse(await f.text());
    if (!Array.isArray(data.places)) throw new Error('fel filformat');
    for (const ph of data.photos || []) await DB.putPhoto({ id: ph.id, placeId: ph.placeId, name: ph.name, blob: await (await fetch(ph.data)).blob() });
    for (const p of data.places) if (TYPES[p.type] && isFinite(p.lat) && isFinite(p.lon)) await DB.putPlace(p);
    let nt = 0;
    for (const t of data.tracks || []) if (t && t.id && Array.isArray(t.points) && t.points.length > 1 && !tracks.some(x => x.id === t.id)) { await DB.putTrack(t); tracks.push(t); drawTrack(t); nt++; }
    await loadPlaces(); showList(); toast(`Importerade ${data.places.length} platser${nt ? ` och ${nt} rutter` : ''}`);
  } catch (err) { toast('Kunde inte importera: ' + err.message); }
}

// ---------- Rutter: spara var båten åkt, en färg per tur ----------
const TRACK_COLORS = ['#e6194b', '#f58231', '#8e24aa', '#2e7d32', '#00838f', '#d4a000', '#6d4c41', '#3949ab', '#ad1457', '#000000'];
let tracks = [], curTrack = null, lastSave = 0, wakeLock = null;
const trackLines = new Map();
const tPt = a => ({ lat: a[0], lon: a[1] });
const fmtNm = nm => nm < 0.1 ? Math.round(nm * 1852) + ' m' : nm.toFixed(1).replace('.', ',') + ' M';
function fmtDur(ms) { const m = Math.round(ms / 60000), h = Math.floor(m / 60); return h ? `${h} h ${m % 60} min` : `${m} min`; }
const fmtWhen = t => new Date(t.start).toLocaleString('sv-SE', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
  + '–' + new Date(t.end).toLocaleTimeString('sv-SE', { hour: '2-digit', minute: '2-digit' });

function drawTrack(t) {
  const old = trackLines.get(t.id); if (old) { map.removeLayer(old); trackLines.delete(t.id); }
  if (!tracks.includes(t) || (!settings.showTracks && t !== curTrack) || !t.points.length) return;
  const line = L.polyline(t.points.map(p => [p[0], p[1]]), { color: t.color, weight: 4, opacity: .85 })
    .on('click', () => showTrack(t.id)).addTo(map);
  trackLines.set(t.id, line);
}
async function loadTracks() {
  try { tracks = await DB.allTracks(); } catch { tracks = []; }
  if (curTrack) { tracks = tracks.filter(t => t.id !== curTrack.id); tracks.push(curTrack); } // pågående tur behålls som den är
  trackLines.forEach(l => map.removeLayer(l)); trackLines.clear();
  tracks.forEach(drawTrack);
}
function saveTrack(t) {
  lastSave = Date.now();
  return DB.putTrack(t).catch(err => toast('Kunde inte spara rutten: ' + err.message));
}
function newTrack() {
  const n = store.get('trackN', tracks.length); store.set('trackN', n + 1);
  const now = Date.now();
  return { id: uid(), start: now, end: now, color: TRACK_COLORS[n % TRACK_COLORS.length], points: [], nm: 0 };
}
function updTrackBtn() {
  const b = $('btnTrack');
  b.classList.toggle('rec', !!curTrack);
  $('trackLbl').textContent = curTrack ? 'Spelar in' : 'Rutt';
  b.title = curTrack ? 'Rutten sparas – tryck för att stänga av' : 'Rutter – spara var båten åkt';
}
async function keepAwake() { // håller skärmen tänd så att GPS:en fortsätter under inspelning
  try {
    if (curTrack && !wakeLock && 'wakeLock' in navigator && document.visibilityState === 'visible') {
      wakeLock = await navigator.wakeLock.request('screen');
      wakeLock.addEventListener('release', () => { wakeLock = null; });
    }
  } catch {}
}
function startRecording() {
  settings.track = true; store.set('settings', settings);
  // Laddades appen om mitt i en tur (inom 30 min) fortsätter samma tur, annars börjar en ny med ny färg.
  const open = tracks.find(t => t.id === store.get('openTrack'));
  curTrack = open && Date.now() - open.end < 30 * 60000 ? open : newTrack();
  if (!tracks.includes(curTrack)) tracks.push(curTrack);
  store.set('openTrack', curTrack.id);
  startWatch(); keepAwake(); updTrackBtn();
  if (fix && Date.now() - fix.t < 30000) addTrackPoint(fix);
}
async function stopRecording() {
  settings.track = false; store.set('settings', settings); store.set('openTrack', null);
  const t = curTrack; curTrack = null;
  if (wakeLock) { wakeLock.release().catch(() => {}); wakeLock = null; }
  if (t) {
    if (t.points.length < 2) { tracks = tracks.filter(x => x !== t); await DB.delTrack(t.id).catch(() => {}); }
    else await saveTrack(t);
    drawTrack(t);
  }
  updTrackBtn();
}
function addTrackPoint(f) {
  if (!curTrack || !f || f.acc > 50) return; // hoppa över osäkra positioner
  const pts = curTrack.points, last = pts[pts.length - 1];
  let d = 0;
  if (last) {
    d = distBearing(tPt(last), f).nm;
    if (d * 1852 < Math.max(10, f.acc / 2)) return;          // står still eller GPS-brus
    const h = (f.t - last[2]) / 3600000;
    if (h > 0 && d / h > 60) return;                           // orimligt hopp (> 60 knop)
  }
  pts.push([+f.lat.toFixed(6), +f.lon.toFixed(6), f.t]);
  curTrack.nm += d; curTrack.end = f.t;
  const line = trackLines.get(curTrack.id);
  line ? line.addLatLng([f.lat, f.lon]) : drawTrack(curTrack);
  if (Date.now() - lastSave > 15000) saveTrack(curTrack);
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') keepAwake();
  else if (curTrack) saveTrack(curTrack);
});
window.addEventListener('pagehide', () => { if (curTrack) saveTrack(curTrack); });

function showTracks() {
  const list = [...tracks].filter(t => t.points.length > 1 || t === curTrack).sort((a, b) => b.start - a.start);
  const status = curTrack
    ? `Spelar in sedan ${new Date(curTrack.start).toLocaleTimeString('sv-SE', { hour: '2-digit', minute: '2-digit' })} · ${fmtNm(curTrack.nm)}`
    : 'Av – tryck för att börja spara turen';
  openSheet('Rutter', `
    <label class="switch"><input type="checkbox" id="trRec" ${curTrack ? 'checked' : ''}>
      <span><b>Spara min rutt</b><span class="meta">${status}</span></span></label>
    <label class="f" style="display:flex;gap:10px;align-items:center;color:var(--ink);font-size:16px"><input type="checkbox" id="trShow" ${settings.showTracks ? 'checked' : ''}> Visa sparade rutter på kartan</label>
    <p class="note">Ha appen öppen när du spelar in. Skärmen hålls tänd om telefonen tillåter det. Släcks skärmen eller byter du app slutar telefonen ge position, och rutten fortsätter när du öppnar appen igen.</p>
    <ul class="list" id="trList">${list.length ? list.map(t => `<li data-id="${esc(t.id)}">
      <span class="dot" style="background:${t.color}"></span>
      <span class="t"><b>${esc(fmtWhen(t))}</b><span class="meta">${fmtNm(t.nm)} · ${fmtDur(t.end - t.start)}${t === curTrack ? ' · pågår' : ''}</span></span></li>`).join('')
      : '<li class="empty">Inga sparade turer än.</li>'}</ul>`);
  $('trRec').onchange = async e => { e.target.checked ? startRecording() : await stopRecording(); showTracks(); toast(curTrack ? 'Rutten sparas nu' : 'Ruttinspelning av'); };
  $('trShow').onchange = e => { settings.showTracks = e.target.checked; store.set('settings', settings); tracks.forEach(drawTrack); };
  $('trList').onclick = e => { const li = e.target.closest('li[data-id]'); if (li) showTrack(li.dataset.id); };
}
function showTrack(id) {
  const t = tracks.find(x => x.id === id); if (!t) return;
  const h = (t.end - t.start) / 3600000;
  openSheet('Båttur', `
    <div class="meta" style="color:${t.color};font-weight:700">● ${esc(fmtWhen(t))}</div>
    <div style="margin-top:6px">${fmtNm(t.nm)} på ${fmtDur(t.end - t.start)}${h > 0.05 ? ` · snitt ${(t.nm / h).toFixed(1).replace('.', ',')} kn` : ''}</div>
    <label class="f" for="trColor">Färg</label><input type="color" id="trColor" value="${t.color}" style="width:64px;height:44px;border:0;background:none">
    <div class="actions">
      <button class="btn primary" id="trGo">Visa på kartan</button>
      <button class="btn" id="trBack">Alla rutter</button>
      ${t === curTrack ? '' : '<button class="btn danger" id="trDel">Ta bort</button>'}
    </div>`);
  $('trColor').onchange = e => { t.color = e.target.value; saveTrack(t); drawTrack(t); };
  $('trGo').onclick = () => {
    if (!settings.showTracks && t !== curTrack) { settings.showTracks = true; store.set('settings', settings); tracks.forEach(drawTrack); }
    settings.follow = false; btnLocate.classList.remove('on');
    map.fitBounds(L.latLngBounds(t.points.map(p => [p[0], p[1]])), { padding: [40, 40] }); closeSheet();
  };
  $('trBack').onclick = showTracks;
  if (t !== curTrack) $('trDel').onclick = async () => {
    await DB.delTrack(t.id).catch(() => {});
    tracks = tracks.filter(x => x !== t); drawTrack(t); showTracks(); toast('Rutten borttagen');
  };
}
$('btnTrack').onclick = showTracks;

// ---------- Lagerval ----------
$('btnLayers').onclick = () => {
  openSheet('Kartlager', `
    ${Object.entries(BASES).map(([k, b]) => `<label class="f" style="display:flex;gap:10px;align-items:center;color:var(--ink);font-size:16px"><input type="radio" name="base" value="${k}" ${settings.base === k ? 'checked' : ''}> ${b.label}</label>`).join('')}
    <label class="f" style="display:flex;gap:10px;align-items:center;color:var(--ink);font-size:16px"><input type="checkbox" id="lySea" ${settings.seamarks ? 'checked' : ''}> Sjömärken, fyrar och prickar (OpenSeaMap)</label>
    <h3 style="margin:18px 0 4px;font-size:16px">Sjöfartsverkets sjökort (WMS)</h3>
    <p class="meta">Kräver avtal med Sjöfartsverket för publik visning. Fyll i adress och lagernamn från ert avtal.</p>
    <label class="f" for="lyUrl">WMS-adress</label><input class="inp" id="lyUrl" value="${esc(settings.svvUrl)}" placeholder="https://…/wms">
    <label class="f" for="lyLay">Lager</label><input class="inp" id="lyLay" value="${esc(settings.svvLayers)}" placeholder="lagernamn, kommaseparerat">
    <label class="f" style="display:flex;gap:10px;align-items:center;color:var(--ink);font-size:16px"><input type="checkbox" id="lySvv" ${settings.svvOn ? 'checked' : ''}> Visa Sjöfartsverkets sjökort</label>
    <div class="actions"><button class="btn primary" id="lyOk">Använd</button></div>`);
  $('lyOk').onclick = () => {
    settings.base = document.querySelector('input[name=base]:checked').value;
    settings.seamarks = $('lySea').checked;
    settings.svvUrl = $('lyUrl').value.trim(); settings.svvLayers = $('lyLay').value.trim(); settings.svvOn = $('lySvv').checked;
    applyLayers(); closeSheet();
  };
};

window.FeskUI = { openSheet, closeSheet, toast, esc };
window.FeskApp = { reloadPlaces: loadPlaces, reloadTracks: loadTracks };
loadPlaces();
loadTracks().then(() => { if (settings.track) startRecording(); });
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
}
