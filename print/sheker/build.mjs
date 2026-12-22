// בונה את חפיסת ההדפסה של "מותר לשקר פעם אחת" מאותה חפיסה קבועה של האתר (MAGIC_DECK).
// הרצה: node print/sheker/build.mjs   (צריך Playwright עם Chromium, ו-Python עם pypdf)
// a4: דפי A4 להדפסה ביתית, 9 קלפים בדף. print-shop: קלף בעמוד, 69x94 מ"מ כולל 3 מ"מ גלישה מכל צד.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { PEOPLE, GROUPS, WEIGHTS, MAGIC_DECK, magicDecode, countYes } from '../../public/sheker/logic.js';
const { chromium } = createRequire(import.meta.url)('playwright');

const dir = import.meta.dirname, asset = f => fs.readFileSync(path.join(dir, 'assets', f));
const icons = JSON.parse(asset('icons.json'));
const img = e => `<img alt="" src="data:image/svg+xml;base64,${Buffer.from(icons[e]).toString('base64')}">`;
const font = (family, weight, file) => ['hebrew', 'latin'].map(s => `@font-face{font-family:'${family}${s === 'latin' ? 'L' : ''}';font-weight:${weight};src:url(data:font/woff2;base64,${asset(`${file}-${s}-${weight}-normal.woff2`).toString('base64')})}`).join('');

const css = `${font('Fredoka', 600, 'fredoka')}${font('Rubik', 400, 'rubik')}${font('Rubik', 700, 'rubik')}
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:Rubik,RubikL;color:#2d241a;-webkit-print-color-adjust:exact;print-color-adjust:exact}
h1,h2,.num,.name{font-family:Fredoka,FredokaL;font-weight:600}
/* הקלף: 63x88. הרקע יוצא 3 מ"מ מעבר לקו החיתוך */
.card{position:relative;width:63mm;height:88mm}
.bg{position:absolute;inset:-3.5mm;background:#fffaf0}
.in{position:absolute;inset:4mm;display:flex;flex-direction:column}
.q .bg{background:#3f6b4f}.q .in{background:#fffaf0;border-radius:3mm;padding:2.5mm}
.q header{display:flex;align-items:center;gap:2mm;margin-bottom:1.5mm}
.q .num{width:11mm;height:11mm;border-radius:50%;background:#3f6b4f;color:#fff;font-size:22pt;line-height:11mm;text-align:center;flex:none}
.q h2{font-size:13pt;line-height:1.1}
.q .grid{flex:1;display:grid;grid-template-columns:1fr 1fr;grid-template-rows:repeat(4,1fr);gap:1.2mm}
.q .p{display:flex;align-items:center;gap:1.5mm;border:.3mm solid #dccbaa;border-radius:2mm;background:#fff;padding:0 1.5mm;font-size:10pt;font-weight:700}
.q .p img{width:8.5mm;height:8.5mm}
.who .bg{background:#d98e04}.who .in{background:#fffaf0;border-radius:3mm;align-items:center;justify-content:center;gap:5mm}
.who img{width:36mm;height:36mm}.who .name{font-size:30pt;line-height:1}
.info .bg{background:#8a5a2b}.info .in{background:#fffaf0;border-radius:3mm;padding:2.2mm 2.5mm;font-size:8.1pt;line-height:1.3}
.info h2{font-size:13pt;line-height:1.1;color:#8a5a2b;margin-bottom:1mm;text-align:center}
.info p{margin-bottom:1.2mm}.info table{width:100%;border-collapse:collapse;text-align:center;margin-bottom:1.2mm}
.info td,.info th{border:.25mm solid #dccbaa;padding:.35mm}.info th{background:#f3e9d4}
.info.secret .bg{background:#7b2d26}.info.secret h2{color:#7b2d26}
.nums td{font-size:9.5pt;padding:1.05mm .6mm}.nums td:nth-child(odd){font-weight:700;background:#f3e9d4;width:9mm}
.back .bg{background:#3b2c1c}
.back .in{border:.6mm solid #d9a93c;border-radius:3mm;align-items:center;justify-content:center;gap:4mm;color:#f7f0e1;text-align:center}
.back img{width:28mm}.back h1{font-size:21pt;line-height:1.2}
`;
const card = (cls, html) => `<div class="card ${cls}"><div class="bg"></div><div class="in">${html}</div></div>`;

