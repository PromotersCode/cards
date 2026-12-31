// שכבת הנתונים: Firestore בענן, או תחליף מקומי בפיתוח.
// כל הסכומים נשמרים באגורות (מספר שלם).
//
// אוספים (collections):
//   products  — מוצרים (מזהה אוטומטי)
//   coupons   — קופונים (מזהה המסמך = קוד הקופון באותיות גדולות, וכך הוא ייחודי)
//   orders    — הזמנות (מזהה המסמך = טוקן אקראי; number = מספר הזמנה רץ)
//   counters  — מונה מספרי הזמנות
//   messages  — פניות מטופס צור קשר
//   settings  — הגדרות שנקבעות בממשק הניהול (למשל grow)
//   members, member_ledger, member_charges, login_codes, sub_orders — מנויים למשחקים אונליין (lib/members.js)
const path = require('path');
const bundles = require('./bundles');

function createDb() {
  const useFake = process.env.DB === 'local' || (!process.env.GOOGLE_CLOUD_PROJECT && !process.env.K_SERVICE && !process.env.FIRESTORE_EMULATOR_HOST);
  if (useFake) {
    const { FakeFirestore } = require('./fake-firestore');
    const file = process.env.LOCAL_DB_FILE === 'memory' ? null
      : process.env.LOCAL_DB_FILE || path.join(process.env.DATA_DIR || path.join(__dirname, '..', 'data'), 'local-db.json');
    if (file) require('fs').mkdirSync(path.dirname(file), { recursive: true });
    return { db: new FakeFirestore(file), kind: 'local' };
  }
  const { Firestore } = require('@google-cloud/firestore');
  return { db: new Firestore({ databaseId: process.env.FIRESTORE_DATABASE || '(default)', ignoreUndefinedProperties: true }), kind: 'firestore' };
}

const { db, kind } = createDb();
const col = name => db.collection(name);
const withId = s => (s.exists ? { id: s.id, ...s.data() } : null);
const now = () => new Date().toISOString();
const byCreatedDesc = (a, b) => (b.created_at || '').localeCompare(a.created_at || '');

// ───── מוצרים ─────
// קטלוג של חנות קטנה-בינונית נטען כולו ומסונן בזיכרון — פשוט, זול, ולא דורש אינדקסים
async function listProducts({ activeOnly = false } = {}) {
  const snap = await col('products').get();
  const products=snap.docs.map(withId);
  const catalog=new Map(products.map(p=>[p.id,p]));
  return products.filter(p=>!activeOnly||p.active).map(p=>bundles.resolve(p,catalog)).sort(byCreatedDesc);
}
async function getProduct(id) {
  if (!validId(id)) return null;
  const p=withId(await col('products').doc(id).get());
  if(!p?.bundle?.length)return p;
  return (await listProducts()).find(x=>x.id===id)||null;
}
async function saveCatalogProduct(id,fields,create=false){
  if(!create&&!validId(id))return null;
  const ref=create?col('products').doc():col('products').doc(id);
  await db.runTransaction(async tx=>{
    const products=(await tx.get(col('products'))).docs.map(withId);
    const old=products.find(p=>p.id===ref.id);
    if(!create&&!old)return;
    const p=fields?{...old,...fields}:null;
    bundles.validate(p,ref.id,products);
    if(!p){tx.delete(ref);return;}
    delete p.id;
    if(create)p.created_at=now();
    tx.set(ref,p);
  });
  return fields?getProduct(ref.id):null;
}
const createProduct = p => saveCatalogProduct(null,p,true);
const updateProduct = (id,p) => saveCatalogProduct(id,p);
const deleteProduct = id => saveCatalogProduct(id,null);

// ───── קופונים ─────
async function listCoupons() { return (await col('coupons').get()).docs.map(withId).sort(byCreatedDesc); }
async function getCoupon(code) {
  const id = String(code || '').trim().toUpperCase();
  if (!/^[A-Z0-9_-]{1,30}$/.test(id)) return null;
  return withId(await col('coupons').doc(id).get());
}
// יוצר או מעדכן קופון. אם הקוד השתנה — מעבירים את המסמך לקוד החדש
async function saveCoupon(oldCode, c) {
  return db.runTransaction(async t => {
    const newRef = col('coupons').doc(c.code);
    const oldRef = oldCode ? col('coupons').doc(oldCode) : null;
    const old = oldRef ? await t.get(oldRef) : null;
    if (oldRef && !old.exists) throw notFound();
    if (!oldRef || oldCode !== c.code) {
      if ((await t.get(newRef)).exists) throw dup();
      const base = old ? old.data() : { used_count: 0, created_at: now() };
      t.set(newRef, { ...base, ...c });
      if (oldRef) t.delete(oldRef);
    } else {
      t.update(newRef, c);
    }
    return c.code;
  }).then(getCoupon);
}
async function deleteCoupon(code) { if (/^[A-Z0-9_-]{1,30}$/.test(code)) await col('coupons').doc(code).delete(); }

