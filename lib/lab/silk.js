// דרך המשי: כלכלה. שיירות סוחרים נעות בין ערים עתיקות; המחשב מנהל שוק חי (היצע וביקוש), אירועים ושודדים.
const { userError, int, pick, shuffle } = require('./rng');

const GOODS = [
  { id: 'silk', name: 'משי', icon: '🧵', base: 100 },
  { id: 'spice', name: 'תבלינים', icon: '🌶', base: 70 },
  { id: 'incense', name: 'לבונה', icon: '🕯', base: 80 },
  { id: 'glass', name: 'זכוכית', icon: '🏺', base: 50 },
  { id: 'dates', name: 'תמרים', icon: '🌴', base: 30 },
];
// ערים: מיקום על מפה 100×60, ומה שהן מייצרות (זול) וצורכות (יקר)
const CITIES = [
  { id: 0, name: 'צ׳אנג׳אן', x: 94, y: 14, makes: ['silk'], wants: ['glass', 'incense'] },
  { id: 1, name: 'קשגר', x: 74, y: 22, makes: ['dates'], wants: ['silk'] },
  { id: 2, name: 'סמרקנד', x: 58, y: 16, makes: ['spice'], wants: ['glass'] },
  { id: 3, name: 'בגדד', x: 42, y: 30, makes: ['glass'], wants: ['silk', 'spice'] },
  { id: 4, name: 'פטרה', x: 26, y: 44, makes: ['incense'], wants: ['dates', 'silk'] },
  { id: 5, name: 'עזה', x: 14, y: 40, makes: ['dates', 'incense'], wants: ['glass', 'spice'] },
  { id: 6, name: 'דמשק', x: 30, y: 26, makes: ['glass'], wants: ['incense', 'spice'] },
  { id: 7, name: 'קושטא', x: 14, y: 10, makes: [], wants: ['silk', 'spice', 'incense'] },
];
const EDGES = [[0, 1], [1, 2], [2, 3], [1, 3], [3, 6], [3, 4], [6, 4], [4, 5], [6, 5], [6, 7], [2, 7]];
const DANGER = new Set(['1-3', '2-7', '3-4']);
const ROUNDS = 14, CAP = 12, START = 600, ROUND_MS = 60000, STEP = 0.06, ESCORT = 60;
const ek = (a, b) => Math.min(a, b) + '-' + Math.max(a, b);
const nbrs = c => EDGES.filter(e => e.includes(c)).map(e => (e[0] === c ? e[1] : e[0]));

function basePrice(city, g) { return GOODS.find(x => x.id === g).base * (city.makes.includes(g) ? 0.6 : city.wants.includes(g) ? 1.5 : 1); }

function init(players, opts, rng) {
  const prices = CITIES.map(c => Object.fromEntries(GOODS.map(g => [g.id, Math.round(basePrice(c, g.id))])));
  const starts = shuffle(rng, CITIES.map(c => c.id));
  const s = { prices, names: players.map(p => p.name), pos: players.map((_, i) => starts[i]), coins: players.map(() => START), inv: players.map(() => Object.fromEntries(GOODS.map(g => [g.id, 0]))), plans: {}, round: 1, maxRounds: Number(opts.rounds) || ROUNDS, events: [], last: null, over: false };
  s.deadlineAt = Date.now() + ROUND_MS; return s;
}
const load = (s, p) => Object.values(s.inv[p]).reduce((a, b) => a + b, 0);
const eventMult = (s, city, g) => s.events.filter(e => e.city === city && e.good === g).reduce((a, e) => a * e.mult, 1);