const questions = MAGIC_DECK.cards.map((list, c) => card('q', `<header><div class="num">${c + 1}</div><h2>הדמות שלך<br>נמצאת כאן?</h2></header><div class="grid">${list.map(p => `<div class="p">${img(PEOPLE[p].icon)}<span>${PEOPLE[p].name}</span></div>`).join('')}</div>`));
const people = PEOPLE.map(p => card('who', `${img(p.icon)}<div class="name">${p.name}</div>`));

const rules = card('info', `<h2>מותר לשקר פעם אחת</h2>
  <p><b>בחפיסה:</b> 16 קלפי דמויות, 7 קלפי שאלה ו-4 קלפי הוראות.</p>
  <p><b>1.</b> הקוסם לומד את כרטיסי הסוד (המסגרת האדומה) ומחביא אותם.</p>
  <p><b>2.</b> חבר בוחר קלף דמות, מסתכל בו ומסתיר אותו.</p>
  <p><b>3.</b> מראים לו את קלפי השאלה לפי הסדר, מ-1 עד 7. בכל קלף הוא אומר אם הדמות שלו נמצאת בו: ״כן״ או ״לא״.</p>
  <p><b>4.</b> מותר לו <b>לשקר פעם אחת</b>, או לא לשקר בכלל.</p>
  <p><b>5.</b> הקוסם מגלה מי הדמות, וגם באיזה קלף היה השקר!</p>
  <p><b>טיפ:</b> בהתחלה כדאי לרשום את התשובות בצד.</p>`);
const secret = card('info secret', `<h2>סוד הקוסם</h2>
  <p><b>שלב 1: איפה השקר?</b><br>סופרים כמה ״כן״ יש בכל קבוצת קלפים. אם המספר <b>אי-זוגי</b>, מוסיפים:</p>
  <table><tr><th>קלפים</th><th>מוסיפים</th></tr>${GROUPS.map(g => `<tr><td>${g.cards.join(', ')}</td><td><b>${g.value}</b></td></tr>`).join('')}</table>
  <p>הסכום הוא <b>מספר הקלף שבו שיקרו</b>. אם יצא 0, לא היה שקר.</p>
  <p><b>שלב 2: מי הדמות?</b><br>הופכים את התשובה השקרית, ומחברים רק קלפים שיש בהם ״כן״:</p>
  <table><tr>${Object.keys(WEIGHTS).map(c => `<th>קלף ${c}</th>`).join('')}</tr><tr>${Object.values(WEIGHTS).map(w => `<td><b>${w}</b></td>`).join('')}</tr></table>
  <p>הסכום הוא <b>מספר הדמות</b>.</p>`);
const numbers = card('info secret nums', `<h2>סוד הקוסם: המספרים</h2><table>${Array.from({ length: 8 }, (_, i) => `<tr><td>${i}</td><td>${PEOPLE[i].name}</td><td>${i + 8}</td><td>${PEOPLE[i + 8].name}</td></tr>`).join('')}</table>
  <p style="margin:1mm 0 0">חוה לא מופיעה באף קלף שאלה, ואסתר מופיעה בכולם. החישוב עובד גם בשבילן.</p>`);

// הדוגמה מחושבת מהקוד, כדי שלא תהיה בה טעות
const said = [0, 1, 1, 0, 0, 0, 1], ex = magicDecode(said), fixed = said.map((a, c) => (c === ex.lie ? 1 - a : a));
const cells = a => `<table><tr>${a.map((_, c) => `<th>${c + 1}</th>`).join('')}</tr><tr>${a.map((v, c) => `<td>${c === ex.lie && a === fixed ? '<b>' : ''}${v ? 'כן' : 'לא'}</td>`).join('')}</tr></table>`;
const yes = n => (n === 1 ? '״כן״ אחד' : `${n} ״כן״`);
const example = card('info secret', `<h2>סוד הקוסם: דוגמה</h2><p>אלה התשובות של החבר:</p>${cells(said)}
  <p>${GROUPS.map(g => { const n = countYes(said, g.cards); return `קלפים ${g.cards.join(', ')}: ${yes(n)}, ${n % 2 ? 'אי-זוגי' : 'זוגי'}: <b>${n % 2 ? g.value : 0}</b>`; }).join('<br>')}</p>
  <p>4 + 2 = 6. <b>השקר בקלף ${ex.lie + 1}!</b> הופכים אותו ל״${fixed[ex.lie] ? 'כן' : 'לא'}״:</p>${cells(fixed)}
  <p>מחברים את הקלפים שיש בהם ״כן״:<br>${Object.entries(WEIGHTS).filter(([c]) => fixed[c - 1]).map(([c, w]) => `קלף ${c} שווה ${w}`).join(', ')}.</p>
  <p>${Object.entries(WEIGHTS).filter(([c]) => fixed[c - 1]).map(([, w]) => w).join(' + ')} = <b>${ex.person}</b>, וזה <b>${PEOPLE[ex.person].name}</b>!</p>`);