// ───── הזמנות ─────
async function createOrder(token, order) {
  return db.runTransaction(async t => {
    const counterRef = col('counters').doc('orders');
    const c = await t.get(counterRef);
    const number = (c.exists ? c.data().last : 1000) + 1;
    t.set(counterRef, { last: number });
    t.set(col('orders').doc(token), { ...order, number, status: 'pending', created_at: now(), paid_at: null });
    return number;
  });
}
async function getOrder(token) {
  if (!/^[a-f0-9]{32}$/.test(String(token))) return null;
  return withId(await col('orders').doc(String(token)).get());
}
async function findOrderByProcessId(processId) {
  if (!processId) return null;
  const s = await col('orders').where('grow_process_id', '==', String(processId)).limit(1).get();
  return s.empty ? null : withId(s.docs[0]);
}
async function updateOrder(token, fields) { await col('orders').doc(token).update(fields); }
async function listOrders(status, limit = 500) {
  const q = status ? col('orders').where('status', '==', status) : col('orders');
  return (await q.get()).docs.map(withId).sort(byCreatedDesc).slice(0, limit);
}

// מסמן הזמנה כשולמה: מוריד מלאי ומעדכן ניצול קופון — הכול בטרנזקציה אחת. בטוח לקריאה כפולה.
async function markPaid(token, { transactionId = '', asmachta = '' } = {}) {
  return db.runTransaction(async t => {
    const ref = col('orders').doc(token);
    const snap = await t.get(ref);
    if (!snap.exists || snap.data().status !== 'pending') return false;
    const o = snap.data();
    // ב-Firestore כל הקריאות חייבות לבוא לפני הכתיבות
    const needed=bundles.quantities(o.items);
    const productIds=[...needed.keys()];
    const prodSnaps = await Promise.all(productIds.map(id => t.get(col('products').doc(id))));
    const couponRef = o.coupon_code ? col('coupons').doc(o.coupon_code) : null;
    const couponSnap = couponRef ? await t.get(couponRef) : null;
    // אותו תשלום לא יכול לסמן שתי הזמנות שונות כשולמו
    const claimRef = transactionId ? col('payment_claims').doc(String(transactionId).replace(/[^A-Za-z0-9]/g, '')) : null;
    const claimSnap = claimRef ? await t.get(claimRef) : null;
    if (claimSnap?.exists && claimSnap.data().order !== token) return false;

    t.update(ref, { status: 'paid', paid_at: now(), grow_transaction_id: String(transactionId), asmachta: String(asmachta) });
    prodSnaps.forEach(ps => {
      if (!ps.exists) return;
      const qty = needed.get(ps.id);
      t.update(ps.ref || col('products').doc(ps.id), { stock: Math.max((ps.data().stock || 0) - qty, 0) });
    });
    if (claimRef) t.set(claimRef, { order: token, at: now() });
    if (couponSnap?.exists) t.update(couponRef, { used_count: (couponSnap.data().used_count || 0) + 1 });
    return true;
  });
}

// ───── פניות ─────
async function createMessage(m) { await col('messages').doc().set({ ...m, handled: false, created_at: now() }); }
async function listMessages() { return (await col('messages').get()).docs.map(withId).sort(byCreatedDesc).slice(0, 500); }
async function updateMessage(id, fields) {
  if (!validId(id)) return;
  const ref = col('messages').doc(id);
  if ((await ref.get()).exists) await ref.update(fields);
}
async function deleteMessage(id) { if (validId(id)) await col('messages').doc(id).delete(); }

// ───── הגדרות ─────
async function getSettings(name) { const d = await col('settings').doc(name).get(); return d.exists ? d.data() : null; }
async function saveSettings(name, data) { await col('settings').doc(name).set(data); }

// ───── משחקים אונליין (games: מזהה המסמך = קוד השולחן) ─────
async function getGame(code) { const s = await col('games').doc(code).get(); return s.exists ? s.data() : null; }
// יוצר רק אם הקוד פנוי. מחזיר false אם כבר קיים
async function createGame(code, data) {
  try { await col('games').doc(code).create(data); return true; } catch (e) { if (e.code === 6 || /exist/i.test(e.message)) return false; throw e; }
}
// שינוי בטרנזקציה: fn מקבל את המשחק ומחזיר את הגרסה החדשה (או זורק שגיאה)
async function updateGame(code, fn) {
  return db.runTransaction(async t => {
    const ref = col('games').doc(code);
    const snap = await t.get(ref);
    if (!snap.exists) throw notFound();
    const next = fn(snap.data());
    t.set(ref, next);
    return next;
  });
}

// ───── עזרים ─────
function validId(id) { return /^[A-Za-z0-9]{1,40}$/.test(String(id ?? '')); }
function dup() { const e = new Error('קוד הקופון כבר קיים'); e.isUser = true; return e; }
function notFound() { const e = new Error('לא נמצא'); e.isUser = true; e.status = 404; return e; }

module.exports = {
  kind, validId,
  // גישה ישירה לאוספים, למודולים עם לוגיקה משלהם (מנויים)
  db, col, now,
  listProducts, getProduct, createProduct, updateProduct, deleteProduct,
  listCoupons, getCoupon, saveCoupon, deleteCoupon,
  createOrder, getOrder, findOrderByProcessId, updateOrder, listOrders, markPaid,
  createMessage, listMessages, updateMessage, deleteMessage,
  getSettings, saveSettings,
  getGame, createGame, updateGame,
};
