
// קוד החנות המשותף לכל המחלקות. כל עמוד מגדיר window.SHOP לפני הטעינה:
//   section — מזהה המחלקה, labels — כותרות לזרקורים, empty — טקסטים לקטלוג ריק, stockNote — שורת מלאי
const SHOP = Object.assign({ section: 'cards', labels: [['⭐ המשחק של השבוע', 'אהבנו במיוחד'], ['🔥 שווה להכיר', 'עוד משחק שכדאי שיהיה בבית']],
  empty: ['המשחקים בדרך!', 'אנחנו מסדרים את המדפים. בינתיים אפשר לכתוב לנו ולשאול על כל משחק.', 'לא מצאנו משחק כזה'], more: 'עוד משחקים',
  stockNote: '✓ במלאי, נשלח אליכם בימים הקרובים' }, window.SHOP || {});
let all = [], cat = '';
const byId = id => all.find(p => p.id === id);
const add = id => addToCart(id, byId(id)?.name);

function card(p) {
  const ribbon = p.free ? '<span class="ribbon">חינם!</span>' : !p.inStock ? '<span class="ribbon out">אזל</span>' : p.salePrice != null ? '<span class="ribbon">מבצע!</span>' : '';
  const more = (p.images || []).length > 1 ? `<span class="more">📷 ${p.images.length}</span>` : '';
  return `<article class="product">
    <div class="thumb" onclick="openProduct('${p.id}')" role="button" tabindex="0" aria-label="${esc(p.name)}: פרטים ותמונות">${productImg(p)}${ribbon}${more}</div>
    <div class="body">
      ${p.category ? `<span class="cat">${esc(p.category)}</span>` : ''}
      <h3 onclick="openProduct('${p.id}')">${esc(p.name)}</h3>
      <p class="desc">${esc(p.description).slice(0, 110)}${p.description?.length > 110 ? '…' : ''}</p>
      <div class="foot">
        <span class="price">${priceHtml(p)}</span>
        ${p.free ? `<a class="btn btn-sm play" href="${esc(p.playUrl)}">▶ לשחק עכשיו</a>` : `<button class="btn-sm" ${p.inStock ? '' : 'disabled'} onclick="add('${p.id}')">${p.inStock ? 'לסל +' : 'אזל'}</button>`}
      </div>
    </div></article>`;
}

function render() {
  const q = document.getElementById('q').value.trim().toLowerCase();
  const list = all.filter(p => (!cat || p.category === cat) && (!q || (p.name + ' ' + p.description).toLowerCase().includes(q)));
  document.getElementById('products').innerHTML = list.map(card).join('') ||
    `<div class="empty" style="grid-column:1/-1"><div class="big">${all.length ? '🔍' : '🎁'}</div>
      <h3>${all.length ? SHOP.empty[2] : SHOP.empty[0]}</h3>
      <p class="muted">${all.length ? 'נסו חיפוש אחר, או כתבו לנו ונעזור למצוא.' : SHOP.empty[1]}</p></div>`;
}

function renderCats() {
  const cats = [...new Set(all.map(p => p.category).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'he'));
  const el = document.getElementById('cats');
  if (!cats.length) { el.innerHTML = ''; return; }
  el.innerHTML = ['', ...cats].map(c => `<button class="chip ${c === cat ? 'on' : ''}" data-c="${esc(c)}">${c ? esc(c) : 'הכול'}</button>`).join('');
  el.querySelectorAll('.chip').forEach(b => b.onclick = () => { cat = b.dataset.c; renderCats(); render(); });
}

