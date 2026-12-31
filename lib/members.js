// מנויים למשחקים אונליין: כניסה עם מייל וקוד, יתרה, רכישת מנוי וחיוב לפי משחק.
//
// הכללים:
//  - נכנסים עם מייל: נשלח קוד בן 6 ספרות שתקף ל-10 דקות. אין סיסמה.
//  - קונים מנוי (בסיסי / רגיל / פרימיום): משלמים את המחיר, ולחשבון נכנס השווי שלו.
//  - כל משחק שמתחיל (גם "עוד סיבוב") יורד מהיתרה של מי שפתח את השולחן, לפי המחיר של המשחק.
//  - היתרה נשמרת 12 חודשים מהשימוש האחרון בה (רכישה או משחק). אם 12 חודשים לא נעשה בה שימוש, היא מתאפסת.
//  - אין החזרים על מנוי שנרכש ולא נוצל.
// המטבע של המשחקים הוא "מני" (ברבים "מנים"): מנוי נקנה בשקלים ומזכה במנים, ומשחק עולה מנים.
// סכומים בשקלים נשמרים באגורות, וסכומים במנים במאיות של מני (170 = 1.7 מנים).
//
// אוספים: members (מזהה = גיבוב של המייל), member_ledger (תנועות), member_charges (מונע חיוב כפול),
// login_codes (קודי כניסה, מזהה = מזהה המנוי), sub_orders (רכישות מנוי, מזהה = טוקן אקראי)
const crypto = require('crypto');
const store = require('./store');
const mailer = require('./mailer');
const { mani } = require('../public/mani');

const SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const SESSION_DAYS = 180;
const CODE_MINUTES = 10;
const KEEP_MONTHS = 12;

const userError = (msg, status = 400, extra = {}) => Object.assign(new Error(msg), { isUser: true, status, ...extra });
const now = () => new Date().toISOString();
const plusMonths = (d, m) => { const x = new Date(d); x.setMonth(x.getMonth() + m); return x.toISOString(); };
const col = n => store.col(n);

// ───── הגדרות: סוגי מנוי ומחיר לכל משחק ─────
const GAMES = [
  { key: 'achshelo', name: 'אוהב שבטו' },
  { key: 'kings', name: 'אחשלו: מלכי יהודה' },
  { key: 'wars', name: 'אחשלו: מלחמות ישראל' },
  { key: 'avarnu', name: 'עברנו' },
  { key: 'pampam', name: 'פעם פעם' },
  { key: 'tarmil', name: 'תרמיל ומקל' },
  { key: 'dla', name: 'דְלֹאיָדַע' },
  { key: 'klasbit', name: 'קלאסביט' },
  // משחקי המעבדה: 2 עד 6 שחקנים, מדע והיסטוריה (lib/lab)
  { key: 'lab-molecule', name: 'מעבדת הקשרים (כימיה)', price: 250 },
  { key: 'lab-cannon', name: 'תותחי הכבידה (פיזיקה)', price: 250 },
  { key: 'lab-laser', name: 'אור ומראות (פיזיקה)', price: 250 },
  { key: 'lab-foodweb', name: 'שרשרת המזון (ביולוגיה)', price: 250 },
  { key: 'lab-genes', name: 'מעבדת התורשה (ביולוגיה)', price: 250 },
  { key: 'lab-empires', name: 'אימפריות עתיקות (היסטוריה)', price: 250 },
  { key: 'lab-silk', name: 'דרך המשי (היסטוריה)', price: 250 },
  { key: 'lab-detective', name: 'בלש הזמן (היסטוריה)', price: 250 },
  { key: 'lab-tower', name: 'מגדל האיזון (פיזיקה)', price: 250 },
  { key: 'lab-rivers', name: 'נחלים ועמקים (גאוגרפיה)', price: 250 },
  { key: 'lab-reactor', name: 'הכור (כימיה ופיזיקה)', price: 250 },
  { key: 'lab-storm', name: 'סערה בארץ (אקלים)', price: 250 },
  { key: 'lab-sod', name: 'רצף ארבע' },
  { key: 'lab-munach', name: 'יהא מונח', price: 0 },
  { key: 'lab-bluff', name: 'שקר אחד', price: 0 },
  { key: 'lab-mefanim', name: 'בעגלה', price: 0 },
  { key: 'lab-olim', name: 'עולים לירושלים', price: 0 },
  { key: 'lab-zero', name: 'נקודת האפס', price: 0 },
  { key: 'lab-paradox', name: 'פרדוקס', price: 0 },
  // משחקים ליחיד (public/solo): החיוב הוא על כל שלב שנפתח, והאתגר היומי מחויב פעם אחת ביום
  { key: 'solo-tribes', name: 'ליחיד: שבטי ישראל', price: 100 },
  { key: 'solo-archive', name: 'ליחיד: הארכיון של ירושלים', price: 100 },
  { key: 'solo-chain', name: 'ליחיד: שרשרת הדורות', price: 100 },
  { key: 'solo-mountain', name: 'ליחיד: מסע ההר', price: 100 },
  { key: 'solo-desert', name: 'ליחיד: מסעות במדבר', price: 100 },
  { key: 'solo-mishkan', name: 'ליחיד: המשכן', price: 100 },
  { key: 'solo-year', name: 'ליחיד: מעגל השנה', price: 100 },
  { key: 'solo-roads', name: 'ליחיד: נתיבי השיירות', price: 100 },
];
const DEFAULTS = {
  enabled: false,
  plans: [
    { id: 'basic', name: 'בסיסי', price: 2000, value: 2000, active: true },
    { id: 'regular', name: 'רגיל', price: 4000, value: 5000, active: true },
    { id: 'premium', name: 'פרימיום', price: 10000, value: 14000, active: true },
  ],
  games: Object.fromEntries(GAMES.map(g => [g.key, g.price ?? 170])),
};