const fronts = [...questions, rules, secret, ...people, numbers, example];
const back = card('back', `${img('🤥')}<h1>מותר<br>לשקר<br>פעם אחת</h1>`);
const html = (style, body) => `<!DOCTYPE html><html lang="he" dir="rtl"><head><meta charset="utf-8"><title>מותר לשקר פעם אחת: חפיסה להדפסה</title><style>${css}${style}</style></head><body>${body}</body></html>`;

// A4: קווי חיתוך בשוליים. הגב זהה בכל הקלפים והרשת ממורכזת, ולכן אין חשיבות לצד שבו הופכים את הדף
const marks = [0, 1, 2, 3].flatMap(i => [`left:${10.5 + i * 63}mm;top:8mm;width:0;height:7mm`, `left:${10.5 + i * 63}mm;bottom:8mm;width:0;height:7mm`]).concat([0, 1, 2, 3].flatMap(i => [`top:${16.5 + i * 88}mm;left:3mm;width:6mm;height:0`, `top:${16.5 + i * 88}mm;right:3mm;width:6mm;height:0`])).map(s => `<i class="m" style="${s}"></i>`).join('');
const sheet = list => `<section>${marks}<div class="g">${list.map(c => `<div class="clip">${c}</div>`).join('')}</div></section>`;
const a4 = html(`@page{size:A4;margin:0}section{position:relative;width:210mm;height:297mm;break-after:page;overflow:hidden}section:last-child{break-after:auto}
  .g{position:absolute;left:10.5mm;top:16.5mm;display:grid;grid-template-columns:repeat(3,63mm)}.clip{width:63mm;height:88mm;overflow:hidden}.m{position:absolute;border-left:.2mm solid #000;border-top:.2mm solid #000}`,
[0, 9, 18].map(i => sheet(fronts.slice(i, i + 9)) + sheet(Array(9).fill(back))).join(''));
const shop = html('@page{size:70mm 95mm;margin:0}section{position:relative;width:70mm;height:95mm;padding:3.5mm;break-after:page;overflow:hidden}section:last-child{break-after:auto}',
  [...fronts, back].map(c => `<section>${c}</section>`).join(''));

const browser = await chromium.launch(), page = await browser.newPage();
for (const [name, doc] of [['sheker-a4', a4], ['sheker-print-shop', shop]]) {
  await page.setContent(doc, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  const over = await page.evaluate(() => [...document.querySelectorAll('.in')].filter(e => e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth + 1).map(e => e.innerText.slice(0, 30)));
  if (over.length) throw new Error('תוכן גולש מהקלף: ' + over.join(' | '));
  await page.pdf({ path: path.join(dir, `${name}.pdf`), preferCSSPageSize: true, printBackground: true });
}
await browser.close();
// Chromium מעגל את גודל העמוד לפיקסלים. לכן מדפיסים מעט גדול יותר וחותכים ל-69x94 מדויק, עם קו חיתוך (TrimBox) של 63x88
execFileSync('python3', ['-c', `
import sys, pypdf
from pypdf.generic import RectangleObject as R
w = pypdf.PdfWriter(clone_from=sys.argv[1]); mm = 72 / 25.4
for p in w.pages:
    # הקלף מתחיל 3.5 מ"מ משמאל ומלמעלה
    x, top = 3.5 * mm, float(p.mediabox.height) - 3.5 * mm
    trim = (x, top - 88 * mm, x + 63 * mm, top)
    full = R((trim[0] - 3 * mm, trim[1] - 3 * mm, trim[2] + 3 * mm, trim[3] + 3 * mm))
    p.mediabox = p.cropbox = p.bleedbox = full; p.trimbox = R(trim)
w.write(sys.argv[1])`, path.join(dir, 'sheker-print-shop.pdf')]);
