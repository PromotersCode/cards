const express = require('express');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');

const store = require('./lib/store');
const images = require('./lib/images');
const { listSections, addSection, MAIN, sectionOf, validSection } = require('./lib/sections');
const { quote, publicProduct, toAgorot, isOnSale, userError } = require('./lib/pricing');
const shippingSettings = require('./lib/shipping');
const analytics = require('./lib/analytics');
const seo = require('./lib/seo');
const productPage = require('./lib/product-page');
const { parseVideo } = require('./lib/video');
const grow = require('./lib/grow');
const hyp = require('./lib/hyp');
const sumit = require('./lib/sumit');
const members = require('./lib/members');
const dla = require('./lib/dla');
const klasbit = dla.makeTable('klasbit', require('./public/games/klasbit-data.json'));
const payments = require('./lib/payments');
const auth = require('./lib/auth');
const mailer = require('./lib/mailer');
const games = require('./lib/games');
const pampam = require('./lib/pampam');
const lab = require('./lib/lab/engine');
const {setManorAssetHeaders, manorAssetBase} = require('./lib/manor-assets');
const quizdata = require('./lib/quizdata');
const quizlive = require('./lib/quizlive');
const weekly = require('./lib/weekly');
const quizrace = require('./lib/quizrace');

const app = express();
app.set('trust proxy', true); // Cloud Run יושב מאחורי פרוקסי של גוגל
app.disable('x-powered-by');
app.use(express.json({ limit: '200kb' }));
app.use(express.urlencoded({ extended: true, limit: '200kb' }));
app.use((req, res, next) => {
  req.body ??= {};
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  const canon = seo.canonical(req.path);
  if (canon) res.setHeader('Link', `<${canon}>; rel="canonical"`);
  next();
});

app.get('/healthz', (req, res) => res.send('ok'));
app.get('/ga.js', async (req, res) => res.type('js').set('Cache-Control', 'public, max-age=300').send(await analytics.script()));
app.get('/robots.txt', (req, res) => res.type('text/plain').set('Cache-Control', 'public, max-age=3600').send(seo.robots()));
app.get('/sitemap.xml', async (req, res) => {
  const products = (await store.listProducts({ activeOnly: true })).map(productPage.pathOf);
  res.type('application/xml').set('Cache-Control', 'public, max-age=3600').send(seo.sitemap([...products,...(await listSections()).filter(s=>s.page.startsWith("/category/")).map(x=>x.page)]));
});
app.get('/category/:id', async (req,res)=>{
  const list=await listSections(), item=list.find(x=>x.id===req.params.id);
  if(!item)return res.status(404).send('המחלקה לא נמצאה');
  if(!item.page.startsWith('/category/'))return res.redirect(item.page);
  res.type('html').send(require('./lib/category-page')(item,list));
});
// עמוד לכל מוצר
app.get('/product/:id{/:slug}', async (req, res) => {
  const id = req.params.id, p = /^[\w-]{1,128}$/.test(id) ? await store.getProduct(id) : null;
  if (!p || !p.active) return res.status(404).type('html').send(productPage.missing());
  const right = productPage.pathOf(p), q = req.originalUrl.indexOf('?');
  if (req.path !== right) return res.redirect(301, right + (q < 0 ? '' : req.originalUrl.slice(q)));
  res.type('html').set('Cache-Control', 'public, max-age=0').send(productPage.render(p, await store.listProducts({ activeOnly: true }), await listSections()));
});
// עמוד הבית: עם קוד האימות של Search Console, אם הוזן בניהול
app.get(['/', '/index.html'], async (req, res, next) => {
  const html = await seo.homePage();
  if (!html) return next();
  res.type('html').set('Cache-Control', 'public, max-age=0').send(html);
});
app.get('/uploads/:name', images.serveImage);
// הכתובת הקודמת של עמוד המזוזות
app.get('/epoxy.html', (req, res) => res.redirect(301, '/mezuzot.html'));
// וריאציות של אחשלו (מלכי יהודה, מלחמות ישראל) רצות על אותו עמוד של אחשלו, עם קלפים ואיורים משלהן
const achPages = {};
for (const [page, theme, title] of [['kings', 'kings', 'אחשלו: מלכי יהודה'], ['wars', 'wars', 'אחשלו: מלחמות ישראל'], ['avarnu', 'avarnu', 'עברנו']]) {
  app.get(`/${page}.html`, (req, res) => {
    if (!achPages[page] || process.env.DB === 'local') {
      achPages[page] = require('fs').readFileSync(path.join(__dirname, 'public', 'play.html'), 'utf8')
        .replace('<html lang="he" dir="rtl">', `<html lang="he" dir="rtl" data-theme="${theme}">`)
        .replace(/<title>.*?<\/title>/, `<title>${title} אונליין | מנאטינג - חנות קלפים</title>`)
        .replace(/<meta name="description" content=".*?">/, `<meta name="description" content="${title}: משחק הקלפים של מנאטינג. פותחים שולחן, שולחים קוד, וכל אחד משחק מהטלפון שלו.">`);
    }
    res.type('html').set('Cache-Control', 'no-cache').send(achPages[page]);
  });
}

// תרמיל ומקל רץ על אותו עמוד של פעם פעם, עם חפיסה, צבעים וטקסטים משלו
let tarmilPage;
app.get('/tarmil.html', (req, res) => {
  if (!tarmilPage || process.env.DB === 'local') {
    tarmilPage = require('fs').readFileSync(path.join(__dirname, 'public', 'pampam.html'), 'utf8')
      .replace('<html lang="he" dir="rtl">', '<html lang="he" dir="rtl" data-deck="tarmil">')
      .replace(/<title>.*?<\/title>/, '<title>תרמיל ומקל אונליין | מנאטינג - חנות קלפים</title>')
      .replace(/<meta name="description" content=".*?">/, '<meta name="description" content="תרמיל ומקל: משחק המהירות של מנאטינג עם מקומות בארץ. פותחים שולחן, שולחים קוד, וכל אחד מחפש מהטלפון שלו את המקום שמופיע בשני הקלפים.">')
      .replace('/games/pampam-data.js', '/games/tarmil-data.js');
  }
  res.type('html').set('Cache-Control', 'no-cache').send(tarmilPage);
});
// קלאסביט משתמש באותו עמוד של דְלֹאיָדַע; העמוד בוחר חבילה לפי הכתובת
const klasbitPage = () => require('fs').readFileSync(path.join(__dirname, 'public', 'dla.html'), 'utf8')
  .replace(/<title>[^<]*<\/title>/, '<title>קלאסביט אונליין | מנאטינג</title>')
  .replace(/<meta name="description" content="[^"]*">/, '<meta name="description" content="קלאסביט אונליין: משחק קלפים של פתגמים וביטויים קלאסיים. מסובבים את הקלפים, מרכיבים פתגמים כמו &quot;מעז יצא מתוק&quot; ו&quot;אין חדש תחת השמש&quot;, וכל אחד משחק מהטלפון שלו.">')
  .replace('<meta name="theme-color" content="#14284F">', '<meta name="theme-color" content="#1D3557">');
