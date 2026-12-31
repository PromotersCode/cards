// חיבור לסליקה של SUMIT (סאמיט), שמחוברת אצלכם לסליקה של Upay.
// תיעוד ה-API: https://api.sumit.co.il/swagger/v1/swagger.json
//
// הזרימה:
//  1. השרת קורא ל-billing/payments/beginredirect עם פרטי ההזמנה ומקבל קישור לדף תשלום של SUMIT
//  2. הלקוח משלם שם באשראי (או בביט, אם מודול ביט מותקן ב-SUMIT ו-Upay מאשרים אותו)
//  3. SUMIT מחזירים את הלקוח אל <האתר>/api/sumit/return?t=<הזמנה>&OG-PaymentID=...
//  4. השרת שולף את התשלום מ-billing/payments/get, בודק שהוא תקין, שייך להזמנה ובסכום הנכון,
//     ורק אז מסמן את ההזמנה כשולמה. SUMIT מפיקים חשבונית/קבלה ושולחים אותה ללקוח.
const store = require('./store');

const API = (process.env.SUMIT_API_URL || 'https://api.sumit.co.il').replace(/\/$/, '');

let cache = null, cacheAt = 0;
async function settings() {
  if (cache && Date.now() - cacheAt < 15000) return cache;
  let saved = {};
  try { saved = (await store.getSettings('sumit')) || {}; } catch (e) { console.error('[sumit settings]', e.message); }
  cache = {
    companyId: saved.companyId || process.env.SUMIT_COMPANY_ID || '',
    apiKey: saved.apiKey || process.env.SUMIT_API_KEY || '',
    maxPayments: saved.maxPayments || '',
    bitEnabled: !!saved.bitEnabled,
  };
  cacheAt = Date.now();
  return cache;
}
function clearCache() { cache = null; }

const ready = c => !!(c.companyId && c.apiKey);
async function enabledMethods() {
  const c = await settings();
  if (!ready(c)) return [];
  return c.bitEnabled ? ['card', 'bit'] : ['card'];
}

async function call(path, body) {
  const c = await settings();
  let res;
  try {
    res = await fetch(API + path, {
      method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ Credentials: { CompanyID: Number(c.companyId), APIKey: c.apiKey }, ...body }),
      signal: AbortSignal.timeout(25000),
    });
  } catch (e) { throw new Error(`לא הצלחנו להתחבר לשרת של SUMIT (${e.cause?.code || e.name})`); }
  let j;
  try { j = await res.json(); } catch { throw new Error(`SUMIT החזירו תשובה לא תקינה (HTTP ${res.status})`); }
  if (j.Status !== 0) {
    const msg = j.UserErrorMessage || (res.status === 401 || res.status === 403 ? 'מזהה החברה או מפתח ה-API שגויים' : 'תקלה טכנית אצל SUMIT');
    if (j.TechnicalErrorDetails) console.error('[sumit]', path, j.TechnicalErrorDetails);
    throw new Error('SUMIT: ' + msg);
  }
  return j.Data || {};
}

const shekels = a => Math.round(a) / 100;

function bitRedirect() {
  return { AutomaticallyRedirectToProviderPaymentPage: 'UpayBit', Payments_Count: 1, MaximumPayments: 1 };
}

// יוצר דף תשלום ומחזיר { url, processId, processToken }
async function createPayment({ order, method, baseUrl, returnUrl, cancelUrl, description }) {
  const c = await settings();
  if (!ready(c)) throw new Error('הסליקה של SUMIT לא הוגדרה');
  // שורות החשבונית: המוצרים, ומשלוח אם יש. כשיש הנחה שולחים שורה אחת בסכום הסופי,
  // כדי שסכום החשבונית יהיה בדיוק מה שהלקוח משלם
  let lines = (order.items || []).filter(i => i.unit_price > 0).map(i => ({ Item: { Name: clean(i.name), SearchMode: 3 }, Quantity: i.qty, UnitPrice: shekels(i.unit_price), Currency: 0 }));
  if (order.shipping) lines.push({ Item: { Name: 'משלוח', SearchMode: 3 }, Quantity: 1, UnitPrice: shekels(order.shipping), Currency: 0 });
  if (!lines.length || order.discount) lines = [{ Item: { Name: 'הזמנה מהאתר', SearchMode: 3 }, Quantity: 1, UnitPrice: shekels(order.total), Currency: 0 }];

  const body = {
    Customer: {
      Name: order.customer_name, Phone: order.phone || null, EmailAddress: order.email || null,
      Address: order.delivery === 'pickup' ? null : (order.address || null),
      SearchMode: 0,
    },
    Items: lines,
    VATIncluded: true,
    RedirectURL: returnUrl || `${baseUrl}/api/sumit/return?t=${encodeURIComponent(order.public_token)}`,
    CancelRedirectURL: cancelUrl || `${baseUrl}/cart.html?cancelled=1`,
    ExternalIdentifier: order.public_token,
    Language: 0,
    ExpirationHours: 2,
    DocumentDescription: description || `הזמנה ${order.id} מהאתר`,
    // החשבונית/קבלה נשלחת ללקוח במייל (אם מילא אימייל)
    SendUpdateByEmailAddress: order.email || null,
    // גיבוי: SUMIT שולחים גם לכם עדכון על כל תשלום שהצליח
    UpdateOrganizationOnSuccess: true,
  };
  // תשלומים רק באשראי ורק אם הוגדרו בניהול (0 = בלי תשלומים)
  if (method === 'bit') {
    if (!c.bitEnabled) throw new Error('ביט אינו פעיל בהגדרות SUMIT בחנות');
    Object.assign(body, bitRedirect());
  } else body.MaximumPayments = Number(c.maxPayments) > 1 ? Number(c.maxPayments) : 0;
  const d = await call('/billing/payments/beginredirect/', body);
  if (!d.RedirectURL) throw new Error('SUMIT לא החזירו קישור לדף התשלום');
  return { url: d.RedirectURL, processId: 'sumit-' + order.id, processToken: '' };
}

