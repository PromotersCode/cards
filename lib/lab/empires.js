// אימפריות עתיקות: היסטוריה. הלוח הוא המזרח הקדמון. כולם נותנים פקודות בסתר בו זמנית (החזקה, תנועה, תמיכה), והמחשב מכריע את כל ההתנגשויות.
const { userError, shuffle } = require('./rng');

const REGIONS = [
  { id: 'EGY', name: 'מצרים', x: 14, y: 84, c: 1 }, { id: 'DEL', name: 'הדלתא', x: 12, y: 68, c: 1 }, { id: 'SIN', name: 'סיני', x: 28, y: 76, c: 0 },
  { id: 'PLS', name: 'פלשת', x: 26, y: 62, c: 1 }, { id: 'ISR', name: 'ישראל', x: 38, y: 52, c: 1 }, { id: 'PHN', name: 'פניקיה', x: 24, y: 38, c: 1 },
  { id: 'TRJ', name: 'עבר הירדן', x: 52, y: 62, c: 0 }, { id: 'DAM', name: 'ארם', x: 46, y: 40, c: 1 }, { id: 'HAT', name: 'חת', x: 40, y: 12, c: 1 },
  { id: 'CIL', name: 'קיליקיה', x: 48, y: 24, c: 1 }, { id: 'MIT', name: 'נהריים', x: 62, y: 28, c: 1 }, { id: 'ASS', name: 'אשור', x: 76, y: 24, c: 1 },
  { id: 'BAB', name: 'בבל', x: 74, y: 52, c: 1 }, { id: 'ELM', name: 'עילם', x: 88, y: 56, c: 1 }, { id: 'PER', name: 'פרס', x: 92, y: 36, c: 1 },
  { id: 'ARB', name: 'ערב', x: 58, y: 76, c: 0 }, { id: 'MED', name: 'מדי', x: 90, y: 14, c: 1 },
];
const IDX = Object.fromEntries(REGIONS.map((r, i) => [r.id, i]));
const EDGES = ['EGY-DEL', 'EGY-SIN', 'EGY-ARB', 'DEL-SIN', 'SIN-PLS', 'SIN-ARB', 'PLS-ISR', 'PLS-TRJ', 'ISR-PHN', 'ISR-TRJ', 'ISR-DAM', 'PHN-DAM', 'PHN-CIL', 'TRJ-ARB', 'TRJ-DAM', 'DAM-CIL', 'DAM-MIT', 'DAM-ARB', 'CIL-HAT', 'HAT-MIT', 'MIT-ASS', 'MIT-BAB', 'ASS-BAB', 'ASS-MED', 'BAB-ELM', 'BAB-ARB', 'ELM-PER', 'ELM-ASS', 'MED-PER'].map(e => e.split('-').map(k => IDX[k]));
const ADJ = REGIONS.map((_, i) => EDGES.filter(e => e.includes(i)).map(e => (e[0] === i ? e[1] : e[0])));
const POWERS = [
  { key: 'egypt', name: 'מצרים', home: 'EGY', start: ['EGY', 'DEL'], color: '#e0a100' },
  { key: 'hatti', name: 'חת', home: 'HAT', start: ['HAT', 'CIL'], color: '#2f9e55' },
  { key: 'assyria', name: 'אשור', home: 'ASS', start: ['ASS', 'MIT'], color: '#d9534f' },
  { key: 'babylon', name: 'בבל', home: 'BAB', start: ['BAB', 'ELM'], color: '#2f7dc1' },
  { key: 'persia', name: 'פרס', home: 'PER', start: ['PER', 'MED'], color: '#8a4fc7' },
  { key: 'israel', name: 'ישראל', home: 'ISR', start: ['ISR', 'PLS'], color: '#e0699a' },
];
const YEARS = 8, ROUND_MS = 90000;

function init(players, opts, rng) {
  const pw = shuffle(rng, POWERS.map((_, i) => i)).slice(0, players.length);
  const units = [], owner = REGIONS.map(() => -1);
  players.forEach((_, p) => POWERS[pw[p]].start.forEach(id => { units.push({ at: IDX[id], p }); owner[IDX[id]] = p; }));
  const s = { names: players.map(p => p.name), power: pw, units, owner, year: 1, maxYears: Number(opts.years) || YEARS, plans: {}, last: null, over: false };
  s.deadlineAt = Date.now() + ROUND_MS; return s;
}