let klasbitHtml = null;
app.get('/klasbit.html', (req, res) => { if (!klasbitHtml || process.env.DB === 'local') klasbitHtml = klasbitPage(); res.type('html').send(klasbitHtml); });
// Precompressed bundle: avoid CPU work at request time and send the much
// smaller representation only to browsers that accept gzip. Keep the normal
// static route for older clients, with the same immutable cache policy.
app.get('/lab/manor-world-v11.js', (req, res, next) => {
  res.vary('Accept-Encoding');
  if (!req.get('Accept-Encoding') || !req.acceptsEncodings('gzip')) return next();
  res.type('text/javascript').set('Content-Encoding', 'gzip');
  res.sendFile(path.join(__dirname, 'public', 'lab', 'manor-world-v11.js.gz'), {maxAge: '1y', immutable: true, acceptRanges: false});
});
app.use(express.static(path.join(__dirname, 'public'), {setHeaders: setManorAssetHeaders}));

// מייל לבעלי החנות אחרי תשלום. לא מעכב ולא מפיל את התשובה ל-Grow
async function orderPaidEmail(token, req, test, extra = {}) {
  try {
    const o = await store.getOrder(token);
    if (o && !extra.pendingBit && o.status === 'paid') {
      try { await members.creditOrder(o); } catch (e) { console.error('[order subscription credit]', o.number, e.message); }
    }
    if (o) await mailer.notifyOrder(o, { test, adminUrl: baseUrl(req) + '/admin', ...extra });
  } catch (e) { console.error('[order mail]', e.message); }
}

