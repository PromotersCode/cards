// סימולציה: סוכנים שלומדים ממשחק עצמי, כדי לבדוק שאין אסטרטגיה קבועה שמנצחת.
// הרצה: node print/omes/sim.mjs [מספרי שחקנים, למשל 3,4] [12 עומסים לשחקן, לניסוי]
import { resolve, VALUES } from './logic.mjs';
import * as L from './logic.mjs';
const arg = process.argv[3]?.split(',').map(Number);
const players = (process.argv[2] || '2,3,4,5,6').split(',').map(Number);
const limitsFor = n => (arg ? arg.map(x => Math.round(x * n)) : L.LIFTS.map(l => l[n]));
const K = VALUES.length, pickW = (w, hand) => { let s = 0; for (const c of hand) s += w[c - 1]; let r = Math.random() * s; for (const c of hand) if ((r -= w[c - 1]) <= 0) return c; return hand.at(-1); };
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const softmax = t => { const m = Math.max(...t); return t.map(x => Math.exp(x - m)); };

export function play(bots, lim, st) {
  const n = bots.length, hands = bots.map(() => [...VALUES]), score = Array(n).fill(0), log = bots.map(() => []);
  for (const l of shuffle([...Array(lim.length).keys()]).slice(0, K)) {
    const cards = bots.map((b, i) => b(l, hands[i])), r = lim[l].weigh ? resolve(cards, lim[l].limit, lim[l].weigh) : resolve(cards, lim[l]);
    cards.forEach((c, i) => { log[i].push([l, c, [...hands[i]]]); hands[i].splice(hands[i].indexOf(c), 1); score[i] += r.gain[i]; });
    if (st) { st.rounds++; st.beep += r.out.length > 0; st.out += r.out.length; st.take += r.taker != null; st.perLift[l] += r.out.length > 0;
      cards.forEach((c, i) => { st.used[c - 1]++; st.gain[c - 1] += r.gain[i]; st.ride[c - 1] += r.inside.includes(i); }); }
  }
  return { score, log };
}
// REINFORCE על טבלת מעלית x קלף. opp: יריבים קבועים (לבדיקת ניצול), או null למשחק עצמי
export function train(n, lim, games, opp) {
  const t = Array.from({ length: lim.length }, () => Array(K).fill(0)), avg = t.map(r => r.map(() => 0));
  let p = t.map(softmax), base = 0;
  for (let g = 0; g < games; g++) {
    const me = (l, h) => pickW(p[l], h), bots = Array.from({ length: n }, (_, i) => (i && opp ? opp : me));
    const { score, log } = play(bots, lim), lr = 0.02 * (1 - 0.8 * g / games);
    for (let i = 0; i < (opp ? 1 : n); i++) {
      const best = Math.max(...score), winners = score.filter(s => s === best).length;
      const adv = ((score[i] === best ? 1 / winners : 0) - 1 / n) * 2;
      for (const [l, c, h] of log[i]) { const z = h.reduce((s, x) => s + p[l][x - 1], 0); for (const x of h) t[l][x - 1] += lr * adv * ((x === c) - p[l][x - 1] / z); }
    }
    for (const r of t) for (let k = 0; k < K; k++) r[k] = Math.max(-3.5, Math.min(3.5, r[k] * 0.99998));
    p = t.map(softmax);
    if (g > games / 2) p.forEach((r, l) => { const s = r.reduce((a, b) => a + b); r.forEach((x, k) => (avg[l][k] += x / s)); });
  }
  const f = (l, h) => pickW(avg[l], h); f.table = avg.map(r => { const s = r.reduce((a, b) => a + b); return r.map(x => x / s); });
  return f;
}
export const win = (a, b, n, lim, N = 20000) => { let w = 0; for (let g = 0; g < N; g++) { const s = play([a, ...Array(n - 1).fill(b)], lim).score, m = Math.max(...s); if (s[0] === m) w += 1 / s.filter(x => x === m).length; } return (100 * w / N).toFixed(1) + '%'; };
export const rnd = (l, h) => h[Math.random() * h.length | 0], heavy = (l, h) => Math.max(...h), light = (l, h) => Math.min(...h);

