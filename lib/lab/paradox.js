// פרדוקס (לוגיקה מתמטית): כל קלף הוא טענה על הקלפים האחרים בשורה, ולכן האמת של כל קלף תלויה באמת של השאר.
// השמה עקבית = חלוקה של אמת ושקר לכל הקלפים, כך שקלף הוא אמת אם ורק אם מה שכתוב בו נכון.
//   אין אף השמה עקבית: פרדוקס, והקלף האחרון נשרף.
//   קלף שהוא אמת בכל ההשמות העקביות: אמת, ומזכה את בעליו בנקודות. שקר בכולן: שקר. אחרת: תלוי (לא ניתן להכרעה).
// השורה מסודרת מימין לשמאל: מקום 0 הוא הקלף הימני ביותר. טענה על קלף שלא קיים היא שקר.
const { pick, shuffle, userError } = require('./rng');

const MAX = 6, HAND = 4, TURN_MS = 120000, BOT_MS = 3500, SHOW_MS = 60000;
const PER_ROUND = { 2: 5, 3: 4, 4: 3, 5: 2, 6: 2 }; // קלפים לשחקן בכל סיבוב, כדי שהשורה לא תעבור 12
const BOUNTY = 2, FINE = 2;

const bit = (a, i) => (a >> i) & 1;
const ones = a => { let n = 0; for (; a; a &= a - 1) n++; return n; };
const below = i => (1 << i) - 1;
// כל טענה: טקסט, ערך בנקודות, כמה עותקים בחפיסה, ופונקציה (a = מסכת הקלפים שהם אמת, i = המקום שלי, n = אורך השורה)
const CLAIMS = {
  rt: { text: 'הקלף מימיני הוא אמת', v: 2, k: 5, f: (a, i) => i > 0 && bit(a, i - 1) === 1 },
  lt: { text: 'הקלף משמאלי הוא אמת', v: 2, k: 5, f: (a, i, n) => i < n - 1 && bit(a, i + 1) === 1 },
  rf: { text: 'הקלף מימיני הוא שקר', v: 2, k: 6, f: (a, i) => i > 0 && bit(a, i - 1) === 0 },
  lf: { text: 'הקלף משמאלי הוא שקר', v: 2, k: 6, f: (a, i, n) => i < n - 1 && bit(a, i + 1) === 0 },
  same: { text: 'שני השכנים שלי זהים: שניהם אמת או שניהם שקר', v: 3, k: 4, f: (a, i, n) => i > 0 && i < n - 1 && bit(a, i - 1) === bit(a, i + 1) },
  diff: { text: 'אחד השכנים שלי אמת והשני שקר', v: 3, k: 4, f: (a, i, n) => i > 0 && i < n - 1 && bit(a, i - 1) !== bit(a, i + 1) },
  right: { text: 'מימיני יש יותר אמת מאשר משמאלי', v: 3, k: 3, f: (a, i) => ones(a & below(i)) > ones(a >> (i + 1)) },
  left: { text: 'משמאלי יש יותר אמת מאשר מימיני', v: 3, k: 3, f: (a, i) => ones(a & below(i)) < ones(a >> (i + 1)) },
  even: { text: 'מספר קלפי האמת בשורה, בלי לספור אותי, הוא זוגי', v: 3, k: 4, f: (a, i) => ones(a & ~(1 << i)) % 2 === 0 },
  odd: { text: 'מספר קלפי האמת בשורה, בלי לספור אותי, הוא אי־זוגי', v: 3, k: 4, f: (a, i) => ones(a & ~(1 << i)) % 2 === 1 },
  most: { text: 'בשורה כולה, כולל אותי, יש יותר אמת משקר', v: 3, k: 3, f: (a, i, n) => 2 * ones(a) > n },
  few: { text: 'בשורה כולה, כולל אותי, יש יותר שקר מאמת', v: 3, k: 3, f: (a, i, n) => 2 * ones(a) < n },
  x2: { text: 'בשורה כולה, כולל אותי, יש בדיוק 2 קלפי אמת', v: 4, k: 3, f: a => ones(a) === 2 },
  x3: { text: 'בשורה כולה, כולל אותי, יש בדיוק 3 קלפי אמת', v: 4, k: 3, f: a => ones(a) === 3 },
  x4: { text: 'בשורה כולה, כולל אותי, יש בדיוק 4 קלפי אמת', v: 4, k: 3, f: a => ones(a) === 4 },
  // עובדות, רק ברמה הקלה (k: 0): נותנות לשורה נקודת אחיזה, אחרת רוב הקלפים יוצאים "תלוי"
  yes: { text: '\u20662 + 2 = 4\u2069 (תמיד אמת)', v: 1, k: 0, f: () => true },
  no: { text: '\u20662 + 2 = 5\u2069 (תמיד שקר)', v: 0, k: 0, f: () => false },
  ends: { text: 'שני הקלפים שבקצות השורה זהים: שניהם אמת או שניהם שקר', v: 3, k: 3, f: (a, i, n) => bit(a, 0) === bit(a, n - 1) },
};
const DECK = Object.entries(CLAIMS).flatMap(([id, c]) => Array(c.k).fill(id));
// הרמה הקלה: רק טענות על השכן שמימין או משמאל, ועובדות
const EASY = { rt: 7, lt: 7, rf: 9, lf: 9, yes: 9, no: 9 };
const EASY_DECK = Object.entries(EASY).flatMap(([id, k]) => Array(k).fill(id));

