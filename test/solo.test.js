// משחקים ליחיד: לכל משחק ולכל רמה, 200 זרעים, פתרון יחיד והפתרון עובר validate
const test = require('node:test');
const assert = require('node:assert');
for (const g of ['tribes', 'archive', 'chain', 'mountain', 'desert', 'mishkan', 'year']) {
  test(`solo ${g}: unique solution on 200 seeds per difficulty`, async () => {
    const L = await import(`../public/solo/src/games/${g}/logic.js`);
    for (const d of Object.keys(L.DIFFICULTIES)) {
      for (let i = 0; i < 200; i++) {
        const lv = L.generate('t' + i, d);
        assert.strictEqual(L.countSolutions(lv, lv.clues, 2), 1, `${g} ${d} seed ${i}`);
        assert.ok(L.validate(lv, lv.solution).ok);
        assert.ok(lv.clues.every(c => L.clueStatus(lv, lv.solution, c) === true));
      }
    }
  });
  test(`solo ${g}: same seed gives the same level`, async () => {
    const L = await import(`../public/solo/src/games/${g}/logic.js`);
    assert.deepStrictEqual(L.generate('2026-12-17', 'medium'), L.generate('2026-12-17', 'medium'));
  });
}

// נתיבי השיירות: משחק בנייה, לא שיבוץ. הרשת הזולה ביותר נבדקת מול חיפוש מלא
test('solo roads: optimum matches brute force, solution is valid, same seed gives the same level', async () => {
  const L = await import('../public/solo/src/games/roads/logic.js');
  const brute = lv => {
    const E = lv.edges.filter(e => !e.forbidden); let best = Infinity;
    for (let m = 0; m < (1 << E.length); m++) {
      const ids = E.filter((_, i) => m & (1 << i)).map(e => e.id);
      const v = L.validate({ ...lv, budget: Infinity }, ids);
      if (!v.lonely.length && v.connected && v.cost < best) best = v.cost;
    }
    return best;
  };
  for (const d of Object.keys(L.DIFFICULTIES)) {
    for (let i = 0; i < 200; i++) {
      const lv = L.generate('t' + i, d);
      const v = L.validate(lv, lv.solution);
      assert.ok(v.ok, `roads ${d} seed ${i}`);
      assert.strictEqual(v.cost, lv.optimum);
      assert.ok(lv.solution.every(id => !lv.edges.find(e => e.id === id).forbidden));
      if (lv.edges.filter(e => !e.forbidden).length <= 15) assert.strictEqual(brute(lv), lv.optimum, `brute ${d} ${i}`);
    }
  }
  assert.deepStrictEqual(L.generate('2026-12-17', 'medium'), L.generate('2026-12-17', 'medium'));
});
