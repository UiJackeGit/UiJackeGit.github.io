'use strict';

/* =========================================================
   DATA – övningar
   type: 'reps' (antal) eller 'time' (sekunder)
   perSide: görs på båda sidor
   ========================================================= */
const CATS = {
  'Uppvärmning': { icon: '🔥', color: '#ff9f43' },
  'Tryck':       { icon: '💪', color: '#ff7a45' },
  'Drag':        { icon: '🧗', color: '#a78bfa' },
  'Ben':         { icon: '🦵', color: '#4cc9f0' },
  'Core':        { icon: '🎯', color: '#c6f432' },
  'Kondition':   { icon: '⚡', color: '#ffd166' },
};

const EXERCISES = [
  {
    id: 'uppvarmning', name: 'Uppvärmning', sub: 'Lätt rörlighet & puls', cat: 'Uppvärmning',
    type: 'time', amount: 300,
    muscles: 'Hela kroppen – leder och puls',
    steps: [
      'Armcirklar framåt och bakåt, ca 30 sekunder.',
      'Höftcirklar åt båda hållen, ca 30 sekunder.',
      'Axelrotationer, ca 30 sekunder.',
      'Lätta knäböj i lugnt tempo, ca 1 minut.',
      'Marschera eller jogga på stället / hoppande jacks tills pulsen gått upp.',
    ],
    tip: 'Uppvärmningen ska kännas lätt – målet är varma muskler och rörliga leder, inte att bli trött.',
    mistakes: 'Att hoppa över uppvärmningen helt.',
  },
  {
    id: 'armhavning', name: 'Armhävningar', sub: 'Lutande eller på knä', cat: 'Tryck',
    type: 'reps', amount: 10,
    muscles: 'Bröst, triceps, axlar och core',
    steps: [
      'Ställ dig framför ett stabilt bord, en bänk eller en stol (eller gå ner på knä på golvet).',
      'Placera händerna något bredare än axelbredd på underlaget.',
      'Ta ett steg bakåt så att kroppen bildar en rak linje från huvud till hälar.',
      'Spänn magen och sätesmusklerna.',
      'Sänk bröstet mot underlaget genom att böja armbågarna (ca 45 graders vinkel från kroppen).',
      'Tryck dig upp igen till startpositionen.',
    ],
    tip: 'Ju högre underlag, desto lättare. Börja högt och sänk gradvis – till slut gör du dem på golvet.',
    mistakes: 'Höfter som sjunker, armbågar som fladdrar ut åt sidorna, huvud som hänger.',
  },
  {
    id: 'knaboj', name: 'Knäböj', sub: 'Bodyweight squats', cat: 'Ben',
    type: 'reps', amount: 12,
    muscles: 'Lår (quads), rumpa, hamstrings och core',
    steps: [
      'Stå med fötterna axelbrett isär, tårna lätt utåtvända.',
      'Håll bröstet högt och titta rakt fram.',
      'Sätt dig bakåt som om du sätter dig på en stol – böj i höfter och knän.',
      'Gå ner så djupt du kan med bra form (helst tills låren är parallella med golvet).',
      'Tryck dig upp genom hela foten (vikt främst på hälarna).',
    ],
    tip: 'Håll knäna i linje med tårna – de ska inte falla inåt.',
    mistakes: 'Höfter som tippar bakåt för mycket, knän som faller in, hälar som lyfter från golvet.',
  },
  {
    id: 'planka', name: 'Plankan', sub: 'Forearm plank', cat: 'Core',
    type: 'time', amount: 30,
    muscles: 'Hela core – magmuskler, rygg och axlar',
    steps: [
      'Ställ dig på underarmarna och tårna.',
      'Armbågarna ska vara rakt under axlarna.',
      'Håll kroppen i en rak linje från huvud till hälar.',
      'Spänn magen och sätesmusklerna hårt.',
      'Andas normalt och håll positionen så länge du kan med bra form.',
    ],
    tip: 'Börja med 15–30 sekunder. För svårt? Gör den på knäna.',
    mistakes: 'Höfter som sjunker eller sticker upp, huvud som hänger.',
  },
  {
    id: 'hoftlyft', name: 'Höftlyft', sub: 'Glute bridge', cat: 'Ben',
    type: 'reps', amount: 12,
    muscles: 'Rumpa (gluteus), hamstrings och nedre rygg',
    steps: [
      'Ligg på rygg med böjda knän och fötterna platta på golvet, ungefär höftbrett isär.',
      'Armarna vilar längs sidorna.',
      'Pressa hälarna i golvet och lyft höfterna upp mot taket.',
      'Spänn rumpan hårt i toppen – kroppen ska bilda en rak linje från knän till axlar.',
      'Sänk långsamt och kontrollerat.',
    ],
    tip: 'Håll 1–2 sekunder i toppen för extra effekt.',
    mistakes: 'Höfter som inte lyfts tillräckligt högt, ländrygg som översträcks.',
  },
  {
    id: 'utfall', name: 'Utfall bakåt', sub: 'Reverse lunges', cat: 'Ben',
    type: 'reps', amount: 8, perSide: true,
    muscles: 'Lår, rumpa och core – ett ben i taget',
    steps: [
      'Stå upprätt med fötterna höftbrett.',
      'Ta ett stort steg bakåt med ena foten.',
      'Sänk dig tills båda knäna är ungefär i 90 graders vinkel (bakre knäet nära golvet).',
      'Främre knäet pekar i samma riktning som tårna och går inte långt förbi dem.',
      'Tryck dig tillbaka till startpositionen med det främre benet.',
      'Byt ben.',
    ],
    tip: 'Håll överkroppen upprätt. Håll i en stolsrygg om balansen sviktar.',
    mistakes: 'Knä som faller inåt, överkropp som lutar framåt för mycket.',
  },
  {
    id: 'rodd', name: 'Kroppshävning under bord', sub: 'Inverted row / australisk pull-up', cat: 'Drag',
    type: 'reps', amount: 8,
    muscles: 'Rygg, biceps och bakre axlar',
    steps: [
      'Lägg dig under ett stabilt bord (eller en låg stång).',
      'Greppa kanten med överhandsgrepp, händerna axelbrett.',
      'Håll kroppen rak – som en upp-och-nedvänd planka.',
      'Dra bröstet upp mot bordet genom att dra ihop skulderbladen.',
      'Sänk dig långsamt och kontrollerat tillbaka.',
    ],
    tip: 'Ju mer horisontell kroppen är, desto svårare. Böj knäna eller börja mer upprätt om det behövs. Kontrollera alltid att bordet tål din vikt!',
    mistakes: 'Höfter som sjunker, ryckiga rörelser.',
  },
  {
    id: 'dips', name: 'Stolsdips', sub: 'Bench dips', cat: 'Tryck',
    type: 'reps', amount: 8,
    muscles: 'Triceps, axlar och bröst',
    steps: [
      'Sitt på kanten av en stadig stol eller bänk (gärna mot en vägg så den inte glider).',
      'Placera händerna på kanten bredvid höfterna.',
      'Flytta fötterna framåt så att rumpan lyfter från stolen.',
      'Böj armbågarna och sänk kroppen nedåt – armbågarna pekar bakåt.',
      'Tryck dig upp igen tills armarna är nästan raka.',
    ],
    tip: 'Håll fötterna närmare dig för att göra det lättare.',
    mistakes: 'Axlar som skjuts upp mot öronen, armbågar som fladdrar ut.',
  },
  {
    id: 'birddog', name: 'Bird dog', sub: 'Fyrfota balans', cat: 'Core',
    type: 'reps', amount: 8, perSide: true,
    muscles: 'Core, rygg och balans',
    steps: [
      'Ställ dig på alla fyra – händer under axlar, knän under höfter.',
      'Håll ryggen neutral.',
      'Sträck ut ena armen framåt och motsatt ben bakåt samtidigt.',
      'Håll kroppen stabil och undvik att rotera i höfterna.',
      'Håll 2–3 sekunder och återgå kontrollerat. Byt sida.',
    ],
    tip: 'Rör dig långsamt – kvalitet är allt här.',
    mistakes: 'Höfter som roterar, rygg som svankar.',
  },
  {
    id: 'sidplanka', name: 'Sidplanka', sub: 'På knä – enklare version', cat: 'Core',
    type: 'time', amount: 20, perSide: true,
    muscles: 'Sidomuskler (obliques), core och axlar',
    steps: [
      'Ligg på sidan med det nedre knäet böjt och stöd på underarmen.',
      'Armbågen ska vara rakt under axeln.',
      'Lyft höfterna från golvet så att kroppen bildar en rak linje.',
      'Håll positionen och andas.',
      'Byt sida.',
    ],
    tip: 'Börja med 15–20 sekunder per sida. Sträck benen för en tyngre variant.',
    mistakes: 'Höfter som sjunker.',
  },
  {
    id: 'tahavning', name: 'Tåhävningar', sub: 'Calf raises', cat: 'Ben',
    type: 'reps', amount: 15,
    muscles: 'Vader',
    steps: [
      'Stå upprätt med fötterna höftbrett.',
      'Lyft dig upp på tåspetsarna så högt du kan.',
      'Håll 1 sekund i toppen.',
      'Sänk långsamt och kontrollerat.',
    ],
    tip: 'Gör dem på ett trappsteg för större rörelseomfång – hälarna kan gå under steget.',
    mistakes: 'För snabba och okontrollerade rörelser.',
  },
  {
    id: 'hoppknaboj', name: 'Hoppknäböj', sub: 'Jump squats', cat: 'Kondition',
    type: 'reps', amount: 6,
    muscles: 'Lår, rumpa, vader – och pulsen',
    steps: [
      'Stå med fötterna axelbrett isär.',
      'Gör en knäböj – sätt dig bakåt med bröstet högt.',
      'Explodera uppåt och hoppa rakt upp, gärna med armarna upp.',
      'Landa mjukt på framfoten och gå direkt ner i nästa knäböj.',
    ],
    tip: 'Landa tyst! Mjuka landningar skonar knäna. Bor du i lägenhet: gör vanliga knäböj med tåhävning i toppen.',
    mistakes: 'Hårda landningar med raka ben, knän som faller inåt.',
  },
  {
    id: 'reardelt', name: 'Omvända flyes', sub: 'Framåtböjd, utan vikter', cat: 'Drag',
    type: 'reps', amount: 10,
    muscles: 'Bakre axlar och övre rygg',
    steps: [
      'Stå med lätt böjda knän och fäll överkroppen framåt med rak rygg.',
      'Låt armarna hänga rakt ner, lätt böjda i armbågarna.',
      'Lyft armarna ut åt sidorna tills de är i höjd med axlarna.',
      'Kläm ihop skulderbladen i toppen, håll 1 sekund.',
      'Sänk långsamt.',
    ],
    tip: 'Tummarna uppåt gör att du känner det mer i bakre axeln. Håll ett par vattenflaskor för extra motstånd.',
    mistakes: 'Rundad rygg, att rycka upp armarna med fart.',
  },
  {
    id: 'knabojpress', name: 'Knäböj med armpress', sub: 'Full squat + overhead press', cat: 'Ben',
    type: 'reps', amount: 10,
    muscles: 'Lår, rumpa, axlar och core',
    steps: [
      'Stå axelbrett med händerna knutna framför axlarna.',
      'Gå ner i en djup knäböj med bröstet högt.',
      'Res dig upp och pressa samtidigt armarna rakt upp mot taket.',
      'Sänk armarna till axlarna när du går ner i nästa knäböj.',
    ],
    tip: 'Sträck på dig ordentligt i toppen – som om du vill nå taket.',
    mistakes: 'Svankrygg när armarna går upp, hälar som lyfter.',
  },
  {
    id: 'enbensmarklyft', name: 'Enbensmarklyft', sub: 'Single-leg deadlift', cat: 'Ben',
    type: 'reps', amount: 8, perSide: true,
    muscles: 'Hamstrings, rumpa, balans och core',
    steps: [
      'Stå på ett ben med lätt böjt knä.',
      'Fäll i höften – överkroppen går framåt medan det fria benet går bakåt.',
      'Håll ryggen rak och höfterna parallella med golvet.',
      'Gå ner tills du känner stretch i baksida lår.',
      'Res dig upp genom att spänna rumpan. Byt ben.',
    ],
    tip: 'Håll lätt i en stol eller vägg i början för balansen.',
    mistakes: 'Rundad rygg, höft som vrids upp åt sidan.',
  },
  {
    id: 'snedrotation', name: 'Stående sidoböj', sub: 'Oblique twist / crunch', cat: 'Core',
    type: 'reps', amount: 10, perSide: true,
    muscles: 'Sidomuskler (obliques) och core',
    steps: [
      'Stå axelbrett med händerna bakom huvudet.',
      'Lyft ena knäet ut åt sidan och upp mot armbågen.',
      'Böj samtidigt överkroppen åt samma sida så knä och armbåge möts.',
      'Återgå kontrollerat. Gör alla reps på ena sidan, byt sedan.',
    ],
    tip: 'Tänk att du "krymper" sidan – rörelsen ska komma från midjan.',
    mistakes: 'Att dra i nacken med händerna, för snabbt tempo.',
  },
  {
    id: 'bergsklattrare', name: 'Bergsklättrare', sub: 'Mountain climbers', cat: 'Kondition',
    type: 'time', amount: 30,
    muscles: 'Core, axlar, höftböjare – och pulsen',
    steps: [
      'Starta i hög planka med händerna under axlarna.',
      'Dra ena knäet mot bröstet.',
      'Byt ben snabbt – som att springa på stället i plankposition.',
      'Håll höfterna låga och kroppen stabil.',
    ],
    tip: 'Börja i lugnt tempo och öka. Händerna på en soffa eller stol gör det lättare.',
    mistakes: 'Rumpan högt upp i luften, axlarna glider bakom händerna.',
  },
];
const EX = Object.fromEntries(EXERCISES.map(e => [e.id, e]));

