// מגדל האיזון: בונים מגדל בתורות. המחשב מחשב מרכז מסה לכל קומה; מי שהמגדל קורס בתורו מפסיד את הסיבוב.
const { userError, pick, int } = require('./rng');

const MATS = {
  balsa: { name: 'בלסה', dens: 0.3, color: '#e8d3a0' },
  wood: { name: 'עץ', dens: 1, color: '#b9854f' },
  stone: { name: 'אבן', dens: 2.2, color: '#8d96a3' },
  lead: { name: 'עופרת', dens: 4, color: '#4a4f66' },
};
const BASE = { x0: -10, x1: 10 };
const HAND = 3, TURN_MS = 45000, XMAX = 14, EPS = 1e-9;
const ROUNDS = { 3: 'קצר (3)', 5: 'רגיל (5)', 8: 'ארוך (8)' };

const r1 = v => Math.round(v * 100) / 100;
function newBlock(s, rng) {
  const mat = pick(rng, Object.keys(MATS)), w = 3 + int(rng, 7);
  return { id: ++s.nextId, mat, w, m: r1(w * MATS[mat].dens) };
}
function refill(s, rng, i) { while (s.hands[i].length < HAND) s.hands[i].push(newBlock(s, rng)); }

// מרכז מסה של הקומות k..הכי עליונה
function comFrom(levels, k) {
  let M = 0, S = 0;
  for (let i = k; i < levels.length; i++) { M += levels[i].m; S += levels[i].m * (levels[i].x0 + levels[i].x1) / 2; }
  return M ? S / M : 0;
}
// מחזיר את הקומה הראשונה שאינה יציבה (או -1) ואת השוליים הקטנים ביותר
// ככל שהמגדל גבוה יותר הרוח מנדנדת אותו: מרכז המסה חייב להיות רחוק יותר מקצה התמיכה
const SWAY = 0.45, FREE = 5;
const sway = levels => SWAY * Math.max(0, levels.length - 1 - FREE);
function check(levels) {
  let worst = Infinity, bad = -1;
  const need = sway(levels);
  for (let k = 1; k < levels.length; k++) {
    const c = comFrom(levels, k), sup = levels[k - 1];
    const margin = Math.min(c - sup.x0, sup.x1 - c) - need;
    if (margin < -EPS && bad < 0) bad = k;
    worst = Math.min(worst, margin);
  }
  return { bad, margin: worst };
}

function newRound(s, rng) {
  s.round++;
  s.levels = [{ ...BASE, m: 0, owner: -1, mat: 'stone' }];
  s.hands = s.players.map(() => []);
  s.players.forEach((_, i) => refill(s, rng, i));
  s.turn = (s.round - 1) % s.players.length;
  s.deadlineAt = Date.now() + TURN_MS;
}

function init(players, opts, rng) {
  const s = { players: players.map(p => p.name), round: 0, maxRounds: Number(opts.rounds) || 5, scores: players.map(() => 0), nextId: 0, last: null, over: false, record: 0 };
  newRound(s, rng);
  return s;
}

function place(s, idx, handIdx, x, rng, auto) {
  const b = s.hands[idx][handIdx];
  if (!b) throw userError('הקלף לא קיים');
  const cx = Math.max(-XMAX, Math.min(XMAX, Number(x) || 0));
  const lvl = { x0: r1(cx - b.w / 2), x1: r1(cx + b.w / 2), m: b.m, owner: idx, mat: b.mat, w: b.w };
  s.hands[idx].splice(handIdx, 1);
  const test = s.levels.concat(lvl);
  const res = check(test);
  if (res.bad >= 0) {
    s.levels = test;
    s.last = { type: 'collapse', by: idx, level: res.bad, height: s.levels.length - 1, round: s.round, auto: !!auto };
    s.record = Math.max(s.record, s.levels.length - 2);
    s.players.forEach((_, j) => { if (j !== idx) s.scores[j]++; });
    s.collapsed = true;
    if (s.round >= s.maxRounds) { s.over = true; return; }
    // ההצגה של המגדל שקרס נשארת עד שמישהו לוחץ המשך: כאן ממשיכים אוטומטית לסיבוב הבא אבל שומרים תמונה אחרונה
    s.lastTower = test;
    newRound(s, rng);
    return;
  }
  s.levels = test;
  s.record = Math.max(s.record, s.levels.length - 1);
  s.last = { type: 'place', by: idx, x: r1(cx), mat: b.mat, w: b.w, height: s.levels.length - 1, round: s.round, margin: r1(res.margin) };
  refill(s, rng, idx);
  s.turn = (s.turn + 1) % s.players.length;
  s.deadlineAt = Date.now() + TURN_MS;
}

function act(s, idx, a, rng) {
  if (s.over) throw userError('המשחק נגמר');
  if (idx !== s.turn) throw userError('לא התור שלכם');
  if (a.type !== 'place') throw userError('פעולה לא מוכרת');
  place(s, idx, Math.round(Number(a.i)), a.x, rng, false);
}

// כשנגמר הזמן: המחשב מניח עבורכם את הקלף הבטוח ביותר (אם יש), אחרת המגדל קורס
function bestMove(s, idx) {
  let best = null;
  s.hands[idx].forEach((b, i) => {
    for (let x = -XMAX; x <= XMAX; x += 0.5) {
      const r = check(s.levels.concat({ x0: x - b.w / 2, x1: x + b.w / 2, m: b.m }));
      if (r.bad < 0 && (!best || r.margin > best.margin)) best = { i, x, margin: r.margin };
    }
  });
  return best;
}
function tick(s, now, rng) {
  if (s.over || now < s.deadlineAt) return false;
  const mv = bestMove(s, s.turn);
  place(s, s.turn, mv ? mv.i : 0, mv ? mv.x : 0, rng, true);
  return true;
}

function view(s, idx) {
  const coms = s.levels.map((_, k) => (k === 0 ? 0 : r1(comFrom(s.levels, k))));
  return {
    names: s.players, round: s.round, maxRounds: s.maxRounds, scores: s.scores, turn: s.turn, over: s.over,
    levels: s.levels, coms, margin: r1(check(s.levels).margin === Infinity ? 99 : check(s.levels).margin),
    hand: s.hands[idx] || [], handSizes: s.hands.map(h => h.length), deadlineAt: s.deadlineAt, last: s.last,
    lastTower: s.lastTower || null, record: s.record, mats: MATS, base: BASE, xmax: XMAX, sway: r1(sway(s.levels)),
  };
}

const finished = s => s.over;
function winners(s) {
  const top = Math.max(...s.scores);
  return s.scores.map((v, i) => (v === top ? i : -1)).filter(i => i >= 0);
}

module.exports = {
  id: 'tower', key: 'lab-tower', name: 'מגדל האיזון', min: 2, max: 6,
  tagline: 'בונים מגדל מחומרים שונים. המחשב מחשב מרכז מסה לכל קומה, ומי שהמגדל קורס אצלו מפסיד.',
  options: [{ id: 'rounds', label: 'אורך', default: 5, values: Object.entries(ROUNDS).map(([v, label]) => ({ v: Number(v), label })) }],
  init, act, view, tick, deadline: s => s.deadlineAt, finished, winners,
  _: { sway, check, comFrom, bestMove, MATS },
};
