// סוד הארבעה: לוח 6×6 עם 35 קלפים (5 סמלי יהדות × 7) ומקום ריק אחד.
// כל שחקן מקבל בסוד סמל אחד. בתורו מחליקים קלף צמוד (למעלה/למטה/ימין/שמאל) אל המקום הריק.
// מי שהסמל שלו יוצר רצף של 4 בשורה או בעמודה מנצח, גם אם מישהו אחר הזיז את הקלף.
// אסור להחזיר את הקלף שהוזז בתור הקודם (כדי שלא ייתקעו בהלוך ושוב).
const { userError, shuffle } = require('./rng');

const N = 6, RUN = 4, PER = 7;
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

// רצף הכי ארוך של סמל sym שעובר בתא i (שורה ועמודה), מחזיר את התאים של הרצף הארוך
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
// קלפים שאפשר להזיז: צמודים למקום הריק, ובמצב "שורה" כל קלף באותה שורה/עמודה (כל מה שביניהם זז יחד)
const line = (e, i) => { const [r1, c1] = rc(e), [r2, c2] = rc(i); return i !== e && (r1 === r2 || c1 === c2); };
const reach = (s, e) => (s.mode === 'line' ? [...Array(N * N).keys()].filter(i => line(e, i)) : neighbors(e));
const legal = s => { const e = s.board.indexOf(-1); return reach(s, e).filter(i => i !== s.lastTo); };

// לוח פתיחה: אין רצף של 4, ואף מהלך ראשון לא יוצר רצף
function deal(rng) {
  const cards = []; SYMBOLS.forEach((_, k) => { for (let j = 0; j < PER; j++) cards.push(k); });
  for (let tries = 0; tries < 500; tries++) {
    const board = shuffle(rng, [...cards.keys(), -1]);
    const s = { cards, board, lastTo: -1 }, f = symFn(s);
    if (SYMBOLS.some((_, k) => longest(f, k) >= RUN)) continue;
    const e = board.indexOf(-1);
    const bad = neighbors(e).some(i => { const b = board.slice(); b[e] = b[i]; b[i] = -1; const g = j => (b[j] < 0 ? -1 : cards[b[j]]); return runAt(g, e, g(e)).length >= RUN; });
    if (!bad) return { cards, board };
  }
  return { cards, board: shuffle(rng, [...cards.keys(), -1]) };
}

function init(players, opts, rng) {
  const syms = shuffle(rng, SYMBOLS.map((_, k) => k)).slice(0, players.length);
  // לוח שבו אף מהלך ראשון לא יוצר רצף (בודקים עם כל 5 הסמלים)
  let cards, board;
  for (let t = 0; t < 60; t++) {
    ({ cards, board } = deal(rng));
    const probe = { names: SYMBOLS.map(() => ''), syms: SYMBOLS.map((_, k) => k), cards, board, mode: opts.mode === 'line' ? 'line' : 'adj', turn: 0, lastTo: -1, moves: 0, limit: 999, skips: SYMBOLS.map(() => 0) };
    const wins = legal(probe).some(f => { const c = JSON.parse(JSON.stringify(probe)); act(c, 0, { type: 'move', from: f }); return c.over || (c.decoys || []).length; });
    if (!wins) break;
  }
  return {
    names: players.map(p => p.name), syms, cards, board, mode: opts.mode === 'line' ? 'line' : 'adj', turn: Math.floor(rng() * players.length), lastTo: -1, lastFrom: -1, lastBy: -1,
    moves: 0, limit: Number(opts.limit) || 120, deadlineAt: Date.now() + TURN_MS, winner: null, run: [], over: false, skips: players.map(() => 0),
  };
}

// בסוף המהלכים: מנצח מי שהרצף של הסמל שלו הכי ארוך
function endByLongest(s, why) {
  const f = symFn(s), L = s.syms.map(k => longest(f, k)), top = Math.max(...L);
  s.winners = L.map((x, i) => (x === top ? i : -1)).filter(i => i >= 0); s.winner = s.winners.length === 1 ? s.winners[0] : null;
  s.over = true; s.notes = s.notes || [];
  s.notes.push(`${why}. הרצף הכי ארוך: ${top}, של ${s.winners.map(i => s.names[i]).join(' ו')}`);
}
function nextTurn(s) { s.turn = (s.turn + 1) % s.names.length; s.deadlineAt = Date.now() + TURN_MS; }

