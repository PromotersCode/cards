// בחירת ספק הסליקה הפעיל: mock (בדיקה), grow או hyp. נקבע בממשק הניהול.
const store = require('./store');
const grow = require('./grow');
const hyp = require('./hyp');

const PROVIDERS = ['mock', 'grow', 'hyp'];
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
  if (p === 'grow' && (await grow.mode()) === 'mock') throw Object.assign(new Error('Grow מוגדר כרגע במצב בדיקה. הגדירו אותו בלשונית Grow ובחרו סביבת ניסיון או חי'), { isUser: true });
  await store.saveSettings('payments', { provider: p, updated_at: new Date().toISOString() });
  cache = null;
  return p;
}

async function isMock() { return (await provider()) === 'mock'; }

async function enabledMethods() {
  const p = await provider();
  if (p === 'mock') return ['card', 'bit'];
  return p === 'hyp' ? hyp.enabledMethods() : grow.enabledMethods();
}

async function createPayment({ order, items, method, baseUrl }) {
  const p = await provider();
  if (p === 'mock') return { url: `${baseUrl}/mock-pay.html?t=${order.public_token}`, processId: 'mock-' + order.id, processToken: 'mock' };
  return p === 'hyp' ? hyp.createPayment({ order, items, method }) : grow.createPayment({ order, items, method, baseUrl });
}

// לתצוגה בניהול
async function describe() {
  const p = await provider();
  if (p === 'mock') return 'בדיקה (ללא חיוב)';
  if (p === 'hyp') return 'Hyp';
  return 'Grow · ' + ({ sandbox: 'סביבת ניסיון', live: 'חי' }[await grow.mode()] || '');
}

module.exports = { provider, setProvider, isMock, enabledMethods, createPayment, describe };
