const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
process.env.DB = 'local'; process.env.LOCAL_DB_FILE = 'memory';
const analytics = require('../lib/analytics');

test('מדידה: כבויה בלי מזהה, ומזהה לא תקין נדחה', async () => {
  assert.doesNotMatch(await analytics.script(), /googletagmanager/);
  for (const id of ['UA-123', 'G-', "G-ABC');alert(1)//", 'abc']) await assert.rejects(analytics.save({ id }), /G-/);
  assert.equal((await analytics.save({ id: ' g-ab12cd34ef ' })).id, 'G-AB12CD34EF');
  const js = await analytics.script();
  assert.match(js, /"G-AB12CD34EF"/); assert.doesNotMatch(js, /__GA_ID__/);
  assert.equal((await analytics.save({ id: '' })).id, '');
  assert.doesNotMatch(await analytics.script(), /googletagmanager/);
});

test('מדידה: כל עמוד ציבורי נמדד, והניהול לא', () => {
  const root = path.join(__dirname, '..', 'public');
  const pages = fs.readdirSync(root, { recursive: true }).map(String).filter(f => f.endsWith('.html'));
  for (const f of pages) {
    const has = fs.readFileSync(path.join(root, f), 'utf8').includes('src="/ga.js"');
    if (/^admin|^mock-pay/.test(f)) assert.ok(!has, f);
    else assert.ok(has, `${f}: בעמוד חדש צריך להוסיף ל-head את <script src="/ga.js" defer></script>`);
  }
});
