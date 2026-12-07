// Admin via Supabase: lista och sök användare, spärra/häv spärr, ändra roll, nytt tillfälligt lösenord, ta bort.
{
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = s => s ? new Date(s).toLocaleString('sv-SE', { dateStyle: 'short', timeStyle: 'short' }) : '–';
const { sb, must, profile } = window.Fesk || {};
let me = null, users = [], q = '';

function show(which) {
  ['gate', 'denied', 'panel'].forEach(id => $(id).hidden = id !== which);
  $('logout').hidden = which === 'gate';
  $('who').textContent = me && which !== 'gate' ? `${me.username} (${me.role === 'admin' ? 'admin' : 'användare'})` : '';
  if (which === 'gate') setTimeout(() => $('lEmail').focus(), 0);
}

async function start() {
  if (!sb) { show('gate'); $('lf').querySelector('.err').textContent = 'Kunde inte ansluta. Kontrollera uppkopplingen och ladda om sidan.'; return; }
  me = await profile().catch(() => null);
  if (!me) return show('gate');
  if (me.role !== 'admin' || me.blocked) { $('deniedName').textContent = me.username; return show('denied'); }
  show('panel'); load();
}

$('lf').onsubmit = async e => {
  e.preventDefault();
  const f = e.target, err = f.querySelector('.err'); err.textContent = '';
  try {
    await must(sb.auth.signInWithPassword({ email: f.email.value.trim().toLowerCase(), password: f.password.value }));
    f.password.value = '';
    const p = await profile();
    if (p && p.mustChangePassword) { err.textContent = 'Kontot har ett tillfälligt lösenord. Byt det i appen först (Konto-knappen).'; return; }
    start();
  } catch (x) { err.textContent = x.message; }
};
$('logout').onclick = async () => { await sb.auth.signOut(); me = null; show('gate'); };

let loadT;
async function load() {
  try {
    users = await must(sb.rpc('admin_list_users', { q }));
    const all = q ? await must(sb.rpc('admin_list_users', { q: '' })) : users;
    $('stats').innerHTML = `
      <div class="stat"><b>${all.length}</b><span>användare</span></div>
      <div class="stat"><b>${all.filter(u => u.role === 'admin').length}</b><span>administratörer</span></div>
      <div class="stat ${all.some(u => u.blocked) ? 'warn' : ''}"><b>${all.filter(u => u.blocked).length}</b><span>spärrade</span></div>`;
    render();
  } catch (e) { $('tableBox').innerHTML = `<div class="card empty">${esc(e.message)}</div>`; }
}
$('q').oninput = e => { q = e.target.value.trim(); clearTimeout(loadT); loadT = setTimeout(load, 250); };
$('refresh').onclick = load;

function render() {
  if (!users.length) { $('tableBox').innerHTML = `<div class="card empty">${q ? 'Ingen användare matchar sökningen.' : 'Inga användare än.'}</div>`; return; }
  $('tableBox').innerHTML = `<table>
    <thead><tr><th>Användare</th><th>Roll och status</th><th>Skapad</th><th>Senast inloggad</th><th>Åtgärder</th></tr></thead>
    <tbody>${users.map((u, i) => {
      const self = u.id === me.id;
      return `<tr data-i="${i}">
        <td class="name"><b>${esc(u.username)}${self ? ' (du)' : ''}</b><span>${esc(u.email)}</span></td>
        <td><span class="badge ${u.role === 'admin' ? 'b-admin' : 'b-user'}">${u.role === 'admin' ? 'Admin' : 'Användare'}</span>${u.blocked ? '<span class="badge b-blocked">Spärrad</span>' : ''}${u.must_change_password ? '<span class="badge b-temp">Tillfälligt lösenord</span>' : ''}${u.email_confirmed ? '' : '<span class="badge b-temp">E-post ej bekräftad</span>'}</td>
        <td class="num" data-l="Skapad">${esc(fmt(u.created_at))}</td>
        <td class="num" data-l="Senast inloggad">${esc(fmt(u.last_sign_in_at))}</td>
        <td><div class="acts">
          <button class="btn" data-a="block" ${self ? 'disabled title="Du kan inte spärra dig själv"' : ''}>${u.blocked ? 'Häv spärr' : 'Spärra'}</button>
          <button class="btn" data-a="role" ${self ? 'disabled title="Du kan inte ändra din egen roll"' : ''}>${u.role === 'admin' ? 'Ta bort admin' : 'Gör till admin'}</button>
          <button class="btn" data-a="reset">Nytt lösenord</button>
          <button class="btn danger" data-a="delete" ${self ? 'disabled' : ''}>Ta bort</button>
        </div></td></tr>`;
    }).join('')}</tbody></table>`;
}

$('tableBox').onclick = e => {
  const b = e.target.closest('button[data-a]'); if (!b || b.disabled) return;
  const u = users[+b.closest('tr').dataset.i]; if (!u) return;
  const name = `<b>${esc(u.username)}</b> (${esc(u.email)})`;
  ({
    block: () => confirmDo(u.blocked ? 'Häv spärr?' : 'Spärra användare?',
      u.blocked ? `${name} kan logga in igen.` : `${name} loggas ut och kan inte logga in förrän spärren hävs.`,
      u.blocked ? 'Häv spärr' : 'Spärra', !u.blocked, () => must(sb.rpc('admin_set_blocked', { target: u.id, block: !u.blocked }))),
    role: () => confirmDo(u.role === 'admin' ? 'Ta bort admin-roll?' : 'Gör till administratör?',
      u.role === 'admin' ? `${name} blir vanlig användare.` : `${name} får full åtkomst till admin-delen, inklusive att hantera andra användare.`,
      u.role === 'admin' ? 'Ta bort admin' : 'Gör till admin', false, () => must(sb.rpc('admin_set_role', { target: u.id, new_role: u.role === 'admin' ? 'user' : 'admin' }))),
    reset: () => confirmDo('Sätt nytt lösenord?',
      `${name} får ett tillfälligt lösenord och loggas ut. Vid nästa inloggning måste ett eget lösenord väljas. Användaren kan också själv välja "Glömt lösenordet?" i appen.`,
      'Skapa lösenord', false, async () => { const pw = await must(sb.rpc('admin_reset_password', { target: u.id })); showTemp(u, pw); return 'keep'; }),
    delete: () => confirmDo('Ta bort användare?', `${name} tas bort för gott. Det går inte att ångra.`,
      'Ta bort', true, () => must(sb.rpc('admin_delete_user', { target: u.id }))),
  })[b.dataset.a]();
};

const dlg = $('dlg');
function dialog(title, html, buttons) {
  $('dTitle').textContent = title; $('dBody').innerHTML = html; $('dErr').textContent = '';
  $('dActs').innerHTML = ''; buttons.forEach(b => $('dActs').append(b));
  if (!dlg.open) dlg.showModal();
}
function btn(label, cls, fn) { const b = document.createElement('button'); b.className = 'btn ' + cls; b.textContent = label; b.onclick = fn; return b; }
function confirmDo(title, html, okLabel, danger, action) {
  const ok = btn(okLabel, danger ? 'danger' : 'primary', async () => {
    ok.disabled = true;
    try { const r = await action(); if (r !== 'keep') dlg.close(); load(); }
    catch (e) { $('dErr').textContent = e.message; ok.disabled = false; }
  });
  dialog(title, `<p style="margin:0">${html}</p>`, [btn('Avbryt', '', () => dlg.close()), ok]);
}
function showTemp(u, pw) {
  const copy = btn('Kopiera', '', () => navigator.clipboard.writeText(pw).then(() => copy.textContent = 'Kopierat', () => copy.textContent = 'Markera och kopiera'));
  const box = document.createElement('input');
  box.className = 'inp'; box.readOnly = true; box.value = pw;
  box.style.cssText = 'font:600 20px/1 ui-monospace,Menlo,monospace;letter-spacing:1px;text-align:center';
  box.onfocus = () => box.select();
  dialog('Tillfälligt lösenord', `<p style="margin:0 0 10px">Ge lösenordet till <b>${esc(u.username)}</b> på ett säkert sätt. Det visas bara nu.</p>`,
    [copy, btn('Klar', 'primary', () => dlg.close())]);
  $('dBody').append(box);
}

start();
}
