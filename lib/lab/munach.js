// יהא מונח: כל שחקן מחזיק שטרי חוב (שניים של 2, 4 ו-6). בכל סבב הדיין קובע קופה, כולם בוחרים שטר בסתר,
// והקופה מתחלקת לפי משנת כתובות (י, ד) במטבעות שלמים. מה שלא מתחלק נשאר מונח לסבב הבא. 5 סבבים.
const { userError, int, pick } = require('./rng');

const ROUNDS = 5, HAND = [2, 2, 4, 4, 6, 6], POTS = [3, 4, 5, 6, 7, 8, 9];
const MS = { pot: 45000, pick: 60000, show: 20000 };

// steps: כל צעד הוא מטבע אחד שנוסף (1+) או יורד (1-) אצל שחקן, להנפשה בלקוח
function divide(bids, pot) {
  const half = bids.map(n => n / 2), sum = bids.reduce((a, b) => a + b, 0), steps = [];
  if (pot >= sum) return { mode: 'all', got: bids.slice(), left: pot - sum, steps, start: bids.slice() };
  if (pot <= sum / 2) {
    const got = bids.map(() => 0);
    let left = pot;
    for (;;) {
      const open = got.map((g, i) => (g < half[i] ? i : -1)).filter(i => i >= 0);
      if (!open.length || left < open.length) break;
      for (const i of open) { got[i]++; left--; steps.push([i, 1]); }
    }
    return { mode: 'give', got, left, steps, start: bids.map(() => 0) };
  }
  const got = bids.slice();
  let missing = sum - pot;
  while (missing > 0) {
    const open = got.map((g, i) => (bids[i] - g < half[i] ? i : -1)).filter(i => i >= 0);
    for (const i of open) { got[i]--; missing--; steps.push([i, -1]); }
  }
  return { mode: 'take', got, left: 0 - missing, steps, start: bids.slice() };
}

function setPhase(s, phase) { s.phase = phase; s.deadlineAt = Date.now() + MS[phase]; }
function startRound(s) {
  s.dealer = (s.first + s.round - 1) % s.names.length;
  s.picks = s.names.map(() => null);
  s.pot = 0; s.last = null;
  setPhase(s, 'pot');
}

function init(players, opts, rng) {
  const s = { names: players.map(p => p.name), first: int(rng, players.length), round: 1, carry: 0, score: players.map(() => 0), hands: players.map(() => HAND.slice()), over: false };
  startRound(s);
  return s;
}

function setPot(s, n) { s.pot = n + s.carry; setPhase(s, 'pick'); }

function reveal(s) {
  const bids = s.picks.slice();
  bids.forEach((v, i) => s.hands[i].splice(s.hands[i].indexOf(v), 1));
  const r = divide(bids, s.pot);
  s.last = { bids, ...r };
  r.got.forEach((g, i) => { s.score[i] += g; });
  s.carry = r.left;
  (s.notes = s.notes || []).push(`סבב ${s.round}: קופה ${s.pot}. ${s.names.map((n, i) => `${n} ${bids[i]}←${r.got[i]}`).join(', ')}`);
  if (s.round >= ROUNDS) { s.phase = 'show'; s.over = true; } else setPhase(s, 'show');
}

function act(s, idx, a) {
  if (s.over) throw userError('המשחק נגמר');
  if (idx < 0 || idx >= s.names.length) throw userError('אתם לא בשולחן');
  if (a.type === 'pot') {
    if (s.phase !== 'pot') throw userError('הקופה כבר נקבעה');
    if (idx !== s.dealer) throw userError('רק הדיין קובע את הקופה');
    if (!POTS.includes(a.n)) throw userError('הקופה היא בין 3 ל-9 מטבעות');
    setPot(s, a.n);
  } else if (a.type === 'pick') {
    if (s.phase !== 'pick') throw userError('עכשיו לא בוחרים שטר');
    if (s.picks[idx] != null) throw userError('כבר בחרתם שטר');
    if (!s.hands[idx].includes(a.v)) throw userError('אין לכם שטר כזה');
    s.picks[idx] = a.v;
    if (s.picks.every(v => v != null)) reveal(s);
  } else if (a.type === 'next') {
    if (s.phase !== 'show') throw userError('הסבב עוד לא נגמר');
    if (idx !== (s.first + s.round) % s.names.length) throw userError('הדיין הבא ממשיך את המשחק');
    s.round++; startRound(s);
  } else throw userError('פעולה לא מוכרת');
}

// נגמר הזמן: בוחרים באקראי במקום מי שלא הספיק, כדי שהמשחק לא ייתקע
function tick(s, now, rng) {
  if (s.over || now < s.deadlineAt) return false;
  if (s.phase === 'pot') setPot(s, pick(rng, POTS));
  else if (s.phase === 'pick') { s.picks.forEach((v, i) => { if (v == null) s.picks[i] = pick(rng, s.hands[i]); }); reveal(s); }
  else { s.round++; startRound(s); }
  return true;
}

function view(s, idx) {
  return {
    names: s.names, round: s.round, rounds: ROUNDS, phase: s.phase, dealer: s.dealer, pot: s.pot, carry: s.carry,
    score: s.score, hands: s.hands, chose: s.picks.map(v => v != null), myPick: idx >= 0 ? s.picks[idx] : null,
    nextDealer: (s.first + s.round) % s.names.length, last: s.last, deadlineAt: s.deadlineAt, over: s.over,
  };
}
const finished = s => s.over;
const winners = s => { const top = Math.max(...s.score); return s.score.map((x, i) => (x === top ? i : -1)).filter(i => i >= 0); };

module.exports = {
  id: 'munach', key: 'lab-munach', name: 'יהא מונח', min: 2, max: 4,
  tagline: 'ספינת הסוחרים טבעה ומעט מהסחורה ניצל. בוחרים בסתר שטר חוב, ובית הדין מחלק לפי משנת כתובות. מי שמציל הכי הרבה ב-5 סבבים מנצח.',
  init, act, view, tick, deadline: s => s.deadlineAt, finished, winners,
  _: { divide },
};
