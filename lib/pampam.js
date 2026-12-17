// פעם פעם אונליין: משחק מהירות. כל השחקנים רואים את אותם שני קלפים: הקלף התחתון והקלף שבמרכז.
// מי שמוצא ראשון את הפריט המשותף לשניהם, לוקח נקודה. אחר כך הקלף שבמרכז יורד למטה ונחשף קלף חדש.
//
// הוגנות: הקלף נחשף בכל הטלפונים באותו רגע (revealAt, לפי שעון השרת), וכל טלפון מודד
// כמה זמן עבר אצלו מהחשיפה ועד הנגיעה. מבין התשובות הנכונות שמגיעות כמעט יחד, מנצח זמן התגובה
// הקצר ביותר, כך שקליטה איטית לא מפסידה. טעות מקפיאה את השחקן לשנייה וחצי.
const crypto = require('crypto');
const store = require('./store');
// אותו מנוע משמש שתי חפיסות: פעם פעם (חפצים מפעם) ותרמיל ומקל (מקומות בארץ)
const DECKS = { pampam: require('../public/games/pampam-data'), tarmil: require('../public/games/tarmil-data') };
const deckOf = g => DECKS[g.deck] || DECKS.pampam;
const { cleanName, newPlayer, me, newCode, userError, now, bump, log } = require('./games').helpers;

const MIN_PLAYERS = 2, MAX_PLAYERS = 8;
const COUNTDOWN = 3000;     // ספירה לאחור לפני החשיפה
const RESULT_SHOW = 1800;   // כמה זמן מציגים מי ניצח לפני הספירה הבאה
const GRACE = 450;          // אחרי התשובה הנכונה הראשונה מחכים עוד קצת לתשובות שהגיעו לאט
const ROUND_TIMEOUT = 40000;
const FREEZE = 1500;
const MIN_RT = 150;         // מהר מזה אנשים לא מגיבים
const MAX_LAG = 1500;       // עיכוב רשת מקסימלי שמתחשבים בו
const SEND_AHEAD = 2500;    // הקלף נשלח לטלפונים רק כמה שניות לפני החשיפה
const LENGTHS = { short: 15, normal: 30, long: 99 };

const ms = () => Date.now();
const nextReveal = t => t + RESULT_SHOW + COUNTDOWN;

async function create({ name, length, deck }) {
  const host = newPlayer(cleanName(name));
  for (let i = 0; i < 8; i++) {
    const code = newCode();
    const g = {
      code, game: 'pampam', deck: DECKS[deck] ? deck : 'pampam', length: LENGTHS[length] ? length : 'normal', status: 'lobby',
      host: host.pid, players: [host], version: 1, log: [], created_at: now(), updated_at: now(),
    };
    if (await store.createGame(code, g)) return { code, pid: host.pid, secret: host.secret };
  }
  throw userError('לא הצלחנו לפתוח שולחן, נסו שוב', 500);
}

function assertPam(g) { if (g.game !== 'pampam') throw userError('זה שולחן של משחק אחר', 404); }

async function join(code, { name }) {
  const n = cleanName(name);
  let created;
  await store.updateGame(code, g => {
    assertPam(g);
    if (g.status !== 'lobby') throw userError('המשחק כבר התחיל. בקשו ממי שפתח את השולחן לפתוח משחק חדש');
    if (g.players.length >= MAX_PLAYERS) throw userError(`השולחן מלא (עד ${MAX_PLAYERS} שחקנים)`);
    if (g.players.some(p => p.name === n)) throw userError('השם הזה כבר תפוס בשולחן. בחרו שם אחר');
    created = newPlayer(n);
    g.players.push(created);
    log(g, `${n} הצטרף/ה לשולחן`);
    return bump(g);
  });
  return { pid: created.pid, secret: created.secret };
}

const act = (code, auth, fn) => store.updateGame(code, g => { assertPam(g); const p = me(g, auth.pid, auth.secret); fn(g, p); return bump(g); });

function deal(g) {
  const cards = [...Array(deckOf(g).DECK.length).keys()];
  for (let i = cards.length - 1; i > 0; i--) { const j = crypto.randomInt(i + 1); [cards[i], cards[j]] = [cards[j], cards[i]]; }
  g.players.forEach(p => { delete p.card; p.score = 0; p.frozenUntil = 0; });
  g.top = cards.pop(); // הקלף התחתון, משותף לכולם
  g.pile = cards.slice(0, Math.min(cards.length, LENGTHS[g.length]));
  g.center = g.pile.pop();
  g.round = 1;
  g.revealAt = ms() + COUNTDOWN + 1000;
  g.answers = []; g.firstOkAt = null; g.result = null;
  g.status = 'playing';
  log(g, 'המשחק התחיל!');
}

const start = (code, auth, { length } = {}) => act(code, auth, (g, p) => {
  if (p.pid !== g.host) throw userError('רק מי שפתח את השולחן יכול להתחיל');
  if (g.status === 'playing') throw userError('המשחק כבר רץ');
  if (g.players.length < MIN_PLAYERS) throw userError(`צריך לפחות ${MIN_PLAYERS} שחקנים`);
  if (LENGTHS[length]) g.length = length;
  deal(g);
});

