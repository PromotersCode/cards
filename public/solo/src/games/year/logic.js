// מעגל השנה: משבצים כרטיסים (חגים, צומות, חקלאות ואירועים) בחודש שלהם, במעגל של 12 חודשים,
// או 13 בשנה מעוברת. השנה מתחילה בתשרי. בשנה מעוברת יש אדר א׳ ואדר ב׳, והמרחקים בין החודשים משתנים.
import { MONTHS, REGULAR, LEAP, SEASONS, seasonOf, CARDS } from './data.js';
import { rngFor, shuffle } from '../../core/rng.js';

const P = Object.fromEntries(CARDS.map(c => [c.id, c]));

export const DIFFICULTIES = {
  easy: { label: 'קל', count: 6, leap: 0 },
  medium: { label: 'בינוני', count: 8, leap: 0.35 },
  hard: { label: 'קשה', count: 10, leap: 0.5 },
};

// החודש של כרטיס בשנה מסוימת: אדר הופך לאדר ב׳ בשנה מעוברת
export const monthOf = (id, leap) => (P[id].month === 'adar' && leap ? 'adar2' : P[id].month);
const SLOT = m => 'm_' + m;
const monthName = m => MONTHS[m];

const idx = (level, place, id) => (place[id] ? level.slots.indexOf(place[id]) : -1);
const seasonAt = (level, i) => seasonOf(level.months[i]);

function test(c, m) { // m: מקום (אינדקס) של כל כרטיס ברמז
  const [a, b, x] = m;
  switch (c.type) {
    case 'verse': case 'date': return a === c.at;
    case 'season': return c.months.includes(a);
    case 'notseason': return !c.months.includes(a);
    case 'before': return a < b;
    case 'next': return b === a + 1;
    case 'gap': return b - a === c.k;
    case 'same': return c.seasonOfIdx[a] === c.seasonOfIdx[b];
    case 'between': return (b < a && a < x) || (x < a && a < b);
  }
  return null;
}
const ids = c => [c.a, c.b, c.c].filter(Boolean);

export function clueStatus(level, place, c) {
  const I = ids(c);
  if (I.some(i => !place[i])) return null;
  return test(prep(level, c), I.map(i => idx(level, place, i)));
}
// מוסיף לרמז נתונים שהבדיקה צריכה (אינדקסים של חודשים)
function prep(level, c) {
  if (c.type === 'season' || c.type === 'notseason') return { ...c, months: level.months.map((m, i) => (seasonOf(m) === c.s ? i : -1)).filter(i => i >= 0) };
  if (c.type === 'verse' || c.type === 'date') return { ...c, at: level.months.indexOf(monthOf(c.a, level.leap)) };
  if (c.type === 'same') return { ...c, seasonOfIdx: level.months.map(seasonOf) };
  return c;
}

const N = id => P[id].name;
const S = s => `${SEASONS[s].icon} ${SEASONS[s].name}`;
function clueText(c, level) {
  const card = P[c.a];
  switch (c.type) {
    case 'verse': return { text: `${N(c.a)}: "${card.verse.text}"`, source: card.verse.source };
    case 'date': return { text: `${N(c.a)}: ${card.date}${level.leap && card.month === 'adar' ? ' (בשנה מעוברת: באדר ב׳)' : ''}` };
    case 'season': return { text: `${N(c.a)}: ב${S(c.s)}` };
    case 'notseason': return { text: `${N(c.a)}: לא ב${S(c.s)}` };
    case 'before': return { text: `${N(c.a)}: מוקדם יותר בשנה מ${N(c.b)}` };
    case 'next': return { text: `${N(c.b)}: בחודש שמיד אחרי ${N(c.a)}` };
    case 'gap': return { text: `${N(c.b)}: ${c.k} חודשים אחרי ${N(c.a)}` };
    case 'same': return { text: `${N(c.a)} ו${N(c.b)} באותה עונה` };
    case 'between': return { text: `${N(c.a)}: בין ${N(c.b)} ל${N(c.c)}` };
  }
}

function candidates(level, rng) {
  const out = [], { leap } = level;
  const cards = level.items.slice().sort((x, y) => level.months.indexOf(monthOf(x, leap)) - level.months.indexOf(monthOf(y, leap)));
  const at = id => level.months.indexOf(monthOf(id, leap));
  for (const a of cards) {
    const card = P[a], s = seasonOf(monthOf(a, leap));
    if (card.verse && !(leap && card.verse.regularOnly)) out.push({ type: 'verse', a });
    // כרטיס ששמו כבר כולל את החודש (ט״ו בשבט, תשעה באב) לא צריך רמז תאריך
    if (card.date && !Object.values(MONTHS).some(m => card.name.includes(m))) out.push({ type: 'date', a });
    out.push({ type: 'season', a, s });
    const other = shuffle(Object.keys(SEASONS).filter(x => x !== s), rng)[0];
    out.push({ type: 'notseason', a, s: other });
  }
  for (let i = 0; i < cards.length; i++) for (let j = i + 1; j < cards.length; j++) {
    const a = cards[i], b = cards[j], d = at(b) - at(a);
    out.push({ type: 'before', a, b });
    if (d === 1) out.push({ type: 'next', a, b });
    else if (d >= 2 && d <= 6) out.push({ type: 'gap', a, b, k: d });
    if (seasonOf(monthOf(a, leap)) === seasonOf(monthOf(b, leap))) out.push({ type: 'same', a, b });
  }
  for (let i = 0; i < cards.length; i++) for (let j = i + 2; j < cards.length; j++) {
    const m = i + 1 + ((i * 5 + j) % (j - i - 1));
    out.push({ type: 'between', a: cards[m], b: cards[i], c: cards[j] });
  }
  return out;
}

