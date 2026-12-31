// חישוב מחירים, קופונים ומשלוח — תמיד בצד השרת. לא סומכים על מחירים שמגיעים מהדפדפן.
const store = require('./store');
const members = require('./members');
const { mani } = require('../public/mani');
const { sectionOf } = require('./sections');

const shippingSettings = require('./shipping');

function toAgorot(v) {
  const n = Number(v);
  if (!Number.isFinite(n) || n < 0) throw new Error('סכום לא תקין');
  return Math.round(n * 100);
}

function nowIso() { return new Date().toISOString(); }

// האם המבצע פעיל כרגע
function isOnSale(p, now = nowIso()) {
  return p.sale_price != null && p.sale_price < p.price && (!p.sale_ends_at || now < p.sale_ends_at);
}

function effectivePrice(p) { return isOnSale(p) ? p.sale_price : p.price; }

// פורמט מוצר לחנות
function publicProduct(p) {
  const images=[...new Set([p.image,...(p.images||[]),...(p.componentImages||[])].filter(Boolean))];
  const onSale = isOnSale(p);
  return {
    id: p.id, name: p.name, ...(p.bundle?.length ? {bundle:p.bundle,stockReason:p.stockReason||""} : {}), description: p.description, section: sectionOf(p), category: p.category, image: images[0] || p.image,
    ages:p.ages||'', duration:p.duration||'', instructions:p.instructions||'',
    // הראשית קודם, ואחריה שאר תמונות הגלריה
    images,
    price: p.price, salePrice: onSale ? p.sale_price : null, saleEndsAt: onSale ? p.sale_ends_at : null,
    finalPrice: effectivePrice(p), inStock: p.stock > 0 || !p.price, stock: p.stock,
    // מוצר חינמי: משחקים בו מיד, בלי סל
    free: !p.price, playUrl: !p.price ? (p.play_url || '/online.html') : null,
  };
}

// בדיקת קופון מול הסל. מחזיר { coupon, discount } או זורק שגיאה עם הודעה ללקוח
async function applyCoupon(code, lines) {
  const c = await store.getCoupon(code);
  const now = nowIso();
  if (!c || !c.active) throw userError('קוד הקופון לא קיים');
  if (c.starts_at && now < c.starts_at) throw userError('הקופון עדיין לא בתוקף');
  if (c.expires_at && now > c.expires_at) throw userError('תוקף הקופון פג');
  if (c.max_uses != null && c.used_count >= c.max_uses) throw userError('הקופון נוצל עד הסוף');

  const eligible = lines
    .filter(l => !(c.exclude_sale_items && l.onSale))
    .reduce((s, l) => s + l.lineTotal, 0);
  const subtotal = lines.reduce((s, l) => s + l.lineTotal, 0);

  if (subtotal < c.min_order) throw userError(`הקופון תקף מהזמנה של ${(c.min_order / 100).toFixed(2)} ₪`);
  if (eligible === 0) throw userError('הקופון לא חל על מוצרים במבצע');

  let discount = c.type === 'percent' ? Math.round(eligible * c.value / 100) : c.value;
  discount = Math.min(discount, eligible);
  return { coupon: c, discount };
}