const baseUrl = req => (process.env.BASE_URL || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');

// ───────────────────────── משחקים אונליין ─────────────────────────
// קישור קצר לשולחן: menating.store/g/K7Q4M
app.get('/g/:code', async (req, res) => {
  const code = games.cleanCode(req.params.code);
  const g = await store.getGame(code).catch(() => null);
  const ach = { kings: 'kings', wars: 'wars', avarnu: 'avarnu' }[g?.theme] || 'play';
  if (g?.game === 'dla' || g?.game === 'klasbit') return res.redirect(`/${g.game}.html?c=${code}`);
  if (g?.game === 'quizlive') return res.redirect(`/quizzes/live.html?c=${code}`);
  if (String(g?.game || '').startsWith('lab-')) return res.redirect(`/lab.html?g=${g.game.slice(4)}&c=${code}`);
  res.redirect(`/${g?.game === 'pampam' ? (g.deck === 'tarmil' ? 'tarmil' : 'pampam') : ach}.html?c=${code}`);
});
// שעון השרת, לסנכרון רגע החשיפה בין הטלפונים
app.get('/api/time', (req, res) => { res.setHeader('Cache-Control', 'no-store'); res.json({ now: Date.now() }); });
app.use('/api/games', (req, res, next) => { res.setHeader('Cache-Control', 'no-store'); next(); });
// מזהה השחקן נשלח בכותרת: "pid.secret"
const player = req => { const [pid, secret] = String(req.get('x-player') || '').split('.'); return { pid, secret }; };
const gameHits = new Map();
// ── מנויים: פתיחת שולחן דורשת חשבון, והתחלת משחק מורידה מהיתרה של מי שפתח (כשהחיוב פעיל בניהול) ──
const needLogin = () => Object.assign(new Error('כדי לפתוח שולחן ולהתחיל משחק צריך להתחבר לחשבון המנוי'), { isUser: true, status: 401, need: 'login' });
// key: המשחק שהשולחן נפתח בו. משחק שהמחיר שלו 0 פתוח לכולם, גם בלי חשבון
async function requireMemberIfPaid(req, key) {
  const s = await members.settings();
  if (s.enabled && (s.games[key] || 0) > 0 && !members.memberFromReq(req)) throw needLogin();
}
async function paidStart(code, req, run) {
  const s = await members.settings();
  const g = s.enabled ? await store.getGame(code) : null;
  const price = g ? s.games[members.gameKey(g)] || 0 : 0;
  // רק מי שפתח את השולחן מתחיל משחק. אם זה מישהו אחר, המנוע כבר יחזיר את השגיאה המתאימה
  // לא מחייבים כשהמהלך ממילא ייכשל (המשחק כבר רץ, או שאין עדיין 2 שחקנים), כדי שלא יופיעו חיוב והחזר מיותרים
  if (!price || g.host !== player(req).pid || g.status === 'playing' || (g.players || []).length < 2) return run();
  const mid = members.memberFromReq(req);
  if (!mid) throw needLogin();
  const key = `${code}-v${g.version}`;
  const name = members.GAMES.find(x => x.key === members.gameKey(g)).name;
  const c = await members.charge(mid, price, key, `${name} · שולחן ${code}`);
  try { return await run(); }
  catch (e) { if (c.charged) await members.refundCharge(mid, key, `ביטול: המשחק לא התחיל (שולחן ${code})`); throw e; }
}
app.post('/api/games', async (req, res) => {
  const ip = req.ip, t = Date.now(), hits = (gameHits.get(ip) || []).filter(x => t - x < 3600e3);
  if (hits.length >= 30) return res.status(429).json({ error: 'פתחתם הרבה שולחנות. נסו שוב בעוד שעה' });
  gameHits.set(ip, [...hits, t]);
  if (gameHits.size > 5000) gameHits.clear();
  await requireMemberIfPaid(req, members.gameKey({ game: 'achshelo', theme: req.body.theme }));
  res.json(await games.create(req.body));
});
app.post('/api/games/:code/join', async (req, res) => res.json(await games.join(req.params.code, req.body)));
app.get('/api/games/:code', async (req, res) => res.json(await games.view(req.params.code, player(req), req.query.v)));
// משחקי המעבדה (מדע והיסטוריה, 2 עד 6 שחקנים): מנוע אחד, כל משחק הוא מודול ב-lib/lab
app.use('/api/lab', (req, res, next) => { res.setHeader('Cache-Control', 'no-store'); next(); });
app.get('/api/lab/games', async (req, res) => {
  const s = await members.settings();
  res.json({ enabled: s.enabled, manorAssetBase: manorAssetBase(), games: lab.list().map(g => ({ ...g, price: s.enabled ? s.games[g.key] || 0 : 0 })) });
});
app.post('/api/lab/new/:id', async (req, res) => {
  const ip = req.ip, t = Date.now(), hits = (gameHits.get(ip) || []).filter(x => t - x < 3600e3);
  if (hits.length >= 30) return res.status(429).json({ error: 'פתחתם הרבה שולחנות. נסו שוב בעוד שעה' });
  gameHits.set(ip, [...hits, t]);
  await requireMemberIfPaid(req, 'lab-' + String(req.params.id).replace(/[^a-z]/g, ''));
  res.json(await lab.create('lab-' + String(req.params.id).replace(/[^a-z]/g, ''), req.body));
});
app.post('/api/lab/:code/join', async (req, res) => res.json(await lab.join(req.params.code, req.body)));
app.get('/api/lab/:code', async (req, res) => res.json(await lab.view(req.params.code, player(req), req.query.v)));
for (const action of ['start', 'rematch']) {
  app.post(`/api/lab/:code/${action}`, async (req, res) => {
    const code = lab.cleanCode(req.params.code);
    await paidStart(code, req, () => lab[action](code, player(req), req.body));
    res.json(await lab.view(code, player(req)));
  });
}
app.post('/api/lab/:code/act', async (req, res) => {
  const code = lab.cleanCode(req.params.code);
  await lab.act(code, player(req), req.body.action);
  res.json(await lab.view(code, player(req)));
});
// ── חידונים חברתיים: חינם ובלי הרשמה, כמו שאר החידונים ──
app.use(['/api/live', '/api/weekly', '/api/race'], (req, res, next) => { res.setHeader('Cache-Control', 'no-store'); next(); });
const quizHits = new Map();
const quizLimit = req => {
  const t = Date.now(), hits = (quizHits.get(req.ip) || []).filter(x => t - x < 3600e3);
  if (hits.length >= 30) throw Object.assign(new Error('פתחתם הרבה חידונים. נסו שוב בעוד שעה'), { isUser: true, status: 429 });
  if (quizHits.size > 5000) quizHits.clear();
  quizHits.set(req.ip, [...hits, t]);
};
app.get('/api/live/catalog', (req, res) => res.json(quizdata.catalog()));
app.post('/api/live', async (req, res) => { quizLimit(req); res.json(await quizlive.create(req.body)); });
app.post('/api/live/:code/join', async (req, res) => res.json(await quizlive.join(req.params.code, req.body)));
app.get('/api/live/:code', async (req, res) => res.json(await quizlive.view(req.params.code, player(req), req.query.v)));
app.post('/api/live/:code/:action', async (req, res) => {
  await quizlive.act(req.params.code, player(req), req.params.action, req.body);
  res.json(await quizlive.view(req.params.code, player(req)).catch(e => (e.status === 403 ? { left: true } : Promise.reject(e))));
});
app.get('/api/weekly', async (req, res) => res.json(await weekly.current()));
app.post('/api/weekly/check', async (req, res) => res.json(await weekly.check(req.body)));
app.post('/api/weekly/groups', async (req, res) => { quizLimit(req); res.json(await weekly.create(req.body)); });
app.get('/api/weekly/groups/:code/name', async (req, res) => res.json(await weekly.peek(req.params.code)));
app.post('/api/weekly/groups/:code/join', async (req, res) => res.json(await weekly.join(req.params.code, req.body)));
app.get('/api/weekly/groups/:code', async (req, res) => res.json(await weekly.view(req.params.code, player(req))));
app.post('/api/weekly/groups/:code/submit', async (req, res) => res.json(await weekly.submit(req.params.code, player(req), req.body)));
app.post('/api/weekly/groups/:code/remove', async (req, res) => res.json(await weekly.remove(req.params.code, player(req), req.body.pid)));
app.post('/api/race', async (req, res) => { quizLimit(req); res.json(await quizrace.create(req.body)); });
app.get('/api/race/:code/about', async (req, res) => res.json(await quizrace.peek(req.params.code)));
app.post('/api/race/:code/join', async (req, res) => res.json(await quizrace.join(req.params.code, req.body)));
app.get('/api/race/:code', async (req, res) => res.json(await quizrace.view(req.params.code, player(req))));
app.post('/api/race/:code/ask', async (req, res) => res.json(await quizrace.ask(req.params.code, player(req))));
app.post('/api/race/:code/answer', async (req, res) => res.json(await quizrace.answer(req.params.code, player(req), req.body)));
app.post('/api/race/:code/reveal', async (req, res) => { await quizrace.reveal(req.params.code, player(req)); res.json(await quizrace.view(req.params.code, player(req))); });
app.post('/api/race/:code/remove', async (req, res) => { await quizrace.remove(req.params.code, player(req), String(req.body.pid)); res.json(await quizrace.view(req.params.code, player(req))); });
// פעם פעם
app.use('/api/pam', (req, res, next) => { res.setHeader('Cache-Control', 'no-store'); next(); });
app.post('/api/pam', async (req, res) => {
  const ip = req.ip, t = Date.now(), hits = (gameHits.get(ip) || []).filter(x => t - x < 3600e3);
  if (hits.length >= 30) return res.status(429).json({ error: 'פתחתם הרבה שולחנות. נסו שוב בעוד שעה' });
  gameHits.set(ip, [...hits, t]);
  await requireMemberIfPaid(req, req.body.deck === 'tarmil' ? 'tarmil' : 'pampam');
  res.json(await pampam.create(req.body));
});
app.post('/api/pam/:code/join', async (req, res) => res.json(await pampam.join(games.cleanCode(req.params.code), req.body)));
app.get('/api/pam/:code', async (req, res) => res.json(await pampam.view(games.cleanCode(req.params.code), player(req), req.query.v)));
app.post('/api/pam/:code/answer', async (req, res) => res.json(await pampam.answer(games.cleanCode(req.params.code), player(req), req.body)));
for (const action of ['start', 'rematch', 'stop']) {
  app.post(`/api/pam/:code/${action}`, async (req, res) => {
    const code = games.cleanCode(req.params.code);
    const run = () => pampam[action](code, player(req), req.body);
    await (action === 'stop' ? run() : paidStart(code, req, run));
    res.json(await pampam.view(games.cleanCode(req.params.code), player(req)));
  });
}
// דְלֹאיָדַע וקלאסביט: אותו מנוע, חבילת נתונים אחרת
for (const T of [dla, klasbit]) {
  const base = '/api/' + T.game;
  app.use(base, (req, res, next) => { res.setHeader('Cache-Control', 'no-store'); next(); });
  app.post(base, async (req, res) => {
    const ip = req.ip, t = Date.now(), hits = (gameHits.get(ip) || []).filter(x => t - x < 3600e3);
    if (hits.length >= 30) return res.status(429).json({ error: 'פתחתם הרבה שולחנות. נסו שוב בעוד שעה' });
    gameHits.set(ip, [...hits, t]);
    await requireMemberIfPaid(req, T.game);
    res.json(await T.create(req.body));
  });
  app.post(base + '/:code/join', async (req, res) => res.json(await T.join(req.params.code, req.body)));
  app.get(base + '/:code', async (req, res) => res.json(await T.view(req.params.code, player(req), req.query.v)));
  for (const action of ['start', 'rematch', 'move', 'leave']) {
    app.post(`${base}/:code/${action}`, async (req, res) => {
      const code = T.cleanCode(req.params.code);
      const run = () => T[action](code, player(req), req.body);
      await (action === 'start' || action === 'rematch' ? paidStart(code, req, run) : run());
      res.json(await T.view(code, player(req)));
    });
  }
}
for (const action of ['start', 'play', 'discard', 'skip', 'rematch']) {
  app.post(`/api/games/:code/${action}`, async (req, res) => {
    const run = () => games[action](req.params.code, player(req), req.body);
    await (action === 'start' || action === 'rematch' ? paidStart(games.cleanCode(req.params.code), req, run) : run());
    res.json(await games.view(req.params.code, player(req)));
  });
}

// ───────────────────────── חנות (ציבורי) ─────────────────────────

function whatsappNumber(value) {
  const n=String(value||'').replace(/[\s+()-]/g,'').replace(/^00/,'').replace(/^05/,'9725');
  if(n && !/^9725\d{8}$/.test(n))throw userError('יש להזין מספר נייד ישראלי תקין');
  return n;
}
async function supportPhone(){
  const saved=await store.getSettings('shopWhatsapp');
  return saved?.number ?? '972523003875';
}

app.get('/api/config', async (req, res) => {
  res.json({
    paymentMethods: await payments.enabledMethods(), mode: (await payments.isMock()) ? 'mock' : await payments.provider(), storeName: process.env.STORE_NAME || 'מנאטינג',
    sections: (await listSections()).map(({ id, name, short, page }) => ({ id, name, short, page })),
    ...(await shippingSettings.get().then(sh => ({ shipping: { fee: sh.fee, freeOver: sh.freeOver }, pickup: sh.pickupEnabled ? { location: sh.pickupLocation } : null }))),
    contact: { phone: process.env.CONTACT_PHONE || '', email: process.env.CONTACT_EMAIL || '', whatsapp: await supportPhone() },
  });
});

// טופס צור קשר. הגבלה פשוטה: עד 5 הודעות ל-10 דקות מכל כתובת
const contactHits = new Map();
app.post('/api/contact', async (req, res) => {
  const b = req.body;
  if (b.website) return res.json({ ok: true }); // מלכודת לבוטים: שדה מוסתר שאדם לא ממלא
  const now = Date.now(), ip = req.ip || '';
  const hits = (contactHits.get(ip) || []).filter(t => now - t < 10 * 60 * 1000);
  if (hits.length >= 5) throw userError('שלחתם כמה הודעות ברצף. נסו שוב בעוד כמה דקות.');
  if (contactHits.size > 5000) contactHits.clear();
  const name = String(b.name || '').trim().slice(0, 100);
  const phone = String(b.phone || '').replace(/[^\d+]/g, '').slice(0, 20);
  const email = String(b.email || '').trim().slice(0, 200);
  const message = String(b.message || '').trim().slice(0, 3000);
  if (!name) throw userError('נשמח לדעת איך קוראים לכם');
  if (!message) throw userError('כתבו לנו מה תרצו לשאול');
  if (!phone && !email) throw userError('השאירו טלפון או אימייל כדי שנוכל לחזור אליכם');
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw userError('כתובת אימייל לא תקינה');
  hits.push(now); contactHits.set(ip, hits);
  await store.createMessage({ name, phone, email, message });
  // ההודעה כבר נשמרה, אז תקלה במייל לא מפילה את הטופס
  try { await mailer.notifyContact({ name, phone, email, message }); } catch (e) { console.error('[contact mail]', e.message); }
  res.json({ ok: true });
});

app.get('/api/products', async (req, res) => {
  const category = req.query.category ? String(req.query.category) : '';
  const section = req.query.section ? String(req.query.section) : '';
  const q = req.query.q ? String(req.query.q).toLowerCase() : '';
  const list = (await store.listProducts({ activeOnly: true }))
    .filter(p => !section || sectionOf(p) === section)
    .filter(p => !category || p.category === category)
    .filter(p => !q || (p.name + ' ' + p.description).toLowerCase().includes(q));
  res.json(list.map(p => ({ ...publicProduct(p), url: productPage.pathOf(p) })));
});

app.get('/api/categories', async (req, res) => {
  const cats = new Set((await store.listProducts({ activeOnly: true })).map(p => p.category).filter(Boolean));
  res.json([...cats].sort((a, b) => a.localeCompare(b, 'he')));
});

app.get('/api/products/:id', async (req, res) => {
  const p = await store.getProduct(req.params.id);
  if (!p || !p.active) return res.status(404).json({ error: 'המוצר לא נמצא' });
  res.json(publicProduct(p));
});

// איסוף עצמי — רק אם לא כובה
const pickupOk = async d => (d === 'pickup' && (await shippingSettings.get()).pickupEnabled ? 'pickup' : 'ship');

app.post('/api/cart/quote', async (req, res) => {
  res.json(await quote(req.body.items, req.body.couponCode, await pickupOk(req.body.delivery)));
});

app.post('/api/checkout', async (req, res) => {
  const { items, couponCode, method, customer = {} } = req.body;
  const delivery = await pickupOk(req.body.delivery);
  if (!(await payments.enabledMethods()).includes(method)) throw userError('אמצעי תשלום לא זמין');

  const fullName = String(customer.fullName || '').trim().replace(/\s+/g, ' ').slice(0, 100);
  const phone = String(customer.phone || '').replace(/[\s-]/g, '');
  const email = String(customer.email || '').trim().slice(0, 200);
  const address = String(customer.address || '').trim().slice(0, 300);
  const notes = String(customer.notes || '').trim().slice(0, 500);
  if (fullName.split(' ').length < 2) throw userError('יש למלא שם מלא (שם פרטי ושם משפחה)');
  if (!/^05\d{8}$/.test(phone)) throw userError('מספר נייד לא תקין');
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw userError('כתובת אימייל לא תקינה');
  const q = await quote(items, couponCode, delivery);
  if (q.delivery === 'ship' && !address) throw userError('יש למלא כתובת למשלוח');
  if (q.hasSubs && !email) throw userError(q.lines.some(l => l.digital && !l.bonus) ? 'יש למלא אימייל: המנוי נטען לחשבון של המייל הזה' : 'יש למלא אימייל: המנים שקיבלתם במתנה למשחקי האונליין נטענים לחשבון של המייל הזה');
  if (q.couponError) throw userError(q.couponError);
  if (q.total <= 0) throw userError('סכום ההזמנה לא תקין');

  const token = crypto.randomBytes(16).toString('hex');
  const number = await store.createOrder(token, {
    customer_name: fullName, phone, email, notes, delivery: q.delivery,
    address: q.delivery === 'digital' ? 'מנוי דיגיטלי, בלי משלוח' : q.delivery === 'pickup' ? `איסוף עצמי — ${(await shippingSettings.get()).pickupLocation}` : address,
    subtotal: q.subtotal, discount: q.discount, shipping: q.shipping, total: q.total,
    coupon_code: q.coupon?.code || null, payment_method: method,
    items: q.lines.map(l => ({ product_id: l.productId, ...(l.bundle ? {bundle:l.bundle} : {}), name: l.name, unit_price: l.unitPrice, qty: l.qty, ...(l.digital ? { sub_value: l.subValue } : {}), ...(l.bonus ? { bonus: true } : {}) })),
  });
  const order = { ...(await store.getOrder(token)), public_token: token, id: number };

  // Grow מצפה שסכום הפריטים יהיה שווה לסכום הכולל, אז כשיש הנחה או משלוח נשלח רק את הסכום הכולל
  const sendItems = q.discount === 0 && q.shipping === 0 ? q.lines.filter(l => !l.bonus) : [];
  try {
    const p = await payments.createPayment({ order, items: sendItems, method, baseUrl: baseUrl(req) });
    await store.updateOrder(token, { grow_process_id: p.processId, grow_process_token: p.processToken });
    // ביט ידני: ההזמנה ממתינה לאישור שלכם, אז שולחים מייל כבר עכשיו
    if (method === 'bitmanual') orderPaidEmail(token, req, false, { pendingBit: true });
    res.json({ paymentUrl: p.url, orderToken: token });
  } catch (e) {
    await store.updateOrder(token, { status: 'cancelled' });
    console.error('[checkout]', e.message);
    throw userError('לא הצלחנו לפתוח את דף התשלום. נסו שוב בעוד רגע.');
  }
});

// עמוד תודה: הלקוח רואה רק את הסטטוס והסיכום של ההזמנה שלו
app.get('/api/orders/:token', async (req, res) => {
  const o = await store.getOrder(req.params.token);
  if (!o) return res.status(404).json({ error: 'ההזמנה לא נמצאה' });
  const out = { id: o.number, status: o.status, delivery: o.delivery || 'ship', hasSubs: o.items.some(i => i.sub_value), email: o.items.some(i => i.sub_value) ? o.email : undefined, pickupLocation: o.delivery === 'pickup' ? String(o.address || '').replace(/^איסוף עצמי — /, '') : undefined, total: o.total, subtotal: o.subtotal, discount: o.discount, shipping: o.shipping,
    paymentMethod: o.payment_method, items: o.items.map(({ name, unit_price, qty }) => ({ name, unit_price, qty })) };
  if (o.payment_method === 'bitmanual') {
    const bm = await payments.bitManual();
    out.bit = { phone: bm.phone, name: bm.name, reported: !!o.bit_reported_at };
  }
  res.json(out);
});

// הלקוח לוחץ "העברתי בביט" — רק סימון לבעל החנות, ההזמנה עדיין ממתינה לאישור
app.post('/api/orders/:token/bit-reported', async (req, res) => {
  const o = await store.getOrder(req.params.token);
  if (!o || o.payment_method !== 'bitmanual') return res.status(404).json({ error: 'ההזמנה לא נמצאה' });
  if (o.status === 'pending' && !o.bit_reported_at) await store.updateOrder(o.id, { bit_reported_at: new Date().toISOString() });
  res.json({ ok: true });
});

// עדכון שרת-לשרת מ-Grow אחרי תשלום מוצלח
app.post('/api/grow/notify', async (req, res) => {
  const n = grow.parseNotification(req.body);
  const o = (await store.findOrderByProcessId(n.processId)) || (n.orderToken ? await store.getOrder(n.orderToken) : null);

  // אימות: processToken ידוע רק לשרת שלנו ול-Grow, והסכום חייב להתאים להזמנה
  const tokenOk = o && o.grow_process_token && n.processToken === o.grow_process_token;
  const sumOk = o && n.sum != null && Math.round(Number(n.sum) * 100) === o.total;
  if (!tokenOk || !sumOk) {
    console.warn('[grow notify] נדחה', { processId: n.processId, tokenOk: !!tokenOk, sumOk: !!sumOk });
    return res.status(400).send('rejected');
  }
  // markPaid מחזיר true רק בפעם הראשונה, כך שעדכון כפול מ-Grow לא ישלח שני מיילים
  if (await store.markPaid(o.id, n)) await orderPaidEmail(o.id, req, false);
  try { await grow.approveTransaction(req.body); } catch (e) { console.error('[grow approve]', e.message); }
  res.send('ok');
});

// חזרה מדף התשלום של Hyp. הכתובת הזו מוגדרת בפורטל של Hyp כ"דף הצלחה"
app.get('/api/hyp/return', async (req, res) => {
  const raw = req.originalUrl.split('?')[1] || '';
  let r;
  try { r = await hyp.verifyReturn(raw); } catch (e) { console.error('[hyp return]', e.message); }
  const o = r?.orderToken ? await store.getOrder(r.orderToken) : null;
  if (!o) { console.warn('[hyp return] הזמנה לא נמצאה', { code: r?.code }); return res.redirect('/cart.html?cancelled=1'); }
  const sumOk = r.amount != null && Math.round(Number(r.amount) * 100) === o.total;
  if (r.ok && sumOk) {
    if (await store.markPaid(o.id, { transactionId: r.transactionId, asmachta: r.asmachta })) await orderPaidEmail(o.id, req, false);
    return res.redirect(`/thanks.html?t=${o.id}`);
  }
  // כבר סומנה כשולמה (למשל רענון של הדף) — מציגים תודה
  if (o.status === 'paid' || o.status === 'shipped') return res.redirect(`/thanks.html?t=${o.id}`);
  console.warn('[hyp return] לא אושר', { order: o.number, code: r.code, verify: r.verifyCode, sumOk });
  res.redirect('/cart.html?cancelled=1');
});

// חזרה מדף התשלום של SUMIT. הכתובת נשלחת אליהם עם כל הזמנה, אין צורך להגדיר אותה אצלם
app.get('/api/sumit/return', async (req, res) => {
  const o = await store.getOrder(String(req.query.t || ''));
  if (!o) return res.redirect('/cart.html?cancelled=1');
  if (o.status === 'paid' || o.status === 'shipped') return res.redirect(`/thanks.html?t=${o.id}`);
  let r = null;
  try { r = await sumit.verifyPayment(req.query['OG-PaymentID']); } catch (e) { console.error('[sumit return]', e.message); }
  const sumOk = r?.amount != null && Math.round(Number(r.amount) * 100) === o.total;
  // התשלום חייב להיות שייך להזמנה הזו (המזהה שלנו נשמר אצלם כ-ExternalIdentifier)
  const mine = !r?.externalId || r.externalId === o.id;
  if (r?.ok && sumOk && mine && (r.currency == null || r.currency === 0)) {
    if (await store.markPaid(o.id, { transactionId: 'sumit-' + r.paymentId, asmachta: r.authNumber })) await orderPaidEmail(o.id, req, false);
    return res.redirect(`/thanks.html?t=${o.id}`);
  }
  console.warn('[sumit return] לא אושר', { order: o.number, ok: r?.ok, sumOk, mine, status: r?.status, reason: r?.reason });
  res.redirect('/cart.html?cancelled=1');
});

// ── משחקים ליחיד בתשלום: פתיחת שלב מחויבת לפי המחיר שנקבע בניהול (0 = חינם). האתגר היומי מחויב פעם אחת ביום ──
const SOLO = new Set(['tribes', 'archive', 'chain', 'mountain', 'desert', 'mishkan', 'year', 'roads']);
app.post('/api/solo/start', async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const game = String(req.body.game || ''), seed = String(req.body.seed || '').slice(0, 40).replace(/[^\w-]/g, '');
  if (!SOLO.has(game) || !seed) return res.status(400).json({ error: 'משחק לא מוכר' });
  const s = await members.settings(), price = s.enabled ? s.games['solo-' + game] || 0 : 0;
  if (!price) return res.json({ ok: true, price: 0 });
  const mid = members.memberFromReq(req);
  if (!mid) throw Object.assign(new Error('כדי לשחק צריך להתחבר לחשבון המנוי'), { isUser: true, status: 401, need: 'login', price });
  const name = members.GAMES.find(x => x.key === 'solo-' + game).name;
  const c = await members.charge(mid, price, `solo-${game}-${mid}-${seed}`, `${name} · שלב ${seed}`);
  res.json({ ok: true, price, charged: c.charged });
});

