// עמוד לכל מוצר: /product/<מזהה>/<שם-המוצר>. נבנה בשרת כדי שגוגל ותצוגות מקדימות בוואטסאפ יראו את השם, התיאור, המחיר והתמונה.
// המזהה קובע. שם ישן או חסר בכתובת מופנה לכתובת הנוכחית, כך שקישורים לא נשברים כשמשנים שם למוצר
const { SECTIONS, sectionOf } = require('./sections');
const { publicProduct } = require('./pricing');
const { parseVideo } = require('./video');

const SITE = 'https://menating.store';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const money = a => '₪' + (a / 100).toLocaleString('he-IL', { minimumFractionDigits: a % 100 ? 2 : 0, maximumFractionDigits: 2 });
const slug = name => String(name || '').normalize('NFC').replace(/[\u0591-\u05C7]/g, '').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '').slice(0, 80);
const pathOf = p => { const s = slug(p.name); return `/product/${encodeURIComponent(p.id)}${s ? '/' + encodeURIComponent(s) : ''}`; };
const abs = u => (/^https?:/.test(u) ? u : SITE + u);
const EMOJI = ['🎲', '🃏', '♟️', '🧩', '🎯', '🀄'];
const placeholder = id => EMOJI[[...String(id)].reduce((s, c) => s + c.charCodeAt(0), 0) % EMOJI.length];
const pic = (p, attrs = '') => (p.image ? `<img src="${esc(p.image)}" alt="${esc(p.name)}"${attrs}>` : `<span aria-hidden="true">${placeholder(p.id)}</span>`);
const price = p => (p.free ? '<b class="free-tag">🎉 חינם</b>' : p.salePrice != null ? `<span class="now">${money(p.salePrice)}</span><span class="old">${money(p.price)}</span>` : money(p.price));

// תיאור קצר לתוצאת החיפוש: משפטים שלמים או מילים שלמות, עד 155 תווים
function summary(p, sec) {
  let t = String(p.description || '').replace(/\s+/g, ' ').trim();
  if (t.length < 60) t = `${p.name}${t ? ': ' + t : ''} ${sec.name + ' במנאטינג.'}`.trim();
  return t.length <= 155 ? t : t.slice(0, 154).replace(/\s+\S*$/, '') + '…';
}

// טקסט חופשי מהניהול: שורות "1." הופכות לרשימה ממוספרת, שורות "-" לרשימה, שורה קצרה שנגמרת בנקודתיים לכותרת, והשאר לפסקאות
function rich(text) {
  const out = []; let list = null;
  const close = () => { if (list) out.push(`<${list.tag}${list.tag === 'ol' && list.start !== 1 ? ` start="${list.start}"` : ''}>${list.items.map(i => `<li>${esc(i)}</li>`).join('')}</${list.tag}>`); list = null; };
  for (const line of String(text).split(/\r?\n/).map(l => l.trim())) {
    if (!line) continue;
    const num = line.match(/^(\d{1,2})[.)]\s*(.+)$/), dot = line.match(/^[-•*]\s*(.+)$/), tag = num ? 'ol' : dot ? 'ul' : null;
    if (!tag) { close(); out.push(/^[^.!?]{2,70}:$/.test(line) ? `<h3>${esc(line.slice(0, -1))}</h3>` : `<p>${esc(line)}</p>`); continue; }
    if (!list || list.tag !== tag) { close(); list = { tag, start: num ? +num[1] : 1, items: [] }; }
    list.items.push(num ? num[2] : dot[1]);
  }
  close();
  return out.join('');
}

// הנגן נטען רק בלחיצה, כדי שהעמוד יישאר מהיר ושום דבר לא יישלח ליוטיוב לפני כן
function extras(raw, p, epoxy, other) {
  const v = parseVideo(raw.video), how = String(raw.how_to || '').trim();
  if (!v && !how) return '';
  return `  <div class="pp-extra${v && how ? ' two' : ''}">
${how ? `    <section class="pp-how"><h2>${epoxy ? 'איך מתקינים' : other ? 'פרטים נוספים' : 'איך משחקים'}</h2>${rich(how)}</section>` : ''}
${v ? `    <section class="pp-video"><h2>${epoxy ? 'צפו במזוזה' : other ? 'צפו בסרטון' : 'צפו במשחק'}</h2><button type="button" class="pp-play${v.vertical ? ' tall' : ''}" id="video" data-src="${esc(v.embed)}" aria-label="הפעלת הסרטון של ${esc(p.name)}">${p.image ? `<img src="${esc(p.image)}" alt="" loading="lazy">` : ''}<span aria-hidden="true">▶</span></button></section>` : ''}
  </div>
`;
}

