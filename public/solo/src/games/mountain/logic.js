// מסע ההר: חוקים, solver וגנרטור.
// פסי הגובה מסודרים מלמעלה (הגבוה) למטה (הנמוך). ה"אמת" היא הגובה האמיתי של כל מקום,
// ולכן כל רמז נכון: מקום גבוה יותר תמיד בפס גבוה יותר.
import { BANDS, SITES } from './data.js';
import { rngFor, shuffle } from '../../core/rng.js';

const S = Object.fromEntries(SITES.map(s => [s.id, s]));
const B = Object.fromEntries(BANDS.map((b, i) => [b.id, { ...b, order: i }]));

export const DIFFICULTIES = {
  easy: { label: 'קל', bands: 4, sites: 7 },
  medium: { label: 'בינוני', bands: 5, sites: 10 },
  hard: { label: 'קשה', bands: 5, sites: 14 },
};

const idx = (level, bandId) => level.layers.findIndex(l => l.id === bandId);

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

const N = id => S[id].short;
function clueText(c) {
  switch (c.type) {
    case 'layer': return `${N(c.a)} בפס מספר ${c.k + 1} (סופרים מהגבוה לנמוך)`;
    case 'top': return `${N(c.a)} בפס הגבוה ביותר`;
    case 'bottom': return `${N(c.a)} בפס הנמוך ביותר`;
    case 'above': return `${N(c.a)} גבוה יותר מ${N(c.b)}`;
    case 'directly': return `${N(c.a)} בפס שמיד מעל ${N(c.b)}`;
    case 'same': return `${N(c.a)} ו${N(c.b)} באותו פס גובה`;
    case 'notsame': return `${N(c.a)} ו${N(c.b)} לא באותו פס גובה`;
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

// כמה שיבוצים שונים (מקום → פס) מקיימים את הרמזים ואת מספר המקומות בכל פס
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
    const rng = rngFor('mountain', seed, difficulty, attempt);
    // פסי גובה (שומרים על הסדר), ובכל אחד לפחות מקום אחד
    const bands = shuffle(BANDS.map(b => b.id), rng).slice(0, cfg.bands).sort((a, b) => B[a].order - B[b].order);
    const pool = Object.fromEntries(bands.map(b => [b, shuffle(SITES.filter(s => s.band === b).map(s => s.id), rng)]));
    const chosen = bands.map(b => [pool[b].shift()]);
    let extra = cfg.sites - bands.length;
    const spare = shuffle(bands.flatMap((b, i) => pool[b].map(id => [i, id])), rng);
    for (const [i, id] of spare) { if (extra <= 0) break; chosen[i].push(id); extra--; }
    if (extra > 0) continue;
    // פס 0 הוא העליון (הגבוה ביותר)
    const top = bands.slice().reverse(), groups = chosen.slice().reverse();
    const layers = top.map((b, i) => ({ id: 'L' + i, capacity: groups[i].length, band: b }));
    const solution = {};
    groups.forEach((g, i) => g.forEach(f => { solution[f] = 'L' + i; }));
    const level = { game: 'mountain', seed: String(seed), difficulty, layers, finds: shuffle(Object.keys(solution), rng), solution, clues: [] };

    const clues = shuffle(candidates(level), rng);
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
export const site = id => S[id];
export const band = id => B[id];
