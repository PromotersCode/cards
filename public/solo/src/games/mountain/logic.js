// מסע ההר: לכל מקום על המפה משבצים את רצועת הגובה שלו. החוק: מים זורמים רק במורד או בגובה שווה,
// ולכן כל נחל על המפה הוא רמז. הכרטיסים הם רצועות גובה, ויש כמה כרטיסים זהים מכל רצועה,
// ולכן הבדיקה והפתרון לפי סוג הכרטיס ולא לפי הכרטיס עצמו.
import { PLACES, STREAMS, BANDS } from './data.js';
import { rngFor, shuffle } from '../../core/rng.js';

const P = Object.fromEntries(PLACES.map(p => [p.id, p]));

export const DIFFICULTIES = {
  easy: { label: 'קל', count: 6 },
  medium: { label: 'בינוני', count: 9 },
  hard: { label: 'קשה', count: 12 },
};

// מקום → רצועה, לפי השיבוץ הנוכחי
function bandsOf(level, place) {
  const out = {};
  for (const [tile, slot] of Object.entries(place)) if (slot) out[slot] = level.tileBand[tile];
  return out;
}
function statusFromBands(c, b) {
  const x = b[c.a], y = c.b ? b[c.b] : undefined;
  if (x === undefined || (c.b && y === undefined)) return null;
  switch (c.type) {
    case 'stream': return x >= y;
    case 'higher': return x > y;
    case 'same': return x === y;
    case 'band': return x === c.band;
    case 'notband': return x !== c.band;
  }
  return null;
}
export const clueStatus = (level, place, c) => statusFromBands(c, bandsOf(level, place));

const N = id => P[id].name;
function clueText(c) {
  switch (c.type) {
    case 'stream': return { text: `${c.name} זורם מ${N(c.a)} אל ${N(c.b)}`, source: c.source };
    case 'higher': return { text: `גובה ${N(c.a)} רב מגובה ${N(c.b)}` };
    case 'same': return { text: `${N(c.a)} ו${N(c.b)} באותה רצועת גובה` };
    case 'band': return { text: c.band === 0 ? `${N(c.a)} מתחת לפני הים` : `${N(c.a)}: ${BANDS[c.band].name} ${BANDS[c.band].icon}` };
    case 'notband': return { text: `${N(c.a)}: לא ${BANDS[c.band].name}` };
  }
}

function candidates(ids) {
  const out = [];
  for (const s of STREAMS) if (ids.includes(s.from) && ids.includes(s.to)) out.push({ type: 'stream', a: s.from, b: s.to, name: s.name, source: s.source });
  for (const a of ids) {
    out.push({ type: 'band', a, band: P[a].band });
    for (const b of BANDS) if (b.id !== P[a].band && Math.abs(b.id - P[a].band) <= 1) out.push({ type: 'notband', a, band: b.id });
    for (const b of ids) {
      if (a === b) continue;
      if (P[a].band > P[b].band) out.push({ type: 'higher', a, b });
      if (a < b && P[a].band === P[b].band) out.push({ type: 'same', a, b });
    }
  }
  return out;
}

// כמה שיבוצים שונים של רצועות (עם מספר הכרטיסים שיש מכל רצועה) מקיימים את הרמזים
export function countSolutions(level, clues = level.clues, limit = 2) {
  const left = {};
  for (const t of level.tiles) left[level.tileBand[t]] = (left[level.tileBand[t]] || 0) + 1;
  const by = Object.fromEntries(level.slots.map(s => [s, clues.filter(c => c.a === s || c.b === s)]));
  const order = level.slots.slice().sort((x, y) => by[y].length - by[x].length);
  const b = {};
  let count = 0;
  const go = i => {
    if (count >= limit) return;
    if (i === order.length) { count++; return; }
    const s = order[i];
    for (const band in left) {
      if (!left[band]) continue;
      b[s] = Number(band); left[band]--;
      if (by[s].every(c => statusFromBands(c, b) !== false)) go(i + 1);
      left[band]++; delete b[s];
    }
  };
  go(0);
  return count;
}
export const solve = level => (countSolutions(level) === 1 ? level.solution : null);

