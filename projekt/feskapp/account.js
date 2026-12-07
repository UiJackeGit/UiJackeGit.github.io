// Konto via Supabase: registrera (användarnamn, e-post, lösenord), logga in, glömt lösenord, profil, byt lösenord, ta bort konto.
{
const { openSheet, closeSheet, toast, esc } = window.FeskUI;
const { sb, must, profile, USERNAME_RE } = window.Fesk;
const $ = id => document.getElementById(id);
const here = () => location.origin + location.pathname;
let me = null;

function setMe(u) {
  me = u;
  const b = $('btnAccount');
  b.classList.toggle('in', !!u);
  $('acctName').textContent = u ? u.username : 'Logga in';
  b.setAttribute('aria-label', u ? `Konto: ${u.username}` : 'Logga in');
  if (window.FeskSync) u ? FeskSync.signedIn(u) : FeskSync.signedOut();
}
async function refresh() {
  const p = await profile();
  if (p && p.blocked) { await sb.auth.signOut(); setMe(null); toast('Kontot är spärrat. Kontakta administratören.'); return null; }
  setMe(p); return p;
}

// Formulärhjälp: kör fn, visa fel i .err
function bind(formId, fn) {
  const f = $(formId), err = f.querySelector('.err'), btn = f.querySelector('button[type=submit]');
  f.onsubmit = async e => {
    e.preventDefault(); err.textContent = ''; btn.disabled = true;
    try { await fn(f); } catch (x) { err.textContent = x.message; } finally { btn.disabled = false; }
  };
}

function showLogin(tab = 'login') {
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
      ${login ? '<p style="margin:8px 0 0"><button type="button" class="linkbtn" id="aForgot">Glömt lösenordet?</button></p>' : '<p class="meta">Minst 8 tecken.</p>'}
      <p class="err" role="alert"></p>
      <div class="actions"><button class="btn primary" type="submit">${login ? 'Logga in' : 'Skapa konto'}</button></div>
    </form>`);
  $('tLogin').onclick = () => showLogin('login');
  $('tReg').onclick = () => showLogin('register');
  if (login) $('aForgot').onclick = () => showForgot($('aEmail').value);
  bind('af', async f => {
    const email = f.email.value.trim().toLowerCase(), password = f.password.value;
    if (password.length < 8) throw new Error('Lösenordet måste ha minst 8 tecken.');
    if (login) {
      await must(sb.auth.signInWithPassword({ email, password }));
      const p = await refresh(); if (!p) return;
      if (p.mustChangePassword) return showChangePassword(true);
      toast(`Välkommen tillbaka, ${p.username}!`); closeSheet();
      return;
    }
    const username = f.username.value.trim();
    if (!USERNAME_RE.test(username)) throw new Error('Användarnamnet ska vara 2–24 tecken: bokstäver, siffror, punkt, bindestreck eller understreck.');
    if (!(await must(sb.rpc('username_available', { name: username })))) throw new Error('Användarnamnet är upptaget.');
    const data = await must(sb.auth.signUp({ email, password, options: { data: { username }, emailRedirectTo: here() } }));
    if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) throw new Error('Det finns redan ett konto med den e-postadressen.');
    if (!data.session) {
      openSheet('Bekräfta din e-post', `<p>Vi har skickat ett mejl till <b>${esc(email)}</b>. Klicka på länken i mejlet för att aktivera kontot, sedan kan du logga in.</p><p class="meta">Hittar du det inte? Titta i skräpposten.</p>`);
      return;
    }
    const p = await refresh(); toast(`Kontot är skapat. Välkommen, ${p ? p.username : username}!`); closeSheet();
  });
  $(login ? 'aEmail' : 'aUser').focus();
}

function showForgot(prefill = '') {
  openSheet('Glömt lösenord', `
    <form id="ff">
      <p style="margin-top:0">Skriv din e-post så skickar vi en länk där du väljer ett nytt lösenord.</p>
      <label class="f" for="fEmail">E-post</label>
      <input class="inp" id="fEmail" name="email" type="email" autocomplete="email" required value="${esc(prefill)}">
      <p class="err" role="alert"></p>
      <div class="actions"><button class="btn primary" type="submit">Skicka länk</button><button class="btn" type="button" id="fBack">Tillbaka</button></div>
    </form>`);
  $('fBack').onclick = () => showLogin('login');
  bind('ff', async f => {
    await must(sb.auth.resetPasswordForEmail(f.email.value.trim().toLowerCase(), { redirectTo: here() }));
    openSheet('Kolla din e-post', `<p>Om det finns ett konto för <b>${esc(f.email.value)}</b> har vi skickat en länk. Öppna den på den här enheten för att välja nytt lösenord.</p>`);
  });
}

function showProfile() {
  const since = new Date(me.createdAt).toLocaleDateString('sv-SE', { dateStyle: 'long' });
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
    <p class="meta" data-sync-status></p>
    <div class="actions"><button class="btn" id="pSync">Synka nu</button></div>`);
  FeskSync.renderStatus();
  $('pSync').onclick = () => FeskSync.run();
  bind('uf', async f => { await must(sb.rpc('set_username', { name: f.username.value.trim() })); await refresh(); toast('Användarnamnet är sparat'); showProfile(); });
  $('pChange').onclick = () => showChangePassword(false);
  $('pOut').onclick = async () => { await sb.auth.signOut(); setMe(null); closeSheet(); toast('Du är utloggad'); };
  $('pDel').onclick = showDelete;
}

