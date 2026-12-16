// יוצר את public/games/klasbit-data.json: חבילת קלאסביט, באותו מבנה של דְלֹאיָדַע.
// הפתגמים כתובים כאן פעם אחת. הקלפים מחולקים אוטומטית (דטרמיניסטי), ומשם הקובץ הוא מקור האמת.
// הרצה: node scripts/make-klasbit.js
const fs = require('fs');
const path = require('path');
const DLA = require('../public/games/dla-data.json');

const IDIOMS = [
  ['אין חדש תחת השמש', 'קהלת א, ט', 'הכול כבר היה פעם'],
  ['הרצחת וגם ירשת', 'מלכים א כא, יט', 'גם עשית עוול וגם נהנית ממנו'],
  ['טוב ציפור אחת ביד משתיים על העץ', 'פתגם עממי', 'עדיף משהו בטוח מהבטחה גדולה'],
  ['סוף מעשה במחשבה תחילה', 'מתוך "לכה דודי"', 'קודם חושבים, ואז עושים'],
  ['איסתרא בלגינא קיש קיש קריא', 'בבא מציעא פה ע"ב', 'מטבע בכד מקשקש: מי שיודע מעט מרעיש הרבה'],
  ['הפוסל במומו פוסל', 'קידושין ע ע"א', 'מי שמוצא פגם באחרים, מגלה את הפגם של עצמו'],
  ['על ראש הגנב בוער הכובע', 'פתגם עממי', 'האשם מסגיר את עצמו'],
  ['אל תסתכל בקנקן אלא במה שיש בו', 'פרקי אבות ד, כ', 'שופטים לפי התוכן ולא לפי המראה'],
  ['יגעת ומצאת תאמין', 'מגילה ו ע"ב', 'מי שמתאמץ, מצליח'],
  ['לא דובים ולא יער', 'לשון חז"ל', 'אין בזה שום דבר אמיתי'],
  ['כחומר ביד היוצר', 'פיוט ליום כיפור', 'נתון לגמרי בידי מישהו אחר'],
  ['אליה וקוץ בה', 'לשון חז"ל', 'דבר טוב שיש בו גם חיסרון'],
  ['מעז יצא מתוק', 'שופטים יד, יד', 'מדבר קשה יצא דבר טוב'],
  ['לשפוך את התינוק עם המים', 'פתגם עממי', 'לזרוק את העיקר יחד עם הטפל'],
  ['אין הנחתום מעיד על עיסתו', 'לשון חז"ל', 'לא סומכים על מי שמשבח את עצמו'],
  ['בור ששתית ממנו אל תזרוק בו אבן', 'בבא קמא צב ע"ב', 'לא פוגעים במי שעזר לך'],
  ['מים שקטים חודרים עמוק', 'פתגם עממי', 'מי ששקט, לא בהכרח רדוד'],
  ['חיים ומוות ביד הלשון', 'משלי יח, כא', 'למילים יש כוח עצום'],
  ['כאבן שאין לה הופכין', 'בבא מציעא כא ע"א', 'דבר שאף אחד לא מתעניין בו'],
  ['בא לברך ויצא מקלל', 'על פי סיפור בלעם', 'רצה לעשות טוב ויצא רע'],
].map(([text, source, meaning], i) => {
  const words = text.split(/\s+/);
  return { id: 'I' + String(i + 1).padStart(2, '0'), text, words, length: words.length, source, meaning };
});

// קלפי הפעולה: אותם 6 מנגנונים כמו בדְלֹאיָדַע, בשמות של פתגמים
const ACTIONS = [
  ['mishloach_manot', 'יד רוחצת יד', 'כל שחקן מעביר קלף אחד לשחקן ששיחק לפניו.', '🤝'],
  ['raashan', 'גלגל חוזר בעולם', 'כל שחקן מניח קלף אחד בערימה הגלויה ומושך קלף חדש מהקופה.', '🎡'],
  ['venahafoch_hu', 'הפוך על הפוך', 'כיוון המשחק מתהפך, או שני שחקנים לבחירתך מחליפים ביניהם את כל היד.', '🔃'],
  ['ad_dela_yada', 'בעל המאה בעל הדעה', 'אתה בוחר איזה קלף ינים השחקן שאחריך בתור הבא שלו.', '👑'],
  ['matanot_laevyonim', 'שלח לחמך', 'אתה נותן קלף לשחקן ששיחק לפניך, ומקבל ממנו קלף בתמורה.', '🍞'],
  ['nadda_shnat_hamelech', 'עין רואה', 'אתה מציץ בקלף אחד מהיד של שחקן אחר.', '👁️'],
].map(([key, title, text, emoji], i) => ({ id: 'A' + String(i + 1).padStart(2, '0'), type: 'action', key, title, text, emoji }));