// מוצרים בזרקור: נבחרים באקראי מכל טעינה, עדיפות למוצרים במבצע
function spotlights() {
  const pool = all.filter(p => p.inStock);
  if (!pool.length) return;
  const sale = pool.filter(p => p.salePrice != null).sort(() => Math.random() - .5);
  const rest = pool.filter(p => p.salePrice == null).sort(() => Math.random() - .5);
  const picks = [...sale, ...rest].slice(0, 2);
  const labels = SHOP.labels;
  picks.forEach((p, i) => {
    const sec = document.getElementById('spot' + (i + 1)); if (!sec) return;
    sec.querySelector('[data-spot]').innerHTML = `
      <div class="img" onclick="openProduct('${p.id}')" role="button" tabindex="0" aria-label="${esc(p.name)}: פרטים ותמונות">${productImg(p)}</div>
      <div>
        <span class="badge">${p.salePrice != null ? '🏷️ במבצע עכשיו' : labels[i][0]}</span>
        <h2>${esc(p.name)}</h2>
        <p class="muted">${esc(p.description).slice(0, 220) || labels[i][1]}</p>
        <div class="price">${p.free ? '🎉 חינם' : p.salePrice != null ? `${money(p.salePrice)} <span class="old">${money(p.price)}</span>` : money(p.price)}</div>
        <div class="actions">
          ${p.free ? `<a class="btn ${i ? 'btn-white' : 'btn-blue'}" href="${esc(p.playUrl)}">▶ לשחק עכשיו</a>` : `<button class="${i ? 'btn-white' : 'btn-blue'}" onclick="add('${p.id}')">🛒 הוספה לסל</button>`}
          <a class="btn btn-ghost" href="#shop" ${i ? 'style="color:#fff;box-shadow:inset 0 0 0 2px #fff"' : ''}>${SHOP.more}</a>
        </div>
      </div>
      <span class="sparkle" aria-hidden="true">${(SHOP.sparkles || '★♥')[i] || '★'}</span>`;
    sec.hidden = false;
  });
}

// ── חלון מוצר עם גלריה ──
let pmProduct = null, pmIdx = 0, pmLastFocus = null;
const pmEl = document.getElementById('pm');

function openProduct(id, push = true) {
  const p = byId(id); if (!p) return;
  pmProduct = p; pmIdx = 0; pmLastFocus = document.activeElement;
  const imgs = p.images || [];
  document.getElementById('pmInfo').innerHTML = `
    ${p.category ? `<span class="cat">${esc(p.category)}</span>` : ''}
    <h2 id="pmTitle">${esc(p.name)}</h2>
    <div class="price">${priceHtml(p)}</div>
    <span class="stock ${p.inStock ? 'ok' : 'error'}">${p.free ? '🎉 חינם: לוחצים ומשחקים, בלי סל ובלי תשלום' : p.inStock ? SHOP.stockNote : 'אזל מהמלאי כרגע'}</span>
    ${p.description ? `<p class="desc">${esc(p.description)}</p>` : ''}
    <div class="actions">
      ${p.free ? `<a class="btn btn-blue" href="${esc(p.playUrl)}">▶ לשחק עכשיו</a>`
        : `<button class="btn-blue" ${p.inStock ? '' : 'disabled'} onclick="add('${p.id}')">🛒 ${p.inStock ? 'הוספה לסל' : 'אזל'}</button>
      <a class="btn btn-ghost" href="/cart.html">לסל הקניות</a>`}
    </div>`;
  document.getElementById('pmThumbs').innerHTML = imgs.length > 1
    ? imgs.map((u, i) => `<button type="button" aria-label="תמונה ${i + 1}" onclick="pmShow(${i})"><img src="${esc(u)}" alt="" loading="lazy"></button>`).join('') : '';
  pmShow(0);
  pmEl.classList.add('open'); pmEl.setAttribute('aria-hidden', 'false'); document.body.classList.add('pm-lock');
  pmEl.querySelector('.pm-close').focus();
  if (push) history.pushState({ p: id }, '', '#p=' + id);
}

function pmShow(i) {
  const imgs = pmProduct.images || [];
  pmIdx = imgs.length ? (i + imgs.length) % imgs.length : 0;
  const stage = document.getElementById('pmStage');
  stage.querySelector('.pm-img').innerHTML = imgs.length
    ? `<img src="${esc(imgs[pmIdx])}" alt="${esc(pmProduct.name)}${imgs.length > 1 ? ` (${pmIdx + 1})` : ''}">`
    : `<span aria-hidden="true">${placeholder(pmProduct.id)}</span>`;
  const multi = imgs.length > 1;
  stage.querySelectorAll('.pm-nav').forEach(b => b.hidden = !multi);
  const cnt = stage.querySelector('.pm-count'); cnt.hidden = !multi; cnt.textContent = `${pmIdx + 1} / ${imgs.length}`;
  document.querySelectorAll('#pmThumbs button').forEach((b, j) => b.classList.toggle('on', j === pmIdx));
}

