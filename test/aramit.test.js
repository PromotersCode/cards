const test = require('node:test'), assert = require('node:assert');
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'public', 'aramit');
test('רשימת המסכתות וקובצי הנתונים של חידון הארמית תקינים', async () => {
  const { LEVELS, byLevel } = await import('../public/parasha/quiz.js');
  const reg = JSON.parse(fs.readFileSync(path.join(root, 'masechtot.json'), 'utf8'));
  const all = reg.sections.flatMap(s => s.books);
  assert.equal(all.length, 37);
  const ready = all.filter(b => b.ready);
  const files = fs.readdirSync(path.join(root, 'data')).map(f => f.replace(/\.json$/, '')).sort();
  assert.deepEqual(files, ready.map(b => b.id).sort(), 'כל מסכת מוכנה צריכה קובץ וההפך');
  const seen = new Set();
  for (const b of ready) {
    const d = JSON.parse(fs.readFileSync(path.join(root, 'data', b.id + '.json'), 'utf8'));
    assert.equal(d.id, b.id); assert.ok(d.name && d.seder && d.emoji && d.intro, b.id);
    for (const l of Object.keys(LEVELS)) assert.ok(byLevel(d.questions, l).length >= 5, b.id + ' ' + l);
    for (const q of d.questions) {
      assert.ok(q.ref && q.q && q.verse && q.explain && q.level in LEVELS, b.id);
      assert.match(q.sef, /^[A-Za-z_]+\.\d+[ab]\.\d+$/, q.verse);
      assert.equal(q.options.length, 4, q.verse);
      assert.equal(new Set(q.options).size, 4, q.verse);
      const plain = q.verse.replace(/[\u0591-\u05C7]/g, '');
      assert.ok(!seen.has(plain), 'משפט כפול: ' + plain); seen.add(plain);
    }
  }
});
test('כל משפט בחידון הארמית הוא באמת בארמית', () => {
  const { makeCheck, ok, words } = require('../lib/aramaic');
  const dir = path.join(root, 'data');
  const all = fs.readdirSync(dir).flatMap(f => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')).questions);
  const check = makeCheck(all);
  const bad = all.filter(q => !ok(check(q))).map(q => `${q.ref}: ${words(q.verse).join(' ')}`);
  assert.deepEqual(bad, [], 'נדרשות לפחות 3 מילים ארמיות שונות, ולפחות חצי מהמשפט');
  // הכלל דוחה עברית ונוסחאות, ומקבל ארמית
  const q = verse => ok(check({ verse, options: [''] }));
  assert.ok(!q('נטמא ביום מביא, בלילה אין מביא') && !q('אמר ליה רב הונא בריה דרב יהושע לרבא') && !q('כי אתא רב דימי אמר רבי יוחנן'));
  assert.ok(q('פוק חזי מאי עמא דבר') && q('אמרי אינשי בתר עניא אזלא עניותא'));
});
