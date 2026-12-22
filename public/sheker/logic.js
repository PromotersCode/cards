// מותר לשקר פעם אחת: 16 דמויות, 7 קלפים, 8 דמויות בכל קלף.
// לכל דמות יש "חתימה" של 7 תשובות כן/לא. החתימות הן קוד המינג (7,4), ולכן כל שתי דמויות
// נבדלות ב-3 קלפים לפחות: גם אחרי שקר אחד, רק דמות אחת נמצאת במרחק 0 או 1 מהתשובות.
export const CARDS = 7;
export const PEOPLE = [
  ['חוה', '🌳'], ['נח', '🌈'], ['אברהם', '⛺'], ['רחל', '🐑'],
  ['יוסף', '🧥'], ['משה', '🌊'], ['מרים', '💃'], ['אהרן', '🕎'],
  ['דבורה', '🌴'], ['שמשון', '🦁'], ['רות', '🌾'], ['דוד', '🎵'],
  ['שלמה', '👑'], ['אליהו', '🔥'], ['יונה', '🐋'], ['אסתר', '📜'],
].map(([name, icon]) => ({ name, icon }));

function hamming(m) {
  const [a, b, c, d] = [0, 1, 2, 3].map(i => (m >> i) & 1);
  return [a ^ b ^ d, a ^ c ^ d, a, b ^ c ^ d, b, c, d];
}

export function shuffle(arr, rnd = Math.random) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

// חפיסה חדשה בכל משחק: סדר הדמויות והקלפים מעורבב, ולכן אין מה לזכור ממשחק קודם.
// הופכים ביט אחד בכל החתימות, כדי שלא תהיה דמות שלא מופיעה באף קלף או שמופיעה בכולם. המרחקים לא משתנים.
export function makeDeck(rnd = Math.random) {
  const values = shuffle(PEOPLE.map((_, i) => i), rnd), order = shuffle([...Array(CARDS).keys()], rnd);
  const codes = values.map(m => { const h = hamming(m); h[0] ^= 1; return order.map(i => h[i]); });
  const cards = order.map((_, c) => shuffle(PEOPLE.map((_, p) => p).filter(p => codes[p][c]), rnd));
  return { codes, cards };
}

// הקלפים שבהם התשובה לא מתאימה לדמות
export const mismatches = (deck, person, answers) => deck.codes[person].flatMap((bit, c) => (bit === answers[c] ? [] : [c]));

// answers: מערך של 7 תשובות, 1 = כן, 0 = לא. lie: מספר הקלף שבו שיקרו, או null
export function decode(deck, answers) {
  const person = PEOPLE.findIndex((_, p) => mismatches(deck, p, answers).length <= 1);
  return { person, lie: mismatches(deck, person, answers)[0] ?? null };
}

// ── המצב ההפוך: המחשב בוחר דמות, משקר פעם אחת לכל היותר, והשחקן מפענח ──
export const answersFor = (deck, person, lie = null) => deck.codes[person].map((bit, c) => (c === lie ? 1 - bit : bit));

export function makeRiddle(rnd = Math.random, deck = makeDeck(rnd)) {
  const person = Math.floor(rnd() * PEOPLE.length), n = Math.floor(rnd() * (CARDS + 1));
  const lie = n === CARDS ? null : n;
  return { deck, person, lie, answers: answersFor(deck, person, lie) };
}

// נקודה על הדמות, ועוד שתיים על השקר. בלי הדמות הנכונה אין נקודות, כי אז השקר הוא ניחוש
export const MAX_POINTS = 3;
export const scoreGuess = (riddle, person, lie) => (person !== riddle.person ? 0 : lie === riddle.lie ? MAX_POINTS : 1);

// ── למדו את הקסם: חפיסה קבועה, שאפשר לפענח בראש ──
// המספר של כל דמות הוא מקומה ב-PEOPLE (0 עד 15). מספרי הקלפים כאן הם 1 עד 7, כמו שהשחקן רואה.
// כשאין שקר, בכל קבוצה מספר ה"כן" זוגי. סכום הערכים של הקבוצות האי-זוגיות הוא מספר הקלף שבו שיקרו.
export const GROUPS = [
  { value: 4, cards: [4, 5, 6, 7] },
  { value: 2, cards: [2, 3, 6, 7] },
  { value: 1, cards: [1, 3, 5, 7] },
];
export const WEIGHTS = { 3: 8, 5: 4, 6: 2, 7: 1 };

const magicCodes = PEOPLE.map((_, n) => hamming([0, 1, 2, 3].reduce((m, i) => m | (((n >> (3 - i)) & 1) << i), 0)));
export const MAGIC_DECK = {
  codes: magicCodes,
  cards: [...Array(CARDS).keys()].map(c => PEOPLE.map((_, p) => p).filter(p => magicCodes[p][c])),
};

export const countYes = (answers, cards) => cards.reduce((n, c) => n + answers[c - 1], 0);
export const fixLie = (answers, lie) => answers.map((a, c) => (c === lie ? 1 - a : a));

// בדיוק החישוב שהקוסם עושה בראש
export function magicDecode(answers) {
  const sum = GROUPS.reduce((t, g) => t + (countYes(answers, g.cards) % 2 ? g.value : 0), 0);
  const lie = sum ? sum - 1 : null, fixed = fixLie(answers, lie);
  const person = Object.entries(WEIGHTS).reduce((t, [c, w]) => t + (fixed[c - 1] ? w : 0), 0);
  return { person, lie };
}