function closeProduct(fromHistory = false) {
  if (!pmEl.classList.contains('open')) return;
  pmEl.classList.remove('open'); pmEl.setAttribute('aria-hidden', 'true'); document.body.classList.remove('pm-lock');
  pmLastFocus?.focus?.();
  if (!fromHistory && location.hash.startsWith('#p=')) history.back();
}

pmEl.addEventListener('click', e => { if (e.target === pmEl) closeProduct(); });
document.addEventListener('keydown', e => {
  if (!pmEl.classList.contains('open')) {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('.thumb, .spot .img')) { e.preventDefault(); e.target.click(); }
    return;
  }
  if (e.key === 'Escape') closeProduct();
  // בעברית "הבא" הוא שמאלה
  if (e.key === 'ArrowLeft') pmShow(pmIdx + 1);
  if (e.key === 'ArrowRight') pmShow(pmIdx - 1);
});
// החלקה בטלפון
let pmTouchX = null;
document.getElementById('pmStage').addEventListener('touchstart', e => { pmTouchX = e.touches[0].clientX; }, { passive: true });
document.getElementById('pmStage').addEventListener('touchend', e => {
  if (pmTouchX == null) return;
  const dx = e.changedTouches[0].clientX - pmTouchX; pmTouchX = null;
  if (Math.abs(dx) > 40) pmShow(pmIdx + (dx > 0 ? 1 : -1));
});
window.addEventListener('popstate', () => {
  const m = location.hash.match(/^#p=(\w+)$/);
  if (m) openProduct(m[1], false); else closeProduct(true);
});

let t; document.getElementById('q').oninput = () => { clearTimeout(t); t = setTimeout(render, 200); };

(async () => {
  const cfg = await storeConfig();
  const c = cfg.contact || {};
  const links = [];
  if (c.phone) links.push(`<div class="item"><span class="ico">📞</span><a href="tel:${esc(c.phone)}">${esc(c.phone)}</a></div>`);
  if (c.whatsapp) links.push(`<div class="item"><span class="ico">💬</span><a href="https://wa.me/${esc(c.whatsapp)}" target="_blank" rel="noopener">שלחו לנו וואטסאפ</a></div>`);
  if (c.email) links.push(`<div class="item"><span class="ico">✉️</span><a href="mailto:${esc(c.email)}">${esc(c.email)}</a></div>`);
  links.push('<div class="item"><span class="ico">🚚</span><span>משלוחים לכל הארץ</span></div>');
  const cl = document.getElementById('contactLinks'); if (cl) cl.innerHTML = links.join('');
  try { all = await api('/api/products?section=' + encodeURIComponent(SHOP.section)); } catch { all = []; }
  renderCats(); render(); spotlights();
  document.querySelectorAll('.spotlight .reveal').forEach(e => e.classList.add('in'));
  // קישור ישיר למוצר: /#p=<מזהה>
  const m = location.hash.match(/^#p=(\w+)$/);
  if (m) { history.replaceState(null, '', location.pathname); openProduct(m[1]); }
})();

const contactForm = document.getElementById('contactForm');
if (contactForm) contactForm.onsubmit = async e => {
  e.preventDefault();
  const out = document.getElementById('cMsgOut'), btn = document.getElementById('cBtn');
  out.className = 'form-msg'; out.textContent = ''; btn.disabled = true;
  try {
    await api('/api/contact', { method: 'POST', body: {
      name: cName.value, phone: cPhone.value, email: cEmail.value, message: (SHOP.contactPrefix || '') + cMsg.value, website: cWebsite.value } });
    e.target.reset(); out.className = 'form-msg ok'; out.textContent = '✓ תודה! קיבלנו את ההודעה ונחזור אליכם בקרוב.';
  } catch (err) { out.className = 'form-msg error'; out.textContent = err.message; }
  btn.disabled = false;
};
