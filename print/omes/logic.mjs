// חוקי "עומס יתר". משמש את הסימולציה, את הבדיקות ואת בניית הקלפים.
export const VALUES = [1, 2, 3, 4, 5, 6, 7];

// מקבל את הקלף של כל שחקן ואת עומס המעלית, ומחזיר מי יצא, מי נסע ומי לקח.
// weigh: כמה הקלף שוקל בחישוב העומס (לרמה האתגרית של "בעגלה"). הנקודות הן תמיד המספר שעל הקלף
export function resolve(cards, limit, weigh = c => c) {
  let inside = cards.map((_, i) => i);
  const out = [], sum = () => inside.reduce((s, i) => s + weigh(cards[i]), 0);
  while (sum() > limit) {
    const top = Math.max(...inside.map(i => cards[i]));
    out.push(...inside.filter(i => cards[i] === top));
    inside = inside.filter(i => cards[i] !== top);
  }
  const low = Math.min(...inside.map(i => cards[i])), lows = inside.filter(i => cards[i] === low);
  const taker = out.length && lows.length === 1 ? lows[0] : null;
  const gain = cards.map((c, i) => (inside.includes(i) ? c : 0) + (i === taker ? out.reduce((s, j) => s + cards[j], 0) : 0));
  return { inside, out, taker, gain };
}

export const PEOPLE = [
  { v: 1, name: 'החתול מהחצר', icon: 'cat' },
  { v: 2, name: 'הילדה עם הבלון', icon: 'balloon' },
  { v: 3, name: 'שליח הפיצות', icon: 'pizza' },
  { v: 4, name: 'סבתא אחרי השוק', icon: 'shopping-cart' },
  { v: 5, name: 'הכלב של קומה 3', icon: 'dog' },
  { v: 6, name: 'הספה החדשה', icon: 'couch-and-lamp' },
  { v: 7, name: 'הפסנתר', icon: 'musical-keyboard' },
];
export const COLORS = [
  { name: 'אדום', hex: '#c8372d', mark: '●' }, { name: 'כחול', hex: '#1f66b0', mark: '■' },
  { name: 'ירוק', hex: '#2c8a4b', mark: '▲' }, { name: 'סגול', hex: '#7a3fa0', mark: '★' },
  { name: 'כתום', hex: '#e07b12', mark: '♥' }, { name: 'תכלת', hex: '#16929c', mark: '◆' },
];
// העומס המותר לפי מספר השחקנים. נבדק ב-sim.mjs: צפצוף בערך בחצי מהסיבובים
const NAMES = ['הבניין של סבתא', 'הבניין הישן', 'מרפאת השיניים', 'המשרדים', 'מעלית שבת', 'החניון', 'המלון', 'הקניון', 'בית החולים', 'תחנת הרכבת', 'מעלית המשא', 'גורד השחקים'];
const PER = [2, 2.3, 2.6, 3, 3.3, 3.6, 4, 4.3, 4.6, 5, 5.5, 6];
export const LIFTS = PER.map((x, i) => ({ name: NAMES[i], ...Object.fromEntries([3, 4, 5, 6].map(n => [n, Math.round(x * n)])) }));
