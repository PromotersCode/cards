// חיבור לסליקה של Grow (משולם). כל הקריאות יוצאות מהשרת בלבד, בפורמט FormData.
// GROW_MODE=mock  → מצב בדיקה מקומי בלי חשבון אמיתי (דף תשלום מדומה)
// GROW_MODE=sandbox / live → קריאות אמיתיות ל-Grow
// ההגדרות נקבעות בממשק הניהול (נשמרות ב-Firestore) ואם לא הוגדרו שם — ממשתני הסביבה
const store = require('./store');
const URLS = {
  live: 'https://secure.meshulam.co.il/api/light/server/1.0/',
  sandbox: 'https://sandbox.meshulam.co.il/api/light/server/1.0/',
};
const MODES = ['mock', 'sandbox', 'live'];

function fromEnv() {
  const key = process.env.GROW_API_KEY;
  return {
    mode: process.env.GROW_MODE || 'mock',
    userId: process.env.GROW_USER_ID || '',
    apiKey: key && key !== 'none' ? key : '', // 'none' = ערך זמני ב-Secret Manager
    pageCodeCard: process.env.GROW_PAGE_CODE_CARD || '',
    pageCodeBit: process.env.GROW_PAGE_CODE_BIT || '',
    maxPayments: process.env.GROW_MAX_PAYMENTS || '',
  };
}

// מטמון קצר כדי לא לקרוא מ-Firestore בכל בקשה. שינוי בניהול מנקה אותו מיד (בשרת שבו נשמר)
let cache = null, cacheAt = 0;
async function settings() {
  if (cache && Date.now() - cacheAt < 15000) return cache;
  const env = fromEnv();
  let saved = {};
  try { saved = (await store.getSettings('grow')) || {}; } catch (e) { console.error('[grow settings]', e.message); }
  const merged = { ...env };
  for (const k of Object.keys(env)) if (saved[k] != null && saved[k] !== '') merged[k] = String(saved[k]);
  if (!MODES.includes(merged.mode)) merged.mode = 'mock';
  merged.apiUrl = process.env.GROW_API_URL || URLS[merged.mode] || URLS.sandbox;
  cache = merged; cacheAt = Date.now();
  return merged;
}
function clearCache() { cache = null; }

const pageCodes = c => ({ card: c.pageCodeCard, bit: c.pageCodeBit });
async function mode() { return (await settings()).mode; }
async function isMock() { return (await mode()) === 'mock'; }

async function enabledMethods() {
  const c = await settings();
  if (c.mode === 'mock') return ['card', 'bit'];
  return Object.entries(pageCodes(c)).filter(([, v]) => v).map(([k]) => k);
}

async function call(c, method, fields) {
  const form = new FormData();
  for (const [k, v] of Object.entries(fields)) if (v !== undefined && v !== null && v !== '') form.append(k, String(v));
  let res;
  try { res = await fetch(c.apiUrl + method, { method: 'POST', body: form, signal: AbortSignal.timeout(20000) }); }
  catch (e) { throw new Error(`לא הצלחנו להתחבר לשרת של Grow (${e.cause?.code || e.name})`); }
  const text = await res.text();
  let json;
  try { json = JSON.parse(text); } catch { throw new Error(`Grow ${method}: תשובה לא תקינה (${res.status})`); }
  if (String(json.status) !== '1') {
    const msg = json.err?.message || json.err || JSON.stringify(json).slice(0, 300);
    throw new Error(`Grow ${method} נכשל: ${msg}`);
  }
  return json.data || {};
}

// יוצר תהליך תשלום ומחזיר { url, processId, processToken }
async function createPayment({ order, items, method, baseUrl }) {
  const c = await settings();
  if (c.mode === 'mock') {
    return { url: `${baseUrl}/mock-pay.html?t=${order.public_token}`, processId: 'mock-' + order.id, processToken: 'mock' };
  }
  const pageCode = pageCodes(c)[method];
  if (!pageCode) throw new Error(`אמצעי התשלום ${method} לא מוגדר`);

  const fields = {
    pageCode, userId: c.userId, apiKey: c.apiKey,
    sum: (order.total / 100).toFixed(2),
    successUrl: `${baseUrl}/thanks.html?t=${order.public_token}`,
    cancelUrl: `${baseUrl}/cart.html?cancelled=1`,
    notifyUrl: `${baseUrl}/api/grow/notify`,
    description: clean(`הזמנה ${order.id}`),
    'pageField[fullName]': clean(order.customer_name),
    'pageField[phone]': order.phone,
    'pageField[email]': order.email,
    cField1: order.public_token,
    chargeType: 1,
  };
  if (c.maxPayments && Number(c.maxPayments) > 1 && method === 'card') fields.maxPaymentNum = c.maxPayments;
  items.forEach((it, i) => {
    fields[`productData[${i}][catalogNumber]`] = it.productId;
    fields[`productData[${i}][quantity]`] = it.qty;
    fields[`productData[${i}][price]`] = (it.unitPrice / 100).toFixed(2);
    fields[`productData[${i}][itemDescription]`] = clean(it.name);
  });
  const data = await call(c, 'createPaymentProcess', fields);
  if (!data.url) throw new Error('Grow לא החזיר קישור לתשלום');
  return { url: data.url, processId: String(data.processId ?? ''), processToken: String(data.processToken ?? '') };
}