const R = L.LIFTS.length;
if (process.argv[1] === import.meta.filename) for (const n of players) if (n === 2) {
  // שניים: יד שלישית של "השכן" נפתחת באקראי, והעומסים הם של 3 שחקנים
  const lim = limitsFor(3), three = train(3, lim, 150000), ex = [rnd, three].map(b => { let w = 0; for (let g = 0; g < 20000; g++) { const s = play([three, b, rnd], lim).score; w += s[0] > s[1] ? 1 : s[0] === s[1] ? 0.5 : 0; } return (w / 200).toFixed(1) + '%'; });
  let nb = 0; for (let g = 0; g < 20000; g++) { const s = play([three, three, rnd], lim).score; nb += s[2] > s[0] && s[2] > s[1]; }
  console.log(`\n== 2 שחקנים והשכן: מאומן מול אקראי ${ex[0]}, מאומן מול מאומן ${ex[1]}, השכן מנצח ${(nb / 200).toFixed(1)}%`);
} else {
  const lim = limitsFor(n), eq = train(n, lim, 150000), st = { rounds: 0, beep: 0, out: 0, take: 0, perLift: Array(R).fill(0), used: Array(K).fill(0), gain: Array(K).fill(0), ride: Array(K).fill(0) };
  const rank = lim.map((x, i) => [x, i]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  const match = (l, h) => h[Math.min(h.length - 1, Math.round(rank.indexOf(l) / (R - 1) * (h.length - 1)))]; // מעלית גדולה: קלף גדול
  let margin = 0, ties = 0; const N = 20000;
  for (let g = 0; g < N; g++) { const s = play(Array(n).fill(eq), lim, st).score.sort((a, b) => b - a); margin += s[0] - s[1]; ties += s[0] === s[1]; }
  const f = (a, b) => a.map((x, i) => (x / b[i]).toFixed(1)).join(' ');
  console.log(`\n== ${n} שחקנים, עומסים ${lim}, חלק הוגן ${(100 / n).toFixed(1)}%`);
  console.log(`צפצוף ${(100 * st.beep / st.rounds).toFixed(0)}% | יוצאים בסיבוב ${(st.out / st.rounds).toFixed(2)} | יש לוקח ב-${(100 * st.take / st.beep).toFixed(0)}% מהצפצופים | לפי מעלית ${st.perLift.map(x => (100 * x / (N * K / R)).toFixed(0))}`);
  console.log(`שימוש בקלף 1-7 (במשחק): ${st.used.map(x => (x / N / n).toFixed(2)).join(' ')}\nרווח ממוצע לקלף: ${f(st.gain, st.used)}\nנסיעה: ${f(st.ride, st.used)}`);
  console.log(`פער ראשון-שני ${(margin / N).toFixed(1)}, תיקו ${(100 * ties / N).toFixed(0)}%`);
  console.log(`מול שולחן מאומן: אקראי ${win(rnd, eq, n, lim)}, תמיד כבד ${win(heavy, eq, n, lim)}, תמיד קל ${win(light, eq, n, lim)}, מתאים למעלית ${win(match, eq, n, lim)}, מנצל שלמד נגדו ${win(train(n, lim, 80000, eq), eq, n, lim)} | מאומן מול אקראיים ${win(eq, rnd, n, lim)}`);
  console.log(`כשכל השאר קבועים, מי שלמד אותם: מול תמיד כבד ${win(train(n, lim, 40000, heavy), heavy, n, lim)}, מול תמיד קל ${win(train(n, lim, 40000, light), light, n, lim)}, מול מתאים למעלית ${win(train(n, lim, 40000, match), match, n, lim)}`);
  if (process.env.V) eq.table.forEach((r, l) => console.log(lim[l], r.map(x => (100 * x).toFixed(0)).join(' ')));
}