// ───────────────────────── מנויים: חשבון, כניסה ורכישה ─────────────────────────
app.use('/api/member', (req, res, next) => { res.setHeader('Cache-Control', 'no-store'); next(); });
const memberOnly = req => { const id = members.memberFromReq(req); if (!id) throw Object.assign(new Error('צריך להתחבר'), { isUser: true, status: 401, need: 'login' }); return id; };
app.get('/api/member/plans', async (req, res) => {
  const s = await members.settings();
  res.json({ enabled: s.enabled, bonus: s.bonus?.enabled && s.bonus.percent > 0 ? { percent: s.bonus.percent } : null, plans: s.plans.filter(p => p.active), prices: members.GAMES.map(g => ({ ...g, price: s.games[g.key] || 0 })) });
});
app.post('/api/member/code', async (req, res) => res.json(await members.requestCode(req.body.email, req.ip)));
app.post('/api/member/verify', async (req, res) => res.json(await members.verifyCode(req.body.email, req.body.code)));
app.get('/api/member/me', async (req, res) => {
  const m = await members.me(memberOnly(req));
  if (!m) throw Object.assign(new Error('החשבון לא נמצא'), { isUser: true, status: 401, need: 'login' });
  res.json(m);
});
app.post('/api/member/buy', async (req, res) => {
  if (!req.body.agree) throw userError('צריך לאשר את תנאי המנוי');
  res.json(await members.startPurchase(memberOnly(req), String(req.body.plan || ''), { baseUrl: baseUrl(req), payments, sumit }));
});
async function subscriptionPaid(done, req, test) {
  if (!done) return;
  try { await mailer.notifySubscription({ email: done.email, plan: done.plan, adminUrl: baseUrl(req) + '/admin', test }); }
  catch (e) { console.error('[subscription email]', e.message); }
}
// חזרה מדף התשלום של SUMIT אחרי רכישת מנוי
app.get('/api/sumit/sub-return', async (req, res) => {
  const o = await members.getSubOrder(String(req.query.t || ''));
  if (!o) return res.redirect('/account.html?cancelled=1');
  if (o.status === 'paid') return res.redirect('/account.html?paid=1');
  let r = null;
  try { r = await sumit.verifyPayment(req.query['OG-PaymentID']); } catch (e) { console.error('[sumit sub-return]', e.message); }
  const sumOk = r?.amount != null && Math.round(Number(r.amount) * 100) === o.plan.price;
  const mine = !r?.externalId || r.externalId === o.id;
  if (r?.ok && sumOk && mine && (r.currency == null || r.currency === 0)) {
    await subscriptionPaid(await members.completePurchase(o.id, { paymentId: 'sumit-' + r.paymentId, auth: r.authNumber }), req, false);
    return res.redirect('/account.html?paid=1');
  }
  console.warn('[sumit sub-return] לא אושר', { ok: r?.ok, sumOk, mine, status: r?.status, reason: r?.reason });
  res.redirect('/account.html?cancelled=1');
});
// מצב בדיקה בלבד: תשלום מדומה על מנוי
app.post('/api/member/mock-pay', async (req, res) => {
  if (!(await payments.isMock())) return res.status(404).end();
  const o = await members.getSubOrder(String(req.body.token || ''));
  if (!o) return res.status(404).json({ error: 'לא נמצא' });
  if (req.body.result === 'success') await subscriptionPaid(await members.completePurchase(o.id, { paymentId: 'MOCK-' + o.id }), req, true);
  res.json({ ok: true });
});

