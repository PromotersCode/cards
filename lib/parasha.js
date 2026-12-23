// פרשת השבוע לפי מנהג ארץ ישראל. בנוי על הלוח העברי של Intl, בלי ספריות (נבדק ב-test/parasha-week.test.js).
const ORDER = ['bereshit', 'noach', 'lechlecha', 'vayera', 'chayeisarah', 'toldot', 'vayetze', 'vayishlach', 'vayeshev', 'miketz', 'vayigash', 'vayechi',
  'shemot', 'vaera', 'bo', 'beshalach', 'yitro', 'mishpatim', 'terumah', 'tetzaveh', 'kitisa', 'vayakhel', 'pekudei',
  'vayikra', 'tzav', 'shemini', 'tazria', 'metzora', 'acharei', 'kedoshim', 'emor', 'behar', 'bechukotai',
  'bamidbar', 'naso', 'behaalotcha', 'shelach', 'korach', 'chukat', 'balak', 'pinchas', 'matot', 'masei',
  'devarim', 'vaetchanan', 'ekev', 'reeh', 'shoftim', 'kitetze', 'kitavo', 'nitzavim', 'vayelech', 'haazinu', 'vzothaberacha'];
const DAY = 864e5;
const fmt = new Intl.DateTimeFormat('en-u-ca-hebrew', { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' });
const heb = t => { const p = Object.fromEntries(fmt.formatToParts(t).map(x => [x.type, x.value])); return { d: Number(p.day), m: p.month, y: parseInt(p.year, 10) }; };
const isHoliday = h => (h.m === 'Nisan' && h.d >= 15 && h.d <= 21) || (h.m === 'Sivan' && h.d === 6) || (h.m === 'Tishri' && (h.d === 1 || h.d === 10 || (h.d >= 15 && h.d <= 22)));
const simchatTorah = y => { let t = Date.UTC(y - 3761, 8, 1); for (;; t += DAY) { const h = heb(t); if (h.m === 'Tishri' && h.d === 22 && h.y === y) return t; } };

// מחלק רצף פרשות על מספר שבתות: מחבר זוגות לפי הסדר שב-pairs עד שהמספר מתאים
function fill(list, slots, pairs) {
  const out = list.map(id => [id]);
  for (const [a, b] of pairs) {
    if (out.length <= slots) break;
    const i = out.findIndex(x => x[0] === a);
    if (i >= 0 && out[i + 1] && out[i + 1][0] === b) out.splice(i, 2, [a, b]);
  }
  if (out.length !== slots) throw new Error(`parasha: ${out.length} readings for ${slots} weeks`);
  return out;
}
const cache = new Map();
// כל השבתות משמחת תורה של שנה y ועד שמחת תורה הבאה
function cycle(y) {
  if (cache.has(y)) return cache.get(y);
  const end = simchatTorah(y + 1), sats = [];
  let t = simchatTorah(y) + DAY;
  while (new Date(t).getUTCDay() !== 6) t += DAY;
  for (; t <= end; t += 7 * DAY) sats.push({ t, h: heb(t) });
  const open = sats.filter(s => !isHoliday(s.h)), at = f => { const i = open.findIndex(f); return i < 0 ? open.length : i; };
  const NEXT = ['Iyar', 'Sivan', 'Tamuz', 'Av', 'Elul'];
  const pesach = at(s => s.h.m === 'Nisan' && s.h.d > 21 || NEXT.includes(s.h.m));
  const after9 = at(s => (s.h.m === 'Av' && s.h.d > 9) || s.h.m === 'Elul'), devarim = after9 - 1;
  const tishrei = at(s => s.h.y === y + 1);
  const leap = sats.some(s => s.h.m === 'Adar II');
  const ix = id => ORDER.indexOf(id);
  const firstEnd = leap ? pesach : ix('shemini'); // בשנה פשוטה קוראים צו לפני פסח
  const read = [
    ...fill(ORDER.slice(0, firstEnd), pesach, [['vayakhel', 'pekudei']]),
    ...fill(ORDER.slice(firstEnd, ix('devarim')), devarim - pesach, [...(leap ? [] : [['tazria', 'metzora'], ['acharei', 'kedoshim']]), ['matot', 'masei'], ['behar', 'bechukotai']]),
    ...fill(ORDER.slice(ix('devarim'), ix('haazinu') + 1), open.length - devarim, [['nitzavim', 'vayelech']]),
  ];
  if (tishrei - devarim !== 8) throw new Error('parasha: nitzavim must be the last Shabbat of the year');
  open.forEach((s, i) => { s.ids = read[i]; });
  // בשבוע שהשבת שלו היא חג לומדים את הפרשה הבאה בתור
  sats.forEach((s, i) => { if (!s.ids) { s.holiday = true; s.ids = sats.slice(i).find(x => x.ids)?.ids || ['vzothaberacha']; } });
  cache.set(y, sats);
  return sats;
}
// השבוע מתחיל ביום ראשון בחצות לפי שעון ישראל. id הוא תאריך השבת שלו
function weekOf(now = Date.now()) {
  const [y, m, d] = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jerusalem' }).format(now).split('-').map(Number);
  const t = Date.UTC(y, m - 1, d), sat = t + (6 - new Date(t).getUTCDay()) * DAY, h = heb(sat);
  const s = cycle(h.m === 'Tishri' && h.d <= 22 ? h.y - 1 : h.y).find(x => x.t === sat);
  return { id: new Date(sat).toISOString().slice(0, 10), parashot: s.ids, holiday: !!s.holiday };
}
module.exports = { ORDER, weekOf, cycle };
