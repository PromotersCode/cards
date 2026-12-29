// בעגלה: לכל שחקן אותם 7 קלפים. בכל תחנה כולם בוחרים בסתר מי עולה על העגלה.
// אם היא עמוסה מדי, הכבד ביותר יורד (שוב ושוב), והקל ביותר שנשאר לוקח את כל מי שירד. 7 תחנות.
// החוקים והעומסים זהים לחפיסה המודפסת (print/mefanim), ו-test/mefanim.test.js בודק שהם לא מתרחקים.
const { userError, pick, shuffle } = require('./rng');
const BOTS = require('./mefanim-bots'), HARD_BOTS = require('./mefanim-bots-hard'), BOT_NAMES = ['🤖 רובי', '🤖 גיזמו', '🤖 בורגי', '🤖 צ׳יפ', '🤖 פיקסל'], MAX = 6;

const HAND = [1, 2, 3, 4, 5, 6, 7], ROUNDS = 7, MS = { pick: 60000, show: 30000 };
// [שם, נוף, עומס ל-3, 4, 5, 6]. שני שחקנים משחקים עם "האורח", ולכן לפי העומס של 3
const STATIONS = [
  ['יבנה', 'coast', 6, 8, 10, 12], ['ציפורי', 'hills', 7, 9, 12, 14], ['טבריה', 'coast', 8, 10, 13, 16], ['סורא', 'river', 9, 12, 15, 18],
  ['פומבדיתא', 'river', 10, 13, 17, 20], ['טרואה', 'roofs', 11, 14, 18, 22], ['קורדובה', 'arches', 12, 16, 20, 24], ['פוסטאט', 'river', 13, 17, 22, 26],
  ['צפת', 'hills', 14, 18, 23, 28], ['פראג', 'roofs', 15, 20, 25, 30], ['וילנה', 'roofs', 17, 22, 28, 33], ['ירושלים', 'walls', 18, 24, 30, 36],
  ['אושא', 'hills', 8, 10, 13, 15], ['קיסריה', 'coast', 8, 11, 14, 17], ['נהרדעא', 'river', 10, 13, 16, 19], ['וורמייזא', 'roofs', 11, 15, 19, 23], ['קירואן', 'arches', 14, 19, 24, 29], ['חברון', 'hills', 17, 23, 29, 35],
];
// הרמה האתגרית: אותם חוקים, והעגלה נושאת 20% פחות. לפי סדר התחנות, עומס ל-3, 4, 5, 6
const HARD = [
  [5, 6, 8, 10], [6, 7, 9, 11], [6, 8, 10, 12], [7, 10, 12, 14], [8, 11, 13, 16], [9, 12, 14, 17],
  [10, 13, 16, 19], [10, 14, 17, 21], [11, 15, 18, 22], [12, 16, 20, 24], [13, 18, 22, 26], [14, 19, 24, 29],
  [6, 8, 10, 12], [7, 9, 11, 13], [8, 10, 13, 15], [9, 12, 15, 18], [12, 15, 19, 23], [14, 19, 23, 28],
];
// ערכות דמויות: אותם חוקים ואותם עומסים, רק הדמויות, התחנות והאיורים מתחלפים (public/lab/mefanim-*.js)
const SETS = {
  gdolim: STATIONS.map(s => [s[0], s[1]]),
  builders: [['תל חי', 'galil'], ['ראש פינה', 'galil'], ['מקווה ישראל', 'moshava'], ['דגניה', 'lake'], ['כנרת', 'lake'], ['זכרון יעקב', 'moshava'],
    ['פתח תקווה', 'moshava'], ['ראשון לציון', 'moshava'], ['שדה בוקר', 'desert'], ['חיפה', 'city'], ['ירושלים', 'stone'], ['תל אביב', 'city'],
    ['מטולה', 'galil'], ['גדרה', 'moshava'], ['נהריים', 'lake'], ['רחובות', 'moshava'], ['עין חרוד', 'galil'], ['רביבים', 'desert']],
  time: [['מיינץ', 'roofs'], ['פירנצה', 'roofs'], ['ונציה', 'canal'], ['קרתגו', 'temple'], ['אתונה', 'temple'], ['ורשה', 'roofs'],
    ['פריז', 'paris'], ['קהיר', 'desert'], ['רומא', 'temple'], ['לונדון', 'london'], ['אלכסנדריה', 'desert'], ['ניו יורק', 'tall'],
    ['אמסטרדם', 'canal'], ['מילאנו', 'roofs'], ['סירקוזה', 'temple'], ['שטרסבורג', 'roofs'], ['לוקסור', 'desert'], ['שיקגו', 'tall']],
};
const place = (s, station) => (SETS[s.set] || SETS.gdolim)[station];
const limitOf = (station, seats, hard) => (hard ? HARD[station][seats - 3] : STATIONS[station][seats - 1]);

