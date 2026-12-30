// בדיקת איזון ל"פרדוקס": node scripts/paradox-sim.js [מספר משחקים] [easy|guided]
// bots: 'S' = מחשב חריף (בודק את כל המהלכים), 'r' = מחשב רגיל, '0' = אקראי
const m = require('../lib/lab/paradox'), { rngOf, pick } = require('../lib/lab/rng');
const { solve, CLAIMS, botMove, place, moves } = m._;
const N = Number(process.argv[2]) || 200, LEVEL = process.argv[3] || 'guided';
function run(kinds, seed) {
  const s = { seed, rn: 0 }, rng = rngOf(s), t = { turns: 0, calls: 0, flips: 0, open: 0, cards: 0, T: 0, by: {} };
  Object.assign(s, m.init(kinds.map((k, i) => ({ name: k + i })), { level: LEVEL }, rng));
  while (!s.over) {
    if (s.phase === 'show') { s.round++; Object.assign(s, { phase: 'play', row: [], played: 0, turn: (s.first + s.round - 1) % kinds.length }); }
    const i = s.turn, k = kinds[i], before = s.row.map(c => c), st0 = before.length ? solve(before.map(c => c.id)).st : [];
    let mv = k === '0' ? pick(rng, moves(s, i)) : botMove(s, i, rng, k === 'S');
    place(s, i, mv.card, mv.at, k === '0' ? false : mv.call, rng);
    t.turns++; if (mv.call) t.calls++;
    const st1 = solve(s.row.map(c => c.id)).st;
    if (!s.last.boom && before.some((c, j) => st0[j] !== st1[s.row.indexOf(c)])) t.flips++;
    if (s.phase === 'show') s.row.forEach((c, j) => { t.cards++; const b = (t.by[c.id] ||= { n: 0, T: 0 }); b.n++; if (st1[j] === 'T') { t.T++; b.T++; } if (st1[j] === '?') t.open++; });
  }
  return { s, t, first: s.first };
}
const pc = x => (100 * x).toFixed(0) + '%';
for (const kinds of ['SS', 'SSS', 'SSSS', 'SSSSSS', 'S0', 'Sr', 'r0', 'S000', 'Srrr'].map(x => [...x])) {
  const wins = kinds.map(() => 0), seat = kinds.map(() => 0), a = { turns: 0, calls: 0, flips: 0, open: 0, cards: 0, T: 0 }, by = {}; let sc = 0;
  for (let g = 0; g < N; g++) {
    const { s, t, first } = run(kinds, g * 7919 + 13), w = m._.leaders(s);
    w.forEach(i => { wins[i] += 1 / w.length; seat[(i - first + kinds.length) % kinds.length] += 1 / w.length; });
    for (const k in a) a[k] += t[k];
    for (const k in t.by) { (by[k] ||= { n: 0, T: 0 }).n += t.by[k].n; by[k].T += t.by[k].T; }
    sc += s.score.reduce((x, y) => x + y, 0) / kinds.length;
  }
  console.log(kinds.join(''), 'ניצחונות', wins.map(x => pc(x / N)).join(' '), '| לפי סדר פתיחה', seat.map(x => pc(x / N)).join(' '), '| הכרזות', pc(a.calls / a.turns), 'היפוכים', pc(a.flips / a.turns), 'אמת בסוף', pc(a.T / a.cards), 'תלוי', pc(a.open / a.cards), 'ניקוד', (sc / N).toFixed(1));
  if (kinds.join('') === 'SSS') console.log('   אמת בסוף לפי קלף:', Object.keys(CLAIMS).map(k => `${k} ${by[k] ? by[k].n + ':' + pc(by[k].T / by[k].n) : 0}`).join('  '));
}
