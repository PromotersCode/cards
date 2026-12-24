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
test('תחרות חידון: הציון הוא אחוז התשובות הנכונות, בלי קשר לזמן', () => {
  const qs = Array(10).fill({ ok: 1 }), all = (n, ms) => Array.from({ length: 10 }, (_, i) => ({ k: i < n ? 1 : null, ms }));
  assert.deepEqual(gradeOf(qs, all(10, 30000)), { right: 10, ms: 300000, grade: 100 });
  assert.equal(gradeOf(qs, all(9, 0)).grade, 90); assert.equal(gradeOf(qs, all(0, 0)).grade, 0);
});
test('תחרות חידון: כמה משתתפים, אותן שאלות, וטבלה אחת לפי הציון', async () => {
  const a = await race.create({ name: 'דנה', opts: { quiz: 'zionut', count: 5, secs: 20 } });
  const join = async name => race.join(a.code, { name });
  const b = await join('יוסי'), c = await join('רות'), d = await join('גד');
  await assert.rejects(join('יוסי'), /תפוס/);
  const about = await race.peek(a.code);
  assert.deepEqual([about.by, about.n, about.players], ['דנה', 5, 4]); assert.ok(!JSON.stringify(about).includes('secret'));
  assert.equal((await race.ask(a.code, a)).question.q, (await race.ask(a.code, b)).question.q);
  await play(a, { ms: 10000 }); await play(b, { ms: 1000 }); await play(c, { wrong: 1, ms: 0 }); // הכי מהיר, אבל עם טעות אחת
  const v = await race.view(a.code, d);
  assert.deepEqual(v.rows.map(r => [r.name, r.place, r.right]), [['יוסי', 1, 5], ['דנה', 2, 5], ['רות', 3, 4], ['גד', undefined, undefined]]);
  assert.deepEqual(v.rows.slice(0, 3).map(r => r.grade), [100, 100, 80]); assert.ok(v.rows[2].ms < v.rows[0].ms && v.rows[0].ms < v.rows[1].ms);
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
  assert.equal(w.ok, qs[0].ok);
  assert.equal((await race.answer(a.code, a, { i: 0, k: qs[0].ok })).k, (qs[0].ok + 1) % 4, 'התשובה הראשונה קובעת');
  await race.ask(a.code, a); await back(a, 25000);
  const late = await race.answer(a.code, a, { i: 1, k: qs[1].ok }); assert.deepEqual([late.k, late.ms], [null, 20000]);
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
test('תחרות חידון: כשהתשובות מוצגות רק בסוף, השרת לא שולח אותן לפני שהמשתתף סיים', async () => {
  const a = await race.create({ name: 'א', opts: { quiz: 'physics', count: 5, secs: 20, reveal: 'end' } }), b = await race.join(a.code, { name: 'ב' });
  assert.equal((await race.peek(a.code)).reveal, 'end');
  const closed = o => { for (const k of ['ok', 'explain', 'answer', 'right']) assert.ok(!(k in o), k); };
  for (let i = 0; i < 5; i++) {
    const r = await race.ask(a.code, a); closed(r.question);
    const s = await race.answer(a.code, a, { i, k: 1 }); closed(s); assert.deepEqual([s.k, s.hidden], [1, true]);
    closed(await race.answer(a.code, a, { i, k: 2 })); // גם שליחה חוזרת לא מגלה
    if (i < 4) assert.deepEqual((await race.view(a.code, a)).answers, []);
  }
  const v = await race.view(a.code, a);
  assert.equal(v.answers.length, 5); assert.ok(v.answers.every(x => x.answer && x.explain && x.picked));
  assert.equal(v.rows[0].right, v.answers.filter(x => x.right).length);
  assert.deepEqual((await race.view(a.code, b)).answers, [], 'מי שעוד לא סיים לא רואה תשובות');
  await race.ask(a.code, b); await back(b, 60000);
  const late = (await race.ask(a.code, b)).solved; closed(late); assert.equal(late.k, null);
  assert.equal((await race.peek((await race.create({ name: 'א', opts: { quiz: 'physics' } })).code)).reveal, 'each', 'ברירת המחדל לא השתנתה');
});
test('תחרות חידון: חשיפה לכולם. עד שהפותח חושף אין ציונים ותשובות, ואחרי החשיפה התחרות סגורה', async () => {
  const a = await race.create({ name: 'א', opts: { quiz: 'physics', count: 5, secs: 20, reveal: 'host' } });
  const b = await race.join(a.code, { name: 'ב' }), c = await race.join(a.code, { name: 'ג' });
  for (let i = 0; i < 5; i++) { await race.ask(a.code, b); const s = await race.answer(a.code, b, { i, k: 1 }); assert.ok(s.hidden && !('ok' in s) && !('explain' in s)); }
  await race.ask(a.code, c); await race.answer(a.code, c, { i: 0, k: 0 });
  for (const who of [a, b, c]) {
    const v = await race.view(a.code, who); assert.deepEqual([v.answers, v.opened, v.scores], [[], false, false]);
    for (const r of v.rows) for (const k of ['right', 'grade', 'ms', 'place']) assert.ok(!(k in r), k);
  }
  await assert.rejects(race.reveal(a.code, b), /רק מי שפתח/);
  await race.reveal(a.code, a); await race.reveal(a.code, a); // לחיצה כפולה
  const v = await race.view(a.code, b); assert.equal(v.answers.length, 5); assert.equal(v.rows[0].name, 'ב'); assert.equal(v.rows[0].place, 1);
  const w = await race.view(a.code, c); assert.equal(w.answers.length, 5); assert.ok(w.answers[4].answer); assert.deepEqual([w.answers[4].ms, w.answers[4].right], [null, false]);
  await assert.rejects(race.ask(a.code, c), e => e.status === 410); await assert.rejects(race.answer(a.code, c, { i: 1, k: 0 }), e => e.status === 410);
  await assert.rejects(race.join(a.code, { name: 'ד' }), /נסגרה/); assert.equal((await race.peek(a.code)).opened, true);
  const e = await race.create({ name: 'א', opts: { quiz: 'physics', reveal: 'end' } }); await assert.rejects(race.reveal(e.code, e), /לבד/);
});