// תחנות מיוחדות (הגדרה בפתיחת השולחן): אחת מכל סוג במשחק, ואף פעם לא בתחנה הראשונה
//  double: הנקודות כפולות. narrow: קלפים שווים יורדים יחד, עוד לפני ששוקלים. flip: מי שלוקח הוא הכבד ביותר שנשאר, ולא הקל
const KINDS = ['double', 'narrow', 'flip'];
function specials(rng) { // המקום ה-i הוא הסוג של תחנה i+1
  const at = shuffle(rng, [1, 2, 3, 4, 5, 6]), out = Array(ROUNDS).fill(null);
  KINDS.forEach((k, i) => { out[at[i]] = k; });
  return out;
}
const kindOf = s => (s.special && s.special[s.round - 1]) || null;

// steps: מי ירד בכל שלב, לפי הסדר, להנפשה בלקוח
// ends: בעלי המשא הקל ביותר שנשאר (ובתחנה הפוכה, הכבד ביותר). רק אחד לבד לוקח
function resolve(cards, limit, kind) {
  let inside = cards.map((_, i) => i);
  const steps = [], last = kind === 'flip' ? Math.max : Math.min, times = kind === 'double' ? 2 : 1;
  if (kind === 'narrow') {
    const same = inside.filter(i => cards.filter(c => c === cards[i]).length > 1);
    if (same.length) { steps.push(same); inside = inside.filter(i => !same.includes(i)); }
  }
  while (inside.reduce((s, i) => s + cards[i], 0) > limit) {
    const top = Math.max(...inside.map(i => cards[i]));
    steps.push(inside.filter(i => cards[i] === top));
    inside = inside.filter(i => cards[i] !== top);
  }
  const out = steps.flat(), end = last(...inside.map(i => cards[i])), ends = inside.filter(i => cards[i] === end);
  const taker = out.length && ends.length === 1 ? ends[0] : null;
  const gain = cards.map((c, i) => times * ((inside.includes(i) ? c : 0) + (i === taker ? out.reduce((s, j) => s + cards[j], 0) : 0)));
  return { steps, taker, gain, ends };
}

const isGuest = s => s.guest ?? s.names.length > s.humans; // שולחנות מלפני שחקני המחשב: רק האורח
function setPhase(s, phase) { s.phase = phase; s.deadlineAt = s.humans === 1 ? null : Date.now() + MS[phase]; } // לבד מול המחשב אין שעון
function startRound(s) { s.picks = s.names.map(() => null); s.ready = s.names.map(() => false); s.last = null; setPhase(s, 'pick'); }

function init(players, opts, rng) {
  const humans = players.length, names = players.map(p => p.name);
  // לבד: לפחות שני שחקני מחשב. שניים בלי מחשב: "האורח" משלים לשולחן של 3
  let bots = Math.min(Number(opts.bots) || 0, MAX - humans);
  if (humans === 1 || bots) bots = Math.max(bots, 3 - humans);
  names.push(...BOT_NAMES.slice(0, bots));
  const guest = names.length === 2;
  if (guest) names.push('האורח');
  const s = { set: SETS[opts.set] ? opts.set : 'gdolim', hard: opts.level === 'hard', open: opts.left === 'show', names, humans, guest, round: 1, route: shuffle(rng, STATIONS.map((_, i) => i)).slice(0, ROUNDS), hands: names.map(() => HAND.slice()), score: names.map(() => 0), cards: names.map(() => 0), over: false };
  if (opts.special === 'on') s.special = specials(rng);
  startRound(s);
  return s;
}

