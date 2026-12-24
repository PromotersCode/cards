// בונה את חפיסת "בעגלה" (60 קלפים) ואת דף ההוראות.
// הרצה: node print/mefanim/build.mjs   (צריך Playwright עם Chromium, ו-Python עם pypdf)
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { resolve } from '../omes/logic.mjs';
import { GREATS, STATIONS, COLORS } from './deck.mjs';
import { scene, city } from '../../public/lab/mefanim-art.js';
const { chromium } = createRequire(import.meta.url)('playwright');

const dir = import.meta.dirname;
const font = (family, weight, file) => ['hebrew', 'latin'].map(s => `@font-face{font-family:'${family}${s === 'latin' ? 'L' : ''}';font-weight:${weight};src:url(data:font/woff2;base64,${fs.readFileSync(path.join(dir, `../sheker/assets/${file}-${s}-${weight}-normal.woff2`)).toString('base64')})}`).join('');
const NS = [3, 4, 5, 6];

const css = `${font('Fredoka', 600, 'fredoka')}${font('Rubik', 400, 'rubik')}${font('Rubik', 700, 'rubik')}
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:Rubik,RubikL,sans-serif;color:#2b2118;-webkit-print-color-adjust:exact;print-color-adjust:exact}
h1,h2,.f{font-family:Fredoka,FredokaL,sans-serif;font-weight:600}
/* קלף ריבועי 65x65 מ"מ, 12 בעמוד A4: אותה מידה ואותה פריסה כמו ב"דלא ידע" */
.card{position:relative;width:65mm;height:65mm}
.bg{position:absolute;inset:-3.5mm}.in{position:absolute;inset:3.5mm;display:flex;flex-direction:column;align-items:center}
/* גדול ומשאו: חלון מקומר במרכז, המשקל משני צדיו */
.p .bg{background:var(--c)}
.p .n{position:absolute;top:0;width:9mm;text-align:center;color:#fff;font-size:12pt;line-height:1}.p .n b{display:block;font-size:25pt;line-height:.95}
.p .n i{display:block;margin-top:.8mm;font:normal 13pt/1 Rubik,sans-serif}
.p .n.a{right:0}.p .n.z{left:0}
.p .win{width:40mm;height:40.4mm;flex:none;border:1mm solid #f7ecd2;border-radius:20mm 20mm 1.5mm 1.5mm;overflow:hidden}
.p .win svg{display:block;width:calc(100% + .6mm);height:calc(100% + .6mm);margin:-.3mm}
.p .plate{flex:1;width:100%;margin-top:1.2mm;background:#f7ecd2;border-radius:1.5mm;text-align:center;display:flex;flex-direction:column;justify-content:center;padding:0 1mm}
.p .name{font-size:14pt;line-height:1.1}.p .load{font-size:9pt;font-weight:700;color:var(--c);line-height:1.3}.p .src{font-size:7.6pt;line-height:1.2;text-wrap:balance}
/* תחנה */
.l .bg{background:#6d4324}.l .in{background:#f7ecd2;border-radius:2.5mm;overflow:hidden}
.l svg{display:block;width:100%;height:21mm;flex:none}.l h2{font-size:17pt;line-height:1.1;margin:.8mm 0 .6mm}
/* טבלת העומסים: עמודה לכל מספר שחקנים, שורה לכל רמה */
.l .t{flex:1;width:100%;padding:0 1.6mm 1.6mm;display:grid;grid-template-rows:4.2mm 1fr 1fr;gap:.8mm}
.l .r{display:grid;grid-template-columns:13.5mm repeat(4,1fr);align-items:center;text-align:center;border-radius:1.5mm}
.l .r span{font-size:9pt;font-weight:700}.l .r b{font-size:18pt;line-height:1}
.l .h{font-size:9pt;line-height:1;align-items:baseline}.l .h span{font-size:8pt;font-weight:400}
.l .e{background:#ead7ad}.l .e b{color:#2b2118}
.l .x{background:#8f2d27;color:#fff}
.bk .bg{background:var(--c)}.bk .in{inset:3mm}.bk svg{display:block;width:59mm;height:59mm}.bk text{font-family:Fredoka,FredokaL,sans-serif;font-weight:600}
`;
const card = (cls, html, style = '') => `<div class="card ${cls}"${style && ` style="${style}"`}><div class="bg"></div><div class="in">${html}</div></div>`;
const num = (cls, v, m) => `<div class="n ${cls}"><b class="f">${v}</b><i>${m}</i></div>`;
const people = COLORS.flatMap(c => GREATS.map(p => card('p', `<div class="win">${scene(p.v)}</div>${num('a', p.v, c.mark)}${num('z', p.v, c.mark)}<div class="plate"><div class="name f">${p.name}</div><div class="load">${p.load}</div><div class="src">${p.src}</div></div>`, `--c:${c.hex}`)));
const row = (cls, label, of) => `<div class="r ${cls}"><span>${label}</span>${NS.map(n => `<b class="f">${of[n]}</b>`).join('')}</div>`;
const lifts = STATIONS.map(l => card('l', `${city(l.land)}<h2>${l.name}</h2><div class="t"><div class="r h"><span>שחקנים</span>${NS.map(n => `<div>${n === 3 ? '2-3' : n}</div>`).join('')}</div>${row('e', 'רגיל', l)}${row('x', 'אתגרי', l.hard)}</div>`));
// גב שמח: קרני שמש, שם המשחק פעם אחת וגלגל עגלה צבעוני. זהה לכל הקלפים.
// המסגרת בצבע אחד, ולכן סטייה קטנה בהדפסה או בחיתוך לא בולטת
const JOY = ['#ff5d5d', '#ff9f1c', '#ffd23f', '#5ac85a', '#17b5c4', '#3d7bea', '#9b5de5', '#ff6fb1'];
const SPOKES = [0, 1, 2, 3, 5, 6, 0, 1, 2, 3, 5, 6].map(i => JOY[i]); // כל צבע פעמיים, זה מול זה
const at = (r, a) => [29.5 + r * Math.sin(a * Math.PI / 180), 37 - r * Math.cos(a * Math.PI / 180)].map(x => x.toFixed(2)).join(' ');
const wedge = (r, a, b, fill) => `<path d="M29.5 37L${at(r, a)}${r < 30 ? `A${r} ${r} 0 0 1 ` : 'L'}${at(r, b)}Z" fill="${fill}"/>`;
const joyBack = (id, title, frame, ray1, ray2, ink) => {
  const top = `<text x="29.5" y="14" text-anchor="middle" font-size="14" fill="#fff" stroke="${ink}" stroke-width="2.2" stroke-linejoin="round" paint-order="stroke">${title}</text>`
    + [[5.5, 8, 1.5, 0], [53.5, 8, 1.5, 4], [9, 18, .9, 2], [50, 18, .9, 6], [4.5, 27, 1.1, 5], [54.5, 27, 1.1, 1], [5, 44, 1.5, 7], [54, 44, 1.5, 3], [10, 53, 1.1, 4], [49, 53, 1.1, 0]].map(([x, y, r, k]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${JOY[k]}" stroke="#fff" stroke-width=".45"/>`).join('');
  return card('bk', `<svg viewBox="0 0 59 59" xmlns="http://www.w3.org/2000/svg"><defs><clipPath id="${id}"><rect width="59" height="59" rx="4"/></clipPath></defs><g clip-path="url(#${id})"><rect width="59" height="59" fill="${ray1}"/>${Array.from({ length: 12 }, (_, i) => wedge(60, i * 30 - 7.5, i * 30 + 7.5, ray2)).join('')}
  ${top}<circle cx="29.5" cy="37" r="18.8" fill="#fff"/>${SPOKES.map((c, i) => wedge(17.2, i * 30, i * 30 + 30, c)).join('')}
  ${SPOKES.map((_, i) => `<path d="M29.5 37L${at(17.2, i * 30)}" stroke="#fff" stroke-width="1.6"/>`).join('')}<circle cx="29.5" cy="37" r="6" fill="#fff"/><circle cx="29.5" cy="37" r="4.4" fill="${ink}"/><circle cx="29.5" cy="37" r="1.7" fill="#ffd23f"/></g><rect x=".5" y=".5" width="58" height="58" rx="3.6" fill="none" stroke="#fff" stroke-width="1"/></svg>`, `--c:${frame}`);
};
const back = joyBack('bp', 'בעגלה', '#ff7a45', '#ffc93c', '#ffdf7e', '#d6336c'); // גב אחד לכל 60 הקלפים
if (people.length + lifts.length !== 60) throw new Error('החפיסה חייבת להיות 60 קלפים, 5 עמודים מלאים');

const html = (style, body) => `<!DOCTYPE html><html lang="he" dir="rtl"><head><meta charset="utf-8"><title>בעגלה: חפיסה להדפסה</title><style>${css}${style}</style></head><body>${body}</body></html>`;
const LEFT = 7.5, TOP = 18.5, SIDE = 65;
const marks = [...[0, 1, 2, 3].flatMap(i => [`left:${LEFT + i * SIDE}mm;top:8mm;width:0;height:7mm`, `left:${LEFT + i * SIDE}mm;bottom:8mm;width:0;height:7mm`]),
  ...[0, 1, 2, 3, 4].flatMap(i => [`top:${TOP + i * SIDE}mm;left:1mm;width:3.4mm;height:0`, `top:${TOP + i * SIDE}mm;right:1mm;width:3.4mm;height:0`])].map(s => `<i class="m" style="${s}"></i>`).join('');
// הצבע גולש 3 מ"מ מחוץ לקלפים שבשולי הדף, כדי שחיתוך או הדפסה עם סטייה קטנה לא ישאירו פס לבן
const sheet = list => `<section>${marks}<div class="g">${list.map((c, i) => `<div class="clip" style="clip-path:inset(${i < 3 ? -3 : -.1}mm ${i % 3 === 0 ? -3 : -.1}mm ${i + 3 >= list.length ? -3 : -.1}mm ${i % 3 === 2 ? -3 : -.1}mm)">${c}</div>`).join('')}</div></section>`;
const all = [...people, ...lifts], backSheet = sheet(Array(12).fill(back)); // הגב זהה והפריסה ממורכזת, ולכן עמוד אחד מתאים מאחורי כל עמוד קלפים
const sheets = [0, 1, 2, 3, 4].map(i => all.slice(i * 12, i * 12 + 12)).map(sheet);
const A4 = `@page{size:A4;margin:0}section{position:relative;width:210mm;height:297mm;break-after:page;overflow:hidden}section:last-child{break-after:auto}
  .g{position:absolute;left:${LEFT}mm;top:${TOP}mm;display:grid;grid-template-columns:repeat(3,65mm)}.clip{width:65mm;height:65mm}.m{position:absolute;border-left:.2mm solid #000;border-top:.2mm solid #000}`;
const a4 = html(A4, sheets.map(f => f + backSheet).join('')), cards = html(A4, sheets.join('')), backs = html(A4, backSheet);
// דף ההוראות: A5 שמתקפל לחצי A5 (כל חצי עומד בפני עצמו, בלי טקסט על הקיפול). הדוגמאות מחושבות מהקוד, כדי שלא תהיה בהן טעות
const EX = [7, 5, 2, 4], exLimit = 12, exR = resolve(EX, exLimit), who = ['דנה', 'יוסי', 'סבא', 'נועה'], sumOf = a => a.reduce((x, y) => x + y);
if (exR.out.join() !== '0' || exR.taker !== 2 || exR.gain.join() !== '0,5,9,4') throw new Error('הדוגמה לא תואמת לחוקים');
const mini = (v, i, cls = '') => `<div class="mini ${cls}" style="--c:${COLORS[i].hex}"><b class="f">${v}</b>${scene(v)}</div>`;
const step = (n, color, text) => `<div class="st"><i class="f" style="background:${color}">${n}</i><p>${text}</p></div>`;
const wheelJoy = `<svg class="wh" viewBox="10 17 39 40">${`<circle cx="29.5" cy="37" r="19" fill="#fff"/>${SPOKES.map((c, i) => wedge(17.2, i * 30, i * 30 + 30, c)).join('')}${SPOKES.map((_, i) => `<path d="M29.5 37L${at(17.2, i * 30)}" stroke="#fff" stroke-width="1.6"/>`).join('')}<circle cx="29.5" cy="37" r="6" fill="#fff"/><circle cx="29.5" cy="37" r="4.4" fill="#d6336c"/><circle cx="29.5" cy="37" r="1.7" fill="#ffd23f"/>`}</svg>`;
const heroRays = `<svg class="ry" viewBox="0 0 91 30" preserveAspectRatio="none"><rect width="91" height="30" fill="#ffc93c"/>${Array.from({ length: 12 }, (_, i) => { const a = (i * 30 - 7.5) * Math.PI / 180, b = (i * 30 + 7.5) * Math.PI / 180; return `<path d="M17 15L${17 + 120 * Math.sin(a)} ${15 - 120 * Math.cos(a)}L${17 + 120 * Math.sin(b)} ${15 - 120 * Math.cos(b)}Z" fill="#ffdf7e"/>`; }).join('')}</svg>`;
const leaflet = `<article><div class="pn">
<div class="hero">${heroRays}<svg class="ti" viewBox="0 0 56 20"><text x="28" y="15" text-anchor="middle" font-size="17" fill="#fff" stroke="#d6336c" stroke-width="2.8" stroke-linejoin="round" paint-order="stroke">בעגלה</text></svg>${wheelJoy}<div class="tags"><span>2-6 שחקנים</span><span>מגיל 7</span><span>כ-10 דקות</span></div></div>
<p class="lead">העגלה עמוסה מדי? הכבד מפנה מקום,<br>והקל לוקח את המשא שלו!</p>
<div class="box prep"><h2>מכינים</h2><p>כל שחקן מקבל את 7 הקלפים בצבע שלו, 1 עד 7. מערבבים את 18 התחנות ושמים 7 מהן בערימה סגורה. השאר חוזרות לקופסה בלי להסתכל.</p></div>
<h2 class="ct">בכל תחנה</h2>
${step(1, '#17b5c4', '<b>הופכים תחנה.</b> המספר מתחת לכמות השחקנים שלכם הוא המשקל שהעגלה נושאת.')}
${step(2, '#5ac85a', '<b>בוחרים קלף</b> ומניחים אותו הפוך. חושפים כולם ביחד.')}
${step(3, '#9b5de5', '<b>מחברים את המספרים.</b> עד המשקל המותר, כולל, כולם נוסעים.')}
<div class="stuck"><h2 class="f">תקענו!</h2><p class="sub">יותר מהמותר? קוראים בקול, ואז:</p>
<div class="ar"><i class="dn"></i><p><b>המשא הכבד ביותר יורד.</b> שווים בראש יורדים כולם. עדיין כבד? שוב הכבד ביותר יורד, עד שהעגלה זזה.</p></div>
<div class="ar"><i class="up"></i><p><b>בעל המשא הקל ביותר שנשאר לוקח את כל הקלפים שירדו.</b> אם יותר משחקן אחד הניח את המשא הקל ביותר, אף אחד לא לוקח, והקלפים שירדו חוזרים לקופסה.</p></div></div>
</div><div class="pn">
<div class="box exm"><h2>דוגמה</h2><p>העגלה נושאת <b>${exLimit}</b>, ועלו עליה ${EX.join(' + ')} = <b>${sumOf(EX)}</b>. תקענו!</p>
<div class="mrow">${EX.map((v, i) => `<div class="mc">${mini(v, i, exR.out.includes(i) ? 'off' : i === exR.taker ? 'win' : '')}<b>${who[i]}</b><span class="${exR.out.includes(i) ? 'r' : i === exR.taker ? 'g' : ''}">${exR.out.includes(i) ? 'המשא ירד' : i === exR.taker ? 'לוקח את ה-7!' : ['', 'נסע', '', 'נסעה'][i]}</span><em class="f">${exR.gain[i]}</em></div>`).join('')}</div>
<p>נשארו ${sumOf(exR.inside.map(i => EX[i]))}, והעגלה זזה. ${who[exR.taker]} הכי קל, ומקבל ${EX[exR.taker]} + 7 = <b>${exR.gain[exR.taker]} נקודות</b>.</p></div>
<p class="sc"><b>הניקוד:</b> מי שנסע שם את הקלף שלו בערימת הניקוד שלו, יחד עם מה שלקח. קלף ששוחק לא חוזר ליד.</p>
<h2 class="ct">בוחרים רמה לפני שמתחילים</h2>
<div class="lv"><div class="e"><h3 class="f">רגיל</h3><p>קוראים את השורה הבהירה בקלף התחנה.</p></div><div class="x"><h3 class="f">אתגרי</h3><p>קוראים את השורה האדומה. אותם חוקים, אבל <b>העגלה נושאת פחות</b>, וקשה יותר להעביר משא כבד!</p></div></div>
<div class="two"><div class="box end"><h2>מי מנצח?</h2><p>אחרי 7 תחנות מחברים את המספרים בערימת הניקוד. הסכום הגבוה מנצח! בתיקו מנצח מי שיש לו יותר קלפים בערימה. גם זה שווה? חולקים בניצחון.</p></div>
<div class="box duo"><h2>רק שניים?</h2><p>מוסיפים את ״האורח״: מערבבים 7 קלפים של צבע נוסף, ובכל תחנה חושפים אחד. הוא משחק כמו כולם. אם הוא ניצח, שניכם הפסדתם.</p></div></div>
<p class="fine">המספר הוא משקל המשא בלבד, ולא דירוג של גדולי ישראל. הדמויות מצוירות מהדמיון.</p></div></article>`;
const leafCss = `article{position:relative;width:210mm;height:148.4mm;display:flex;font-size:9.1pt;line-height:1.28;overflow:hidden;background:#fffaf0}
.pn{width:105mm;padding:7mm 7mm 0}article h2{font-family:Fredoka,FredokaL;font-size:12.5pt;line-height:1.15;color:#d6336c}.ct{margin:1.8mm 0 .8mm}
.hero{position:relative;height:25mm;border-radius:4mm;overflow:hidden}.ry{position:absolute;inset:0;width:100%;height:100%}.ti{position:absolute;right:2mm;top:.5mm;width:49mm}.ti text{font-family:Fredoka,FredokaL;font-weight:600}
.wh{position:absolute;left:4mm;top:1mm;width:23mm;height:23mm}.tags{position:absolute;right:3.5mm;bottom:1.6mm;display:flex;gap:1.2mm}.tags span{background:#fff;border-radius:3mm;padding:.5mm 2mm;font-size:8pt;font-weight:700;color:#d6336c}
.lead{font:600 12.5pt/1.2 Fredoka,FredokaL;text-align:center;color:#2b2118;margin:1.8mm 0}
.box{border-radius:3mm;padding:1.6mm 3mm}.prep{background:#d9f3f5}.prep h2{color:#0d7f8b}
.st{display:flex;gap:2mm;align-items:center;margin-bottom:.9mm}.st i{flex:none;width:7mm;height:7mm;border-radius:50%;color:#fff;font-size:13pt;line-height:7mm;text-align:center;font-style:normal}
.stuck{background:#ff7a45;color:#fff;border-radius:4mm;padding:1.6mm 3mm 2mm;margin-top:1.6mm;color:#2b2118}.stuck h2{display:inline-block;font-size:19pt;line-height:1;color:#fff;transform:rotate(-3deg);background:#d6336c;border-radius:2.5mm;padding:1mm 3mm 1.3mm}.stuck .sub{display:inline-block;margin-right:2.5mm;font-weight:700}
.ar{display:flex;gap:2mm;align-items:center;background:#fff3e3;border-radius:2.5mm;padding:1.1mm 2mm;margin-top:1.2mm}.ar i{flex:none;width:0;height:0;border:3mm solid transparent}.ar .dn{border-top:4.5mm solid #c8372d;margin-top:3mm}.ar .up{border-bottom:4.5mm solid #2c8a4b;margin-bottom:3mm}
.exm{background:#fff0bd}.exm h2{color:#c25a00}.mrow{display:grid;grid-template-columns:repeat(4,1fr);gap:1.5mm;margin:1.5mm 0}.mc{text-align:center;line-height:1.15}.mc b,.mc span{display:block}.mc span{font-size:8pt}.mc .r{color:#c8372d;font-weight:700}.mc .g{color:#1f7a3f;font-weight:700}.mc em{display:inline-block;font-style:normal;font-size:12pt;line-height:6mm;min-width:6mm;height:6mm;border-radius:3mm;background:#fff}
.mini{position:relative;width:18mm;height:18mm;margin:0 auto 2mm;border-radius:2mm;background:var(--c);padding:1.2mm 1.2mm 1.2mm 5.4mm;overflow:hidden}.mini b{position:absolute;left:.4mm;top:.8mm;width:5mm;text-align:center;color:#fff;font-size:15pt;line-height:1}.mini svg{display:block;width:100%;height:100%;border-radius:1.2mm}
.mini.off{transform:rotate(-5deg);outline:.8mm solid #c8372d}.mini.win{outline:.8mm solid #2c8a4b}
.sc{margin-top:1.8mm}.lv{display:grid;grid-template-columns:1fr 1.25fr;gap:2mm}.lv div{border-radius:3mm;padding:1.4mm 2.6mm}.lv h3{font-size:12pt;line-height:1.1}.lv .e{background:#ead7ad}.lv .x{background:#8f2d27;color:#fff}.lv .x h3{color:#ffd98a}.two{margin-top:2mm}
.two{display:grid;grid-template-columns:1fr 1fr;gap:2mm;font-size:8.7pt}.end{background:#dff5dc}.end h2{color:#25803a}.duo{background:#ece0fb}.duo h2{color:#7a3fd0}.fine{font-size:7.4pt;margin-top:1.2mm;text-align:center}`;
const rules = html(`@page{size:297mm 210mm;margin:0}body{width:297mm;height:209.8mm;overflow:hidden;background:#fffaf0}${leafCss}article{zoom:1.4142}`, leaflet); // אותו דף, מוגדל ל-A4
const rulesHalf = html(`@page{size:A4;margin:0}section{position:relative;width:210mm;height:296.8mm;overflow:hidden}${leafCss}
section::after{content:'';position:absolute;top:148.4mm;left:0;width:100%;border-top:.2mm dashed #777}
article::before,article::after{content:'';position:absolute;left:105mm;height:4mm;border-left:.2mm dotted #777}article::before{top:1mm}article::after{bottom:1mm}`, `<section>${leaflet}${leaflet}</section>`);
// לבית דפוס: עותק אחד, A5 לרוחב עם גלישה, בלי קווי חיתוך וקיפול מודפסים
const rulesA5 = html(`@page{size:218mm 156mm;margin:0}section{width:218mm;height:155.8mm;padding:4mm;overflow:hidden;background:#fffaf0}${leafCss}article{height:148mm}`, `<section>${leaflet}</section>`);
const shop = html('@page{size:72mm 72mm;margin:0}section{position:relative;width:72mm;height:72mm;padding:3.5mm;break-after:page;overflow:hidden}section:last-child{break-after:auto}',
  [...people, ...lifts, back].map(c => `<section>${c}</section>`).join(''));

const browser = await chromium.launch(), page = await browser.newPage();
for (const [name, doc] of [['mefanim-a4', a4], ['mefanim-print-shop', shop], ['mefanim-rules', rules], ['mefanim-1-cards', cards], ['mefanim-2-back', backs], ['mefanim-3-rules-half', rulesHalf], ['mefanim-rules-a5', rulesA5]]) {
  await page.setContent(doc, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  const over = await page.evaluate(() => [...document.querySelectorAll('.in,.name,.load,.src,.plate,.l h2,body')].filter(e => (e !== document.body || !document.querySelector('section')) && (e.scrollHeight > e.clientHeight + 2 || e.scrollWidth > e.clientWidth + 1)).map(e => (e.innerText || '').slice(0, 30)));
  if (await page.evaluate(() => [...document.querySelectorAll('.pn')].some(p => p.lastElementChild.getBoundingClientRect().bottom > p.closest('article').getBoundingClientRect().bottom - 5 * 96 / 25.4))) over.push('תחתית דף ההוראות המתקפל');
  if (over.length) throw new Error('תוכן גולש: ' + over.join(' | '));
  await page.pdf({ path: path.join(dir, `${name}.pdf`), preferCSSPageSize: true, printBackground: true });
}
await browser.close();
// חיתוך עמודי בית הדפוס ל-71x71 מדויק, עם קו חיתוך (TrimBox) של 65x65
execFileSync('python3', ['-c', `
import sys, pypdf
from pypdf.generic import RectangleObject as R
w = pypdf.PdfWriter(clone_from=sys.argv[1]); mm = 72 / 25.4
for p in w.pages:
    x, top = 3.5 * mm, float(p.mediabox.height) - 3.5 * mm
    t = (x, top - 65 * mm, x + 65 * mm, top)
    full = R((t[0] - 3 * mm, t[1] - 3 * mm, t[2] + 3 * mm, t[3] + 3 * mm))
    p.mediabox = p.cropbox = p.bleedbox = full; p.trimbox = R(t)
w.write(sys.argv[1])
# אותם עמודים בשני קבצים נפרדים: כל הקלפים, והגב
n = len(w.pages)
for out, pages in ((sys.argv[2], (0, n - 1)), (sys.argv[3], (n - 1, n))):
    part = pypdf.PdfWriter(); part.append(sys.argv[1], pages=pages); part.write(out)
# דף ההוראות: 216x154 עם גלישה, וקו חיתוך של A5 (210x148)
w = pypdf.PdfWriter(clone_from=sys.argv[4]); p = w.pages[0]; top = float(p.mediabox.height) - 4 * mm
p.trimbox = R((4 * mm, top - 148 * mm, 214 * mm, top)); p.mediabox = p.cropbox = p.bleedbox = R((1 * mm, top - 151 * mm, 217 * mm, top + 3 * mm))
w.write(sys.argv[4])`, ...['mefanim-print-shop', 'mefanim-single-cards', 'mefanim-single-back', 'mefanim-rules-a5'].map(f => path.join(dir, `${f}.pdf`))]);
