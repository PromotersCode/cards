// מפנים מקום: לכל שחקן אותם 7 קלפים. בכל תחנה כולם בוחרים בסתר מי עולה על העגלה.
// אם היא עמוסה מדי, הכבד ביותר יורד (שוב ושוב), והקל ביותר שנשאר לוקח את כל מי שירד. 7 תחנות.
// החוקים והעומסים זהים לחפיסה המודפסת (print/mefanim), ו-test/mefanim.test.js בודק שהם לא מתרחקים.
const { userError, pick, shuffle } = require('./rng');

const HAND = [1, 2, 3, 4, 5, 6, 7], ROUNDS = 7, MS = { pick: 60000, show: 30000 };
// [שם, נוף, עומס ל-3, 4, 5, 6]. שני שחקנים משחקים עם "האורח", ולכן לפי העומס של 3
const STATIONS = [
  ['יבנה', 'coast', 6, 8, 10, 12], ['ציפורי', 'hills', 7, 9, 12, 14], ['טבריה', 'coast', 8, 10, 13, 16], ['סורא', 'river', 9, 12, 15, 18],
  ['פומבדיתא', 'river', 10, 13, 17, 20], ['טרואה', 'roofs', 11, 14, 18, 22], ['קורדובה', 'arches', 12, 16, 20, 24], ['פוסטאט', 'river', 13, 17, 22, 26],
  ['צפת', 'hills', 14, 18, 23, 28], ['פראג', 'roofs', 15, 20, 25, 30], ['וילנה', 'roofs', 17, 22, 28, 33], ['ירושלים', 'walls', 18, 24, 30, 36],
];
// ערכות דמויות: אותם חוקים ואותם עומסים, רק הדמויות, התחנות והאיורים מתחלפים (public/lab/mefanim-time.js)
const SETS = {
  gdolim: STATIONS.map(s => [s[0], s[1]]),
  time: [['מיינץ', 'roofs'], ['פירנצה', 'roofs'], ['ונציה', 'canal'], ['קרתגו', 'temple'], ['אתונה', 'temple'], ['ורשה', 'roofs'],
    ['פריז', 'paris'], ['קהיר', 'desert'], ['רומא', 'temple'], ['לונדון', 'london'], ['אלכסנדריה', 'desert'], ['ניו יורק', 'tall']],
};
const place = (s, station) => (SETS[s.set] || SETS.gdolim)[station];
const limitOf = (station, seats) => STATIONS[station][seats - 1];

// steps: מי ירד בכל שלב, לפי הסדר, להנפשה בלקוח
function resolve(cards, limit) {
  let inside = cards.map((_, i) => i);
  const steps = [];
  while (inside.reduce((s, i) => s + cards[i], 0) > limit) {
    const top = Math.max(...inside.map(i => cards[i]));
    steps.push(inside.filter(i => cards[i] === top));
    inside = inside.filter(i => cards[i] !== top);
  }
  const out = steps.flat(), low = Math.min(...inside.map(i => cards[i])), lows = inside.filter(i => cards[i] === low);
  const taker = out.length && lows.length === 1 ? lows[0] : null;
  const gain = cards.map((c, i) => (inside.includes(i) ? c : 0) + (i === taker ? out.reduce((s, j) => s + cards[j], 0) : 0));
  return { steps, taker, gain };
}

function setPhase(s, phase) { s.phase = phase; s.deadlineAt = Date.now() + MS[phase]; }
function startRound(s) { s.picks = s.names.map(() => null); s.ready = s.names.map(() => false); s.last = null; setPhase(s, 'pick'); }

function init(players, opts, rng) {
  const humans = players.length, names = players.map(p => p.name);
  if (humans === 2) names.push('האורח');
  const s = { set: SETS[opts.set] ? opts.set : 'gdolim', names, humans, round: 1, route: shuffle(rng, STATIONS.map((_, i) => i)).slice(0, ROUNDS), hands: names.map(() => HAND.slice()), score: names.map(() => 0), cards: names.map(() => 0), over: false };
  startRound(s);
  return s;
}

