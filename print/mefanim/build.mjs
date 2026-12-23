// בונה את חפיסת "מפנים מקום" (54 קלפים) ואת דף ההוראות.
// הרצה: node print/mefanim/build.mjs   (צריך Playwright עם Chromium, ו-Python עם pypdf)
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { resolve } from '../omes/logic.mjs';
import { GREATS, STATIONS, COLORS } from './deck.mjs';
import { scene, city, WHEEL } from '../../public/lab/mefanim-art.js';
const { chromium } = createRequire(import.meta.url)('playwright');

const dir = import.meta.dirname;
const font = (family, weight, file) => ['hebrew', 'latin'].map(s => `@font-face{font-family:'${family}${s === 'latin' ? 'L' : ''}';font-weight:${weight};src:url(data:font/woff2;base64,${fs.readFileSync(path.join(dir, `../sheker/assets/${file}-${s}-${weight}-normal.woff2`)).toString('base64')})}`).join('');
const NS = [3, 4, 5, 6];

const css = `${font('Fredoka', 600, 'fredoka')}${font('Rubik', 400, 'rubik')}${font('Rubik', 700, 'rubik')}
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:Rubik,RubikL,sans-serif;color:#2b2118;-webkit-print-color-adjust:exact;print-color-adjust:exact}
h1,h2,.f{font-family:Fredoka,FredokaL,sans-serif;font-weight:600}
.card{position:relative;width:63mm;height:88mm}
.bg{position:absolute;inset:-3.5mm}.in{position:absolute;inset:4mm;display:flex;flex-direction:column;align-items:center}
/* גדול ומשאו: חלון מקומר בצבע השחקן, המשקל בשתי הפינות */
.p .bg{background:var(--c)}
.p .n{position:absolute;top:0;width:9mm;text-align:center;color:#fff;font-size:12pt;line-height:1}.p .n b{display:block;font-size:25pt;line-height:.95}
.p .n i{position:absolute;top:9mm;font:normal 8pt/1 Rubik,sans-serif}.p .n.a i{right:.8mm}.p .n.z i{left:.8mm}
.p .n.a{right:0}.p .n.z{left:0}
.p .win{width:100%;height:58mm;border:1mm solid #f7ecd2;border-radius:27.5mm 27.5mm 1.5mm 1.5mm;overflow:hidden}
.p .win svg{display:block;width:100%;height:100%}
.p .plate{flex:1;width:100%;margin-top:1.5mm;background:#f7ecd2;border-radius:1.5mm;text-align:center;display:flex;flex-direction:column;justify-content:center;padding:0 1mm}
.p .name{font-size:14pt;line-height:1.1}.p .load{font-size:9pt;font-weight:700;color:var(--c);line-height:1.3}.p .src{font-size:7.6pt;line-height:1.2;text-wrap:balance}
/* תחנה */
.l .bg{background:#6d4324}.l .in{background:#f7ecd2;border-radius:2.5mm;overflow:hidden}
.l svg{display:block;width:100%;height:23mm;flex:none}.l h2{font-size:18pt;line-height:1.1;margin-top:1.5mm}.l .cap{font-size:8.5pt;margin-bottom:1mm}
.l .t{flex:1;width:100%;display:grid;grid-template-rows:repeat(4,1fr);gap:1mm;padding:0 2.5mm 2.5mm}
.l .t div{display:flex;align-items:center;justify-content:space-between;background:#ead7ad;border-radius:1.5mm;padding:0 3.5mm;font-size:10.5pt}
.l .t b{font-size:21pt;line-height:1;color:#7a2f2a}
.bk .bg{background:var(--c)}.bk .in{border:.6mm solid var(--k);border-radius:3mm;justify-content:center;gap:5mm;color:var(--k);text-align:center}
.bk .in::before{content:'';position:absolute;inset:1.2mm;border:.25mm solid var(--k);border-radius:2.2mm}
.bk svg{width:34mm;height:34mm}.bk h1{font-size:26pt;line-height:1.05}
`;
const card = (cls, html, style = '') => `<div class="card ${cls}"${style && ` style="${style}"`}><div class="bg"></div><div class="in">${html}</div></div>`;
const num = (cls, v, m) => `<div class="n ${cls}"><b class="f">${v}</b><i>${m}</i></div>`;
const people = COLORS.flatMap(c => GREATS.map(p => card('p', `<div class="win">${scene(p.v)}</div>${num('a', p.v, c.mark)}${num('z', p.v, c.mark)}<div class="plate"><div class="name f">${p.name}</div><div class="load">${p.load}</div><div class="src">${p.src}</div></div>`, `--c:${c.hex}`)));
const lifts = STATIONS.map(l => card('l', `${city(l.land)}<h2>${l.name}</h2><div class="cap">העגלה נושאת עד</div><div class="t">${NS.map(n => `<div><span>${n === 3 ? '2 או 3' : n} שחקנים</span><b class="f">${l[n]}</b></div>`).join('')}</div>`));
const backP = card('bk', `${WHEEL('#e9c46a')}<h1>מפנים<br>מקום</h1>`, '--c:#3a2a1c;--k:#e9c46a'), backL = card('bk', `${WHEEL('#3a2a1c')}<h1>התחנה<br>הבאה</h1>`, '--c:#e3b04b;--k:#3a2a1c');
if (people.length + lifts.length !== 54) throw new Error('החפיסה חייבת להיות 54 קלפים');

