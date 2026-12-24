process.env.DB = 'local'; process.env.LOCAL_DB_FILE = 'memory';
const test = require('node:test'), assert = require('node:assert');
const store = require('../lib/store'), live = require('../lib/quizlive'), weekly = require('../lib/weekly'), D = require('../lib/quizdata');
const seat = async (code, name) => ({ ...(await live.join(code, { name })), code });
const okOf = async code => { const g = await store.getGame(code); return JSON.parse(g.qs)[g.i].ok; };
const late = code => store.updateGame(code, g => { g.deadlineAt = Date.now() - 5000; return g; });

test('מאגר השאלות בשרת: כל הנושאים נטענים, והערבוב שומר על התשובה הנכונה', () => {
  for (const q of D.catalog()) for (const x of D.questions(q.id, q.topics.map(t => t.id))) {
    assert.ok(x.q && x.explain && x.options.length === 4, q.id + x.q);
    const p = D.prepare(x); assert.equal(p.options[p.ok], x.options[0]);
  }
});
test('חידון חי: כל אחד לעצמו, ניקוד, סודיות וסיום', async () => {
  const a = await live.create({ name: 'דנה', opts: { quiz: 'zionut', count: 5 } }), b = await seat(a.code, 'יוסי');
  await assert.rejects(live.join(a.code, { name: 'יוסי' }), /תפוס/);
  await assert.rejects(live.act(a.code, b, 'start'), /רק מי שפתח/);
  await assert.rejects(live.act(a.code, b, 'constructor'), /לא מוכרת/);
  await live.act(a.code, a, 'start');
  await assert.rejects(live.join(a.code, { name: 'רות' }), /כבר התחיל/);
  for (let i = 0; i < 5; i++) {
    const ok = await okOf(a.code);
    await live.act(a.code, a, 'pick', { i, k: ok });
    const vb = await live.view(a.code, b);
    assert.equal(vb.phase, 'ask'); assert.ok(!('ok' in vb.q) && !('explain' in vb.q)); assert.deepEqual(vb.picks, {}); // לא מגלים כלום לפני הזמן
    await assert.rejects(live.act(a.code, a, 'pick', { i, k: ok }), /כבר עניתם/);
    await live.act(a.code, b, 'pick', { i, k: (ok + 1) % 4 });
    const s = await live.view(a.code, b);
    assert.equal(s.phase, 'show'); assert.equal(s.q.ok, ok); assert.equal(s.gains[b.pid], 0); assert.ok(s.gains[a.pid] > 140 && s.gains[a.pid] <= 150);
    await assert.rejects(live.act(a.code, b, 'next', { i }), /מי שפתח/);
    await live.act(a.code, a, 'next', { i }); await live.act(a.code, a, 'next', { i }); // לחיצה כפולה לא מדלגת
  }
  const end = await live.view(a.code, b);
  assert.equal(end.status, 'finished'); assert.ok(end.players[0].score > 700); assert.equal(end.players[1].score, 0);
  const first = JSON.parse((await store.getGame(a.code)).qs).map(q => q.key);
  await live.act(a.code, a, 'lobby'); await live.act(a.code, a, 'start');
  assert.ok(JSON.parse((await store.getGame(a.code)).qs).every(q => !first.includes(q.key)), 'סיבוב שני בלי חזרות');
});
test('חידון חי: זמן שנגמר סוגר את השאלה, ותשובה מאוחרת נדחית', async () => {
  const a = await live.create({ name: 'א' }), b = await seat(a.code, 'ב');
  await live.act(a.code, a, 'start');
  await live.act(a.code, a, 'pick', { i: 0, k: 0 }); await late(a.code);
  await assert.rejects(live.act(a.code, b, 'pick', { i: 0, k: 0 }), /נסגרה/);
  assert.equal((await live.view(a.code, b)).phase, 'show');
});
test('חידון חי: קבוצות חייבות להסכים, ומנחה שלא משחק', async () => {
  const h = await live.create({ name: 'מורה', opts: { mode: 'teams', hostPlays: false, count: 5 } });
  const [p1, p2, p3] = [await seat(h.code, 'א'), await seat(h.code, 'ב'), await seat(h.code, 'ג')];
  await live.act(h.code, p1, 'team', { team: 0 }); await live.act(h.code, p2, 'team', { team: 0 }); await live.act(h.code, p3, 'team', { team: 1 });
  await live.act(h.code, h, 'start');
  let ok = await okOf(h.code);
  await assert.rejects(live.act(h.code, h, 'pick', { i: 0, k: 0 }), /מנחים/);
  await live.act(h.code, p1, 'pick', { i: 0, k: ok }); await live.act(h.code, p2, 'pick', { i: 0, k: (ok + 1) % 4 }); await live.act(h.code, p3, 'pick', { i: 0, k: ok });
  let v = await live.view(h.code, p3);
  assert.equal(v.phase, 'ask'); assert.deepEqual(Object.keys(v.picks), [p3.pid]); // הבחירות של הקבוצה השנייה חסויות
  assert.deepEqual(Object.keys((await live.view(h.code, h)).picks), []);
  await live.act(h.code, p2, 'pick', { i: 0, k: ok }); // השתכנע
  v = await live.view(h.code, p1); assert.equal(v.phase, 'show'); assert.deepEqual(v.teams.map(t => t.score), [100, 100]);
  await live.act(h.code, h, 'next', { i: 0 }); ok = await okOf(h.code);
  await live.act(h.code, p1, 'pick', { i: 1, k: ok }); await live.act(h.code, p2, 'pick', { i: 1, k: (ok + 1) % 4 }); await late(h.code);
  v = await live.view(h.code, p1); assert.equal(v.teamPicks[0], null); assert.deepEqual(v.teams.map(t => t.score), [100, 100]);
});
test('חידון חי: 24 משתתפים עונים בבת אחת', async () => {
  const a = await live.create({ name: 'מנחה' }), ps = [];
  for (let i = 1; i < 24; i++) ps.push(await seat(a.code, 'ש' + i));
  await assert.rejects(live.join(a.code, { name: 'עוד' }), /מלא/);
  await live.act(a.code, a, 'start');
  await Promise.all([a, ...ps].map((p, i) => live.act(a.code, p, 'pick', { i: 0, k: i % 4 })));
  assert.equal((await live.view(a.code, a)).phase, 'show');
});
test('חידון שבועי: אותן שאלות לכולם, הגשה אחת, וטבלה', async () => {
  const [w, w2] = await Promise.all([weekly.current(), weekly.current()]);
  assert.deepEqual(w, w2); assert.equal(w.questions.length, 10); assert.ok(!JSON.stringify(w).includes('"ok"'));
  const zero = await weekly.check({ week: w.week, answers: Array(10).fill(0) }), right = zero.solution.map(s => s.ok);
  assert.equal((await weekly.check({ week: w.week, answers: right })).score, w.maxScore);
  await assert.rejects(weekly.check({ week: '2000-01-01', answers: right }), /התחלף/);
  await assert.rejects(weekly.check({ week: w.week, answers: [1] }), /כל השאלות/);
  const a = await weekly.create({ group: 'כיתה <ו>', name: 'דנה' }), b = await weekly.join(a.code.toLowerCase(), { name: 'יוסי' });
  assert.equal((await weekly.peek(a.code)).name, 'כיתה ו');
  await assert.rejects(weekly.join(a.code, { name: 'יוסי' }), /תפוס/); await assert.rejects(weekly.join('AAAAAAA', { name: 'x' }), /לא מצאנו/);
  await weekly.submit(a.code, a, { week: w.week, answers: zero.solution.map((s, i) => (i ? s.ok : (s.ok + 1) % 4)) });
  const v = await weekly.submit(a.code, a, { week: w.week, answers: right });
  assert.equal(v.rows[0].now.right, 9); assert.equal(v.rows[1].now, null); assert.ok(!JSON.stringify(v).includes(a.secret));
  await assert.rejects(weekly.view(a.code, { pid: a.pid, secret: b.secret }), /לא רשומים/);
  await assert.rejects(weekly.remove(a.code, b, a.pid), /רק מי שפתח/);
  await weekly.remove(a.code, a); // בעלות עוברת הלאה והתוצאות נמחקות
  const left = await weekly.view(a.code, b); assert.equal(left.rows.length, 1); assert.ok(left.owner);
});
test('לכל פרשה יש מספיק שאלות לחידון שבועי', () => {
  for (const t of D.catalog().find(q => q.id === 'parasha').topics) assert.equal(weekly._.choose([t.id]).length, 10, t.name);
});
test('חידון חי: תשובות רק בסוף או בחשיפה של המנחה. עד אז השרת לא שולח תשובות, ניקוד או בחירות של אחרים', async () => {
  for (const reveal of ['end', 'host']) {
    const a = await live.create({ name: 'א', opts: { quiz: 'physics', count: 5, reveal } }), b = await seat(a.code, 'ב');
    await live.act(a.code, a, 'start');
    const sealed = v => {
      assert.equal(v.hidden, true); assert.ok(v.players.every(p => p.score === null)); assert.ok(!v.gains && !v.review);
      if (v.q) { assert.ok(!('ok' in v.q) && !('explain' in v.q)); assert.deepEqual(Object.keys(v.picks), [b.pid]); }
    };
    for (let i = 0; i < 5; i++) {
      const ok = await okOf(a.code);
      await live.act(a.code, b, 'pick', { i, k: i ? ok : (ok + 1) % 4 }); await live.act(a.code, a, 'pick', { i, k: ok });
      const v = await live.view(a.code, b); assert.equal(v.phase, 'show'); sealed(v);
      await assert.rejects(live.act(a.code, a, 'open'), /רק בסוף/);
      await live.act(a.code, a, 'next', { i });
    }
    if (reveal === 'host') {
      sealed(await live.view(a.code, b));
      await assert.rejects(live.act(a.code, b, 'open'), /רק מי שפתח/); await assert.rejects(live.act(a.code, a, 'lobby'), /קודם חושפים/);
      await live.act(a.code, a, 'open');
    }
    const v = await live.view(a.code, b);
    assert.equal(v.hidden, false); assert.ok(v.players.every(p => p.score > 400));
    assert.deepEqual(v.review.map(x => x.right), [false, true, true, true, true]); assert.ok(v.review.every(x => x.picked && x.answer && x.explain));
    await live.act(a.code, a, 'lobby'); await live.act(a.code, a, 'start'); // סיבוב נוסף מוסתר מחדש
    const again = await live.view(a.code, b); assert.equal(again.hidden, true); assert.ok(!again.review);
  }
  const h = await live.create({ name: 'מורה', opts: { mode: 'teams', hostPlays: false, count: 5, reveal: 'end' } });
  const p1 = await seat(h.code, 'א'), p2 = await seat(h.code, 'ב'), t2 = (await live.view(h.code, p2)).me.team;
  await live.act(h.code, h, 'start');
  for (let i = 0; i < 5; i++) {
    const ok = await okOf(h.code); await live.act(h.code, p1, 'pick', { i, k: ok }); await live.act(h.code, p2, 'pick', { i, k: (ok + 1) % 4 });
    const v = await live.view(h.code, p2); assert.deepEqual(Object.keys(v.teamPicks), [String(t2)]); assert.ok(v.teams.every(t => t.score === null));
    assert.deepEqual((await live.view(h.code, h)).teamPicks, {});
    await live.act(h.code, h, 'next', { i });
  }
  assert.ok((await live.view(h.code, p1)).review.every(x => x.right)); assert.ok((await live.view(h.code, h)).review.every(x => x.picked === null));
});
