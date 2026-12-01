// חיבור לסליקה של Hyp Pay (לשעבר יעד שריג). תיעוד: https://developers.hyp.co.il/pay
//
// הזרימה:
//  1. השרת שולח APISign/SIGN עם פרטי ההזמנה ומקבל מחרוזת חתומה
//  2. הלקוח עובר ל-https://pay.hyp.co.il/p/?<המחרוזת> ומשלם (אשראי, או ביט אם הופעל במסוף)
//  3. Hyp מחזירים את הלקוח ל"דף ההצלחה" שמוגדר בפורטל של Hyp: <האתר>/api/hyp/return
//  4. השרת מאמת את הפרמטרים מול Hyp (APISign/VERIFY), בודק סכום, ורק אז מסמן את ההזמנה כשולמה
const store = require('./store');

const API = process.env.HYP_API_URL || 'https://pay.hyp.co.il/p/';

let cache = null, cacheAt = 0;
async function settings() {
  if (cache && Date.now() - cacheAt < 15000) return cache;
  let saved = {};
  try { saved = (await store.getSettings('hyp')) || {}; } catch (e) { console.error('[hyp settings]', e.message); }
  cache = {
    masof: saved.masof || process.env.HYP_MASOF || '',
    apiKey: saved.apiKey || process.env.HYP_KEY || '',
    passP: saved.passP || process.env.HYP_PASSP || '',
    maxPayments: saved.maxPayments || '',
    bitEnabled: !!saved.bitEnabled,
  };
  cacheAt = Date.now();
  return cache;
}
function clearCache() { cache = null; }

const ready = c => !!(c.masof && c.apiKey && c.passP);
async function enabledMethods() {
  const c = await settings();
  if (!ready(c)) return [];
  return c.bitEnabled ? ['card', 'bit'] : ['card'];
}

// Hyp מחזירים תמיד 200, והתוצאה היא מחרוזת query (או HTML כשיש תקלה אצלם)
async function call(params) {
  const url = API + '?' + new URLSearchParams(params).toString();
  return request(url);
}
async function request(url) {
  let res;
  try { res = await fetch(url, { signal: AbortSignal.timeout(20000) }); }
  catch (e) { throw new Error(`לא הצלחנו להתחבר לשרת של Hyp (${e.cause?.code || e.name})`); }
  const text = (await res.text()).trim();
  if (text.startsWith('<')) throw new Error('Hyp החזירו תשובה לא תקינה (תקלה זמנית אצלם?)');
  return text;
}
const ccode = text => new URLSearchParams(text).get('CCode');

const CODE_TEXT = {
  902: 'סיסמת ה-API (PassP) שגויה. שימו לב: זו לא סיסמת הכניסה לפורטל של Hyp',
  901: 'אין הרשאה למסוף. בדקו את מספר המסוף ומפתח ה-API',
  904: 'חסר פרמטר בבקשה',
};
const explain = code => CODE_TEXT[code] || `Hyp החזירו קוד שגיאה ${code}`;

function splitName(full) {
  const parts = String(full || '').trim().split(/\s+/);
  return { first: parts.shift() || '', last: parts.join(' ') };
}

// יוצר דף תשלום ומחזיר { url, processId, processToken }
async function createPayment({ order, items, method }) {
  const c = await settings();
  if (!ready(c)) throw new Error('הסליקה של Hyp לא הוגדרה');
  const { first, last } = splitName(order.customer_name);
  const params = {
    action: 'APISign', What: 'SIGN', Sign: 'True', Masof: c.masof, KEY: c.apiKey, PassP: c.passP,
    Amount: (order.total / 100).toFixed(2), Coin: '1',
    // Order חוזר אלינו בהפניה אחרי התשלום, וכך יודעים לאיזו הזמנה הוא שייך
    Order: order.public_token,
    Info: `הזמנה ${order.id}`,
    ClientName: first, ClientLName: last, email: order.email || '', cell: order.phone || '',
    UTF8: 'True', UTF8out: 'True', PageLang: 'HEB', MoreData: 'True',
  };
  if (c.maxPayments && Number(c.maxPayments) > 1 && method !== 'bit') params.Tash = c.maxPayments;
  if (items?.length) {
    // שורות לחשבונית ולתצוגה בדף התשלום: [קוד~תיאור~כמות~מחיר]
    params.Pritim = 'True';
    params.heshDesc = items.map(i => `[${i.productId}~${clean(i.name)}~${i.qty}~${(i.unitPrice / 100).toFixed(2)}]`).join('');
  }
  for (const k of Object.keys(params)) if (params[k] === '') delete params[k];
  const text = await call(params);
  const code = ccode(text);
  if (code && code !== '0') throw new Error(explain(code));
  if (!/signature=/.test(text)) throw new Error('Hyp לא החזירו חתימה לדף התשלום');
  return { url: API + '?' + text, processId: 'hyp-' + order.id, processToken: '' };
}