// הדוגמאות בהוראות מחושבות מהקוד, כדי שלא תהיה בהן טעות
const who = ['דנה', 'יוסי', 'סבא', 'נועה'];
const example = (cards, limit, title, text, check) => {
  const r = resolve(cards, limit);
  if (!check(r)) throw new Error('הדוגמה לא תואמת לחוקים: ' + title);
  return `<div class="ex"><h3>${title}</h3><p>מותר ${limit}. בפנים ${cards.join(' + ')} = <b>${cards.reduce((a, b) => a + b)}</b>.</p>
  <table>${cards.map((c, i) => `<tr class="${r.out.includes(i) ? 'o' : ''}"><td>${who[i]}</td><td><b>${c}</b></td><td>${r.out.includes(i) ? 'פינה מקום' : r.taker === i ? 'נסע, ולקח את המשא שירד' : 'נסע'}</td><td><b>${r.gain[i]}</b> נק׳</td></tr>`).join('')}</table><p>${text}</p></div>`;
};
const rules = `<!DOCTYPE html><html lang="he" dir="rtl"><head><meta charset="utf-8"><title>מפנים מקום: הוראות המשחק</title><style>${css}
@page{size:A4;margin:0}body{width:210mm;height:296mm;padding:12mm 15mm;font-size:10.6pt;line-height:1.36;overflow:hidden}
header{background:#3a2a1c;color:#f7ecd2;border-radius:4mm;padding:4.5mm 7mm;display:flex;gap:6mm;align-items:center}
header svg{width:19mm;height:19mm}header h1{font-size:36pt;line-height:1;color:#e9c46a;flex:1}header div{text-align:left;font-size:11pt}
h2{font-size:15pt;margin:3.4mm 0 .8mm;color:#7a2f2a}h3{font-size:12pt;margin-bottom:1mm}ol{padding-right:6mm}li{margin-bottom:.8mm}.lead{font-size:13.5pt;margin-top:3.5mm}
.key{background:#f3dfae;border-radius:3mm;padding:3mm 5mm;margin-top:2.5mm;display:grid;gap:1mm}
.exs{display:grid;grid-template-columns:1fr 1fr;gap:5mm}.ex{border:.4mm solid #cdb88a;border-radius:3mm;padding:3mm;font-size:10.2pt}
table{width:100%;border-collapse:collapse;margin:1mm 0}td{border-top:.25mm solid #e4d5b2;padding:.6mm 0}.o td{color:#a03325}
</style></head><body><header>${WHEEL('#e9c46a')}<h1>מפנים מקום</h1><div>2 עד 6 שחקנים<br>מגיל 7, כ-10 דקות<br>54 קלפים</div></header>
<p class="lead">שבעה מגדולי ישראל, עגלה אחת. כשהיא עמוסה מדי, בעל המשא הכבד מפנה מקום, ובעל המשא הקל לוקח את המשא שלו.</p>
<p style="margin-top:1.5mm"><b>המספר בקלף הוא משקל המשא בלבד.</b> הוא לא דירוג של גדולי ישראל.</p>
<h2>הכנה</h2><p>כל שחקן מקבל את 7 הקלפים בצבע שלו, 1 עד 7. מערבבים את 12 קלפי התחנות, ושמים 7 מהם בערימה סגורה. ה-5 האחרים חוזרים לקופסה בלי להסתכל.</p>
<h2>סיבוב</h2><ol><li>הופכים תחנה. המספר ליד כמות השחקנים שלכם הוא המשקל שהעגלה נושאת.</li><li>כל אחד בוחר קלף מהיד ומניח אותו הפוך. סופרים עד שלוש וחושפים ביחד.</li><li>מחברים את כל המספרים. עד המשקל המותר, כולל, כולם נוסעים.</li></ol>
<div class="key"><h2 style="margin:0">יותר מדי? קוראים ״תקענו!״</h2><p><b>המשא הכבד ביותר יורד.</b> אם כמה שווים בראש, כולם יורדים. עדיין כבד? שוב הכבד ביותר יורד, עד שהעגלה זזה.</p><p><b>בעל המשא הקל ביותר שנשאר בעגלה לוקח את כל הקלפים שירדו.</b> אם כמה שווים בתחתית, אף אחד לא לוקח, והקלפים שירדו חוזרים לקופסה.</p></div>
<p style="margin-top:2.5mm">מי שנסע שם את הקלף שלו בערימת הניקוד שלו. מי שלקח מוסיף אליה גם את הקלפים שלקח. קלף ששוחק לא חוזר ליד.</p>
<h2>סוף המשחק</h2><p>אחרי 7 תחנות נגמרות הידיים. מחברים את המספרים בערימת הניקוד, והסכום הגבוה מנצח. בתיקו, מנצח מי שיש לו יותר קלפים בערימה. אם גם זה שווה, חולקים בניצחון.</p>
<h2>שתי דוגמאות לארבעה שחקנים</h2><div class="exs">
${example([7, 5, 2, 4], 12, 'הכבד ירד, הקל הרוויח', 'הגולם ירד ונשארו 11, אז נוסעים. תיק הרופא של סבא היה הקל ביותר, ולכן סבא לקח את הגולם.', r => r.taker === 2 && r.out.length === 1 && r.gain[2] === 9)}
${example([6, 6, 1, 1], 10, 'שווים למעלה, שווים למטה', 'שני עצי החרוב ירדו יחד. שני הקולמוסים שווים, ולכן אף אחד לא לקח אותם.', r => r.taker === null && r.out.length === 2)}</div>
<h2>שני שחקנים</h2><p>מוסיפים שחקן שלישי, ״האורח״: מערבבים את 7 הקלפים של צבע נוסף, ובכל סיבוב חושפים אחד מהם. האורח נוסע, יורד, לוקח וצובר כמו כולם. אם הוא ניצח, שניכם הפסדתם.</p>
<p style="margin-top:3mm;font-size:9pt">הדמויות מצוירות מהדמיון, ולא לפי דיוקן. הגולם מפראג הוא אגדה, שנכתבה מאות שנים אחרי המהר״ל.</p></body></html>`;

