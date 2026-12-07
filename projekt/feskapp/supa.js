// Gemensam Supabase-klient och svenska felmeddelanden för appen och admin-sidan.
(function () {
  const ok = window.supabase && window.FESK_CONFIG;
  const sb = ok ? window.supabase.createClient(FESK_CONFIG.supabaseUrl, FESK_CONFIG.supabaseKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: 'feskapp-auth' },
  }) : null;

  const MSG = [
    [/invalid login credentials/i, 'Fel e-post eller lösenord.'],
    [/email not confirmed/i, 'Bekräfta din e-post först – klicka på länken i mejlet från FeskApp.'],
    [/banned/i, 'Kontot är spärrat. Kontakta administratören.'],
    [/already registered|already been registered|user_already_exists/i, 'Det finns redan ett konto med den e-postadressen.'],
    [/password should be at least|weak_password|at least \d+ characters/i, 'Lösenordet måste ha minst 8 tecken.'],
    [/invalid.*email|unable to validate email/i, 'Ange en giltig e-postadress.'],
    [/rate limit|too many|over_email_send_rate_limit/i, 'För många försök just nu. Vänta en stund och försök igen.'],
    [/same.*password|different from the old/i, 'Det nya lösenordet måste skilja sig från det gamla.'],
    [/failed to fetch|network/i, 'Ingen kontakt med servern. Kontrollera uppkopplingen.'],
    [/profiles_username_lower|duplicate key/i, 'Användarnamnet är upptaget.'],
  ];
  function sv(err) {
    const m = String(err && (err.message || err.error_description || err) || 'Något gick fel.');
    for (const [re, text] of MSG) if (re.test(m)) return text;
    return m;
  }
  async function must(p) { const { data, error } = await p; if (error) throw new Error(sv(error)); return data; }

  async function profile() {
    const { data: { user } } = await sb.auth.getUser();
    if (!user) return null;
    const { data, error } = await sb.from('profiles').select('*').eq('id', user.id).maybeSingle();
    if (error || !data) return null;
    return { ...data, createdAt: data.created_at, mustChangePassword: data.must_change_password };
  }
  window.Fesk = { sb, sv, must, profile, USERNAME_RE: /^[A-Za-z0-9_.\-åäöÅÄÖ]{2,24}$/ };
})();
