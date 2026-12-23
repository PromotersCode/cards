// החפיסה של "מפנים מקום". החוקים והעומסים זהים ל"עומס יתר" (print/omes/logic.mjs), ושם גם סימולציית האיזון.
import { COLORS, LIFTS } from '../omes/logic.mjs';
export { COLORS };
export { GREATS } from '../../public/lab/mefanim-art.js'; // הדמויות והאיורים משותפים עם המשחק אונליין
const CITIES = [['יבנה', 'coast'], ['ציפורי', 'hills'], ['טבריה', 'coast'], ['סורא', 'river'], ['פומבדיתא', 'river'], ['טרואה', 'roofs'], ['קורדובה', 'arches'], ['פוסטאט', 'river'], ['צפת', 'hills'], ['פראג', 'roofs'], ['וילנה', 'roofs'], ['ירושלים', 'walls']];
export const STATIONS = LIFTS.map((l, i) => ({ ...l, name: CITIES[i][0], land: CITIES[i][1] }));