// שחקן מחשב. הטבלה נלמדה במשחק עצמי, ומשמשת כניחוש איך אנשים משחקים. לכל קלף ביד הוא מדמה כמה המשכים
// אפשריים עד סוף המשחק, ובוחר את הקלף שמנצח הכי הרבה. הוא משתמש רק במה שגלוי לכולם: ניקוד, קלפים שנשארו ותחנות שהיו.
const SIMS = 40, FOCUS = 8;
function guess(hand, w, rng) {
  let x = rng() * hand.reduce((t, c) => t + w[c - 1], 0);
  return hand.find(c => (x -= w[c - 1]) < 0) || hand[hand.length - 1];
}
function botPick(s, me, rng) {
  const seats = s.names.length, table = (s.hard ? HARD_BOTS : BOTS)[seats], now = s.route[s.round - 1], seen = s.route.slice(0, s.round), hand = s.hands[me];
  if (hand.length === 1) return hand[0];
  const rest = STATIONS.map((_, i) => i).filter(i => !seen.includes(i)), wins = hand.map(() => 0);
  // הטבלה נלמדה בתחנות רגילות. כשהחוק משתנה היא מטעה, ולכן שם מניחים שכל קלף אפשרי באותה מידה
  const kind = kindOf(s), odd = kind === 'narrow' || kind === 'flip', flat = HAND.map(() => 1), here = odd ? flat : table[now];
  for (let k = 0; k < SIMS; k++) {
    const route = [now, ...shuffle(rng, rest).slice(0, hand.length - 1)];
    hand.forEach((card, h) => {
      const hands = s.hands.map(x => x.slice()), score = s.score.slice();
      route.forEach((st, t) => {
        const cards = hands.map((x, i) => (t === 0 && i === me ? card : guess(x, t === 0 ? here : table[st], rng)));
        cards.forEach((c, i) => hands[i].splice(hands[i].indexOf(c), 1));
        resolve(cards, limitOf(st, seats, s.hard), t === 0 ? kind : null).gain.forEach((g, i) => { score[i] += g; });
      });
      const top = Math.max(...score);
      if (score[me] === top) wins[h] += 1 / score.filter(x => x === top).length;
    });
  }
  // לא תמיד הקלף הטוב ביותר: כמה מחשבים שחושבים אותו דבר היו מתנגשים, והיה קל לקרוא אותם
  const w = hand.map((c, h) => here[c - 1] * Math.exp(FOCUS * wins[h] / SIMS));
  let x = rng() * w.reduce((a, b) => a + b, 0);
  return hand.find((c, h) => (x -= w[h]) < 0) || hand[hand.length - 1];
}
function reveal(s, rng) {
  for (let i = s.humans; i < s.names.length; i++) s.picks[i] = isGuest(s) ? pick(rng, s.hands[i]) : botPick(s, i, rng);
  const cards = s.picks.slice(), station = s.route[s.round - 1], kind = kindOf(s), r = resolve(cards, limitOf(station, s.names.length, s.hard), kind), out = r.steps.flat();
  cards.forEach((c, i) => {
    s.hands[i].splice(s.hands[i].indexOf(c), 1);
    s.score[i] += r.gain[i];
    s.cards[i] += (out.includes(i) ? 0 : 1) + (i === r.taker ? out.length : 0);
  });
  s.last = { cards, ...r };
  (s.history = s.history || []).push({ st: station, kind, cards, out, taker: r.taker, gain: r.gain });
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
  if (s.over || !s.deadlineAt || now < s.deadlineAt) return false;
  if (s.phase === 'pick') { for (let i = 0; i < s.humans; i++) if (s.picks[i] == null) s.picks[i] = pick(rng, s.hands[i]); reveal(s, rng); } else next(s);
  return true;
}