let cache = null, cacheAt = 0;
async function settings() {
  if (cache && Date.now() - cacheAt < 15000) return cache;
  let s = null;
  try { s = await store.getSettings('subscriptions'); } catch (e) { console.error('[subscriptions]', e.message); }
  s = s || {};
  cache = {
    enabled: !!s.enabled,
    plans: Array.isArray(s.plans) && s.plans.length ? s.plans : DEFAULTS.plans,
    games: { ...DEFAULTS.games, ...(s.games || {}) },
    // מתנה על קנייה: אחוז ממחיר המוצרים הפיזיים נטען כיתרה למשחקי האונליין
    bonus: { enabled: !!s.bonus?.enabled, percent: Number(s.bonus?.percent) || 0 },
  };
  cacheAt = Date.now();
  return cache;
}

async function saveSettings(b) {
  const agorot = (v, what) => {
    const n = Math.round(Number(v) * 100);
    if (!Number.isFinite(n) || n < 0 || n > 1e7) throw userError(`סכום לא תקין: ${what}`);
    return n;
  };
  const plans = (Array.isArray(b.plans) ? b.plans : []).slice(0, 10).map((p, i) => {
    const name = String(p.name || '').trim().slice(0, 30);
    if (!name) throw userError('לכל סוג מנוי צריך שם');
    const id = /^[a-z0-9_-]{1,20}$/.test(p.id || '') ? p.id : 'plan' + i + crypto.randomBytes(2).toString('hex');
    const price = agorot(p.price, `המחיר של ${name}`), value = agorot(p.value, `המנים של ${name}`);
    if (price < 100) throw userError(`המחיר של ${name} צריך להיות לפחות ₪1`);
    return { id, name, price, value, active: p.active !== false };
  });
  if (!plans.length) throw userError('צריך לפחות סוג מנוי אחד');
  const games = {};
  for (const g of GAMES) games[g.key] = agorot(b.games?.[g.key] ?? 0, `המחיר של ${g.name}`);
  const percent = Math.round(Number(b.bonus?.percent ?? 0) * 100) / 100;
  if (!Number.isFinite(percent) || percent < 0 || percent > 100) throw userError('האחוז למתנה צריך להיות בין 0 ל-100');
  const bonus = { enabled: !!b.bonus?.enabled, percent };
  if (bonus.enabled && !percent) throw userError('כדי להפעיל את המתנה על קנייה צריך אחוז גדול מ-0');
  await store.saveSettings('subscriptions', { enabled: !!b.enabled, plans, games, bonus, updated_at: now() });
  cache = null;
  return adminSettings();
}
async function adminSettings() { const s = await settings(); return { ...s, gameList: GAMES }; }

