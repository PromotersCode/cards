// שקר אחד: בכל סיבוב שחקן אחר הוא "השקרן". הוא בוחר דמות בסתר, והיריבים שואלים עליה שאלות כן/לא מהקלפים שבידם.
// לשקרן מותר לשקר פעם אחת בסיבוב. אחרי כל תשובה כל היריבים בוחרים יחד ובסתר: לנחש דמות, לסמן תשובה כשקר, או לחכות.
//
// מידע חבוי: רק השקרן רואה את הדמות ואם כבר שיקר. תוצאה של ניחוש שגוי או של סימון שקר רואה רק מי שעשה אותם.
// שינויי הניקוד נשמרים ב-delta ומתפרסמים רק בסוף הסיבוב, כדי שהטבלה לא תסגיר כלום.
const { userError, int, pick, shuffle } = require('./rng');
const { PEOPLE, QUESTIONS } = require('./bluff-data');

const MAX_Q = 10, HAND = 4, OFFER = 4;
const PTS = { first: 5, later: 3, lie: 3, wrong: -2, survive: 1 };
const MS = { secret: 45000, ask: 40000, answer: 35000, react: 45000, show: 60000 };
const truth = (q, person) => QUESTIONS[q].yes.includes(person);

const setPhase = (s, phase) => { s.phase = phase; s.deadlineAt = Date.now() + MS[phase]; };
const liarOf = (s, round) => (s.first + round - 1) % s.names.length;
const guessers = s => s.names.map((_, i) => i).filter(i => i !== s.liar);
const active = s => guessers(s).filter(i => !s.done[i]);

function startRound(s, rng) {
  const n = s.names.length, deck = shuffle(rng, QUESTIONS.map((_, i) => i));
  s.liar = liarOf(s, s.round);
  s.offer = shuffle(rng, PEOPLE.map((_, i) => i)).slice(0, OFFER);
  s.target = null; s.lieAt = null; s.asked = []; s.q = null;
  s.hands = s.names.map((_, i) => (i === s.liar ? [] : deck.splice(0, HAND)));
  s.deck = deck;
  s.done = Array(n).fill(false); s.foundAt = Array(n).fill(null); s.delta = Array(n).fill(0);
  s.moves = Array(n).fill(null); s.mine = s.names.map(() => []); s.caught = Array(n).fill(false);
  s.asker = s.liar; s.summary = null; s.ready = Array(n).fill(false);
  setPhase(s, 'secret');
}

function init(players, opts, rng) {
  const s = {
    names: players.map(p => p.name), first: int(rng, players.length), round: 1, rounds: players.length * (Number(opts.laps) || 1),
    help: opts.help !== 'expert', score: players.map(() => 0), over: false,
  };
  startRound(s, rng);
  return s;
}

function nextAsk(s) {
  const n = s.names.length;
  do { s.asker = (s.asker + 1) % n; } while (s.asker === s.liar || s.done[s.asker]);
  s.q = null;
  setPhase(s, 'ask');
}

function ask(s, q) {
  const hand = s.hands[s.asker];
  hand.splice(hand.indexOf(q), 1);
  if (s.deck.length) hand.push(s.deck.pop());
  s.q = q;
  setPhase(s, 'answer');
}

function answer(s, lie) {
  if (lie) s.lieAt = s.asked.length;
  s.asked.push({ q: s.q, by: s.asker, a: truth(s.q, s.target) !== lie });
  s.q = null;
  s.moves = s.names.map(() => null);
  setPhase(s, 'react');
}

