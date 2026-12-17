// נחלים ועמקים: טופוגרפיה והידרולוגיה. כל שחקן בונה סכר או חופר תעלה; המחשב מזרים מים לפי הגובה.
const { userError, int } = require('./rng');

const SIZES = { 9: '9×9 קטן', 11: '11×11 רגיל' };
const TURN_MS = 40000, ROUNDS = 6;

// שטח: גבעות בצד אחד, כפרים מפוזרים; מקורות מים בפסגות
function makeTerrain(n, rng) {
  const bumps = Array.from({ length: 5 }, () => ({ x: int(rng, n), y: int(rng, n), r: 2 + int(rng, 3), h: 3 + int(rng, 4) }));
  const h = [];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let v = 0; for (const b of bumps) v = Math.max(v, b.h - Math.hypot(x - b.x, y - b.y) * (b.h / b.r));
    h.push(Math.max(0, Math.round(v * 2) / 2));
  }
  return h;
}

function init(players, opts, rng) {
  const n = Number(opts.size) || 11, N = n * n, k = players.length;
  const hgt = makeTerrain(n, rng);
  const used = new Set();
  const spot = (f) => { for (let t = 0; t < 500; t++) { const i = int(rng, N); if (!used.has(i) && f(i)) { used.add(i); return i; } } for (let i = 0; i < N; i++) if (!used.has(i)) { used.add(i); return i; } };
  const peaks = [...hgt.keys()].sort((a, b) => hgt[b] - hgt[a]).slice(0, 3);
  const sources = []; for (const i of peaks) { if (sources.every(j => Math.abs((j % n) - (i % n)) + Math.abs(Math.floor(j / n) - Math.floor(i / n)) > 4)) sources.push(i); }
  if (sources.length < 2) sources.push(peaks[1], peaks[2]);
  sources.forEach(i => used.add(i));
  const villages = players.map(() => spot(i => hgt[i] <= 2));
  const s = { n, hgt, dam: Array(N).fill(0), dug: Array(N).fill(0), sources, villages, names: players.map(p => p.name), score: players.map(() => 0), actions: players.map(() => 2), round: 1, maxRounds: ROUNDS, flow: null, wet: Array(N).fill(0), last: null, over: false, turn: 0 };
  s.deadlineAt = Date.now() + TURN_MS; s.done = players.map(() => false);
  return s;
}

const hOf = (s, i) => s.hgt[i] + s.dam[i] - s.dug[i];
const nb = (s, i) => { const n = s.n, x = i % n, y = Math.floor(i / n), r = []; if (x > 0) r.push(i - 1); if (x < n - 1) r.push(i + 1); if (y > 0) r.push(i - n); if (y < n - 1) r.push(i + n); return r; };

// הזרמת מים: שלוש מנות מכל מקור. מים זורמים אל השכן הנמוך ביותר, ואם אין נמוך ממנו ממלאים בריכה וגולשים
function simulate(s) {
  const N = s.n * s.n, water = Array(N).fill(0), wet = Array(N).fill(0), path = [];
  for (const src of s.sources) {
    for (let drop = 0; drop < 6; drop++) {
      let i = src; const seen = new Set();
      for (let step = 0; step < 200; step++) {
        wet[i]++; if (drop === 0) path.push(i);
        const lvl = hOf(s, i) + water[i];
        const nbs = nb(s, i).filter(j => hOf(s, j) + water[j] < lvl).sort((a, b) => (hOf(s, a) + water[a]) - (hOf(s, b) + water[b]));
        if (!nbs.length) { water[i]++; break; } // בריכה: המים נעצרים ומעלים את המפלס
        const j = nbs[0]; if (seen.has(j)) break; seen.add(i); i = j;
        if (s.villages.includes(i)) { break; }
      }
    }
  }
  return { water, wet };
}

function settle(s) {
  const { water, wet } = simulate(s);
  const gain = s.names.map(() => 0), lose = s.names.map(() => 0);
  s.villages.forEach((v, p) => {
    const wv = water[v], passing = wet[v];
    if (wv >= 3) lose[p] += 3;        // שיטפון: המים נעצרים בכפר
    else if (passing > 0) gain[p] += Math.min(passing, 3); // מי שתייה זורמים דרך הכפר
  });
  s.score.forEach((_, p) => { s.score[p] += gain[p] - lose[p]; });
  s.flow = { water, wet, gain, lose };
  s.last = { round: s.round, gain, lose, n: s.round };
  (s.notes = s.notes || []).push(`סוף סבב ${s.round}: ` + s.names.map((nm, p) => `${nm} ${gain[p] - lose[p] >= 0 ? '+' : ''}${gain[p] - lose[p]}`).join(' · '));
}

function endTurnOrRound(s) {
  const live = s.names.map((_, i) => i);
  if (live.every(i => s.actions[i] <= 0 || s.done[i])) {
    settle(s);
    if (s.round >= s.maxRounds) { s.over = true; return; }
    s.round++; s.actions = s.names.map(() => 2); s.done = s.names.map(() => false); s.turn = 0; s.deadlineAt = Date.now() + TURN_MS; return;
  }
  let t = s.turn; for (let k = 0; k < s.names.length; k++) { t = (t + 1) % s.names.length; if (s.actions[t] > 0 && !s.done[t]) break; }
  s.turn = t; s.deadlineAt = Date.now() + TURN_MS;
}

function act(s, idx, a) {
  if (s.over) throw userError('המשחק נגמר');
  if (idx !== s.turn) throw userError('לא התור שלכם');
  if (a.type === 'done') { s.done[idx] = true; }
  else {
    const i = Math.round(Number(a.cell));
    if (!(i >= 0 && i < s.n * s.n)) throw userError('מחוץ ללוח');
    if (s.sources.includes(i) || s.villages.includes(i)) throw userError('אי אפשר לשנות מקור מים או כפר');
    if (a.type === 'dam') { if (s.dam[i] >= 3) throw userError('הסכר כבר בגובה מקסימלי'); s.dam[i]++; }
    else if (a.type === 'dig') { if (hOf(s, i) <= 0) throw userError('אי אפשר לחפור יותר'); s.dug[i]++; }
    else throw userError('פעולה לא מוכרת');
    s.actions[idx]--;
  }
  endTurnOrRound(s);
}
function tick(s, now) {
  if (s.over || now < s.deadlineAt) return false;
  s.done[s.turn] = true; endTurnOrRound(s); return true;
}

function view(s) {
  const preview = simulate(s);
  return { n: s.n, h: s.hgt.map((_, i) => hOf(s, i)), dam: s.dam, dug: s.dug, sources: s.sources, villages: s.villages, names: s.names, score: s.score, actions: s.actions, done: s.done, turn: s.turn, round: s.round, maxRounds: s.maxRounds, over: s.over, deadlineAt: s.deadlineAt, last: s.last, wet: preview.wet, water: preview.water };
}
const finished = s => s.over;
const winners = s => { const top = Math.max(...s.score); return s.score.map((v, i) => (v === top ? i : -1)).filter(i => i >= 0); };

module.exports = {
  id: 'rivers', key: 'lab-rivers', name: 'נחלים ועמקים', min: 2, max: 6,
  tagline: 'שני מקורות מים בפסגות, כפר לכל שחקן. בונים סכרים וחופרים תעלות: המים זורמים לפי הגובה, והמחשב מחשב לאן.',
  options: [{ id: 'size', label: 'גודל מפה', default: 11, values: Object.entries(SIZES).map(([v, label]) => ({ v: Number(v), label })) }],
  init, act, view, tick, deadline: s => s.deadlineAt, finished, winners,
  _: { simulate, hOf },
};