function reveal(s, rng) {
  for (let i = s.humans; i < s.names.length; i++) s.picks[i] = pick(rng, s.hands[i]);
  const cards = s.picks.slice(), station = s.route[s.round - 1], r = resolve(cards, limitOf(station, s.names.length)), out = r.steps.flat();
  cards.forEach((c, i) => {
    s.hands[i].splice(s.hands[i].indexOf(c), 1);
    s.score[i] += r.gain[i];
    s.cards[i] += (out.includes(i) ? 0 : 1) + (i === r.taker ? out.length : 0);
  });
  s.last = { cards, ...r };
  (s.notes = s.notes || []).push(`${place(s, station)[0]}: ${s.names.map((n, i) => `${n} ${cards[i]}`).join(', ')}. ${!out.length ? 'כולם נסעו' : r.taker == null ? 'עמוס מדי! אף אחד לא לקח' : `עמוס מדי! ${s.names[r.taker]} לקח/ה`}`);
  setPhase(s, 'show');
  if (s.round >= ROUNDS) s.over = true;
}
const next = s => { s.round++; startRound(s); };

function act(s, idx, a, rng) {
  if (s.over) throw userError('המשחק נגמר');
  if (idx < 0 || idx >= s.humans) throw userError('אתם לא בשולחן');
  if (a.round !== s.round) throw userError('התחנה הזאת כבר נגמרה');
  if (a.type === 'pick') {
    if (s.phase !== 'pick') throw userError('עכשיו לא בוחרים קלף');
    if (s.picks[idx] != null) throw userError('כבר בחרתם קלף');
    if (!s.hands[idx].includes(a.v)) throw userError('אין לכם קלף כזה');
    s.picks[idx] = a.v;
    if (s.picks.slice(0, s.humans).every(v => v != null)) reveal(s, rng);
  } else if (a.type === 'next') {
    if (s.phase !== 'show') throw userError('עוד לא כולם בחרו');
    s.ready[idx] = true;
    if (s.ready.slice(0, s.humans).every(Boolean)) next(s);
  } else throw userError('פעולה לא מוכרת');
}

// נגמר הזמן: קלף אקראי למי שלא הספיק, כדי שהמשחק לא ייתקע
function tick(s, now, rng) {
  if (s.over || now < s.deadlineAt) return false;
  if (s.phase === 'pick') { for (let i = 0; i < s.humans; i++) if (s.picks[i] == null) s.picks[i] = pick(rng, s.hands[i]); reveal(s, rng); } else next(s);
  return true;
}

function view(s, idx) {
  const st = s.route[s.round - 1];
  return {
    set: s.set || 'gdolim', names: s.names, humans: s.humans, round: s.round, rounds: ROUNDS, phase: s.phase, over: s.over, deadlineAt: s.deadlineAt,
    station: { name: place(s, st)[0], land: place(s, st)[1], limit: limitOf(st, s.names.length) },
    // מה שנשאר לכל אחד ביד גלוי, כי כל הקלפים ששוחקו היו גלויים
    hands: s.hands, score: s.score, cards: s.cards, ready: s.ready, chose: s.picks.map(v => v != null), myPick: idx >= 0 ? s.picks[idx] : null, last: s.last,
  };
}
// הסכום הגבוה, ואז מספר הקלפים בערימה. אם רק האורח מוביל, אף שחקן לא ניצח
function winners(s) {
  const key = i => s.score[i] * 100 + s.cards[i], top = Math.max(...s.names.map((_, i) => key(i)));
  return s.names.map((_, i) => i).filter(i => i < s.humans && key(i) === top);
}

module.exports = {
  id: 'mefanim', key: 'lab-mefanim', name: 'מפנים מקום', family: 'mefanim', min: 2, max: 6,
  tagline: 'שבע דמויות עם משא, ומקום אחד צפוף. כולם בוחרים בסתר מי נכנס. אם עמוס מדי, הכבד ביותר מפנה מקום, והקל ביותר לוקח את המשא שלו.',
  options: [{ id: 'set', label: 'הדמויות', default: 'gdolim', values: [{ v: 'gdolim', label: 'גדולי ישראל' }, { v: 'time', label: 'מעלית הזמן (היסטוריה)' }] }],
  noWinner: 'האורח ניצח הפעם. שווה לנסות שוב!',
  init, act, view, tick, deadline: s => (s.over ? null : s.deadlineAt), finished: s => s.over, winners,
  _: { resolve, STATIONS, SETS, limitOf },
};