// פותר: לכל כרטיס חודש אחר. קודם מצמצמים לפי רמזים של כרטיס אחד, אחר כך חיפוש עם גיזום
export function countSolutions(level, clues = level.clues, limit = 2) {
  const n = level.months.length, items = level.items;
  const cl = clues.map(c => prep(level, c));
  const unary = cl.filter(c => ids(c).length === 1), multi = cl.filter(c => ids(c).length > 1);
  const dom = Object.fromEntries(items.map(it => [it, [...Array(n).keys()].filter(i => unary.every(c => c.a !== it || test(c, [i])))]));
  if (items.some(it => !dom[it].length)) return 0;
  const by = Object.fromEntries(items.map(it => [it, multi.filter(c => ids(c).includes(it))]));
  const at = {};
  let count = 0;
  // בדיקה קדימה: אחרי כל שיבוץ מסננים את האפשרויות של כל כרטיס שעוד לא שובץ,
  // לפי רמזים שבהם הוא הכרטיס היחיד שחסר, ותמיד בוחרים את הכרטיס עם הכי מעט אפשרויות
  const go = (d, left) => {
    if (count >= limit) return;
    if (!left.length) { count++; return; }
    let best = 0;
    for (let k = 1; k < left.length; k++) if (d[left[k]].length < d[left[best]].length) best = k;
    const it = left[best], rest = left.filter((_, k) => k !== best);
    for (const i of d[it]) {
      at[it] = i;
      const nd = { ...d };
      let ok = true;
      for (const o of rest) {
        const cs = by[o].filter(c => ids(c).every(x => x === o || at[x] !== undefined) && ids(c).includes(it));
        nd[o] = d[o].filter(v => v !== i && cs.every(c => test(c, ids(c).map(x => (x === o ? v : at[x])))));
        if (!nd[o].length) { ok = false; break; }
      }
      if (ok) go(nd, rest);
      delete at[it];
      if (count >= limit) return;
    }
  };
  go(dom, items.slice());
  return count;
}
export const solve = level => (countSolutions(level) === 1 ? level.solution : null);

export function generate(seed, difficulty = 'medium') {
  const D = DIFFICULTIES[difficulty];
  for (let attempt = 0; attempt < 50; attempt++) {
    const rng = rngFor('year', seed, difficulty, attempt);
    const leap = rng() < D.leap;
    const months = leap ? LEAP : REGULAR;
    // חודשים שונים לכרטיסים. בשנה מעוברת תמיד יש כרטיס באדר א׳ או ב׳, כדי שהעיבור ישפיע
    let chosen = shuffle(months, rng).slice(0, D.count);
    if (leap && !chosen.includes('adar1') && !chosen.includes('adar2')) chosen[0] = rng() < 0.5 ? 'adar1' : 'adar2';
    const items = chosen.map(m => {
      const pool = CARDS.filter(c => monthOf(c.id, leap) === m);
      return pool[Math.floor(rng() * pool.length)].id;
    });
    const level = { game: 'year', seed: String(seed), difficulty, leap, months, slots: months.map(SLOT), items: shuffle(items, rng), clues: [] };
    level.solution = Object.fromEntries(items.map(id => [id, SLOT(monthOf(id, leap))]));
    const all = shuffle(candidates(level, rng), rng);
    if (countSolutions(level, all) !== 1) continue;
    // ברמה קלה נשארים התאריכים והעונות; בבינונית יורדים קודם התאריכים, והפסוקים נשארים לסוף;
    // בקשה יורדים גם הפסוקים והעונות, ונשארים בעיקר רמזי יחס
    const tier = difficulty === 'easy'
      ? { date: 3, verse: 2, season: 2 }
      : difficulty === 'medium' ? { date: 0, verse: 3, season: 2, notseason: 1 } : { date: 0, verse: 1, season: 1, notseason: 1 };
    const rankOf = c => tier[c.type] ?? 1;
    const order = all.slice().sort((x, y) => rankOf(x) - rankOf(y));
    let keep = all;
    for (const c of order) {
      const without = keep.filter(x => x !== c);
      if (countSolutions(level, without) === 1) keep = without;
    }
    const rank = { verse: 0, date: 1, season: 2, notseason: 3, next: 4, gap: 5, before: 6, same: 7, between: 8 };
    level.clues = keep.map(c => ({ ...c, ...clueText(c, level) })).sort((x, y) => rank[x.type] - rank[y.type]);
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
export const card = id => P[id];
export { MONTHS, SEASONS, seasonOf, monthName };