// מצב בדיקה בלבד: דף תשלום מדומה
app.post('/api/mock/complete', async (req, res) => {
  if (!(await payments.isMock())) return res.status(404).end();
  const o = await store.getOrder(req.body.token);
  if (!o) return res.status(404).json({ error: 'לא נמצא' });
  if (req.body.result === 'success' && await store.markPaid(o.id, { transactionId: 'MOCK-' + o.number, asmachta: '000000' }))
    await orderPaidEmail(o.id, req, true);
  res.json({ redirect: req.body.result === 'success' ? `/thanks.html?t=${o.id}` : '/cart.html?cancelled=1' });
});

// ───────────────────────── ממשק ניהול ─────────────────────────

app.post('/api/admin/login', auth.login);
app.post('/api/admin/logout', auth.logout);
app.get('/api/admin/me', (req, res) => res.json({ loggedIn: auth.isAdmin(req) }));
app.use('/api/admin', auth.requireAdmin);

// ── מוצרים ──
app.get('/api/admin/sections',async(req,res)=>res.set('Cache-Control','no-store').json(await listSections()));
app.post('/api/admin/sections',async(req,res)=>res.status(201).json(await addSection(req.body.name)));
async function productFromBody(b) {
  if(b.section && !validSection(b.section,await listSections())) throw userError('מחלקה לא קיימת');
  const name = String(b.name || '').trim().slice(0, 200);
  if (!name) throw userError('שם המוצר חובה');
  const price = toAgorot(b.price);
  if (price < 0) throw userError('המחיר לא יכול להיות שלילי');
  // מוצר במחיר 0 לא נכנס לסל: בחנות מופיע במקומו כפתור "לשחק עכשיו" שמוביל לקישור הזה
  const playUrl = String(b.playUrl || '').trim().slice(0, 500);
  if (playUrl && !/^(\/(?!\/)[^\s]*|https:\/\/\S+)$/.test(playUrl)) throw userError('הקישור למשחק צריך להתחיל ב-/ (עמוד באתר) או ב-https://');
  const salePrice = b.salePrice === '' || b.salePrice == null ? null : toAgorot(b.salePrice);
  if (salePrice != null && salePrice >= price) throw userError('מחיר המבצע חייב להיות נמוך מהמחיר הרגיל');
  const stock = Number(b.stock ?? 0);
  if (!Number.isInteger(stock) || stock < 0) throw userError('מלאי חייב להיות מספר שלם');
  // גלריה: רשימת תמונות + תמונה ראשית (image) שתמיד נמצאת ברשימה
  const validImg = u => /^(\/uploads\/[a-f0-9]{16}\.(jpg|png|webp)|https:\/\/\S{1,1000})$/.test(u);
  const main = String(b.image || '').trim();
  let gallery = (Array.isArray(b.images) ? b.images : []).map(u => String(u || '').trim()).filter(Boolean);
  if (main && !gallery.includes(main)) gallery.unshift(main);
  gallery = [...new Set(gallery)];
  if (gallery.some(u => !validImg(u))) throw userError('קישור לתמונה חייב להתחיל ב-https://');
  if (gallery.length > 15) throw userError('אפשר עד 15 תמונות למוצר');
  const image = main || gallery[0] || '';
  // סרטון והוראות: רק אם נשלחו, כדי שלשונית ניהול ישנה שנשארה פתוחה לא תמחק אותם
  const extra = {};
  if (b.video !== undefined) {
    extra.video = String(b.video || '').trim().slice(0, 500);
    if (extra.video && !parseVideo(extra.video)) throw userError('הקישור לסרטון לא מזוהה. צריך קישור לסרטון ביוטיוב או ב-Vimeo');
  }
  for(const field of ['ages','duration']){
    if(b[field]!==undefined)extra[field]=String(b[field]).trim().slice(0,60);
  }
  if(b.instructions!==undefined){
    const url=String(b.instructions||'');
    if(url&&!/^\/uploads\/[a-f0-9]{16}\.pdf$/.test(url))throw userError('קישור הוראות לא תקין');
    extra.instructions=url;
  }
  if (b.howTo !== undefined) extra.how_to = String(b.howTo || '').trim().slice(0, 8000);
  return {
    ...extra,
    ...(b.bundle !== undefined ? {bundle:b.bundle} : {}),
    name, price, sale_price: price ? salePrice : null, stock, image, images: gallery, play_url: playUrl,
    description: String(b.description || '').slice(0, 5000),
    category: String(b.category || '').trim().slice(0, 80),
    section: b.section || MAIN,
    sale_ends_at: b.saleEndsAt ? new Date(b.saleEndsAt).toISOString() : null,
    active: !(b.active === false || b.active === 0),
  };
}
const adminProduct = p => ({ ...p, url: productPage.pathOf(p), section: sectionOf(p), onSale: isOnSale(p) });

