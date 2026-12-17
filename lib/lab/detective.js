// בלש הזמן: היסטוריה ודדוקציה. נעלמה עתיקה מארכיון הארץ: מי לקח, איפה, ומה? כולם חוקרים בתורות, והמחשב חושף קלפים בסתר ומנהל מחברת מסקנות לוגית.
const { userError, shuffle, int } = require('./rng');

const CATS = [
  { k: 'who', name: 'חשוד', cards: [
    ['who0', 'שר צבא אשורי', '🗡'], ['who1', 'שליח פרסי', '📜'], ['who2', 'סוחר פיניקי', '⚓'], ['who3', 'כוהן מושחת', '🕯'], ['who4', 'מרגל מצרי', '👁'], ['who5', 'גנב לילה', '🌙']] },
  { k: 'where', name: 'מקום', cards: [
    ['where0', 'לכיש', 'מצור אשורי בשנת 701 לפנה״ס, מתועד גם בתבליטי נינוה'], ['where1', 'חצור', 'העיר הכנענית הגדולה ביותר בארץ'], ['where2', 'מגידו', 'ערי המלוכה והשערים של ימי הבית הראשון'],
    ['where3', 'בית שאן', 'סקיתופוליס הרומית, עיר מן הדקאפוליס'], ['where4', 'ירושלים', 'עיר דוד והר הבית'], ['where5', 'באר שבע', 'שער הנגב ומרכז שבטי הדרום']] },
  { k: 'what', name: 'פריט', cards: [
    ['what0', 'חותם המלך', 'חותמות טין (בולות) נמצאו בחפירות עיר דוד'], ['what1', 'מגילת נחושת', 'המגילה היחידה שנכתבה על נחושת, ממדבר יהודה'], ['what2', 'כתר ברזל', 'תקופת הברזל בארץ החלה בסביבות 1200 לפנה״ס'],
    ['what3', 'מטבע כסף', 'המטבעות הראשונים בארץ הופיעו בתקופה הפרסית'], ['what4', 'קערת זהב', 'כלי פאר ממקדשי המזרח הקדום'], ['what5', 'פעמון הכוהן', 'פעמוני זהב בבגדי הכוהן הגדול']] },
];
const ALL = CATS.flatMap(c => c.cards.map(x => ({ id: x[0], name: x[1], note: x[2], cat: c.k })));
const TURN_MS = 90000;

function init(players, opts, rng) {
  const sol = CATS.map(c => c.cards[int(rng, 6)][0]);
  const rest = shuffle(rng, ALL.filter(c => !sol.includes(c.id)).map(c => c.id));
  const n = players.length, hands = players.map(() => []), faceup = [];
  rest.forEach((id, i) => { if (rest.length - (rest.length % n) > i) hands[i % n].push(id); else faceup.push(id); });
  const s = { names: players.map(p => p.name), sol, hands, faceup, seen: players.map(() => []), log: [], turn: 0, out: players.map(() => false), over: false, winner: null, deadlineAt: Date.now() + TURN_MS, last: null };
  return s;
}
const nextAlive = (s, from) => { let t = from; for (let k = 0; k < s.names.length; k++) { t = (t + 1) % s.names.length; if (!s.out[t]) return t; } return from; };

