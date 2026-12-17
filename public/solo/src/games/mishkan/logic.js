// המשכן והמחנה: חוקים, solver וגנרטור.
// לכל כלי יש מקום אמיתי על הרשת (data.js), והרמזים נגזרים ממנו, ולכן כולם נכונים.
// הגנרטור משאיר רק רמזים שצריך כדי שיהיה שיבוץ אחד בלבד.
import { ITEMS, ZONES, SRC } from './data.js';
import { rngFor, shuffle } from '../../core/rng.js';

const I = Object.fromEntries(ITEMS.map(i => [i.id, i]));
const slotId = i => `c${I[i].x}${I[i].y}`;

export const DIFFICULTIES = {
  easy: { label: 'קל', count: 6 },
  medium: { label: 'בינוני', count: 8 },
  hard: { label: 'קשה', count: 10 },
};

// place: כלי → מקום. מקום נושא את הקואורדינטות שלו
const xy = (level, s) => level.slots.find(q => q.id === s);

export function clueStatus(level, place, c) {
  const sa = place[c.a], sb = c.b ? place[c.b] : null;
  if (!sa || (c.b && !sb)) return null;
  const a = xy(level, sa), b = sb ? xy(level, sb) : null;
  switch (c.type) {
    case 'west': return a.x < b.x;
    case 'east': return a.x > b.x;
    case 'north': return a.y < b.y;
    case 'south': return a.y > b.y;
    case 'row': return a.y === b.y;
    case 'col': return a.x === b.x;
    case 'zone': return ZONE_OF[`${a.x},${a.y}`] === c.z;
    case 'side': return SIDE_OF[`${a.x},${a.y}`] === c.z;
  }
  return null;
}
const ZONE_OF = Object.fromEntries(ITEMS.map(i => [`${i.x},${i.y}`, i.zone]));
const SIDE_OF = Object.fromEntries(ITEMS.filter(i => i.side).map(i => [`${i.x},${i.y}`, i.side]));
const verb = id => (I[id].plural ? 'נמצאים' : 'נמצא');

const N = id => I[id].name;
function clueText(c) {
  const src = SRC[`${c.type}:${c.a}:${c.b}`] || (c.type === 'zone' ? I[c.a].source : '');
  const text = (() => {
    switch (c.type) {
      case 'west': return `${N(c.a)} ${verb(c.a)} ממערב ל${N(c.b)}`;
      case 'east': return `${N(c.a)} ${verb(c.a)} ממזרח ל${N(c.b)}`;
      case 'north': return `${N(c.a)} ${verb(c.a)} מצפון ל${N(c.b)}`;
      case 'south': return `${N(c.a)} ${verb(c.a)} מדרום ל${N(c.b)}`;
      case 'row': return `${N(c.a)} ו${N(c.b)} על אותו קו מזרח-מערב`;
      case 'side': return `${N(c.a)} ${I[c.a].plural ? 'חנו' : 'חנה'} בצד ${c.z} של המשכן`;
      case 'zone': return `${N(c.a)} ${ZONES[c.z].text}`;
    }
  })();
  return src ? { text, source: src } : { text };
}

function candidates(ids) {
  const out = [], axis = id => I[id].axis;
  for (const a of ids) {
    out.push({ type: 'zone', a, z: I[a].zone });
    if (I[a].side) out.push({ type: 'side', a, z: I[a].side });
  }
  for (const a of ids) for (const b of ids) {
    if (a === b) continue;
    const A = I[a], B = I[b];
    const ok = t => { // רק יחסים שיש להם משמעות אמיתית
      const ax = t === 'west' || t === 'east' ? 'x' : 'y';
      if (axis(a) && axis(b)) return axis(a) === axis(b) && axis(a) === ax;
      if (axis(a)) return axis(a) === ax;
      if (axis(b)) return axis(b) === ax;
      return true;
    };
    if (A.x < B.x && ok('west')) out.push({ type: 'west', a, b });
    if (A.x > B.x && ok('east')) out.push({ type: 'east', a, b });
    if (A.y < B.y && ok('north')) out.push({ type: 'north', a, b });
    if (A.y > B.y && ok('south')) out.push({ type: 'south', a, b });
    if (a < b && A.y === B.y && (!axis(a) || axis(a) === 'x') && (!axis(b) || axis(b) === 'x')) out.push({ type: 'row', a, b });
  }
  return out;
}

// כמה שיבוצים (כלי → מקום) מקיימים את הרמזים
export function countSolutions(level, clues = level.clues, limit = 2) {
  const place = {}, used = new Set();
  const by = Object.fromEntries(level.items.map(f => [f, clues.filter(c => c.a === f || c.b === f)]));
  const order = level.items.slice().sort((x, y) => by[y].length - by[x].length);
  let count = 0;
  const go = i => {
    if (count >= limit) return;
    if (i === order.length) { count++; return; }
    const f = order[i];
    for (const s of level.slots) {
      if (used.has(s.id)) continue;
      place[f] = s.id; used.add(s.id);
      if (by[f].every(c => clueStatus(level, place, c) !== false)) go(i + 1);
      used.delete(s.id); delete place[f];
    }
  };
  go(0);
  return count;
}
export function solve(level) { return countSolutions(level) === 1 ? level.solution : null; }

export function generate(seed, difficulty = 'medium') {
  const n = DIFFICULTIES[difficulty].count;
  for (let attempt = 0; attempt < 50; attempt++) {
    const rng = rngFor('mishkan', seed, difficulty, attempt);
    const ids = shuffle(ITEMS.map(i => i.id), rng).slice(0, n);
    const slots = ids.map(i => ({ id: slotId(i), x: I[i].x, y: I[i].y })).sort((a, b) => a.y - b.y || a.x - b.x);
    const solution = Object.fromEntries(ids.map(i => [i, slotId(i)]));
    const level = { game: 'mishkan', seed: String(seed), difficulty, items: shuffle(ids, rng), slots, solution, clues: [] };
    const all = shuffle(candidates(ids), rng);
    if (countSolutions(level, all) !== 1) continue;
    // קל: נשארים רמזי אזור (ישירים). קשה: מנסים להוריד אותם ראשונים
    const direct = c => c.type === 'zone' || c.type === 'side';
    const firstToGo = difficulty === 'easy' ? c => !direct(c) : direct;
    let keep = all;
    for (const c of [...all.filter(firstToGo), ...all.filter(c => !firstToGo(c))]) {
      const without = keep.filter(x => x !== c);
      if (countSolutions(level, without) === 1) keep = without;
    }
    const rank = { zone: 0, side: 0, west: 1, east: 1, north: 2, south: 2, row: 3 };
    level.clues = keep.map(c => ({ ...c, ...clueText(c) })).sort((x, y) => rank[x.type] - rank[y.type]);
    return level;
  }
  throw new Error('לא נוצר שלב עם פתרון יחיד');
}

export function validate(level, place) {
  const missing = level.items.filter(i => !place[i]);
  const broken = level.clues.map((c, i) => [i, clueStatus(level, place, c)]).filter(([, v]) => v === false).map(([i]) => i);
  const wrong = level.items.filter(i => place[i] && place[i] !== level.solution[i]);
  return { ok: !missing.length && !wrong.length, missing, broken, wrongCount: wrong.length };
}
export const item = id => I[id];
export { ZONES };
