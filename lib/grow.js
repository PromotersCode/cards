// חיבור לסליקה של Grow (משולם). כל הקריאות יוצאות מהשרת בלבד, בפורמט FormData.
// GROW_MODE=mock  → מצב בדיקה מקומי בלי חשבון אמיתי (דף תשלום מדומה)
// GROW_MODE=sandbox / live → קריאות אמיתיות ל-Grow
const MODE = process.env.GROW_MODE || 'mock';
const API_URL = process.env.GROW_API_URL ||
  (MODE === 'live'
    ? 'https://secure.meshulam.co.il/api/light/server/1.0/'
    : 'https://sandbox.meshulam.co.il/api/light/server/1.0/');

const USER_ID = process.env.GROW_USER_ID || '';
// 'none' = ערך זמני ב-Secret Manager עד שיהיה חשבון Grow
const API_KEY = process.env.GROW_API_KEY && process.env.GROW_API_KEY !== 'none' ? process.env.GROW_API_KEY : '';
const PAGE_CODES = {
  card: process.env.GROW_PAGE_CODE_CARD || '',
  bit: process.env.GROW_PAGE_CODE_BIT || '',
};

function isMock() { return MODE === 'mock'; }

function enabledMethods() {
  if (isMock()) return ['card', 'bit'];
  return Object.entries(PAGE_CODES).filter(([, v]) => v).map(([k]) => k);
}

async function call(method, fields) {
  const form = new FormData();
  for (const [k, v] of Object.entries(fields)) if (v !== undefined && v !== null && v !== '') form.append(k, String(v));
  const res = await fetch(API_URL + method, { method: 'POST', body: form });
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
  if (isMock()) {
    return { url: `${baseUrl}/mock-pay.html?t=${order.public_token}`, processId: 'mock-' + order.id, processToken: 'mock' };
  }
  const pageCode = PAGE_CODES[method];
  if (!pageCode) throw new Error(`אמצעי התשלום ${method} לא מוגדר`);

  const fields = {
    pageCode, userId: USER_ID, apiKey: API_KEY,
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
  if (process.env.GROW_MAX_PAYMENTS && method === 'card') fields.maxPaymentNum = process.env.GROW_MAX_PAYMENTS;
  items.forEach((it, i) => {
    fields[`productData[${i}][catalogNumber]`] = it.productId;
    fields[`productData[${i}][quantity]`] = it.qty;
    fields[`productData[${i}][price]`] = (it.unitPrice / 100).toFixed(2);
    fields[`productData[${i}][itemDescription]`] = clean(it.name);
  });
  const data = await call('createPaymentProcess', fields);
  if (!data.url) throw new Error('Grow לא החזיר קישור לתשלום');
  return { url: data.url, processId: String(data.processId ?? ''), processToken: String(data.processToken ?? '') };
}

// אישור קבלת העדכון מ-Grow (חובה לפי התיעוד לכל עסקה מוצלחת)
async function approveTransaction(rawFields) {
  if (isMock()) return;
  const flat = flatten(rawFields);
  await call('approveTransaction', { ...flat, pageCode: flat.pageCode || PAGE_CODES.card, userId: USER_ID, apiKey: API_KEY });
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

module.exports = { MODE, isMock, enabledMethods, createPayment, approveTransaction, parseNotification };
