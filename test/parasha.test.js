const test = require('node:test'), assert = require('node:assert');
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..', 'public', 'parasha', 'data');
test('כל קובצי הפרשות תקינים', async () => {
  const { ROUND, LEVELS, byLevel, shuffle, pick, rank, streakBonus } = await import('../public/parasha/quiz.js');
  for (const f of fs.readdirSync(dir)) {
    const d = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    assert.ok(d.name && d.chumash && d.questions.length >= ROUND, f);
    for (const l of Object.keys(LEVELS)) assert.ok(byLevel(d.questions, l).length >= 5, f + ' ' + l);
    for (const q of d.questions) {
      assert.ok(q.ref && q.verse && q.q && q.rashi, q.q);
      assert.match(q.sef, /^(Genesis|Exodus|Leviticus|Numbers|Deuteronomy)\.\d+\.\d+$/, q.q);
      assert.equal(q.options.length, 4, q.q);
      assert.equal(new Set(q.options).size, 4, q.q);
    }
    assert.equal(new Set(d.questions.map(q => q.q)).size, d.questions.length);
    assert.equal(pick(d.questions, ROUND).length, ROUND);
    assert.ok(d.questions.every(q => q.level in LEVELS), f);
  }
  assert.deepEqual(shuffle([1, 2, 3]).sort(), [1, 2, 3]);
  assert.equal(rank(10, 10).emoji, '🏆');
  assert.equal(streakBonus(9), 10);
});
test('ניקוד בסוף זהה לניקוד אחרי כל שאלה', async () => {
  const { grade, streakBonus } = await import('../public/parasha/quiz.js');
  assert.deepEqual(grade([true, true, false, true], 10), { gains: [10, 12, 0, 10], score: 32, right: 3 });
  assert.deepEqual(grade([], 10), { gains: [], score: 0, right: 0 });
  const goods = Array.from({ length: 20 }, (_, k) => k % 8 !== 3);
  let streak = 0, score = 0;
  for (const ok of goods) if (ok) { score += 20 + streakBonus(streak); streak++; } else streak = 0;
  assert.equal(grade(goods, 20).score, score);
});
