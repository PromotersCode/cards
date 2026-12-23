const test = require('node:test'), assert = require('node:assert');
const fs = require('fs'), path = require('path');
const pub = path.join(__dirname, '..', 'public');
// הקובץ מייבא נתיב של דפדפן (/parasha/quiz.js), אז טוענים אותו עם הנתיב האמיתי
const load = () => {
  const src = fs.readFileSync(path.join(pub, 'parasha', 'challenge.js'), 'utf8').replace("'/parasha/quiz.js'", JSON.stringify(require('url').pathToFileURL(path.join(pub, 'parasha', 'quiz.js')).href));
  return import('data:text/javascript;base64,' + Buffer.from(src).toString('base64'));
};
const files = d => fs.readdirSync(path.join(pub, d, 'data')).map(f => JSON.parse(fs.readFileSync(path.join(pub, d, 'data', f), 'utf8')).questions);
test('לכל שאלה מזהה ייחודי בתוך החידון שלה', async () => {
  const { qid } = await load();
  for (const qs of files('parasha')) assert.equal(new Set(qs.map(qid)).size, qs.length); // כל פרשה היא חידון נפרד
  for (const d of ['tanach', 'aramit', 'zionut', 'gedolim', 'physics', 'chemistry']) { const all = files(d).flat(); assert.equal(new Set(all.map(qid)).size, all.length, d); }
});
test('קישור אתגר: הלוך וחזור, שינוי במאגר, וקישור פגום', async () => {
  const { encode, decode, qid } = await load();
  const all = files('zionut').flat(), qs = all.slice(5, 15).map((q, k) => ({ ...q, good: k % 3 === 0 }));
  const link = encode(qs, '  דנה <b>& "כהן"  ');
  const ch = decode(new URLSearchParams(link), [...all].reverse());
  assert.deepEqual(ch.qs.map(qid), qs.map(qid)); assert.deepEqual(ch.goods, qs.map(q => q.good));
  assert.equal(ch.name, 'דנה b& "כהן"'); assert.equal(ch.missing, 0);
  const less = decode(new URLSearchParams(link), all.filter(q => q.q !== qs[0].q));
  assert.equal(less.missing, 1); assert.deepEqual(less.goods, qs.slice(1).map(q => q.good));
  const p = o => decode(new URLSearchParams({ ...Object.fromEntries(new URLSearchParams(link)), ...o }), all);
  for (const bad of [{ c: '' }, { r: '01' }, { r: 'xxxxxxxxxx' }, { c: 'aaa.bbb', r: '11' }, { c: Array(10).fill(qid(qs[0])).join('.') }]) assert.equal(p(bad), null, JSON.stringify(bad));
  assert.equal(p({ by: '' }).name, 'חבר');
});
test('הכרעה באתגר: תשובות נכונות, ואז נקודות', async () => {
  const { compare } = await load();
  assert.equal(compare([true, true, false], [true, false, false], 10).win, 1);
  assert.equal(compare([true, false, true], [true, true, false], 10).win, -1); // שוויון בנכונות, רצף ארוך יותר לצד השני
  assert.equal(compare([true, false], [false, true], 10).win, 0);
});
test('הקישור מסוף חידון לתחרות פותח את אותו חידון, נושא ורמה', async () => {
  const { raceUrl } = await load();
  assert.equal(raceUrl('/physics/play.html', 'b=optics', 'hard'), '/quizzes/race.html?quiz=physics&topic=optics&level=hard');
  assert.equal(raceUrl('/parasha/play.html', 'p=noach', 'basic'), '/quizzes/race.html?quiz=parasha&topic=noach&level=basic');
});