// מפתח המחיר של משחק לפי סוג השולחן
const gameKey = g => String(g.game || '').startsWith('lab-') ? g.game : g.game === 'dla' || g.game === 'klasbit' ? g.game : g.game === 'pampam' ? (g.deck === 'tarmil' ? 'tarmil' : 'pampam') : ({ kings: 'kings', wars: 'wars', avarnu: 'avarnu' }[g.theme] || 'achshelo');

// ───── כניסה ─────
const normEmail = e => String(e || '').trim().toLowerCase();
const validEmail = e => /^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,}$/i.test(e) && e.length <= 254;
const memberId = email => crypto.createHash('sha256').update(email).digest('hex').slice(0, 32);
const hmac = s => crypto.createHmac('sha256', SECRET).update(s).digest('base64url');
const safeEq = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); };

const ipHits = new Map(); // הגבלה פשוטה לכל כתובת IP
function limitIp(ip) {
  const t = Date.now(), h = (ipHits.get(ip) || []).filter(x => t - x < 3600e3);
  if (h.length >= 20) throw userError('יותר מדי בקשות. נסו שוב בעוד שעה', 429);
  h.push(t); ipHits.set(ip, h);
  if (ipHits.size > 5000) ipHits.clear();
}

async function requestCode(emailRaw, ip) {
  const email = normEmail(emailRaw);
  if (!validEmail(email)) throw userError('כתובת המייל לא נראית תקינה');
  limitIp(ip);
  const id = memberId(email);
  const ref = col('login_codes').doc(id);
  const prev = (await ref.get()).data?.();
  const t = Date.now();
  if (prev && t - Date.parse(prev.sent_at) < 45e3) throw userError('כבר שלחנו קוד. אפשר לבקש קוד חדש בעוד כמה שניות', 429);
  const sentToday = prev && t - Date.parse(prev.window_at || 0) < 3600e3 ? (prev.sent_count || 0) : 0;
  if (sentToday >= 6) throw userError('שלחנו כבר כמה קודים לכתובת הזו. נסו שוב בעוד שעה', 429);
  const code = String(crypto.randomInt(0, 1e6)).padStart(6, '0');
  await ref.set({
    hash: hmac(id + ':' + code), sent_at: new Date(t).toISOString(), expires: t + CODE_MINUTES * 60e3, tries: 0,
    sent_count: sentToday + 1, window_at: sentToday ? prev.window_at : new Date(t).toISOString(),
  });
  if (!mailer.enabled) {
    if (process.env.K_SERVICE) throw userError('שליחת מיילים עוד לא הוגדרה באתר. פנו אלינו בטופס צור קשר', 503);
    console.log(`[login code] ${email}: ${code}`); // פיתוח מקומי בלבד
    return { sent: true, dev: true };
  }
  try { await mailer.sendLoginCode(email, code); }
  catch (e) { console.error('[login code]', e.message); throw userError('לא הצלחנו לשלוח מייל לכתובת הזו. בדקו אותה ונסו שוב', 502); }
  return { sent: true };
}

async function verifyCode(emailRaw, codeRaw) {
  const email = normEmail(emailRaw), code = String(codeRaw || '').replace(/\D/g, '');
  const id = memberId(email);
  const ref = col('login_codes').doc(id);
  const c = (await ref.get()).data?.();
  if (!c || Date.now() > c.expires) throw userError('הקוד פג או לא נמצא. בקשו קוד חדש');
  if (c.tries >= 5) throw userError('יותר מדי ניסיונות. בקשו קוד חדש', 429);
  if (!safeEq(c.hash, hmac(id + ':' + code))) {
    await ref.update({ tries: (c.tries || 0) + 1 });
    throw userError('הקוד שגוי. בדקו את המייל ונסו שוב');
  }
  await ref.delete();
  const mref = col('members').doc(id);
  if (!(await mref.get()).exists) await mref.set({ email, balance: 0, expires_at: null, purchased: 0, created_at: now(), last_activity: null, last_login: now() });
  else await mref.update({ last_login: now() });
  const exp = Date.now() + SESSION_DAYS * 864e5;
  return { token: `${id}.${exp}.${hmac(id + '.' + exp)}`, email };
}

