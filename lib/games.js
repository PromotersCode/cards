// משחקים אונליין: שולחן עם קוד, 2 עד 6 שחקנים, כל אחד מהטלפון שלו.
// השרת הוא הקובע: הוא מחזיק את החפיסה ואת הידיים, ומחזיר לכל שחקן רק את מה שמותר לו לראות.
const crypto = require('crypto');
const store = require('./store');
const A = require('../public/games/achshelo-rules');

const MIN_PLAYERS = 2, MAX_PLAYERS = 6, HAND = 3, LOG = 12;
const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const MODES = ['easy', 'hard'];

const userError = (msg, status = 400) => Object.assign(new Error(msg), { isUser: true, status });
const now = () => new Date().toISOString();
const rand = () => crypto.randomInt(0, 2 ** 31) / 2 ** 31;
const newCode = () => Array.from({ length: 5 }, () => CODE_CHARS[crypto.randomInt(CODE_CHARS.length)]).join('');
const cleanCode = c => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);

function cleanName(n) {
  const s = String(n || '').replace(/[<>\u0000-\u001f]/g, '').trim().replace(/\s+/g, ' ').slice(0, 16);
  if (!s) throw userError('איך קוראים לך? כתבו שם כדי להצטרף');
  return s;
}
const newPlayer = name => ({ pid: crypto.randomBytes(4).toString('hex'), secret: crypto.randomBytes(16).toString('hex'), name, score: 0, hand: [] });

function me(g, pid, secret) {
  const p = g.players.find(x => x.pid === String(pid || ''));
  if (!p || !secret || p.secret.length !== String(secret).length ||
      !crypto.timingSafeEqual(Buffer.from(p.secret), Buffer.from(String(secret)))) throw userError('לא מחוברים לשולחן הזה. הצטרפו שוב עם הקוד', 403);
  return p;
}
const log = (g, text) => { g.log = [...(g.log || []), { text, at: now() }].slice(-LOG); };
const bump = g => { g.version = (g.version || 0) + 1; g.updated_at = now(); return g; };
const draw = (g, p) => { while (p.hand.length < HAND && g.deck.length) p.hand.push(g.deck.pop()); };
const cardName = (g, id) => { const c = A.parse(id, g.theme); return c.joker ? c.name : `${c.name} ${c.color}`; };

function deal(g) {
  g.deck = A.shuffle(A.makeDeck(g.theme), rand);
  g.board = [{ x: 0, y: 0, card: g.deck.pop() }];
  g.players.forEach(p => { p.score = 0; p.hands = []; p.hand = []; draw(g, p); });
  g.turn = crypto.randomInt(g.players.length);
  g.status = 'playing';
  g.last = null;
  log(g, `המשחק התחיל! ${g.players[g.turn].name} פותח/ת`);
}

// התור עובר לשחקן הבא שיש לו קלפים. אם לאף אחד אין, המשחק נגמר
function advance(g) {
  for (let i = 1; i <= g.players.length; i++) {
    const j = (g.turn + i) % g.players.length;
    if (g.players[j].hand.length) { g.turn = j; return; }
  }
  g.status = 'finished';
  const top = Math.max(...g.players.map(p => p.score));
  const winners = g.players.filter(p => p.score === top).map(p => p.name);
  log(g, winners.length > 1 ? `תיקו! ${winners.join(' ו')} עם ${top} נקודות` : `🏆 ${winners[0]} ניצח/ה עם ${top} נקודות!`);
}

function assertTurn(g, p) {
  if (g.status !== 'playing') throw userError('המשחק לא פעיל כרגע');
  if (g.players[g.turn].pid !== p.pid) throw userError('זה לא התור שלך');
}

// ───── פעולות ─────

async function create({ name, mode, theme }) {
  const host = newPlayer(cleanName(name));
  for (let i = 0; i < 8; i++) {
    const code = newCode();
    const g = {
      code, game: 'achshelo', theme: A.THEMES[theme] ? theme : 'tribes', mode: MODES.includes(mode) ? mode : 'easy', status: 'lobby',
      host: host.pid, players: [host], deck: [], board: [], turn: 0, last: null, log: [], version: 1,
      created_at: now(), updated_at: now(),
    };
    if (await store.createGame(code, g)) return { code, pid: host.pid, secret: host.secret };
  }
  throw userError('לא הצלחנו לפתוח שולחן, נסו שוב', 500);
}

