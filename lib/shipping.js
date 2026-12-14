// הגדרות משלוח ואיסוף עצמי. נשמרות בממשק הניהול (settings/shipping),
// ואם עוד לא נשמרו — ברירת המחדל מגיעה ממשתני הסביבה.
const store = require('./store');

const agorot = v => Math.round(Number(v) * 100);
const envDefaults = () => ({
  fee: agorot(process.env.SHIPPING_FEE ?? 0) || 0,
  freeOver: process.env.FREE_SHIPPING_OVER ? agorot(process.env.FREE_SHIPPING_OVER) : null,
  pickupEnabled: !process.env.PICKUP_DISABLED,
  pickupLocation: process.env.PICKUP_LOCATION || 'רמת עמידר, רמת גן',
});

// מטמון קצר כדי לא לקרוא מהמסד בכל חישוב סל
let cache = null, cachedAt = 0;
async function get() {
  if (cache && Date.now() - cachedAt < 15000) return cache;
  let s = null;
  try { s = await store.getSettings('shipping'); } catch (e) { console.error('[shipping]', e.message); }
  cache = { ...envDefaults(), ...(s || {}) }; cachedAt = Date.now();
  return cache;
}

function userError(msg) { const e = new Error(msg); e.isUser = true; return e; }

async function save(b = {}) {
  const fee = Number(b.fee);
  if (!Number.isFinite(fee) || fee < 0 || fee > 10000) throw userError('מחיר משלוח לא תקין');
  let freeOver = null;
  if (b.freeOver !== '' && b.freeOver != null) {
    const f = Number(b.freeOver);
    if (!Number.isFinite(f) || f <= 0 || f > 1000000) throw userError('סכום למשלוח חינם לא תקין (או להשאיר ריק)');
    freeOver = agorot(f);
  }
  const pickupLocation = String(b.pickupLocation || '').trim().slice(0, 120);
  const pickupEnabled = !!b.pickupEnabled;
  if (pickupEnabled && !pickupLocation) throw userError('יש לכתוב מאיפה האיסוף העצמי');
  const data = { fee: agorot(fee), freeOver, pickupEnabled, pickupLocation, updated_at: new Date().toISOString() };
  await store.saveSettings('shipping', data);
  cache = null;
  return get();
}

module.exports = { get, save };
