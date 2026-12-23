// בונה את חפיסת "עומס יתר" (54 קלפים) ואת דף ההוראות.
// הרצה: node print/omes/build.mjs   (צריך Playwright עם Chromium, ו-Python עם pypdf)
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { PEOPLE, COLORS, LIFTS, resolve } from './logic.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');

const dir = import.meta.dirname, icons = JSON.parse(fs.readFileSync(path.join(dir, 'assets/icons.json'), 'utf8'));
const img = e => `<img alt="" src="data:image/svg+xml;base64,${Buffer.from(icons[e]).toString('base64')}">`;
const font = (family, weight, file) => ['hebrew', 'latin'].map(s => `@font-face{font-family:'${family}${s === 'latin' ? 'L' : ''}';font-weight:${weight};src:url(data:font/woff2;base64,${fs.readFileSync(path.join(dir, `../sheker/assets/${file}-${s}-${weight}-normal.woff2`)).toString('base64')})}`).join('');
const NS = [3, 4, 5, 6];

const css = `${font('Fredoka', 600, 'fredoka')}${font('Rubik', 400, 'rubik')}${font('Rubik', 700, 'rubik')}
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:Rubik,RubikL,sans-serif;color:#22262b;-webkit-print-color-adjust:exact;print-color-adjust:exact}
h1,h2,.f{font-family:Fredoka,FredokaL,sans-serif;font-weight:600}
.card{position:relative;width:63mm;height:88mm}
.bg{position:absolute;inset:-3.5mm}.in{position:absolute;inset:4mm;display:flex;flex-direction:column;align-items:center}
/* דייר: תא מעלית בצבע השחקן, עם צג מעל הדלת */
.p .bg{background:var(--c)}
.p .led{width:100%;height:18mm;display:flex;align-items:center;justify-content:space-between;padding:0 1mm;color:#fff}
.p .led b{width:22mm;height:16.5mm;border-radius:2.5mm;background:#191c20;color:#ffc23d;font-size:40pt;line-height:16.5mm;text-align:center}
.p .led i{font:normal 12pt/1 Rubik,sans-serif;width:12mm;text-align:center}
.p .led span{display:block;font-size:21pt;line-height:1.05}
.p .cab{flex:1;width:100%;border-radius:2.5mm;overflow:hidden;background:#e6e9ec;position:relative;display:flex;align-items:center;justify-content:center;padding-bottom:9mm}
.p .cab::before{content:'';position:absolute;inset:0 0 13mm;background:linear-gradient(90deg,#d3d8dd 0 .4mm,transparent 0) 0 0/11mm 100%,#eef0f2}
.p .cab::after{content:'';position:absolute;left:0;right:0;bottom:0;height:13mm;background:#aeb6be}
.p .cab img{position:relative;z-index:1;width:35mm;height:35mm;object-fit:contain}
.p .name{position:absolute;z-index:2;bottom:2.6mm;left:0;right:0;text-align:center;font-size:14.5pt;line-height:1.1}
/* מעלית */
.l .bg{background:#ffc23d}.l .in{background:#191c20;border-radius:3mm;color:#fff;padding:3mm}
.l h2{font-size:16pt;line-height:1.15;color:#ffc23d}.l .cap{font-size:9.5pt;margin:.5mm 0 2mm}
.l .t{flex:1;width:100%;display:grid;grid-template-rows:repeat(4,1fr);gap:1.4mm}
.l .t div{display:flex;align-items:center;justify-content:space-between;background:#2c3138;border-radius:2mm;padding:0 4mm;font-size:11pt}
.l .t b{font-size:27pt;line-height:1;color:#ffc23d}
/* גב דיירים: דלתות סגורות. גב מעליות: צהוב */
.bp .bg{background:#30363d}.bp .in{inset:4mm;background:linear-gradient(90deg,#aab2ba,#cfd5da 48.8%,#30363d 48.8% 51.2%,#cfd5da 51.2%,#aab2ba);border-radius:2.5mm;justify-content:center}
.bp h1{background:#191c20;color:#ffc23d;border-radius:2.5mm;font-size:25pt;line-height:1.1;padding:3mm 6mm;text-align:center}
.bl .bg{background:#ffc23d}.bl .in{border:.8mm solid #191c20;border-radius:3mm;justify-content:center;gap:4mm}
.bl .ar{display:flex;gap:5mm}.bl .ar i{width:0;height:0;border:7mm solid transparent;border-bottom:12mm solid #191c20;border-top:0}.bl .ar i+i{border-top:12mm solid #191c20;border-bottom:0}
.bl h1{font-size:28pt;line-height:1}
`;
const card = (cls, html, c = '') => `<div class="card ${cls}"${c && ` style="--c:${c}"`}><div class="bg"></div><div class="in">${html}</div></div>`;
const people = COLORS.flatMap(c => PEOPLE.map(p => card('p', `<div class="led"><i><span class="f">${p.v}</span>${c.mark}</i><b class="f">${p.v}</b><i><span class="f">${p.v}</span>${c.mark}</i></div><div class="cab">${img(p.icon)}<div class="name f">${p.name}</div></div>`, c.hex)));
const lifts = LIFTS.map(l => card('l', `<h2>${l.name}</h2><div class="cap">עומס מותר</div><div class="t">${NS.map(n => `<div><span>${n === 3 ? '2 או 3' : n} שחקנים</span><b class="f">${l[n]}</b></div>`).join('')}</div>`));
const backP = card('bp', '<h1>עומס<br>יתר</h1>'), backL = card('bl', '<div class="ar"><i></i><i></i></div><h1>מעלית</h1>');
if (people.length + lifts.length !== 54) throw new Error('החפיסה חייבת להיות 54 קלפים');