function act(s, idx, a, rng) {
  if (s.over) throw userError('המשחק נגמר');
  if (idx !== s.turn) throw userError('לא התור שלכם');
  const pick = [a.who, a.where, a.what];
  if (!pick.every((id, i) => ALL.some(c => c.id === id && c.cat === CATS[i].k))) throw userError('בחרו חשוד, מקום ופריט');
  if (a.type === 'accuse') {
    if (pick.every((id, i) => s.sol[i] === id)) { s.over = true; s.winner = idx; s.last = { by: idx, accuse: true, ok: true, pick }; (s.notes = s.notes || []).push(`🔎 ${s.names[idx]} פתר/ה את התעלומה!`); return; }
    s.out[idx] = true; s.last = { by: idx, accuse: true, ok: false, pick };
    (s.notes = s.notes || []).push(`❌ ${s.names[idx]} האשים/ה לא נכון ויצא/ה מהחקירה`);
    const live = s.out.map((o, i) => (o ? -1 : i)).filter(i => i >= 0);
    if (live.length <= 1) { s.over = true; s.winner = live[0] ?? null; return; }
    s.turn = nextAlive(s, idx); s.deadlineAt = Date.now() + TURN_MS; return;
  }
  if (a.type !== 'suggest') throw userError('פעולה לא מוכרת');
  const n = s.names.length; let shower = null, passed = [];
  for (let k = 1; k < n; k++) {
    const q = (idx + k) % n, match = s.hands[q].filter(id => pick.includes(id));
    if (match.length) { const card = match[int(rng, match.length)]; shower = q; s.seen[idx].push({ card, from: q }); break; }
    passed.push(q);
  }
  s.log.push({ by: idx, pick, shower, passed });
  s.last = { by: idx, pick, shower };
  (s.notes = s.notes || []).push(`🔍 ${s.names[idx]} שאל/ה על ${pick.map(id => ALL.find(c => c.id === id).name).join(' · ')}: ` + (shower == null ? 'אף אחד לא יכל להפריך!' : `${s.names[shower]} הראה/תה קלף`));
  s.turn = nextAlive(s, idx); s.deadlineAt = Date.now() + TURN_MS;
}
function tick(s, now) { if (s.over || now < s.deadlineAt) return false; s.turn = nextAlive(s, s.turn); s.deadlineAt = Date.now() + TURN_MS; (s.notes = s.notes || []).push(`⏱ ${s.names[(s.turn + s.names.length - 1) % s.names.length]} איחר/ה, התור עובר`); return true; }

// מחברת מסקנות: דדוקציה לוגית מהידע של השחקן בלבד
function notebook(s, me) {
  const n = s.names.length, holder = {}, none = Array.from({ length: n }, () => new Set());
  s.hands[me].forEach(id => { holder[id] = me; });
  s.faceup.forEach(id => { holder[id] = 'table'; });
  s.seen[me].forEach(x => { holder[x.card] = x.from; });
  const clauses = [];
  for (const e of s.log) {
    e.passed.forEach(q => e.pick.forEach(id => none[q].add(id)));
    if (e.shower != null && e.by !== me && e.shower !== me) clauses.push({ p: e.shower, ids: e.pick });
    if (e.by === me) { /* ידוע ישירות דרך seen */ }
  }
  // מי שהראה לי לא בהכרח אחד מהקלפים שאני כבר יודע: מבטלים כשהקלף כבר ידוע
  let changed = true;
  while (changed) {
    changed = false;
    for (const c of clauses) {
      if (c.ids.some(id => holder[id] === c.p)) continue;
      const left = c.ids.filter(id => !none[c.p].has(id) && (holder[id] === undefined));
      if (left.length === 1 && !c.ids.some(id => holder[id] === c.p)) { holder[left[0]] = c.p; changed = true; }
    }
  }
  const status = ALL.map(c => ({ id: c.id, holder: holder[c.id] === undefined ? null : holder[c.id] }));
  const sure = CATS.map(cat => { const open = cat.cards.filter(x => holder[x[0]] === undefined); return open.length === 1 ? open[0][0] : null; });
  return { status, sure };
}

function view(s, idx) {
  return { cats: CATS.map(c => ({ k: c.k, name: c.name, cards: c.cards.map(x => ({ id: x[0], name: x[1], note: x[2] })) })), names: s.names, turn: s.turn, out: s.out, over: s.over, winner: s.winner, hand: s.hands[idx], faceup: s.faceup, handSizes: s.hands.map(h => h.length), log: s.log.map(e => ({ by: e.by, pick: e.pick, shower: e.shower })), seen: s.seen[idx], nb: notebook(s, idx), deadlineAt: s.deadlineAt, last: s.last, solution: s.over ? s.sol : null };
}
const finished = s => s.over;
const winners = s => (s.winner == null ? [0] : [s.winner]);

module.exports = {
  id: 'detective', key: 'lab-detective', name: 'בלש הזמן', min: 2, max: 6,
  tagline: 'נעלם פריט מארכיון הארץ. מי לקח, איפה ומה? שואלים בתורות, המחשב חושף קלפים בסתר ומנהל מחברת מסקנות לוגית.',
  options: [],
  init, act, view, tick, deadline: s => s.deadlineAt, finished, winners,
  _: { notebook, ALL },
};