function view(s, idx) {
  const st = s.route[s.round - 1];
  return {
    set: s.set || 'gdolim', hard: !!s.hard, open: !!s.open, names: s.names, humans: s.humans, guest: isGuest(s), round: s.round, rounds: ROUNDS, phase: s.phase, over: s.over, deadlineAt: s.deadlineAt,
    station: { name: place(s, st)[0], land: place(s, st)[1], limit: limitOf(st, s.names.length, s.hard), kind: kindOf(s) }, special: !!s.special,
    // כל שחקן מקבל רק את היד שלו, אלא אם בחרו בפתיחת השולחן להציג לכולם מה נשאר
    hands: s.hands.map((x, i) => (s.open || i === idx ? x : [])), score: s.score, cards: s.cards, ready: s.ready, chose: s.picks.map((v, i) => v != null || (i >= s.humans && !isGuest(s))), myPick: idx >= 0 ? s.picks[idx] : null, last: s.last,
    // רק בסוף: באמצע המשחק ההיסטוריה הייתה מגלה מה נשאר לאחרים
    summary: s.over ? summary(s) : null, winners: s.over ? winners(s) : null,
  };
}
// סיכום לסוף המשחק: מה קרה בכל תחנה, מתי המשחק הוכרע, ותארים. תואר שיותר משניים חולקים בו לא מוצג
function summary(s) {
  const H = s.history || [], all = s.names.map((_, i) => i), name = r => place(s, r.st)[0];
  const tally = f => all.map(i => H.reduce((t, r) => t + f(r, i), 0));
  const best = all.map(i => Math.max(0, ...H.map(r => r.gain[i])));
  const award = (icon, title, vals, min, text) => {
    const top = Math.max(...vals), who = all.filter(i => vals[i] === top);
    return top >= min && who.length <= 2 ? { icon, title, who, text: text(top, who[0]) } : null;
  };
  const titles = [
    award('🧲', 'אוסף המשאות', tally((r, i) => (r.taker === i ? r.gain[i] - r.cards[i] * (r.kind === 'double' ? 2 : 1) : 0)), 3, v => `${v} נקודות מהמשא של אחרים`),
    award('⚡', 'המכה הגדולה', best, 8, (v, i) => `${v} נקודות בבת אחת, ב${name(H.find(r => r.gain[i] === v))}`),
    award('🪂', 'אלוף הירידות', tally((r, i) => (r.out.includes(i) ? 1 : 0)), 2, v => `${v} ירידות באמצע הדרך`),
    award('🎟️', 'מקום קבוע', tally((r, i) => (r.out.includes(i) ? 0 : 1)), 5, v => `${v} פעמים בלי לרדת`),
  ].filter(Boolean);
  // מאיזו תחנה והלאה המוביל כבר לא איבד את ההובלה
  const top = Math.max(...s.score), first = all.filter(i => s.score[i] === top), sum = all.map(() => 0);
  let decided = null;
  if (first.length === 1 && H.length === ROUNDS) H.forEach((r, k) => {
    all.forEach(i => { sum[i] += r.gain[i]; });
    const leads = all.every(i => i === first[0] || sum[i] < sum[first[0]]);
    decided = leads ? decided || { who: first[0], round: k + 1, name: name(r) } : null;
  });
  return { rows: H.map(r => ({ ...r, name: name(r), limit: limitOf(r.st, s.names.length, s.hard) })), titles, decided };
}
// הסכום הגבוה, ואז מספר הקלפים בערימה. אם רק האורח או המחשב מוביל, אף שחקן לא ניצח
function winners(s) {
  const key = i => s.score[i] * 100 + s.cards[i], top = Math.max(...s.names.map((_, i) => key(i)));
  return s.names.map((_, i) => i).filter(i => i < s.humans && key(i) === top);
}

module.exports = {
  id: 'mefanim', key: 'lab-mefanim', name: 'בעגלה', family: 'mefanim', min: 1, max: MAX,
  tagline: 'שבע דמויות עם משא, ומקום אחד צפוף. כולם בוחרים בסתר מי נכנס. אם עמוס מדי, הכבד ביותר מפנה מקום, והקל ביותר לוקח את המשא שלו.',
  options: [{ id: 'set', label: 'הדמויות', default: 'gdolim', values: [{ v: 'gdolim', label: 'גדולי ישראל' }, { v: 'builders', label: 'בוני הארץ' }, { v: 'time', label: 'מעלית הזמן (היסטוריה)' }] },
    { id: 'level', label: 'הרמה', default: 'regular', values: [{ v: 'regular', label: 'רגילה' }, { v: 'hard', label: 'אתגרית (פחות מקום)' }] },
    { id: 'special', label: 'תחנות מיוחדות', default: 'off', values: [{ v: 'off', label: 'בלי, המשחק הרגיל' }, { v: 'on', label: 'עם 3 תחנות מיוחדות' }] },
    { id: 'left', label: 'הקלפים שנשארו לאחרים', default: 'hide', values: [{ v: 'hide', label: 'מוסתרים, צריך לזכור' }, { v: 'show', label: 'מוצגים לכולם' }] },
    { id: 'bots', label: 'שחקני מחשב', default: 0, values: [{ v: 0, label: 'בלי' }, ...[1, 2, 3, 4, 5].map(v => ({ v, label: String(v) }))] }],
  noWinner: s => {
    const top = Math.max(...s.score), first = s.names.filter((_, i) => i >= s.humans && s.score[i] === top);
    return `${first.join(' ו')} ${first.length > 1 ? 'ניצחו' : 'ניצח'} הפעם. שווה לנסות שוב!`;
  },
  init, act, view, tick, deadline: s => (s.over ? null : s.deadlineAt), finished: s => s.over, winners,
  _: { KINDS, resolve, botPick, STATIONS, HARD, SETS, limitOf },
};
