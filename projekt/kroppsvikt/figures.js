'use strict';
/* =========================================================
   ÖVNINGSFIGURER
   Varje övning har två poser (A = start, B = slut). Figuren
   räknas fram med enkel invers kinematik så att armar och ben
   alltid har samma längd, och animeras mellan poserna.
   Koordinater: viewBox 0 -12 160 142, golvet ligger på y = 120.
   ========================================================= */
const FIG = (() => {
  const ARM = [20, 19], LEG = [25, 24], HEAD_R = 8.5, NECK = 13.5, GROUND = 120;

  const C = {
    near: '#eef1f6', far: '#8b94a7', torso: '#eef1f6',
    accent: '#c6f432', ground: '#2e3442', prop: '#3d4556', propFill: '#262b36',
  };

  /* ---------- Rekvisita ---------- */
  const PROPS = {
    chair: `<g stroke="${C.prop}" stroke-width="4" stroke-linecap="round" fill="none">
        <path d="M22 120 V84 H60 V120"/><path d="M24 84 V46"/></g>`,
    table: `<g stroke="${C.prop}" stroke-width="4" stroke-linecap="round" fill="none">
        <path d="M66 50 H152"/><path d="M146 50 V120"/><path d="M74 50 V64"/></g>`,
    mat: `<rect x="8" y="118" width="144" height="3" rx="1.5" fill="${C.accent}" opacity=".25"/>`,
  };

  /* ---------- Poser ----------
     S axel, P höft, W1/W2 händer, F1/F2 fötter (1 = närmast, 2 = bortre)
     E1/E2/K1/K2 = valfria fasta armbågar/knän, H = valfritt huvud
     h = riktningstips för armbåge/knä {e1,e2,k1,k2}, face = 1 höger, -1 vänster, 0 = framifrån */
  const P = {
    uppvarmning: { face: 0, A: {
        S: [80, 37], P: [80, 75], W1: [72, 76], W2: [88, 76], F1: [74, 120], F2: [86, 120],
        h: { e1: [-1, 0], e2: [1, 0], k1: [-1, 0], k2: [1, 0] } },
      B: {
        S: [80, 37], P: [80, 75], W1: [56, 2], W2: [104, 2], F1: [58, 120], F2: [102, 120],
        h: { e1: [-1, 0], e2: [1, 0], k1: [-1, 0], k2: [1, 0] } } },

    armhavning: { A: {
        S: [104, 82], P: [73, 104], K1: [50, 120], K2: [48, 120], F1: [30, 104], F2: [28, 106],
        W1: [106, 120], W2: [102, 120], h: { e1: [-1, -1], e2: [-1, -1] } },
      B: {
        S: [102, 106], P: [74, 114], K1: [50, 120], K2: [48, 120], F1: [30, 104], F2: [28, 106],
        W1: [106, 120], W2: [102, 120], h: { e1: [-1, -1], e2: [-1, -1] } } },

    knaboj: { A: {
        S: [82, 33], P: [80, 71], W1: [120, 36], W2: [118, 38], F1: [80, 120], F2: [76, 120] },
      B: {
        S: [80, 62], P: [58, 94], W1: [118, 60], W2: [116, 62], F1: [80, 120], F2: [76, 120] } },

    planka: { mat: true, A: {
        S: [106, 100], P: [69, 109], E1: [106, 120], E2: [102, 120], W1: [126, 120], W2: [122, 120],
        F1: [22, 120], F2: [20, 120], h: { k1: [0, -1], k2: [0, -1] }, face: 1, toesDown: true },
      B: {
        S: [106, 100], P: [69, 108], E1: [106, 120], E2: [102, 120], W1: [126, 120], W2: [122, 120],
        F1: [22, 120], F2: [20, 120], h: { k1: [0, -1], k2: [0, -1] }, face: 1, toesDown: true } },

    hoftlyft: { mat: true, A: {
        S: [44, 115], P: [80, 114], H: [30, 111], W1: [82, 118], W2: [80, 118],
        F1: [112, 120], F2: [108, 120], h: { k1: [0, -1], k2: [0, -1], e1: [0, -1], e2: [0, -1] } },
      B: {
        S: [44, 113], P: [80, 93], H: [30, 111], W1: [80, 118], W2: [78, 118],
        F1: [112, 120], F2: [108, 120], h: { k1: [0, -1], k2: [0, -1], e1: [0, -1], e2: [0, -1] } } },

    utfall: { A: {
        S: [81, 33], P: [80, 71], W1: [88, 70], W2: [86, 70], F1: [82, 120], F2: [78, 120],
        h: { e1: [-1, 0], e2: [-1, 0] } },
      B: {
        S: [74, 56], P: [72, 93], W1: [80, 92], W2: [78, 92], F1: [98, 120], F2: [40, 118],
        h: { e1: [-1, 0], e2: [-1, 0], k1: [1, -1], k2: [0, 1] }, T2: [46, 120] } },

    rodd: { props: ['table'], A: {
        S: [112, 92], P: [75, 103], W1: [114, 52], W2: [110, 52], F1: [22, 118], F2: [20, 118],
        h: { k1: [0, -1], k2: [0, -1] }, toesUp: true },
      B: {
        S: [98, 76], P: [65, 95], W1: [114, 52], W2: [110, 52], F1: [22, 118], F2: [20, 118],
        h: { e1: [0, 1], e2: [0, 1], k1: [0, -1], k2: [0, -1] }, toesUp: true } },

    dips: { props: ['chair'], A: {
        S: [64, 46], P: [66, 84], W1: [60, 84], W2: [56, 84], F1: [104, 120], F2: [100, 120],
        h: { e1: [-1, 0], e2: [-1, 0], k1: [1, -1], k2: [1, -1] } },
      B: {
        S: [68, 66], P: [70, 103], W1: [60, 84], W2: [56, 84], F1: [106, 120], F2: [102, 120],
        h: { e1: [-1, -0.3], e2: [-1, -0.3], k1: [1, -1], k2: [1, -1] } } },

    birddog: { mat: true, A: {
        S: [98, 86], P: [62, 95], W1: [100, 120], W2: [96, 120], K1: [62, 120], K2: [58, 120],
        F1: [38, 120], F2: [34, 120], toes: false },
      B: {
        S: [98, 86], P: [62, 95], W1: [136, 82], W2: [96, 120], K1: [62, 120],
        F1: [38, 120], F2: [14, 92], h: { k2: [0, -1], e1: [0, -1] }, toes: false } },

    sidplanka: { mat: true, face: 0, A: {
        S: [106, 100], P: [74, 116], E2: [106, 120], W2: [122, 120], W1: [84, 110],
        K1: [50, 119], K2: [50, 119], F1: [32, 108], F2: [32, 108], h: { e1: [0, -1] }, toes: false },
      B: {
        S: [106, 100], P: [73, 109], E2: [106, 120], W2: [122, 120], W1: [108, 61],
        K1: [50, 119], K2: [50, 119], F1: [32, 108], F2: [32, 108], toes: false } },

    tahavning: { A: {
        S: [81, 33], P: [80, 71], W1: [84, 72], W2: [80, 72], F1: [80, 120], F2: [77, 120] },
      B: {
        S: [81, 24], P: [80, 62], W1: [84, 63], W2: [80, 63], F1: [78, 111], F2: [75, 111],
        T1: [87, 120], T2: [84, 120] } },

    hoppknaboj: { A: {
        S: [80, 62], P: [58, 94], W1: [52, 98], W2: [50, 96], F1: [80, 120], F2: [76, 120],
        h: { e1: [1, 0], e2: [1, 0] } },
      B: {
        S: [82, 24], P: [80, 62], W1: [108, -6], W2: [104, -6], F1: [80, 110], F2: [77, 111],
        T1: [85, 116], T2: [82, 117] } },

    reardelt: { face: 0, A: {
        S: [80, 58], P: [80, 74], H: [80, 47], W1: [74, 96], W2: [86, 96],
        F1: [68, 120], F2: [92, 120], h: { e1: [-1, 0], e2: [1, 0], k1: [-1, 0], k2: [1, 0] } },
      B: {
        S: [80, 58], P: [80, 74], H: [80, 47], W1: [42, 62], W2: [118, 62],
        F1: [68, 120], F2: [92, 120], h: { e1: [0, 1], e2: [0, 1], k1: [-1, 0], k2: [1, 0] } } },

    knabojpress: { A: {
        S: [80, 62], P: [58, 94], W1: [88, 56], W2: [86, 58], F1: [80, 120], F2: [76, 120],
        h: { e1: [0, 1], e2: [0, 1] } },
      B: {
        S: [81, 33], P: [80, 71], W1: [92, -5], W2: [90, -5], F1: [80, 120], F2: [76, 120] } },

    enbensmarklyft: { A: {
        S: [81, 33], P: [80, 71], W1: [84, 72], W2: [80, 72], F1: [80, 120], F2: [70, 110],
        h: { k2: [1, 0] } },
      B: {
        S: [116, 64], P: [80, 72], W1: [118, 102], W2: [114, 102], F1: [82, 120], F2: [32, 64],
        h: { k2: [0, 1] }, T2: [30, 72] } },

    snedrotation: { face: 0, A: {
        S: [80, 37], P: [80, 75], E1: [62, 26], W1: [74, 18], E2: [98, 26], W2: [86, 18],
        F1: [72, 120], F2: [88, 120], h: { k1: [-1, 0], k2: [1, 0] } },
      B: {
        S: [86, 39], P: [80, 76], E1: [66, 22], W1: [78, 16], E2: [102, 58], W2: [92, 26],
        F1: [72, 120], K2: [104, 76], F2: [104, 100], h: { k1: [-1, 0] } } },

    bergsklattrare: { A: {
        S: [114, 82], P: [80, 97], W1: [116, 120], W2: [112, 120], K1: [100, 104], F1: [82, 116],
        F2: [26, 119], h: { k2: [0, -1] }, toesDown: true },
      B: {
        S: [114, 82], P: [80, 97], W1: [116, 120], W2: [112, 120], F1: [26, 119],
        K2: [100, 106], F2: [80, 117], h: { k1: [0, -1] }, toesDown: true } },
  };

  /* ---------- Geometri ---------- */
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
  const len = v => Math.hypot(v[0], v[1]) || 0.0001;
  const unit = v => { const l = len(v); return [v[0] / l, v[1] / l]; };

  // tvåleds-IK: rot A, mål T, längder l1/l2 → mittled (armbåge/knä) + slutpunkt
  function ik(A, T, l1, l2, hint) {
    const d0 = sub(T, A); let d = len(d0); const u = unit(d0);
    const max = l1 + l2 - 0.01;
    if (d >= max) return { mid: [A[0] + u[0] * l1, A[1] + u[1] * l1], end: [A[0] + u[0] * max, A[1] + u[1] * max] };
    d = Math.max(d, Math.abs(l1 - l2) + 0.01);
    const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
    const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
    const m = [A[0] + u[0] * a, A[1] + u[1] * a];
    const c1 = [m[0] - u[1] * h, m[1] + u[0] * h], c2 = [m[0] + u[1] * h, m[1] - u[0] * h];
    const dot = c => (c[0] - A[0]) * hint[0] + (c[1] - A[1]) * hint[1];
    return { mid: dot(c1) >= dot(c2) ? c1 : c2, end: T };
  }

  function resolve(pose, face) {
    const h = pose.h || {};
    const f = pose.face ?? face ?? 1;
    const S = pose.S, Pp = pose.P;
    const H = pose.H || (() => { const u = unit(sub(S, Pp)); return [S[0] + u[0] * NECK, S[1] + u[1] * NECK]; })();
    const limb = (root, mid, end, L, hint) => {
      if (mid) return { mid, end };
      return ik(root, end, L[0], L[1], hint);
    };
    const a1 = limb(S, pose.E1, pose.W1, ARM, h.e1 || [-f || -1, 0.4]);
    const a2 = limb(S, pose.E2, pose.W2, ARM, h.e2 || [-f || -1, 0.4]);
    const l1 = limb(Pp, pose.K1, pose.F1, LEG, h.k1 || [f || 1, 0]);
    const l2 = limb(Pp, pose.K2, pose.F2, LEG, h.k2 || [f || 1, 0]);
    // tår
    const toe = (F, T) => {
      if (pose.toes === false || f === 0) return null;
      if (T) return T;
      if (pose.toesDown) return [F[0] + 1 * f, F[1] - 6]; // på tå i planka
      if (pose.toesUp) return [F[0] + 1 * f, F[1] - 7];
      return [F[0] + 8 * f, F[1]];
    };
    return {
      H, S, P: Pp,
      E1: a1.mid, W1: a1.end, E2: a2.mid, W2: a2.end,
      K1: l1.mid, F1: l1.end, K2: l2.mid, F2: l2.end,
      T1: toe(l1.end, pose.T1), T2: toe(l2.end, pose.T2),
    };
  }

  const lerp = (a, b, t) => a && b ? [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t] : (t < .5 ? a : b);
  function mix(A, B, t) { const o = {}; for (const k in A) o[k] = lerp(A[k], B[k], t); return o; }

  /* ---------- Rita ---------- */
  const n = v => v.toFixed(1);
  const path = (pts, color, w) => `<polyline points="${pts.filter(Boolean).map(p => n(p[0]) + ',' + n(p[1])).join(' ')}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;

  function drawBody(j) {
    return (
      path([j.S, j.E2, j.W2], C.far, 6.5) +
      path([j.P, j.K2, j.F2, j.T2], C.far, 7) +
      path([j.S, j.P], C.torso, 10) +
      path([j.P, j.K1, j.F1, j.T1], C.near, 7.5) +
      path([j.S, j.E1, j.W1], C.near, 6.5) +
      `<circle cx="${n(j.H[0])}" cy="${n(j.H[1])}" r="${HEAD_R}" fill="${C.near}"/>`
    );
  }

  const cache = {};
  function poses(id) {
    if (cache[id]) return cache[id];
    const p = P[id]; if (!p) return null;
    return (cache[id] = { A: resolve(p.A, p.face), B: resolve(p.B, p.face), def: p });
  }

  function svg(id, { cls = '', anim = false, pose = 'B' } = {}) {
    const ps = poses(id); if (!ps) return '';
    const props = (ps.def.props || []).map(k => PROPS[k]).join('') + (ps.def.mat ? PROPS.mat : '');
    return `<svg class="fig ${cls}" viewBox="0 -12 160 142" ${anim ? `data-fig-anim="${id}"` : ''} aria-hidden="true">
      <line x1="4" y1="${GROUND + 1.5}" x2="156" y2="${GROUND + 1.5}" stroke="${C.ground}" stroke-width="3" stroke-linecap="round"/>
      ${props}<g class="fig-body">${drawBody(ps[pose])}</g></svg>`;
  }

  /* ---------- Animation ---------- */
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const CYCLE = 2600; // ms för en hel rörelse fram och tillbaka
  const ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  function phase(ms) {
    const x = (ms % CYCLE) / CYCLE;           // 0..1
    if (x < .15) return 0;                     // vila i A
    if (x < .45) return ease((x - .15) / .3);  // A → B
    if (x < .6) return 1;                      // vila i B
    if (x < .9) return 1 - ease((x - .6) / .3);// B → A
    return 0;
  }
  function loop(ms) {
    const els = document.querySelectorAll('svg[data-fig-anim]');
    if (els.length) {
      const t = phase(ms);
      els.forEach(el => {
        const ps = poses(el.dataset.figAnim); if (!ps) return;
        const g = el.querySelector('.fig-body');
        if (g) g.innerHTML = drawBody(mix(ps.A, ps.B, t));
      });
    }
    requestAnimationFrame(loop);
  }
  if (!reduce) requestAnimationFrame(loop);

  return { svg, has: id => !!P[id] };
})();
