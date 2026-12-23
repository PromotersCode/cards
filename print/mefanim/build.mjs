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
.bk .bg{background:var(--c)}.bk .in{inset:3mm}.bk svg{display:block;width:57mm;height:82mm}.bk text{font-family:Fredoka,FredokaL,sans-serif;font-weight:600}
`;
const card = (cls, html, style = '') => `<div class="card ${cls}"${style && ` style="${style}"`}><div class="bg"></div><div class="in">${html}</div></div>`;
const num = (cls, v, m) => `<div class="n ${cls}"><b class="f">${v}</b><i>${m}</i></div>`;
const people = COLORS.flatMap(c => GREATS.map(p => card('p', `<div class="win">${scene(p.v)}</div>${num('a', p.v, c.mark)}${num('z', p.v, c.mark)}<div class="plate"><div class="name f">${p.name}</div><div class="load">${p.load}</div><div class="src">${p.src}</div></div>`, `--c:${c.hex}`)));
const lifts = STATIONS.map(l => card('l', `${city(l.land)}<h2>${l.name}</h2><div class="cap">העגלה נושאת עד</div><div class="t">${NS.map(n => `<div><span>${n === 3 ? '2 או 3' : n} שחקנים</span><b class="f">${l[n]}</b></div>`).join('')}</div>`));
// גב שמח: קרני שמש, גלגל עגלה צבעוני ושם המשחק למעלה ולמטה. סימטרי בסיבוב של 180 מעלות, כדי שלא יהיה כיוון שמסגיר קלף.
// המסגרת בצבע אחד, ולכן סטייה קטנה בהדפסה או בחיתוך לא בולטת
const JOY = ['#ff5d5d', '#ff9f1c', '#ffd23f', '#5ac85a', '#17b5c4', '#3d7bea', '#9b5de5', '#ff6fb1'];
const SPOKES = [0, 1, 2, 3, 5, 6, 0, 1, 2, 3, 5, 6].map(i => JOY[i]); // כל צבע פעמיים, זה מול זה
const at = (r, a) => [28.5 + r * Math.sin(a * Math.PI / 180), 41 - r * Math.cos(a * Math.PI / 180)].map(x => x.toFixed(2)).join(' ');
const wedge = (r, a, b, fill) => `<path d="M28.5 41L${at(r, a)}${r < 30 ? `A${r} ${r} 0 0 1 ` : 'L'}${at(r, b)}Z" fill="${fill}"/>`;
const joyBack = (id, title, frame, ray1, ray2, ink) => {
  const half = `<text x="28.5" y="12" text-anchor="middle" font-size="9" fill="#fff" stroke="${ink}" stroke-width="2.2" stroke-linejoin="round" paint-order="stroke">${title}</text>`
    + [[6, 22, 1.5, 0], [51, 22, 1.5, 4], [9.5, 28, .9, 2], [47.5, 28, .9, 6], [5, 35, 1.1, 5], [52, 35, 1.1, 1], [16, 18.5, 1, 7], [41, 18.5, 1, 3]].map(([x, y, r, k]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${JOY[k]}" stroke="#fff" stroke-width=".45"/>`).join('');
  return card('bk', `<svg viewBox="0 0 57 82" xmlns="http://www.w3.org/2000/svg"><defs><clipPath id="${id}"><rect width="57" height="82" rx="4"/></clipPath></defs><g clip-path="url(#${id})"><rect width="57" height="82" fill="${ray1}"/>${Array.from({ length: 12 }, (_, i) => wedge(60, i * 30 - 7.5, i * 30 + 7.5, ray2)).join('')}
  ${half}<g transform="rotate(180 28.5 41)">${half}</g>
  <circle cx="28.5" cy="41" r="19.5" fill="#fff"/>${SPOKES.map((c, i) => wedge(17.8, i * 30, i * 30 + 30, c)).join('')}
  ${SPOKES.map((_, i) => `<path d="M28.5 41L${at(17.8, i * 30)}" stroke="#fff" stroke-width="1.6"/>`).join('')}<circle cx="28.5" cy="41" r="6" fill="#fff"/><circle cx="28.5" cy="41" r="4.4" fill="${ink}"/><circle cx="28.5" cy="41" r="1.7" fill="#ffd23f"/></g><rect x=".5" y=".5" width="56" height="81" rx="3.6" fill="none" stroke="#fff" stroke-width="1"/></svg>`, `--c:${frame}`);
};
const backP = joyBack('bp', 'מפנים מקום', '#ff7a45', '#ffc93c', '#ffdf7e', '#d6336c'), backL = joyBack('bl', 'התחנה הבאה', '#1fa3b8', '#5fd3c8', '#8fe5da', '#2457a6');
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
// הצבע גולש 3 מ"מ מחוץ לקלפים שבשולי הדף, כדי שחיתוך או הדפסה עם סטייה קטנה לא ישאירו פס לבן
const sheet = list => `<section>${marks}<div class="g">${list.map((c, i) => `<div class="clip" style="clip-path:inset(${i < 3 ? -3 : -.1}mm ${i % 3 === 0 ? -3 : -.1}mm ${i > 5 ? -3 : -.1}mm ${i % 3 === 2 ? -3 : -.1}mm)">${c}</div>`).join('')}</div></section>`;
// בכל שורה בדף יש סוג אחד בלבד (42 קלפי גדולים = 14 שורות), ולכן הגב מתאים בהיפוך על הצד הארוך
const all = [...people.map(f => [f, backP]), ...lifts.map(f => [f, backL])];
const sheets = [0, 1, 2, 3, 4, 5].map(i => all.slice(i * 9, i * 9 + 9)), side = k => sheets.map(s => sheet(s.map(x => x[k])));
const A4 = `@page{size:A4;margin:0}section{position:relative;width:210mm;height:297mm;break-after:page;overflow:hidden}section:last-child{break-after:auto}
  .g{position:absolute;left:10.5mm;top:16.5mm;display:grid;grid-template-columns:repeat(3,63mm)}.clip{width:63mm;height:88mm}.m{position:absolute;border-left:.2mm solid #000;border-top:.2mm solid #000}`;