// הכרעה: פקודה לכל יחידה לפי אינדקס
function adjudicate(units, orders) {
  const n = units.length, at = new Map(units.map((u, i) => [u.at, i]));
  const ord = units.map((u, i) => { const o = orders[i] || { t: 'hold' }; if (o.t === 'move' && ADJ[u.at].includes(o.to)) return o; if (o.t === 'support' && at.has(o.from) && ADJ[u.at].includes(o.to === o.from ? o.from : o.to) && (o.to === o.from || ADJ[o.from].includes(o.to)) && o.from !== u.at) return o; return { t: 'hold' }; });
  // תמיכה חתוכה: אם מישהו מתקיף את התומך מאזור שאינו היעד שבו הוא תומך
  const cut = ord.map((o, i) => o.t === 'support' && ord.some((q, j) => q.t === 'move' && q.to === units[i].at && units[j].p !== units[i].p && units[j].at !== o.to));
  const sup = (target) => ord.reduce((a, o, i) => a + (o.t === 'support' && !cut[i] && ((target.hold && o.from === target.at && o.to === target.at) || (!target.hold && o.from === target.at && o.to === target.to)) ? 1 : 0), 0);
  const moves = ord.map((o, i) => (o.t === 'move' ? i : -1)).filter(i => i >= 0);
  const mstr = i => 1 + sup({ at: units[i].at, to: ord[i].to });
  let ok = moves.map(() => false), prev = null;
  for (let it = 0; it < 12; it++) {
    const succ = new Set(moves.filter((_, k) => ok[k]));
    const nok = moves.map(i => {
      const d = ord[i].to, rivals = moves.filter(j => j !== i && ord[j].to === d);
      const rival = rivals.reduce((m, j) => Math.max(m, mstr(j)), 0);
      if (mstr(i) <= rival) return false;
      const occ = at.get(d);
      if (occ === undefined) return true;
      const swap = ord[occ].t === 'move' && ord[occ].to === units[i].at;
      if (swap) return mstr(i) > mstr(occ);
      if (ord[occ].t === 'move' && succ.has(occ)) return true;
      return mstr(i) > 1 + sup({ at: d, hold: true });
    });
    if (nok.every((v, k) => v === ok[k])) break; ok = nok;
  }
  const result = { moved: new Set(moves.filter((_, k) => ok[k])), cut, ord };
  // יחידה שמודחת: מישהו נכנס לאזור שלה והיא לא יצאה
  result.dislodged = new Set(); for (const i of result.moved) { const occ = at.get(ord[i].to); if (occ !== undefined && !result.moved.has(occ)) result.dislodged.add(occ); }
  return result;
}

function resolve(s, rng) {
  const orders = s.units.map((u, i) => s.plans[u.p] && s.plans[u.p][u.at]);
  const prevAt = s.units.map(u => u.at);
  const res = adjudicate(s.units, orders);
  const notes = [];
  s.units.forEach((u, i) => { if (res.moved.has(i)) u.at = res.ord[i].to; });
  const dead = new Set([...res.dislodged]);
  dead.forEach(i => notes.push(`⚔ צבא של ${s.names[s.units[i].p]} הושמד ב${REGIONS[prevAt[i]].name}`));
  s.units = s.units.filter((_, i) => !dead.has(i));
  // כיבוש מרכזים
  s.units.forEach(u => { if (REGIONS[u.at].c) s.owner[u.at] = u.p; });
  s.owner.forEach((o, i) => { if (o >= 0 && !REGIONS[i].c) s.owner[i] = o; });
  // תחזוקה: מספר יחידות = מספר מרכזים; בונים בבית ריק, מפרקים עודף
  const centers = s.names.map((_, p) => s.owner.filter((o, i) => o === p && REGIONS[i].c).length);
  s.names.forEach((_, p) => {
    let mine = s.units.filter(u => u.p === p);
    while (mine.length > centers[p]) { const u = mine.pop(); s.units.splice(s.units.indexOf(u), 1); }
    const homes = [POWERS[s.power[p]].home, ...POWERS[s.power[p]].start].map(id => IDX[id]).filter(i => s.owner[i] === p && REGIONS[i].c);
    for (const h of homes) { if (mine.length >= centers[p]) break; if (!s.units.some(u => u.at === h)) { s.units.push({ at: h, p }); mine.push({}); notes.push(`🏗 ${s.names[p]} מגייס/ת צבא ב${REGIONS[h].name}`); } }
  });
  s.last = { year: s.year, moves: s.units.length, centers, res: { moved: [...res.moved].map(i => ({ from: prevAt[i], to: res.ord[i].to })), dislodged: [...res.dislodged].map(i => prevAt[i]) }, n: s.year };
  s.notes = (s.notes || []).concat([`שנה ${s.year}: ` + s.names.map((nm, p) => `${nm} (${POWERS[s.power[p]].name}) ${centers[p]} מרכזים`).join(' · ')], notes);
  const top = Math.max(...centers), total = REGIONS.filter(r => r.c).length;
  if (s.year >= s.maxYears || top > total / 2) { s.over = true; return; }
  s.year++; s.plans = {}; s.deadlineAt = Date.now() + ROUND_MS;
}

