const test = require('node:test');
const assert = require('node:assert');
process.env.DB = 'local'; process.env.LOCAL_DB_FILE = 'memory';
const pp = require('../lib/product-page');
const seo = require('../lib/seo');
const base = { id: 'abc123', name: 'מזוזת אפוקסי – שמש', description: 'צהוב.', section: 'epoxy', category: 'מזוזות', image: '/uploads/a.jpg', images: [], price: 27000, stock: 1, active: true };
const ld = html => JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1])['@graph'][0];

test('עמוד מוצר: כתובת קריאה, מחיר, מלאי ותמונה לגוגל', () => {
  assert.equal(decodeURIComponent(pp.pathOf(base)), '/product/abc123/מזוזת-אפוקסי-שמש');
  const html = pp.render(base, [base, { ...base, id: 'other', name: 'ים' }]), d = ld(html);
  assert.equal(d.offers.price, '270.00'); assert.equal(d.offers.availability, 'https://schema.org/InStock');
  assert.deepEqual(d.image, ['https://menating.store/uploads/a.jpg']);
  assert.ok(html.includes(`<link rel="canonical" href="https://menating.store${pp.pathOf(base)}">`));
  assert.ok(html.includes('src="/ga.js"') && html.includes('/product/other/'));
  assert.doesNotMatch(html, /noindex/); assert.match(pp.missing(), /noindex/);
  assert.equal(ld(pp.render({ ...base, stock: 0 })).offers.availability, 'https://schema.org/OutOfStock');
  assert.equal(ld(pp.render({ ...base, sale_price: 20000, sale_starts_at: null, sale_ends_at: null })).offers.price, '200.00');
});

test('עמוד מוצר: שם ותיאור לא יכולים להזריק קוד', () => {
  const x = '</script><img src=x onerror=alert(1)>"\'';
  const html = pp.render({ ...base, name: x, description: x, category: x });
  assert.ok(!html.includes('<img src=x')); assert.equal(ld(html).name, x);
});

test('עמוד מוצר: כל המוצרים במפת האתר', () => {
  assert.ok(seo.sitemap([pp.pathOf(base)]).includes(`<loc>https://menating.store${pp.pathOf(base)}</loc>`));
});

test('סרטון: מזהה קישורי יוטיוב ו-Vimeo ודוחה כל השאר', () => {
  const { parseVideo } = require('../lib/video'), yt = 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1&rel=0&playsinline=1';
  for (const u of ['https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=3s', 'https://youtu.be/dQw4w9WgXcQ?si=x', 'https://m.youtube.com/shorts/dQw4w9WgXcQ', 'https://www.youtube.com/embed/dQw4w9WgXcQ']) assert.equal(parseVideo(u).embed, yt, u);
  assert.equal(parseVideo('https://youtube.com/shorts/dQw4w9WgXcQ').vertical, true);
  assert.match(parseVideo('https://vimeo.com/123456789/abcdef1234').embed, /video\/123456789\?.*&h=abcdef1234$/);
  for (const u of ['', 'x', 'javascript:alert(1)', 'https://evil.com/watch?v=dQw4w9WgXcQ', 'https://youtube.com.evil.com/watch?v=dQw4w9WgXcQ', 'https://www.youtube.com/@channel', 'https://youtu.be/"><script>']) assert.equal(parseVideo(u), null, u);
});

test('עמוד מוצר: סרטון ואיך משחקים מופיעים רק כשמולאו', () => {
  assert.doesNotMatch(pp.render(base), /pp-extra/);
  const h = pp.render({ ...base, section: 'cards', how_to: 'פתיחה\n1. מחלקים\n2. משחקים <b>\n- טיפ', video: 'https://youtu.be/dQw4w9WgXcQ' });
  assert.ok(h.includes('<h2>איך משחקים</h2><p>פתיחה</p><ol><li>מחלקים</li><li>משחקים &lt;b&gt;</li></ol><ul><li>טיפ</li></ul>'));
  assert.ok(h.includes('data-src="https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?')); assert.doesNotMatch(h, /<iframe/);
  assert.match(pp.render({ ...base, how_to: 'מדביקים' }), /איך מתקינים/);
});
