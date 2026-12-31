// מה שמנועי חיפוש צריכים: מפת אתר, robots.txt, כתובת קנונית לכל עמוד, וקוד האימות של Search Console (מהניהול, settings/searchconsole)
const fs = require('fs');
const path = require('path');
const store = require('./store');

const SITE = 'https://menating.store';
// העמודים שרוצים שיופיעו בגוגל. עמוד חדש שמיועד לציבור מוסיפים כאן
const PAGES = ['/', '/mezuzot.html', '/online.html', '/organizations.html',
  '/play.html', '/avarnu.html', '/kings.html', '/wars.html', '/pampam.html', '/tarmil.html', '/dla.html', '/klasbit.html',
  '/solo/', '/sheker/', '/quizzes/', '/parasha/', '/tanach/', '/aramit/', '/gedolim/', '/zionut/', '/chemistry/', '/physics/', '/olim-leyerushalayim/', '/arcade/', '/yehe-munach.html', '/privacy.html'];
const LISTED = new Set(PAGES);

// לא חוסמים את /api: משם נטענים המוצרים, ובלי זה גוגל רואה חנות ריקה
const robots = () => `User-agent: *\nDisallow: /admin/\n\nSitemap: ${SITE}/sitemap.xml\n`;
// products: כתובות עמודי המוצרים, כבר מקודדות
const sitemap = (products = []) => `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[...PAGES, ...products].map(p => `  <url><loc>${SITE}${p}</loc></url>`).join('\n')}\n</urlset>\n`;
// הכתובת הרשמית של העמוד, כדי שקישורי הזמנה עם קוד שולחן לא ייחשבו עמודים נפרדים
function canonical(p) { const c = p.replace(/index\.html$/, ''); return LISTED.has(c) ? SITE + c : null; }

let cache = null, cachedAt = 0, home = null;
async function get() {
  if (cache && Date.now() - cachedAt < 30000) return cache;
  try { cache = { code: String((await store.getSettings('searchconsole'))?.code || '') }; cachedAt = Date.now(); }
  catch (e) { console.error('[searchconsole]', e.message); return cache || { code: '' }; } // תקלה רגעית לא מוחקת את האימות
  return cache;
}
async function save(b = {}) {
  const raw = String(b.code || '').trim(), bad = m => Object.assign(new Error(m), { isUser: true });
  if (/^google-site-verification\s*=/.test(raw)) throw bad('זה הקוד לשיטת ה-DNS. ב-Search Console בחרו "תג HTML" והעתיקו את התג משם');
  const code = (raw.match(/content\s*=\s*["']([^"']+)["']/) || [])[1] || raw;
  if (code && !/^[\w-]{20,100}$/.test(code)) throw bad('הקוד לא מזוהה. העתיקו את כל התג מ-Search Console, הוא מתחיל ב-<meta name="google-site-verification"');
  await store.saveSettings('searchconsole', { code, updated_at: new Date().toISOString() });
  cache = null;
  return get();
}
// עמוד הבית עם תג האימות. בלי קוד מחזיר null, והקובץ מוגש כרגיל
async function homePage() {
  const { code } = await get();
  if (!code) return null;
  if (!home || process.env.DB === 'local') home = fs.readFileSync(path.join(__dirname, '..', 'public', 'index.html'), 'utf8');
  return home.replace('</head>', `<meta name="google-site-verification" content="${code}">\n</head>`);
}
module.exports = { get, save, robots, sitemap, canonical, homePage, PAGES };