// אימות ההפניה שחזרה מ-Hyp. rawQuery = המחרוזת המקורית אחרי '?', בסדר המקורי
async function verifyReturn(rawQuery) {
  const c = await settings();
  const p = new URLSearchParams(rawQuery);
  const result = {
    ok: false, code: p.get('CCode'), orderToken: p.get('Order') || '',
    transactionId: p.get('Id') || '', asmachta: p.get('ACode') || '', amount: p.get('Amount'),
  };
  if (result.code !== '0' || !ready(c)) return result;
  const base = new URLSearchParams({ action: 'APISign', What: 'VERIFY', Masof: c.masof, KEY: c.apiKey, PassP: c.passP }).toString();
  const verify = ccode(await request(API + '?' + base + '&' + rawQuery));
  result.ok = verify === '0';
  result.verifyCode = verify;
  return result;
}

async function testConnection() {
  const c = await settings();
  if (!ready(c)) throw new Error('חסרים מספר מסוף, מפתח API או סיסמת API');
  const text = await call({
    action: 'APISign', What: 'SIGN', Sign: 'True', Masof: c.masof, KEY: c.apiKey, PassP: c.passP,
    Amount: '1', Order: 'TEST', Info: 'בדיקת חיבור', UTF8: 'True', UTF8out: 'True', PageLang: 'HEB',
  });
  const code = ccode(text);
  if (code && code !== '0') throw new Error(explain(code));
  return { url: API + '?' + text };
}

async function publicSettings() {
  const c = await settings();
  return {
    masof: c.masof, maxPayments: c.maxPayments, bitEnabled: c.bitEnabled,
    apiKeySet: !!c.apiKey, apiKeyHint: c.apiKey ? c.apiKey.slice(-4) : '',
    passPSet: !!c.passP, ready: ready(c),
  };
}

async function saveSettings(b) {
  const cur = (await store.getSettings('hyp')) || {};
  const s = v => String(v ?? '').trim();
  const next = {
    masof: s(b.masof),
    apiKey: b.apiKey ? s(b.apiKey) : (cur.apiKey || ''),
    passP: b.passP ? s(b.passP) : (cur.passP || ''),
    maxPayments: s(b.maxPayments),
    bitEnabled: !!b.bitEnabled,
  };
  const bad = msg => Object.assign(new Error(msg), { isUser: true });
  if (next.masof && !/^\d{10}$/.test(next.masof)) throw bad('מספר מסוף צריך להיות 10 ספרות');
  if (next.maxPayments && !/^([1-9]|1[0-2])$/.test(next.maxPayments)) throw bad('מספר תשלומים: 1 עד 12');
  for (const k of ['apiKey', 'passP']) if (next[k] && !/^[\w-]{3,200}$/.test(next[k])) throw bad('יש תווים לא תקינים במפתח או בסיסמה');
  await store.saveSettings('hyp', { ...next, updated_at: new Date().toISOString() });
  clearCache();
  return publicSettings();
}

// Hyp לא מקבלים חלק מהתווים המיוחדים בשורות הפריטים
function clean(s) { return String(s || '').replace(/[\[\]~&<>"'`;\\{}]/g, '').slice(0, 80); }

module.exports = { enabledMethods, createPayment, verifyReturn, testConnection, publicSettings, saveSettings, ready: async () => ready(await settings()) };
