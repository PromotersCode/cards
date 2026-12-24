// החפיסה של "בעגלה": 42 קלפי גדולים ו-18 תחנות, ובכל תחנה שתי רמות.
// 12 התחנות הראשונות ברמה הרגילה זהות ל"עומס יתר" (print/omes/logic.mjs) ולמשחק אונליין. האיזון של שתי הרמות נבדק ב-sim.mjs.
import { COLORS, LIFTS } from '../omes/logic.mjs';
export { COLORS };
export { GREATS } from '../../public/lab/mefanim-art.js'; // הדמויות והאיורים משותפים עם המשחק אונליין
const CITIES = [['יבנה', 'coast'], ['ציפורי', 'hills'], ['טבריה', 'coast'], ['סורא', 'river'], ['פומבדיתא', 'river'], ['טרואה', 'roofs'], ['קורדובה', 'arches'], ['פוסטאט', 'river'], ['צפת', 'hills'], ['פראג', 'roofs'], ['וילנה', 'roofs'], ['ירושלים', 'walls'],
  ['אושא', 'hills'], ['קיסריה', 'coast'], ['נהרדעא', 'river'], ['וורמייזא', 'roofs'], ['קירואן', 'arches'], ['חברון', 'hills']];
const NS = [3, 4, 5, 6], byPlayers = per => Object.fromEntries(NS.map(n => [n, Math.round(per * n)]));
// העומס הממוצע לשחקן: 12 כמו ב-LIFTS, ו-6 התחנות הנוספות בערכי ביניים
const PER = [2, 2.3, 2.6, 3, 3.3, 3.6, 4, 4.3, 4.6, 5, 5.5, 6, 2.5, 2.8, 3.2, 3.8, 4.8, 5.8];
// הרמה האתגרית: הקלפים מהמספר הזה ומעלה שוקלים כפול בחישוב העומס. הנקודות לא משתנות
const HEAVY = [{ from: 7, text: '7 שוקל כפול' }, { from: 6, text: '6 ו-7 שוקלים כפול' }, { from: 5, text: '5, 6 ו-7 שוקלים כפול' }];
export const weigher = from => c => (c >= from ? 2 * c : c);
export const STATIONS = CITIES.map(([name, land], i) => ({ ...(LIFTS[i] || byPlayers(PER[i])), name, land, hard: { ...byPlayers(PER[i] * 1.2), ...HEAVY[i % 3] } }));
