// עמוד מוצר: גלריה, הוספה לסל ומדידת צפייה. התוכן עצמו נבנה בשרת (lib/product-page.js)
(() => {
  const P = window.PRODUCT, $ = id => document.getElementById(id), n = P.imgs.length;
  let i = 0;
  function show(k) {
    i = (k + n) % n;
    $('big').src = P.imgs[i]; $('big').alt = `${P.name} (${i + 1})`; $('count').textContent = `${i + 1} / ${n}`;
    $('thumbs').querySelectorAll('button').forEach((b, j) => b.classList.toggle('on', j === i));
  }
  if (n > 1) {
    $('prev').onclick = () => show(i - 1); $('next').onclick = () => show(i + 1);
    $('thumbs').querySelectorAll('button').forEach((b, j) => { b.onclick = () => show(j); });
    // בעברית "הבא" הוא שמאלה
    document.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') show(i + 1); if (e.key === 'ArrowRight') show(i - 1); });
    let x = null;
    $('stage').addEventListener('touchstart', e => { x = e.touches[0].clientX; }, { passive: true });
    $('stage').addEventListener('touchend', e => { if (x == null) return; const d = e.changedTouches[0].clientX - x; x = null; if (Math.abs(d) > 40) show(i + (d > 0 ? 1 : -1)); });
  }
  if ($('video')) $('video').onclick = e => {
    const b = e.currentTarget, f = document.createElement('iframe');
    f.src = b.dataset.src; f.className = b.className; f.title = 'סרטון: ' + P.name; f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.allowFullscreen = true;
    b.replaceWith(f); f.focus();
    window.track?.('video_play', { item_id: P.id });
  };
  if ($('buy')) $('buy').onclick = () => addToCart(P.id, P.name);
  window.addEventListener('load', () => window.track?.('view_item', { currency: 'ILS', value: P.price, items: [{ item_id: P.id, item_name: P.name, price: P.price }] }));
})();
