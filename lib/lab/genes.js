// מעבדת התורשה: ביולוגיה. גידול זני אפונה (מנדל): מכליאים שני הורים, המחשב מחשב את התפלגות הצאצאים, ושחקנים מנסים להשיג את הזן שהסדר קורא לו.
const { userError, int, pick } = require('./rng');

// שלוש תכונות, לכל אחת אלל דומיננטי (אות גדולה) ורצסיבי (קטנה)
const TRAITS = [
  { k: 'height', name: 'גובה', dom: 'גבוה', rec: 'נמוך', letter: 'T' },
  { k: 'color', name: 'צבע פרח', dom: 'סגול', rec: 'לבן', letter: 'P' },
  { k: 'seed', name: 'צורת זרע', dom: 'עגול', rec: 'מקומט', letter: 'R' },
];
const ROUNDS = 6, ROUND_MS = 75000, COLORS = { T: '#4cd08a', P: '#a56bff', R: '#ffc857' };

// צורת גנוטיפ: מחרוזת של שלוש זוגות אללים, למשל "TtPpRr"
const gam = (g, rng) => TRAITS.map((t, i) => g[i * 2 + int(rng, 2)]).join('');
const pheno = g => TRAITS.map((t, i) => { const a = g[i * 2], b = g[i * 2 + 1]; return a === a.toUpperCase() || b === b.toUpperCase() ? t.dom : t.rec; });
const phenoKey = g => pheno(g).join(' · ');

function cross(a, b, rng) { const ga = gam(a, rng), gb = gam(b, rng); return TRAITS.map((t, i) => { const x = ga[i], y = gb[i]; return x === x.toUpperCase() ? x + y : y === y.toUpperCase() ? y + x : x + y; }).join(''); }

// התפלגות מדויקת של פנוטיפים לצאצא: המחשב עובר על כל צירופי הגמטות
function distribution(a, b) {
  const gametes = g => { let r = ['']; TRAITS.forEach((t, i) => { const x = g[i * 2], y = g[i * 2 + 1]; r = r.flatMap(p => [p + x, p + y]); }); return r; };
  const ga = gametes(a), gb = gametes(b), out = {}; let tot = 0;
  for (const x of ga) for (const y of gb) { const g = TRAITS.map((t, i) => { const p = x[i], q = y[i]; return p === p.toUpperCase() ? p + q : q === q.toUpperCase() ? q + p : p + q; }).join(''); const k = phenoKey(g); out[k] = (out[k] || 0) + 1; tot++; }
  return Object.entries(out).map(([k, n]) => ({ pheno: k, p: n / tot })).sort((a, b) => b.p - a.p);
}

const mk = (rng) => TRAITS.map(t => { const r = int(rng, 4); return r === 0 ? t.letter + t.letter : r === 3 ? t.letter.toLowerCase() + t.letter.toLowerCase() : t.letter + t.letter.toLowerCase(); }).join('');

function newRound(s, rng) {
  s.round++;
  // יעד: פנוטיפ מבוקש. לכל שחקן 3 צמחים בבית (גנוטיפים נסתרים לשחקנים אחרים)
  s.plans = {}; s.stock = s.names.map(() => [mk(rng), mk(rng), mk(rng)]); s.known = s.names.map(() => []);
  // יעד הוגן: הפנוטיפ שבו הסיכוי הטוב ביותר של השחקן החלש ביותר גבוה ככל האפשר
  const all = [...Array(8).keys()].map(m => TRAITS.map((t, i) => ((m >> i) & 1 ? t.dom : t.rec)));
  const best = all.map(ph => {
    const key = ph.join(' · ');
    const per = s.stock.map(st => { let b = 0; for (let i = 0; i < 3; i++) for (let j = i; j < 3; j++) { const d = distribution(st[i], st[j]).find(x => x.pheno === key); b = Math.max(b, d ? d.p : 0); } return b; });
    return { ph, floor: Math.min(...per), jitter: rng() };
  }).sort((x, y) => y.floor - x.floor || x.jitter - y.jitter);
  const top = best.filter(x => x.floor >= Math.min(0.15, best[0].floor));
  s.target = top[int(rng, top.length)].ph;
  s.deadlineAt = Date.now() + ROUND_MS;
}
function init(players, opts, rng) { const s = { names: players.map(p => p.name), score: players.map(() => 0), round: 0, maxRounds: Number(opts.rounds) || ROUNDS, last: null, over: false }; newRound(s, rng); return s; }

