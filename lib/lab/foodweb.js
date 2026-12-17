// שרשרת המזון: אקולוגיה. לכל שחקן מין בטבע. בכל סיבוב פעולה אחת בסתר (חיזוק, מחסה או ציד של מין אחר) והמחשב מדמה טורף וטרף. מקבלים נקודות לפי שגשוג המין שלכם.
const { userError, shuffle } = require('./rng');

// מינים: r = קצב גידול טבעי (ירוק בלבד), m = תמותה, e = יעילות המרה
const SP = [
  { id: 'grass', name: 'עשב ושיחים', icon: '🌿', prey: [], N0: 57 },
  { id: 'locust', name: 'חגבים', icon: '🦗', prey: [0], N0: 46 },
  { id: 'gazelle', name: 'צבי ישראלי', icon: '🦌', prey: [0], N0: 30 },
  { id: 'lizard', name: 'לטאות', icon: '🦎', prey: [1], N0: 5 },
  { id: 'fox', name: 'שועל', icon: '🦊', prey: [2, 3], N0: 10 },
  { id: 'eagle', name: 'עיט', icon: '🦅', prey: [3, 4], N0: 8 },
];
// פרמטרים שנבחרו בחיפוש מספרי כך שכל ששת המינים שורדים לאורך זמן בלי התערבות
const P = { r: 0.5, K: 200, A: 0.01, H: 2, m: 0.1, e: 0.8, s: 0.002, imm: 0.2 };
const SUB = 10, DT = 0.3, ROUNDS = 8, ROUND_MS = 45000;
const ACTIONS = { boost: '➕ חיזוק (+35% מהמין שלכם)', shelter: '🛡 מחסה (תמותה וטריפה של המין שלכם יורדות בחצי)', cull: '🏹 ציד (−35% ממין אחר)' };

function step(N, shelter) {
  const n = N.slice();
  for (let t = 0; t < SUB; t++) {
    const d = n.map(() => 0);
    n.forEach((v, i) => {
      if (i === 0) { d[0] += P.r * v * (1 - v / P.K); return; }
      const prey = SP[i].prey, food = prey.reduce((a, p) => a + n[p], 0);
      const eaten = prey.map(p => P.A * v * n[p] / (1 + P.A * P.H * food));
      prey.forEach((p, k) => { d[p] -= eaten[k] * (shelter[p] ? 0.5 : 1); });
      d[i] += P.e * eaten.reduce((a, b) => a + b, 0) - P.m * v * (shelter[i] ? 0.5 : 1) - P.s * v * v + P.imm;
    });
    for (let i = 0; i < n.length; i++) n[i] = Math.max(0.01, Math.min(400, n[i] + d[i] * DT));
  }
  return n;
}

function init(players, opts, rng) {
  const order = shuffle(rng, [0, 1, 2, 3, 4, 5]);
  const own = players.map((_, i) => order[i]);
  const s = { names: players.map(p => p.name), own, N: SP.map(x => x.N0), score: players.map(() => 0), plans: {}, round: 1, maxRounds: Number(opts.rounds) || ROUNDS, hist: [SP.map(x => x.N0)], last: null, over: false, out: players.map(() => false) };
  s.deadlineAt = Date.now() + ROUND_MS; return s;
}

function resolve(s, rng) {
  const N = s.N.slice(), shelter = SP.map(() => false);
  const plans = s.plans;
  for (const p of Object.keys(plans)) { const a = plans[p]; if (a.type === 'shelter') shelter[s.own[p]] = true; }
  for (const p of Object.keys(plans)) {
    const a = plans[p];
    if (a.type === 'boost') N[s.own[p]] = Math.min(400, N[s.own[p]] * 1.35 + 2);
    else if (a.type === 'cull') N[a.target] *= 0.65;
  }
  const frames = [N.map(Math.round)]; let cur = N;
  for (let k = 0; k < 3; k++) { cur = step(cur, shelter); frames.push(cur.map(Math.round)); }
  s.N = cur; s.hist.push(cur.map(Math.round));
  const pts = s.names.map((_, p) => {
    const sp = s.own[p]; if (cur[sp] < SP[sp].N0 * 0.03) { s.out[p] = true; return 0; }
    return s.out[p] ? 0 : Math.max(0, Math.min(20, Math.round(10 * cur[sp] / SP[sp].N0)));
  });
  pts.forEach((v, p) => { s.score[p] += v; });
  s.last = { round: s.round, frames, plans, pts, shelter, n: s.round };
  (s.notes = s.notes || []).push(`סיבוב ${s.round}: ` + s.names.map((nm, p) => `${nm} (${SP[s.own[p]].icon}) +${pts[p]}`).join(' · '));
  if (s.round >= s.maxRounds) { s.over = true; return; }
  s.round++; s.plans = {}; s.deadlineAt = Date.now() + ROUND_MS;
}

function act(s, idx, a, rng) {
  if (s.over) throw userError('המשחק נגמר');
  if (s.plans[idx]) throw userError('כבר נעלתם בחירה');
  if (!['boost', 'shelter', 'cull', 'none'].includes(a.type)) throw userError('פעולה לא מוכרת');
  const plan = { type: a.type };
  if (a.type === 'cull') { const t = Math.round(Number(a.target)); if (!(t >= 0 && t < SP.length) || t === s.own[idx]) throw userError('בוחרים מין אחר לציד'); plan.target = t; }
  s.plans[idx] = plan;
  if (Object.keys(s.plans).length >= s.names.length) resolve(s, rng);
}
function tick(s, now, rng) { if (s.over || now < s.deadlineAt) return false; resolve(s, rng); return true; }

function view(s, idx) {
  return { species: SP.map(x => ({ id: x.id, name: x.name, icon: x.icon, prey: x.prey, N0: x.N0 })), N: s.N.map(Math.round), own: s.own, names: s.names, score: s.score, round: s.round, maxRounds: s.maxRounds, hist: s.hist, locked: s.names.map((_, i) => !!s.plans[i]), mine: s.plans[idx] || null, deadlineAt: s.deadlineAt, last: s.last, over: s.over, out: s.out, actions: ACTIONS };
}
const finished = s => s.over;
const winners = s => { const top = Math.max(...s.score); return s.score.map((v, i) => (v === top ? i : -1)).filter(i => i >= 0); };

module.exports = {
  id: 'foodweb', key: 'lab-foodweb', name: 'שרשרת המזון', min: 2, max: 6,
  tagline: 'כל שחקן אחראי על מין אחד בטבע הישראלי. חיזוק, מחסה או ציד: המחשב מדמה טורפים וטרף, ואוכלוסיות שוקעות ועולות.',
  options: [{ id: 'rounds', label: 'אורך', default: 8, values: [{ v: 5, label: '5 סיבובים' }, { v: 8, label: '8 סיבובים' }, { v: 12, label: '12 סיבובים' }] }],
  init, act, view, tick, deadline: s => s.deadlineAt, finished, winners,
  _: { step, SP },
};
