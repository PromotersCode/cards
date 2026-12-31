const test = require('node:test');
const assert = require('node:assert');
process.env.DB = 'local'; process.env.LOCAL_DB_FILE = 'memory';
const store = require('../lib/store');
const { seed, GAMES, MEZUZA } = require('../lib/how-to');

test('איך משחקים: ההוראות נכתבות פעם אחת ולא דורסות עריכה או מחיקה', async () => {
  const mk = x => store.createProduct({ name: 'x', section: 'epoxy', category: 'מזוזות', price: 100, stock: 1, active: true, ...x });
  const fresh = await mk({}), edited = await mk({ how_to: 'שלי' }), empty = await mk({ how_to: '' }), other = await mk({ section: 'cards', category: '' });
  assert.equal(await seed(), 1); assert.equal(await seed(), 0);
  const got = await Promise.all([fresh, edited, empty, other].map(p => store.getProduct(p.id)));
  assert.equal(got[0].how_to, MEZUZA); assert.equal(got[0].name, 'x'); assert.equal(got[1].how_to, 'שלי'); assert.equal(got[2].how_to, ''); assert.equal(got[3].how_to, undefined);
  for (const t of [MEZUZA, ...Object.values(GAMES)]) assert.ok(t.length < 8000 && !/undefined/.test(t));
});
