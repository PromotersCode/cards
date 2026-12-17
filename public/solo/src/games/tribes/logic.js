// שבטי ישראל, מפת הנחלות: חוקים, solver וגנרטור.
// ה"אמת" היא המפה המקראית עצמה, ולכן כל רמז שהגנרטור גוזר הוא עובדה נכונה.
import { TRIBES, REGIONS, BORDERS } from './data.js';
import { rngFor, shuffle } from '../../core/rng.js';

const T = Object.fromEntries(TRIBES.map(t => [t.id, t]));
const border = new Set(BORDERS.flatMap(([a, b]) => [a + '|' + b, b + '|' + a]));
const isBorder = (a, b) => border.has(a + '|' + b);

export const DIFFICULTIES = {
  easy: { label: 'קל', count: 5 },
  medium: { label: 'בינוני', count: 8 },
  hard: { label: 'קשה', count: 12 },
};

// יחסים בין מקומות על המפה. השוליים (20) מבטיחים שהרמז נכון גם במציאות ולא רק במפה המופשטת
const NORTH = 20, WEST = 20, SAME_BAND = 25, FAR = 40;
const rel = {
  north: (p, q) => p.y + NORTH <= q.y,
  west: (p, q) => p.x + WEST <= q.x && Math.abs(p.y - q.y) <= SAME_BAND,
};

// מצב רמז לפי השיבוץ: true / false / null (עוד לא שובצו כל המעורבים)
export function clueStatus(level, place, c) {
  const pa = place[c.a], pb = c.b ? place[c.b] : null;
  if (!pa || (c.b && !pb)) return null;
  const A = T[level.slotOwner[pa]], B = pb ? T[level.slotOwner[pb]] : null;
  switch (c.type) {
    case 'region': return A.region === c.region;
    case 'adj': return isBorder(A.id, B.id);
    case 'notadj': return !isBorder(A.id, B.id);
    case 'north': return rel.north(A, B);
    case 'west': return rel.west(A, B);
  }
  return null;
}

const N = id => T[id].name;
function clueText(c, indirect) {
  switch (c.type) {
    case 'region': {
      const v = T[c.a].regionVerse;
      if (indirect && v) return { text: `${N(c.a)}: "${v.text}"`, source: v.source };
      return { text: `נחלת ${N(c.a)} ב${REGIONS[c.region].name} ${REGIONS[c.region].icon}`, source: v?.source };
    }
    case 'adj': return { text: `${N(c.a)} גובל ב${N(c.b)}` };
    case 'notadj': return { text: `${N(c.a)} אינו גובל ב${N(c.b)}` };
    case 'north': return { text: `${N(c.a)} צפונית ל${N(c.b)}` };
    case 'west': return { text: `${N(c.a)} מערבית ל${N(c.b)}` };
  }
}

// כל הרמזים הנכונים לקבוצת שבטים
function candidates(ids, indirect) {
  const out = [];
  for (const a of ids) {
    if (!indirect || T[a].regionVerse) out.push({ type: 'region', a, region: T[a].region });
  }
  for (const a of ids) for (const b of ids) {
    if (a === b) continue;
    const A = T[a], B = T[b];
    if (a < b && isBorder(a, b)) out.push({ type: 'adj', a, b });
    if (a < b && !isBorder(a, b) && Math.abs(A.y - B.y) >= FAR) out.push({ type: 'notadj', a, b });
    if (rel.north(A, B)) out.push({ type: 'north', a, b });
    if (rel.west(A, B)) out.push({ type: 'west', a, b });
  }
  return out;
}