// אחרי ההפניה: שולפים את התשלום ובודקים אותו. לא סומכים על הפרמטרים שבכתובת
async function verifyPayment(paymentId) {
  if (!/^\d{1,19}$/.test(String(paymentId || ''))) return { ok: false, reason: 'no-payment-id' };
  const d = await call('/billing/payments/get/', { PaymentID: Number(paymentId) });
  const p = d.Payment || {};
  return {
    ok: p.ValidPayment === true, amount: p.Amount, currency: p.Currency, externalId: p.ExternalIdentifier || '',
    paymentId: String(p.ID || paymentId), authNumber: p.AuthNumber || '', status: p.StatusDescription || p.Status || '',
  };
}

async function testConnection(baseUrl, method = 'card') {
  const c = await settings();
  if (!ready(c)) throw new Error('חסרים מזהה חברה או מפתח API');
  const d = await call('/billing/payments/beginredirect/', {
    Customer: { Name: 'בדיקת חיבור מהאתר', SearchMode: 3 },
    Items: [{ Item: { Name: 'בדיקת חיבור', SearchMode: 3 }, Quantity: 1, UnitPrice: 1, Currency: 0 }],
    VATIncluded: true, Language: 0, ExpirationHours: 1, MaximumPayments: 0,
    ...(method === 'bit' ? bitRedirect() : {}),
    RedirectURL: `${baseUrl}/`, CancelRedirectURL: `${baseUrl}/`,
  });
  if (!d.RedirectURL) throw new Error('SUMIT לא החזירו קישור לבדיקה');
  return { url: d.RedirectURL };
}

async function publicSettings() {
  const c = await settings();
  return {
    companyId: c.companyId, maxPayments: c.maxPayments, bitEnabled: c.bitEnabled,
    apiKeySet: !!c.apiKey, apiKeyHint: c.apiKey ? c.apiKey.slice(-4) : '', ready: ready(c),
  };
}

async function saveSettings(b) {
  const cur = (await store.getSettings('sumit')) || {};
  const s = v => String(v ?? '').trim();
  const next = {
    companyId: s(b.companyId),
    apiKey: b.apiKey ? s(b.apiKey) : (cur.apiKey || ''),
    maxPayments: s(b.maxPayments),
    bitEnabled: !!b.bitEnabled,
  };
  const bad = msg => Object.assign(new Error(msg), { isUser: true });
  if (next.companyId && !/^\d{1,15}$/.test(next.companyId)) throw bad('מזהה החברה (Company ID) הוא מספר בלבד');
  if (next.maxPayments && !/^([1-9]|1[0-2])$/.test(next.maxPayments)) throw bad('מספר תשלומים: 1 עד 12');
  if (next.apiKey && !/^[\w\-+/=.]{10,300}$/.test(next.apiKey)) throw bad('מפתח ה-API נראה לא תקין. העתיקו אותו שוב ממסך "מפתחות API" ב-SUMIT');
  await store.saveSettings('sumit', { ...next, updated_at: new Date().toISOString() });
  clearCache();
  return publicSettings();
}

function clean(s) { return String(s || '').replace(/[<>"`\\{}]/g, '').slice(0, 120); }

module.exports = { enabledMethods, createPayment, verifyPayment, testConnection, publicSettings, saveSettings, ready: async () => ready(await settings()) };