// הטוקן נשלח בכותרת x-member (Firebase Hosting מעביר רק עוגייה אחת, והיא תפוסה לניהול)
function memberFromReq(req) {
  const [id, exp, sig] = String(req.get('x-member') || '').split('.');
  if (!id || !sig || !/^[a-f0-9]{32}$/.test(id) || Number(exp) < Date.now()) return null;
  return safeEq(sig, hmac(id + '.' + exp)) ? id : null;
}

// ───── יתרה ─────
const expired = m => m.balance > 0 && m.expires_at && Date.parse(m.expires_at) < Date.now();
const ledgerAdd = (t, member, entry) => t.set(col('member_ledger').doc(), { member, at: now(), ...entry });

// מאפס יתרה שפגה (נקרא לפני כל קריאה או שינוי)
async function expireIfNeeded(id) {
  return store.db.runTransaction(async t => {
    const ref = col('members').doc(id);
    const s = await t.get(ref);
    if (!s.exists) return null;
    const m = s.data();
    if (!expired(m)) return { id, ...m };
    t.update(ref, { balance: 0 });
    ledgerAdd(t, id, { type: 'expired', amount: -m.balance, balance_after: 0, note: `תוקף המנים פג: לא נעשה בהם שימוש 12 חודשים` });
    return { id, ...m, balance: 0 };
  });
}

async function me(id) {
  const m = await expireIfNeeded(id);
  if (!m) return null;
  const s = await settings();
  return {
    email: m.email, balance: m.balance || 0, expires_at: m.balance > 0 ? m.expires_at : null,
    enabled: s.enabled, plans: s.plans.filter(p => p.active), prices: GAMES.map(g => ({ ...g, price: s.games[g.key] || 0 })),
    ledger: await ledger(id, 30),
  };
}

// תנועות שנרשמו לפני המעבר למנים: מה שנטען לחשבון מוצג במנים, ומה ששולם נשאר בשקלים
const maniNote = n => n && n.replace('היתרה פגה: לא נעשה בה', 'תוקף המנים פג: לא נעשה בהם').replace(/(נוספו|כולל) ₪([\d.]+)/g, (_, w, x) => `${w} ${mani(Math.round(x * 100))}`);
async function ledger(id, limit = 200) {
  const snap = await col('member_ledger').where('member', '==', id).get();
  return snap.docs.map(d => d.data()).sort((a, b) => (b.at || '').localeCompare(a.at || '')).slice(0, limit)
    .map(({ member, ...e }) => ({ ...e, note: maniNote(e.note) }));
}

// חיוב משחק. key מונע חיוב כפול על אותה התחלה. מחזיר { charged, amount }
async function charge(id, amount, key, note) {
  if (!amount) return { charged: false, amount: 0 };
  await expireIfNeeded(id);
  return store.db.runTransaction(async t => {
    const ref = col('members').doc(id), cref = col('member_charges').doc(key);
    const [s, c] = [await t.get(ref), await t.get(cref)];
    if (!s.exists) throw userError('צריך להתחבר כדי להתחיל משחק', 401, { need: 'login' });
    if (c.exists) return { charged: false, amount: 0 };
    const m = s.data();
    if ((m.balance || 0) < amount)
      throw userError(`אין מספיק מנים: המשחק עולה ${mani(amount)} ויש לך ${mani(m.balance)}`, 402, { need: 'balance' });
    const balance = m.balance - amount;
    t.update(ref, { balance, expires_at: plusMonths(Date.now(), KEEP_MONTHS), last_activity: now() });
    t.set(cref, { member: id, amount, at: now() });
    ledgerAdd(t, id, { type: 'game', amount: -amount, balance_after: balance, note });
    return { charged: true, amount };
  });
}

// ביטול חיוב (המשחק לא התחיל בסוף)
async function refundCharge(id, key, note) {
  return store.db.runTransaction(async t => {
    const ref = col('members').doc(id), cref = col('member_charges').doc(key);
    const [s, c] = [await t.get(ref), await t.get(cref)];
    if (!s.exists || !c.exists || c.data().refunded) return false;
    const balance = (s.data().balance || 0) + c.data().amount;
    t.update(ref, { balance });
    t.update(cref, { refunded: true });
    ledgerAdd(t, id, { type: 'refund', amount: c.data().amount, balance_after: balance, note });
    return true;
  });
}

