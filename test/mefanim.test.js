const test = require('node:test');
const assert = require('node:assert');

test('מפנים מקום: 54 קלפים, איור לכל דמות, ועומסים זהים לאלה שנבדקו בסימולציה', async () => {
  const { GREATS, STATIONS, COLORS } = await import('../print/mefanim/deck.mjs');
  const { scene, city } = await import('../print/mefanim/art.mjs');
  const { VALUES, LIFTS } = await import('../print/omes/logic.mjs');
  assert.deepEqual(GREATS.map(g => g.v), VALUES);
  assert.equal(GREATS.length * COLORS.length + STATIONS.length, 54);
  assert.equal(new Set(STATIONS.map(s => s.name)).size, 12);
  STATIONS.forEach((s, i) => { for (const n of [3, 4, 5, 6]) assert.equal(s[n], LIFTS[i][n]); });
  for (const svg of [...VALUES.map(scene), ...STATIONS.map(s => city(s.land))]) assert.doesNotMatch(svg, /undefined|NaN/);
});
