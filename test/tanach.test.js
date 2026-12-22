const test = require('node:test'), assert = require('node:assert');
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'public', 'tanach');
test('רשימת הספרים וקובצי הנתונים של פשט בתנ״ך תקינים', async () => {
  const { ROUND, LEVELS, byLevel, pick } = await import('../public/parasha/quiz.js');
  const reg = JSON.parse(fs.readFileSync(path.join(root, 'books.json'), 'utf8'));
  const ready = reg.sections.flatMap(s => s.books).filter(b => b.ready);
  assert.ok(ready.length >= 1);
  assert.equal(new Set(reg.sections.flatMap(s => s.books).map(b => b.id)).size, reg.sections.flatMap(s => s.books).length);
  const files = fs.readdirSync(path.join(root, 'data')).map(f => f.replace(/\.json$/, '')).sort();
  assert.deepEqual(files, ready.map(b => b.id).sort(), 'כל ספר מוכן צריך קובץ וההפך');
  const allQ = new Set();
  for (const b of ready) {
    const d = JSON.parse(fs.readFileSync(path.join(root, 'data', b.id + '.json'), 'utf8'));
    assert.equal(d.id, b.id); assert.ok(d.name && d.canon && d.emoji && d.intro, b.id);
    assert.ok(d.questions.length >= ROUND, b.id);
    for (const l of Object.keys(LEVELS)) assert.ok(byLevel(d.questions, l).length >= 5, b.id + ' ' + l);
    for (const q of d.questions) {
      assert.ok(q.ref && q.q && q.explain && q.level in LEVELS, q.q);
      assert.ok(['fact', 'who', 'complete'].includes(q.type), q.q);
      assert.match(q.sef, /^[A-Za-z_ ]+\.\d+\.\d+$/, q.q);
      assert.equal(q.options.length, 4, q.q);
      assert.equal(new Set(q.options).size, 4, q.q);
      assert.ok(q.options.every(o => o.split(/\s+/).length >= 4), q.q);
      assert.ok(!allQ.has(q.q), 'שאלה כפולה בין ספרים: ' + q.q); allQ.add(q.q);
    }
    assert.equal(pick(d.questions, ROUND).length, ROUND);
  }
});
