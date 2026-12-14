// חישוב מחירים, קופונים ומשלוח — תמיד בצד השרת. לא סומכים על מחירים שמגיעים מהדפדפן.
const store = require('./store');
const { sectionOf } = require('./sections');

const SHIPPING_FEE = toAgorot(process.env.SHIPPING_FEE ?? '0');
const FREE_SHIPPING_OVER = process.env.FREE_SHIPPING_OVER ? toAgorot(process.env.FREE_SHIPPING_OVER) : null;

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
  const onSale = isOnSale(p);
  return {
    id: p.id, name: p.name, description: p.description, section: sectionOf(p), category: p.category, image: p.image,
    // הראשית קודם, ואחריה שאר תמונות הגלריה
    images: [...new Set([p.image, ...(p.images || [])].filter(Boolean))],
    price: p.price, salePrice: onSale ? p.sale_price : null, saleEndsAt: onSale ? p.sale_ends_at : null,
    finalPrice: effectivePrice(p), inStock: p.stock > 0, stock: p.stock,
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
    if (!store.validId(id) || !Number.isInteger(qty) || qty < 1 || qty > 99) throw userError('פריט לא תקין בסל');
    merged.set(id, (merged.get(id) || 0) + qty);
  }

  const lines = [];
  for (const [id, qty] of merged) {
    const p = await store.getProduct(id);
    if (!p || !p.active) throw userError('אחד המוצרים בסל כבר לא זמין');
    if (p.stock < qty) throw userError(`נשארו רק ${p.stock} יחידות של "${p.name}"`);
    const unit = effectivePrice(p);
    lines.push({ productId: p.id, name: p.name, qty, unitPrice: unit, regularPrice: p.price, onSale: isOnSale(p), lineTotal: unit * qty });
  }

  const subtotal = lines.reduce((s, l) => s + l.lineTotal, 0);
  let discount = 0, coupon = null, couponError = null;
  if (couponCode && String(couponCode).trim()) {
    try { ({ coupon, discount } = await applyCoupon(couponCode, lines)); }
    catch (e) { if (e.isUser) couponError = e.message; else throw e; }
  }
  const afterDiscount = subtotal - discount;
  const pickup = delivery === 'pickup';
  const shipping = pickup || (FREE_SHIPPING_OVER != null && afterDiscount >= FREE_SHIPPING_OVER) ? 0 : SHIPPING_FEE;
  return {
    delivery: pickup ? 'pickup' : 'ship',
    freeShippingOver: FREE_SHIPPING_OVER, shippingFee: SHIPPING_FEE,
    lines, subtotal, discount, shipping, total: afterDiscount + shipping,
    coupon: coupon ? { code: coupon.code, type: coupon.type, value: coupon.value } : null,
    couponError,
  };
}

function userError(msg) { const e = new Error(msg); e.isUser = true; return e; }

const shippingInfo = () => ({ fee: SHIPPING_FEE, freeOver: FREE_SHIPPING_OVER });

module.exports = { quote, publicProduct, toAgorot, isOnSale, userError, shippingInfo };
