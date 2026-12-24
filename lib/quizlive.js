// חידון חי: שולחן עם קוד, כולם עונים על אותה שאלה מהטלפון. לבד או בקבוצות שחייבות להסכים על תשובה.
// השרת הוא הקובע: התשובה הנכונה נשלחת רק אחרי שהשאלה נסגרה.
// opts.reveal: each = התשובה אחרי כל שאלה, end = רק בסוף החידון, host = בסוף, כשהמנחה חושף. עד אז גם הניקוד והבחירות של האחרים מוסתרים.
const store = require('./store');
const D = require('./quizdata');
const { weekOf } = require('./parasha');
const { cleanName, newPlayer, me, newCode, userError, now, bump } = require('./games').helpers;

const GAME = 'quizlive', MAX = 24, GRACE = 800, HOST_ONLY = 40000;
const TEAMS = ['הכחולים', 'האדומים', 'הירוקים', 'הצהובים', 'הסגולים', 'הכתומים'];
const COUNTS = [5, 10, 15], SECS = [20, 30, 45, 60];
const cleanCode = c => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
const inList = (v, list, d) => (list.includes(Number(v)) ? Number(v) : d);

function cleanOpts(o = {}) {
  const quiz = Object.hasOwn(D.QUIZZES, String(o.quiz)) ? String(o.quiz) : 'parasha';
  const topic = D.topic(quiz, String(o.topic)) ? String(o.topic) : quiz === 'parasha' ? 'week' : 'all';
  const mode = o.mode === 'teams' ? 'teams' : 'solo';
  return { quiz, topic, mode, level: ['basic', 'hard'].includes(o.level) ? o.level : 'mix', count: inList(o.count, COUNTS, 10),
    secs: inList(o.secs, SECS, mode === 'teams' ? 45 : 30), teams: inList(o.teams, [2, 3, 4, 5, 6], 2), hostPlays: o.hostPlays !== false, reveal: ['end', 'host'].includes(o.reveal) ? o.reveal : 'each' };
}
const topicIds = o => (o.topic === 'all' ? D.catalog().find(q => q.id === o.quiz).topics.map(t => t.id) : o.topic === 'week' ? weekOf().parashot : [o.topic]);
const title = o => `${D.QUIZZES[o.quiz]}: ${o.topic === 'all' ? 'הכול ביחד' : topicIds(o).map(id => D.topic(o.quiz, id).name).join(' ו')}`;

const later = g => ['end', 'host'].includes(g.opts.reveal);
const hidden = g => later(g) && (g.status === 'playing' || (g.status === 'finished' && g.opts.reveal === 'host' && !g.opened));

const plays = (g, p) => g.opts.hostPlays || p.pid !== g.host;
const active = g => g.players.filter(p => plays(g, p));
const teamIds = g => [...new Set(active(g).map(p => p.team))].sort();
// מצרף לקבוצה הקטנה ביותר את מי שעוד אין לו קבוצה
function balance(g) {
  if (g.opts.mode !== 'teams') return;
  for (const p of g.players) if (!(p.team < g.opts.teams)) p.team = null;
  for (const p of active(g)) {
    if (p.team != null) continue;
    const n = Array.from({ length: g.opts.teams }, (_, t) => active(g).filter(x => x.team === t).length);
    p.team = n.indexOf(Math.min(...n));
  }
}

async function create({ name, opts }) {
  const host = newPlayer(cleanName(name));
  delete host.hand;
  for (let i = 0; i < 8; i++) {
    const code = newCode();
    const g = { code, game: GAME, status: 'lobby', host: host.pid, players: [{ ...host, team: null }], opts: cleanOpts(opts), qs: '[]', used: [], i: 0, phase: '', picks: {}, teamScore: {}, version: 1, created_at: now(), updated_at: now() };
    balance(g);
    if (await store.createGame(code, g)) return { code, pid: host.pid, secret: host.secret };
  }
  throw userError('לא הצלחנו לפתוח שולחן, נסו שוב', 500);
}
const update = (code, fn) => store.updateGame(cleanCode(code), g => {
  if (g.game !== GAME) throw userError('זה שולחן של משחק אחר', 404);
  fn(g);
  return bump(g);
});
async function join(code, { name }) {
  const n = cleanName(name), p = { ...newPlayer(n), team: null };
  delete p.hand;
  await update(code, g => {
    if (g.status === 'playing') throw userError('החידון כבר התחיל. אפשר להצטרף כשהוא ייגמר');
    if (g.players.length >= MAX) throw userError(`השולחן מלא (עד ${MAX} טלפונים). אפשר לשחק כמה אנשים מטלפון אחד`);
    if (g.players.some(x => x.name === n)) throw userError('השם הזה כבר תפוס. בחרו שם אחר');
    g.players.push({ ...p }); balance(g);
  });
  return { pid: p.pid, secret: p.secret };
}