function resolve(s, rng) {
  const res = s.names.map((_, p) => {
    const pl = s.plans[p]; if (!pl) return { p, none: true, pts: 0 };
    const [i, j] = pl.parents, A = s.stock[p][i], B = s.stock[p][j];
    // 5 צאצאים נדגמים; ניקוד: כמה מהם בפנוטיפ היעד, ובונוס ל"הורים טהורים"
    const kids = Array.from({ length: 6 }, () => cross(A, B, rng)), hit = kids.filter(g => phenoKey(g) === s.target.join(' · ')).length;
    const exp = distribution(A, B).find(d => d.pheno === s.target.join(' · '));
    return { p, parents: [A, B], kids, hit, expP: exp ? exp.p : 0, pts: hit };
  });
  const best = Math.max(...res.map(r => r.hit));
  res.forEach(r => { if (!r.none && r.hit === best && best > 0) r.pts += 2; s.score[r.p] += r.pts; });
  s.last = { round: s.round, target: s.target, res, n: s.round };
  (s.notes = s.notes || []).push(`סיבוב ${s.round}: יעד ${s.target.join(' · ')} → ` + res.map(r => `${s.names[r.p]} ${r.none ? 'לא הכליא' : r.hit + ' מ־6'} (+${r.pts})`).join(' · '));
  if (s.round >= s.maxRounds) { s.over = true; return; }
  newRound(s, rng);
}
function act(s, idx, a, rng) {
  if (s.over) throw userError('המשחק נגמר');
  if (s.plans[idx]) throw userError('כבר ביצעתם הכלאה בסיבוב הזה');
  if (a.type === 'test') {
    const i = Math.round(Number(a.plant));
    if (![0, 1, 2].includes(i)) throw userError('בחרו צמח');
    if (s.known[idx].includes(i)) throw userError('כבר בדקתם את הצמח הזה');
    if (s.known[idx].length >= 2) throw userError('אפשר לבדוק גנוטיפ של עד שני צמחים בסיבוב');
    s.known[idx].push(i); return;
  }
  if (a.type !== 'cross') throw userError('פעולה לא מוכרת');
  const i = Math.round(Number(a.a)), j = Math.round(Number(a.b));
  if (![0, 1, 2].includes(i) || ![0, 1, 2].includes(j)) throw userError('בחרו שני צמחים');
  s.plans[idx] = { parents: [i, j] };
  if (Object.keys(s.plans).length >= s.names.length) resolve(s, rng);
}
function tick(s, now, rng) { if (s.over || now < s.deadlineAt) return false; resolve(s, rng); return true; }

function view(s, idx) {
  const mine = s.stock[idx], known = s.known[idx] || [], dists = {};
  known.forEach(i => known.forEach(j => { if (i <= j) dists[i + '-' + j] = distribution(mine[i], mine[j]).filter(d => d.pheno === s.target.join(' · ')).map(d => d.p)[0] || 0; }));
  return { traits: TRAITS, target: s.target, stock: mine.map((g, i) => ({ g: known.includes(i) ? g : null, ph: pheno(g) })), dists, names: s.names, score: s.score, round: s.round, maxRounds: s.maxRounds, locked: s.names.map((_, i) => !!s.plans[i]), mine: s.plans[idx] ? s.plans[idx].parents : null, deadlineAt: s.deadlineAt, last: s.last, over: s.over, colors: COLORS };
}
// הצצה בהסתברויות לפני הכלאה: כלי עזר ללקוח דרך הצפייה בלבד, בלי לחשוף גנוטיפים של אחרים
const finished = s => s.over;
const winners = s => { const top = Math.max(...s.score); return s.score.map((v, i) => (v === top ? i : -1)).filter(i => i >= 0); };

module.exports = {
  id: 'genes', key: 'lab-genes', name: 'מעבדת התורשה', min: 2, max: 6,
  tagline: 'גידול אפונה בשיטת מנדל: כל שחקן מכליא שני צמחים כדי להשיג את הזן המבוקש. המחשב מחשב גמטות והסתברויות.',
  options: [{ id: 'rounds', label: 'אורך', default: 6, values: [{ v: 4, label: '4 סיבובים' }, { v: 6, label: '6 סיבובים' }, { v: 10, label: '10 סיבובים' }] }],
  init, act, view, tick, deadline: s => s.deadlineAt, finished, winners,
  _: { distribution, cross, pheno, phenoKey, TRAITS },
};