const a4 = html(A4, side(0).map((f, i) => f + side(1)[i]).join('')), cards = html(A4, side(0).join('')), backs = html(A4, side(1).join(''));
// הוראות על חצי A4: שני עותקים זהים על דף לרוחב, חותכים באמצע
const half = `<article><header>${WHEEL('#e9c46a')}<h1>מפנים מקום</h1><div>2 עד 6 שחקנים<br>מגיל 7, כ-10 דקות</div></header>
<p class="lead">העגלה עמוסה מדי? בעל המשא הכבד מפנה מקום, ובעל המשא הקל לוקח את המשא שלו.</p>
<h2>הכנה</h2><p>כל שחקן מקבל את 7 הקלפים בצבע שלו, 1 עד 7. מערבבים את 12 התחנות ושמים 7 מהן בערימה סגורה. השאר חוזרות לקופסה בלי להסתכל.</p>
<h2>סיבוב</h2><ol><li>הופכים תחנה. המספר ליד כמות השחקנים שלכם הוא המשקל שהעגלה נושאת.</li><li>כל אחד בוחר קלף ומניח אותו הפוך. חושפים ביחד.</li><li>מחברים את המספרים. עד המשקל המותר, כולל, כולם נוסעים.</li></ol>
<div class="key"><h2>יותר מדי? קוראים ״תקענו!״</h2><p><b>המשא הכבד ביותר יורד.</b> שווים בראש יורדים כולם. עדיין כבד? שוב הכבד ביותר יורד, עד שהעגלה זזה.</p><p><b>בעל המשא הקל ביותר שנשאר לוקח את כל הקלפים שירדו.</b> אם יש שווים בתחתית, אף אחד לא לוקח, והקלפים שירדו חוזרים לקופסה.</p></div>
<p>מי שנסע שם את הקלף שלו בערימת הניקוד שלו, יחד עם מה שלקח. קלף ששוחק לא חוזר ליד.</p>
${example([7, 5, 2, 4], 12, 'דוגמה לארבעה שחקנים', 'הגולם ירד ונשארו 11, אז נוסעים. סבא היה הקל ביותר, ולכן לקח את הגולם.', r => r.taker === 2 && r.out.length === 1 && r.gain[2] === 9)}
<h2>סוף המשחק</h2><p>אחרי 7 תחנות מחברים את המספרים בערימת הניקוד, והסכום הגבוה מנצח. בתיקו מנצח מי שיש לו יותר קלפים בערימה. גם זה שווה? חולקים בניצחון.</p>
<h2>שני שחקנים</h2><p>מוסיפים את ״האורח״: מערבבים 7 קלפים של צבע נוסף, ובכל סיבוב חושפים אחד מהם. הוא נוסע, יורד, לוקח וצובר כמו כולם. אם הוא ניצח, שניכם הפסדתם.</p>
<p class="fine">המספר הוא משקל המשא בלבד, ולא דירוג של גדולי ישראל. הדמויות מצוירות מהדמיון. הגולם מפראג הוא אגדה, שנכתבה מאות שנים אחרי המהר״ל.</p></article>`;
const rulesHalf = html(`@page{size:297mm 210mm;margin:0}section{position:relative;width:297mm;height:209.5mm;display:flex;overflow:hidden}
article{width:148.5mm;height:209.5mm;padding:9mm 10mm;font-size:9.2pt;line-height:1.32;overflow:hidden}section::after{content:'';position:absolute;left:148.5mm;top:0;height:100%;border-left:.2mm dashed #999}
header{background:#3a2a1c;color:#f7ecd2;border-radius:3mm;padding:2.5mm 5mm;display:flex;gap:4mm;align-items:center}header svg{width:13mm;height:13mm}header h1{font-size:25pt;line-height:1;color:#e9c46a;flex:1}header div{font-size:9pt;text-align:left}
h2{font-size:12pt;line-height:1.2;margin:2mm 0 .3mm;color:#7a2f2a}h3{font-size:10.5pt}ol{padding-right:5mm}.lead{font-size:11pt;font-weight:700;margin-top:2.5mm}
.key{background:#f3dfae;border-radius:2.5mm;padding:2mm 4mm;margin:2mm 0;display:grid;gap:.6mm}.key h2{margin:0}.ex{border:.4mm solid #cdb88a;border-radius:2.5mm;padding:2mm 3mm;margin-top:2mm}
table{width:100%;border-collapse:collapse;margin:.6mm 0}td{border-top:.25mm solid #e4d5b2;padding:.3mm 0}.o td{color:#a03325}.fine{font-size:7.6pt;margin-top:2mm}`, `<section>${half}${half}</section>`);
const shop = html('@page{size:70mm 95mm;margin:0}section{position:relative;width:70mm;height:95mm;padding:3.5mm;break-after:page;overflow:hidden}section:last-child{break-after:auto}',
  [...people, backP, ...lifts, backL].map(c => `<section>${c}</section>`).join(''));

const browser = await chromium.launch(), page = await browser.newPage();
for (const [name, doc] of [['mefanim-a4', a4], ['mefanim-print-shop', shop], ['mefanim-rules', rules], ['mefanim-1-cards', cards], ['mefanim-2-back', backs], ['mefanim-3-rules-half', rulesHalf]]) {
  await page.setContent(doc, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  const over = await page.evaluate(() => [...document.querySelectorAll('.in,.name,.load,.src,.plate,.l h2,body')].filter(e => (e !== document.body || !document.querySelector('section')) && (e.scrollHeight > e.clientHeight + 2 || e.scrollWidth > e.clientWidth + 1)).map(e => e.innerText.slice(0, 30)));
  // בדף ההוראות משאירים לפחות 10 מ"מ שוליים למטה, אחרת מדפסת ביתית חותכת
  if (name === 'mefanim-rules' && await page.evaluate(() => document.body.lastElementChild.getBoundingClientRect().bottom) > 287 * 96 / 25.4) over.push('תחתית דף ההוראות');
  if (await page.evaluate(() => [...document.querySelectorAll('article')].some(a => a.lastElementChild.getBoundingClientRect().bottom > 202 * 96 / 25.4))) over.push('תחתית ההוראות על חצי דף');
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
