// הכור: תגובת שרשרת. מוסיפים אטום בתורכם; תא שמגיע למסה קריטית מתפוצץ ומפזר נויטרונים לשכנים וכובש אותם.
const { userError, int } = require('./rng');

const SIZES = { 6: '6×6 קטן', 7: '7×7 רגיל', 9: '9×9 גדול' };
const TURN_MS = 30000, MAX_WAVES = 150, MAX_FRAMES = 60;

const nbrs = (s, i) => { const x = i % s.w, y = Math.floor(i / s.w), r = []; if (x > 0) r.push(i - 1); if (x < s.w - 1) r.push(i + 1); if (y > 0) r.push(i - s.w); if (y < s.h - 1) r.push(i + s.w); return r; };
const crit = (s, i) => nbrs(s, i).length;

function init(players, opts, rng) {
  const n = Number(opts.size) || 7, N = n * n;
  const s = { w: n, h: n, owner: Array(N).fill(-1), cnt: Array(N).fill(0), rods: Array(N).fill(false), placed: players.map(() => false), alive: players.map(() => true), names: players.map(p => p.name), turn: 0, over: false, last: null, moves: 0 };
  const rods = Math.round(N * 0.08);
  for (let k = 0; k < rods; k++) { const i = int(rng, N); if (!s.rods[i]) s.rods[i] = true; }
  s.deadlineAt = Date.now() + TURN_MS;
  return s;
}

function explode(s) {
  const frames = [], N = s.w * s.h;
  const snap = (hot) => { if (frames.length < MAX_FRAMES) frames.push({ o: s.owner.slice(), c: s.cnt.slice(), hot }); };
  for (let wave = 0; wave < MAX_WAVES; wave++) {
    const hot = [];
    for (let i = 0; i < N; i++) if (!s.rods[i] && s.cnt[i] >= crit(s, i)) hot.push(i);
    if (!hot.length) break;
    const owners = hot.map(i => s.owner[i]);
    hot.forEach((i, k) => { s.cnt[i] -= crit(s, i); if (s.cnt[i] === 0) s.owner[i] = -1; });
    hot.forEach((i, k) => { for (const j of nbrs(s, i)) { if (s.rods[j]) continue; s.cnt[j]++; s.owner[j] = owners[k]; } });
    snap(hot);
    const live = new Set(s.owner.filter(o => o >= 0));
    if (live.size <= 1 && s.placed.every((p, i) => p || !s.alive[i])) break; // ניצחון כבר ידוע
  }
  return frames;
}

function advance(s) {
  s.names.forEach((_, p) => { if (s.alive[p] && s.placed[p] && !s.owner.includes(p)) s.alive[p] = false; });
  const live = s.alive.map((a, i) => (a ? i : -1)).filter(i => i >= 0);
  if (live.length <= 1 && s.placed.every((p, i) => p || !s.alive[i])) { s.over = true; return; }
  let t = s.turn;
  for (let k = 0; k < s.names.length; k++) { t = (t + 1) % s.names.length; if (s.alive[t]) break; }
  s.turn = t; s.deadlineAt = Date.now() + TURN_MS;
}

function play(s, idx, cell) {
  if (cell < 0 || cell >= s.w * s.h || s.rods[cell]) throw userError('אי אפשר להניח כאן');
  if (s.owner[cell] !== -1 && s.owner[cell] !== idx) throw userError('התא שייך לשחקן אחר');
  s.owner[cell] = idx; s.cnt[cell]++; s.placed[idx] = true; s.moves++;
  const frames = explode(s);
  s.last = { by: idx, cell, frames, n: s.moves };
  advance(s);
}

function act(s, idx, a) {
  if (s.over) throw userError('המשחק נגמר');
  if (idx !== s.turn) throw userError('לא התור שלכם');
  if (a.type !== 'drop') throw userError('פעולה לא מוכרת');
  play(s, idx, Math.round(Number(a.cell)));
}
function tick(s, now, rng) {
  if (s.over || now < s.deadlineAt) return false;
  const mine = []; for (let i = 0; i < s.w * s.h; i++) if (!s.rods[i] && (s.owner[i] === s.turn || s.owner[i] === -1)) mine.push(i);
  // המחשב מעדיף תא פנימי שלכם, אחרת ריק
  const own = mine.filter(i => s.owner[i] === s.turn);
  const pool = own.length ? own : mine;
  play(s, s.turn, pool[int(rng, pool.length)]);
  return true;
}

function view(s) {
  const score = s.names.map((_, p) => ({ cells: s.owner.filter(o => o === p).length, atoms: s.owner.reduce((a, o, i) => a + (o === p ? s.cnt[i] : 0), 0) }));
  return { w: s.w, h: s.h, owner: s.owner, cnt: s.cnt, rods: s.rods, names: s.names, alive: s.alive, turn: s.turn, over: s.over, deadlineAt: s.deadlineAt, last: s.last, score, crit: s.owner.map((_, i) => crit(s, i)) };
}
const finished = s => s.over;
const winners = s => { const l = s.alive.map((a, i) => (a ? i : -1)).filter(i => i >= 0); return l.length ? l : [s.turn]; };

module.exports = {
  id: 'reactor', key: 'lab-reactor', name: 'הכור', min: 2, max: 6,
  tagline: 'מוסיפים אטומים לכור עד המסה הקריטית. פיצוץ אחד מפעיל שרשרת ומנצל את כל הלוח.',
  options: [{ id: 'size', label: 'גודל כור', default: 7, values: Object.entries(SIZES).map(([v, label]) => ({ v: Number(v), label })) }],
  init, act, view, tick, deadline: s => s.deadlineAt, finished, winners,
  _: { explode, crit, nbrs },
};
