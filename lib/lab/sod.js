// רצף ארבע: לוח 6×6 עם 34 קלפים של 5 סמלי יהדות ושני מקומות ריקים.
// בכל תור מזיזים שני קלפים: קלף צמוד אל כל אחד מהמקומות הריקים (בסדר שבוחרים).
// מי שבמהלך שלו נוצר רצף של 4 קלפים זהים, מכל סמל שהוא, בשורה או בעמודה, מנצח.
// אסור להחזיר אל מקום ריק את הקלף שהוזז ממנו בדיוק במהלך הקודם שלו (כדי שלא ייתקעו בהלוך ושוב).
const { userError, shuffle } = require('./rng');

const N = 6, RUN = 4, CARDS = 34;
const SYMBOLS = [
  { id: 'menorah', name: 'מנורה' },
  { id: 'magen', name: 'מגן דוד' },
  { id: 'luchot', name: 'לוחות הברית' },
  { id: 'shofar', name: 'שופר' },
  { id: 'kos', name: 'כוס קידוש' },
];
const TURN_MS = 75000;

const rc = i => [Math.floor(i / N), i % N];
const neighbors = i => { const [r, c] = rc(i), out = []; if (r > 0) out.push(i - N); if (r < N - 1) out.push(i + N); if (c > 0) out.push(i - 1); if (c < N - 1) out.push(i + 1); return out; };

// רצף הכי ארוך של סמל sym שעובר בתא i (שורה ועמודה), מחזיר את התאים שלו
function runAt(symOf, i, sym) {
  if (sym < 0) return [];
  const [r, c] = rc(i); let best = [];
  for (const [dr, dc] of [[0, 1], [1, 0]]) {
    const cells = [i];
    for (const s of [1, -1]) { let rr = r + dr * s, cc = c + dc * s; while (rr >= 0 && rr < N && cc >= 0 && cc < N && symOf(rr * N + cc) === sym) { cells.push(rr * N + cc); rr += dr * s; cc += dc * s; } }
    if (cells.length > best.length) best = cells;
  }
  return best.sort((a, b) => a - b);
}
function longest(symOf, sym) { let m = 0; for (let i = 0; i < N * N; i++) if (symOf(i) === sym) m = Math.max(m, runAt(symOf, i, sym).length); return m; }
const symFn = s => i => (s.board[i] < 0 ? -1 : s.cards[s.board[i]]);

// שולחן שנפתח בגרסה קודמת (מקום ריק אחד): משלימים את השדות החסרים
function up(s) {
  if (!s.holes) { s.holes = s.board.map((x, i) => (x < 0 ? { at: i, back: -1 } : null)).filter(Boolean); s.used = []; s.last = []; }
  return s;
}
// מהלכים חוקיים: [from, hole] לכל מקום ריק שעוד לא שימש בתור הזה
function legal(s) {
  up(s);
  const out = [];
  s.holes.forEach((h, k) => {
    if (s.used.includes(k)) return;
    for (const f of neighbors(h.at)) if (s.board[f] >= 0 && s.board[f] !== h.back) out.push([f, k]);
  });
  return out;
}

function deal(rng) {
  const cards = Array.from({ length: CARDS }, (_, i) => i % SYMBOLS.length);
  for (let t = 0; t < 500; t++) {
    const board = shuffle(rng, [...cards.keys(), -1, -1]), f = i => (board[i] < 0 ? -1 : cards[board[i]]);
    if (!SYMBOLS.some((_, k) => longest(f, k) >= RUN)) return { cards, board };
  }
  return { cards, board: shuffle(rng, [...cards.keys(), -1, -1]) };
}
const fresh = (cards, board) => ({ cards, board, holes: board.map((x, i) => (x < 0 ? i : -1)).filter(i => i >= 0).map(at => ({ at, back: -1 })), used: [] });

// האם השחקן שבתור יכול לנצח בתור הזה (עם המהלכים שנשארו לו)
function canWin(s) {
  for (const [f, k] of legal(s)) {
    const c = JSON.parse(JSON.stringify(s)); c.limit = 1e9; c.notes = [];
    act(c, c.turn, { type: 'move', from: f, hole: k });
    if (c.run.length) return [[f, k]];
    if (!c.over && c.turn === s.turn) { const w = canWin(c); if (w) return [[f, k], ...w]; }
  }
  return null;
}

function init(players, opts, rng) {
  let st;
  for (let t = 0; t < 80; t++) {
    const { cards, board } = deal(rng);
    st = Object.assign(fresh(cards, board), { names: ['', ''], turn: 0, moves: 0, limit: 1e9, skips: [0, 0], last: [], run: [], over: false });
    if (!canWin(st)) break; // אסור שהשחקן הראשון ינצח כבר בתור הראשון
  }
  return {
    names: players.map(p => p.name), cards: st.cards, board: st.board, holes: st.holes, used: [],
    turn: Math.floor(rng() * players.length), last: [], lastBy: -1,
    moves: 0, limit: Number(opts.limit) || 120, deadlineAt: Date.now() + TURN_MS, winner: null, run: [], over: false, skips: players.map(() => 0),
  };
}