const N_CARDS = 62, SIDES = ['top', 'right', 'bottom', 'left'];

// כמה פעמים כל מילה מופיעה בפתגמים, ולאילו פתגמים היא שייכת
const mult = new Map(), owners = new Map();
for (const i of IDIOMS) for (const w of i.words) {
  mult.set(w, (mult.get(w) || 0) + 1);
  owners.set(w, new Set([...(owners.get(w) || []), i.id]));
}
// עותקים: כל מילה שמופיעה פעם אחת מקבלת 3 עותקים, כך שלכל פתגם אותו סיכוי.
// מילה משותפת (ביד, על...) מקבלת עוד, והשאר משלים ל-4 צלעות בכל קלף
const slots = N_CARDS * 4, totalOcc = [...mult.values()].reduce((a, b) => a + b, 0);
const copies = new Map([...mult].map(([w, m]) => [w, m === 1 ? 3 : 2 * m]));
let left = slots - [...copies.values()].reduce((a, b) => a + b, 0);
const shared = [...mult].filter(([, m]) => m > 1).sort((a, b) => b[1] - a[1]);
for (let i = 0; left > 0; i = (i + 1) % shared.length, left--) copies.set(shared[i][0], copies.get(shared[i][0]) + 1);
if (left < 0) throw new Error('יותר עותקים ממקומות: הגדילו את N_CARDS');

function rngFrom(seed) { let x = seed >>> 0; return () => { x = (x * 1664525 + 1013904223) >>> 0; return x / 2 ** 32; }; }

// חלוקה חמדנית: בכל קלף 4 מילים שונות, ובלי שתי מילים מאותו פתגם
function deal(seed) {
  const rng = rngFrom(seed), rest = new Map(copies), cards = [];
  for (let c = 0; c < N_CARDS; c++) {
    const card = [], used = new Set();
    for (let s = 0; s < 4; s++) {
      const cand = [...rest].filter(([w, n]) => n > 0 && !card.includes(w) && ![...owners.get(w)].some(o => used.has(o)));
      if (!cand.length) return null;
      // עדיפות למילים עם הכי הרבה עותקים שנשארו, עם קצת אקראיות
      cand.sort((a, b) => b[1] - a[1] + (rng() - 0.5) * 1.5);
      const [w] = cand[0];
      card.push(w); rest.set(w, rest.get(w) - 1); owners.get(w).forEach(o => used.add(o));
    }
    cards.push(card);
  }
  return cards;
}
let cards = null, seed = 1;
for (; seed < 5000 && !cards; seed++) cards = deal(seed);
if (!cards) throw new Error('לא נמצאה חלוקה');

const data = {
  name: 'קלאסביט', edition: 'מהדורת הפתגמים',
  colors: { top: '#2E5E8C', right: '#E08A2E', bottom: '#7B3F8C', left: '#2F8F5B', cream: '#FFF8EC', ink: '#22223B', navy: '#1D3557' },
  // יש כאן יותר מילים שונות מבדְלֹאיָדַע, ולכן ברמה הקשה יד של 6 (בסימולציה: אותו קצב כמו דְלֹאיָדַע)
  levels: { ...DLA.levels, hard: { ...DLA.levels.hard, handSize: 6 } }, lengths: DLA.lengths,
  idioms: IDIOMS,
  wordCards: cards.map((ws, i) => ({ id: 'W' + String(i + 1).padStart(2, '0'), type: 'word', words: Object.fromEntries(SIDES.map((s, j) => [s, ws[j]])) })),
  actionCards: ACTIONS,
};
const out = path.join(__dirname, '../public/games/klasbit-data.json');
fs.writeFileSync(out, JSON.stringify(data, null, 1) + '\n');
console.log(`נכתב ${out}: ${data.wordCards.length} קלפי מילים, ${IDIOMS.length} פתגמים, ${totalOcc} מילים, seed ${seed - 1}`);
console.log('עותקים:', [...copies].map(([w, n]) => `${w}×${n}`).join(' '));
