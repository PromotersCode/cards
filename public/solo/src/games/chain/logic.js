// שרשרת הדורות: חוקים, solver וגנרטור.
// מסדרים אישים על ציר זמן. הסדר האמיתי ידוע (סדר הרשימה ב-data.js), והרמזים נגזרים ממנו,
// ולכן כולם נכונים. הגנרטור משאיר רק רמזים שצריך כדי שיהיה סדר אחד בלבד.
import { PEOPLE, ERAS } from './data.js';
import { rngFor, shuffle } from '../../core/rng.js';

const P = Object.fromEntries(PEOPLE.map((p, i) => [p.id, { ...p, order: i }]));

export const DIFFICULTIES = {
  easy: { label: 'קל', count: 6 },
  medium: { label: 'בינוני', count: 9 },
  hard: { label: 'קשה', count: 12 },
};

const pos = (level, place, id) => (place[id] ? level.slots.indexOf(place[id]) : -1);

export function clueStatus(level, place, c) {
  const ids = [c.a, c.b, c.c].filter(Boolean);
  if (ids.some(i => !place[i])) return null;
  const [a, b, x] = ids.map(i => pos(level, place, i)), last = level.slots.length - 1;
  switch (c.type) {
    case 'first': return a === 0;
    case 'last': return a === last;
    case 'before': case 'rel': return a < b;
    case 'directly': return b === a + 1;
    case 'between': return (b < a && a < x) || (x < a && a < b);
    case 'gap': return Math.abs(a - b) >= c.k;
  }
  return null;
}

const N = id => P[id].name;
function clueText(c) {
  switch (c.type) {
    case 'first': return { text: `${N(c.a)} הוא הראשון בציר` };
    case 'last': return { text: `${N(c.a)} הוא האחרון בציר` };
    case 'before': return { text: `${N(c.a)} לפני ${N(c.b)}` };
    case 'rel': return { text: `${P[c.b].rel.text}`, source: P[c.b].rel.source };
    case 'directly': return { text: `מיד אחרי ${N(c.a)} בא ${N(c.b)}` };
    case 'between': return { text: `${N(c.a)} בין ${N(c.b)} ל${N(c.c)}` };
    case 'gap': return { text: `בין ${N(c.a)} ל${N(c.b)} יש לפחות ${c.k - 1} קלפים` };
  }
}

function candidates(ids) {
  // ids כבר בסדר הנכון
  const out = [], n = ids.length;
  out.push({ type: 'first', a: ids[0] }, { type: 'last', a: ids[n - 1] });
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    const a = ids[i], b = ids[j];
    // רמז "קשר" (בנו של…) כשהקשר הישיר נמצא בשלב, ובמקומו לא נותנים "לפני" על אותו זוג
    if (P[b].rel?.of === a) out.push({ type: 'rel', a, b });
    else out.push({ type: 'before', a, b });
    if (j === i + 1) out.push({ type: 'directly', a, b });
    if (j - i >= 3) out.push({ type: 'gap', a, b, k: j - i });
  }
  for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) {
    const m = i + 1 + ((i * 7 + j) % (j - i - 1));
    out.push({ type: 'between', a: ids[m], b: ids[i], c: ids[j] });
  }
  return out;
}

