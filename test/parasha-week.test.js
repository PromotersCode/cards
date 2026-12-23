const test = require('node:test'), assert = require('node:assert');
const { weekOf, cycle, ORDER } = require('../lib/parasha');
const at = d => weekOf(Date.parse(d + 'T12:00:00Z')).parashot.join('+');
test('כל שנה נקראת כולה ולפי הסדר', () => {
  for (let y = 5780; y < 5840; y++) assert.deepEqual([...new Set(cycle(y).flatMap(s => s.ids))].filter(x => x !== 'vzothaberacha'), ORDER.slice(0, -1), String(y));
});
test('פרשות ידועות, לפי מנהג ארץ ישראל', () => {
  assert.equal(at('2026-12-23'), 'vayechi');
  assert.equal(at('2024-08-03'), 'matot+masei');
  assert.equal(at('2024-05-04'), 'acharei'); // שנה מעוברת
  assert.equal(at('2025-04-26'), 'shemini');
  assert.ok(weekOf(Date.parse('2025-04-16T12:00:00Z')).holiday); // השבת היא שביעי של פסח
});
test('השבוע מתחלף ביום ראשון בחצות לפי שעון ישראל', () => {
  assert.equal(weekOf(Date.parse('2026-12-26T21:59:00Z')).id, '2026-12-26');
  assert.equal(weekOf(Date.parse('2026-12-26T22:01:00Z')).id, '2027-01-02');
  assert.equal(weekOf(Date.parse('2026-07-04T21:01:00Z')).id, '2026-07-11'); // שעון קיץ
});
