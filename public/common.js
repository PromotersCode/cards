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
    window.track?.('add_to_cart', { items: [{ item_id: String(productId), quantity: qty }] });
  },
  setQty(productId, qty) { Cart.save(Cart.get().map(i => i.productId === productId ? { ...i, qty } : i).filter(i => i.qty > 0)); },
  clear() { Cart.save([]); },
  count() { return Cart.get().reduce((s, i) => s + i.qty, 0); },
  updateBadge() { const b = document.getElementById('cart-count'); if (b) b.textContent = Cart.count(); },
};
document.addEventListener('DOMContentLoaded', Cart.updateBadge);
// קישור למדיניות הפרטיות בתחתית כל עמוד
document.addEventListener('DOMContentLoaded', () => document.querySelector('.footer .wrap > div:not(.copy)')?.insertAdjacentHTML('beforeend', '<a href="/privacy.html">פרטיות</a>'));

// ───── עזרים לעיצוב החנות ─────
// סמל הלוגו של מנאטינג. בעמודי הקלפים: מניפת שלושה קלפים, ועל הקדמי האות מ'.
// בעמוד האפוקסי: בית מזוזה מיציקת אפוקסי עם מ' בזהב, על רקע ים עם פתיתי זהב.
let _logoN = 0;
const LOGO_SVG = (epoxy = document.body?.classList.contains('theme-epoxy')) => {
  const n = ++_logoN, g = id => `${id}${n}`;
  if (epoxy) return `<svg viewBox="0 0 64 64" aria-hidden="true">
<defs>
  <linearGradient id="${g('eb')}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0a3542"/><stop offset=".6" stop-color="#0f5e78"/><stop offset="1" stop-color="#14a39a"/></linearGradient>
  <linearGradient id="${g('em')}" x1="0" y1="0" x2=".35" y2="1"><stop offset="0" stop-color="#9ff0e6"/><stop offset=".3" stop-color="#1ec8c0"/><stop offset=".55" stop-color="#0f5e78"/><stop offset=".72" stop-color="#e7bd6a"/><stop offset=".86" stop-color="#fbe6ea"/><stop offset="1" stop-color="#14a39a"/></linearGradient>
  <linearGradient id="${g('eg')}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbe3a4"/><stop offset=".5" stop-color="#e7bd6a"/><stop offset="1" stop-color="#b07d2a"/></linearGradient>
  <clipPath id="${g('k')}"><rect x="2" y="2" width="60" height="60" rx="17"/></clipPath>
</defs>
<rect x="2" y="2" width="60" height="60" rx="17" fill="url(#${g('eb')})"/>
<g clip-path="url(#${g('k')})">
<path d="M2 46 C16 34 30 58 62 38 L62 45 C40 62 22 44 2 54 Z" fill="#e7bd6a" opacity=".28"/>
<path d="M2 18 C20 8 38 26 62 10" stroke="#7fe3da" stroke-width="2" fill="none" opacity=".35"/>
<g fill="#f3d58a"><circle cx="12" cy="14" r="1.1"/><circle cx="52" cy="50" r="1.3"/><circle cx="50" cy="15" r=".9"/><circle cx="14" cy="50" r=".8"/><circle cx="46" cy="27" r=".7"/></g></g>
<g transform="rotate(10 32 32)">
  <rect x="22" y="8" width="20" height="48" rx="10" fill="url(#${g('em')})" stroke="#f3d58a" stroke-width="1.4"/>
  <rect x="25" y="12" width="4" height="34" rx="2" fill="#fff" opacity=".45"/>
  <text x="32.4" y="25" text-anchor="middle" font-family="'Frank Ruhl Libre', Rubik, serif" font-weight="700" font-size="14" fill="url(#${g('eg')})" stroke="#6b4a12" stroke-width=".4">מ</text>
</g>
<rect x="2.5" y="2.5" width="59" height="59" rx="16.5" fill="none" stroke="#f3d58a" stroke-opacity=".45"/></svg>`;
  return `<svg viewBox="0 0 64 64" aria-hidden="true">
<defs>
  <linearGradient id="${g('cb')}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2f80ed"/><stop offset=".55" stop-color="#27a3c9"/><stop offset="1" stop-color="#2bb673"/></linearGradient>
  <linearGradient id="${g('cf')}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#eef4ff"/></linearGradient>
  <clipPath id="${g('k')}"><rect x="2" y="2" width="60" height="60" rx="17"/></clipPath>
</defs>
<rect x="2" y="2" width="60" height="60" rx="17" fill="url(#${g('cb')})"/>
<path clip-path="url(#${g('k')})" d="M2 2 H62 V24 C44 30 22 18 2 27 Z" fill="#fff" opacity=".13"/>
<g transform="rotate(-24 32 54)"><rect x="21" y="12" width="22" height="31" rx="4" fill="#ffc93c" stroke="#fff" stroke-width="1.4"/><rect x="24" y="15" width="16" height="25" rx="2.5" fill="none" stroke="#fff" stroke-opacity=".7" stroke-dasharray="2 2"/></g>
<g transform="rotate(-7 32 54)"><rect x="21" y="12" width="22" height="31" rx="4" fill="#ff6b6b" stroke="#fff" stroke-width="1.4"/><text x="32" y="32" text-anchor="middle" font-size="11" fill="#fff" opacity=".85">♠</text></g>
<g transform="rotate(12 32 54)">
  <rect x="21" y="12" width="22" height="31" rx="4" fill="url(#${g('cf')})" stroke="#1b3a6b" stroke-opacity=".15"/>
  <text x="25.6" y="19" text-anchor="middle" font-size="5.5" fill="#ff6b6b">♥</text>
  <text x="38.4" y="39.5" text-anchor="middle" font-size="5.5" fill="#ff6b6b" transform="rotate(180 38.4 37.6)">♥</text>
  <text x="32.2" y="34" text-anchor="middle" font-family="Rubik, Arial, sans-serif" font-weight="700" font-size="17" fill="#1b3a6b">מ</text>
</g>
<path d="M51 9 l1.3 3.2 3.2 1.3 -3.2 1.3 -1.3 3.2 -1.3 -3.2 -3.2 -1.3 3.2 -1.3 z" fill="#fff" opacity=".9"/></svg>`;
};
const DIE_SVG = color => `<svg viewBox="0 0 60 60" aria-hidden="true"><rect x="3" y="3" width="54" height="54" rx="14" fill="#fff"/>
<rect x="3" y="3" width="54" height="48" rx="14" fill="#fff" stroke="${color}" stroke-width="3"/>
<circle cx="18" cy="18" r="5" fill="${color}"/><circle cx="30" cy="27" r="5" fill="${color}"/><circle cx="42" cy="36" r="5" fill="${color}"/></svg>`;
const PLACEHOLDERS = ['🎲', '🃏', '♟️', '🧩', '🎯', '🀄'];
const placeholder = id => PLACEHOLDERS[[...String(id)].reduce((s, c) => s + c.charCodeAt(0), 0) % PLACEHOLDERS.length];
const productImg = p => p.image ? `<img src="${esc(p.image)}" alt="${esc(p.name)}" loading="lazy">` : `<span aria-hidden="true">${placeholder(p.id)}</span>`;
const priceHtml = p => p.free ? '<b class="free-tag">🎉 חינם</b>' : p.salePrice != null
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