function act(s, idx, a) {
  if (s.over) throw userError('המשחק נגמר');
  if (a.type !== 'move') throw userError('פעולה לא מוכרת');
  if (idx !== s.turn) throw userError('זה לא התור שלכם');
  const from = Number(a.from), e = s.board.indexOf(-1);
  if (!Number.isInteger(from) || from < 0 || from >= N * N || s.board[from] < 0) throw userError('בחרו קלף');
  if (!reach(s, e).includes(from)) throw userError(s.mode === 'line' ? 'אפשר להזיז רק קלף שנמצא באותה שורה או עמודה של המקום הריק' : 'אפשר להזיז רק קלף שצמוד למקום הריק (למעלה, למטה או לצדדים)');
  if (from === s.lastTo) throw userError('אסור להחזיר את הקלף שהוזז בתור הקודם');
  // מזיזים את כל הקלפים שבין from לבין המקום הריק צעד אחד לכיוון הריק
  const step = Math.abs(from - e) < N ? Math.sign(from - e) : Math.sign(from - e) * N, moved = [];
  for (let c = e; c !== from; c += step) { s.board[c] = s.board[c + step]; moved.push(c); }
  s.board[from] = -1;
  s.lastFrom = from; s.lastTo = e; s.lastBy = idx; s.moves++; s.skips[idx] = 0;
  s.notes = s.notes || [];
  const f = symFn(s), owners = new Map();
  for (const c of moved) {
    const sym = f(c), run = runAt(f, c, sym);
    if (run.length < RUN) continue;
    const owner = s.syms.indexOf(sym);
    if (owner >= 0) { if (!owners.has(owner)) owners.set(owner, run); }
    else if (!(s.decoys || []).includes(sym)) { (s.decoys = s.decoys || []).push(sym); s.notes.push(`רצף של ${SYMBOLS[sym].name}, אבל לאף אחד אין את הסמל הזה 🤫`); }
  }
  if (owners.size) {
    // אם גם המזיז השלים רצף, הוא קודם
    const w = owners.has(idx) ? [idx] : [...owners.keys()];
    s.winners = w; s.winner = w[0]; s.run = w.flatMap(o => owners.get(o)); s.over = true;
    for (const o of w) s.notes.push(o === idx ? `${s.names[idx]} השלים/ה רצף של ${SYMBOLS[s.syms[o]].name}!` : `${s.names[idx]} השלים/ה בטעות רצף של ${SYMBOLS[s.syms[o]].name}, הסמל הסודי של ${s.names[o]}!`);
    return;
  }
  if (s.moves >= s.limit) { endByLongest(s, `נגמרו ${s.limit} המהלכים`); return; }
  nextTurn(s);
}

// נגמר הזמן לתור: מדלגים. שלושה דילוגים ברצף לכולם = סוף
function tick(s, now) {
  if (s.over || now < s.deadlineAt) return false;
  s.skips[s.turn]++;
  (s.notes = s.notes || []).push(`⏱ ${s.names[s.turn]} לא הספיק/ה, התור עבר`);
  s.lastTo = -1; // אחרי דילוג מותר להזיז כל קלף צמוד
  if (s.skips.every(k => k >= 3)) { endByLongest(s, 'כולם דילגו שלוש פעמים'); return true; }
  nextTurn(s);
  return true;
}

function view(s, idx) {
  return {
    n: N, run: RUN, symbols: SYMBOLS, cards: s.cards, board: s.board, turn: s.turn, legal: s.over ? [] : legal(s),
    lastFrom: s.lastFrom, lastTo: s.lastTo, lastBy: s.lastBy, moves: s.moves, limit: s.limit, deadlineAt: s.deadlineAt,
    mySym: idx >= 0 ? s.syms[idx] : null, myLongest: idx >= 0 ? longest(symFn(s), s.syms[idx]) : 0,
    decoys: s.decoys || [], over: s.over, winner: s.winner, winners: s.over ? winners(s) : [], winRun: s.run, mode: s.mode,
    syms: s.over ? s.syms : null,
  };
}
const finished = s => s.over;
const winners = s => s.winners || (s.winner != null ? [s.winner] : s.names.map((_, i) => i));

module.exports = {
  id: 'sod', key: 'lab-sod', name: 'סוד הארבעה', min: 2, max: 5, family: 'main',
  tagline: 'לוח 6×6 של סמלי יהדות ומקום ריק אחד. לכל שחקן סמל סודי, ובכל תור מחליקים קלף. מי שהסמל שלו מגיע ראשון לרצף של 4 מנצח.',
  options: [
    { id: 'mode', label: 'איך מזיזים', default: 'adj', values: [{ v: 'adj', label: 'קלף צמוד בלבד' }, { v: 'line', label: 'החלקת שורה (מהיר)' }] },
    { id: 'limit', label: 'מגבלת מהלכים', default: 120, values: [{ v: 60, label: '60 (קצר)' }, { v: 120, label: '120' }, { v: 200, label: '200 (ארוך)' }] },
  ],
  init, act, view, tick, deadline: s => s.deadlineAt, finished, winners,
  _: { runAt, longest, deal, legal, symFn, SYMBOLS },
};