function act(s, idx, a, rng) {
  if (s.over) throw userError('המשחק נגמר');
  if (a.type !== 'orders') throw userError('פעולה לא מוכרת');
  if (s.plans[idx]) throw userError('כבר נעלתם פקודות');
  const o = {}, mine = s.units.filter(u => u.p === idx);
  for (const [at, ord] of Object.entries(a.orders || {})) {
    const from = Number(at); if (!mine.some(u => u.at === from)) throw userError('אין לכם יחידה באזור הזה');
    if (ord.t === 'move') { const to = Number(ord.to); if (!ADJ[from].includes(to)) throw userError(`${REGIONS[from].name} לא גובלת ב${REGIONS[to] ? REGIONS[to].name : '?'}`); o[from] = { t: 'move', to }; }
    else if (ord.t === 'support') { const f = Number(ord.from), to = Number(ord.to); if (!s.units.some(u => u.at === f)) throw userError('אין יחידה לתמוך בה שם'); if (f === from) throw userError('אי אפשר לתמוך בעצמכם'); if (!(to === f ? ADJ[from].includes(f) : ADJ[from].includes(to) && ADJ[f].includes(to))) throw userError('התמיכה חייבת להיות באזור שגובל ביחידה'); o[from] = { t: 'support', from: f, to }; }
    else o[from] = { t: 'hold' };
  }
  s.plans[idx] = o;
  if (Object.keys(s.plans).length >= s.names.length) resolve(s, rng);
}
function tick(s, now, rng) { if (s.over || now < s.deadlineAt) return false; resolve(s, rng); return true; }

function view(s, idx) {
  const centers = s.names.map((_, p) => s.owner.filter((o, i) => o === p && REGIONS[i].c).length);
  return { regions: REGIONS, edges: EDGES, adj: ADJ, powers: s.power.map(k => POWERS[k]), names: s.names, units: s.units, owner: s.owner, centers, year: s.year, maxYears: s.maxYears, locked: s.names.map((_, i) => !!s.plans[i]), mine: s.plans[idx] || null, deadlineAt: s.deadlineAt, last: s.last, over: s.over };
}
const finished = s => s.over;
const winners = s => { const c = s.names.map((_, p) => s.owner.filter((o, i) => o === p && REGIONS[i].c).length), top = Math.max(...c); return c.map((v, i) => (v === top ? i : -1)).filter(i => i >= 0); };

module.exports = {
  id: 'empires', key: 'lab-empires', name: 'אימפריות עתיקות', min: 2, max: 6,
  tagline: 'מצרים, חת, אשור, בבל, פרס וישראל על מפת המזרח הקדמון. כולם נותנים פקודות בסתר, והמחשב מכריע תמיכות, חיתוכים והתנגשויות.',
  options: [{ id: 'years', label: 'אורך', default: 8, values: [{ v: 5, label: '5 שנים' }, { v: 8, label: '8 שנים' }, { v: 12, label: '12 שנים' }] }],
  init, act, view, tick, deadline: s => s.deadlineAt, finished, winners,
  _: { adjudicate, IDX, ADJ, REGIONS },
};