app.get('/api/admin/products', async (req, res) => res.json((await store.listProducts()).map(adminProduct)));

app.post('/api/admin/products', async (req, res) => res.json(adminProduct(await store.createProduct(await productFromBody(req.body)))));

app.put('/api/admin/products/:id', async (req, res) => {
  const p = await store.updateProduct(req.params.id, await productFromBody(req.body));
  if (!p) return res.status(404).json({ error: 'לא נמצא' });
  res.json(adminProduct(p));
});

app.delete('/api/admin/products/:id', async (req, res) => { await store.deleteProduct(req.params.id); res.json({ ok: true }); });

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024, files: 1 } });
app.post('/api/admin/instructions',upload.single('instructions'),async(req,res)=>{
  if(!req.file)throw userError('יש לבחור קובץ PDF');
  res.json({url:await images.saveInstructions(req.file.buffer)});
});
app.post('/api/admin/upload', upload.single('image'), async (req, res) => {
  if (!req.file) throw userError('לא נבחרה תמונה');
  res.json({ url: await images.saveImage(req.file.buffer) });
});

// ── קופונים ──
function couponFromBody(b) {
  const code = String(b.code || '').trim().toUpperCase();
  if (!/^[A-Z0-9_-]{3,30}$/.test(code)) throw userError('קוד קופון: 3-30 תווים, אותיות באנגלית, ספרות, מקף');
  const type = b.type === 'fixed' ? 'fixed' : 'percent';
  let value;
  if (type === 'percent') {
    value = Number(b.value);
    if (!Number.isInteger(value) || value < 1 || value > 100) throw userError('אחוז הנחה: מספר שלם בין 1 ל-100');
  } else {
    value = toAgorot(b.value);
    if (value <= 0) throw userError('סכום הנחה חייב להיות גדול מ-0');
  }
  const maxUses = b.maxUses === '' || b.maxUses == null ? null : Number(b.maxUses);
  if (maxUses != null && (!Number.isInteger(maxUses) || maxUses < 1)) throw userError('מספר שימושים לא תקין');
  return {
    code, type, value, max_uses: maxUses,
    min_order: b.minOrder ? toAgorot(b.minOrder) : 0,
    starts_at: b.startsAt ? new Date(b.startsAt).toISOString() : null,
    expires_at: b.expiresAt ? new Date(b.expiresAt).toISOString() : null,
    exclude_sale_items: !!b.excludeSaleItems,
    active: b.active !== false,
  };
}