function resolve(s, rng) {
  const n = s.names.length, order = [...Array(n).keys()].map(i => (i + s.round - 1) % n), notes = [];
  const moves = {};
  for (const p of order) {
    const pl = s.plans[p] || { trades: [], move: null, escort: false }, c = s.pos[p], city = CITIES[c], pr = s.prices[c];
    for (const t of pl.trades) {
      const g = GOODS.find(x => x.id === t.good); if (!g) continue;
      let q = Math.round(Number(t.qty)) || 0;
      while (q > 0) { const price = Math.round(pr[g.id] * eventMult(s, c, g.id)); if (s.coins[p] < price || load(s, p) >= CAP) break; s.coins[p] -= price; s.inv[p][g.id]++; pr[g.id] *= 1 + STEP; q--; }
      while (q < 0) { if (s.inv[p][g.id] <= 0) break; const price = Math.round(pr[g.id] * eventMult(s, c, g.id)); s.coins[p] += price; s.inv[p][g.id]--; pr[g.id] *= 1 - STEP; q++; }
    }
    if (pl.move != null && nbrs(c).includes(pl.move)) {
      let esc = false; if (pl.escort && s.coins[p] >= ESCORT) { s.coins[p] -= ESCORT; esc = true; }
      moves[p] = { to: pl.move, esc };
    }
  }
  for (const p of Object.keys(moves)) {
    const { to, esc } = moves[p], from = s.pos[p];
    if (DANGER.has(ek(from, to)) && !esc && rng() < 0.3) {
      const lost = {}; for (const g of GOODS) { const l = Math.floor(s.inv[p][g.id] / 2); if (l) { s.inv[p][g.id] -= l; lost[g.id] = l; } }
      if (Object.keys(lost).length) notes.push(`🗡 שודדים תקפו את השיירה של ${s.names[p]} בדרך ל${CITIES[to].name}`);
    }
    s.pos[p] = to;
  }
  // סחף מחירים לבסיס והתפוגגות אירועים
  CITIES.forEach(c => GOODS.forEach(g => { s.prices[c.id][g.id] += 0.18 * (basePrice(c, g.id) - s.prices[c.id][g.id]); }));
  s.events = s.events.map(e => ({ ...e, left: e.left - 1 })).filter(e => e.left > 0);
  if (rng() < 0.7) {
    const city = pick(rng, CITIES).id, good = pick(rng, GOODS).id, up = rng() < 0.5;
    s.events.push({ city, good, mult: up ? 1.6 : 0.6, left: 3, text: up ? `ביקוש גבוה ל${GOODS.find(x => x.id === good).name} ב${CITIES[city].name}` : `שפע של ${GOODS.find(x => x.id === good).name} ב${CITIES[city].name}` });
    notes.push('📜 ' + s.events[s.events.length - 1].text);
  }
  s.last = { round: s.round, notes, n: s.round };
  s.notes = (s.notes || []).concat(notes.length ? notes : [`סוף יום ${s.round}`]);
  if (s.round >= s.maxRounds) { s.over = true; return; }
  s.round++; s.plans = {}; s.deadlineAt = Date.now() + ROUND_MS;
}

function act(s, idx, a, rng) {
  if (s.over) throw userError('המשחק נגמר');
  if (a.type !== 'plan') throw userError('פעולה לא מוכרת');
  if (s.plans[idx]) throw userError('כבר נעלתם תוכנית ליום הזה');
  const trades = (Array.isArray(a.trades) ? a.trades : []).slice(0, 10).map(t => ({ good: String(t.good), qty: Math.max(-CAP, Math.min(CAP, Math.round(Number(t.qty)) || 0)) }));
  let move = a.move == null || a.move === '' ? null : Math.round(Number(a.move));
  if (move != null && !nbrs(s.pos[idx]).includes(move)) throw userError('אין דרך ישירה לעיר הזאת');
  s.plans[idx] = { trades, move, escort: !!a.escort };
  if (Object.keys(s.plans).length >= s.names.length) resolve(s, rng);
}
function tick(s, now, rng) { if (s.over || now < s.deadlineAt) return false; resolve(s, rng); return true; }

const worth = (s, p) => Math.round(s.coins[p] + GOODS.reduce((a, g) => a + s.inv[p][g.id] * g.base * 0.8, 0));
function view(s, idx) {
  return { goods: GOODS, cities: CITIES, edges: EDGES, danger: [...DANGER], cap: CAP, escortCost: ESCORT, prices: s.prices.map((pr, c) => Object.fromEntries(GOODS.map(g => [g.id, Math.round(pr[g.id] * eventMult(s, c, g.id))]))), events: s.events, names: s.names, pos: s.pos, coins: s.coins[idx], inv: s.inv[idx], worth: s.names.map((_, p) => worth(s, p)), locked: s.names.map((_, i) => !!s.plans[i]), mine: s.plans[idx] || null, round: s.round, maxRounds: s.maxRounds, deadlineAt: s.deadlineAt, last: s.last, over: s.over, load: load(s, idx) };
}
const finished = s => s.over;
const winners = s => { const w = s.names.map((_, p) => worth(s, p)), top = Math.max(...w); return w.map((v, i) => (v === top ? i : -1)).filter(i => i >= 0); };

module.exports = {
  id: 'silk', key: 'lab-silk', name: 'דרך המשי', min: 2, max: 6,
  tagline: 'שיירות סוחרים בין צ׳אנג׳אן, בגדד, פטרה ועזה. המחשב מנהל שוק חי: כל קנייה מייקרת, כל מכירה מוזילה, ושודדים אורבים בדרכים מסוכנות.',
  options: [{ id: 'rounds', label: 'אורך', default: 14, values: [{ v: 8, label: '8 ימים' }, { v: 14, label: '14 ימים' }, { v: 20, label: '20 ימים' }] }],
  init, act, view, tick, deadline: s => s.deadlineAt, finished, winners,
  _: { resolve, nbrs, GOODS, CITIES },
};