/* =========================================================
   DATA – färdiga pass (från instruktioner + bilder)
   ========================================================= */
const WORKOUTS = [
  {
    id: 'nyborjare', name: 'Nybörjare – helkropp', source: 'Instruktioner',
    desc: 'Grundpasset: tryck, drag, ben och core. Perfekt startpunkt 2–3 gånger i veckan.',
    items: [
      { ex: 'uppvarmning', warmup: true },
      { ex: 'armhavning', amount: 10 },
      { ex: 'knaboj', amount: 12 },
      { ex: 'planka', amount: 30 },
      { ex: 'hoftlyft', amount: 12 },
      { ex: 'utfall', amount: 8 },
      { ex: 'rodd', amount: 8 },
    ],
  },
  {
    id: 'fullbody', name: 'Full-body calisthenics', source: 'Bild 1',
    desc: 'Klassiskt helkroppspass. Pull-ups är ersatta med kroppshävning under bord – inget redskap behövs.',
    items: [
      { ex: 'armhavning', amount: 8 },
      { ex: 'rodd', amount: 6 },
      { ex: 'knaboj', amount: 8 },
      { ex: 'utfall', amount: 8 },
      { ex: 'dips', amount: 6 },
      { ex: 'planka', amount: 60 },
    ],
  },
  {
    id: 'beginner2', name: 'Calisthenics för nybörjare', source: 'Bild 2',
    desc: 'Lite mer rörelse och puls – hopp, balans och sidomuskler.',
    items: [
      { ex: 'hoppknaboj', amount: 6 },
      { ex: 'reardelt', amount: 6 },
      { ex: 'knabojpress', amount: 6 },
      { ex: 'enbensmarklyft', amount: 6 },
      { ex: 'snedrotation', amount: 6 },
      { ex: 'hoftlyft', amount: 6 },
    ],
  },
  {
    id: 'stegforsteg', name: 'Steg-för-steg styrka', source: 'Bild 3',
    desc: 'Uppvärmning, sedan styrka och avslutning med bergsklättrare för pulsen.',
    items: [
      { ex: 'uppvarmning', warmup: true },
      { ex: 'knaboj', amount: 12 },
      { ex: 'armhavning', amount: 10 },
      { ex: 'planka', amount: 45 },
      { ex: 'utfall', amount: 10 },
      { ex: 'bergsklattrare', amount: 45 },
    ],
  },
  {
    id: 'core', name: 'Core & balans', source: 'Instruktioner',
    desc: 'Kort pass för mage, rygg och stabilitet. Funkar bra en vilodag.',
    items: [
      { ex: 'planka', amount: 30 },
      { ex: 'birddog', amount: 8 },
      { ex: 'sidplanka', amount: 20 },
      { ex: 'hoftlyft', amount: 12 },
      { ex: 'tahavning', amount: 15 },
    ],
  },
];

