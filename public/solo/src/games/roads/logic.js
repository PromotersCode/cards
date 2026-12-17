// נתיבי השיירות: חוקים, solver וגנרטור.
// בוחרים כמה ערים סמוכות, ולכל עיר שלוש שכנות קרובות כדרכים אפשריות. אורך הדרך הוא שעות הליכה (מקורב לפי המרחק).
// כללים: (1) כל הערים מחוברות, (2) לכל עיר לפחות שתי דרכים, (3) עלייה תלולה (400 מ' ומעלה)
// אפשרית רק אם יש מקור מים בשתי הערים, (4) העלות הכוללת לא עולה על התקציב.
// התקציב נקבע לפי הרשת הזולה ביותר שקיימת (solver), בתוספת מרווח ברמות הקלות.
import { CITIES } from './data.js';
import { rngFor, shuffle } from '../../core/rng.js';

const C = Object.fromEntries(CITIES.map(c => [c.id, c]));
export const STEEP = 400;

export const DIFFICULTIES = {
  easy: { label: 'קל', cities: 6, slack: 0.3 },
  medium: { label: 'בינוני', cities: 8, slack: 0.12 },
  hard: { label: 'קשה', cities: 10, slack: 0 },
};

export function km(a, b) {
  const R = 6371, rad = d => d * Math.PI / 180;
  const dLat = rad(b.lat - a.lat), dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
// כל 3 ק"מ בקו אווירי ≈ שעת הליכה בדרך (כולל עיקופים)
const hours = d => Math.max(1, Math.round(d / 3));
export const edgeId = (a, b) => (a < b ? `${a}-${b}` : `${b}-${a}`);

function makeEdge(a, b) {
  const A = C[a], B = C[b], rise = Math.abs(A.elev - B.elev);
  const steep = rise >= STEEP, forbidden = steep && !(A.water && B.water);
  const [x, y] = a < b ? [a, b] : [b, a];
  return { id: edgeId(a, b), a: x, b: y, cost: hours(km(A, B)), rise, steep, forbidden };
}

// הרשת הזולה ביותר: מחוברת, לכל עיר לפחות 2 דרכים, מתוך הדרכים המותרות
export function optimum(cityIds, edges) {
  const E = edges.filter(e => !e.forbidden).sort((p, q) => p.cost - q.cost || (p.id < q.id ? -1 : 1));
  const n = cityIds.length, at = Object.fromEntries(cityIds.map((c, i) => [c, i]));
  const avail = Array.from({ length: E.length + 1 }, () => new Array(n).fill(0));
  for (let i = E.length - 1; i >= 0; i--) {
    avail[i] = avail[i + 1].slice();
    avail[i][at[E[i].a]]++; avail[i][at[E[i].b]]++;
  }
  const deg = new Array(n).fill(0), chosen = [];
  let best = Infinity, bestSet = null;
  const connected = () => {
    const p = [...Array(n).keys()], f = x => (p[x] === x ? x : (p[x] = f(p[x])));
    let comps = n;
    for (const e of chosen) { const x = f(at[E[e].a]), y = f(at[E[e].b]); if (x !== y) { p[x] = y; comps--; } }
    return comps === 1;
  };
  // חסם תחתון: כל עיר שחסרות לה דרכים משלימה אותן בדרכים הזולות שנותרו לה
  const lowerBound = i => {
    let lb = 0;
    for (let c = 0; c < n; c++) {
      const need = 2 - deg[c];
      if (need <= 0) continue;
      let got = 0, sum = 0;
      for (let j = i; j < E.length && got < need; j++) if (at[E[j].a] === c || at[E[j].b] === c) { sum += E[j].cost; got++; }
      lb += sum / 2;
    }
    return lb;
  };
  const go = (i, cost) => {
    if (cost >= best) return;
    for (let c = 0; c < n; c++) if (deg[c] + avail[i][c] < 2) return;
    if (cost + lowerBound(i) >= best) return;
    if (deg.every(d => d >= 2) && connected()) { best = cost; bestSet = chosen.slice(); return; }
    if (i === E.length) return;
    const e = E[i], x = at[e.a], y = at[e.b];
    deg[x]++; deg[y]++; chosen.push(i);
    go(i + 1, cost + e.cost);
    deg[x]--; deg[y]--; chosen.pop();
    go(i + 1, cost);
  };
  go(0, 0);
  return bestSet ? { cost: best, edges: bestSet.map(i => E[i].id) } : null;
}

export function generate(seed, difficulty = 'medium') {
  const cfg = DIFFICULTIES[difficulty];
  for (let attempt = 0; attempt < 80; attempt++) {
    const rng = rngFor('roads', seed, difficulty, attempt);
    const start = CITIES[Math.floor(rng() * CITIES.length)];
    const near = CITIES.slice().sort((p, q) => km(start, p) - km(start, q)).slice(0, cfg.cities + 2).slice(1);
    const chosen = [start.id, ...shuffle(near.map(c => c.id), rng).slice(0, cfg.cities - 1)];
    const cityIds = chosen.slice().sort();
    const map = new Map();
    for (const a of cityIds) {
      const nb = cityIds.filter(b => b !== a).sort((p, q) => km(C[a], C[p]) - km(C[a], C[q])).slice(0, 3);
      for (const b of nb) if (!map.has(edgeId(a, b))) map.set(edgeId(a, b), makeEdge(a, b));
    }
    const edges = [...map.values()].sort((p, q) => (p.id < q.id ? -1 : 1));
    if (edges.filter(e => !e.forbidden).length < cityIds.length + 3) continue;
    const opt = optimum(cityIds, edges);
    if (!opt || opt.edges.length < cityIds.length) continue;
    const budget = Math.ceil(opt.cost * (1 + cfg.slack));
    return { game: 'roads', seed: String(seed), difficulty, cities: cityIds, edges, budget, optimum: opt.cost, solution: opt.edges };
  }
  throw new Error('לא נוצר שלב');
}

// built: מערך של מזהי דרכים שנבנו
export function validate(level, built) {
  const E = Object.fromEntries(level.edges.map(e => [e.id, e]));
  const set = built.filter(id => E[id] && !E[id].forbidden);
  const deg = Object.fromEntries(level.cities.map(c => [c, 0]));
  let cost = 0;
  for (const id of set) { deg[E[id].a]++; deg[E[id].b]++; cost += E[id].cost; }
  const lonely = level.cities.filter(c => deg[c] < 2);
  const p = Object.fromEntries(level.cities.map(c => [c, c]));
  const f = x => (p[x] === x ? x : (p[x] = f(p[x])));
  let comps = level.cities.length;
  for (const id of set) { const x = f(E[id].a), y = f(E[id].b); if (x !== y) { p[x] = y; comps--; } }
  const connected = comps === 1, inBudget = cost <= level.budget;
  return { ok: !lonely.length && connected && inBudget, cost, deg, lonely, connected, inBudget };
}
export const city = id => C[id];