// כפתור "האזור האישי" בכותרת של כל עמוד: "כניסה" למי שלא מחובר, והמנים למי שמחובר
(() => {
  if (typeof document === 'undefined') return;
  const add = () => {
    const cart = document.querySelector('.topbar .cart-btn');
    if (!cart || document.querySelector('.topbar .me-btn')) return;
    let token = ''; try { token = localStorage.getItem('member:token') || ''; } catch {}
    const a = document.createElement('a');
    a.href = '/account.html'; a.className = 'btn me-btn';
    a.setAttribute('aria-label', 'האזור האישי');
    a.innerHTML = `👤 <span class="me-txt">${token ? 'האזור האישי' : 'כניסה'}</span>`;
    if (location.pathname === '/account.html') a.setAttribute('aria-current', 'page');
    cart.before(a);
    if (!token) return;
    fetch('/api/member/me', { headers: { 'x-member': token } }).then(r => r.ok ? r.json() : null).then(m => {
      if (!m) return;
      a.querySelector('.me-txt').textContent = mani(m.balance);
      a.title = `${m.email} · המנים בחשבון`;
    }).catch(() => {});
  };
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', add) : add();
})();

// ריבוע שיווקי: "קונים משחק, מקבלים X% במתנה למשחקי האונליין".
// מוצג רק כשההטבה מופעלת בניהול, והאחוז נלקח מההגדרה שם.
const GIFT_SVG = () => `<svg viewBox="0 0 240 240" role="img" aria-label="מתנה: קלפים וטלפון">
  <defs>
    <linearGradient id="gpBg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2f80ed"/><stop offset="1" stop-color="#2bb673"/></linearGradient>
    <linearGradient id="gpBox" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff6b8b"/><stop offset="1" stop-color="#e2456a"/></linearGradient>
  </defs>
  <rect width="240" height="240" rx="34" fill="url(#gpBg)"/>
  <circle cx="190" cy="52" r="46" fill="#fff" opacity=".10"/><circle cx="40" cy="200" r="60" fill="#fff" opacity=".08"/>
  <g transform="translate(52 34) rotate(-16)"><rect width="58" height="82" rx="9" fill="#fff"/><text x="29" y="52" text-anchor="middle" font-size="34" fill="#e2456a">♥</text></g>
  <g transform="translate(92 22) rotate(4)"><rect width="58" height="82" rx="9" fill="#fff"/><text x="29" y="52" text-anchor="middle" font-size="34" fill="#1e2a3a">♠</text></g>
  <g transform="translate(136 34) rotate(20)"><rect width="58" height="82" rx="9" fill="#fff"/><text x="29" y="52" text-anchor="middle" font-size="32" fill="#ffc93c">★</text></g>
  <rect x="58" y="120" width="124" height="88" rx="12" fill="url(#gpBox)"/>
  <rect x="50" y="104" width="140" height="30" rx="10" fill="#ff8aa3"/>
  <rect x="111" y="104" width="18" height="104" fill="#ffc93c"/>
  <path d="M120 104c-10-22-38-26-40-10-2 14 24 12 40 10zM120 104c10-22 38-26 40-10 2 14-24 12-40 10z" fill="#ffc93c"/>
  <g transform="translate(166 132)"><rect width="46" height="78" rx="9" fill="#1e2a3a"/><rect x="5" y="9" width="36" height="56" rx="4" fill="#e3f7ec"/>
    <text x="23" y="45" text-anchor="middle" font-size="22">🎲</text></g>
  <g fill="#fff"><path d="M30 70l4 9 9 4-9 4-4 9-4-9-9-4 9-4z"/><path d="M206 108l3 6 6 3-6 3-3 6-3-6-6-3 6-3z" opacity=".85"/><path d="M40 136l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" opacity=".7"/></g>
</svg>`;
(() => {
  if (typeof document === 'undefined') return;
  const run = async () => {
    const spots = document.querySelectorAll('[data-gift-promo]');
    if (!spots.length) return;
    let b = null;
    try { b = (await fetch('/api/member/plans').then(r => r.ok ? r.json() : {})).bonus; } catch {}
    const pct = Number(b?.percent) || 0;
    if (pct <= 0) return; // ההטבה כבויה בניהול: לא מציגים כלום
    const p = pct.toLocaleString('he-IL', { maximumFractionDigits: 1 });
    const ex = n => mani(Math.floor(n * pct));
    spots.forEach(el => {
      const cart = el.dataset.giftPromo === 'cart';
      const onOnline = location.pathname === '/online.html';
      const cta = onOnline ? `<a href="/#shop" class="btn">🛍️ לחנות המשחקים ←</a>` : `<a href="/online.html" class="btn btn-white">🎮 מה משחקים אונליין?</a>`;
      el.innerHTML = `<div class="${el.classList.contains('section') ? 'wrap' : ''}"><div class="gift-promo reveal in">
        <div class="gp-img">${GIFT_SVG()}<span class="gp-badge">${p}%<small>במתנה</small></span></div>
        <div class="gp-txt">
          <span class="eyebrow">🎁 מתנה על כל קנייה</span>
          <h2>${cart ? `${p}% מהקנייה חוזרים אליכם למשחקי האונליין` : `קונים משחק לשולחן, מקבלים ${p}% ממנו למשחקים בטלפון`}</h2>
          ${cart
            ? `<p>על כל משחק פיזי בסל נטענים לכם <b>${p}% מהמחיר</b> במנים, המטבע של משחקי האונליין. המנים מחכים באזור האישי מיד אחרי התשלום.</p>`
            : `<p>ערב המשחקים לא נגמר כשמקפלים את הקופסה. על כל משחק פיזי שאתם קונים, <b>${p}% מהמחיר חוזרים אליכם</b> במנים, המטבע של משחקי האונליין: פותחים שולחן, שולחים קוד בוואטסאפ, וממשיכים לשחק עם הסבתא בחיפה, עם הנכדים בצבא ועם החברים מהעבודה.</p>
          <ul class="gp-points"><li>🃏 משחק ב-₪150 = <b>${ex(150)}</b> במתנה</li><li>⚡ נטען אוטומטית מיד אחרי הקנייה</li><li>👨‍👩‍👧‍👦 רק מי שפותח שולחן משלם, כל השאר משחקים חינם</li></ul>
          <div class="gp-btns">${cta}</div>`}
        </div></div></div>`;
      el.hidden = false;
    });
  };
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', run) : run();
})();


