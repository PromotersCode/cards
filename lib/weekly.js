// חידון שבועי: 10 שאלות רש״י על פרשת השבוע, זהות לכולם, וטבלה לכל קבוצה (משפחה, כיתה, סניף).
// כל חבר בקבוצה מגיש פעם אחת בשבוע. השרת בודק את התשובות ומחשב את הניקוד.
const crypto = require('crypto');
const store = require('./store');
const D = require('./quizdata');
const { weekOf } = require('./parasha');
const { cleanName, newCode, userError, now } = require('./games').helpers;

const N = 10, HARD = 4, MAX = 60, KEEP = 60;
const points = q => (q.hard ? 20 : 10);
const cleanCode = c => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 7);
const groupName = n => { const s = String(n || '').replace(/[<>\u0000-\u001f]/g, '').trim().replace(/\s+/g, ' ').slice(0, 30); if (!s) throw userError('איך קוראים לקבוצה?'); return s; };
const names = ids => ids.map(id => D.topic('parasha', id).name).join('־');

function choose(ids) {
  const all = D.shuffle(D.questions('parasha', ids)), basic = all.filter(q => !q.hard), hard = all.filter(q => q.hard);
  const nHard = Math.max(Math.min(HARD, hard.length), N - basic.length); // בפרשה קצרה משלימים מהרמה השנייה
  return [...basic.slice(0, N - nHard), ...hard.slice(0, nHard)].map(q => D.prepare(q));
}
let cached;
// השאלות נקבעות פעם אחת בתחילת השבוע ונשמרות, כדי שעדכון של המאגר לא ישנה אותן באמצע
async function week() {
  const w = weekOf();
  if (cached?.id === w.id) return cached;
  const ref = store.col('quiz_weeks').doc(w.id);
  let s = await ref.get();
  if (!s.exists) {
    try { await ref.create({ id: w.id, parashot: w.parashot, holiday: w.holiday, qs: JSON.stringify(choose(w.parashot)), created_at: now() }); }
    catch (e) { if (e.code !== 6 && !/exist/i.test(e.message)) throw e; } // בקשה מקבילה הקדימה
    s = await ref.get();
  }
  const d = s.data();
  return cached = { id: d.id, parashot: d.parashot, holiday: d.holiday, name: names(d.parashot), qs: JSON.parse(d.qs) };
}
const head = w => ({ week: w.id, parasha: w.name, holiday: w.holiday, total: w.qs.length, maxScore: w.qs.reduce((t, q) => t + points(q), 0) });
async function current() {
  const w = await week();
  return { ...head(w), questions: w.qs.map(q => ({ ref: q.ref, verse: q.verse, q: q.q, options: q.options, points: points(q) })) };
}
async function check({ week: id, answers }) {
  const w = await week();
  if (id !== w.id) throw userError('השבוע התחלף והתחיל חידון חדש. רעננו את העמוד', 409);
  if (!Array.isArray(answers) || answers.length !== w.qs.length || !answers.every((a, i) => Number.isInteger(a) && a >= 0 && a < w.qs[i].options.length)) throw userError('צריך לענות על כל השאלות');
  const good = w.qs.map((q, i) => answers[i] === q.ok);
  return { ...head(w), right: good.filter(Boolean).length, score: w.qs.reduce((t, q, i) => t + (good[i] ? points(q) : 0), 0), solution: w.qs.map(q => ({ ok: q.ok, explain: q.explain })) };
}

const doc = code => store.col('quiz_groups').doc(cleanCode(code) || '-');
const member = name => ({ pid: crypto.randomBytes(4).toString('hex'), secret: crypto.randomBytes(16).toString('hex'), name: cleanName(name) });
const same = (a, b) => a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
function mine(g, auth) {
  const m = g.members.find(x => x.pid === String(auth.pid || ''));
  if (!m || !same(m.secret, String(auth.secret || '').replace(/[^\x20-\x7e]/g, ''))) throw userError('אתם לא רשומים בקבוצה הזאת. הצטרפו עם הקוד', 403);
  return m;
}
const change = (code, fn) => store.db.runTransaction(async t => {
  const s = await t.get(doc(code));
  if (!s.exists) throw userError('לא מצאנו קבוצה עם הקוד הזה', 404);
  const g = s.data(), r = fn(g);
  g.updated_at = now(); t.set(doc(code), g);
  return r;
});
async function create({ group, name }) {
  const m = member(name), title = groupName(group);
  for (let i = 0; i < 8; i++) {
    const code = newCode() + newCode().slice(0, 2); // 7 תווים, כדי שלא יתבלבל עם קוד של שולחן
    try { await doc(code).create({ code, name: title, owner: m.pid, members: [m], results: {}, created_at: now(), updated_at: now() }); return { code, pid: m.pid, secret: m.secret }; }
    catch (e) { if (e.code !== 6 && !/exist/i.test(e.message)) throw e; }
  }
  throw userError('לא הצלחנו לפתוח קבוצה, נסו שוב', 500);
}
async function peek(code) {
  const s = await doc(code).get();
  if (!s.exists) throw userError('לא מצאנו קבוצה עם הקוד הזה', 404);
  return { code: s.data().code, name: s.data().name, members: s.data().members.length };
}
async function join(code, { name }) {
  const m = member(name);
  await change(code, g => {
    if (g.members.length >= MAX) throw userError(`הקבוצה מלאה (עד ${MAX} משתתפים)`);
    if (g.members.some(x => x.name === m.name)) throw userError('השם הזה כבר תפוס בקבוצה. הוסיפו אות או כינוי');
    g.members.push(m);
  });
  return { code: cleanCode(code), pid: m.pid, secret: m.secret };
}
async function submit(code, auth, body) {
  const r = await check(body);
  await change(code, g => {
    const m = mine(g, auth), wk = g.results[r.week] ||= {};
    if (!wk[m.pid]) wk[m.pid] = { right: r.right, score: r.score, at: now() }; // הגשה שנייה לא משנה את התוצאה
    for (const k of Object.keys(g.results).sort().slice(0, -KEEP)) delete g.results[k];
  });
  return view(code, auth);
}
// יציאה מקבוצה, או הוצאה בידי מי שפתח אותה. התוצאות נמחקות יחד עם החבר
const remove = (code, auth, pid) => change(code, g => {
  const m = mine(g, auth), id = String(pid || m.pid);
  if (id !== m.pid && m.pid !== g.owner) throw userError('רק מי שפתח את הקבוצה יכול להוציא משתתפים', 403);
  if (id === g.owner && g.members.length > 1) g.owner = g.members.find(x => x.pid !== id).pid;
  g.members = g.members.filter(x => x.pid !== id);
  for (const wk of Object.values(g.results)) delete wk[id];
  return { ok: true };
});
async function view(code, auth) {
  const s = await doc(code).get();
  if (!s.exists) throw userError('לא מצאנו קבוצה עם הקוד הזה', 404);
  const g = s.data(), m = mine(g, auth), w = await week(), wk = g.results[w.id] || {};
  const rows = g.members.map(x => {
    const all = Object.values(g.results).map(r => r[x.pid]).filter(Boolean);
    return { pid: x.pid, name: x.name, now: wk[x.pid] ? { right: wk[x.pid].right, score: wk[x.pid].score } : null, total: all.reduce((t, r) => t + r.score, 0), weeks: all.length };
  });
  return { ...head(w), code: g.code, name: g.name, me: m.pid, owner: m.pid === g.owner, rows };
}
module.exports = { current, check, create, peek, join, submit, remove, view, _: { choose } };
