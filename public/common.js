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

// ───── עזרים לעיצוב החנות ─────
// סמל הלוגו של מנאטינג: שני קלפים בחפיסה, ועל הקדמי האות מ'. בעמוד האפוקסי בצבעי ים וזהב
const LOGO_COLORS = () => document.body?.classList.contains('theme-epoxy')
  ? { bg: '#0f5e78', bg2: '#14a39a', back: '#d9a64e', ink: '#0f5e78' }
  : { bg: '#2f80ed', bg2: '#2bb673', back: '#ffc93c', ink: '#2f80ed' };
const LOGO_SVG = (c = LOGO_COLORS()) => `<svg viewBox="0 0 48 48" aria-hidden="true">
<defs><linearGradient id="lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c.bg}"/><stop offset="1" stop-color="${c.bg2}"/></linearGradient></defs>
<rect x="2" y="2" width="44" height="44" rx="13" fill="url(#lg)"/>
<rect x="11" y="10" width="19" height="27" rx="4" fill="${c.back}" transform="rotate(-14 20.5 23.5)"/>
<rect x="18" y="11" width="19" height="27" rx="4" fill="#fff" transform="rotate(9 27.5 24.5)"/>
<text x="27.8" y="30.5" text-anchor="middle" transform="rotate(9 27.5 24.5)" font-family="Rubik, Arial, sans-serif" font-weight="700" font-size="17" fill="${c.ink}">מ</text></svg>`;
const DIE_SVG = color => `<svg viewBox="0 0 60 60" aria-hidden="true"><rect x="3" y="3" width="54" height="54" rx="14" fill="#fff"/>
<rect x="3" y="3" width="54" height="48" rx="14" fill="#fff" stroke="${color}" stroke-width="3"/>
<circle cx="18" cy="18" r="5" fill="${color}"/><circle cx="30" cy="27" r="5" fill="${color}"/><circle cx="42" cy="36" r="5" fill="${color}"/></svg>`;
const PLACEHOLDERS = ['🎲', '🃏', '♟️', '🧩', '🎯', '🀄'];
const placeholder = id => PLACEHOLDERS[[...String(id)].reduce((s, c) => s + c.charCodeAt(0), 0) % PLACEHOLDERS.length];
const productImg = p => p.image ? `<img src="${esc(p.image)}" alt="${esc(p.name)}" loading="lazy">` : `<span aria-hidden="true">${placeholder(p.id)}</span>`;
const priceHtml = p => p.salePrice != null
  ? `<span class="now">${money(p.salePrice)}</span><span class="old">${money(p.price)}</span>`
  : money(p.price);

function toast(html) {
  let t = document.getElementById('toast');
  if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
  t.innerHTML = html; t.classList.add('show');
  clearTimeout(toast.timer); toast.timer = setTimeout(() => t.classList.remove('show'), 2800);
}

function addToCart(id, name) {
  Cart.add(id);
  toast(`<span>🎉 ${esc(name || 'המוצר')} נוסף לסל</span><a href="/cart.html">לסל ←</a>`);
  const b = document.querySelector('.cart-btn');
  if (b) { b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); }
}

document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.logo-mark').forEach(el => el.innerHTML = LOGO_SVG());
  const tag = document.body.dataset.brandTag || 'חנות קלפים';
  document.querySelectorAll('[data-tagline]').forEach(el => el.textContent = tag);
  document.querySelectorAll('[data-year]').forEach(el => el.textContent = new Date().getFullYear());
  // אנימציית הופעה בגלילה
  const els = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window)) return els.forEach(e => e.classList.add('in'));
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .12 });
  els.forEach(e => io.observe(e));
});

// שם החנות מההגדרות
let _cfg;
async function storeConfig() {
  _cfg ??= api('/api/config').catch(() => ({ storeName: 'מנאטינג', paymentMethods: [], contact: {} }));
  const cfg = await _cfg;
  document.querySelectorAll('[data-store-name]').forEach(el => el.textContent = cfg.storeName);
  return cfg;
}