// אישור קבלת העדכון מ-Grow (חובה לפי התיעוד לכל עסקה מוצלחת)
async function approveTransaction(rawFields) {
  const c = await settings();
  if (c.mode === 'mock') return;
  const flat = flatten(rawFields);
  await call(c, 'approveTransaction', { ...flat, pageCode: flat.pageCode || c.pageCodeCard || c.pageCodeBit, userId: c.userId, apiKey: c.apiKey });
}

// בדיקת חיבור מממשק הניהול: פותחת תהליך תשלום של 1 ₪ (לא מחייב כלום) ומחזירה את הקישור
async function testConnection(method, baseUrl) {
  const c = await settings();
  if (c.mode === 'mock') throw new Error('במצב בדיקה אין חיבור ל-Grow. בחרו סביבת ניסיון או חי.');
  if (!c.userId || !c.apiKey) throw new Error('חסרים userId או מפתח API');
  const pageCode = pageCodes(c)[method];
  if (!pageCode) throw new Error('אין קוד דף תשלום לאמצעי הזה');
  const data = await call(c, 'createPaymentProcess', {
    pageCode, userId: c.userId, apiKey: c.apiKey, sum: '1.00', chargeType: 1,
    description: 'בדיקת חיבור', successUrl: `${baseUrl}/`, cancelUrl: `${baseUrl}/`,
    'pageField[fullName]': 'בדיקה בדיקה', 'pageField[phone]': '0500000000',
  });
  return { url: data.url || '' };
}

// הגדרות לתצוגה בניהול — בלי המפתח עצמו
async function publicSettings() {
  const c = await settings();
  const { apiKey, apiUrl, ...rest } = c;
  return { ...rest, apiKeySet: !!apiKey, apiKeyHint: apiKey ? apiKey.slice(-4) : '' };
}

async function saveSettings(b) {
  const cur = (await store.getSettings('grow')) || {};
  const s = String;
  const next = {
    mode: MODES.includes(b.mode) ? b.mode : 'mock',
    userId: s(b.userId ?? '').trim().slice(0, 100),
    pageCodeCard: s(b.pageCodeCard ?? '').trim().slice(0, 100),
    pageCodeBit: s(b.pageCodeBit ?? '').trim().slice(0, 100),
    maxPayments: s(b.maxPayments ?? '').trim(),
    // מפתח ריק = לא לשנות את הקיים
    apiKey: b.apiKey ? s(b.apiKey).trim().slice(0, 200) : (cur.apiKey || ''),
  };
  if (b.clearApiKey) next.apiKey = '';
  if (next.maxPayments && !/^([1-9]|1[0-2])$/.test(next.maxPayments)) throw Object.assign(new Error('מספר תשלומים: 1 עד 12'), { isUser: true });
  for (const k of ['userId', 'pageCodeCard', 'pageCodeBit', 'apiKey'])
    if (next[k] && !/^[\w-]+$/.test(next[k])) throw Object.assign(new Error('יש תווים לא תקינים באחד השדות. העתיקו את הערכים בדיוק כפי שקיבלתם מ-Grow'), { isUser: true });
  if (next.mode !== 'mock') {
    const env = fromEnv();
    if (!(next.userId || env.userId) || !(next.apiKey || env.apiKey)) throw Object.assign(new Error('כדי לעבור לסליקה אמיתית צריך userId ומפתח API'), { isUser: true });
    if (!(next.pageCodeCard || env.pageCodeCard) && !(next.pageCodeBit || env.pageCodeBit)) throw Object.assign(new Error('צריך לפחות קוד דף תשלום אחד (אשראי או ביט)'), { isUser: true });
  }
  await store.saveSettings('grow', { ...next, updated_at: new Date().toISOString() });
  clearCache();
  return publicSettings();
}

// Grow שולח שדות כמו data[processId]. express מפרק אותם לאובייקט — כאן מחזירים לצורה שטוחה.
function flatten(obj, prefix = '', out = {}) {
  for (const [k, v] of Object.entries(obj || {})) {
    const key = prefix ? `${prefix}[${k}]` : k;
    if (v && typeof v === 'object') flatten(v, key, out); else out[key] = v;
  }
  return out;
}

// מוציא את השדות שאנחנו צריכים מהעדכון, בלי להניח מבנה מדויק
function parseNotification(body) {
  const d = body?.data && typeof body.data === 'object' ? body.data : body || {};
  const cf = d.customFields || {};
  return {
    processId: str(d.processId),
    processToken: str(d.processToken),
    transactionId: str(d.transactionId ?? d.transactionCode),
    asmachta: str(d.asmachta),
    sum: d.sum ?? d.paymentSum,
    orderToken: str(cf.cField1 ?? d.cField1 ?? body?.cField1),
  };
}

function str(v) { return v == null ? '' : String(v); }
// Grow מבקש לא לשלוח תווים מיוחדים
function clean(s) { return String(s || '').replace(/[<>"'`;\\{}]/g, '').slice(0, 120); }

module.exports = { mode, isMock, enabledMethods, createPayment, approveTransaction, parseNotification, testConnection, publicSettings, saveSettings };
