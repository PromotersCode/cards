// תחרות חידון: שולחים קישור לכמה אנשים, כל אחד עונה מתי שנוח לו על אותן שאלות, וכולם בטבלה אחת.
// מספר התשובות הנכונות קובע, והזמן הכולל שובר שוויון. השרת מודד את הזמן, והתשובה הנכונה נשלחת רק אחרי שענו.
// reveal: מתי רואים את התשובות. each = אחרי כל שאלה, end = רק כשהמשתתף סיים את כל השאלות (ועד אז השרת לא שולח אותן),
// host = כשמי שפתח את התחרות חושף לכולם. עד אז גם הציונים מוסתרים, והחשיפה סוגרת את התחרות.
const crypto = require('crypto');
const store = require('./store');
const D = require('./quizdata');
const { cleanOpts, topicIds, title } = require('./quizlive')._;
const { cleanName, newCode, userError, now } = require('./games').helpers;

const MAX = 100, GRACE = 1200;
const cleanCode = c => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 7);
const race = code => store.col('quiz_races').doc(cleanCode(code) || '-');
// ההתקדמות של כל משתתף במסמך נפרד, כדי שכיתה שלמה תוכל לענות בבת אחת בלי לחכות זה לזה
const run = (code, pid) => store.col('quiz_race_runs').doc(`${cleanCode(code)}_${pid}`);
const seat = name => ({ pid: crypto.randomBytes(4).toString('hex'), secret: crypto.randomBytes(16).toString('hex'), name: cleanName(name) });
const exists = e => e.code === 6 || /exist/i.test(e.message);
const same = (a, b) => a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
function mine(g, auth) {
  const p = g.players.find(x => x.pid === String(auth.pid || ''));
  if (!p || !same(p.secret, String(auth.secret || '').replace(/[^\x20-\x7e]/g, ''))) throw userError('אתם לא רשומים בתחרות הזאת. הצטרפו מהקישור', 403);
  return p;
}
async function load(code) {
  const s = await race(code).get();
  if (!s.exists) throw userError('לא מצאנו תחרות בקישור הזה', 404);
  const g = s.data();
  return { ...g, qs: JSON.parse(g.qs) };
}

// answers: [{ k, ms }]. הציון הוא אחוז התשובות הנכונות, והזמן הכולל רק שובר שוויון
function gradeOf(qs, answers) {
  const right = answers.filter((a, i) => a.k === qs[i].ok).length;
  return { right, ms: answers.reduce((t, a) => t + a.ms, 0), grade: Math.round(right / qs.length * 100) };
}

const modeOf = r => (['end', 'host'].includes(r) ? r : 'each'); // תחרויות ישנות בלי השדה: אחרי כל שאלה
const closed = g => { if (g.opened) throw userError('התשובות כבר נחשפו והתחרות נסגרה', 410); };

async function create({ name, opts }) {
  const o = cleanOpts({ ...opts, mode: 'solo' }), p = seat(name);
  const all = D.questions(o.quiz, topicIds(o)).filter(q => o.level === 'mix' || q.hard === (o.level === 'hard'));
  const qs = D.shuffle(all).slice(0, o.count).map(q => D.prepare(q));
  if (!qs.length) throw userError('אין שאלות בבחירה הזאת. נסו רמה אחרת');
  for (let i = 0; i < 8; i++) {
    const code = newCode() + newCode().slice(0, 2);
    try {
      await race(code).create({ code, title: title(o), level: o.level, secs: o.secs, reveal: modeOf(opts?.reveal), owner: p.pid, players: [p], qs: JSON.stringify(qs), created_at: now() });
      return { code, pid: p.pid, secret: p.secret };
    } catch (e) { if (!exists(e)) throw e; }
  }
  throw userError('לא הצלחנו לפתוח תחרות, נסו שוב', 500);
}
async function peek(code) {
  const g = await load(code);
  return { code: g.code, title: g.title, level: g.level, n: g.qs.length, secs: g.secs, reveal: modeOf(g.reveal), opened: !!g.opened, by: g.players.find(p => p.pid === g.owner)?.name || '', players: g.players.length };
}
const change = (code, fn) => store.db.runTransaction(async t => {
  const s = await t.get(race(code));
  if (!s.exists) throw userError('לא מצאנו תחרות בקישור הזה', 404);
  const g = s.data(), r = fn(g, t);
  t.set(race(code), g);
  return r;
});
async function join(code, { name }) {
  const p = seat(name);
  await change(code, g => {
    closed(g);
    if (g.players.length >= MAX) throw userError(`התחרות מלאה (עד ${MAX} משתתפים)`);
    if (g.players.some(x => x.name === p.name)) throw userError('השם הזה כבר תפוס. הוסיפו אות או כינוי');
    g.players.push(p);
  });
  return { code: cleanCode(code), pid: p.pid, secret: p.secret };
}
// הוצאת משתתף, בידי מי שפתח את התחרות
const remove = (code, auth, pid) => change(code, (g, t) => {
  if (mine(g, auth).pid !== g.owner) throw userError('רק מי שפתח את התחרות יכול להוציא משתתפים', 403);
  if (pid === g.owner || !g.players.some(x => x.pid === pid)) throw userError('אי אפשר להוציא את המשתתף הזה');
  g.players = g.players.filter(x => x.pid !== pid);
  t.delete(run(code, pid));
});
// חשיפת התשובות לכולם, בידי מי שפתח את התחרות. אי אפשר לבטל, ומי שלא סיים כבר לא יכול לענות
const reveal = (code, auth) => change(code, g => {
  if (mine(g, auth).pid !== g.owner) throw userError('רק מי שפתח את התחרות יכול לחשוף את התשובות', 403);
  if (g.reveal !== 'host') throw userError('בתחרות הזאת התשובות נחשפות לבד');
  g.opened ||= now();
});

