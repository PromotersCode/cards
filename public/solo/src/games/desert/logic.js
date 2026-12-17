// מסעות במדבר: מסדרים תחנות לפי הסדר של במדבר לג, לפי רמזים, ובלי שהמים ייגמרו בדרך.
// כל מסע עולה מימייה אחת, ותחנות עם מים (מרה, אילם, רפידים, יטבתה, קדש) ממלאות.
import { STATIONS, TERRAIN, arrivalVerse } from './data.js';
import { rngFor, shuffle } from '../../core/rng.js';

const P = Object.fromEntries(STATIONS.map((s, i) => [s.id, { ...s, order: i }]));

export const DIFFICULTIES = {
  easy: { label: 'קל', count: 6 },
  medium: { label: 'בינוני', count: 9 },
  hard: { label: 'קשה', count: 12 },
};

// מצב המים לאורך מסלול (מערך תחנות לפי הסדר). מחזיר את המים אחרי כל תחנה
export function waterPath(level, route) {
  let w = level.water;
  return route.map((id, i) => (w += P[id].water - (i ? 1 : 0)));
}

const pos = (level, place, id) => (place[id] ? level.slots.indexOf(place[id]) : -1);
export function clueStatus(level, place, c) {
  if (c.type === 'water') {
    const route = level.slots.map(s => Object.keys(place).find(k => place[k] === s));
    if (route.some(r => !r)) return null;
    return waterPath(level, route).every(w => w >= 0);
  }
  const ids = [c.a, c.b, c.c].filter(Boolean);
  if (ids.some(i => !place[i])) return null;
  const [a, b, x] = ids.map(i => pos(level, place, i)), last = level.slots.length - 1;
  switch (c.type) {
    case 'first': return a === 0;
    case 'last': return a === last;
    case 'before': return a < b;
    case 'directly': case 'verse': return b === a + 1;
    case 'between': return (b < a && a < x) || (x < a && a < b);
    case 'gap': return Math.abs(a - b) >= c.k;
  }
  return null;
}

const N = id => P[id].name;
function clueText(c, level) {
  switch (c.type) {
    case 'water': return { text: `💧 יוצאים עם ${level.water === 1 ? 'מימייה אחת' : level.water + ' מימיות'}, וכל מסע עולה מימייה. המים לא נגמרים אף פעם בדרך` };
    case 'first': return { text: `${N(c.a)} היא התחנה הראשונה במסלול` };
    case 'last': return { text: `${N(c.a)} היא התחנה האחרונה במסלול` };
    case 'before': return { text: `${N(c.a)} לפני ${N(c.b)}` };
    case 'verse': return { text: `מ${N(c.a)} נסעו וחנו ב${N(c.b)}`, source: arrivalVerse(P[c.b].order) };
    case 'directly': return { text: `מיד אחרי ${N(c.a)} באה ${N(c.b)}` };
    case 'between': return { text: `${N(c.a)} בין ${N(c.b)} ל${N(c.c)}` };
    case 'gap': return { text: `בין ${N(c.a)} ל${N(c.b)} יש לפחות ${c.k - 1} תחנות` };
  }
}

function candidates(ids) {
  const out = [], n = ids.length;
  out.push({ type: 'first', a: ids[0] }, { type: 'last', a: ids[n - 1] });
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    const a = ids[i], b = ids[j];
    out.push({ type: 'before', a, b });
    if (j === i + 1) out.push(P[b].order === P[a].order + 1 ? { type: 'verse', a, b } : { type: 'directly', a, b });
    if (j - i >= 3) out.push({ type: 'gap', a, b, k: j - i });
  }
  for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) {
    const m = i + 1 + ((i * 7 + j) % (j - i - 1));
    out.push({ type: 'between', a: ids[m], b: ids[i], c: ids[j] });
  }
  return out;
}

// בדיקה חלקית: המקומות מתמלאים לפי הסדר, ולכן מי שעוד לא שובץ יבוא אחר כך
function partialOk(c, at, k, last) {
  const a = at[c.a], b = c.b ? at[c.b] : undefined, x = c.c ? at[c.c] : undefined;
  const u = v => v === undefined;
  switch (c.type) {
    case 'first': return u(a) ? k < 0 : a === 0;
    case 'last': return u(a) || a === last;
    case 'before': return u(b) || (!u(a) && a < b);
    case 'directly': case 'verse':
      if (!u(b)) return !u(a) && b === a + 1;
      return u(a) || a + 1 > k;
    case 'between':
      if (u(a)) return !(!u(b) && !u(x));
      if (u(b) && u(x)) return false;
      return !(!u(b) && !u(x)) || (b < a && a < x) || (x < a && a < b);
    case 'gap':
      if (!u(a) && !u(b)) return Math.abs(a - b) >= c.k;
      if (!u(a)) return a + c.k <= last;
      if (!u(b)) return b + c.k <= last;
      return true;
  }
  return true;
}