// בודק את כל 2^n החלוקות. מחזיר את מספר ההשמות העקביות ואת המצב של כל קלף: 'T', 'F' או '?'
const memo = new Map();
function solve(ids) {
  const key = ids.join();
  const hit = memo.get(key);
  if (hit) return hit;
  const n = ids.length, fs = ids.map(id => CLAIMS[id].f), full = below(n);
  let count = 0, all = full, any = 0;
  for (let a = 0; a <= full; a++) {
    let i = 0;
    while (i < n && fs[i](a, i, n) === (bit(a, i) === 1)) i++;
    if (i === n) { count++; all &= a; any |= a; }
  }
  const out = { count, st: count ? ids.map((_, i) => (bit(all, i) ? 'T' : bit(any, i) ? '?' : 'F')) : null };
  if (memo.size > 5000) memo.clear();
  memo.set(key, out);
  return out;
}

const insert = (row, at, x) => [...row.slice(0, at), x, ...row.slice(at)];
const tableScore = (row, st, n) => { const t = Array(n).fill(0); row.forEach((c, i) => { if (st[i] === 'T') t[c.by] += CLAIMS[c.id].v; }); return t; };
const status = row => (row.length ? solve(row.map(c => c.id)).st : []);
const seats = s => s.names.length;

// מי שמשחק לבד משחק בלי שעון. בסבב הראשון יש דקה נוספת, כדי להספיק לעבור על ההדרכה
function setTurn(s) {
  const first = s.round === 1 && s.played < seats(s);
  s.deadlineAt = s.turn >= s.humans ? Date.now() + BOT_MS : s.humans === 1 ? null : Date.now() + TURN_MS + (first ? 60000 : 0);
}
function draw(s, i, rng) {
  while (s.hands[i].length < HAND) {
    if (!s.deck.length) { s.deck = shuffle(rng, s.used); s.used = []; }
    s.hands[i].push(s.deck.pop());
  }
}
function startRound(s) {
  s.phase = 'play'; s.row = []; s.played = 0; s.ready = s.names.map(() => false); s.result = null; s.last = null;
  s.turn = (s.first + s.round - 1) % seats(s);
  setTurn(s);
}

const BOT_NAMES = ['ראסל', 'גדל', 'טיורינג', 'היפטיה', 'עדה'];
function init(players, opts, rng) {
  const names = players.map(p => p.name), humans = names.length;
  // שחקן יחיד חייב לפחות יריב אחד
  const bots = Math.min(MAX - humans, Math.max(humans === 1 ? 1 : 0, Number(opts.bots) || 0));
  for (const b of BOT_NAMES.map(x => `🤖 ${x}`).slice(0, bots)) names.push(b);
  const n = names.length, s = {
    names, humans, easy: !opts.level || opts.level === 'easy', guided: opts.level !== 'expert', sharp: opts.brain === 'sharp',
    round: 1, rounds: n * (Number(opts.laps) || 1), perRound: PER_ROUND[n], first: Math.floor(rng() * n),
    score: names.map(() => 0), hands: names.map(() => []), deck: [], used: [], over: false, notes: [],
  };
  s.deck = shuffle(rng, s.easy ? EASY_DECK : DECK);
  for (let i = 0; i < n; i++) draw(s, i, rng);
  startRound(s);
  return s;
}

