const test = require('node:test'), assert = require('node:assert');
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..', 'public', 'parasha', 'data');
test('כל קובצי הפרשות תקינים', async () => {
  const { ROUND, shuffle, pick, rank, streakBonus } = await import('../public/parasha/quiz.js');
  for (const f of fs.readdirSync(dir)) {
    const d = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    assert.ok(d.name && d.questions.length >= ROUND, f);
    for (const q of d.questions) {
      assert.ok(q.ref && q.verse && q.q && q.rashi, q.q);
      assert.equal(q.options.length, 4, q.q);
      assert.equal(new Set(q.options).size, 4, q.q);
    }
    assert.equal(new Set(d.questions.map(q => q.q)).size, d.questions.length);
    assert.equal(pick(d.questions, ROUND).length, ROUND);
  }
  assert.deepEqual(shuffle([1, 2, 3]).sort(), [1, 2, 3]);
  assert.equal(rank(10, 10).emoji, '🏆');
  assert.equal(streakBonus(9), 10);
});