// Keep game links alongside the departments configured in the shop.
document.addEventListener('DOMContentLoaded',async()=>{
  const nav=document.querySelector('.topbar .sec-switch');
  if(!nav)return;
  const {sections}=await storeConfig();
  if(!sections?.length)return;
  const path=location.pathname, current=document.body.dataset.shopSection;
  const extra=[...nav.querySelectorAll('a')].filter(a=>a.pathname!=='/'&&!sections.some(d=>d.page===a.pathname));
  const links=[{id:'all',page:'/#shop',name:'כל המוצרים'},...sections].map(d=>{
    const a=document.createElement('a');
    a.href=d.page;a.textContent=d.name;
    if(current?current===d.id:d.id==='all'?['/','/index.html'].includes(path):path===d.page)a.setAttribute('aria-current','page');
    return a;
  });
  nav.replaceChildren(...links,...extra);
});

document.addEventListener('DOMContentLoaded', async () => {
  const path = location.pathname;
  const product = path.startsWith('/product/');
  if (!product && !path.startsWith('/category/') &&
      !['/', '/index.html', '/mezuzot.html', '/cart.html', '/online.html', '/thanks.html', '/bit-pay.html', '/account.html'].includes(path)) return;
  const {contact} = await storeConfig();
  const phone = contact?.whatsapp;
  if (!/^[1-9]\d{7,14}$/.test(phone || '')) return;
  const title = product && document.querySelector('h1')?.textContent.trim();
  const message = title ? 'שלום, יש לי שאלה על '+title+'\n'+location.origin+path :
    path === '/cart.html' ? 'שלום, יש לי שאלה לגבי סל הקניות באתר מנאטינג.' :
    'שלום, יש לי שאלה לשירות הלקוחות של מנאטינג.';
  const link = document.createElement('a');
  link.href = 'https://wa.me/'+phone+'?text='+encodeURIComponent(message);
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.className = 'shop-whatsapp';
  link.title = 'שירות לקוחות בוואטסאפ';
  link.setAttribute('aria-label',link.title+' (פתיחה בחלון חדש)');
  link.innerHTML = `<svg aria-hidden="true" width="29" height="29" viewBox="0 0 32 32" fill="none">
    <path d="M4 28l1.7-6A12.6 12.6 0 1 1 10 26.5L4 28Z" stroke="white" stroke-width="2.1" stroke-linejoin="round"/>
    <path fill="white" d="M12 9c-.7-.3-1.6 0-2.1.6-2.2 2.3-.8 5.8 2.4 9 2.9 3 7 5 9.4 2.9.8-.7 1.2-2.3.8-2.6l-3.6-1.8c-.7-.2-1.4 1.4-2.1 1.6-1.4-.4-4-2.9-4.4-4.2.3-.8 1.8-1.5 1.4-2.3L12.5 9.5Z"/>
  </svg><span>שירות לקוחות</span>`;
  const style = document.createElement('style');
  style.textContent = `
    a.shop-whatsapp{position:fixed;left:16px;bottom:calc(16px + env(safe-area-inset-bottom));z-index:45;display:flex;align-items:center;gap:8px;padding:10px 15px;border:2px solid white;border-radius:40px;background:#087450;color:white;font:600 15px Rubik,Arial;text-decoration:none;box-shadow:0 4px 16px #10332933}
    a.shop-whatsapp:hover{background:#065e42}
    a.shop-whatsapp:focus-visible{outline:3px solid #184f93;outline-offset:3px}
    @media(max-width:650px){a.shop-whatsapp{left:10px;padding:9px;bottom:calc(12px + env(safe-area-inset-bottom))}a.shop-whatsapp span{display:none}}
  `;
  document.head.append(style);
  document.body.append(link);
});