const signed = n => `\u2066${n < 0 ? '−' : '+'}${Math.abs(n)}\u2069`; // בידוד כיווניות, כדי שהסימן יופיע לפני המספר
const note = (s, t) => (s.notes = s.notes || []).push(t);

function place(s, idx, card, at, call, rng) {
  const id = s.hands[idx].splice(card, 1)[0], next = insert(s.row, at, { id, by: idx }), r = solve(next.map(c => c.id));
  const who = s.names[idx], boom = !r.count;
  let gain = 0;
  if (boom) { gain = call ? BOUNTY : -FINE; s.used.push(id); } else { if (call) gain = -FINE; s.row = next; }
  s.score[idx] += gain;
  // אחרי פרדוקס מראים את השורה כפי שהייתה עם הקלף שנשרף, כדי שאפשר יהיה לבדוק למה זה קרה
  s.last = { by: idx, id, at, call, boom, gain, n: s.played };
  note(s, boom ? (call ? `💥 ${who} הכריז/ה על פרדוקס וצדק/ה: ${signed(gain)}` : `💥 ${who} יצר/ה פרדוקס בלי לשים לב: ${signed(-FINE)}`)
    : call ? `${who} הכריז/ה על פרדוקס, אבל אין פרדוקס: ${signed(-FINE)}` : `${who} הניח/ה: "${CLAIMS[id].text}"`);
  draw(s, idx, rng);
  s.played++;
  if (s.played < s.perRound * seats(s)) { s.turn = (s.turn + 1) % seats(s); setTurn(s); return; }
  const table = tableScore(s.row, status(s.row), seats(s));
  table.forEach((p, i) => { s.score[i] += p; });
  s.result = table; s.phase = 'show'; s.deadlineAt = s.humans === 1 ? null : Date.now() + SHOW_MS;
  s.used.push(...s.row.map(c => c.id)); // השורה נשארת מוצגת, והקלפים חוזרים לחפיסה
  note(s, `סוף סיבוב ${s.round}: ${s.names.map((x, i) => `${x} ${signed(table[i])}`).join(', ')}`);
  if (s.round >= s.rounds) s.over = true;
}

// כל המהלכים האפשריים, עם מה שיקרה אחרי כל אחד
function moves(s, idx) {
  const ids = s.row.map(c => c.id), out = [];
  s.hands[idx].forEach((id, card) => {
    for (let at = 0; at <= ids.length; at++) out.push({ card, at, r: solve(insert(ids, at, id)) });
  });
  return out;
}
// המחשב: היתרון שלי על היריב המוביל בסוף התור. ברמה הרגילה הוא בודק רק חלק קטן מהמהלכים
function botMove(s, idx, rng, sharp = s.sharp) {
  const n = seats(s), base = status(s.row), all = shuffle(rng, moves(s, idx));
  const worth = (row, st, gain) => {
    const t = tableScore(row, st, n).map((x, i) => x + s.score[i] + (i === idx ? gain : 0));
    return t[idx] - Math.max(...t.filter((_, i) => i !== idx));
  };
  let best = null;
  for (const m of sharp ? all : all.slice(0, 5)) {
    const call = !m.r.count;
    const w = call ? worth(s.row, base, BOUNTY) : worth(insert(s.row, m.at, { id: s.hands[idx][m.card], by: idx }), m.r.st, 0);
    if (!best || w > best.w) best = { card: m.card, at: m.at, call, w };
  }
  return best;
}

const nextRound = s => { s.round++; startRound(s); };

function act(s, idx, a, rng) {
  if (s.over) throw userError('המשחק נגמר');
  if (idx < 0 || idx >= s.humans) throw userError('אתם לא בשולחן');
  if (a.type === 'place') {
    if (s.phase !== 'play') throw userError('הסיבוב נגמר');
    if (s.turn !== idx) throw userError('זה לא התור שלך');
    if (a.round !== s.round || a.played !== s.played) throw userError('השולחן השתנה, נסו שוב');
    if (!Number.isInteger(a.card) || a.card < 0 || a.card >= s.hands[idx].length) throw userError('אין לך קלף כזה');
    if (!Number.isInteger(a.at) || a.at < 0 || a.at > s.row.length) throw userError('אין מקום כזה בשורה');
    place(s, idx, a.card, a.at, a.call === true, rng);
  } else if (a.type === 'next') {
    if (s.phase !== 'show') throw userError('הסיבוב עוד לא נגמר');
    if (a.round !== s.round) throw userError('הסיבוב הזה כבר נגמר');
    s.ready[idx] = true;
    if (s.ready.slice(0, s.humans).every(Boolean)) nextRound(s);
  } else throw userError('פעולה לא מוכרת');
}

