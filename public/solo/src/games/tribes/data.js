// שבטי ישראל, מפת הנחלות: הנתונים. כל עובדה עם מקור.
// 12 נחלות: לשבט לוי לא הייתה נחלה ("לשבט הלוי לא נתן נחלה", יהושע יג, יד),
// ויוסף מיוצג בשני שבטים, אפרים ומנשה. דן: הנחלה המקורית בשפלה (לפני שעבר צפונה).
// התוכן ממתין לבדיקת איש תוכן לפני פרסום רחב.

export const REGIONS = {
  coast: { name: 'חוף', icon: '🌊' },
  valley: { name: 'עמק', icon: '🌾' },
  hills: { name: 'הר', icon: '⛰️' },
  lowland: { name: 'שפלה', icon: '🌿' },
  negev: { name: 'נגב', icon: '🏜️' },
  transjordan: { name: 'עבר הירדן', icon: '🌄' },
};

// x: מערב (0) → מזרח (100). y: צפון (0) → דרום (160). מיקום מקורב על מפה מופשטת.
export const TRIBES = [
  { id: 'asher', name: 'אשר', region: 'coast', x: 22, y: 14, symbol: '🫒', symbolName: 'שמן',
    regionVerse: { text: 'אשר ישב לחוף ימים', source: 'שופטים ה, יז' },
    symbolVerse: { text: 'וטובל בשמן רגלו', source: 'דברים לג, כד' },
    fact: { text: '"מאשר שמנה לחמו" – נחלת אשר נודעה בשמן ובלחם.', source: 'בראשית מט, כ' } },
  { id: 'naftali', name: 'נפתלי', region: 'hills', x: 52, y: 12, symbol: '🦌', symbolName: 'אילה',
    symbolVerse: { text: 'נפתלי אילה שלחה', source: 'בראשית מט, כא' },
    fact: { text: '"ים ודרום ירשה" – לפי רש"י, ים כנרת היה בחלקו של נפתלי.', source: 'דברים לג, כג' } },
  { id: 'zevulun', name: 'זבולון', region: 'coast', x: 30, y: 31, symbol: '⛵', symbolName: 'אוניה',
    regionVerse: { text: 'זבולן לחוף ימים ישכן', source: 'בראשית מט, יג' },
    symbolVerse: { text: 'והוא לחוף אניות', source: 'בראשית מט, יג' },
    fact: { text: '"שמח זבולן בצאתך ויששכר באהליך" – לפי המסורת, זבולון עסק במסחר ופרנס את יששכר שלמד תורה (רש"י).', source: 'דברים לג, יח' } },
  { id: 'yissachar', name: 'יששכר', region: 'valley', x: 52, y: 37, symbol: '🫏', symbolName: 'חמור',
    regionVerse: { text: 'ויהי גבולם יזרעאלה והכסולות ושונם', source: 'יהושע יט, יח' },
    symbolVerse: { text: 'יששכר חמר גרם רבץ בין המשפתים', source: 'בראשית מט, יד' },
    fact: { text: 'בני יששכר תוארו כ"יודעי בינה לעתים לדעת מה יעשה ישראל".', source: 'דברי הימים א יב' } },
  { id: 'menashe', name: 'מנשה', region: 'hills', x: 33, y: 53, symbol: '🦬', symbolName: 'ראם',
    symbolVerse: { text: 'וקרני ראם קרניו... והם אלפי מנשה', source: 'דברים לג, יז' },
    fact: { text: 'חצי שבט מנשה קיבל נחלה גם בעבר הירדן, בבשן ובגלעד. על המפה מוצג החלק המערבי.', source: 'במדבר לב, לג; יהושע יג, כט-לא' } },
  { id: 'efraim', name: 'אפרים', region: 'hills', x: 40, y: 71, symbol: '🐂', symbolName: 'שור',
    symbolVerse: { text: 'בכור שורו הדר לו... והם רבבות אפרים', source: 'דברים לג, יז' },
    fact: { text: 'יהושע בן נון היה משבט אפרים, ונקבר בנחלתו בתמנת סרח אשר בהר אפרים.', source: 'במדבר יג, ח; יהושע כד, ל' } },
  { id: 'dan', name: 'דן', region: 'lowland', x: 18, y: 83, symbol: '🐍', symbolName: 'נחש',
    regionVerse: { text: 'צרעה ואשתאול ועיר שמש', source: 'יהושע יט, מא' },
    symbolVerse: { text: 'יהי דן נחש עלי דרך', source: 'בראשית מט, יז' },
    fact: { text: 'שבט דן לא הצליח להחזיק בנחלתו בשפלה, עלה צפונה, כבש את ליש וקרא לה דן.', source: 'שופטים יח, כט' } },
  { id: 'binyamin', name: 'בנימין', region: 'hills', x: 47, y: 85, symbol: '🐺', symbolName: 'זאב',
    symbolVerse: { text: 'בנימין זאב יטרף', source: 'בראשית מט, כז' },
    fact: { text: 'ירושלים ("היבוסי היא ירושלם") נמנתה בערי בנימין, על הגבול עם יהודה.', source: 'יהושע יח, כח' } },
  { id: 'yehuda', name: 'יהודה', region: 'hills', x: 40, y: 106, symbol: '🦁', symbolName: 'אריה',
    symbolVerse: { text: 'גור אריה יהודה', source: 'בראשית מט, ט' },
    fact: { text: 'חברון ("קרית ארבע היא חברון") נמנתה בערי יהודה בהר.', source: 'יהושע טו, נד' } },
  { id: 'shimon', name: 'שמעון', region: 'negev', x: 34, y: 132, symbol: '⚔️', symbolName: 'חרב',
    regionVerse: { text: 'ויהי להם בנחלתם באר שבע ושבע ומולדה', source: 'יהושע יט, ב' },
    symbolVerse: { text: 'שמעון ולוי אחים כלי חמס מכרתיהם', source: 'בראשית מט, ה' },
    fact: { text: 'נחלת שמעון הייתה בתוך נחלת בני יהודה.', source: 'יהושע יט, א' } },
  { id: 'gad', name: 'גד', region: 'transjordan', x: 82, y: 64, symbol: '🛡️', symbolName: 'גדוד',
    regionVerse: { text: 'ויהי להם הגבול יעזר וכל ערי הגלעד', source: 'יהושע יג, כה' },
    symbolVerse: { text: 'גד גדוד יגודנו', source: 'בראשית מט, יט' },
    fact: { text: 'בני גד ובני ראובן ביקשו לשבת בעבר הירדן כי "מקנה רב היה להם", והבטיחו לעבור חלוצים לפני אחיהם.', source: 'במדבר לב, א; לב, יז' } },
  { id: 'reuven', name: 'ראובן', region: 'transjordan', x: 82, y: 102, symbol: '💧', symbolName: 'מים',
    regionVerse: { text: 'מערוער אשר על שפת נחל ארנון', source: 'יהושע יג, טז' },
    symbolVerse: { text: 'פחז כמים אל תותר', source: 'בראשית מט, ד' },
    fact: { text: 'ראובן היה בכור יעקב, ובשבטו נמנה ראשון במפקד במדבר.', source: 'במדבר א, כ' } },
];

// גבולות משותפים בין נחלות (לפי תיאורי הגבולות בספר יהושע, בקירוב)
export const BORDERS = [
  ['asher', 'naftali'], ['asher', 'zevulun'], ['asher', 'menashe'],
  ['naftali', 'zevulun'], ['naftali', 'yissachar'],
  ['zevulun', 'yissachar'],
  ['yissachar', 'menashe'],
  ['menashe', 'efraim'],
  ['efraim', 'binyamin'], ['efraim', 'dan'],
  ['binyamin', 'dan'], ['binyamin', 'yehuda'],
  ['dan', 'yehuda'],
  ['yehuda', 'shimon'],
  ['reuven', 'gad'],
];
export const BORDER_SOURCES = 'יהושע טו–יט; יהושע יז, י ("ובאשר יפגעון מצפון וביששכר ממזרח")';