async function join(code, { name }) {
  const n = cleanName(name);
  let created;
  await store.updateGame(cleanCode(code), g => {
    if (g.game !== 'achshelo') throw userError('זה שולחן של משחק אחר', 404);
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

const onlyAchshelo = g => { if (g.game !== 'achshelo') throw userError('זה שולחן של משחק אחר', 404); };
const act = (code, auth, fn) => store.updateGame(cleanCode(code), g => { onlyAchshelo(g); const p = me(g, auth.pid, auth.secret); fn(g, p); return bump(g); });

const start = (code, auth, { mode } = {}) => act(code, auth, (g, p) => {
  if (p.pid !== g.host) throw userError('רק מי שפתח את השולחן יכול להתחיל');
  if (g.status === 'playing') throw userError('המשחק כבר רץ');
  if (g.players.length < MIN_PLAYERS) throw userError(`צריך לפחות ${MIN_PLAYERS} שחקנים`);
  if (MODES.includes(mode)) g.mode = mode;
  deal(g);
});

const play = (code, auth, { card, x, y }) => act(code, auth, (g, p) => {
  assertTurn(g, p);
  card = String(card || ''); x = Number(x); y = Number(y);
  if (!p.hand.includes(card)) throw userError('הקלף הזה לא ביד שלך');
  if (!Number.isInteger(x) || !Number.isInteger(y) || !A.openCells(g.board).some(c => c.x === x && c.y === y))
    throw userError('אי אפשר להניח שם. מניחים צמוד לקלף שעל השולחן (לא באלכסון), והרשת לא עוברת 5×5');
  const ev = A.evaluateMove(g.board, card, x, y, g.mode, g.theme);
  if (!ev.legal) throw userError('חוק הקלף החמישי: הקלף הזה לא סוגר כאן יד מהטבלה. נסו מקום אחר או קלף אחר');

  p.hand.splice(p.hand.indexOf(card), 1);
  g.board.push({ x, y, card });
  const removed = [];
  if (ev.lines.length) {
    p.score += ev.pts;
    // טבלת הניקוד: כל יד שנסגרה, לכל שחקן
    p.hands = [...(p.hands || []), ...ev.lines.map(l => ({ name: l.name, pts: l.pts, cards: l.cards, used: l.used, as: l.as }))];
    const gone = new Set(ev.lines.flatMap(l => l.cells.map(c => c.x + ',' + c.y)));
    g.board = g.board.filter(b => { const k = b.x + ',' + b.y; if (gone.has(k)) { removed.push({ x: b.x, y: b.y, card: b.card }); return false; } return true; });
    log(g, `${p.name} השלים/ה ${ev.lines.map(l => `${l.kind === 'row' ? 'שורה' : 'עמודה'}: ${l.name}`).join(' + ')} · +${ev.pts}`);
  }
  draw(g, p);
  if (!g.board.length && g.deck.length) { g.board = [{ x: 0, y: 0, card: g.deck.pop() }]; log(g, 'השולחן התרוקן, הפכנו קלף חדש למרכז'); }
  g.last = { pid: p.pid, card, x, y, lines: ev.lines.map(l => ({ kind: l.kind, name: l.name, pts: l.pts })), removed, at: now() };
  advance(g);
});

// אם אין שום מהלך חוקי: זורקים קלף אחד מהיד ומשלימים מהחפיסה
const discard = (code, auth, { card }) => act(code, auth, (g, p) => {
  assertTurn(g, p);
  card = String(card || '');
  if (!p.hand.includes(card)) throw userError('הקלף הזה לא ביד שלך');
  if (A.hasLegalMove(g.board, p.hand, g.mode, g.theme)) throw userError('יש לך מהלך חוקי, אי אפשר לזרוק קלף');
  p.hand.splice(p.hand.indexOf(card), 1);
  draw(g, p);
  g.last = { pid: p.pid, discarded: card, lines: [], removed: [], at: now() };
  log(g, `${p.name} לא מצא/ה מהלך וזרק/ה את ${cardName(g, card)}`);
  advance(g);
});

// מי שפתח את השולחן יכול לדלג על שחקן שלא עונה (הקלפים נשארים אצלו)
const skip = (code, auth) => act(code, auth, (g, p) => {
  if (p.pid !== g.host) throw userError('רק מי שפתח את השולחן יכול לדלג');
  if (g.status !== 'playing') throw userError('המשחק לא פעיל כרגע');
  log(g, `דילגנו על התור של ${g.players[g.turn].name}`);
  advance(g);
});

// משחק חוזר עם אותם שחקנים
const rematch = (code, auth, opts) => start(code, auth, opts);

// מה שחקן רואה: היד שלו בלבד, ומספר הקלפים של האחרים
async function view(code, auth, since) {
  const g = await store.getGame(cleanCode(code));
  if (!g) throw userError('לא מצאנו שולחן עם הקוד הזה', 404);
  onlyAchshelo(g);
  const p = me(g, auth.pid, auth.secret);
  if (since && Number(since) === g.version) return { same: true, version: g.version };
  const current = g.status === 'playing' ? g.players[g.turn] : null;
  return {
    code: g.code, game: g.game, theme: g.theme || 'tribes', mode: g.mode, status: g.status, version: g.version,
    me: { pid: p.pid, name: p.name, hand: p.hand, isHost: p.pid === g.host },
    players: g.players.map(x => ({ pid: x.pid, name: x.name, score: x.score, hands: x.hands || [], cards: x.hand.length, isHost: x.pid === g.host })),
    board: g.board, deckCount: g.deck.length, turnPid: current?.pid || null,
    mustDiscard: !!(current && current.pid === p.pid && !A.hasLegalMove(g.board, p.hand, g.mode, g.theme)),
    last: g.last, log: g.log,
  };
}

module.exports = { create, join, start, play, discard, skip, rematch, view, cleanCode,
  // עזרים משותפים למשחקים אחרים
  helpers: { cleanName, newPlayer, me, newCode, userError, now, bump, log } };