// התשובה של קבוצה: כל מי שענה בה בחר באותה תשובה. all: דורשים שכולם ענו
function teamPick(g, t, all) {
  const ps = active(g).filter(p => p.team === t), ks = ps.map(p => g.picks[p.pid]?.k).filter(k => k != null);
  return ks.length && (!all || ks.length === ps.length) && ks.every(k => k === ks[0]) ? ks[0] : null;
}
const everyoneIn = g => (g.opts.mode === 'teams' ? teamIds(g).every(t => teamPick(g, t, true) != null) : active(g).every(p => g.picks[p.pid]));
function reveal(g) {
  const q = JSON.parse(g.qs)[g.i];
  g.phase = 'show'; g.shownAt = Date.now(); g.gains = {};
  (g.hist ||= []).push({ picks: Object.fromEntries(Object.entries(g.picks).map(([pid, x]) => [pid, x.k])), teams: g.opts.mode === 'teams' ? Object.fromEntries(teamIds(g).map(t => [t, teamPick(g, t, false)])) : {} });
  if (g.opts.mode === 'teams') {
    for (const t of teamIds(g)) { const ok = teamPick(g, t, false) === q.ok; g.gains[t] = ok ? 100 : 0; g.teamScore[t] = (g.teamScore[t] || 0) + g.gains[t]; }
    return;
  }
  for (const p of active(g)) {
    const a = g.picks[p.pid];
    const left = a ? Math.max(0, Math.min(1, (g.deadlineAt - a.at) / (g.opts.secs * 1000))) : 0;
    g.gains[p.pid] = a && a.k === q.ok ? 100 + Math.round(50 * left) : 0; // בונוס מהירות עד 50
    p.score += g.gains[p.pid];
  }
}
function ask(g, i) { g.i = i; g.phase = 'ask'; g.picks = {}; g.gains = {}; g.deadlineAt = Date.now() + g.opts.secs * 1000; }
const expired = g => g.status === 'playing' && g.phase === 'ask' && Date.now() > g.deadlineAt + GRACE;

const ACTIONS = {
  opts(g, p, b) {
    hostOnly(g, p); if (g.status !== 'lobby') throw userError('אפשר לשנות הגדרות רק לפני שמתחילים');
    g.opts = cleanOpts(b.opts); balance(g);
  },
  team(g, p, b) {
    const t = Number(b.team);
    if (g.status !== 'lobby' || g.opts.mode !== 'teams') throw userError('עכשיו אי אפשר להחליף קבוצה');
    if (!Number.isInteger(t) || t < 0 || t >= g.opts.teams) throw userError('אין קבוצה כזאת');
    p.team = t;
  },
  kick(g, p, b) {
    hostOnly(g, p); if (g.status === 'playing') throw userError('אי אפשר להוציא באמצע חידון');
    if (b.pid === g.host) throw userError('מי שפתח את השולחן לא יכול לצאת ממנו');
    g.players = g.players.filter(x => x.pid !== b.pid);
  },
  start(g, p) {
    hostOnly(g, p); if (g.status !== 'lobby') throw userError('החידון כבר התחיל');
    balance(g);
    if (g.players.length < 2) throw userError('צריך לפחות עוד טלפון אחד כדי להתחיל');
    if (g.opts.mode === 'teams' && teamIds(g).length < 2) throw userError('צריך שחקנים בשתי קבוצות לפחות');
    const all = D.questions(g.opts.quiz, topicIds(g.opts)).filter(q => g.opts.level === 'mix' || q.hard === (g.opts.level === 'hard'));
    const seen = new Set(g.used), order = D.shuffle(all), qs = [...order.filter(q => !seen.has(q.key)), ...order.filter(q => seen.has(q.key))].slice(0, g.opts.count).map(q => D.prepare(q));
    if (!qs.length) throw userError('אין שאלות בבחירה הזאת');
    g.used = [...g.used, ...qs.map(q => q.key)].slice(-200);
    g.qs = JSON.stringify(qs); g.title = title(g.opts); g.status = 'playing'; g.teamScore = {}; g.hist = []; g.opened = false;
    g.players.forEach(x => { x.score = 0; });
    ask(g, 0);
  },
  pick(g, p, b, at) {
    if (g.status !== 'playing' || g.phase !== 'ask' || Number(b.i) !== g.i || at > g.deadlineAt + GRACE) throw userError('השאלה הזאת כבר נסגרה');
    if (!plays(g, p)) throw userError('במשחק הזה אתם רק מנחים');
    const k = Number(b.k);
    if (!Number.isInteger(k) || k < 0 || k >= JSON.parse(g.qs)[g.i].options.length) throw userError('אין תשובה כזאת');
    if (g.opts.mode === 'solo' && g.picks[p.pid]) throw userError('כבר עניתם על השאלה');
    g.picks[p.pid] = { k, at };
    if (everyoneIn(g)) reveal(g);
  },
  next(g, p, b) {
    if (g.status !== 'playing' || g.phase !== 'show' || Number(b.i) !== g.i) return; // לחיצה כפולה
    if (p.pid !== g.host && Date.now() - g.shownAt < HOST_ONLY) throw userError('מי שפתח את השולחן ממשיך לשאלה הבאה');
    if (g.i + 1 < JSON.parse(g.qs).length) ask(g, g.i + 1); else g.status = 'finished';
  },
  open(g, p) {
    hostOnly(g, p); if (g.status !== 'finished' || g.opts.reveal !== 'host') throw userError('אפשר לחשוף את התשובות רק בסוף החידון');
    g.opened = true;
  },
  lobby(g, p) { hostOnly(g, p); if (hidden(g)) throw userError('קודם חושפים את התשובות'); if (g.status === 'finished') { g.status = 'lobby'; g.phase = ''; balance(g); } },
};
const hostOnly = (g, p) => { if (p.pid !== g.host) throw userError('רק מי שפתח את השולחן יכול לעשות את זה'); };
const act = async (code, auth, action, body) => {
  if (!Object.hasOwn(ACTIONS, action)) throw userError('פעולה לא מוכרת', 404);
  const at = Date.now(); // הזמן נמדד בקבלת הבקשה, כדי שעומס לא יפגע בבונוס
  return update(code, g => { const p = me(g, auth.pid, auth.secret); if (expired(g) && action !== 'pick') reveal(g); ACTIONS[action](g, p, body || {}, at); });
};