app.get('/api/admin/coupons', async (req, res) => res.json(await store.listCoupons()));
app.post('/api/admin/coupons', async (req, res) => res.json(await store.saveCoupon(null, couponFromBody(req.body))));
app.put('/api/admin/coupons/:code', async (req, res) => res.json(await store.saveCoupon(String(req.params.code).toUpperCase(), couponFromBody(req.body))));
app.delete('/api/admin/coupons/:code', async (req, res) => { await store.deleteCoupon(String(req.params.code).toUpperCase()); res.json({ ok: true }); });

// ── הזמנות ──
const STATUSES = ['pending', 'paid', 'shipped', 'cancelled'];
app.get('/api/admin/orders', async (req, res) => {
  const status = STATUSES.includes(req.query.status) ? req.query.status : null;
  res.json((await store.listOrders(status)).map(({ grow_process_token, ...o }) => ({ ...o, key: o.id, id: o.number })));
});

app.put('/api/admin/orders/:key/status', async (req, res) => {
  const s = req.body.status;
  if (!['paid', 'shipped', 'cancelled'].includes(s)) throw userError('סטטוס לא תקין');
  const o = await store.getOrder(req.params.key);
  if (!o) return res.status(404).json({ error: 'לא נמצא' });
  // ביט ידני: אחרי שראיתם את ההעברה מאשרים כאן, וזה מוריד מלאי ומעדכן קופון כמו תשלום רגיל
  if (o.status === 'pending' && s === 'paid' && o.payment_method === 'bitmanual') {
    if (await store.markPaid(o.id, { transactionId: 'BIT-MANUAL', asmachta: '' })) await members.creditOrder(await store.getOrder(o.id));
    return res.json({ ok: true });
  }
  if (o.status === 'pending' && s !== 'cancelled') throw userError('הזמנה שלא שולמה אפשר רק לבטל');
  await store.updateOrder(o.id, { status: s });
  res.json({ ok: true });
});

