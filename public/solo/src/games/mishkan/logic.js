// המשכן: משבצים כלים, משפחות לויים ודגלי מחנות במקומם, לפי פסוקים ורמזי כיוון.
// ה"אמת" היא המיקום שבתורה, ולכן כל רמז נכון. הגנרטור משאיר רק את מה שצריך לפתרון יחיד.
import { ITEMS, ZONES, SIDES } from './data.js';
import { rngFor, shuffle } from '../../core/rng.js';

const I = Object.fromEntries(ITEMS.map(i => [i.id, i]));

export const DIFFICULTIES = {
  easy: { label: 'קל', count: 6 },
  medium: { label: 'בינוני', count: 9 },
  hard: { label: 'קשה', count: 12 },
};

// מקום (slot) → התא האמיתי שלו
const cell = (level, slot) => I[level.slotOwner[slot]];
function test(c, A, B) {
  switch (c.type) {
    case 'verse': case 'at': return A.x === c.x && A.y === c.y;
    case 'zone': return A.zone === c.zone;
    case 'notzone': return A.zone !== c.zone;
    case 'west': return A.x < B.x;
    case 'north': return A.y < B.y;
    case 'adj': return Math.abs(A.x - B.x) + Math.abs(A.y - B.y) === 1;
    // מול: באותה שורה או עמודה, במרחק שווה משני צדי המרכז (4,3)
    case 'facing': return (A.x === B.x && A.y !== B.y && A.y + B.y === 6) || (A.y === B.y && A.x !== B.x && A.x + B.x === 8);
  }
  return null;
}
export function clueStatus(level, place, c) {
  const pa = place[c.a], pb = c.b ? place[c.b] : null;
  if (!pa || (c.b && !pb)) return null;
  return test(c, cell(level, pa), pb ? cell(level, pb) : null);
}

const N = id => I[id].name;
// ל/ב לפני שם שמתחיל בה"א הידיעה: "לשולחן", "בקודש"
const pre = (p, name) => (name.startsWith('ה') ? p + name.slice(1) : p + name);
function clueText(c) {
  switch (c.type) {
    case 'verse': return { text: `"${I[c.a].verse.text}"`, source: I[c.a].verse.source };
    case 'zone': return { text: `${N(c.a)}: ${pre('ב', ZONES[c.zone].name)}` };
    case 'notzone': return { text: `${N(c.a)}: לא ${pre('ב', ZONES[c.zone].name)}` };
    case 'west': return { text: `${N(c.a)} ממערב ${pre('ל', N(c.b))}` };
    case 'north': return { text: `${N(c.a)} מצפון ${pre('ל', N(c.b))}` };
    case 'adj': return { text: `${N(c.a)} צמוד ${pre('ל', N(c.b))}` };
    case 'facing': return { text: `${N(c.a)} ו${N(c.b)} זה מול זה, באותו מרחק משני צדי האמצע` };
  }
}

function candidates(ids) {
  const out = [];
  for (const a of ids) {
    out.push({ type: 'verse', a, x: I[a].x, y: I[a].y });
    out.push({ type: 'zone', a, zone: I[a].zone });
    for (const z in ZONES) if (z !== I[a].zone) out.push({ type: 'notzone', a, zone: z });
    for (const b of ids) {
      if (a === b) continue;
      const A = I[a], B = I[b];
      if (A.x < B.x && A.y === B.y) out.push({ type: 'west', a, b });
      if (A.y < B.y && A.x === B.x) out.push({ type: 'north', a, b });
      if (a < b && test({ type: 'adj' }, A, B)) out.push({ type: 'adj', a, b });
      if (a < b && test({ type: 'facing' }, A, B)) out.push({ type: 'facing', a, b });
    }
  }
  return out;
}

export function countSolutions(level, clues = level.clues, limit = 2) {
  const place = {}, used = new Set(), items = level.items;
  const by = Object.fromEntries(items.map(i => [i, clues.filter(c => c.a === i || c.b === i)]));
  const order = items.slice().sort((x, y) => by[y].length - by[x].length);
  let count = 0;
  const go = k => {
    if (count >= limit) return;
    if (k === order.length) { count++; return; }
    const it = order[k];
    for (const s of level.slots) {
      if (used.has(s)) continue;
      place[it] = s; used.add(s);
      if (by[it].every(c => clueStatus(level, place, c) !== false)) go(k + 1);
      used.delete(s); delete place[it];
    }
  };
  go(0);
  return count;
}
export const solve = level => (countSolutions(level) === 1 ? level.solution : null);

export function generate(seed, difficulty = 'medium') {
  const n = DIFFICULTIES[difficulty].count;
  for (let attempt = 0; attempt < 50; attempt++) {
    const rng = rngFor('mishkan', seed, difficulty, attempt);
    const ids = shuffle(ITEMS.map(i => i.id), rng).slice(0, n);
    const owners = shuffle(ids, rng);
    const slots = owners.map((_, i) => 'k' + i);
    const slotOwner = Object.fromEntries(slots.map((s, i) => [s, owners[i]]));
    const solution = Object.fromEntries(slots.map(s => [slotOwner[s], s]));
    const level = { game: 'mishkan', seed: String(seed), difficulty, items: shuffle(ids, rng), slots, slotOwner, solution, clues: [] };
    const all = shuffle(candidates(ids), rng);
    if (countSolutions(level, all) !== 1) continue;
    // קל: נשארים פסוקים ואזורים. בינוני: פסוקים נשארים אחרונים. קשה: מורידים קודם את הפסוקים
    const direct = c => c.type === 'verse' || c.type === 'zone' || c.type === 'notzone';
    // בינוני: שליש מהפריטים שומרים פסוק, והשאר נפתרים מרמזי כיוון
    const keepVerse = new Set(difficulty === 'medium' ? shuffle(ids, rng).slice(0, Math.ceil(n / 3)) : []);
    const late = c => c.type === 'verse' && keepVerse.has(c.a);
    const first = difficulty === 'easy' ? c => !direct(c) : direct;
    const order = [...all.filter(c => first(c) && !late(c)), ...all.filter(c => !first(c) && !late(c)), ...all.filter(late)];
    let keep = all;
    for (const c of order) {
      const without = keep.filter(x => x !== c);
      if (countSolutions(level, without) === 1) keep = without;
    }
    const rank = { verse: 0, zone: 1, notzone: 2, facing: 3, west: 4, north: 5, adj: 6 };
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
export { ZONES, SIDES };
