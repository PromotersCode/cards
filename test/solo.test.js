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