app.get('/api/admin/stats', async (req, res) => {
  const [orders, products] = await Promise.all([store.listOrders(null, 100000), store.listProducts({ activeOnly: true })]);
  const paid = orders.filter(o => o.status === 'paid' || o.status === 'shipped');
  res.json({
    paidOrders: paid.length, revenue: paid.reduce((s, o) => s + o.total, 0),
    toShip: orders.filter(o => o.status === 'paid').length,
    bitPending: orders.filter(o => o.status === 'pending' && o.payment_method === 'bitmanual').length,
    lowStock: products.filter(p => p.stock <= 2).length,
    newMessages: (await store.listMessages()).filter(m => !m.handled).length,
    paymentMode: await payments.describe(),
  });
});

// ── הגדרות סליקה (Grow) ──
app.get('/api/admin/grow', async (req, res) => res.json({ ...(await grow.publicSettings()), notifyUrl: baseUrl(req) + '/api/grow/notify' }));
app.put('/api/admin/grow', async (req, res) => res.json(await grow.saveSettings(req.body)));
app.post('/api/admin/grow/test', async (req, res) => {
  try { res.json(await grow.testConnection(req.body.method === 'bit' ? 'bit' : 'card', baseUrl(req))); }
  catch (e) { throw userError(e.message); }
});

// ── Hyp וספק פעיל ──
app.get('/api/admin/subscriptions', async (req, res) => res.json(await members.adminSettings()));
app.put('/api/admin/subscriptions', async (req, res) => res.json(await members.saveSettings(req.body)));
app.get('/api/admin/members', async (req, res) => res.json(await members.listMembers()));
app.get('/api/admin/members/:id/ledger', async (req, res) => res.json(await members.ledger(String(req.params.id))));
app.put('/api/admin/members/:id/balance', async (req, res) => res.json(await members.adminSetBalance(req.params.id, req.body.balance, req.body.note)));
app.get('/api/admin/sumit', async (req, res) => res.json(await sumit.publicSettings()));
app.put('/api/admin/sumit', async (req, res) => res.json(await sumit.saveSettings(req.body)));
app.post('/api/admin/sumit/test', async (req, res) => {
  try { res.json(await sumit.testConnection(baseUrl(req), req.body.method === 'bit' ? 'bit' : 'card')); } catch (e) { throw userError(e.message); }
});
app.get('/api/admin/hyp', async (req, res) => res.json({ ...(await hyp.publicSettings()), returnUrl: baseUrl(req) + '/api/hyp/return' }));
app.put('/api/admin/hyp', async (req, res) => res.json(await hyp.saveSettings(req.body)));
app.post('/api/admin/hyp/test', async (req, res) => {
  try { res.json(await hyp.testConnection()); } catch (e) { throw userError(e.message); }
});
app.get('/api/admin/shipping', async (req, res) => res.json(await shippingSettings.get()));
app.put('/api/admin/shipping', async (req, res) => res.json(await shippingSettings.save(req.body)));
app.get('/api/admin/analytics', async (req, res) => res.json(await analytics.get()));
app.put('/api/admin/analytics', async (req, res) => res.json(await analytics.save(req.body)));
app.get('/api/admin/searchconsole', async (req, res) => res.json(await seo.get()));
app.put('/api/admin/searchconsole', async (req, res) => res.json(await seo.save(req.body)));
app.get('/api/admin/bitmanual', async (req, res) => res.json(await payments.bitManual()));
app.put('/api/admin/bitmanual', async (req, res) => res.json(await payments.saveBitManual(req.body)));
app.get('/api/admin/payments', async (req, res) => res.json({ provider: await payments.provider(), describe: await payments.describe() }));
app.put('/api/admin/payments', async (req, res) => res.json({ provider: await payments.setProvider(req.body.provider) }));

// ── פניות מצור קשר ──
app.get('/api/admin/support-phone',async(req,res)=>res.json({number:await supportPhone()}));
app.put('/api/admin/support-phone',async(req,res)=>{
  if(typeof req.body.number!=='string')throw userError('חסר מספר טלפון');
  const number=whatsappNumber(req.body.number);
  await store.saveSettings('shopWhatsapp',{number});
  res.json({number});
});
app.get('/api/admin/messages', async (req, res) => res.json(await store.listMessages()));
app.put('/api/admin/messages/:id', async (req, res) => { await store.updateMessage(req.params.id, { handled: !!req.body.handled }); res.json({ ok: true }); });
app.delete('/api/admin/messages/:id', async (req, res) => { await store.deleteMessage(req.params.id); res.json({ ok: true }); });

// ── שגיאות ──
app.use('/api', (req, res) => res.status(404).json({ error: 'לא נמצא' }));
app.use((err, req, res, next) => {
  if (err.isUser) return res.status(err.status || 400).json({ error: err.message, ...(err.need ? { need: err.need } : {}) });
  if (err instanceof multer.MulterError) return res.status(400).json({ error: 'הקובץ גדול מדי (עד 5MB)' });
  console.error(err);
  res.status(500).json({ error: 'שגיאת שרת' });
});

const PORT = Number(process.env.PORT || 3000);
if (require.main === module) {
  // לפני ההאזנה, כי ב-Cloud Run המעבד מואט בין בקשות. תקלה או איטיות במסד לא מעכבות את העלייה
  const seeded = require('./lib/how-to').seed().catch(e => console.error('[how-to]', e.message));
  Promise.race([seeded, new Promise(r => setTimeout(r, 8000))]).then(() => app.listen(PORT, async () => console.log(`החנות רצה על פורט ${PORT} | ניהול: /admin | נתונים: ${store.kind} | תמונות: ${images.storage} | סליקה: ${await payments.describe()} | מיילים: ${mailer.via}`)));
}
module.exports = app;