// תור של מחשב, או שנגמר הזמן: מניחים קלף אקראי שלא יוצר פרדוקס, כדי שהמשחק לא ייתקע
function tick(s, now, rng) {
  if (s.over || !s.deadlineAt || now < s.deadlineAt) return false;
  if (s.phase === 'show') { nextRound(s); return true; }
  if (s.turn >= s.humans) { const m = botMove(s, s.turn, rng); place(s, s.turn, m.card, m.at, m.call, rng); return true; }
  const all = moves(s, s.turn), safe = all.filter(m => m.r.count), m = pick(rng, safe.length ? safe : all);
  place(s, s.turn, m.card, m.at, false, rng);
  return true;
}

const card = id => ({ id, text: CLAIMS[id].text, v: CLAIMS[id].v });
function view(s, idx) {
  const st = status(s.row), mine = idx >= 0 && idx < s.humans, play = s.phase === 'play';
  return {
    names: s.names, humans: s.humans, easy: !!s.easy, guided: s.guided, round: s.round, rounds: s.rounds, phase: s.phase, over: s.over,
    turn: s.turn, played: s.played, left: s.perRound * seats(s) - s.played, deadlineAt: s.over ? null : s.deadlineAt,
    row: s.row.map((c, i) => ({ ...card(c.id), by: c.by, st: st[i] })), solutions: s.row.length ? solve(s.row.map(c => c.id)).count : 1,
    score: s.score, table: play ? tableScore(s.row, st, seats(s)) : s.result, ready: s.ready,
    hand: mine ? s.hands[idx].map(card) : [], bounty: BOUNTY, fine: FINE,
    last: s.last && { ...s.last, ...card(s.last.id) },
    // ברמה המודרכת, ורק בתור שלי: מה יקרה בכל הנחה. null = פרדוקס
    preview: s.guided && play && mine && s.turn === idx
      ? s.hands[idx].map((id, k) => Array.from({ length: s.row.length + 1 }, (_, at) => { const r = solve(insert(s.row.map(c => c.id), at, id)); return r.count ? r.st.join('') : null; })) : null,
  };
}
const leaders = s => { const top = Math.max(...s.score); return s.names.map((_, i) => i).filter(i => s.score[i] === top); };
const winners = s => leaders(s).filter(i => i < s.humans);

module.exports = {
  id: 'paradox', key: 'lab-paradox', name: 'פרדוקס', family: 'paradox', min: 1, max: MAX,
  tagline: 'כל קלף הוא טענה על הקלפים האחרים, וכל קלף חדש יכול להפוך אמת לשקר. מוסיפים קלפים לשורה, דואגים שהקלפים שלכם יהיו אמת, ומכריזים כשהשורה סותרת את עצמה.',
  options: [
    { id: 'level', label: 'הרמה', default: 'easy', values: [{ v: 'easy', label: 'קלה (טענות על השכנים ועובדות, מומלץ להתחלה)' }, { v: 'guided', label: 'מודרכת (כל הקלפים, רואים מה יקרה)' }, { v: 'expert', label: 'מומחים (מחשבים לבד)' }] },
    { id: 'bots', label: 'שחקני מחשב', default: 0, values: [{ v: 0, label: 'בלי (לבד: יריב אחד)' }, ...[1, 2, 3, 4, 5].map(v => ({ v, label: String(v) }))] },
    { id: 'brain', label: 'המחשב', default: 'regular', values: [{ v: 'regular', label: 'רגיל' }, { v: 'sharp', label: 'חריף' }] },
    { id: 'laps', label: 'האורך', default: 1, values: [{ v: 1, label: 'רגיל (כל שחקן פותח פעם אחת)' }, { v: 2, label: 'ארוך (פעמיים)' }] },
  ],
  noWinner: s => { const w = leaders(s).map(i => s.names[i]); return `${w.join(' ו')} ${w.length > 1 ? 'ניצחו' : 'ניצח/ה'} הפעם. שווה לנסות שוב!`; },
  init, act, view, tick, deadline: s => (s.over ? null : s.deadlineAt), finished: s => s.over, winners,
  _: { solve, CLAIMS, DECK, EASY_DECK, botMove, place, moves, leaders },
};
