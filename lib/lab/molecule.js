// מעבדת הקשרים: כימיה. נתונה נוסחה; כולם בונים בו זמנית מולקולה חוקית (ערכיות H=1, O=2, N=3, C=4). המחשב בודק ערכיות, קשרים וקשירות.
const { userError, shuffle } = require('./rng');

const VAL = { H: 1, O: 2, N: 3, C: 4 };
const NAMES = { H: 'מימן', O: 'חמצן', N: 'חנקן', C: 'פחמן' };
const TARGETS = [
  ['H2O', 'מים'], ['NH3', 'אמוניה'], ['CH4', 'מתאן'], ['CO2', 'פחמן דו־חמצני'], ['HCN', 'מימן ציאניד'],
  ['CH2O', 'פורמלדהיד'], ['C2H4', 'אתילן'], ['C2H2', 'אצטילן'], ['CH3OH', 'מתנול'], ['H2O2', 'מי חמצן'],
  ['N2H4', 'הידרזין'], ['C2H6', 'אתאן'], ['CH3NH2', 'מתילאמין'], ['HCOOH', 'חומצת נמלים'], ['C2H4O', 'אצטלדהיד / אתילן אוקסיד'],
  ['N2', 'חנקן'], ['O2', 'חמצן'], ['CH2NH', 'מתילנימין'],
];
const ROUND_MS = 90000, MAX_WRONG = 4;

const parse = f => { const out = []; for (const [, el, n] of f.matchAll(/([A-Z])(\d*)/g)) for (let i = 0; i < (Number(n) || 1); i++) out.push(el); return out; };
const order = atoms => atoms.slice().sort((a, b) => 'CNOH'.indexOf(a) - 'CNOH'.indexOf(b));

function newRound(s) {
  const [f, name] = s.deck[s.round]; s.round++;
  s.formula = f; s.fname = name; s.atoms = order(parse(f)); s.solved = []; s.wrong = s.names.map(() => 0);
  s.deadlineAt = Date.now() + ROUND_MS; s.roundStart = Date.now();
}
function init(players, opts, rng) {
  const rounds = Number(opts.rounds) || 8;
  const s = { names: players.map(p => p.name), score: players.map(() => 0), deck: shuffle(rng, TARGETS.slice()).slice(0, rounds), round: 0, maxRounds: rounds, last: null, over: false };
  newRound(s); return s;
}

function validate(atoms, bonds) {
  if (!Array.isArray(bonds) || bonds.length > 40) return 'מבנה לא תקין';
  const n = atoms.length, load = Array(n).fill(0), adj = atoms.map(() => []), seen = new Set();
  for (const b of bonds) {
    const [i, j, o] = b.map(Number);
    if (!Number.isInteger(i) || !Number.isInteger(j) || i < 0 || j < 0 || i >= n || j >= n) return 'קשר לא תקין';
    if (i === j) return 'אטום לא יכול להתחבר לעצמו';
    if (![1, 2, 3].includes(o)) return 'סדר קשר חייב להיות 1, 2 או 3';
    const k = Math.min(i, j) + '-' + Math.max(i, j); if (seen.has(k)) return 'קשר כפול';
    seen.add(k); load[i] += o; load[j] += o; adj[i].push(j); adj[j].push(i);
  }
  for (let i = 0; i < n; i++) if (load[i] !== VAL[atoms[i]]) return `ל${NAMES[atoms[i]]} (אטום ${i + 1}) יש ${load[i]} קשרים במקום ${VAL[atoms[i]]}`;
  const vis = new Set([0]), st = [0]; while (st.length) { const x = st.pop(); for (const y of adj[x]) if (!vis.has(y)) { vis.add(y); st.push(y); } }
  if (vis.size !== n) return 'המולקולה לא מחוברת: יש אטומים בודדים';
  return null;
}

function closeRound(s, rng) {
  const first = s.solved[0];
  s.last = { round: s.round, formula: s.formula, name: s.fname, order: s.solved.map(x => x.p), example: first ? first.bonds : null, atoms: s.atoms, n: s.round };
  (s.notes = s.notes || []).push(`סיבוב ${s.round}: ${s.formula} (${s.fname}) · ` + (s.solved.length ? s.solved.map((x, k) => `${k + 1}. ${s.names[x.p]}`).join(', ') : 'אף אחד לא פתר'));
  if (s.round >= s.maxRounds) { s.over = true; return; }
  newRound(s);
}
function act(s, idx, a, rng) {
  if (s.over) throw userError('המשחק נגמר');
  if (a.type !== 'submit') throw userError('פעולה לא מוכרת');
  if (s.solved.some(x => x.p === idx)) throw userError('כבר פתרתם את הסיבוב הזה');
  if (s.wrong[idx] >= MAX_WRONG) throw userError('ניצלתם את כל הניסיונות בסיבוב הזה');
  const bonds = (a.bonds || []).map(b => (Array.isArray(b) ? b.slice(0, 3) : [NaN]));
  const err = validate(s.atoms, bonds);
  if (err) { s.wrong[idx]++; throw userError(`❌ ${err}. נשארו ${MAX_WRONG - s.wrong[idx]} ניסיונות`); }
  s.solved.push({ p: idx, bonds, ms: Date.now() - s.roundStart });
  s.score[idx] += Math.max(1, 4 - s.solved.length);
  if (s.solved.length >= s.names.length) closeRound(s, rng);
}
function tick(s, now, rng) { if (s.over || now < s.deadlineAt) return false; closeRound(s, rng); return true; }

function view(s, idx) {
  return { names: s.names, score: s.score, round: s.round, maxRounds: s.maxRounds, formula: s.formula, fname: s.fname, atoms: s.atoms, val: VAL, solved: s.solved.map(x => x.p), wrong: s.wrong[idx], maxWrong: MAX_WRONG, deadlineAt: s.deadlineAt, last: s.last, over: s.over };
}
const finished = s => s.over;
const winners = s => { const top = Math.max(...s.score); return s.score.map((v, i) => (v === top ? i : -1)).filter(i => i >= 0); };

module.exports = {
  id: 'molecule', key: 'lab-molecule', name: 'מעבדת הקשרים', min: 2, max: 6,
  tagline: 'נתונה נוסחה כימית. כולם בונים בו זמנית מולקולה חוקית לפי ערכיות האטומים, והמחשב בודק כל מבנה. מהירים מקבלים יותר.',
  options: [{ id: 'rounds', label: 'מספר מולקולות', default: 8, values: [{ v: 5, label: '5' }, { v: 8, label: '8' }, { v: 12, label: '12' }] }],
  init, act, view, tick, deadline: s => s.deadlineAt, finished, winners,
  _: { validate, parse, TARGETS },
};
