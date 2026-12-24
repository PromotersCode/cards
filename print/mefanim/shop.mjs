// תמונות לחנות (1600x1600), מתוך הקלפים האמיתיים שב-mefanim-print-shop.pdf. התיאור לחנות: shop/description.txt.
// הרצה: node print/mefanim/shop.mjs   (צריך Playwright עם Chromium, ו-pdftoppm)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { resolve } from '../omes/logic.mjs';
import { GREATS, STATIONS } from './deck.mjs';
import { WHEEL } from '../../public/lab/mefanim-art.js';
const { chromium } = createRequire(import.meta.url)('playwright');

const dir = import.meta.dirname, out = path.join(dir, 'shop'), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mefanim-'));
fs.mkdirSync(out, { recursive: true });
execFileSync('pdftoppm', ['-r', '220', '-png', path.join(dir, 'mefanim-print-shop.pdf'), path.join(tmp, 'c')]);
const b64 = f => fs.readFileSync(f).toString('base64');
const page = n => `data:image/png;base64,${b64(path.join(tmp, `c-${String(n).padStart(2, '0')}.png`))}`;
// בקובץ לדפוס: 42 קלפי גדולים (צבע אחר צבע), 18 תחנות, והגב
const great = (v, color = 0) => color * 7 + v, BACK = 61, station = i => 43 + i;
const font = (family, weight, file) => ['hebrew', 'latin'].map(s => `@font-face{font-family:'${family}${s === 'latin' ? 'L' : ''}';font-weight:${weight};src:url(data:font/woff2;base64,${b64(path.join(dir, `../sheker/assets/${file}-${s}-${weight}-normal.woff2`))})}`).join('');
const css = `${font('Fredoka', 600, 'fredoka')}${font('Rubik', 400, 'rubik')}
*{box-sizing:border-box;margin:0}body{width:1600px;height:1600px;overflow:hidden;position:relative;font-family:Rubik,RubikL;text-align:center;background:#3a2a1c;color:#f7ecd2}
body.light{background:#f0dcae;color:#3a2a1c}h1{font:600 112px/1.12 Fredoka,FredokaL;color:#e9c46a;padding-top:90px}.light h1{color:#7a2f2a}
p{font-size:50px;line-height:1.35;margin-top:22px}.logo{position:absolute;bottom:62px;left:0;right:0;display:flex;gap:24px;justify-content:center;align-items:center;font:600 68px/1 Fredoka,FredokaL;color:#e9c46a}.logo svg{width:78px}.light .logo{color:#7a2f2a}
/* חותכים את 3 מ"מ הגלישה */
.c{position:absolute;width:calc(var(--w)*1px);aspect-ratio:1;border-radius:calc(var(--w)*.045px);overflow:hidden;box-shadow:0 14px 36px #0007;transform:rotate(var(--r,0deg))}.c img{position:absolute;width:${71 / 65 * 100}%;left:${-3 / 65 * 100}%;top:${-3 / 65 * 100}%}
.t{position:absolute;left:0;right:0;font:600 58px/1.2 Fredoka,FredokaL}.bad{outline:12px solid #c8372d}.good{outline:12px solid #2c8a4b}`;
const card = (n, x, y, w, r = 0, cls = '') => `<div class="c ${cls}" style="left:${x}px;top:${y}px;--w:${w};--r:${r}deg"><img src="${page(n)}"></div>`;
const logo = k => `<div class="logo">${WHEEL(k)}<span>בעגלה</span></div>`, gold = logo('#e9c46a'), red = logo('#7a2f2a');

const cards = [5, 7, 4, 2], st = 6, limit = STATIONS[st][4], r = resolve(cards, limit), sum = cards.reduce((a, b) => a + b);
if (sum <= limit || r.out.length !== 1 || cards[r.out[0]] !== 7 || cards[r.taker] !== 2) throw new Error('הדוגמה בתמונה לא תואמת לחוקים');
const row = (list, y, w, gap) => { const x0 = (1600 - list.length * w - (list.length - 1) * gap) / 2; return list.map((n, i) => card(n, x0 + (list.length - 1 - i) * (w + gap), y, w)).join(''); };

const IMAGES = {
  '1-main': ['', `<h1>7 מגדולי ישראל.<br>עגלה אחת.</h1><p>מי יפנה מקום?</p>${[[BACK, -24], [great(1, 1), -13], [great(4, 2), 13], [great(6, 3), 24]].map(([n, a]) => card(n, 560 + a * 19, 640 + Math.abs(a) * 5, 480, a)).join('')}${card(great(7), 510, 610, 580, -2)}${gold}`],
  '2-greats': ['light', `<h1>מי עולה על העגלה?</h1><p>מהקולמוס של רש״י ועד הגולם מפראג</p>${row([1, 2, 3, 4].map(v => great(v)), 450, 366, 24)}${row([5, 6, 7].map(v => great(v)), 850, 500, 24)}`],
  '3-round': ['', `<h1>תקענו!</h1><p>העגלה נושאת עד ${limit}, ועלו עליה ${sum}</p>${card(station(st), 590, 390, 420)}${row(cards.map((v, i) => great(v, i)), 900, 366, 24)}${gold}`],
  '4-twist': ['light', `<h1>הכבד מפנה מקום.<br>הקל לוקח אותו.</h1>${card(great(7, 1), 850, 500, 610, 4, 'bad')}${card(great(2, 3), 140, 500, 610, -4, 'good')}<div class="t" style="top:1220px;left:800px;color:#c8372d">יורד</div><div class="t" style="top:1220px;right:800px;color:#2c8a4b">2 + 7 = 9 נקודות</div>${red}`],
  '5-stations': ['', `<h1>18 תחנות, 2 רמות</h1><p>ברמה האתגרית הקלפים הכבדים שוקלים כפול</p>${row([station(6)], 370, 560, 0)}${[0, 1].map(k => row([0, 1, 2, 3, 4].map(i => station([0, 1, 2, 3, 4, 8, 9, 11, 16, 17][k * 5 + i])), 965 + k * 312, 296, 16)).join('')}`],
  '6-box': ['light', `<h1>60 קלפים, ויוצאים לדרך</h1><p>2 עד 6 שחקנים · מגיל 7 · כ-10 דקות</p>${[0, 1, 2, 3, 4, 5].map(k => card(great(k + 1, k), 1120 - k * 212, 530 + Math.abs(k - 2.5) * 26, 420, (2.5 - k) * 5)).join('')}<div class="t" style="top:1190px">כל שחקן מקבל את אותם 7 קלפים.<br>הכול תלוי במה שאתם חושבים שהאחרים יעשו.</div>${red}`],
};
if (GREATS.length !== 7) throw new Error('הכותרות כתובות ל-7 דמויות');
const browser = await chromium.launch(), pg = await browser.newPage({ viewport: { width: 1600, height: 1600 } });
for (const [name, [cls, body]] of Object.entries(IMAGES)) {
  await pg.setContent(`<html dir="rtl"><meta charset="utf-8"><style>${css}</style><body class="${cls}">${body}</body></html>`, { waitUntil: 'load' });
  await pg.evaluate(() => document.fonts.ready);
  await pg.screenshot({ path: path.join(out, `${name}.png`) });
}
await browser.close();
fs.rmSync(tmp, { recursive: true });
