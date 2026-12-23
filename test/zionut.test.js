const test = require('node:test'), assert = require('node:assert');
const fs = require('fs'), path = require('path');
// מבנה זהה לכל המאגרים
for (const [dir, sections] of [['zionut', ['general', 'dati']], ['gedolim', ['early', 'late']], ['physics', ['classic', 'modern']], ['chemistry', ['basics', 'life']]]) test('מאגר השאלות תקין: ' + dir, async () => {
  const root = path.join(__dirname, '..', 'public', dir);
  const { ROUND, LEVELS, byLevel } = await import('../public/parasha/quiz.js');
  const reg = JSON.parse(fs.readFileSync(path.join(root, 'topics.json'), 'utf8'));
  assert.deepEqual(reg.sections.map(s => s.id), sections);
  const ready = reg.sections.flatMap(s => s.books.map(b => ({ ...b, section: s.id }))).filter(b => b.ready);
  const files = fs.readdirSync(path.join(root, 'data')).map(f => f.replace(/\.json$/, '')).sort();
  assert.deepEqual(files, ready.map(b => b.id).sort(), 'כל נושא מוכן צריך קובץ וההפך');
  const seen = new Set();
  for (const b of ready) {
    const d = JSON.parse(fs.readFileSync(path.join(root, 'data', b.id + '.json'), 'utf8'));
    assert.equal(d.id, b.id); assert.equal(d.section, b.section); assert.ok(d.name && d.emoji && d.intro, b.id);
    assert.match(b.id, /^[a-z]+$/); // play.html מנקה את המזהה לאותיות קטנות בלבד
    for (const l of Object.keys(LEVELS)) assert.ok(byLevel(d.questions, l).length >= ROUND, b.id + ' ' + l);
    for (const q of d.questions) {
      assert.ok(q.ref && q.q && q.explain && q.level in LEVELS, q.q);
      assert.ok(Array.isArray(q.sources) && q.sources.length >= 1 && q.sources.every(t => t.trim()), 'חסרים מקורות: ' + q.q);
      assert.equal(q.options.length, 4, q.q);
      assert.ok(q.options.every(o => o.trim()), q.q);
      assert.equal(new Set(q.options).size, 4, q.q);
      assert.ok(!q.ref.includes(q.options[0]), 'הכותרת מגלה את התשובה: ' + q.q);
      assert.ok(!seen.has(q.q), 'שאלה כפולה: ' + q.q); seen.add(q.q);
    }
  }
});
