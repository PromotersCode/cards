// מעגל השנה: חוקים, solver וגנרטור.
// החודשים מסודרים כמו בתורה, מניסן עד אדר, ומהם חוזרים לניסן. בשנה מעוברת יש חודש נוסף, אדר א׳.
// החודש האמיתי של כל פריט ידוע (data.js), והרמזים נגזרים ממנו, ולכן כולם נכונים.
import { MONTHS, LEAP, EVENTS } from './data.js';
import { rngFor, shuffle } from '../../core/rng.js';

const E = Object.fromEntries(EVENTS.map(e => [e.id, e]));

export const DIFFICULTIES = {
  easy: { label: 'קל', events: 8, leap: 0 },
  medium: { label: 'בינוני', events: 10, leap: 0.3 },
  hard: { label: 'קשה', events: 12, leap: 0.5 },
};

export function ring(leap) {
  const out = [];
  for (const m of MONTHS) {
    if (leap && m.id === LEAP.before) out.push({ id: LEAP.id, month: LEAP.id, name: LEAP.name });
    out.push({ id: m.id, month: m.id, name: leap && m.id === 'adar' ? LEAP.renameAdar : m.name });
  }
  return out;
}
const idx = (level, slot) => level.layers.findIndex(l => l.id === slot);

export function clueStatus(level, place, c) {
  const sa = place[c.a], sb = c.b ? place[c.b] : null;
  if (!sa || (c.b && !sb)) return null;
  const a = idx(level, sa), b = sb ? idx(level, sb) : null, n = level.layers.length;
  switch (c.type) {
    case 'month': return a === c.k;
    case 'half': return c.first ? a < 6 : a >= 6;
    case 'same': return a === b;
    case 'notsame': return a !== b;
    case 'before': return a < b;
    case 'after': return (a - b + n) % n === c.k;
  }
  return null;
}

const N = id => E[id].short;
const FIRST = 'ניסן עד אלול', SECOND = 'תשרי עד אדר';
function clueText(level, c) {
  switch (c.type) {
    case 'month': return `${N(c.a)} חל בחודש ${level.layers[c.k].name}`;
    case 'half': return `${N(c.a)} חל ${c.first ? `בששת החודשים הראשונים (${FIRST})` : `בשישה החודשים האחרונים (${SECOND})`}`;
    case 'same': return `${N(c.a)} ו${N(c.b)} חלים באותו חודש`;
    case 'notsame': return `${N(c.a)} ו${N(c.b)} לא חלים באותו חודש`;
    case 'before': return `${N(c.a)} חל בחודש מוקדם יותר מ${N(c.b)}, כשסופרים מניסן`;
    case 'after': return c.k === 1 ? `${N(c.a)} חל בחודש שמיד אחרי החודש של ${N(c.b)}`
      : `${N(c.a)} חל ${c.k} חודשים אחרי ${N(c.b)} (מסתובבים מאדר חזרה לניסן)`;
  }
}
const DIRECT = new Set(['month', 'half']);

function candidates(level) {
  const out = [], ids = level.finds, n = level.layers.length;
  const at = id => idx(level, level.solution[id]);
  for (const a of ids) {
    out.push({ type: 'month', a, k: at(a) });
    out.push({ type: 'half', a, first: at(a) < 6 });
  }
  for (const a of ids) for (const b of ids) {
    if (a === b) continue;
    if (at(a) < at(b)) out.push({ type: 'before', a, b });
    const d = (at(a) - at(b) + n) % n;
    if (d >= 1 && d <= 4) out.push({ type: 'after', a, b, k: d });
    if (a < b && at(a) === at(b)) out.push({ type: 'same', a, b });
    if (a < b && at(a) !== at(b)) out.push({ type: 'notsame', a, b });
  }
  return out;
}

export function countSolutions(level, clues = level.clues, limit = 2) {
  const place = {}, room = Object.fromEntries(level.layers.map(l => [l.id, l.capacity]));
  const by = Object.fromEntries(level.finds.map(f => [f, clues.filter(c => c.a === f || c.b === f)]));
  const order = level.finds.slice().sort((x, y) => by[y].length - by[x].length);
  let count = 0;
  const go = i => {
    if (count >= limit) return;
    if (i === order.length) { count++; return; }
    const f = order[i];
    for (const l of level.layers) {
      if (!room[l.id]) continue;
      place[f] = l.id; room[l.id]--;
      if (by[f].every(c => clueStatus(level, place, c) !== false)) go(i + 1);
      room[l.id]++; delete place[f];
    }
  };
  go(0);
  return count;
}
export function solve(level) {
  const sols = [], place = {}, room = Object.fromEntries(level.layers.map(l => [l.id, l.capacity]));
  const go = i => {
    if (sols.length >= 10) return;
    if (i === level.finds.length) { sols.push({ ...place }); return; }
    const f = level.finds[i];
    for (const l of level.layers) {
      if (!room[l.id]) continue;
      place[f] = l.id; room[l.id]--;
      if (level.clues.every(c => clueStatus(level, place, c) !== false)) go(i + 1);
      room[l.id]++; delete place[f];
    }
  };
  go(0);
  return sols;
}

export function generate(seed, difficulty = 'medium') {
  const cfg = DIFFICULTIES[difficulty];
  for (let attempt = 0; attempt < 50; attempt++) {
    const rng = rngFor('year', seed, difficulty, attempt);
    const leap = rng() < cfg.leap;
    const pool = EVENTS.filter(e => leap || !e.leapOnly);
    const ids = shuffle(pool.map(e => e.id), rng).slice(0, cfg.events);
    const months = ring(leap);
    const solution = Object.fromEntries(ids.map(id => [id, E[id].month]));
    const layers = months.map(m => ({ ...m, capacity: ids.filter(id => solution[id] === m.id).length }));
    const level = { game: 'year', seed: String(seed), difficulty, leap, layers, finds: shuffle(ids, rng), solution, clues: [] };

    const clues = shuffle(candidates(level), rng);
    if (countSolutions(level, clues) !== 1) continue;
    const firstToGo = difficulty === 'easy' ? c => !DIRECT.has(c.type) : c => DIRECT.has(c.type);
    let keep = clues;
    for (const c of [...clues.filter(firstToGo), ...clues.filter(c => !firstToGo(c))]) {
      const without = keep.filter(x => x !== c);
      if (countSolutions(level, without) === 1) keep = without;
    }
    const rank = { month: 0, half: 1, after: 2, before: 3, same: 4, notsame: 5 };
    level.clues = keep.map(c => ({ ...c, text: clueText(level, c) })).sort((x, y) => rank[x.type] - rank[y.type]);
    return level;
  }
  throw new Error('לא נוצר שלב עם פתרון יחיד');
}

export function validate(level, place) {
  const missing = level.finds.filter(f => !place[f]);
  const broken = level.clues.map((c, i) => [i, clueStatus(level, place, c)]).filter(([, v]) => v === false).map(([i]) => i);
  const wrong = level.finds.filter(f => place[f] && place[f] !== level.solution[f]);
  return { ok: !missing.length && !wrong.length, missing, broken, wrongCount: wrong.length };
}
export const event = id => E[id];
export { MONTHS };
