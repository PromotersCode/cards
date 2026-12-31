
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
    <a class="thumb" href="${esc(p.url)}" tabindex="-1" aria-hidden="true">${productImg(p)}${ribbon}${more}</a>
    <div class="body">
      ${p.category ? `<span class="cat">${esc(p.category)}</span>` : ''}
      <h3><a href="${esc(p.url)}">${esc(p.name)}</a></h3>
      ${p.ages||p.duration||p.instructions ? `<div style="display:flex;align-items:center;flex-wrap:wrap;gap:8px;margin:10px 0;font-size:.92rem">
        ${p.ages?`<span style="padding:4px 9px;background:#eef4fd;color:#1b4162;border-radius:12px">גילאים <bdi>${esc(p.ages)}</bdi></span>`:''}
        ${p.duration?`<span style="padding:4px 9px;background:#eaf6f1;color:#185643;border-radius:12px">זמן משחק <bdi>${esc(p.duration)}</bdi></span>`:''}
        ${p.instructions?`<a href="${esc(p.instructions)}" style="position:relative;z-index:2;text-decoration:underline" download>↓ הורדת דף הוראות (PDF)</a>`:''}
      </div>`:''}
      ${p.bundle?.length ? `<div class="cat">באנדל · ${p.bundle.map(i=>i.qty+' × '+esc(i.name)).join(' · ')}</div>` : ''}
      ${p.stockReason ? `<small class="error">${esc(p.stockReason)}</small>` : ''}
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
      <a class="img" href="${esc(p.url)}" aria-label="${esc(p.name)}: פרטים ותמונות">${productImg(p)}</a>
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
  try { all = await api(SHOP.section ? '/api/products?section=' + encodeURIComponent(SHOP.section) : '/api/products'); } catch { all = []; }
  if(SHOP.mix) {
    for(let i=all.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [all[i],all[j]]=[all[j],all[i]];
    }
  }
  renderCats(); render(); spotlights();
  document.querySelectorAll('.spotlight .reveal').forEach(e => e.classList.add('in'));
  // קישורים ישנים למוצר: /#p=<מזהה>
  const m = location.hash.match(/^#p=(\w+)$/);
  if (m) location.replace('/product/' + m[1]);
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
