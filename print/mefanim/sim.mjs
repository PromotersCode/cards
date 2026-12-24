// בדיקת האיזון של שתי הרמות ב"בעגלה", עם שחקני מחשב שלומדים ממשחק עצמי.
// הרצה: node print/mefanim/sim.mjs [מספרי שחקנים, למשל 3,4]
import { train, play, win, rnd } from '../omes/sim.mjs';
import { STATIONS, weigher } from './deck.mjs';
const K = 7, S = STATIONS.length, N = 10000, pct = (a, b) => (100 * a / b).toFixed(0);
const heavy = (l, h) => Math.max(...h), light = (l, h) => Math.min(...h);
for (const n of (process.argv[2] || '3,4,5,6').split(',').map(Number)) for (const level of ['רגילה', 'אתגרית']) {
  const lim = STATIONS.map(s => (level === 'רגילה' ? s[n] : { limit: s.hard[n], weigh: weigher(s.hard.from) }));
  const eq = train(n, lim, 60000), zero = k => Array(k).fill(0), st = { rounds: 0, beep: 0, out: 0, take: 0, perLift: zero(S), used: zero(K), gain: zero(K), ride: zero(K) };
  for (let g = 0; g < N; g++) play(Array(n).fill(eq), lim, st);
  const w = (a, b) => win(a, b, n, lim, 8000);
  console.log(`${n} שחקנים, רמה ${level} (חלק הוגן ${pct(1, n)}%): נתקעים ${pct(st.beep, st.rounds)}% | נשאר בעגלה, קלף 1-7: ${st.ride.map((x, i) => pct(x, st.used[i])).join(' ')} | מאומן מול אקראיים ${w(eq, rnd)}`
    + ` | מי שלמד את השולחן, מול תמיד כבד ${w(train(n, lim, 20000, heavy), heavy)}, מול תמיד קל ${w(train(n, lim, 20000, light), light)}`);
}
