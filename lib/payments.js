// בחירת ספק הסליקה הפעיל: mock (בדיקה), grow, hyp או sumit. נקבע בממשק הניהול.
const store = require('./store');
const grow = require('./grow');
const hyp = require('./hyp');
const sumit = require('./sumit');

const PROVIDERS = ['mock', 'grow', 'hyp', 'sumit'];
let cache = null, cacheAt = 0;

async function provider() {
  if (cache && Date.now() - cacheAt < 15000) return cache;
  let p = null;
  try { p = (await store.getSettings('payments'))?.provider; } catch (e) { console.error('[payments]', e.message); }
  // ברירת מחדל לאתרים שהוגדרו לפני שהייתה בחירה: לפי מצב Grow
  if (!PROVIDERS.includes(p)) p = (await grow.mode()) === 'mock' ? 'mock' : 'grow';
  cache = p; cacheAt = Date.now();
  return p;
}

async function setProvider(p) {
  if (!PROVIDERS.includes(p)) throw Object.assign(new Error('ספק לא מוכר'), { isUser: true });
  if (p === 'hyp' && !(await hyp.ready())) throw Object.assign(new Error('קודם צריך לשמור את פרטי Hyp (מסוף, מפתח וסיסמת API)'), { isUser: true });
  if (p === 'sumit' && !(await sumit.ready())) throw Object.assign(new Error('קודם צריך לשמור את פרטי SUMIT (מזהה חברה ומפתח API)'), { isUser: true });
  if (p === 'grow' && (await grow.mode()) === 'mock') throw Object.assign(new Error('Grow מוגדר כרגע במצב בדיקה. הגדירו אותו בלשונית Grow ובחרו סביבת ניסיון או חי'), { isUser: true });
  await store.saveSettings('payments', { provider: p, updated_at: new Date().toISOString() });
  cache = null;
  return p;
}

async function isMock() { return (await provider()) === 'mock'; }

async function enabledMethods() {
  const p = await provider();
  const list = p === 'mock' ? ['card', 'bit'] : await ({ hyp, sumit }[p] || grow).enabledMethods();
  if ((await bitManual()).enabled) list.push('bitmanual');
  return list;
}

// ── ביט בהעברה ידנית: הלקוח מעביר בביט למספר של החנות, ובעל החנות מאשר את ההזמנה בניהול ──
let bmCache = null, bmAt = 0;
async function bitManual() {
  if (bmCache && Date.now() - bmAt < 15000) return bmCache;
  let s = {};
  try { s = (await store.getSettings('bitmanual')) || {}; } catch (e) { console.error('[bitmanual]', e.message); }
  bmCache = { enabled: !!s.enabled && !!s.phone, phone: s.phone || '', name: s.name || '' };
  bmAt = Date.now();
  return bmCache;
}
async function saveBitManual(b) {
  const phone = String(b.phone || '').replace(/[\s-]/g, '');
  const name = String(b.name || '').trim().slice(0, 60);
  if (b.enabled && !/^05\d{8}$/.test(phone)) throw Object.assign(new Error('מספר הטלפון של ביט צריך להיות נייד תקין (05XXXXXXXX)'), { isUser: true });
  await store.saveSettings('bitmanual', { enabled: !!b.enabled, phone, name, updated_at: new Date().toISOString() });
  bmCache = null;
  return bitManual();
}

async function createPayment({ order, items, method, baseUrl }) {
  if (method === 'bitmanual') return { url: `${baseUrl}/bit-pay.html?t=${order.public_token}`, processId: 'bitmanual-' + order.id, processToken: '' };
  const p = await provider();
  if (p === 'mock') return { url: `${baseUrl}/mock-pay.html?t=${order.public_token}`, processId: 'mock-' + order.id, processToken: 'mock' };
  if (p === 'sumit') return sumit.createPayment({ order, method, baseUrl });
  return p === 'hyp' ? hyp.createPayment({ order, items, method }) : grow.createPayment({ order, items, method, baseUrl });
}

// לתצוגה בניהול
async function describe() {
  const p = await provider();
  if (p === 'mock') return 'בדיקה (ללא חיוב)';
  if (p === 'hyp') return 'Hyp';
  if (p === 'sumit') return 'SUMIT';
  return 'Grow · ' + ({ sandbox: 'סביבת ניסיון', live: 'חי' }[await grow.mode()] || '');
}

module.exports = { provider, setProvider, isMock, enabledMethods, createPayment, describe, bitManual, saveBitManual };
