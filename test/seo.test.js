const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
process.env.DB = 'local'; process.env.LOCAL_DB_FILE = 'memory';
const seo = require('../lib/seo');

test('חיפוש: כל עמוד במפת האתר קיים ומותר לאינדוקס', () => {
  const server = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
  for (const p of seo.PAGES) {
    const f = path.join(__dirname, '..', 'public', p.endsWith('/') ? p + 'index.html' : p);
    if (fs.existsSync(f)) assert.doesNotMatch(fs.readFileSync(f, 'utf8'), /noindex/, p);
    else assert.ok(server.includes(p.slice(1, -5)), `${p} לא קיים`);
    assert.ok(seo.sitemap().includes(`<loc>https://menating.store${p}</loc>`));
  }
  assert.doesNotMatch(seo.robots(), /\/api/, 'המוצרים נטענים מ-/api, וגוגל צריכה לראות אותם');
  assert.equal(seo.canonical('/index.html'), 'https://menating.store/');
  assert.equal(seo.canonical('/play.html'), 'https://menating.store/play.html');
  assert.equal(seo.canonical('/thanks.html'), null);
});

test('חיפוש: קוד האימות נשמר מהתג המלא ומופיע רק כשהוזן', async () => {
  const code = 'AbC-123_xyzAbC-123_xyzAbC-123_xyz';
  assert.equal(await seo.homePage(), null);
  for (const bad of ['abc', '<script>alert(1)</script>', 'google-site-verification=' + code]) await assert.rejects(seo.save({ code: bad }));
  assert.equal((await seo.save({ code: `<meta name="google-site-verification" content="${code}" />` })).code, code);
  assert.match(await seo.homePage(), new RegExp(`<meta name="google-site-verification" content="${code}">\\s*</head>`));
  await seo.save({ code: '' }); assert.equal(await seo.homePage(), null);
});