function jsonLd(p, sec, url) {
  const product = {
    '@type': 'Product', name: p.name, description: p.description || summary(p, sec), sku: String(p.id), url,
    ...(p.images.length && { image: p.images.map(abs) }), ...(p.category && { category: p.category }),
    offers: { '@type': 'Offer', url, price: (p.finalPrice / 100).toFixed(2), priceCurrency: 'ILS', itemCondition: 'https://schema.org/NewCondition',
      availability: `https://schema.org/${p.inStock ? 'InStock' : 'OutOfStock'}`, ...(p.saleEndsAt && { priceValidUntil: String(p.saleEndsAt).slice(0, 10) }),
      seller: { '@type': 'Organization', name: 'מנאטינג' } },
  };
  const crumbs = { '@type': 'BreadcrumbList', itemListElement: [[sec.name, SITE + sec.page], [p.name, url]].map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })) };
  // "<" מקודד כדי ששם או תיאור לא יוכלו לסגור את תג ה-script
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': [product, crumbs] }).replace(/</g, '\\u003c');
}

function shell({ epoxy, sectionId="cards", head, main, script = '' }) {
  const tag = epoxy ? 'עבודות אפוקסי' : sectionId==='cards' ? 'חנות קלפים' : 'חנות';
  const logo = `<a href="/" class="logo" aria-label="מנאטינג, לעמוד הבית"><span class="logo-mark"></span><span class="logo-text"><b data-store-name>מנאטינג</b><small data-tagline>${tag}</small></span></a>`;
  const cur = on => (on ? ' aria-current="page"' : '');
  return `<!DOCTYPE html>
<html lang="he" dir="rtl">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
${head}
<meta name="theme-color" content="${epoxy ? '#0f5e78' : '#2f80ed'}">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Frank+Ruhl+Libre:wght@500;700&family=Fredoka:wght@500;600;700&family=Rubik:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/site.css">
${epoxy ? '<link rel="icon" href="/favicon-mezuzot-32.png" sizes="32x32" type="image/png">\n<link rel="icon" href="/favicon-mezuzot.svg" type="image/svg+xml">\n<link rel="apple-touch-icon" href="/apple-touch-icon-mezuzot.png">'
    : '<link rel="icon" href="/favicon.ico" sizes="any">\n<link rel="icon" href="/favicon.svg" type="image/svg+xml">\n<link rel="apple-touch-icon" href="/apple-touch-icon.png">'}
<link rel="manifest" href="/site.webmanifest">
<script src="/ga.js" defer></script>
</head>
<body data-shop-section="${sectionId}"${epoxy ? ' class="theme-epoxy" data-brand-tag="עבודות אפוקסי"' : ''}>
<header class="topbar"><div class="wrap">
  ${logo}
  <nav class="sec-switch" aria-label="מחלקות"><a href="/"${cur(sectionId==='cards')}>🃏 קלפים</a><a href="/online.html">🎮 אונליין</a><a href="/quizzes/">🧠 חידונים</a><a href="/mezuzot.html"${cur(epoxy)}>✨ מזוזות</a></nav>
  <a href="/cart.html" class="btn cart-btn" aria-label="סל הקניות">🛒 <span class="cart-count" id="cart-count">0</span></a>
</div></header>
<main class="wrap pp">
${main}
</main>
<footer class="footer"><div class="wrap">
  ${logo}
  <div><a href="/">קלפים ומשחקים</a><a href="/mezuzot.html">מזוזות אפוקסי</a><a href="/online.html">משחקים אונליין</a><a href="/cart.html">סל הקניות</a></div>
  <div class="copy">© <span data-year></span> <span data-store-name>מנאטינג</span> · menating.store</div>
</div></footer>
<script src="/mani.js"></script>
<script src="/common.js"></script>
${script}
</body>
</html>
`;
}