function endDraw(s, why) {
  s.winners = s.names.map((_, i) => i); s.winner = null; s.over = true;
  (s.notes = s.notes || []).push(`${why}, אף אחד לא השלים רצף. תיקו!`);
}
function nextTurn(s) { s.turn = (s.turn + 1) % s.names.length; s.used = []; s.deadlineAt = Date.now() + TURN_MS; }

function act(s, idx, a) {
  if (s.over) throw userError('המשחק נגמר');
  if (a.type !== 'move') throw userError('פעולה לא מוכרת');
  if (idx !== s.turn) throw userError('זה לא התור שלכם');
  up(s);
  const from = Number(a.from);
  if (!Number.isInteger(from) || from < 0 || from >= N * N || s.board[from] < 0) throw userError('בחרו קלף');
  // לאיזה מקום ריק: אם לא צוין ויש רק אפשרות אחת, לוקחים אותה
  const opts = legal(s).filter(([f]) => f === from).map(([, k]) => k);
  const k = a.hole == null ? (opts.length === 1 ? opts[0] : -1) : Number(a.hole);
  if (a.hole == null && opts.length > 1) throw userError('הקלף צמוד לשני המקומות הריקים. בחרו לאיזה מהם להזיז');
  if (!opts.includes(k)) {
    const h = s.holes.find(x => neighbors(x.at).includes(from));
    if (h && s.board[from] === h.back) throw userError('אסור להחזיר את הקלף שהוזז מהמקום הזה במהלך הקודם');
    if (s.holes.some((x, j) => s.used.includes(j) && neighbors(x.at).includes(from))) throw userError('כבר הזזתם קלף למקום הזה בתור הזה. עכשיו מזיזים קלף אל המקום הריק השני');
    throw userError('אפשר להזיז רק קלף שצמוד למקום ריק (למעלה, למטה או לצדדים)');
  }
  const h = s.holes[k], to = h.at;
  s.board[to] = s.board[from]; s.board[from] = -1;
  h.at = from; h.back = s.board[to]; // המקום הריק עבר למקום שממנו יצא הקלף
  if (!s.used.length) s.last = [];
  s.used.push(k); s.last.push(to); s.lastBy = idx; s.moves++; s.skips[idx] = 0;
  s.notes = s.notes || [];
  const f = symFn(s), run = runAt(f, to, f(to));
  if (run.length >= RUN) {
    s.winners = [idx]; s.winner = idx; s.run = run; s.over = true;
    s.notes.push(`${s.names[idx]} השלים/ה רצף של ${SYMBOLS[f(to)].name}!`);
    return;
  }
  if (s.moves >= s.limit) { endDraw(s, `נגמרו ${s.limit} המהלכים`); return; }
  if (s.used.length >= s.holes.length || !legal(s).length) nextTurn(s);
}

// נגמר הזמן לתור: התור עובר. שלושה דילוגים ברצף לכולם = סוף
function tick(s, now) {
  if (s.over || now < s.deadlineAt) return false;
  s.skips[s.turn]++;
  (s.notes = s.notes || []).push(`⏱ ${s.names[s.turn]} לא הספיק/ה, התור עבר`);
  if (s.skips.every(k => k >= 3)) { endDraw(s, 'כולם דילגו שלוש פעמים'); return true; }
  nextTurn(s);
  return true;
}

function view(s) {
  up(s);
  const L = s.over ? [] : legal(s);
  return {
    n: N, run: RUN, symbols: SYMBOLS, cards: s.cards, board: s.board, turn: s.turn,
    holes: s.holes.map((h, k) => ({ at: h.at, used: s.used.includes(k) })), legal: L,
    last: s.last, lastBy: s.lastBy, moves: s.moves, limit: s.limit, deadlineAt: s.deadlineAt, left: s.holes.length - s.used.length,
    over: s.over, winner: s.winner, winners: s.over ? winners(s) : [], winRun: s.run,
  };
}
const finished = s => s.over;
const winners = s => s.winners || (s.winner != null ? [s.winner] : s.names.map((_, i) => i));

module.exports = {
  id: 'sod', key: 'lab-sod', name: 'רצף ארבע', min: 2, max: 5, family: 'main',
  tagline: 'לוח 6×6 של סמלי יהדות ושני מקומות ריקים. בכל תור מזיזים קלף אל כל מקום ריק, ומי שיוצר ראשון רצף של 4 קלפים זהים, מכל סמל, מנצח.',
  options: [
    { id: 'limit', label: 'מגבלת מהלכים', default: 120, values: [{ v: 60, label: '60 (קצר)' }, { v: 120, label: '120' }, { v: 200, label: '200 (ארוך)' }] },
  ],
  init, act, view, tick, deadline: s => s.deadlineAt, finished, winners,
  _: { runAt, longest, deal, legal, symFn, canWin, SYMBOLS },
};