const html = (style, body) => `<!DOCTYPE html><html lang="he" dir="rtl"><head><meta charset="utf-8"><title>מפנים מקום: חפיסה להדפסה</title><style>${css}${style}</style></head><body>${body}</body></html>`;
const marks = [0, 1, 2, 3].flatMap(i => [`left:${10.5 + i * 63}mm;top:8mm;width:0;height:7mm`, `left:${10.5 + i * 63}mm;bottom:8mm;width:0;height:7mm`, `top:${16.5 + i * 88}mm;left:3mm;width:6mm;height:0`, `top:${16.5 + i * 88}mm;right:3mm;width:6mm;height:0`]).map(s => `<i class="m" style="${s}"></i>`).join('');
const sheet = list => `<section>${marks}<div class="g">${list.map(c => `<div class="clip">${c}</div>`).join('')}</div></section>`;
// בכל שורה בדף יש סוג אחד בלבד (42 קלפי גדולים = 14 שורות), ולכן הגב מתאים בהיפוך על הצד הארוך
const all = [...people.map(f => [f, backP]), ...lifts.map(f => [f, backL])];
const a4 = html(`@page{size:A4;margin:0}section{position:relative;width:210mm;height:297mm;break-after:page;overflow:hidden}section:last-child{break-after:auto}
  .g{position:absolute;left:10.5mm;top:16.5mm;display:grid;grid-template-columns:repeat(3,63mm)}.clip{width:63mm;height:88mm;overflow:hidden}.m{position:absolute;border-left:.2mm solid #000;border-top:.2mm solid #000}`,
[0, 1, 2, 3, 4, 5].map(i => all.slice(i * 9, i * 9 + 9)).map(s => sheet(s.map(x => x[0])) + sheet(s.map(x => x[1]))).join(''));
const shop = html('@page{size:70mm 95mm;margin:0}section{position:relative;width:70mm;height:95mm;padding:3.5mm;break-after:page;overflow:hidden}section:last-child{break-after:auto}',
  [...people, backP, ...lifts, backL].map(c => `<section>${c}</section>`).join(''));