export function generate(seed, difficulty = 'medium') {
  const n = DIFFICULTIES[difficulty].count;
  for (let attempt = 0; attempt < 50; attempt++) {
    const rng = rngFor('mountain', seed, difficulty, attempt);
    // מתחילים מכמה נחלים, כדי שיהיו זרימות על המפה, ומשלימים במקומות אקראיים
    const ids = [];
    for (const s of shuffle(STREAMS, rng)) {
      if (ids.length >= Math.ceil(n * .7)) break;
      for (const p of [s.from, s.to]) if (!ids.includes(p) && ids.length < n) ids.push(p);
    }
    for (const p of shuffle(PLACES.map(p => p.id), rng)) if (ids.length < n && !ids.includes(p)) ids.push(p);
    // כרטיסים: אחד לכל מקום, עם מזהה שלא מסגיר לאן הוא שייך
    const slots = shuffle(ids, rng);
    // מזהה הכרטיס כולל את הרצועה (היא ממילא מצוירת עליו), אבל לא את המקום
    const perm = shuffle(slots, rng);
    const tiles = perm.map((s, i) => `b${P[s].band}_${i}`);
    const tileBand = {}, solution = {};
    tiles.forEach((t, i) => { tileBand[t] = P[perm[i]].band; solution[t] = perm[i]; });
    const level = { game: 'mountain', seed: String(seed), difficulty, slots, tiles: tiles.slice().sort((x, y) => tileBand[x] - tileBand[y]), tileBand, solution, clues: [] };
    const all = shuffle(candidates(ids), rng);
    if (countSolutions(level, all) !== 1) continue;
    // נחלים נשארים אחרונים (הם לב המשחק). ברמה קלה מורידים קודם השוואות, בקשה קודם רמזי גובה ישירים
    const direct = c => c.type === 'band' || c.type === 'notband';
    const firstToGo = difficulty === 'easy' ? c => !direct(c) && c.type !== 'stream' : direct;
    const order = [...all.filter(c => firstToGo(c) && c.type !== 'stream'), ...all.filter(c => !firstToGo(c) && c.type !== 'stream'), ...all.filter(c => c.type === 'stream')];
    let keep = all;
    for (const c of order) {
      const without = keep.filter(x => x !== c);
      if (countSolutions(level, without) === 1) keep = without;
    }
    const rank = { stream: 0, band: 1, notband: 2, higher: 3, same: 4 };
    level.clues = keep.map(c => ({ ...c, ...clueText(c) })).sort((x, y) => rank[x.type] - rank[y.type]);
    level.streams = STREAMS.filter(s => ids.includes(s.from) && ids.includes(s.to));
    return level;
  }
  throw new Error('לא נוצר שלב עם פתרון יחיד');
}

export function validate(level, place) {
  const missing = level.tiles.filter(t => !place[t]);
  const broken = level.clues.map((c, i) => [i, clueStatus(level, place, c)]).filter(([, v]) => v === false).map(([i]) => i);
  const wrong = level.tiles.filter(t => place[t] && level.tileBand[t] !== P[place[t]].band);
  return { ok: !missing.length && !wrong.length, missing, broken, wrongCount: wrong.length };
}

// רמז: מקום ריק או שגוי מקבל כרטיס מהרצועה הנכונה
export function hintMove(level, place, locked) {
  const at = Object.fromEntries(Object.entries(place).map(([t, s]) => [s, t]));
  const okTile = t => place[t] && level.tileBand[t] === P[place[t]].band;
  const target = level.slots.find(s => at[s] && !okTile(at[s]) && !locked.has(at[s])) || level.slots.find(s => !at[s]);
  if (!target) return null;
  const want = P[target].band;
  const tile = level.tiles.find(t => level.tileBand[t] === want && !locked.has(t) && !okTile(t) && !place[t])
    || level.tiles.find(t => level.tileBand[t] === want && !locked.has(t) && !okTile(t));
  return tile ? [tile, target] : null;
}

export const place = id => P[id];
export { BANDS };