// ───── רכישת מנוי ─────
async function startPurchase(id, planId, { baseUrl, payments, sumit }) {
  const s = await settings();
  const plan = s.plans.find(p => p.id === planId && p.active);
  if (!plan) throw userError('סוג המנוי לא נמצא');
  const m = (await col('members').doc(id).get()).data();
  if (!m) throw userError('צריך להתחבר', 401, { need: 'login' });
  const token = crypto.randomBytes(16).toString('hex');
  await col('sub_orders').doc(token).set({ member: id, email: m.email, plan, status: 'pending', created_at: now() });
  const provider = await payments.provider();
  if (provider === 'mock') return { url: `${baseUrl}/account.html?mockpay=${token}` };
  if (provider !== 'sumit') throw userError('רכישת מנויים זמינה כרגע רק עם הסליקה של SUMIT');
  const p = await sumit.createPayment({
    order: { id: token, public_token: token, items: [{ name: `מנוי ${plan.name} למשחקים אונליין`, qty: 1, unit_price: plan.price }],
      total: plan.price, customer_name: m.email, email: m.email, delivery: 'pickup' },
    method: 'card', baseUrl,
    returnUrl: `${baseUrl}/api/sumit/sub-return?t=${token}`,
    cancelUrl: `${baseUrl}/account.html?cancelled=1`,
    description: `מנוי ${plan.name} למשחקים אונליין`,
  });
  return { url: p.url };
}

async function getSubOrder(token) {
  if (!/^[a-f0-9]{32}$/.test(String(token))) return null;
  const s = await col('sub_orders').doc(String(token)).get();
  return s.exists ? { id: s.id, ...s.data() } : null;
}

// אחרי תשלום שאומת: מוסיפים את שווי המנוי ליתרה. בטוח לקריאה כפולה
async function completePurchase(token, { paymentId, auth = '' }) {
  return store.db.runTransaction(async t => {
    const oref = col('sub_orders').doc(token);
    const o = await t.get(oref);
    if (!o.exists || o.data().status !== 'pending') return false;
    const { member, plan } = o.data();
    const mref = col('members').doc(member);
    const claim = col('payment_claims').doc(String(paymentId).replace(/[^A-Za-z0-9-]/g, ''));
    const [m, c] = [await t.get(mref), await t.get(claim)];
    if (c.exists || !m.exists) return false;
    const cur = m.data();
    const base = expired(cur) ? 0 : (cur.balance || 0);
    const balance = base + plan.value;
    t.update(oref, { status: 'paid', paid_at: now(), payment_id: String(paymentId), auth: String(auth) });
    t.set(claim, { sub_order: token, at: now() });
    t.update(mref, { balance, expires_at: plusMonths(Date.now(), KEEP_MONTHS), last_activity: now(), purchased: (cur.purchased || 0) + plan.price });
    if (base !== (cur.balance || 0)) ledgerAdd(t, member, { type: 'expired', amount: -(cur.balance || 0), balance_after: 0, note: 'תוקף המנים פג: לא נעשה בהם שימוש 12 חודשים' });
    ledgerAdd(t, member, { type: 'purchase', amount: plan.value, balance_after: balance, note: `מנוי ${plan.name}: שולם ₪${(plan.price / 100).toFixed(2)}, נוספו ${mani(plan.value)}`, paid: plan.price });
    return { email: m.data().email, plan };
  });
}