const shown = (g, i) => { const q = g.qs[i]; return { i, ref: q.ref, verse: q.verse, q: q.q, options: q.options }; };
const solved = (g, r, i) => ({ i, k: r.answers[i].k, ms: r.answers[i].ms, ...(modeOf(g.reveal) !== 'each' ? { hidden: true } : { ok: g.qs[i].ok, explain: g.qs[i].explain }) });
// מריץ פעולה על ההתקדמות של משתתף אחד
async function step(code, auth, fn) {
  const at = Date.now(), g = await load(code), p = mine(g, auth), ref = run(code, p.pid);
  closed(g);
  return store.db.runTransaction(async t => {
    const s = await t.get(ref), r = s.exists ? s.data() : { code: g.code, pid: p.pid, answers: [], askedAt: null };
    const out = fn(g, r, at);
    t.set(ref, { ...r, updated_at: now() });
    return out;
  });
}
const record = (g, r, k, ms) => { r.answers.push({ k, ms: Math.max(0, Math.min(ms, g.secs * 1000)) }); r.askedAt = null; };
// השאלה הבאה. השעון מתחיל כשהיא נשלחת, ורענון של הדף לא מאפס אותו
const ask = (code, auth) => step(code, auth, (g, r, at) => {
  const i = r.answers.length;
  if (i >= g.qs.length) return { done: true };
  if (r.askedAt && at > r.askedAt + g.secs * 1000 + GRACE) { record(g, r, null, g.secs * 1000); return { question: shown(g, i), solved: solved(g, r, i), n: g.qs.length }; }
  r.askedAt ||= at;
  return { question: shown(g, i), n: g.qs.length, left: Math.max(0, r.askedAt + g.secs * 1000 - at) };
});
const answer = (code, auth, { i, k }) => step(code, auth, (g, r, at) => {
  i = Number(i);
  if (Number.isInteger(i) && i >= 0 && i < r.answers.length) return solved(g, r, i); // שליחה כפולה לא משנה כלום
  if (i !== r.answers.length || !r.askedAt) throw userError('השאלה הזאת לא פתוחה עכשיו');
  const ms = at - r.askedAt, late = ms > g.secs * 1000 + GRACE;
  if (k == null ? ms < g.secs * 1000 : !(Number.isInteger(k) && k >= 0 && k < g.qs[i].options.length)) throw userError('אין תשובה כזאת');
  record(g, r, late || k == null ? null : k, ms);
  return solved(g, r, i);
});

async function view(code, auth) {
  const g = await load(code), p = mine(g, auth), owner = p.pid === g.owner, mode = modeOf(g.reveal), scores = mode !== 'host' || !!g.opened;
  const runs = Object.fromEntries((await store.col('quiz_race_runs').where('code', '==', g.code).get()).docs.map(d => [d.data().pid, d.data()]));
  const rows = g.players.map(x => {
    const n = runs[x.pid]?.answers.length || 0, done = n === g.qs.length;
    return { pid: x.pid, name: x.name, answered: n, done, ...(done && scores ? gradeOf(g.qs, runs[x.pid].answers) : {}) };
  });
  const done = rows.filter(r => r.done);
  if (scores) done.sort((a, b) => b.right - a.right || a.ms - b.ms).forEach((r, i) => { const q = done[i - 1]; r.place = q && q.right === r.right && q.ms === r.ms ? q.place : i + 1; });
  const my = runs[p.pid]?.answers || [], all = my.length === g.qs.length;
  const open = mode === 'each' || (mode === 'end' ? all : !!g.opened);
  const list = g.opened ? g.qs.map((q, i) => my[i] || { k: null, ms: null }) : my; // אחרי חשיפה רואים גם שאלות שלא ענו עליהן
  return { code: g.code, title: g.title, level: g.level, n: g.qs.length, secs: g.secs, reveal: mode, opened: !!g.opened, scores, me: p.pid, owner, ownerPid: g.owner, started: !!(my.length || runs[p.pid]?.askedAt),
    rows: [...done, ...rows.filter(r => !r.done)],
    answers: open ? list.map((a, i) => ({ q: g.qs[i].q, right: a.k === g.qs[i].ok, ms: a.ms, picked: a.k == null ? null : g.qs[i].options[a.k], answer: g.qs[i].options[g.qs[i].ok], explain: g.qs[i].explain })) : [] };
}
module.exports = { create, peek, join, remove, reveal, ask, answer, view, cleanCode, _: { gradeOf } };