// סוגר את הסיבוב אם הגיע הזמן: עבר זמן ההמתנה אחרי התשובה הנכונה הראשונה, או שאף אחד לא מצא
function needsSettle(g, t) {
  if (g.status !== 'playing') return false;
  return (g.firstOkAt && t >= g.firstOkAt + GRACE) || t >= g.revealAt + ROUND_TIMEOUT;
}
function finish(g) {
  g.status = 'finished'; g.center = null; g.answers = []; g.firstOkAt = null;
  const top = Math.max(...g.players.map(p => p.score));
  const w = g.players.filter(p => p.score === top).map(p => p.name);
  log(g, w.length > 1 ? `תיקו! ${w.join(' ו')} עם ${top} קלפים` : `🏆 ${w[0]} ניצח/ה עם ${top} קלפים!`);
}
// שולחן שנפתח לפני שהקלף התחתון נעשה משותף: מתחילים להשתמש בקלף של אחד השחקנים
function ensureTop(g) { if (g.status === 'playing' && g.top == null) g.top = g.players.find(p => p.card != null)?.card ?? g.pile.pop(); }
function settle(g, t) {
  if (!needsSettle(g, t)) return false;
  ensureTop(g);
  const ok = g.answers.filter(a => a.ok).sort((a, b) => a.rt - b.rt || a.at - b.at);
  const winner = ok.length ? g.players.find(p => p.pid === ok[0].pid) : null;
  const symbol = deckOf(g).common(g.top, g.center);
  g.result = { round: g.round, winner: winner?.pid || null, symbol, rt: ok[0]?.rt || null, card: g.center, top: g.top, at: t };
  if (winner) winner.score += 1;
  else log(g, 'אף אחד לא מצא הפעם, ממשיכים');
  g.top = g.center; // הקלף שבמרכז יורד למטה, ובמרכז ייחשף קלף חדש
  g.answers = []; g.firstOkAt = null;
  if (!g.pile.length) finish(g);
  else {
    g.center = g.pile.pop();
    g.round += 1;
    g.revealAt = nextReveal(t);
  }
  return true;
}

async function answer(code, auth, { round, item, rt }) {
  const t = ms();
  let verdict = null;
  const g = await store.updateGame(code, g => {
    assertPam(g);
    const p = me(g, auth.pid, auth.secret);
    settle(g, t);
    if (g.status !== 'playing' || Number(round) !== g.round) { verdict = { late: true }; return bump(g); }
    if (t < g.revealAt - 300) throw userError('עוד לא חשפנו את הקלף');
    if (g.answers.some(a => a.pid === p.pid && a.ok)) { verdict = { ok: true, already: true }; return g; }
    if ((p.frozenUntil || 0) > t) throw userError('רגע, את/ה בהקפאה אחרי טעות');
    ensureTop(g);
    const ok = Number(item) === deckOf(g).common(g.top, g.center);
    // זמן התגובה שהטלפון מדווח חייב להתאים למה שהשרת ראה: לא יותר ממה שעבר מאז החשיפה (עם מרווח לשעונים),
    // ולא קצר ממנו ביותר מ-MAX_LAG (עיכוב רשת סביר). כך אי אפשר "לרמות" ולדווח זמן קצר מדי
    const elapsed = t - g.revealAt;
    const r = Math.round(Math.max(MIN_RT, elapsed - MAX_LAG, Math.min(Number(rt) || elapsed, elapsed + 400)));
    if (ok) {
      g.answers.push({ pid: p.pid, ok: true, rt: r, at: t });
      if (!g.firstOkAt) g.firstOkAt = t;
    } else {
      p.frozenUntil = t + FREEZE;
      g.answers.push({ pid: p.pid, ok: false, rt: r, at: t });
    }
    verdict = { ok, frozenUntil: ok ? 0 : p.frozenUntil };
    return bump(g);
  });
  return { ...verdict, ...(await view(code, auth, null, g)) };
}

const rematch = (code, auth, opts) => start(code, auth, opts);

// מי שפתח את השולחן יכול לסיים מוקדם
const stop = (code, auth) => act(code, auth, (g, p) => {
  if (p.pid !== g.host) throw userError('רק מי שפתח את השולחן יכול לסיים');
  if (g.status === 'playing') finish(g);
});

async function view(code, auth, since, fresh) {
  let g = fresh || await store.getGame(code);
  if (!g) throw userError('לא מצאנו שולחן עם הקוד הזה', 404);
  assertPam(g);
  const p = me(g, auth.pid, auth.secret);
  const t = ms();
  if (needsSettle(g, t)) g = await store.updateGame(code, x => (settle(x, ms()) ? bump(x) : x));
  const canSee = g.status === 'playing' && t >= g.revealAt - SEND_AHEAD;
  // הגרסה כוללת גם את "האם הקלף כבר נשלח", כי זה משתנה עם הזמן ולא רק כשמשהו נשמר
  const vk = `${g.version}.${canSee ? 1 : 0}`;
  if (since && String(since) === vk) return { same: true, version: vk, serverNow: t };
  const mine = g.players.find(x => x.pid === p.pid);
  return {
    code: g.code, game: 'pampam', deck: g.deck || 'pampam', status: g.status, length: g.length, version: vk, serverNow: t,
    me: { pid: p.pid, name: p.name, isHost: p.pid === g.host, frozenUntil: mine.frozenUntil || 0,
      // הקלף התחתון משותף לכולם. בסיבוב הראשון הוא מוצג רק עם החשיפה, כדי שכולם יתחילו יחד
      card: g.status === 'lobby' || g.top == null || (g.round === 1 && !canSee && g.status === 'playing') ? null : g.top,
      answered: !!(g.answers || []).find(a => a.pid === p.pid && a.ok) },
    players: g.players.map(x => ({ pid: x.pid, name: x.name, score: x.score || 0, isHost: x.pid === g.host })),
    round: g.round || 0, revealAt: g.revealAt || 0, left: (g.pile || []).length,
    center: canSee ? g.center : null,
    result: g.result || null,
    log: g.log,
  };
}

module.exports = { create, join, start, answer, rematch, stop, view, LENGTHS };