// כמה פתרונות יש (עוצר ב-limit). שיבוץ חד-חד-ערכי של שבטים למקומות
export function countSolutions(level, clues = level.clues, limit = 2) {
  const tribes = level.tribes, slots = level.slots, place = {}, used = new Set();
  const byTribe = Object.fromEntries(tribes.map(t => [t, clues.filter(c => c.a === t || c.b === t)]));
  // סדר: קודם שבטים עם הכי הרבה רמזים
  const order = tribes.slice().sort((x, y) => byTribe[y].length - byTribe[x].length);
  let count = 0;
  const go = i => {
    if (count >= limit) return;
    if (i === order.length) { count++; return; }
    const t = order[i];
    for (const s of slots) {
      if (used.has(s)) continue;
      place[t] = s; used.add(s);
      if (byTribe[t].every(c => clueStatus(level, place, c) !== false)) go(i + 1);
      used.delete(s); delete place[t];
    }
  };
  go(0);
  return count;
}
export const solve = level => {
  // מחזיר את כל הפתרונות (עד 10), לבדיקה
  const sols = [], tribes = level.tribes, place = {}, used = new Set();
  const go = i => {
    if (sols.length >= 10) return;
    if (i === tribes.length) { sols.push({ ...place }); return; }
    for (const s of level.slots) {
      if (used.has(s)) continue;
      place[tribes[i]] = s; used.add(s);
      if (level.clues.every(c => clueStatus(level, place, c) !== false)) go(i + 1);
      used.delete(s); delete place[tribes[i]];
    }
  };
  go(0);
  return sols;
};

export function generate(seed, difficulty = 'medium') {
  // יש קבוצות שבטים שאין רמז אמיתי שמבחין ביניהן: מגרילים שוב (דטרמיניסטי) עד שיש פתרון יחיד
  for (let attempt = 0; attempt < 50; attempt++) {
    const level = tryGenerate(seed, difficulty, attempt);
    if (level) return level;
  }
  throw new Error('לא נוצר שלב עם פתרון יחיד');
}

function tryGenerate(seed, difficulty, attempt) {
  const rng = rngFor('tribes', seed, difficulty, attempt);
  const n = DIFFICULTIES[difficulty].count;
  const ids = shuffle(TRIBES.map(t => t.id), rng).slice(0, n);
  // מקומות עם מזהה אטום, כדי שהתשובה לא תופיע בקוד העמוד
  const slotIds = shuffle(ids, rng);
  const slots = slotIds.map((_, i) => 's' + i);
  const slotOwner = Object.fromEntries(slots.map((s, i) => [s, slotIds[i]]));
  const solution = Object.fromEntries(slots.map(s => [slotOwner[s], s]));
  const level = { game: 'tribes', seed: String(seed), difficulty, tribes: shuffle(ids, rng), slots, slotOwner, solution, clues: [] };

  const indirect = difficulty === 'hard';
  let clues = shuffle(candidates(ids, indirect), rng);
  if (countSolutions(level, clues) !== 1) {
    // רמזים עקיפים לא מספיקים: מוסיפים גם רמזי אזור ישירים
    clues = shuffle(candidates(ids, false), rng);
    if (countSolutions(level, clues) !== 1) return null;
  }
  // מורידים רמזים אחד-אחד כל עוד הפתרון נשאר יחיד.
  // ברמה קלה מנסים קודם להוריד יחסים (נשארים רמזי אזור), בקשה להפך
  const firstToGo = difficulty === 'easy' ? c => c.type !== 'region' : c => c.type === 'region';
  const tryOrder = [...clues.filter(firstToGo), ...clues.filter(c => !firstToGo(c))];
  let keep = clues.slice();
  for (const c of tryOrder) {
    const without = keep.filter(x => x !== c);
    if (countSolutions(level, without) === 1) keep = without;
  }
  level.clues = keep.map(c => ({ ...c, ...clueText(c, indirect) }));
  // רמזים בסדר נוח לקריאה: אזור, ואז יחסים
  const rank = { region: 0, north: 1, west: 2, adj: 3, notadj: 4 };
  level.clues.sort((x, y) => rank[x.type] - rank[y.type]);
  return level;
}

export function validate(level, place) {
  const missing = level.tribes.filter(t => !place[t]);
  const broken = level.clues.map((c, i) => [i, clueStatus(level, place, c)]).filter(([, v]) => v === false).map(([i]) => i);
  const wrong = level.tribes.filter(t => place[t] && place[t] !== level.solution[t]);
  return { ok: !missing.length && !wrong.length, missing, broken, wrongCount: wrong.length };
}

export const tribe = id => T[id];
export { REGIONS };