// mode: false = vanligt byte, true = efter tillfälligt lösenord, 'recovery' = från länk i mejl
function showChangePassword(mode) {
  const askCurrent = mode !== 'recovery';
  openSheet(mode === 'recovery' ? 'Välj nytt lösenord' : 'Byt lösenord', `
    ${mode === true ? '<p class="note">Du loggade in med ett tillfälligt lösenord. Välj ett eget innan du fortsätter.</p>' : ''}
    <form id="cf">
      <input type="text" name="username" value="${esc(me ? me.email : '')}" autocomplete="username" hidden>
      ${askCurrent ? `<label class="f" for="cCur">${mode === true ? 'Tillfälligt lösenord' : 'Nuvarande lösenord'}</label>
      <input class="inp" id="cCur" name="current" type="password" autocomplete="current-password" required>` : ''}
      <label class="f" for="cNew">Nytt lösenord</label>
      <input class="inp" id="cNew" name="password" type="password" autocomplete="new-password" required minlength="8">
      <label class="f" for="cNew2">Upprepa nytt lösenord</label>
      <input class="inp" id="cNew2" name="password2" type="password" autocomplete="new-password" required minlength="8">
      <p class="err" role="alert"></p>
      <div class="actions"><button class="btn primary" type="submit">Spara lösenord</button>${mode === false ? '<button class="btn" type="button" id="cBack">Tillbaka</button>' : ''}</div>
    </form>`);
  if (mode === false) $('cBack').onclick = showProfile;
  bind('cf', async f => {
    if (f.password.value.length < 8) throw new Error('Lösenordet måste ha minst 8 tecken.');
    if (f.password.value !== f.password2.value) throw new Error('De nya lösenorden är inte likadana.');
    if (askCurrent) {
      const { error } = await sb.auth.signInWithPassword({ email: me.email, password: f.current.value });
      if (error) throw new Error(mode === true ? 'Det tillfälliga lösenordet stämmer inte.' : 'Nuvarande lösenord stämmer inte.');
    }
    await must(sb.auth.updateUser({ password: f.password.value }));
    await refresh(); toast('Lösenordet är bytt'); mode === false ? showProfile() : closeSheet();
  });
}

function showDelete() {
  openSheet('Ta bort konto?', `
    <p>Kontot <b>${esc(me.username)}</b> tas bort för gott, med alla platser, rutter och bilder som sparats i kontot. Det som finns på den här enheten ligger kvar.</p>
    <form id="df">
      <input type="text" name="username" value="${esc(me.email)}" autocomplete="username" hidden>
      <label class="f" for="dPw">Bekräfta med ditt lösenord</label>
      <input class="inp" id="dPw" name="password" type="password" autocomplete="current-password" required>
      <p class="err" role="alert"></p>
      <div class="actions"><button class="btn danger" type="submit">Ta bort mitt konto</button><button class="btn" type="button" id="dBack">Avbryt</button></div>
    </form>`);
  $('dBack').onclick = showProfile;
  bind('df', async f => {
    const { error } = await sb.auth.signInWithPassword({ email: me.email, password: f.password.value });
    if (error) throw new Error('Lösenordet stämmer inte.');
    await FeskSync.deleteCloudPhotos();
    await must(sb.rpc('delete_my_account'));
    FeskSync.forgetOwner();
    await sb.auth.signOut({ scope: 'local' }); setMe(null); closeSheet(); toast('Kontot är borttaget');
  });
}

if (!sb) {
  $('btnAccount').hidden = true; // Supabase kunde inte laddas (t.ex. första start utan nät): bara kartdelen
} else {
  $('btnAccount').onclick = () => me ? (me.mustChangePassword ? showChangePassword(true) : showProfile()) : showLogin();
  sb.auth.onAuthStateChange((event) => {
    if (event === 'PASSWORD_RECOVERY') setTimeout(async () => { await refresh(); showChangePassword('recovery'); }, 0);
    if (event === 'SIGNED_OUT') setMe(null);
  });
  refresh().then(p => {
    if (p && p.mustChangePassword) showChangePassword(true);
    if (p && /type=signup|type=email/.test(location.hash + location.search)) toast(`E-posten är bekräftad. Välkommen, ${p.username}!`);
  }).catch(() => setMe(null));
}
}
