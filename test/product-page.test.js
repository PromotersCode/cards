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
