// פונקציות משותפות לחנות. הסל נשמר בדפדפן (מזהה מוצר + כמות בלבד, המחיר תמיד מחושב בשרת).
const money = a => { const d = a % 100 ? 2 : 0; return '₪' + (a / 100).toLocaleString('he-IL', { minimumFractionDigits: d, maximumFractionDigits: d }); };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

async function api(url, opts = {}) {
  const res = await fetch(url, { headers: { 'Content-Type': 'application/json' }, ...opts, body: opts.body ? JSON.stringify(opts.body) : undefined });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'שגיאה');
  return data;
}

const Cart = {
  get() { try { return JSON.parse(localStorage.getItem('cart') || '[]'); } catch { return []; } },
  save(items) { try { localStorage.setItem('cart', JSON.stringify(items)); } catch {} Cart.updateBadge(); },
  add(productId, qty = 1) {
    const items = Cart.get(); const it = items.find(i => i.productId === productId);
    if (it) it.qty += qty; else items.push({ productId, qty });
    Cart.save(items);
  },
  setQty(productId, qty) { Cart.save(Cart.get().map(i => i.productId === productId ? { ...i, qty } : i).filter(i => i.qty > 0)); },
  clear() { Cart.save([]); },
  count() { return Cart.get().reduce((s, i) => s + i.qty, 0); },
  updateBadge() { const b = document.getElementById('cart-count'); if (b) b.textContent = Cart.count(); },
};
document.addEventListener('DOMContentLoaded', Cart.updateBadge);
