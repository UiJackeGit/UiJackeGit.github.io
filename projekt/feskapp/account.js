// Konto: registrera (användarnamn, e-post, lösenord), logga in, profil, byt lösenord, ta bort konto.
{
const { openSheet, closeSheet, toast, esc } = window.FeskUI;
const $ = id => document.getElementById(id);
let me = null, serverOk = true;

async function api(method, url, body) {
  let r;
  try {
    r = await fetch(url, { method, credentials: 'same-origin', headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined });
  } catch { throw new Error('Ingen kontakt med servern. Kontrollera uppkopplingen.'); }
  const data = await r.json().catch(() => { throw new Error('Servern svarade inte som väntat.'); });
  if (!r.ok) throw new Error(data.error || 'Något gick fel.');
  return data;
}
window.FeskApi = api;

function setMe(u) {
  me = u;
  const b = $('btnAccount');
  b.classList.toggle('in', !!u);
  $('acctName').textContent = u ? u.username : 'Logga in';
  b.setAttribute('aria-label', u ? `Konto: ${u.username}` : 'Logga in');
}

// Hjälp för formulär i bottenarket: kör fn, visa fel i .err
function bind(formId, fn) {
  const f = $(formId), err = f.querySelector('.err'), btn = f.querySelector('button[type=submit]');
  f.onsubmit = async e => {
    e.preventDefault(); err.textContent = ''; btn.disabled = true;
    try { await fn(f); } catch (x) { err.textContent = x.message; } finally { btn.disabled = false; }
  };
}

function showLogin(tab = 'login') {
  if (!serverOk) return openSheet('Konto', `<p>Konton kräver FeskApp-servern. Starta appen med <b>npm start</b> (se README) så fungerar inloggningen.</p><p class="meta">Kartan och dina platser fungerar ändå på den här enheten.</p>`);
  const login = tab === 'login';
  openSheet(login ? 'Logga in' : 'Skapa konto', `
    <div class="tabs" role="tablist">
      <button class="chip ${login ? 'on' : ''}" id="tLogin" role="tab" aria-selected="${login}">Logga in</button>
      <button class="chip ${login ? '' : 'on'}" id="tReg" role="tab" aria-selected="${!login}">Skapa konto</button>
    </div>
    <form id="af" novalidate>
      ${login ? '' : `<label class="f" for="aUser">Användarnamn</label>
      <input class="inp" id="aUser" name="username" autocomplete="username" required minlength="2" maxlength="24" placeholder="t.ex. gaddjagarn">`}
      <label class="f" for="aEmail">E-post</label>
      <input class="inp" id="aEmail" name="email" type="email" autocomplete="email" required>
      <label class="f" for="aPw">Lösenord</label>
      <input class="inp" id="aPw" name="password" type="password" autocomplete="${login ? 'current-password' : 'new-password'}" required minlength="8">
      ${login ? '' : '<p class="meta">Minst 8 tecken.</p>'}
      <p class="err" role="alert"></p>
      <div class="actions"><button class="btn primary" type="submit">${login ? 'Logga in' : 'Skapa konto'}</button></div>
    </form>`);
  $('tLogin').onclick = () => showLogin('login');
  $('tReg').onclick = () => showLogin('register');
  bind('af', async f => {
    const body = { email: f.email.value, password: f.password.value };
    if (!login) body.username = f.username.value;
    const { user } = await api('POST', login ? '/api/login' : '/api/register', body);
    setMe(user);
    if (user.mustChangePassword) return showChangePassword(true);
    toast(login ? `Välkommen tillbaka, ${user.username}!` : `Kontot är skapat. Välkommen, ${user.username}!`);
    closeSheet();
  });
  $(login ? 'aEmail' : 'aUser').focus();
}

function showProfile() {
  const since = new Date(me.createdAt.replace(' ', 'T') + 'Z').toLocaleDateString('sv-SE', { dateStyle: 'long' });
  openSheet(me.username, `
    <div class="meta">${esc(me.email)}${me.role === 'admin' ? ' · <b>Administratör</b>' : ''}</div>
    <div class="meta">Medlem sedan ${esc(since)}</div>
    ${me.role === 'admin' ? '<div class="actions"><a class="btn primary" href="admin.html" style="display:inline-flex;align-items:center;text-decoration:none">Öppna admin</a></div>' : ''}
    <form id="uf" style="margin-top:12px">
      <label class="f" for="uName">Användarnamn</label>
      <input class="inp" id="uName" name="username" value="${esc(me.username)}" autocomplete="username" maxlength="24">
      <p class="err" role="alert"></p>
      <div class="actions"><button class="btn" type="submit">Spara namn</button></div>
    </form>
    <div class="actions">
      <button class="btn" id="pChange">Byt lösenord</button>
      <button class="btn" id="pOut">Logga ut</button>
      <button class="btn danger" id="pDel">Ta bort konto</button>
    </div>
    <p class="meta">Platser och bilder sparas än så länge på den här enheten och följer inte med kontot.</p>`);
  bind('uf', async f => { const { user } = await api('PATCH', '/api/me', { username: f.username.value }); setMe(user); toast('Användarnamnet är sparat'); showProfile(); });
  $('pChange').onclick = () => showChangePassword(false);
  $('pOut').onclick = async () => { try { await api('POST', '/api/logout'); } catch {} setMe(null); closeSheet(); toast('Du är utloggad'); };
  $('pDel').onclick = showDelete;
}

function showChangePassword(forced) {
  openSheet('Byt lösenord', `
    ${forced ? '<p class="note">Du loggade in med ett tillfälligt lösenord. Välj ett eget innan du fortsätter.</p>' : ''}
    <form id="cf">
      <input type="text" name="username" value="${esc(me.email)}" autocomplete="username" hidden>
      <label class="f" for="cCur">${forced ? 'Tillfälligt lösenord' : 'Nuvarande lösenord'}</label>
      <input class="inp" id="cCur" name="current" type="password" autocomplete="current-password" required>
      <label class="f" for="cNew">Nytt lösenord</label>
      <input class="inp" id="cNew" name="password" type="password" autocomplete="new-password" required minlength="8">
      <label class="f" for="cNew2">Upprepa nytt lösenord</label>
      <input class="inp" id="cNew2" name="password2" type="password" autocomplete="new-password" required minlength="8">
      <p class="err" role="alert"></p>
      <div class="actions"><button class="btn primary" type="submit">Spara lösenord</button>${forced ? '' : '<button class="btn" type="button" id="cBack">Tillbaka</button>'}</div>
    </form>`);
  if (!forced) $('cBack').onclick = showProfile;
  bind('cf', async f => {
    if (f.password.value !== f.password2.value) throw new Error('De nya lösenorden är inte likadana.');
    const { user } = await api('POST', '/api/me/password', { current: f.current.value, password: f.password.value });
    setMe(user); toast('Lösenordet är bytt'); forced ? closeSheet() : showProfile();
  });
}

function showDelete() {
  openSheet('Ta bort konto?', `
    <p>Kontot <b>${esc(me.username)}</b> tas bort för gott. Platserna på den här enheten ligger kvar.</p>
    <form id="df">
      <input type="text" name="username" value="${esc(me.email)}" autocomplete="username" hidden>
      <label class="f" for="dPw">Bekräfta med ditt lösenord</label>
      <input class="inp" id="dPw" name="password" type="password" autocomplete="current-password" required>
      <p class="err" role="alert"></p>
      <div class="actions"><button class="btn danger" type="submit">Ta bort mitt konto</button><button class="btn" type="button" id="dBack">Avbryt</button></div>
    </form>`);
  $('dBack').onclick = showProfile;
  bind('df', async f => { await api('DELETE', '/api/me', { password: f.password.value }); setMe(null); closeSheet(); toast('Kontot är borttaget'); });
}

$('btnAccount').onclick = () => me ? (me.mustChangePassword ? showChangePassword(true) : showProfile()) : showLogin();

api('GET', '/api/me')
  .then(({ user }) => { setMe(user); if (user && user.mustChangePassword) showChangePassword(true); })
  .catch(() => {
    serverOk = navigator.onLine === false; // offline: servern finns troligen, bara inte nåbar nu
    setMe(null);
    if (!serverOk) $('btnAccount').hidden = true; // statisk värd utan server (t.ex. GitHub Pages): bara kartdelen
  });
}
