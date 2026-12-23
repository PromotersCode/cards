// מאגר השאלות של החידונים, בצד השרת: אותם קבצים שהדפדפן משתמש בהם
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const { ORDER } = require('./parasha');
const PUB = path.join(__dirname, '..', 'public');
const QUIZZES = { parasha: 'פרשת שבוע עם רש״י', tanach: 'פשט בתנ״ך', aramit: 'ארמית מהתלמוד', zionut: 'ציונות', gedolim: 'גדולי ישראל', physics: 'פיזיקה', chemistry: 'כימיה' };
const read = f => JSON.parse(fs.readFileSync(path.join(PUB, f), 'utf8'));
const registry = f => read(f).sections.flatMap(s => s.books).filter(b => b.ready).map(b => b.id);
const ids = {
  parasha: () => ORDER, tanach: () => registry('tanach/books.json'), aramit: () => registry('aramit/masechtot.json'), zionut: () => registry('zionut/topics.json'), gedolim: () => registry('gedolim/topics.json'), physics: () => registry('physics/topics.json'), chemistry: () => registry('chemistry/topics.json'),
};
const files = new Map();
function file(quiz, id) {
  const k = `${quiz}/${id}`;
  if (!files.has(k)) files.set(k, read(`${quiz}/data/${id}.json`));
  return files.get(k);
}
let cat;
const catalog = () => cat ||= Object.entries(QUIZZES).map(([id, name]) => ({ id, name, topics: ids[id]().map(t => ({ id: t, name: file(id, t).name })) }));
const topic = (quiz, id) => catalog().find(q => q.id === quiz)?.topics.find(t => t.id === id);
const key = q => crypto.createHash('sha1').update(`${q.verse || ''}|${q.q}`).digest('hex').slice(0, 10);
const isHard = q => q.level === 'hard';
// ids: רשימת נושאים בתוך החידון. התשובה הנכונה היא תמיד options[0]
const questions = (quiz, list) => list.flatMap(id => file(quiz, id).questions.map(q => ({
  key: key(q), hard: isHard(q), ref: q.ref || '', verse: q.verse || '', q: q.q, options: q.options, explain: q.rashi || q.explain || '',
})));
function shuffle(a, rnd = () => crypto.randomInt(2 ** 31) / 2 ** 31) {
  const r = [...a];
  for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; }
  return r;
}
// סדר תשובות מעורבב: options בסדר ההצגה, ok הוא המיקום של הנכונה
function prepare(q, rnd) {
  const order = shuffle([0, 1, 2, 3].slice(0, q.options.length), rnd);
  return { ...q, options: order.map(i => q.options[i]), ok: order.indexOf(0) };
}
module.exports = { QUIZZES, catalog, topic, questions, shuffle, prepare };