// כולם בחרו: בודקים יחד, ולכן מי שניחש נכון באותו חלון מקבל אותו ניקוד בלי תלות במהירות החיבור
function resolve(s) {
  const at = s.asked.length, first = !s.foundAt.some(x => x != null);
  for (const i of active(s)) {
    const m = s.moves[i];
    if (!m) continue;
    if (m.call != null) {
      const ok = m.call === s.lieAt;
      if (ok) s.caught[i] = true;
      s.delta[i] += ok ? PTS.lie : PTS.wrong;
      s.mine[i].push({ at, call: m.call, ok, pts: ok ? PTS.lie : PTS.wrong });
    }
    if (m.guess != null) {
      const ok = m.guess === s.target, pts = ok ? (first ? PTS.first : PTS.later) : PTS.wrong;
      s.delta[i] += pts;
      s.mine[i].push({ at, guess: m.guess, ok, pts });
      if (ok) { s.done[i] = true; s.foundAt[i] = at; }
    }
  }
  s.moves = s.names.map(() => null);
  if (!active(s).length || at >= MAX_Q) endRound(s); else nextAsk(s);
}

function endRound(s) {
  const found = s.foundAt.filter(x => x != null), survived = found.length ? Math.min(...found) - 1 : MAX_Q;
  s.delta[s.liar] += survived * PTS.survive;
  s.score = s.score.map((x, i) => x + s.delta[i]);
  s.summary = {
    survived, delta: s.delta.slice(), foundAt: s.foundAt.slice(), mine: s.mine,
    truth: s.asked.map(x => truth(x.q, s.target)), src: s.asked.map(x => QUESTIONS[x.q].src),
  };
  (s.notes = s.notes || []).push(`סיבוב ${s.round}: ${s.names[s.liar]} בחר/ה ב${PEOPLE[s.target].name}`);
  setPhase(s, 'show');
  if (s.round >= s.rounds) s.over = true;
}

const nextRound = (s, rng) => { s.round++; startRound(s, rng); };
const choose = (s, p) => { s.target = p; nextAsk(s); };

function act(s, idx, a, rng) {
  if (s.over) throw userError('המשחק נגמר');
  if (idx < 0 || idx >= s.names.length) throw userError('אתם לא בשולחן');
  const need = (phase, msg) => { if (s.phase !== phase) throw userError(msg); };
  if (a.type === 'choose') {
    need('secret', 'הדמות כבר נבחרה');
    if (idx !== s.liar) throw userError('רק השקרן בוחר דמות');
    if (!s.offer.includes(a.p)) throw userError('בחרו אחת מהדמויות שהוצעו');
    choose(s, a.p);
  } else if (a.type === 'ask') {
    need('ask', 'עכשיו לא שואלים');
    if (idx !== s.asker) throw userError('זה לא התור שלכם לשאול');
    if (!s.hands[idx].includes(a.q)) throw userError('השאלה הזאת לא ביד שלכם');
    ask(s, a.q);
  } else if (a.type === 'answer') {
    need('answer', 'אין עכשיו שאלה פתוחה');
    if (idx !== s.liar) throw userError('רק השקרן עונה');
    if (typeof a.lie !== 'boolean') throw userError('בחרו אמת או שקר');
    if (a.lie && s.lieAt != null) throw userError('כבר שיקרתם בסיבוב הזה');
    answer(s, a.lie);
  } else if (a.type === 'react') {
    need('react', 'עכשיו לא מנחשים');
    if (a.at !== s.asked.length) throw userError('התשובה כבר התחלפה, נסו שוב');
    if (idx === s.liar || s.done[idx]) throw userError('אין לכם מה לנחש עכשיו');
    if (s.moves[idx]) throw userError('כבר בחרתם');
    const guess = a.guess ?? null, call = a.call ?? null;
    if (guess != null && !(Number.isInteger(guess) && PEOPLE[guess])) throw userError('דמות לא מוכרת');
    if (call != null && !(Number.isInteger(call) && s.asked[call])) throw userError('אין תשובה כזאת');
    if (call != null && s.caught[idx]) throw userError('כבר מצאתם את השקר');
    s.moves[idx] = { guess, call };
    if (active(s).every(i => s.moves[i])) resolve(s);
  } else if (a.type === 'next') {
    need('show', 'הסיבוב עוד לא נגמר');
    s.ready[idx] = true;
    if (s.ready.every(Boolean)) nextRound(s, rng);
  } else throw userError('פעולה לא מוכרת');
}