// raw: המוצר מהמסד. all: כל המוצרים הפעילים, בשביל "אולי תאהבו גם"
function render(raw, all = [], sections = SECTIONS) {
  const p = publicProduct(raw), sec = sections.find(s => s.id === sectionOf(raw)) || SECTIONS[0], epoxy = sec.id === 'epoxy', url = SITE + pathOf(p);
  const other = !epoxy && sec.id !== "cards";
  const imgs = p.images, multi = imgs.length > 1, desc = summary(p, sec);
  // תמיד אותם מוצרים לאותו עמוד: הבאים אחריו ברשימה, מה שבמלאי קודם
  const same = all.filter(x => sectionOf(x) === sec.id), at = same.findIndex(x => x.id === raw.id);
  const more = [...same.slice(at + 1), ...same.slice(0, Math.max(at, 0))].map(publicProduct).sort((a, b) => b.inStock - a.inStock).slice(0, 4);
  const title = `${p.name} | ${epoxy ? 'מזוזות אפוקסי בעבודת יד' : sec.name} | מנאטינג`;
  const head = `<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${esc(url)}">
<meta property="og:type" content="product"><meta property="og:site_name" content="מנאטינג"><meta property="og:locale" content="he_IL">
<meta property="og:title" content="${esc(p.name)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${esc(url)}">
${imgs.length ? `<meta property="og:image" content="${esc(abs(imgs[0]))}">\n<meta name="twitter:card" content="summary_large_image">\n` : ''}<meta property="product:price:amount" content="${(p.finalPrice / 100).toFixed(2)}"><meta property="product:price:currency" content="ILS">
<script type="application/ld+json">${jsonLd(p, sec, url)}</script>`;
  const main = `  <nav class="crumbs" aria-label="מיקום באתר"><a href="${sec.page}">${esc(sec.name)}</a><span aria-hidden="true">‹</span><span aria-current="page">${esc(p.name)}</span></nav>
  <article class="pp-main">
    <div>
      <div class="pm-stage" id="stage">
        ${pic(p, ' id="big" fetchpriority="high"')}
        ${multi ? `<button type="button" class="pm-nav prev" id="prev" aria-label="התמונה הקודמת">›</button><button type="button" class="pm-nav next" id="next" aria-label="התמונה הבאה">‹</button><span class="pm-count" id="count" dir="ltr">1 / ${imgs.length}</span>` : ''}
      </div>
      ${multi ? `<div class="pm-thumbs" id="thumbs">${imgs.map((u, i) => `<button type="button" aria-label="תמונה ${i + 1}"${i ? '' : ' class="on"'}><img src="${esc(u)}" alt="" loading="lazy"></button>`).join('')}</div>` : ''}
    </div>
    <div class="pm-info">
      ${p.category ? `<span class="cat">${esc(p.category)}</span>` : ''}
      <h1>${esc(p.name)}</h1>
      ${p.ages||p.duration||p.instructions ? `<div style="display:flex;align-items:center;flex-wrap:wrap;gap:8px;margin:10px 0;font-size:.92rem">
        ${p.ages?`<span style="padding:4px 9px;background:#eef4fd;color:#1b4162;border-radius:12px">גילאים <bdi>${esc(p.ages)}</bdi></span>`:''}
        ${p.duration?`<span style="padding:4px 9px;background:#eaf6f1;color:#185643;border-radius:12px">זמן משחק <bdi>${esc(p.duration)}</bdi></span>`:''}
        ${p.instructions?`<a href="${esc(p.instructions)}" style="position:relative;z-index:2;text-decoration:underline" download>↓ הורדת דף הוראות (PDF)</a>`:''}
      </div>`:''}
      ${p.bundle?.length ? `<div style="background:#eff7f5;border-radius:16px;padding:14px;margin-block:12px"><b>מה כלול בבאנדל?</b><ul>${p.bundle.map(i=>`<li>${i.qty} × ${all.some(x=>x.id===i.id)?`<a href="/product/${encodeURIComponent(i.id)}">${esc(i.name)}</a>`:esc(i.name)}</li>`).join('')}</ul></div>` : ''}
      <div class="price">${price(p)}</div>
      <span class="stock ${p.inStock ? 'ok' : 'error'}">${p.free ? '🎉 חינם: לוחצים ומשחקים, בלי סל ובלי תשלום' : !p.inStock ? esc(p.stockReason || 'אזל מהמלאי כרגע') : epoxy ? '✓ מוכן למשלוח · בעבודת יד' : '✓ במלאי, נשלח אליכם בימים הקרובים'}</span>
      ${p.description ? `<p class="desc">${esc(p.description)}</p>` : ''}
      <div class="actions">
        ${p.free ? `<a class="btn btn-blue" href="${esc(p.playUrl)}">▶ לשחק עכשיו</a>` : `<button class="btn-blue" id="buy"${p.inStock ? '' : ' disabled'}>🛒 ${p.inStock ? 'הוספה לסל' : 'אזל'}</button>`}
        <a class="btn btn-ghost" href="https://wa.me/?text=${esc(encodeURIComponent(`${p.name} 😍 תראו מה מצאתי במנאטינג:\n${url}`))}" target="_blank" rel="noopener">💬 שיתוף בוואטסאפ</a>
      </div>
    </div>
  </article>
${extras(raw, p, epoxy, other)}${more.length ? `  <section class="pp-more"><h2>${epoxy ? 'עוד מזוזות שתאהבו' : other ? 'עוד מהקטגוריה' : 'עוד משחקים שתאהבו'}</h2><div class="grid">
${more.map(m => `    <a class="product" href="${esc(pathOf(m))}"><span class="thumb">${pic(m, ' loading="lazy"')}${m.inStock ? '' : '<span class="ribbon out">אזל</span>'}</span><span class="body"><h3>${esc(m.name)}</h3><span class="foot"><span class="price">${price(m)}</span></span></span></a>`).join('\n')}
  </div></section>` : ''}`;
  const data = JSON.stringify({ id: String(p.id), name: p.name, imgs, price: p.finalPrice / 100 }).replace(/</g, '\\u003c');
  return shell({ epoxy, sectionId:sec.id, head, main, script: `<script>window.PRODUCT = ${data};</script>\n<script src="/product.js"></script>` });
}

const missing = () => shell({ epoxy: false, head: '<title>המוצר לא נמצא | מנאטינג</title>\n<meta name="robots" content="noindex">',
  main: '<div class="empty"><div class="big">🔍</div><h1>המוצר הזה כבר לא כאן</h1><p class="muted">אולי הוא הוחלף או ירד מהמדף. יש עוד הרבה מה לראות:</p><p><a class="btn btn-blue" href="/#shop">לכל המשחקים</a> <a class="btn btn-ghost" href="/mezuzot.html#shop">למזוזות</a></p></div>' });

module.exports = { render, missing, pathOf, slug };