// בדיקה חלקית בזמן חיפוש: המקומות מתמלאים לפי הסדר, ולכן מי שעוד לא שובץ יבוא אחר כך
function partialOk(c, at, k, last) {
  const a = at[c.a], b = c.b ? at[c.b] : undefined, x = c.c ? at[c.c] : undefined;
  const u = v => v === undefined;
  switch (c.type) {
    case 'first': return u(a) ? k < 0 : a === 0;
    case 'last': return u(a) || a === last;
    case 'before': case 'rel': return u(b) || (!u(a) && a < b);
    case 'directly':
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

// כמה סדרים שונים מקיימים את הרמזים
export function countSolutions(level, clues = level.clues, limit = 2) {
  const at = {}, items = level.people, last = level.slots.length - 1;
  const by = Object.fromEntries(items.map(i => [i, clues.filter(c => c.a === i || c.b === i || c.c === i)]));
  const glob = clues.filter(c => c.type === 'first');
  let count = 0;
  const go = k => {
    if (count >= limit) return;
    if (k > last) { count++; return; }
    for (const it of items) {
      if (at[it] !== undefined) continue;
      at[it] = k;
      if (by[it].every(c => partialOk(c, at, k, last)) && glob.every(c => partialOk(c, at, k, last)) && clues.every(c => c.type !== 'directly' || at[c.a] === undefined || at[c.b] !== undefined || at[c.a] !== k - 1)) go(k + 1);
      delete at[it];
    }
  };
  go(0);
  return count;
}
export function solve(level) {
  return countSolutions(level) === 1 ? level.solution : null;
}

export function generate(seed, difficulty = 'medium') {
  const n = DIFFICULTIES[difficulty].count;
  for (let attempt = 0; attempt < 50; attempt++) {
    const rng = rngFor('chain', seed, difficulty, attempt);
    // קלפי מלכודת: לא ברמה הקלה, ולכל היותר אחד בשלב, תמיד יחד עם ה"תאום" שלו
    let ids = shuffle(PEOPLE.map(p => p.id).filter(id => difficulty !== 'easy' || !P[id].trap), rng).slice(0, n);
    const traps = ids.filter(id => P[id].trap);
    ids = ids.filter(id => !P[id].trap || id === traps[0]);
    if (traps[0] && !ids.includes(P[traps[0]].trap)) ids.push(P[traps[0]].trap);
    while (ids.length < n) { const more = PEOPLE.map(p => p.id).filter(id => !ids.includes(id) && !P[id].trap); ids.push(more[Math.floor(rng() * more.length)]); }
    while (ids.length > n) { const k = ids.findIndex(id => id !== traps[0] && (!traps[0] || id !== P[traps[0]].trap)); ids.splice(k, 1); }
    ids.sort((x, y) => P[x].order - P[y].order);
    const slots = ids.map((_, i) => 't' + i);
    const solution = Object.fromEntries(ids.map((id, i) => [id, slots[i]]));
    const level = { game: 'chain', seed: String(seed), difficulty, people: shuffle(ids, rng), slots, solution, clues: [] };
    const all = shuffle(candidates(ids), rng);
    if (countSolutions(level, all) !== 1) continue;
    // קל: נשארים רמזים ישירים (ראשון / מיד אחרי). קשה: מנסים להוריד אותם ראשונים
    const direct = c => c.type === 'first' || c.type === 'last' || c.type === 'directly';
    const firstToGo = difficulty === 'easy' ? c => !direct(c) : direct;
    // רמזי קשר מעניינים יותר, ולכן מנסים להוריד אותם אחרונים
    const order = [...all.filter(c => firstToGo(c) && c.type !== 'rel'), ...all.filter(c => !firstToGo(c) && c.type !== 'rel'), ...all.filter(c => c.type === 'rel')];
    let keep = all;
    for (const c of order) {
      const without = keep.filter(x => x !== c);
      if (countSolutions(level, without) === 1) keep = without;
    }
    const rank = { first: 0, last: 0, rel: 1, directly: 2, before: 3, between: 4, gap: 5 };
    level.clues = keep.map(c => ({ ...c, ...clueText(c) })).sort((x, y) => rank[x.type] - rank[y.type]);
    return level;
  }
  throw new Error('לא נוצר שלב עם פתרון יחיד');
}

export function validate(level, place) {
  const missing = level.people.filter(i => !place[i]);
  const broken = level.clues.map((c, i) => [i, clueStatus(level, place, c)]).filter(([, v]) => v === false).map(([i]) => i);
  const wrong = level.people.filter(i => place[i] && place[i] !== level.solution[i]);
  return { ok: !missing.length && !wrong.length, missing, broken, wrongCount: wrong.length };
}
export const person = id => P[id];
export { ERAS };
