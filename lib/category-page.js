const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
module.exports=(s,list)=>`<!doctype html>
<html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(s.name)} | מנאטינג</title><link rel="canonical" href="https://menating.store${s.page}">
<link rel="stylesheet" href="/site.css"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Rubik:wght@400;500;700&display=swap">
<style>
body{background:#faf8f3;--blue:#245349}
.gallery-head{text-align:center;padding:clamp(34px,6vw,76px) 16px;background:radial-gradient(ellipse at 50% 110%,#42685b,transparent 73%),#132f2e;color:white;border-bottom:4px solid #c39c61}
.gallery-head h1{font:normal clamp(38px,6vw,72px)/1.18 Georgia,"Times New Roman",serif;color:#fff8e9;margin:12px auto;overflow-wrap:anywhere}
.gallery-head a{color:#f3d699;text-decoration:none}.gallery-head span{display:block;color:#efd2a2;letter-spacing:6px}
#shop{padding-top:34px}.product .thumb img{object-fit:contain;background:#eee8dc}
</style><script src="/ga.js" defer></script></head>
<body data-brand-tag="חנות"><header class="topbar"><div class="wrap">
<a href="/" class="logo"><span class="logo-mark"></span><b data-store-name>מנאטינג</b></a>
<nav class="sec-switch" aria-label="מחלקות">${list.map(x=>`<a href="${x.page}" ${s.id===x.id?'aria-current="page"':''}>${esc(x.name)}</a>`).join('')}<a href="/online.html">אונליין</a><a href="/quizzes/">חידונים</a></nav>
<a href="/cart.html" class="btn cart-btn" aria-label="סל הקניות">🛒 <span id="cart-count" class="cart-count">0</span></a></div></header>
<main><div class="gallery-head"><a href="/">מנאטינג</a><h1>${esc(s.name)}</h1><span aria-hidden="true">── ✦ ──</span></div>
<section class="section" id="shop"><div class="wrap"><div class="filters"><input id="q" class="search" type="search" aria-label="חיפוש במחלקה" placeholder="חיפוש במחלקה"><div class="chips" id="cats"></div></div>
<div class="grid" id="products" aria-live="polite">טוען מוצרים…</div></div></section></main>
<footer class="footer"><div class="wrap"><div><a href="/">עמוד הבית</a><a href="/#contact">יצירת קשר</a><a href="/cart.html">סל הקניות</a></div></div></footer>
<script src="/mani.js"></script><script src="/common.js"></script>
<script>window.SHOP={section:'${s.id}',empty:['עדיין אין מוצרים במחלקה','מוצרים חדשים יופיעו כאן עם פרסומם','לא נמצאו תוצאות']}</script>
<script src="/shop.js"></script></body></html>`;