const browser = await chromium.launch(), page = await browser.newPage();
for (const [name, doc] of [['mefanim-a4', a4], ['mefanim-print-shop', shop], ['mefanim-rules', rules]]) {
  await page.setContent(doc, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  const over = await page.evaluate(() => [...document.querySelectorAll('.in,.name,.load,.src,.plate,.l h2,body')].filter(e => (e !== document.body || !document.querySelector('section')) && (e.scrollHeight > e.clientHeight + 2 || e.scrollWidth > e.clientWidth + 1)).map(e => e.innerText.slice(0, 30)));
  // בדף ההוראות משאירים לפחות 10 מ"מ שוליים למטה, אחרת מדפסת ביתית חותכת
  if (name === 'mefanim-rules' && await page.evaluate(() => document.body.lastElementChild.getBoundingClientRect().bottom) > 287 * 96 / 25.4) over.push('תחתית דף ההוראות');
  if (over.length) throw new Error('תוכן גולש: ' + over.join(' | '));
  await page.pdf({ path: path.join(dir, `${name}.pdf`), preferCSSPageSize: true, printBackground: true });
}
await browser.close();
// חיתוך עמודי בית הדפוס ל-69x94 מדויק, עם קו חיתוך (TrimBox) של 63x88
execFileSync('python3', ['-c', `
import sys, pypdf
from pypdf.generic import RectangleObject as R
w = pypdf.PdfWriter(clone_from=sys.argv[1]); mm = 72 / 25.4
for p in w.pages:
    x, top = 3.5 * mm, float(p.mediabox.height) - 3.5 * mm
    t = (x, top - 88 * mm, x + 63 * mm, top)
    full = R((t[0] - 3 * mm, t[1] - 3 * mm, t[2] + 3 * mm, t[3] + 3 * mm))
    p.mediabox = p.cropbox = p.bleedbox = full; p.trimbox = R(t)
w.write(sys.argv[1])`, path.join(dir, 'mefanim-print-shop.pdf')]);
