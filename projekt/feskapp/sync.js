// Synkning av platser, rutter och bilder med kontot i Supabase.
// Enheten är huvudkällan och fungerar utan nät; när man är inloggad hämtas ändringar från molnet och egna ändringar skickas upp.
// Vid krock vinner den senast ändrade versionen av posten. Bilder ligger i den privata bucketen `photos` under <user_id>/<bild-id>.
{
const { sb } = window.Fesk;
const { toast, openSheet, closeSheet } = window.FeskUI;
const $ = id => document.getElementById(id);
const ls = {
  get(k, d) { try { const v = localStorage.getItem('feskapp.' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('feskapp.' + k, JSON.stringify(v)); } catch {} },
};
const STORE = { place: 'places', track: 'tracks', photo: 'photos' };
const ver = r => r.updated || 1;
const dirty = r => r._s !== ver(r);
const photoPath = (uid, id) => `${uid}/${id}`;
const OVERLAP = 2 * 60 * 1000; // hämta lite bakåt i tiden så att inget missas vid samtidiga skrivningar

let user = null, running = false, again = false, timer = null, paused = false;
const state = { last: ls.get('lastSync', null), error: null, pending: 0 };

// Posten som den ska lagras i molnet (utan lokala fält och bildens Blob)
function toData(kind, r) {
  const { _s, updated, blob, ...rest } = r;
  if (kind === 'photo') return { placeId: r.placeId, name: r.name || '', type: blob && blob.type || 'image/jpeg' };
  return rest;
}

async function countPending() {
  let n = DB.tombs().length;
  for (const st of DB.STORES) n += (await DB.all(st)).filter(dirty).length;
  state.pending = n; return n;
}

// ---------- Hämta från molnet ----------
async function pull() {
  const since = ls.get('pullAt', null);
  const from = since ? new Date(new Date(since).getTime() - OVERLAP).toISOString() : '1970-01-01T00:00:00Z';
  let maxAt = since, changed = { places: false, tracks: false }, failed = false, page = 0;
  for (;;) {
    const { data, error } = await sb.from('items').select('kind,id,updated,deleted,data,server_at')
      .gt('server_at', from).order('server_at').order('kind').order('id').range(page * 500, page * 500 + 499);
    if (error) throw error;
    for (const row of data) {
      try { if (await applyRemote(row)) changed[STORE[row.kind] === 'tracks' ? 'tracks' : 'places'] = true; }
      catch { failed = true; }
      if (!maxAt || row.server_at > maxAt) maxAt = row.server_at;
    }
    if (data.length < 500) break;
    page++;
  }
  if (!failed && maxAt) ls.set('pullAt', maxAt);
  return changed;
}

async function applyRemote(row) {
  const st = STORE[row.kind]; if (!st) return false;
  const tomb = DB.tombs().find(t => t.kind === row.kind && t.id === row.id);
  if (tomb) {
    if (row.deleted || row.updated <= tomb.t) return false;      // vår borttagning är nyare – skickas strax
    DB.setTombs(DB.tombs().filter(t => t !== tomb && !(t.kind === row.kind && t.id === row.id)));
  }
  const local = await DB.get(st, row.id);
  if (local && dirty(local) && ver(local) >= row.updated) return false; // lokal ändring är nyare
  if (local && ver(local) === row.updated && !row.deleted) { if (dirty(local)) await DB.markSynced(st, row.id, row.updated); return false; }
  if (row.deleted) { if (!local) return false; await DB.delRemote(st, row.id); return true; }
  let rec;
  if (row.kind === 'photo') {
    const { data: blob, error } = await sb.storage.from('photos').download(photoPath(user.id, row.id));
    if (error) throw error;
    rec = { id: row.id, placeId: row.data.placeId, name: row.data.name, blob };
  } else {
    rec = { ...row.data, id: row.id };
  }
  rec.updated = row.updated; rec._s = row.updated;
  await DB.putRemote(st, rec);
  return row.kind !== 'photo' || !!local;
}

// ---------- Skicka till molnet ----------
async function push() {
  // Borttagningar
  const tombs = DB.tombs();
  if (tombs.length) {
    const rows = tombs.map(t => ({ user_id: user.id, kind: t.kind, id: t.id, updated: t.t, deleted: true, data: null }));
    const { error } = await sb.from('items').upsert(rows, { onConflict: 'user_id,kind,id' });
    if (error) throw error;
    const photos = tombs.filter(t => t.kind === 'photo').map(t => photoPath(user.id, t.id));
    if (photos.length) await sb.storage.from('photos').remove(photos);
    const sent = new Set(tombs.map(t => t.kind + ':' + t.id + ':' + t.t));
    DB.setTombs(DB.tombs().filter(t => !sent.has(t.kind + ':' + t.id + ':' + t.t)));
  }
  // Bilder först, så att en plats aldrig pekar på en bild som saknas i molnet
  for (const ph of (await DB.all('photos')).filter(dirty)) {
    if (!ph.blob || ph.blob.size > 50 * 1024 * 1024) continue; // för stor för lagringen i kontot – stannar på enheten
    const v = ver(ph);
    const up = await sb.storage.from('photos').upload(photoPath(user.id, ph.id), ph.blob, { upsert: true, contentType: ph.blob.type || 'image/jpeg' });
    if (up.error) throw up.error;
    const { error } = await sb.from('items').upsert({ user_id: user.id, kind: 'photo', id: ph.id, updated: v, deleted: false, data: toData('photo', ph) }, { onConflict: 'user_id,kind,id' });
    if (error) throw error;
    await DB.markSynced('photos', ph.id, v);
  }
  for (const [kind, st] of [['place', 'places'], ['track', 'tracks']]) {
    const list = (await DB.all(st)).filter(dirty);
    for (let i = 0; i < list.length; i += 50) {
      const chunk = list.slice(i, i + 50);
      const rows = chunk.map(r => ({ user_id: user.id, kind, id: r.id, updated: ver(r), deleted: false, data: toData(kind, r) }));
      const { error } = await sb.from('items').upsert(rows, { onConflict: 'user_id,kind,id' });
      if (error) throw error;
      for (const r of chunk) await DB.markSynced(st, r.id, ver(r));
    }
  }
}

// ---------- Körning ----------
async function run() {
  if (!user || paused) return;
  if (running) { again = true; return; }
  running = true;
  try {
    do {
      again = false;
      const changed = await pull();
      await push();
      if (changed.places) await window.FeskApp.reloadPlaces();
      if (changed.tracks) await window.FeskApp.reloadTracks();
    } while (again && user);
    state.last = new Date().toISOString(); state.error = null; ls.set('lastSync', state.last);
  } catch (e) {
    state.error = navigator.onLine === false ? 'Ingen uppkoppling' : (e && e.message) || 'Synkningen misslyckades';
  } finally {
    running = false;
    await countPending().catch(() => {});
    renderStatus();
  }
}
// Efter en lokal ändring: synka strax. Under ruttinspelning sparas rutten ofta, då räcker det en gång i minuten.
function soon(store) {
  if (!user) return;
  const delay = store === 'tracks' ? 60000 : 3000;
  if (timer && store === 'tracks') return;
  clearTimeout(timer); timer = setTimeout(() => { timer = null; run(); }, delay);
}
DB.onChange(soon);
window.addEventListener('online', () => run());
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') run(); });
setInterval(() => { if (document.visibilityState === 'visible') run(); }, 5 * 60000);

// ---------- Vems data ligger på enheten? ----------
async function hasLocalData() {
  for (const st of DB.STORES) if ((await DB.all(st)).length) return true;
  return false;
}
async function signedIn(u) {
  if (user && user.id === u.id) return run();
  const owner = ls.get('owner', null);
  if (owner && owner !== u.id && await hasLocalData()) {
    paused = true;
    const unsynced = await countPending();
    openSheet('Data från ett annat konto', `
      <p>Platserna och rutterna på den här enheten hör till ett annat konto.${unsynced ? ` <b>${unsynced} ändringar har inte synkats</b> och försvinner om du byter.` : ' Allt är redan sparat i det kontot.'}</p>
      <p class="meta">Vill du spara en kopia först: välj Avbryt, öppna Platser och tryck Ladda ner backup.</p>
      <div class="actions"><button class="btn primary" id="syUse">Visa ${u.username ? 'mina' : 'kontots'} platser</button><button class="btn" id="syNo">Avbryt och logga ut</button></div>`);
    $('syUse').onclick = async () => {
      await DB.clearAll(); ls.set('pullAt', null); ls.set('owner', u.id);
      await window.FeskApp.reloadPlaces(); await window.FeskApp.reloadTracks();
      paused = false; user = u; closeSheet(); toast('Hämtar dina platser …'); run();
    };
    $('syNo').onclick = async () => { paused = false; closeSheet(); await sb.auth.signOut(); toast('Du är utloggad'); };
    return;
  }
  const first = !owner && await hasLocalData();
  if (owner !== u.id) { ls.set('owner', u.id); ls.set('pullAt', null); }
  user = u;
  if (first) toast('Dina platser, rutter och bilder sparas nu i ditt konto');
  run();
}
function signedOut() { user = null; clearTimeout(timer); timer = null; renderStatus(); }

// Konto borttaget: ta bort bilderna i molnet först (posterna försvinner med kontot)
async function deleteCloudPhotos() {
  if (!user) return;
  for (;;) {
    const { data, error } = await sb.storage.from('photos').list(user.id, { limit: 1000 });
    if (error || !data.length) break;
    const { error: e2 } = await sb.storage.from('photos').remove(data.map(f => `${user.id}/${f.name}`));
    if (e2) break;
  }
}
function forgetOwner() { ls.set('owner', null); ls.set('pullAt', null); for (const st of DB.STORES) DB.all(st).then(l => l.forEach(r => { delete r._s; DB.putRemote(st, r); })); DB.setTombs([]); }

// ---------- Status (visas i profilen och listan) ----------
function statusText() {
  if (!user) return 'Logga in för att spara platser, rutter och bilder i ditt konto.';
  if (running) return 'Synkar …';
  const when = state.last ? new Date(state.last).toLocaleString('sv-SE', { dateStyle: 'short', timeStyle: 'short' }) : null;
  if (state.error) return `Ej synkat: ${state.error}.${state.pending ? ` ${state.pending} ändringar väntar.` : ''}`;
  if (state.pending) return `${state.pending} ändringar väntar på att skickas.`;
  return when ? `Sparat i ditt konto · synkat ${when}` : 'Sparas i ditt konto.';
}
function renderStatus() { document.querySelectorAll('[data-sync-status]').forEach(el => { el.textContent = statusText(); }); }

window.FeskSync = { signedIn, signedOut, run, statusText, renderStatus, deleteCloudPhotos, forgetOwner, get user() { return user; } };
}