// ───── מנוי שנקנה דרך עגלת החנות ─────
// מזהה "מוצר" של מנוי בעגלה: sub-<planId>
const SUB_PREFIX = 'sub-';
const BONUS_ID = 'gift-online';
const isSubId = id => /^sub-[a-z0-9_-]{1,20}$/i.test(String(id || ''));
async function planForCart(id) {
  if (!isSubId(id)) return null;
  const s = await settings();
  return s.plans.find(p => p.active && p.id === String(id).slice(SUB_PREFIX.length)) || null;
}
// כשהזמנה שיש בה מנוי שולמה: היתרה נטענת לחשבון של המייל שבהזמנה (נפתח חשבון אם אין).
// פעם אחת בלבד לכל הזמנה. מחזיר את מה שנטען, או null
async function creditOrder(order) {
  const subs = (order?.items || []).filter(i => i.sub_value);
  if (!subs.length || !order.email) return null;
  const email = normEmail(order.email);
  const member = memberId(email);
  return store.db.runTransaction(async t => {
    const cref = col('sub_credits').doc(String(order.id)), mref = col('members').doc(member);
    const [c, m] = [await t.get(cref), await t.get(mref)];
    if (c.exists) return null;
    const cur = m.exists ? m.data() : { email, balance: 0, purchased: 0, created_at: now(), last_login: null };
    const base = m.exists && !expired(cur) ? (cur.balance || 0) : 0;
    const value = subs.reduce((x, i) => x + i.sub_value * i.qty, 0), list = subs.reduce((x, i) => x + i.unit_price * i.qty, 0);
    // קופון: החלק של המנוי בהנחה יורד ממה ששולם, והשווי ביתרה נשאר מלא
    const paid = order.discount && order.subtotal ? list - Math.round(order.discount * list / order.subtotal) : list;
    const balance = base + value;
    const doc = { ...cur, balance, expires_at: plusMonths(Date.now(), KEEP_MONTHS), last_activity: now(), purchased: (cur.purchased || 0) + paid };
    m.exists ? t.update(mref, doc) : t.set(mref, doc);
    t.set(cref, { member, value, at: now() });
    if (m.exists && base !== (cur.balance || 0)) ledgerAdd(t, member, { type: 'expired', amount: -(cur.balance || 0), balance_after: 0, note: 'תוקף המנים פג: לא נעשה בהם שימוש 12 חודשים' });
    const plansBought = subs.filter(i => !i.bonus), gift = subs.filter(i => i.bonus).reduce((x, i) => x + i.sub_value * i.qty, 0);
    const names = plansBought.map(i => i.name.replace(/^מנוי משחקים אונליין: /, '') + (i.qty > 1 ? ` ×${i.qty}` : '')).join(', ');
    const note = plansBought.length
      ? `מנוי ${names} (הזמנה #${order.number}): שולם ₪${(paid / 100).toFixed(2)}, נוספו ${mani(value)}${gift ? ` (כולל ${mani(gift)} מתנה על קניית מוצרים)` : ''}`
      : `🎁 מתנה על קניית מוצרים (הזמנה #${order.number}): נוספו ${mani(value)}`;
    ledgerAdd(t, member, { type: plansBought.length ? 'purchase' : 'gift', amount: value, balance_after: balance, note, paid });
    return { email, value };
  });
}

// ───── ניהול ─────
async function listMembers() {
  const snap = await col('members').get();
  return snap.docs.map(d => {
    const m = d.data();
    return { id: d.id, email: m.email, balance: expired(m) ? 0 : (m.balance || 0), expires_at: m.expires_at, purchased: m.purchased || 0,
      created_at: m.created_at, last_activity: m.last_activity, last_login: m.last_login };
  }).sort((a, b) => (b.purchased - a.purchased) || (b.created_at || '').localeCompare(a.created_at || ''));
}

async function adminSetBalance(id, shekels, note) {
  const next = Math.round(Number(shekels) * 100);
  if (!Number.isFinite(next) || next < 0 || next > 1e8) throw userError('מספר המנים לא תקין');
  if (!/^[a-f0-9]{32}$/.test(String(id))) throw userError('מנוי לא נמצא', 404);
  return store.db.runTransaction(async t => {
    const ref = col('members').doc(id);
    const s = await t.get(ref);
    if (!s.exists) throw userError('מנוי לא נמצא', 404);
    const m = s.data(), cur = expired(m) ? 0 : (m.balance || 0);
    const upd = { balance: next };
    if (next > 0) upd.expires_at = plusMonths(Date.now(), KEEP_MONTHS);
    t.update(ref, upd);
    ledgerAdd(t, id, { type: 'admin', amount: next - cur, balance_after: next, note: 'עדכון ידני מהניהול' + (note ? `: ${String(note).slice(0, 200)}` : '') });
    return { id, balance: next };
  });
}

module.exports = {
  isSubId, planForCart, creditOrder, BONUS_ID,
  GAMES, settings, adminSettings, saveSettings, gameKey,
  requestCode, verifyCode, memberFromReq, me, ledger, charge, refundCharge,
  startPurchase, getSubOrder, completePurchase, listMembers, adminSetBalance,
};