// בונה הצעת מחיר מלאה לסל: items = [{productId, qty}]
async function quote(items, couponCode, delivery = 'ship') {
  if (!Array.isArray(items) || items.length === 0) throw userError('הסל ריק');
  if (items.length > 100) throw userError('יותר מדי פריטים');

  const merged = new Map();
  for (const it of items) {
    const id = String(it.productId ?? ''), qty = Number(it.qty);
    if (!(store.validId(id) || members.isSubId(id)) || !Number.isInteger(qty) || qty < 1 || qty > 99) throw userError('פריט לא תקין בסל');
    merged.set(id, (merged.get(id) || 0) + qty);
  }

  const lines = [];
  let catalog;
  for (const [id, qty] of merged) {
    // מנוי למשחקים אונליין: מוצר דיגיטלי בלי מלאי ובלי משלוח
    if (members.isSubId(id)) {
      const plan = await members.planForCart(id);
      if (!plan) throw userError('המנוי שבסל כבר לא זמין');
      if (qty > 10) throw userError('אפשר עד 10 מנויים בהזמנה');
      lines.push({ productId: id, name: `מנוי משחקים אונליין: ${plan.name}`, qty, unitPrice: plan.price, regularPrice: plan.price, onSale: false,
        lineTotal: plan.price * qty, digital: true, subValue: plan.value });
      continue;
    }
    catalog ??= new Map((await store.listProducts()).map(x=>[x.id,x]));
    const p = catalog.get(id);
    if (!p || !p.active) throw userError('אחד המוצרים בסל כבר לא זמין');
    if (!p.price) throw userError(`"${p.name}" חינמי: משחקים בו ישר מהחנות, בלי סל`);
    if(p.stockReason)throw userError(p.name+' — '+p.stockReason);
    if (p.stock < qty) throw userError(`נשארו רק ${p.stock} יחידות של "${p.name}"`);
    const unit = effectivePrice(p);
    lines.push({ productId: p.id, name: p.name, ...(p.bundle?.length ? {bundle:p.bundle} : {}), qty, unitPrice: unit, regularPrice: p.price, onSale: isOnSale(p), lineTotal: unit * qty });
  }

  const subtotal = lines.reduce((s, l) => s + l.lineTotal, 0);
  for(const [id,count] of require('./bundles').quantities(lines)){
    const child=catalog.get(id);
    if(!child?.active || count>child.stock)throw userError('אין מספיק מלאי של ״'+(child?.name||'מוצר')+'״ לכל הפריטים והבאנדלים בסל');
  }
  let discount = 0, coupon = null, couponError = null;
  const physical = lines.filter(l => !l.digital);
  if (couponCode && String(couponCode).trim()) {
    // קופונים חלים על כל הסל, כולל מנויים
    try { ({ coupon, discount } = await applyCoupon(couponCode, lines)); }
    catch (e) { if (e.isUser) couponError = e.message; else throw e; }
  }
  const afterDiscount = subtotal - discount;
  const sh = await shippingSettings.get();
  const pickup = delivery === 'pickup' && sh.pickupEnabled;
  const digitalOnly = !physical.length;
  // משלוח חינם נבדק רק על המוצרים (אחרי החלק שלהם בהנחה), לא על מנויים
  const goods = physical.reduce((x, l) => x + l.lineTotal, 0);
  const goodsAfterDiscount = subtotal ? goods - Math.round(discount * goods / subtotal) : 0;
  const shipping = digitalOnly || pickup || (sh.freeOver != null && goodsAfterDiscount >= sh.freeOver) ? 0 : sh.fee;
  // מתנה על קנייה: אחוז ממה שמשלמים על המוצרים הפיזיים (אחרי ההנחה, בלי משלוח) נטען כמנים למשחקי האונליין
  const ms = await members.settings();
  const bonusValue = ms.bonus.enabled && physical.length ? Math.floor(goodsAfterDiscount * ms.bonus.percent / 100) : 0;
  if (bonusValue > 0) lines.push({ productId: members.BONUS_ID, name: `מתנה: ${mani(bonusValue)} למשחקי אונליין (${ms.bonus.percent}% מהמוצרים)`,
    qty: 1, unitPrice: 0, regularPrice: 0, onSale: false, lineTotal: 0, digital: true, subValue: bonusValue, bonus: true });
  return {
    delivery: digitalOnly ? 'digital' : pickup ? 'pickup' : 'ship', digitalOnly, hasSubs: lines.some(l => l.digital), goodsSubtotal: goods, goodsAfterDiscount,
    freeShippingOver: sh.freeOver, shippingFee: sh.fee,
    lines, subtotal, discount, shipping, total: afterDiscount + shipping, bonus: bonusValue ? { value: bonusValue, percent: ms.bonus.percent } : null,
    coupon: coupon ? { code: coupon.code, type: coupon.type, value: coupon.value } : null,
    couponError,
  };
}

function userError(msg) { const e = new Error(msg); e.isUser = true; return e; }

module.exports = { quote, publicProduct, toAgorot, isOnSale, userError };
