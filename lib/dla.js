// דְלֹאיָדַע אונליין: שולחן עם קוד, 2 עד 6 שחקנים. המנוע (lib/dla-engine.js) קובע את החוקים,
// וכאן שומרים את המשחק ב-Firestore ומחזירים לכל שחקן רק את מה שמותר לו לראות.
// זמנים שנגמרו (תור, בחירה) מבוצעים בכל פנייה של אחד הטלפונים, כך שאין צורך בשעון בשרת.
const crypto = require('crypto');
const store = require('./store');
const Engine = require('./dla-engine');
const Rules = require('../public/games/dla-rules');
const { cleanName, newPlayer, me, newCode, userError, now, bump } = require('./games').helpers;

// שולחן לכל חבילת נתונים באותו מבנה: דְלֹאיָדַע (dla) או קלאסביט (klasbit)
function makeTable(GAME, data) {
const E = data ? Engine.make(Rules.create(data)) : Engine;
const R = E.R;
const MIN_PLAYERS = 2, MAX_PLAYERS = 6;
const rng = () => crypto.randomInt(0, 2 ** 31) / 2 ** 31;
const ctx = () => ({ now: Date.now(), rng });
const cleanCode = c => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
const okLevel = l => (R.DATA.levels[l] ? l : 'easy');
const okLength = l => (R.DATA.lengths[l] ? l : 'short');
const only = g => { if (g.game !== GAME) throw userError('זה שולחן של משחק אחר', 404); };
const lobbyLog = (g, text) => { g.lobbyLog = [...(g.lobbyLog || []), { text }].slice(-12); };

async function create({ name, level, length, hints }) {
  const host = newPlayer(cleanName(name));
  for (let i = 0; i < 8; i++) {
    const code = newCode();
    const g = { code, game: GAME, status: 'lobby', host: host.pid, players: [host], level: okLevel(level), length: okLength(length), hints: hints !== false,
      state: null, lobbyLog: [], version: 1, created_at: now(), updated_at: now() };
    if (await store.createGame(code, g)) return { code, pid: host.pid, secret: host.secret };
  }
  throw userError('לא הצלחנו לפתוח שולחן, נסו שוב', 500);
}

async function join(code, { name }) {
  const n = cleanName(name);
  let created;
  await store.updateGame(cleanCode(code), g => {
    only(g);
    if (g.status !== 'lobby') throw userError('המשחק כבר התחיל. בקשו ממי שפתח את השולחן לפתוח משחק חדש');
    if (g.players.length >= MAX_PLAYERS) throw userError(`השולחן מלא (עד ${MAX_PLAYERS} שחקנים)`);
    if (g.players.some(p => p.name === n)) throw userError('השם הזה כבר תפוס בשולחן. בחרו שם אחר');
    created = newPlayer(n);
    g.players.push(created);
    lobbyLog(g, `${n} הצטרף/ה לשולחן`);
    return bump(g);
  });
  return { pid: created.pid, secret: created.secret };
}

// שינוי במשחק בטרנזקציה. קודם מבצעים זמנים שנגמרו, ואז את הפעולה
const act = (code, auth, fn) => store.updateGame(cleanCode(code), g => {
  only(g);
  const p = me(g, auth.pid, auth.secret);
  if (g.state && g.status === 'playing') g.state = E.tick(g.state, ctx());
  fn(g, p);
  syncStatus(g);
  g.updated_at = now();
  return bump(g);
});
function syncStatus(g) { if (g.state?.winner && g.status === 'playing') g.status = 'finished'; }

const start = (code, auth, { level, length, hints } = {}) => act(code, auth, (g, p) => {
  if (p.pid !== g.host) throw userError('רק מי שפתח את השולחן יכול להתחיל');
  if (g.status === 'playing') throw userError('המשחק כבר רץ');
  if (g.players.length < MIN_PLAYERS) throw userError(`צריך לפחות ${MIN_PLAYERS} שחקנים`);
  if (level) g.level = okLevel(level);
  if (length) g.length = okLength(length);
  if (typeof hints === 'boolean') g.hints = hints;
  g.state = E.newGame({ level: g.level, length: g.length, players: g.players.map(x => ({ pid: x.pid, name: x.name })) }, ctx());
  g.status = 'playing';
});
const rematch = (code, auth, opts) => start(code, auth, opts);

// פעולה במשחק: take / play / declare / place / choose
const move = (code, auth, body = {}) => act(code, auth, (g, p) => {
  if (g.status !== 'playing' || !g.state) throw userError('המשחק לא פעיל כרגע');
  const a = { ...body, type: String(body.type || '') };
  g.state = E.applyAction(g.state, p.pid, a, ctx());
});

// יציאה מהשולחן: בלובי פשוט יוצאים; במשחק הקלפים חוזרים לקופה והמשחק ממשיך
const leave = (code, auth) => act(code, auth, (g, p) => {
  if (g.status === 'playing' && g.state) g.state = E.leave(g.state, p.pid, ctx());
  g.players = g.players.filter(x => x.pid !== p.pid);
  if (g.host === p.pid && g.players.length) g.host = g.players[0].pid;
  lobbyLog(g, `${p.name} עזב/ה`);
  if (!g.players.length) g.status = 'finished';
});

// מה שחקן רואה
async function view(code, auth, since) {
  const c = cleanCode(code);
  let g = await store.getGame(c);
  if (!g) throw userError('לא מצאנו שולחן עם הקוד הזה', 404);
  only(g);
  const p = me(g, auth.pid, auth.secret);
  // זמן שנגמר: מבצעים עכשיו (אחד הטלפונים שבודק יעשה את זה)
  if (g.status === 'playing' && g.state && !g.state.winner && Date.now() >= g.state.deadline) {
    g = await store.updateGame(c, x => { if (x.state && x.status === 'playing') { const v = x.state.version; x.state = E.tick(x.state, ctx()); syncStatus(x); if (x.state.version !== v) bump(x); } return x; });
  }
  if (since && Number(since) === g.version) return { same: true, version: g.version, deadlineIn: deadlineIn(g) };
  const s = g.state, t = Date.now();
  const base = {
    code: g.code, game: GAME, status: g.status, version: g.version, level: g.level, length: g.length, hints: g.hints !== false,
    me: { pid: p.pid, name: p.name, isHost: p.pid === g.host },
    players: g.players.map(x => ({ pid: x.pid, name: x.name, isHost: x.pid === g.host })),
    lobbyLog: g.lobbyLog || [],
  };
  if (!s) return base;
  const mine = s.players.find(x => x.pid === p.pid);
  const pd = s.pending;
  let pending = null;
  if (pd) {
    const byI = s.players.findIndex(x => x.pid === pd.by), n = s.players.length;
    const prev = s.players[((byI - s.dir) % n + n) % n], next = s.players[((byI + s.dir) % n + n) % n];
    pending = { key: pd.key, card: pd.card, by: pd.by, step: pd.step,
      waitingFor: pd.step === 'parallel' ? s.players.filter(x => pd.choices[x.pid] === undefined && x.hand.length).map(x => x.pid)
        : pd.key === 'matanot_laevyonim' && pd.step !== 'choose' ? [prev.pid] : [pd.by],
      myChoice: pd.step === 'parallel' ? pd.choices[p.pid] ?? null : null,
      prev: prev.pid, next: next.pid, nextCount: next.hand.length };
    // המתנה גלויה רק למי שמציעים לו
    if (pd.key === 'matanot_laevyonim' && pd.offer && p.pid === prev.pid) pending.offer = pd.offer;
  }
  return {
    ...base,
    target: s.target, handSize: s.handSize, partialMin: s.partialMin, dir: s.dir, phase: s.phase, declared: s.declared,
    turnPid: s.players[s.turn]?.pid || null, winner: s.winner, deadlineIn: deadlineIn(g),
    hand: mine ? mine.hand : [],
    forced: s.forced[p.pid] || null,
    peeks: s.peeks.filter(x => x.pid === p.pid && x.until > t).map(x => ({ target: x.target, card: x.card, pos: x.pos, ms: x.until - t })),
    table: s.players.map(x => ({ pid: x.pid, name: x.name, score: x.score, cards: x.hand.length, idioms: x.idioms })),
    discardTop: s.discard[s.discard.length - 1] || null, discardCount: s.discard.length, deckCount: s.deck.length,
    pending, reveal: s.reveal, log: s.log.slice(-14),
  };
}
const deadlineIn = g => (g.state && g.status === 'playing' ? Math.max(0, g.state.deadline - Date.now()) : null);

  return { game: GAME, create, join, start, rematch, move, leave, view, cleanCode };
}

module.exports = makeTable('dla');
module.exports.makeTable = makeTable;
