// אור ומראות: אופטיקה. לכל שחקן לייזר וגביש. בתורכם מניחים מראה, הופכים מראה או מציבים מפצל קרן; המחשב עוקב אחרי כל הקרניים.
const { userError, int, shuffle } = require('./rng');

const DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];
const SLASH = [3, 2, 1, 0], BACK = [1, 0, 3, 2];
const TURN_MS = 40000, HP = 3, SPLIT = 2;
const SIZES = { 8: '8×8 קטן', 10: '10×10 רגיל', 12: '12×12 גדול' };

function init(players, opts, rng) {
  const n = Number(opts.size) || 10, N = n * n, k = players.length;
  const cells = Array(N).fill(null), taken = new Set();
  // לייזרים בקצוות מפוזרים: שני שחקנים מקבלים צדדים נגדיים
  const edges = []; for (let i = 1; i < n - 1; i++) { edges.push({ x: 0, y: i, d: 0 }, { x: n - 1, y: i, d: 2 }, { x: i, y: 0, d: 1 }, { x: i, y: n - 1, d: 3 }); }
  const sides = [0, 2, 1, 3, 0, 2];
  const lasers = players.map((_, i) => {
    const pool = edges.filter(e => e.d === sides[i] && !taken.has(e.y * n + e.x));
    const e = pool[int(rng, pool.length)]; taken.add(e.y * n + e.x); return e;
  });
  const crystals = players.map(() => {
    for (;;) { const x = 2 + int(rng, n - 4), y = 2 + int(rng, n - 4); if (!taken.has(y * n + x)) { taken.add(y * n + x); return { x, y, hp: HP }; } }
  });
  const s = { n, cells, lasers, crystals, alive: players.map(() => true), split: players.map(() => SPLIT), names: players.map(p => p.name), turn: 0, over: false, last: null, pulses: 0 };
  s.deadlineAt = Date.now() + TURN_MS;
  return s;
}

function trace(s, p) {
  const L = s.lasers[p], n = s.n, segs = [], hits = new Set(), seen = new Set();
  const stack = [{ x: L.x, y: L.y, d: L.d }];
  while (stack.length) {
    let { x, y, d } = stack.pop();
    for (let steps = 0; steps < 400; steps++) {
      const nx = x + DX[d], ny = y + DY[d];
      if (nx < 0 || ny < 0 || nx >= n || ny >= n) { segs.push([x, y, nx, ny]); break; }
      segs.push([x, y, nx, ny]);
      const key = (ny * n + nx) * 4 + d; if (seen.has(key)) break; seen.add(key);
      if (s.lasers.some((l, i) => s.alive[i] && l.x === nx && l.y === ny)) break;
      const cr = s.crystals.findIndex((c, i) => s.alive[i] && c.x === nx && c.y === ny);
      if (cr >= 0) { hits.add(cr); break; }
      const c = s.cells[ny * n + nx]; x = nx; y = ny;
      if (c) {
        if (c.t === '/') d = SLASH[d]; else if (c.t === '\\') d = BACK[d];
        else if (c.t === 'S') stack.push({ x, y, d: (d + 1) % 4 });
      }
    }
  }
  return { segs, hits: [...hits] };
}

function pulse(s) {
  const dmg = s.crystals.map(() => 0), beams = [];
  s.names.forEach((_, p) => { if (!s.alive[p]) return; const t = trace(s, p); beams.push({ p, segs: t.segs }); t.hits.forEach(c => { dmg[c]++; }); });
  s.crystals.forEach((c, i) => { if (s.alive[i] && dmg[i]) { c.hp = Math.max(0, c.hp - dmg[i]); if (!c.hp) s.alive[i] = false; } });
  s.pulses++;
  return { beams, dmg };
}

function nextTurn(s) {
  const live = s.alive.filter(Boolean).length;
  if (live <= 1) { s.over = true; return; }
  let t = s.turn; do { t = (t + 1) % s.names.length; } while (!s.alive[t]);
  s.turn = t; s.deadlineAt = Date.now() + TURN_MS;
}

function doAction(s, idx, a) {
  const n = s.n;
  if (a.type === 'pass') { /* מדלגים */ }
  else {
    const x = Math.round(Number(a.x)), y = Math.round(Number(a.y));
    if (!(x >= 0 && y >= 0 && x < n && y < n)) throw userError('מחוץ ללוח');
    const i = y * n + x, c = s.cells[i];
    const blocked = s.lasers.some((l, p) => s.alive[p] && l.x === x && l.y === y) || s.crystals.some((cr, p) => s.alive[p] && cr.x === x && cr.y === y);
    if (blocked) throw userError('התא תפוס על ידי לייזר או גביש');
    if (a.type === 'mirror') { if (c) throw userError('התא תפוס'); s.cells[i] = { t: a.dir === '\\' ? '\\' : '/', o: idx }; }
    else if (a.type === 'flip') { if (!c || c.t === 'S') throw userError('אין כאן מראה להפוך'); c.t = c.t === '/' ? '\\' : '/'; }
    else if (a.type === 'split') { if (c) throw userError('התא תפוס'); if (s.split[idx] <= 0) throw userError('נגמרו לכם מפצלי הקרן'); s.split[idx]--; s.cells[i] = { t: 'S', o: idx }; }
    else if (a.type === 'remove') { if (!c) throw userError('אין כאן כלום להסיר'); s.cells[i] = null; }
    else throw userError('פעולה לא מוכרת');
  }
  const r = pulse(s);
  s.last = { by: idx, action: a.type, n: s.pulses, dmg: r.dmg };
  nextTurn(s);
}
function act(s, idx, a) {
  if (s.over) throw userError('המשחק נגמר');
  if (idx !== s.turn) throw userError('לא התור שלכם');
  doAction(s, idx, a);
}
function tick(s, now) {
  if (s.over || now < s.deadlineAt) return false;
  doAction(s, s.turn, { type: 'pass' }); return true;
}

function view(s) {
  const beams = []; s.names.forEach((_, p) => { if (s.alive[p]) beams.push({ p, segs: trace(s, p).segs }); });
  return { n: s.n, cells: s.cells, lasers: s.lasers, crystals: s.crystals, alive: s.alive, split: s.split, names: s.names, turn: s.turn, over: s.over, deadlineAt: s.deadlineAt, last: s.last, beams };
}
const finished = s => s.over;
const winners = s => { const l = s.alive.map((a, i) => (a ? i : -1)).filter(i => i >= 0); return l.length ? l : [s.turn]; };

module.exports = {
  id: 'laser', key: 'lab-laser', name: 'אור ומראות', min: 2, max: 4,
  tagline: 'לייזר וגביש לכל שחקן. מניחים מראות ומפצלי קרן כדי לפגוע בגבישים של היריבים, והמחשב מחשב כל השתקפות.',
  options: [{ id: 'size', label: 'גודל לוח', default: 10, values: Object.entries(SIZES).map(([v, label]) => ({ v: Number(v), label })) }],
  init, act, view, tick, deadline: s => s.deadlineAt, finished, winners,
  _: { trace, pulse },
};
