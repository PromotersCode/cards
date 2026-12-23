const test = require('node:test');
const assert = require('node:assert');
const load = () => import('../print/omes/logic.mjs');

test('עומס יתר: בלי עומס כולם נוסעים, גם בדיוק על הגבול', async () => {
  const { resolve } = await load();
  assert.deepEqual(resolve([5, 4, 3], 12), { inside: [0, 1, 2], out: [], taker: null, gain: [5, 4, 3] });
});
test('עומס יתר: הכבד יוצא והקל לוקח', async () => {
  const { resolve } = await load();
  assert.deepEqual(resolve([7, 5, 2, 4], 12).gain, [0, 5, 9, 4]);
  const chain = resolve([7, 6, 1], 6); // שניים יוצאים בזה אחר זה
  assert.deepEqual([chain.out, chain.gain], [[0, 1], [0, 0, 14]]);
});
test('עומס יתר: שווים למעלה יוצאים יחד, שווים למטה לא לוקחים, ואפשר שכולם ייצאו', async () => {
  const { resolve } = await load();
  assert.deepEqual(resolve([6, 6, 1, 1], 10).gain, [0, 0, 1, 1]);
  assert.deepEqual(resolve([7, 7, 7], 6), { inside: [], out: [0, 1, 2], taker: null, gain: [0, 0, 0] });
});
test('עומס יתר: 54 קלפים, והעומסים עולים', async () => {
  const { PEOPLE, COLORS, LIFTS } = await load();
  assert.equal(PEOPLE.length * COLORS.length + LIFTS.length, 54);
  for (const n of [3, 4, 5, 6]) LIFTS.forEach((l, i) => assert.ok(Number.isInteger(l[n]) && (!i || l[n] > LIFTS[i - 1][n])));
});