async function view(code, auth, since) {
  code = cleanCode(code);
  let g = await store.getGame(code);
  if (!g || g.game !== GAME) throw userError('לא מצאנו חידון עם הקוד הזה', 404);
  const p = me(g, auth.pid, auth.secret);
  if (expired(g)) g = await store.updateGame(code, x => { if (expired(x)) { reveal(x); bump(x); } return x; });
  if (since && Number(since) === g.version) return { same: true, version: g.version, now: Date.now() };
  const mine = g.players.find(x => x.pid === p.pid), teams = g.opts.mode === 'teams', show = g.phase === 'show', playing = g.status === 'playing';
  const qs = JSON.parse(g.qs), q = qs[g.i], hide = hidden(g);
  const v = {
    code, status: g.status, version: g.version, now: Date.now(), opts: g.opts, title: title(g.opts), max: MAX, i: g.i, n: qs.length, phase: g.phase, hidden: hide,
    me: { pid: mine.pid, isHost: mine.pid === g.host, plays: plays(g, mine), team: mine.team },
    players: g.players.map(x => ({ pid: x.pid, name: x.name, team: teams ? x.team : null, score: hide ? null : x.score, host: x.pid === g.host, plays: plays(g, x), done: playing && !!g.picks[x.pid] })),
    teams: teams ? Array.from({ length: g.opts.teams }, (_, t) => ({ id: t, name: TEAMS[t], score: hide ? null : g.teamScore[t] || 0, agreed: playing && teamPick(g, t, true) != null })) : null,
  };
  if (g.status === 'finished' && later(g) && !hide) {
    v.review = qs.map((x, i) => {
      const h = g.hist?.[i], k = (!v.me.plays ? null : teams ? h?.teams[mine.team] : h?.picks[mine.pid]) ?? null;
      return { q: x.q, answer: x.options[x.ok], picked: k == null ? null : x.options[k], right: k === x.ok, explain: x.explain };
    });
  }
  if (!playing) return v;
  v.title = g.title; v.deadlineAt = g.deadlineAt; v.anyNextAt = show ? g.shownAt + HOST_ONLY : null;
  v.q = { ref: q.ref, verse: q.verse, q: q.q, options: q.options, ...(show && !hide ? { ok: q.ok, explain: q.explain } : {}) };
  // בזמן השאלה רואים רק את הבחירה שלי ושל הקבוצה שלי
  v.picks = Object.fromEntries(g.players.filter(x => g.picks[x.pid] && ((show && !hide) || x.pid === mine.pid || (teams && plays(g, mine) && x.team === mine.team))).map(x => [x.pid, g.picks[x.pid].k]));
  if (show) { if (!hide) v.gains = g.gains; if (teams) v.teamPicks = Object.fromEntries(teamIds(g).filter(t => !hide || (v.me.plays && t === mine.team)).map(t => [t, teamPick(g, t, false)])); }
  return v;
}
module.exports = { create, join, act, view, cleanCode, _: { cleanOpts, topicIds, title } };