/* =========================================================
   LAGRING
   ========================================================= */
const store = {
  get(k, def) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : def; } catch { return def; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* full/privat läge */ } },
};
const DEFAULT_SETTINGS = { level: '1', rest: '90', mode: 'circuit', sound: 'on' };
let settings = { ...DEFAULT_SETTINGS, ...store.get('kv_settings', {}) };
let history = store.get('kv_history', []);
let customWorkouts = store.get('kv_custom', []);

/* =========================================================
   HJÄLPARE
   ========================================================= */
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const catIcon = cat => CATS[cat]?.icon || '•';
const icoHtml = ex => FIG.has(ex.id)
  ? `<div class="ico has-fig">${FIG.svg(ex.id)}</div>`
  : `<div class="ico" style="background:${CATS[ex.cat].color}22">${catIcon(ex.cat)}</div>`;
const setsForLevel = l => ({ '1': 3, '2': 4, '3': 5 }[l] || 3);
const levelName = l => ({ '1': 'I', '2': 'II', '3': 'III' }[l]);

function fmtAmount(ex, amount) {
  const a = amount ?? ex.amount;
  const side = ex.perSide ? ' / sida' : '';
  if (ex.type === 'time') return a >= 60 && a % 60 === 0 ? `${a / 60} min${side}` : `${a} sek${side}`;
  return `${a} reps${side}`;
}
function fmtClock(s) {
  s = Math.max(0, Math.ceil(s));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
function fmtDuration(sec) {
  const m = Math.round(sec / 60);
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`;
}
function dayKey(d) { const x = new Date(d); return `${x.getFullYear()}-${x.getMonth()}-${x.getDate()}`; }
function startOfWeek(d = new Date()) {
  const x = new Date(d); const wd = (x.getDay() + 6) % 7; // måndag = 0
  x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - wd); return x;
}
// Egen bekräftelseruta (webbläsarens inbyggda ruta blockeras i vissa miljöer)
function ask(msg, okLabel = 'OK') {
  return new Promise(resolve => {
    const d = document.createElement('div');
    d.className = 'ask';
    d.innerHTML = `<div class="ask-box" role="alertdialog" aria-modal="true"><p>${esc(msg)}</p>
      <div class="ask-btns"><button class="btn ghost" data-a="0">Avbryt</button><button class="btn danger" data-a="1">${esc(okLabel)}</button></div></div>`;
    d.addEventListener('click', e => {
      const b = e.target.closest('[data-a]');
      if (!b && e.target !== d) return;
      d.remove(); resolve(!!b && b.dataset.a === '1');
    });
    document.body.appendChild(d);
    d.querySelector('[data-a="1"]').focus();
  });
}
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 2200);
}
function allWorkouts() { return [...WORKOUTS, ...customWorkouts]; }
function findWorkout(id) { return allWorkouts().find(w => w.id === id); }
function estimateMinutes(w, sets, rest) {
  let work = 0;
  for (const it of w.items) {
    const ex = EX[it.ex]; if (!ex) continue;
    const a = it.amount ?? ex.amount;
    const one = ex.type === 'time' ? a * (ex.perSide ? 2 : 1) : a * 3 * (ex.perSide ? 2 : 1);
    work += it.warmup ? one : one * sets;
  }
  const n = w.items.filter(i => !i.warmup).length;
  const rests = settings.mode === 'circuit' ? (sets - 1) * rest + sets * (n - 1) * 20 : (n * sets - 1) * rest;
  return Math.max(5, Math.round((work + rests) / 60));
}

/* =========================================================
   NAVIGERING
   ========================================================= */
function showView(name) {
  document.querySelectorAll('.view').forEach(v => v.classList.toggle('active', v.id === 'view-' + name));
  document.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t.dataset.view === name));
  window.scrollTo({ top: 0 });
  if (name === 'historik') renderHistory();
}
document.querySelectorAll('.tab').forEach(t => t.addEventListener('click', () => showView(t.dataset.view)));

/* =========================================================
   PASS-VY
   ========================================================= */
function workoutCard(w, custom = false) {
  const sets = setsForLevel(settings.level);
  const n = w.items.filter(i => !i.warmup).length;
  const icons = [...new Set(w.items.map(i => EX[i.ex]?.cat).filter(Boolean))].map(catIcon).join(' ');
  return `<button class="card workout-card" data-workout="${esc(w.id)}">
    <div class="wc-top">
      <div>
        <h3>${esc(w.name)}</h3>
        <div class="sub">${n} övningar · ca ${estimateMinutes(w, sets, +settings.rest)} min · ${icons}</div>
      </div>
      <div class="play" aria-hidden="true">▶</div>
    </div>
    ${w.source ? `<span class="tag src">${esc(w.source)}</span>` : ''}${custom ? '<span class="tag src">Eget pass</span>' : ''}
  </button>`;
}

function renderPass() {
  const h = new Date().getHours();
  $('#greeting').textContent = h < 10 ? 'God morgon!' : h < 18 ? 'Hej!' : 'God kväll!';
  $('#workoutList').innerHTML = WORKOUTS.map(w => workoutCard(w)).join('');
  $('#customList').innerHTML = customWorkouts.length
    ? customWorkouts.map(w => workoutCard(w, true)).join('')
    : '<div class="empty">Inga egna pass än. Tryck på <b>+ Skapa eget</b> och välj dina favoritövningar.</div>';
  renderWeek();
  renderTopStat();
}

function renderWeek() {
  const days = ['Mån', 'Tis', 'Ons', 'Tor', 'Fre', 'Lör', 'Sön'];
  const start = startOfWeek();
  const done = new Set(history.map(h => dayKey(h.date)));
  const today = dayKey(new Date());
  $('#weekStrip').innerHTML = days.map((d, i) => {
    const date = new Date(start); date.setDate(start.getDate() + i);
    const k = dayKey(date);
    return `<div class="day ${done.has(k) ? 'done' : ''} ${k === today ? 'today' : ''}">${d}<div class="dot">${done.has(k) ? '✓' : date.getDate()}</div></div>`;
  }).join('');
}
function renderTopStat() {
  const wk = history.filter(h => new Date(h.date) >= startOfWeek()).length;
  $('#topbarStat').innerHTML = `<b>${wk}</b> pass denna vecka`;
}

document.addEventListener('click', e => {
  const w = e.target.closest('[data-workout]');
  if (w) openWorkoutSheet(w.dataset.workout);
  const ex = e.target.closest('[data-exercise]');
  if (ex) openExerciseSheet(ex.dataset.exercise);
});

/* =========================================================
   BOTTOM SHEET
   ========================================================= */
const sheet = $('#sheet');
function openSheet(html) {
  $('#sheetBody').innerHTML = html;
  sheet.classList.add('open'); sheet.setAttribute('aria-hidden', 'false');
  sheet.querySelector('.sheet-panel').scrollTop = 0;
}
function closeSheet() { sheet.classList.remove('open'); sheet.setAttribute('aria-hidden', 'true'); }
sheet.addEventListener('click', e => { if (e.target.closest('[data-close]')) closeSheet(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet(); });

function exerciseDetailHtml(ex) {
  return `
    <h2>${esc(ex.name)}</h2><div class="muted">${esc(ex.sub)}</div>
    ${FIG.has(ex.id) ? `<div class="fig-hero">${FIG.svg(ex.id, { anim: true })}</div>` : ''}
    <span class="tag">${catIcon(ex.cat)} ${esc(ex.cat)}</span><span class="tag">${fmtAmount(ex)}</span>
    <h4>Muskler</h4><div>${esc(ex.muscles)}</div>
    <h4>Utförande</h4><ol>${ex.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>
    <div class="note tip"><b>Tips:</b> ${esc(ex.tip)}</div>
    <div class="note warn"><b>Vanliga misstag:</b> ${esc(ex.mistakes)}</div>`;
}
function openExerciseSheet(id) { const ex = EX[id]; if (ex) openSheet(exerciseDetailHtml(ex)); }

function openWorkoutSheet(id) {
  const w = findWorkout(id); if (!w) return;
  const isCustom = customWorkouts.some(c => c.id === id);
  let level = settings.level;
  const render = () => {
    const sets = setsForLevel(level);
    openSheet(`
      <h2>${esc(w.name)}</h2>
      <p class="muted">${esc(w.desc || '')}</p>
      <div class="opt-row">
        <div><b>Nivå</b> <span class="muted small">· ${sets} set</span></div>
        <div class="seg" id="lvlSeg">
          ${['1', '2', '3'].map(l => `<button data-val="${l}" class="${l === level ? 'active' : ''}">${levelName(l)}</button>`).join('')}
        </div>
      </div>
      <p class="summary-line">${settings.mode === 'circuit' ? 'Cirkelträning' : 'Set för set'} · ${settings.rest} s vila mellan set · ca ${estimateMinutes(w, sets, +settings.rest)} min</p>
      <h4>Övningar</h4>
      <ul class="ex-list">
        ${w.items.map(it => {
          const ex = EX[it.ex]; if (!ex) return '';
          return `<li data-exercise="${ex.id}">${icoHtml(ex)}<div><b>${esc(ex.name)}</b><div class="muted small">${esc(ex.sub)}</div></div>
            <span class="amt">${it.warmup ? fmtAmount(ex) : `${sets} × ${fmtAmount(ex, it.amount)}`}</span></li>`;
        }).join('')}
      </ul>
      <p class="muted small">Tryck på en övning för att se hur den görs.</p>
      <div class="sheet-actions">
        <button class="btn primary block" id="startBtn">Starta pass ▶</button>
        ${isCustom ? '<button class="btn danger block" id="delWorkout" style="margin-top:10px">Ta bort pass</button>' : ''}
      </div>`);
    $('#lvlSeg').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { level = b.dataset.val; render(); } });
    $('#startBtn').addEventListener('click', () => { closeSheet(); startWorkout(w, setsForLevel(level), level); });
    $('#delWorkout')?.addEventListener('click', async () => {
      if (!await ask(`Ta bort "${w.name}"?`, 'Ta bort')) return;
      customWorkouts = customWorkouts.filter(c => c.id !== id); store.set('kv_custom', customWorkouts);
      closeSheet(); renderPass(); toast('Passet togs bort');
    });
  };
  render();
}

/* =========================================================
   BYGG EGET PASS
   ========================================================= */
$('#newWorkoutBtn').addEventListener('click', openBuilder);
function openBuilder() {
  const chosen = new Map(); // id -> amount (behåller ordning)
  openSheet(`
    <h2>Skapa eget pass</h2>
    <p class="muted">Välj övningar i den ordning du vill göra dem.</p>
    <input class="field" id="bName" placeholder="Namn, t.ex. Morgonpasset" maxlength="40">
    <h4>Övningar</h4>
    <ul class="ex-list builder" id="bList">
      ${EXERCISES.map(ex => `<li data-id="${ex.id}">
        <div class="check"></div>${icoHtml(ex)}
        <div style="flex:1;min-width:0"><b>${esc(ex.name)}</b><div class="muted small">${esc(ex.cat)}${ex.perSide ? ' · per sida' : ''}</div></div>
        <input type="number" min="1" max="600" value="${ex.amount}" inputmode="numeric" aria-label="Antal">
        <span class="unit">${ex.type === 'time' ? 'sek' : 'reps'}</span>
      </li>`).join('')}
    </ul>
    <div class="sheet-actions"><button class="btn primary block" id="bSave">Spara pass</button></div>`);

  const list = $('#bList');
  list.addEventListener('click', e => {
    if (e.target.matches('input')) return;
    const li = e.target.closest('li'); if (!li) return;
    const id = li.dataset.id;
    if (chosen.has(id)) { chosen.delete(id); li.classList.remove('on'); li.querySelector('.check').textContent = ''; }
    else { chosen.set(id, true); li.classList.add('on'); }
    // numrera ordningen
    [...chosen.keys()].forEach((k, i) => { list.querySelector(`li[data-id="${k}"] .check`).textContent = i + 1; });
  });
  $('#bSave').addEventListener('click', () => {
    const name = $('#bName').value.trim() || 'Mitt pass';
    if (!chosen.size) { toast('Välj minst en övning'); return; }
    const items = [...chosen.keys()].map(id => {
      const v = parseInt(list.querySelector(`li[data-id="${id}"] input`).value, 10);
      const it = { ex: id, amount: v > 0 ? v : EX[id].amount };
      if (id === 'uppvarmning') it.warmup = true;
      return it;
    });
    customWorkouts.push({ id: 'c' + Date.now(), name, desc: 'Ditt eget pass.', items });
    store.set('kv_custom', customWorkouts);
    closeSheet(); renderPass(); toast('Passet sparades 💪');
  });
}

/* =========================================================
   ÖVNINGAR-VY
   ========================================================= */
let catFilter = 'Alla';
function renderExercises() {
  const cats = ['Alla', ...Object.keys(CATS)];
  $('#catFilter').innerHTML = cats.map(c => `<button class="chip ${c === catFilter ? 'active' : ''}" data-cat="${c}">${c === 'Alla' ? '' : catIcon(c) + ' '}${c}</button>`).join('');
  const list = EXERCISES.filter(e => catFilter === 'Alla' || e.cat === catFilter);
  $('#exerciseList').innerHTML = list.map(ex => `
    <button class="card" data-exercise="${ex.id}">
      <div class="card-row"><div class="ico has-fig big">${FIG.svg(ex.id)}</div><div><h3>${esc(ex.name)}</h3><div class="sub">${esc(ex.muscles)}</div></div></div>
    </button>`).join('');
}
$('#catFilter').addEventListener('click', e => { const c = e.target.closest('[data-cat]'); if (c) { catFilter = c.dataset.cat; renderExercises(); } });

/* =========================================================
   HISTORIK
   ========================================================= */
function renderHistory() {
  const wk = history.filter(h => new Date(h.date) >= startOfWeek()).length;
  const totalTime = history.reduce((s, h) => s + (h.duration || 0), 0);
  $('#stats').innerHTML = `
    <div class="stat"><div class="v">${wk}</div><div class="l">Denna vecka</div></div>
    <div class="stat"><div class="v">${history.length}</div><div class="l">Pass totalt</div></div>
    <div class="stat"><div class="v">${Math.round(totalTime / 60)}</div><div class="l">Minuter</div></div>`;
  if (!history.length) {
    $('#historyList').innerHTML = '<div class="empty">Här dyker dina genomförda pass upp. Kör ditt första pass så är du igång!</div>';
    return;
  }
  $('#historyList').innerHTML = history.slice().reverse().map(h => {
    const d = new Date(h.date);
    const when = d.toLocaleDateString('sv-SE', { weekday: 'long', day: 'numeric', month: 'short' }) + ' ' + d.toLocaleTimeString('sv-SE', { hour: '2-digit', minute: '2-digit' });
    return `<div class="card hist"><div class="card-row">
      <div class="ico">${h.completed ? '✅' : '⏸️'}</div>
      <div><h3>${esc(h.name)}</h3><div class="when">${when}</div>
        <div class="sub">Nivå ${levelName(h.level) || '–'} · ${fmtDuration(h.duration)} · ${h.sets} set${h.reps ? ` · ${h.reps} reps` : ''}</div></div>
      <button class="del" data-del="${h.date}" aria-label="Ta bort">🗑</button>
    </div></div>`;
  }).join('');
}
$('#historyList').addEventListener('click', async e => {
  const b = e.target.closest('[data-del]'); if (!b) return;
  if (!await ask('Ta bort det här passet från historiken?', 'Ta bort')) return;
  history = history.filter(h => String(h.date) !== b.dataset.del);
  store.set('kv_history', history); renderHistory(); renderPass();
});

/* =========================================================
   INSTÄLLNINGAR
   ========================================================= */
function renderSettings() {
  document.querySelectorAll('.settings .seg').forEach(seg => {
    const key = seg.dataset.setting;
    seg.querySelectorAll('button').forEach(b => b.classList.toggle('active', b.dataset.val === settings[key]));
  });
}
document.querySelectorAll('.settings .seg').forEach(seg => seg.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  settings[seg.dataset.setting] = b.dataset.val; store.set('kv_settings', settings);
  renderSettings(); renderPass();
}));
$('#clearHistory').addEventListener('click', async () => {
  if (!history.length) { toast('Historiken är redan tom'); return; }
  if (!await ask('Rensa all historik? Det går inte att ångra.', 'Rensa')) return;
  history = []; store.set('kv_history', history); renderPass(); toast('Historiken rensades');
});

/* =========================================================
   LJUD, VIBRATION, SKÄRMLÅS
   ========================================================= */
let audioCtx = null;
function initAudio() {
  if (audioCtx) return;
  try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch { audioCtx = null; }
}
function beep(freq = 880, dur = 0.12, vol = 0.25) {
  if (settings.sound !== 'on' || !audioCtx) return;
  try {
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.frequency.value = freq; o.type = 'sine';
    g.gain.setValueAtTime(vol, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
    o.connect(g).connect(audioCtx.destination); o.start(); o.stop(audioCtx.currentTime + dur);
  } catch { /* ignorera */ }
}
function buzz(p) { if (settings.sound === 'on' && navigator.vibrate) navigator.vibrate(p); }

let wakeLock = null;
async function lockScreen() {
  try { if ('wakeLock' in navigator) wakeLock = await navigator.wakeLock.request('screen'); } catch { /* ej tillåtet */ }
}
function releaseScreen() { try { wakeLock?.release(); } catch { } wakeLock = null; }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && run) lockScreen(); });

/* =========================================================
   TRÄNINGSSPELARE
   ========================================================= */
let run = null;     // aktivt pass
let ticker = null;

function buildSteps(w, sets, rest, mode) {
  const steps = [];
  const main = w.items.filter(i => !i.warmup && EX[i.ex]);
  const warm = w.items.filter(i => i.warmup && EX[i.ex]);
  const expand = (it, set) => {
    const ex = EX[it.ex]; const amount = it.amount ?? ex.amount;
    const base = { kind: 'work', ex: ex.id, amount, set, warmup: !!it.warmup };
    if (ex.type === 'time' && ex.perSide) {
      return [{ ...base, side: 'Vänster sida' }, { kind: 'rest', secs: 5, label: 'Byt sida', short: true }, { ...base, side: 'Höger sida' }];
    }
    return [{ ...base, side: ex.perSide ? 'Per sida' : '' }];
  };
  warm.forEach(it => { steps.push(...expand(it, 0)); steps.push({ kind: 'rest', secs: 20, label: 'Gör dig redo', short: true }); });

  if (mode === 'circuit') {
    for (let s = 1; s <= sets; s++) {
      main.forEach((it, i) => {
        steps.push(...expand(it, s));
        if (i < main.length - 1) steps.push({ kind: 'rest', secs: 20, label: 'Nästa övning', short: true });
      });
      if (s < sets) steps.push({ kind: 'rest', secs: rest, label: `Vila – varv ${s} klart` });
    }
  } else {
    main.forEach((it, i) => {
      for (let s = 1; s <= sets; s++) {
        steps.push(...expand(it, s));
        if (!(i === main.length - 1 && s === sets)) steps.push({ kind: 'rest', secs: rest, label: s === sets ? 'Vila – nästa övning' : 'Vila' });
      }
    });
  }
  if (steps.length && steps[steps.length - 1].kind === 'rest') steps.pop();
  return steps;
}

function startWorkout(w, sets, level) {
  initAudio();
  const steps = buildSteps(w, sets, +settings.rest, settings.mode);
  if (!steps.length) { toast('Passet har inga övningar'); return; }
  run = {
    workout: w, sets, level, steps, i: 0,
    startedAt: Date.now(), reps: 0, setsDone: 0,
    phase: null, endAt: 0, remaining: 0, total: 0, paused: false, repCount: 0,
  };
  $('#player').classList.add('open'); $('#player').setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
  lockScreen();
  enterStep();
}

function stopTicker() { clearInterval(ticker); ticker = null; }

function enterStep() {
  stopTicker();
  const st = run.steps[run.i];
  run.paused = false;
  if (st.kind === 'rest') {
    startTimer(st.secs, 'rest');
  } else {
    const ex = EX[st.ex];
    if (ex.type === 'time') startTimer(5, 'prep');  // 5 s "gör dig redo"
    else { run.phase = 'reps'; run.repCount = st.amount; }
  }
  renderPlayer();
}

function startTimer(secs, phase) {
  run.phase = phase; run.total = secs; run.remaining = secs;
  run.endAt = Date.now() + secs * 1000; run.lastBeep = null;
  stopTicker();
  ticker = setInterval(tick, 200);
}

function tick() {
  if (!run || run.paused) return;
  run.remaining = (run.endAt - Date.now()) / 1000;
  const sec = Math.ceil(run.remaining);
  if (sec <= 3 && sec > 0 && run.lastBeep !== sec) { run.lastBeep = sec; beep(660, 0.1); }
  if (run.remaining <= 0) {
    stopTicker();
    if (run.phase === 'prep') {
      beep(990, 0.25); buzz(150);
      const st = run.steps[run.i];
      startTimer(st.amount, 'work');
      renderPlayer();
      return;
    }
    beep(990, 0.3); buzz([120, 80, 120]);
    completeStep();
    return;
  }
  updateTimerUI();
}

function completeStep() {
  const st = run.steps[run.i];
  if (st.kind === 'work' && !st.warmup) {
    // räkna set en gång per övning-set (sidplanka: räknas på höger sida)
    if (st.side !== 'Vänster sida') run.setsDone++;
    if (EX[st.ex].type === 'reps') run.reps += run.repCount * (EX[st.ex].perSide ? 2 : 1);
  }
  run.i++;
  if (run.i >= run.steps.length) finishWorkout(true);
  else enterStep();
}

function nextWorkStep(from) {
  for (let j = from; j < run.steps.length; j++) if (run.steps[j].kind === 'work') return run.steps[j];
  return null;
}

function ringHtml() {
  return `<div class="ring">
    <svg viewBox="0 0 120 120"><circle class="bg" cx="60" cy="60" r="52"/><circle class="fg" id="ringFg" cx="60" cy="60" r="52" stroke-dasharray="326.73" stroke-dashoffset="0"/></svg>
    <div class="time" id="ringTime">${fmtClock(run.remaining)}</div>
  </div>`;
}
function updateTimerUI() {
  const t = $('#ringTime'), fg = $('#ringFg');
  if (t) t.textContent = run.phase === 'prep' ? Math.max(1, Math.ceil(run.remaining)) : fmtClock(run.remaining);
  if (fg) fg.setAttribute('stroke-dashoffset', String(326.73 * (1 - Math.max(0, run.remaining) / run.total)));
}

function renderPlayer() {
  const st = run.steps[run.i];
  const player = $('#player');
  player.classList.toggle('rest', st.kind === 'rest');
  $('#plBar').style.width = `${(run.i / run.steps.length) * 100}%`;
  const workStep = st.kind === 'work' ? st : nextWorkStep(run.i);
  $('#plInfo').style.visibility = workStep ? 'visible' : 'hidden';

  const meta = st.kind === 'work'
    ? (st.warmup ? '<b>Uppvärmning</b>' : `${run.workout.name.length > 22 ? '' : esc(run.workout.name) + ' · '}<b>Set ${st.set} av ${run.sets}</b>`)
    : `<b>${esc(run.workout.name)}</b>`;
  $('#plMeta').innerHTML = meta;

  const body = $('#plBody');
  if (st.kind === 'rest') {
    const nx = nextWorkStep(run.i);
    const ex = nx && EX[nx.ex];
    body.innerHTML = `
      <div class="pl-kicker">${esc(st.label)}</div>
      ${ringHtml()}
      ${ex ? `<div class="next-up">${icoHtml(ex)}<div><div class="muted small">Härnäst${nx.set ? ` · set ${nx.set}` : ''}</div><b>${esc(ex.name)}</b> <span class="muted">· ${fmtAmount(ex, nx.amount)}</span></div></div>` : ''}
      <div class="pl-actions">
        <button class="btn ghost" id="plAdd">+15 s</button>
        <button class="btn primary" id="plSkip">Hoppa över ⏭</button>
      </div>`;
    $('#plAdd').onclick = () => { run.endAt += 15000; run.total += 15; tick(); };
    $('#plSkip').onclick = () => { stopTicker(); completeStep(); };
    updateTimerUI();
    return;
  }

  const ex = EX[st.ex];
  const head = `
    ${FIG.has(ex.id) ? `<div class="pl-fig">${FIG.svg(ex.id, { anim: true })}</div>` : `<div class="pl-big-ico">${catIcon(ex.cat)}</div>`}
    <div class="pl-name">${esc(ex.name)}</div>
    ${st.side ? `<div><span class="pl-side">${esc(st.side)}</span></div>` : ''}`;

  if (ex.type === 'reps') {
    body.innerHTML = `${head}
      <div class="reps">
        <button class="round-btn" id="repMinus" aria-label="Färre">−</button>
        <div><div class="num" id="repNum">${run.repCount}</div><div class="unit">reps${ex.perSide ? ' per sida' : ''}</div></div>
        <button class="round-btn" id="repPlus" aria-label="Fler">+</button>
      </div>
      <p class="muted small">Justera om du gjorde fler eller färre.</p>
      <div class="pl-actions">
        <button class="btn ghost" id="plPrev" ${run.i === 0 ? 'disabled' : ''}>⏮</button>
        <button class="btn primary" id="plDone" style="flex:3">Klar ✓</button>
      </div>`;
    $('#repMinus').onclick = () => { run.repCount = Math.max(0, run.repCount - 1); $('#repNum').textContent = run.repCount; };
    $('#repPlus').onclick = () => { run.repCount++; $('#repNum').textContent = run.repCount; };
    $('#plDone').onclick = () => { beep(990, 0.12); completeStep(); };
    $('#plPrev').onclick = prevStep;
  } else {
    const prep = run.phase === 'prep';
    body.innerHTML = `${head}
      <div class="pl-kicker">${prep ? 'Gör dig redo…' : 'Kör!'}</div>
      ${ringHtml()}
      <div class="pl-actions">
        <button class="btn ghost" id="plPrev" ${run.i === 0 ? 'disabled' : ''}>⏮</button>
        <button class="btn ghost" id="plPause">${run.paused ? '▶ Fortsätt' : '⏸ Paus'}</button>
        <button class="btn primary" id="plSkip">Klar ⏭</button>
      </div>`;
    $('#plPause').onclick = togglePause;
    $('#plSkip').onclick = () => { stopTicker(); completeStep(); };
    $('#plPrev').onclick = prevStep;
    updateTimerUI();
  }
}

function togglePause() {
  if (!run) return;
  if (run.paused) { run.paused = false; run.endAt = Date.now() + run.remaining * 1000; ticker = ticker || setInterval(tick, 200); }
  else { run.paused = true; run.remaining = (run.endAt - Date.now()) / 1000; }
  const b = $('#plPause'); if (b) b.textContent = run.paused ? '▶ Fortsätt' : '⏸ Paus';
}

function prevStep() {
  if (!run || run.i === 0) return;
  // hoppa tillbaka till föregående arbetssteg
  let j = run.i - 1;
  while (j > 0 && run.steps[j].kind === 'rest') j--;
  run.i = j; enterStep();
}

function finishWorkout(completed) {
  stopTicker();
  const duration = Math.round((Date.now() - run.startedAt) / 1000);
  if (completed || run.setsDone > 0) {
    history.push({
      date: Date.now(), name: run.workout.name, workoutId: run.workout.id,
      level: run.level, duration, sets: run.setsDone, reps: run.reps, completed,
    });
    store.set('kv_history', history);
  }
  if (!completed) { closePlayer(); if (run?.setsDone) toast('Passet sparades som påbörjat'); run = null; renderPass(); return; }

  $('#player').classList.remove('rest');
  $('#plBar').style.width = '100%';
  $('#plMeta').innerHTML = '<b>Klart!</b>';
  $('#plInfo').style.visibility = 'hidden';
  $('#plBody').innerHTML = `
    <div class="finish-ico">🏆</div>
    <div class="pl-name">Bra jobbat!</div>
    <p class="muted">Du körde <b>${esc(run.workout.name)}</b> på nivå ${levelName(run.level)}.</p>
    <div class="finish-stats">
      <div class="stat"><div class="v">${Math.max(1, Math.round(duration / 60))}</div><div class="l">minuter</div></div>
      <div class="stat"><div class="v">${run.setsDone}</div><div class="l">set</div></div>
      <div class="stat"><div class="v">${run.reps}</div><div class="l">reps</div></div>
    </div>
    <p class="muted small">Avsluta gärna med lite stretching. Vila en dag innan nästa helkroppspass.</p>
    <div class="pl-actions"><button class="btn primary" id="plFinish">Stäng</button></div>`;
  beep(523, 0.15); setTimeout(() => beep(659, 0.15), 160); setTimeout(() => beep(784, 0.3), 320);
  buzz([100, 60, 100, 60, 200]);
  $('#plFinish').onclick = () => { closePlayer(); run = null; renderPass(); };
}

function closePlayer() {
  stopTicker(); releaseScreen();
  $('#player').classList.remove('open', 'rest'); $('#player').setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
}

$('#plClose').addEventListener('click', async () => {
  if (!run) { closePlayer(); return; }
  if (run.i >= run.steps.length) { closePlayer(); run = null; return; }
  const wasPaused = run.paused; if (!wasPaused && run.phase !== 'reps') togglePause();
  if (await ask('Avsluta passet? Det du hunnit göra sparas i historiken.', 'Avsluta')) finishWorkout(false);
  else if (!wasPaused && run && run.paused) togglePause();
});
$('#plInfo').addEventListener('click', () => {
  if (!run) return;
  const st = run.steps[run.i];
  const ws = st.kind === 'work' ? st : nextWorkStep(run.i);
  if (!ws) return;
  if (!run.paused && run.phase !== 'reps') togglePause();
  openSheet(exerciseDetailHtml(EX[ws.ex]));
});
// sheeten ska ligga ovanför spelaren
sheet.style.zIndex = 90;

/* =========================================================
   START
   ========================================================= */
renderPass();
renderExercises();
renderSettings();

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
