const test = require('node:test');
const assert = require('node:assert');
const { mani, maniSigned } = require('../public/mani');

test('mani: singular, plural and fractions', () => {
  assert.equal(mani(100), 'מני אחד');
  assert.equal(mani(2000), '20 מנים');
  assert.equal(mani(170), '1.7 מנים');
  assert.equal(mani(0), '0 מנים');
  assert.match(maniSigned(-170), /−1\.7<\/span> מנים/);
});