// הדוגמאות בהוראות מחושבות מהקוד, כדי שלא תהיה בהן טעות
const who = ['דנה', 'יוסי', 'סבא', 'נועה'];
const example = (cards, limit, title, text, check) => {
  const r = resolve(cards, limit);
  if (!check(r)) throw new Error('הדוגמה לא תואמת לחוקים: ' + title);
  return `<div class="ex"><h3>${title}</h3><p>מותר ${limit}. בפנים ${cards.join(' + ')} = <b>${cards.reduce((a, b) => a + b)}</b>.</p>
  <table>${cards.map((c, i) => `<tr class="${r.out.includes(i) ? 'o' : ''}"><td>${who[i]}</td><td><b>${c}</b></td><td>${r.out.includes(i) ? 'יצא' : r.taker === i ? `נסע, ולקח את מי שיצא` : 'נסע'}</td><td><b>${r.gain[i]}</b> נק׳</td></tr>`).join('')}</table><p>${text}</p></div>`;
};
const rules = `<!DOCTYPE html><html lang="he" dir="rtl"><head><meta charset="utf-8"><title>עומס יתר: הוראות המשחק</title><style>${css}
@page{size:A4;margin:0}body{width:210mm;height:296mm;padding:12mm 15mm;font-size:10.8pt;line-height:1.38;overflow:hidden}
header{background:#191c20;color:#fff;border-radius:4mm;padding:5mm 7mm;display:flex;justify-content:space-between;align-items:center}
header h1{font-size:36pt;line-height:1;color:#ffc23d}header div{text-align:left;font-size:11pt}
h2{font-size:15pt;margin:3.6mm 0 .8mm}h3{font-size:12pt;margin-bottom:1mm}ol,ul{padding-right:6mm}li{margin-bottom:1mm}.lead{font-size:14pt;margin-top:4.5mm}
.key{background:#ffc23d;border-radius:3mm;padding:3.5mm 5mm;margin-top:3mm;display:grid;gap:1mm}
.exs{display:grid;grid-template-columns:1fr 1fr;gap:5mm}.ex{border:.4mm solid #aeb6be;border-radius:3mm;padding:3.5mm;font-size:10.5pt}
table{width:100%;border-collapse:collapse;margin:1.5mm 0}td{border-top:.25mm solid #d3d8dd;padding:.8mm 0}.o td{color:#b3261e}
</style></head><body><header><h1>עומס יתר</h1><div>2 עד 6 שחקנים<br>מגיל 7, כ-10 דקות<br>54 קלפים</div></header>
<p class="lead">כולם נדחסים לאותה מעלית. אם היא מצפצפת, הכבד ביותר יוצא, והקל ביותר לוקח אותו.</p>
<h2>הכנה</h2><p>כל שחקן מקבל את 7 הדיירים בצבע שלו, 1 עד 7. מערבבים את 12 קלפי המעלית, ושמים 7 מהם בערימה סגורה. ה-5 האחרים חוזרים לקופסה בלי להסתכל.</p>
<h2>סיבוב</h2><ol><li>הופכים מעלית. המספר ליד כמות השחקנים שלכם הוא העומס המותר.</li><li>כל אחד בוחר דייר מהיד ומניח אותו הפוך. סופרים עד שלוש וחושפים ביחד.</li><li>מחברים את כל המספרים. עד העומס המותר, כולל, כולם נוסעים.</li></ol>
<div class="key"><h2 style="margin:0">יותר מדי? צועקים ״ביפ!״</h2><p><b>הכבד ביותר יוצא.</b> אם כמה שווים בראש, כולם יוצאים. עדיין עמוס? שוב הכבד ביותר יוצא, עד שהמעלית מתרוממת.</p><p><b>הקל ביותר שנשאר בפנים לוקח את כל מי שיצא.</b> אם כמה שווים בתחתית, אף אחד לא לוקח, והקלפים שיצאו חוזרים לקופסה.</p></div>
<p style="margin-top:3mm">מי שנסע שם את הקלף שלו בערימת הניקוד שלו. מי שלקח מוסיף אליה גם את הקלפים שלקח. קלף ששוחק לא חוזר ליד.</p>
<h2>סוף המשחק</h2><p>אחרי 7 מעליות נגמרות הידיים. מחברים את המספרים בערימת הניקוד, והסכום הגבוה מנצח. בתיקו, מנצח מי שיש לו יותר קלפים בערימה. אם גם זה שווה, חולקים בניצחון.</p>
<h2>שתי דוגמאות לארבעה שחקנים</h2><div class="exs">
${example([7, 5, 2, 4], 12, 'הכבד יצא, הקל הרוויח', 'הפסנתר יצא ונשארו 11, אז נוסעים. סבא היה הקל ביותר, ולקח את הפסנתר.', r => r.taker === 2 && r.out.length === 1 && r.gain[2] === 9)}
${example([6, 6, 1, 1], 10, 'שווים למעלה, שווים למטה', 'שתי הספות יצאו יחד. שני החתולים שווים, ולכן אף אחד לא לקח אותן.', r => r.taker === null && r.out.length === 2)}</div>
<h2>שני שחקנים</h2><p>מוסיפים שחקן שלישי, ״השכן״: מערבבים את 7 הקלפים של צבע נוסף, ובכל סיבוב חושפים אחד מהם. השכן נוסע, יוצא, לוקח וצובר כמו כולם. אם הוא ניצח, שניכם הפסדתם.</p></body></html>`;

