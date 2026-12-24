// בודק שמשפט בחידון הארמית הוא באמת בארמית, ולא משפט בעברית מהגמרא.
// מילה נחשבת ארמית אם היא לא מופיעה באף תרגום לעברית שבמאגר, או אם היא ברשימת המילים הארמיות הנפוצות.
const plain = s => String(s).replace(/[\u0591-\u05BD\u05BF-\u05C7]/g, '');
const words = s => plain(s).replace(/[\u05BE\-–—]/g, ' ').split(/\s+/).map(w => w.replace(/[^א-ת׳״]/g, '')).filter(Boolean);
const COMMON = new Set(('קא הוה הוי הוו הות הוא־ האי הך הני הנך הנהו ההוא־ מאי אמאי מאן אי־ איכא ליכא אית לית נמי דלא הכא התם הכי השתא האידנא היכי היכא כי־ תא זיל אתא אתו אתי אזל אזיל נפק יתיב שקל חזי בעי בעא תנא תני גברא ביתא ארעא יומא חמרא מיא מילתא מלתא קרא דינא שמא־ תרי תרתי תלתא חדא רישא סיפא ליה לה־ להו לך־ בהו ביה מיניה מינה עליה־ גבי טפי אלמא פשיטא תיובתא קושיא ' +
  'אמינא אימא תימא נימא לימא שרי בר דידי דידיה עלמא טעמא סבר סברי לאו נהי אטו קמא בתרא אנן אנא אינהו איהו איהי מר').split(' ').filter(w => !w.endsWith('־')));
// שמות ותארים שאינם אומרים דבר על השפה
const NAMES = new Set('רב רבי רבא רבה אביי רבינא רבן מר שמואל יוחנן יהודה חסדא נחמן ששת אשי פפא הונא זירא זביד כהנא גמליאל שמעון מאיר יוסי אליעזר אלעזר עולא רבין דימי ירמיה חייא יוסף יצחק לקיש ריש בר בן בריה'.split(' '));
function makeCheck(questions) {
  const heb = new Map();
  for (const q of questions) for (const w of new Set(q.options.flatMap(words))) heb.set(w, (heb.get(w) || 0) + 1);
  const known = w => (heb.get(w) || 0) >= 2;
  const isHebrew = w => known(w) || known(w.replace(/ין$/, 'ים')) || (/^[ובלמכשה]/.test(w) && w.length > 3 && known(w.slice(1).replace(/ין$/, 'ים')));
  const isName = w => NAMES.has(w) || (/^[דולבכמ]/.test(w) && NAMES.has(w.slice(1)));
  return q => {
    const own = new Set(words(q.options[0]));
    const all = words(q.verse).filter(w => !isName(w));
    const aram = all.filter(w => COMMON.has(w) || COMMON.has(w.replace(/^[וד]/, '')) || (!own.has(w) && !isHebrew(w)));
    return { words: all.length, aramaic: aram, distinct: new Set(aram).size, share: all.length ? aram.length / all.length : 0 };
  };
}
// לפחות שלוש מילים ארמיות שונות, ולפחות חצי מהמשפט (בלי שמות)
const ok = r => r.distinct >= 3 && r.share >= 0.5;
module.exports = { makeCheck, ok, words };