// נגמר הזמן: דמות ושאלה נבחרות באקראי, השקרן עונה אמת, ומי שלא בחר מחכה
function tick(s, now, rng) {
  if (s.over || now < s.deadlineAt) return false;
  if (s.phase === 'secret') choose(s, pick(rng, s.offer));
  else if (s.phase === 'ask') ask(s, pick(rng, s.hands[s.asker]));
  else if (s.phase === 'answer') answer(s, false);
  else if (s.phase === 'react') resolve(s);
  else nextRound(s, rng);
  return true;
}

// לכל דמות: כמה תשובות לא מתאימות לה. יותר מאחת = הדמות נפסלה
const misses = asked => PEOPLE.map((_, p) => asked.filter(x => truth(x.q, p) !== x.a).length);

function view(s, idx) {
  const isLiar = idx === s.liar, show = s.phase === 'show';
  const qText = q => QUESTIONS[q].text;
  const v = {
    names: s.names, people: PEOPLE, round: s.round, rounds: s.rounds, maxQ: MAX_Q, pts: PTS, phase: s.phase, help: s.help,
    liar: s.liar, asker: s.asker, score: s.score, done: s.done, moved: s.moves.map(Boolean), ready: s.ready,
    asked: s.asked.map(x => ({ text: qText(x.q), by: x.by, a: x.a })), question: s.q == null ? null : qText(s.q),
    hand: (s.hands[idx] || []).map(q => ({ q, text: qText(q) })), mine: s.mine[idx] || [], caught: !!s.caught[idx],
    misses: s.help || isLiar || show ? misses(s.asked) : null, deadlineAt: s.deadlineAt, over: s.over,
    summary: show ? { ...s.summary, target: s.target, lieAt: s.lieAt } : null,
  };
  if (isLiar && !show) {
    v.secret = { offer: s.phase === 'secret' ? s.offer : [], target: s.target, lied: s.lieAt != null, lieAt: s.lieAt };
    if (s.phase === 'answer') {
      const t = truth(s.q, s.target), left = a => misses([...s.asked, { q: s.q, a }]);
      // כמה דמויות עדיין אפשריות אחרי כל תשובה, וכמה תשובות לא יתאימו לדמות האמיתית
      v.secret.truth = t;
      v.secret.after = [t, !t].map(a => { const m = left(a); return { clean: m.filter(x => x === 0).length, one: m.filter(x => x === 1).length }; });
    }
  }
  return v;
}
const finished = s => s.over;
const winners = s => { const top = Math.max(...s.score); return s.score.map((x, i) => (x === top ? i : -1)).filter(i => i >= 0); };

module.exports = {
  id: 'bluff', key: 'lab-bluff', name: 'שקר אחד', family: 'bluff', min: 2, max: 6,
  tagline: 'אחד בוחר בסתר דמות מהתנ״ך, והשאר חוקרים אותו בשאלות כן ולא. מותר לו לשקר פעם אחת. מי יזהה ראשון את הדמות, ומי יתפוס את השקר?',
  options: [
    { id: 'laps', label: 'אורך', default: 1, values: [{ v: 1, label: 'כל אחד שקרן פעם אחת' }, { v: 2, label: 'כל אחד שקרן פעמיים' }] },
    { id: 'help', label: 'רמה', default: 'easy', values: [{ v: 'easy', label: 'רגיל: המחשב מסמן מה לא מתאים' }, { v: 'expert', label: 'אלופים: בלי עזרה' }] },
  ],
  init, act, view, tick, deadline: s => s.deadlineAt, finished, winners,
  _: { truth, misses, MAX_Q, PTS, HAND },
};