const html = (style, body) => `<!DOCTYPE html><html lang="he" dir="rtl"><head><meta charset="utf-8"><title>עומס יתר: חפיסה להדפסה</title><style>${css}${style}</style></head><body>${body}</body></html>`;
const marks = [0, 1, 2, 3].flatMap(i => [`left:${10.5 + i * 63}mm;top:8mm;width:0;height:7mm`, `left:${10.5 + i * 63}mm;bottom:8mm;width:0;height:7mm`, `top:${16.5 + i * 88}mm;left:3mm;width:6mm;height:0`, `top:${16.5 + i * 88}mm;right:3mm;width:6mm;height:0`]).map(s => `<i class="m" style="${s}"></i>`).join('');
const sheet = list => `<section>${marks}<div class="g">${list.map(c => `<div class="clip">${c}</div>`).join('')}</div></section>`;
// בכל שורה בדף יש סוג אחד בלבד (42 דיירים = 14 שורות), ולכן הגב מתאים בהיפוך על הצד הארוך
const all = [...people.map(f => [f, backP]), ...lifts.map(f => [f, backL])];
const a4 = html(`@page{size:A4;margin:0}section{position:relative;width:210mm;height:297mm;break-after:page;overflow:hidden}section:last-child{break-after:auto}
  .g{position:absolute;left:10.5mm;top:16.5mm;display:grid;grid-template-columns:repeat(3,63mm)}.clip{width:63mm;height:88mm;overflow:hidden}.m{position:absolute;border-left:.2mm solid #000;border-top:.2mm solid #000}`,
[0, 1, 2, 3, 4, 5].map(i => all.slice(i * 9, i * 9 + 9)).map(s => sheet(s.map(x => x[0])) + sheet(s.map(x => x[1]))).join(''));
const shop = html('@page{size:70mm 95mm;margin:0}section{position:relative;width:70mm;height:95mm;padding:3.5mm;break-after:page;overflow:hidden}section:last-child{break-after:auto}',
  [...people, backP, ...lifts, backL].map(c => `<section>${c}</section>`).join(''));

const browser = await chromium.launch(), page = await browser.newPage();
for (const [name, doc] of [['omes-a4', a4], ['omes-print-shop', shop], ['omes-rules', rules]]) {
  await page.setContent(doc, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  const over = await page.evaluate(() => [...document.querySelectorAll('.in,.name,.l h2,body')].filter(e => (e !== document.body || !document.querySelector('section')) && (e.scrollHeight > e.clientHeight + 2 || e.scrollWidth > e.clientWidth + 1)).map(e => e.innerText.slice(0, 30)));
  // בדף ההוראות משאירים לפחות 10 מ"מ שוליים למטה, אחרת מדפסת ביתית חותכת
  if (name === 'omes-rules' && await page.evaluate(() => document.body.lastElementChild.getBoundingClientRect().bottom) > 287 * 96 / 25.4) over.push('תחתית דף ההוראות');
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
w.write(sys.argv[1])`, path.join(dir, 'omes-print-shop.pdf')]);
