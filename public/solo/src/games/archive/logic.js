// הארכיון של ירושלים: חוקים, solver וגנרטור.
// השכבות מסודרות מלמעלה (חדשה) למטה (ישנה). ה"אמת" היא התקופה האמיתית של כל ממצא,
// ולכן כל רמז נכון: ממצא מתקופה מאוחרת תמיד בשכבה גבוהה יותר.
import { PERIODS, FINDS } from './data.js';
import { rngFor, shuffle } from '../../core/rng.js';

const F = Object.fromEntries(FINDS.map(f => [f.id, f]));
const P = Object.fromEntries(PERIODS.map((p, i) => [p.id, { ...p, order: i }]));

export const DIFFICULTIES = {
  easy: { label: 'קל', layers: 4, finds: 5 },
  medium: { label: 'בינוני', layers: 5, finds: 7 },
  hard: { label: 'קשה', layers: 7, finds: 10 },
};

const idx = (level, layerId) => level.layers.findIndex(l => l.id === layerId);

export function clueStatus(level, place, c) {
  const la = place[c.a], lb = c.b ? place[c.b] : null;
  if (!la || (c.b && !lb)) return null;
  const a = idx(level, la), b = lb ? idx(level, lb) : null, last = level.layers.length - 1;
  switch (c.type) {
    case 'layer': return a === c.k;
    case 'top': return a === 0;
    case 'bottom': return a === last;
    case 'above': return a < b;
    case 'directly': return a === b - 1;
    case 'same': return a === b;
    case 'notsame': return a !== b;
  }
  return null;
}

const S = id => F[id].short;
function clueText(c) {
  switch (c.type) {
    case 'layer': return `${S(c.a)} בשכבה ${c.k + 1} (סופרים מלמעלה)`;
    case 'top': return `${S(c.a)} בשכבה העליונה`;
    case 'bottom': return `${S(c.a)} בשכבה התחתונה`;
    case 'above': return `${S(c.a)} מעל ${S(c.b)}`;
    case 'directly': return `${S(c.a)} בשכבה שמיד מעל ${S(c.b)}`;
    case 'same': return `${S(c.a)} באותה שכבה עם ${S(c.b)}`;
    case 'notsame': return `${S(c.a)} לא באותה שכבה עם ${S(c.b)}`;
  }
}
const DIRECT = new Set(['layer', 'top', 'bottom']);

function candidates(level) {
  const out = [], ids = level.finds, last = level.layers.length - 1;
  const at = id => idx(level, level.solution[id]);
  for (const a of ids) {
    out.push({ type: 'layer', a, k: at(a) });
    if (at(a) === 0) out.push({ type: 'top', a });
    if (at(a) === last) out.push({ type: 'bottom', a });
  }
  for (const a of ids) for (const b of ids) {
    if (a === b) continue;
    if (at(a) < at(b)) out.push({ type: 'above', a, b });
    if (at(a) === at(b) - 1) out.push({ type: 'directly', a, b });
    if (a < b && at(a) === at(b)) out.push({ type: 'same', a, b });
    if (a < b && at(a) !== at(b)) out.push({ type: 'notsame', a, b });
  }
  return out;
}

// כמה שיבוצים שונים (ממצא → שכבה) מקיימים את הרמזים ואת מספר המקומות בכל שכבה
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
    const rng = rngFor('archive', seed, difficulty, attempt);
    // תקופות (שומרים על הסדר), ובכל אחת ממצא אחד או שניים
    const periods = shuffle(PERIODS.map(p => p.id), rng).slice(0, cfg.layers).sort((a, b) => P[a].order - P[b].order);
    const per = Object.fromEntries(periods.map(p => [p, shuffle(FINDS.filter(f => f.period === p).map(f => f.id), rng)]));
    const chosen = periods.map(p => [per[p][0]]);
    let extra = cfg.finds - periods.length;
    for (const i of shuffle(periods.map((_, i) => i), rng)) {
      if (extra <= 0) break;
      if (per[periods[i]][1]) { chosen[i].push(per[periods[i]][1]); extra--; }
    }
    if (extra > 0) continue;
    // שכבה 0 היא העליונה (החדשה ביותר)
    const top = periods.slice().reverse(), groups = chosen.slice().reverse();
    const layers = top.map((p, i) => ({ id: 'L' + i, capacity: groups[i].length, period: p }));
    const solution = {};
    groups.forEach((g, i) => g.forEach(f => { solution[f] = 'L' + i; }));
    const level = { game: 'archive', seed: String(seed), difficulty, layers, finds: shuffle(Object.keys(solution), rng), solution, clues: [] };

    let clues = shuffle(candidates(level), rng);
    if (countSolutions(level, clues) !== 1) continue;
    const firstToGo = difficulty === 'easy' ? c => !DIRECT.has(c.type) : c => DIRECT.has(c.type);
    let keep = clues;
    for (const c of [...clues.filter(firstToGo), ...clues.filter(c => !firstToGo(c))]) {
      const without = keep.filter(x => x !== c);
      if (countSolutions(level, without) === 1) keep = without;
    }
    const rank = { top: 0, bottom: 0, layer: 1, directly: 2, above: 3, same: 4, notsame: 5 };
    level.clues = keep.map(c => ({ ...c, text: clueText(c) })).sort((x, y) => rank[x.type] - rank[y.type]);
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
export const find = id => F[id];
export const period = id => P[id];