export function countSolutions(level, clues = level.clues, limit = 2) {
  const at = {}, items = level.stations, last = level.slots.length - 1;
  const water = clues.some(c => c.type === 'water');
  const rest = clues.filter(c => c.type !== 'water');
  const by = Object.fromEntries(items.map(i => [i, rest.filter(c => c.a === i || c.b === i || c.c === i)]));
  const glob = rest.filter(c => c.type === 'first' || c.type === 'directly' || c.type === 'verse');
  let count = 0;
  const go = (k, w) => {
    if (count >= limit) return;
    if (k > last) { count++; return; }
    for (const it of items) {
      if (at[it] !== undefined) continue;
      const nw = w + P[it].water - (k ? 1 : 0);
      if (water && nw < 0) continue;
      at[it] = k;
      if (by[it].every(c => partialOk(c, at, k, last)) && glob.every(c => partialOk(c, at, k, last))) go(k + 1, nw);
      delete at[it];
    }
  };
  go(0, level.water);
  return count;
}
export const solve = level => (countSolutions(level) === 1 ? level.solution : null);

export function generate(seed, difficulty = 'medium') {
  const n = DIFFICULTIES[difficulty].count;
  for (let attempt = 0; attempt < 50; attempt++) {
    const rng = rngFor('desert', seed, difficulty, attempt);
    // לפחות שתי תחנות עם מים, כדי שניהול המים ישפיע על הסדר
    const wet = shuffle(STATIONS.filter(s => s.water > 0).map(s => s.id), rng).slice(0, 2);
    const ids = [...wet, ...shuffle(STATIONS.map(s => s.id).filter(x => !wet.includes(x)), rng).slice(0, n - 2)].sort((x, y) => P[x].order - P[y].order);
    const slots = ids.map((_, i) => 'm' + i);
    const solution = Object.fromEntries(ids.map((id, i) => [id, slots[i]]));
    const level = { game: 'desert', seed: String(seed), difficulty, stations: shuffle(ids, rng), slots, solution, water: 0, clues: [] };
    // הכי מעט מים שעדיין מספיקים למסלול הנכון: כך חוק המים באמת מגביל
    level.water = Math.max(0, -Math.min(...waterPath(level, ids)));
    const waterClue = { type: 'water' };
    const all = shuffle(candidates(ids), rng);
    if (countSolutions(level, [waterClue, ...all]) !== 1) continue;
    const direct = c => c.type === 'first' || c.type === 'last' || c.type === 'directly';
    const firstToGo = difficulty === 'easy' ? c => !direct(c) && c.type !== 'verse' : direct;
    // פסוקים ("ויסעו מ… ויחנו ב…") מנסים להוריד אחרונים
    const order = [...all.filter(c => firstToGo(c) && c.type !== 'verse'), ...all.filter(c => !firstToGo(c) && c.type !== 'verse'), ...all.filter(c => c.type === 'verse')];
    let keep = all;
    for (const c of order) {
      const without = keep.filter(x => x !== c);
      if (countSolutions(level, [waterClue, ...without]) === 1) keep = without;
    }
    const rank = { water: 0, first: 1, last: 1, verse: 2, directly: 3, before: 4, between: 5, gap: 6 };
    level.clues = [waterClue, ...keep].map(c => ({ ...c, ...clueText(c, level) })).sort((x, y) => rank[x.type] - rank[y.type]);
    return level;
  }
  throw new Error('לא נוצר שלב עם פתרון יחיד');
}

export function validate(level, place) {
  const missing = level.stations.filter(i => !place[i]);
  const broken = level.clues.map((c, i) => [i, clueStatus(level, place, c)]).filter(([, v]) => v === false).map(([i]) => i);
  const wrong = level.stations.filter(i => place[i] && place[i] !== level.solution[i]);
  return { ok: !missing.length && !wrong.length, missing, broken, wrongCount: wrong.length };
}
export const station = id => P[id];
export { TERRAIN };
