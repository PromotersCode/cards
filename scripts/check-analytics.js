// בודק מול האתר החי שהמדידה עובדת ולא מדליפה לגוגל קודי שולחן ומזהים מהכתובת. הדיווחים נקלטים כאן ולא נשלחים לגוגל.
//   node scripts/check-analytics.js            הקוד שבאתר החי
//   node scripts/check-analytics.js --local    הקוד שבריפו, על עמודי האתר החי (לפני העלאה)
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const SITE = 'https://menating.store', SECRET = 'SECRETX';
(async () => {
  const proxy = process.env.HTTPS_PROXY, b = await chromium.launch(proxy ? { proxy: { server: proxy } } : {}), c = await b.newContext(), hits = [], errs = [];
  const first = await c.newPage(), id = ((await (await first.goto(SITE + '/ga.js')).text()).match(/G-[A-Z0-9]{6,14}/) || [])[0];
  if (!id) throw new Error('המדידה כבויה: אין מזהה באתר');
  await first.close();
  await c.route(/google-analytics\.com|analytics\.google\.com|doubleclick\.net/, r => {
    const q = r.request(), raw = q.url() + '\n' + (q.postData() || '');
    for (const m of raw.matchAll(/[?&\n]en=([^&\n]*)/g)) hits.push({ event: m[1], page: decodeURIComponent((raw.match(/[?&]dl=([^&]*)/) || [])[1] || ''), from: decodeURIComponent((raw.match(/[?&]dr=([^&\n]*)/) || [])[1] || ''), leak: decodeURIComponent(raw).includes(SECRET) });
    r.fulfill({ status: 204 });
  });
  if (process.argv.includes('--local')) await c.route('**/ga.js', r => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(path.join(__dirname, '../lib/analytics-client.js'), 'utf8').replace("'__GA_ID__'", JSON.stringify(id)) }));
  await Promise.all([`/online.html?utm_source=test&t=${SECRET}`, `/lab.html?g=mefanim&c=${SECRET}`, `/play.html?c=${SECRET}`, `/thanks.html?t=${SECRET}`].map(async u => {
    const p = await c.newPage(); p.on('pageerror', e => errs.push(u + ' ' + e.message));
    await p.goto(SITE + u, { waitUntil: 'load', timeout: 40000 }); await p.waitForTimeout(2500);
    if (/online/.test(u)) await p.evaluate(() => Cart.add('sub-basic'));
    await p.waitForTimeout(6000);
    // מעבר לעמוד הבא: הכתובת הקודמת נשלחת כמקור הכניסה. הדיווחים שנשארו יוצאים בסגירת העמוד
    await Promise.all([p.waitForURL('**/privacy.html', { waitUntil: 'load', timeout: 30000 }), p.evaluate(() => { location.href = '/privacy.html'; })]); await p.waitForTimeout(7000); if (process.argv.includes('--debug')) console.log(p.url(), await p.evaluate(() => [document.referrer, !!window.gtag, !!window.google_tag_manager, document.cookie.length]));
    await p.close({ runBeforeUnload: true });
  }));
  await new Promise(r => setTimeout(r, 1000)); await b.close();
  console.table(hits); console.log('מזהה', id, '· שגיאות בעמודים:', errs);
  const ok = hits.filter(h => h.event === 'page_view').length >= 8 && hits.some(h => h.event === 'add_to_cart') && !hits.some(h => h.leak);
  console.log(ok ? '✓ המדידה עובדת, בלי דליפות' : '✗ יש בעיה'); process.exit(ok ? 0 : 1);
})().catch(e => { console.log(e.message.slice(0, 400)); process.exit(1); });
