process.env.DB = 'local'; process.env.LOCAL_DB_FILE = 'memory';
const test = require('node:test'), assert = require('node:assert');
const store = require('../lib/store'), race = require('../lib/quizrace');
const { gradeOf } = race._;
const qsOf = async code => JSON.parse((await store.col('quiz_races').doc(code).get()).data().qs);
const back = (a, ms) => store.col('quiz_race_runs').doc(`${a.code}_${a.pid}`).get().then(s => store.col('quiz_race_runs').doc(`${a.code}_${a.pid}`).update({ askedAt: s.data().askedAt - ms }));
// עונה על כל השאלות: wrong שגויות בהתחלה, וכל תשובה לוקחת ms
async function play(a, { wrong = 0, ms = 0 } = {}) {
  const qs = await qsOf(a.code);
  for (let i = 0; i < qs.length; i++) { await race.ask(a.code, a); await back(a, ms); await race.answer(a.code, a, { i, k: i < wrong ? (qs[i].ok + 1) % 4 : qs[i].ok }); }
}
test('תחרות חידון: הציון לפי דיוק ומהירות', () => {
  const qs = Array(10).fill({ ok: 1 }), all = (k, ms) => Array(10).fill({ k, ms });
  assert.equal(gradeOf(qs, all(1, 0), 30).grade, 100);
  assert.equal(gradeOf(qs, all(1, 30000), 30).grade, 80);
  assert.equal(gradeOf(qs, all(1, 15000), 30).grade, 90);
  assert.deepEqual(gradeOf(qs, all(0, 100), 30), { right: 0, ms: 1000, grade: 0 }); // ניחוש מהיר ושגוי לא שווה כלום
  assert.equal(gradeOf(qs, all(null, 30000), 30).grade, 0);
});
test('תחרות חידון: כמה משתתפים, אותן שאלות, וטבלה אחת לפי הציון', async () => {
  const a = await race.create({ name: 'דנה', opts: { quiz: 'zionut', count: 5, secs: 20 } });
  const join = async name => race.join(a.code, { name });
  const b = await join('יוסי'), c = await join('רות'), d = await join('גד');
  await assert.rejects(join('יוסי'), /תפוס/);
  const about = await race.peek(a.code);
  assert.deepEqual([about.by, about.n, about.players], ['דנה', 5, 4]); assert.ok(!JSON.stringify(about).includes('secret'));
  assert.equal((await race.ask(a.code, a)).question.q, (await race.ask(a.code, b)).question.q);
  await play(a, { ms: 10000 }); await play(b, { ms: 1000 }); await play(c, { wrong: 2, ms: 1000 });
  const v = await race.view(a.code, d);
  assert.deepEqual(v.rows.map(r => [r.name, r.place, r.right]), [['יוסי', 1, 5], ['דנה', 2, 5], ['רות', 3, 3], ['גד', undefined, undefined]]);
  assert.ok(Math.abs(v.rows[0].grade - 99) < .3 && Math.abs(v.rows[1].grade - 90) < .3);
  assert.ok(!JSON.stringify(v).includes('secret') && v.answers.length === 0, 'מי שלא ענה לא רואה תשובות');
  assert.equal((await race.view(a.code, b)).answers.length, 5);
  assert.deepEqual(await race.ask(a.code, a), { done: true });
  await assert.rejects(race.remove(a.code, b, c.pid), /רק מי שפתח/);
  await race.remove(a.code, a, c.pid);
  assert.ok(!(await race.view(a.code, a)).rows.some(r => r.name === 'רות')); await assert.rejects(race.view(a.code, c), /לא רשומים/);
});
test('תחרות חידון: אי אפשר לרמות בזמן, לשנות תשובה או לראות פתרון מראש', async () => {
  const a = await race.create({ name: 'א', opts: { quiz: 'chemistry', count: 5, secs: 20 } }), qs = await qsOf(a.code);
  await assert.rejects(race.answer(a.code, a, { i: 0, k: 0 }), /לא פתוחה/);
  const q = await race.ask(a.code, a);
  assert.ok(!('ok' in q.question) && !('explain' in q.question) && !q.solved);
  await back(a, 5000);
  const again = await race.ask(a.code, a); assert.ok(again.left <= 15000 && again.left > 14000, 'רענון לא מאפס את השעון');
  await assert.rejects(race.answer(a.code, a, { i: 0, k: null }), /אין תשובה/); await assert.rejects(race.answer(a.code, a, { i: 0, k: 9 }), /אין תשובה/); await assert.rejects(race.answer(a.code, a, { i: 1, k: 0 }), /לא פתוחה/);
  const w = await race.answer(a.code, a, { i: 0, k: (qs[0].ok + 1) % 4 });
  assert.equal(w.gain, 0); assert.equal(w.ok, qs[0].ok);
  assert.equal((await race.answer(a.code, a, { i: 0, k: qs[0].ok })).k, (qs[0].ok + 1) % 4, 'התשובה הראשונה קובעת');
  await race.ask(a.code, a); await back(a, 25000);
  const late = await race.answer(a.code, a, { i: 1, k: qs[1].ok }); assert.deepEqual([late.k, late.gain, late.ms], [null, 0, 20000]);
  await race.ask(a.code, a); await back(a, 60000);
  assert.equal((await race.ask(a.code, a)).solved.k, null, 'מי שעזב באמצע שאלה: הזמן נגמר');
  await assert.rejects(race.ask(a.code, { pid: a.pid, secret: 'x' }), /לא רשומים/); await assert.rejects(race.peek('NOPE'), /לא מצאנו/);
});
test('תחרות חידון: לכל אחד שעון משלו, שמתחיל רק כשהוא לוחץ על התחלה', async () => {
  const a = await race.create({ name: 'א', opts: { quiz: 'physics', count: 5, secs: 20 } }), b = await race.join(a.code, { name: 'ב' });
  await race.ask(a.code, a); await back(a, 12000);
  const v = await race.view(a.code, b); // צפייה בדף ההזמנה או בטבלה לא מפעילה שעון
  assert.equal(v.started, false); assert.equal((await race.view(a.code, a)).started, true);
  assert.ok((await race.ask(a.code, b)).left > 19000);
  await race.answer(a.code, a, { i: 0, k: 0 });
  assert.ok((await race.ask(a.code, a)).left > 19000, 'השעון של השאלה הבאה מתחיל רק כשפותחים אותה');
});
