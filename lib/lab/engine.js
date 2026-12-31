// מנוע שולחנות למשחקי המעבדה: 2 עד 6 שחקנים, כל אחד מהטלפון שלו.
// השרת הוא הקובע: מחזיק את המצב המלא (כולל מידע חבוי), ומחזיר לכל שחקן רק את מה שמותר לו לראות.
// המצב של המשחק נשמר כמחרוזת JSON אחת (state), כי Firestore לא תומך במערכים מקוננים.
//
// משחק הוא מודול נקי בלי קלט/פלט:
//   { id, key, name, min, max, options?, init(n, opts, rng), act(state, idx, action, rng), view(state, idx),
//     tick?(state, now, rng) -> bool, finished(state) -> bool, winners(state) -> [idx] }
const crypto = require('crypto');
const store = require('../store');
const { cleanName, newPlayer, me, newCode, userError, now, bump, log } = require('../games').helpers;
const { rngOf } = require('./rng');

const MODS = {};
for (const f of ['cannon', 'tower', 'reactor', 'laser', 'rivers', 'molecule', 'storm', 'foodweb', 'genes', 'silk', 'empires', 'detective', 'sod', 'munach', 'bluff', 'mefanim', 'olim', 'paradox', 'zero', 'manor']) { const m = require('./' + f); MODS[m.key] = m; }
const mod = key => { const m = MODS[key]; if (!m) throw userError('משחק לא מוכר', 404); return m; };
const cleanCode = c => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
const AVATARS=['cartographer','explorer','scholar','archivist','inventor','naturalist','storyteller','detective'];
const avatarOf=(id,i)=>AVATARS.includes(id)?id:AVATARS[i%AVATARS.length];
const COLORS = ['#d9534f', '#2f7dc1', '#2f9e55', '#e0a100', '#8a4fc7', '#e0699a'];

const list = () => Object.values(MODS).map(m => ({ key: m.key, id: m.id, name: m.name, min: m.min, max: m.max, tagline: m.tagline || '', family: m.family || 'lab', options: m.options || [] }));

function cleanOpts(m, o) {
  const out = {};
  for (const op of m.options || []) {
    const v = o && o[op.id], ok = op.values.some(x => String(x.v) === String(v));
    out[op.id] = ok ? op.values.find(x => String(x.v) === String(v)).v : op.default;
  }
  return out;
}

// מנצחים: רשימה ריקה פירושה שאף שחקן לא ניצח (למשל כשהאורח של המחשב הוביל)
function winText(g, m, s) {
  const w = m.winners(s).map(i => g.players[i].name);
  return !w.length ? m.noWinner(s) : w.length > 1 ? `תיקו! ${w.join(' ו')}` : `🏆 ${w[0]} ניצח/ה!`;
}

async function create(key, { name, opts, avatar }) {
  const m = mod(key);
  const host = newPlayer(cleanName(name));
  host.color = COLORS[0];host.avatar=avatarOf(avatar,0);
  for (let i = 0; i < 8; i++) {
    const code = newCode();
    const g = {
      code, game: key, status: 'lobby', host: host.pid, players: [host], opts: cleanOpts(m, opts),
      state: '', version: 1, log: [], created_at: now(), updated_at: now(),
    };
    if (await store.createGame(code, g)) return { code, pid: host.pid, secret: host.secret };
  }
  throw userError('לא הצלחנו לפתוח שולחן, נסו שוב', 500);
}

const isLab = g => g && g.game && MODS[g.game];
const load = g => JSON.parse(g.state);
const save = (g, s) => { if (s.notes && s.notes.length) { s.notes.splice(0).forEach(t => log(g, t)); } g.state = JSON.stringify(s); };

async function join(code, { name, avatar }) {
  const n = cleanName(name);
  let created;
  await store.updateGame(cleanCode(code), g => {
    if (!isLab(g)) throw userError('זה שולחן של משחק אחר', 404);
    const m = mod(g.game);
    if (g.status !== 'lobby') throw userError('המשחק כבר התחיל. בקשו ממי שפתח את השולחן לפתוח משחק חדש');
    if (g.players.length >= m.max) throw userError(`השולחן מלא (עד ${m.max} שחקנים)`);
    if (g.players.some(p => p.name === n)) throw userError('השם הזה כבר תפוס בשולחן. בחרו שם אחר');
    created = newPlayer(n);
    created.color = COLORS[g.players.length % COLORS.length];created.avatar=avatarOf(avatar,g.players.length);
    g.players.push(created);
    log(g, `${n} הצטרף/ה לשולחן`);
    return bump(g);
  });
  return { pid: created.pid, secret: created.secret };
}

function begin(g) {
  const m = mod(g.game);
  const state = { seed: crypto.randomInt(1, 2 ** 31), rn: 0 };
  const previous=m.id==='manor'&&g.status==='finished'?load(g):null;
  const init = m.init(g.players.map(p => ({ name: p.name, color: p.color })), m.id==='manor'?{...g.opts,priorSpawns:previous?.spawnRooms,priorClues:previous?.tasks?Object.fromEntries(Object.entries(previous.tasks).map(([id,t])=>[id,t.spots])):undefined}:g.opts, rngOf(state));
  save(g, Object.assign(state, init));
  g.status = 'playing';
  log(g, 'המשחק התחיל!');
}

const mutate = (code, auth, fn) => store.updateGame(cleanCode(code), g => {
  if (!isLab(g)) throw userError('זה שולחן של משחק אחר', 404);
  const p = me(g, auth.pid, auth.secret);
  fn(g, p, g.players.findIndex(x => x.pid === p.pid));
  return bump(g);
});

const start = (code, auth, { opts } = {}) => mutate(code, auth, (g, p) => {
  const m = mod(g.game);
  if (p.pid !== g.host) throw userError('רק מי שפתח את השולחן יכול להתחיל');
  if (g.status === 'playing') throw userError('המשחק כבר רץ');
  if (g.players.length < m.min) throw userError(`צריך לפחות ${m.min} שחקנים`);
  if (opts) g.opts = cleanOpts(m, opts);
  begin(g);
});
const rematch = start;

const act = (code, auth, action) => mutate(code, auth, (g, p, idx) => {
  if (g.status !== 'playing') throw userError('המשחק לא פעיל כרגע');
  const m = mod(g.game), s = load(g), rng = rngOf(s);
  if (m.tick) m.tick(s, Date.now(), rng);
  m.act(s, idx, action && typeof action === 'object' ? action : {}, rng);
  if (m.tick) m.tick(s, Date.now(), rng);
  save(g, s);
  if (m.finished(s)) {
    g.status = 'finished';
    log(g, winText(g, m, s));
  }
});

// צפייה: מריצים tick (סגירת סיבוב שהזמן שלו עבר) ושומרים אם משהו השתנה
async function view(code, auth, since) {
  code = cleanCode(code);
  let g = await store.getGame(code);
  if (!g) throw userError('לא מצאנו שולחן עם הקוד הזה', 404);
  if (!isLab(g)) throw userError('זה שולחן של משחק אחר', 404);
  const m = mod(g.game);
  me(g, auth.pid, auth.secret);
  if (g.status === 'playing' && m.tick) {
    const s0 = load(g), d = m.deadline && m.deadline(s0);
    if (d && Date.now() >= d) {
      g = await store.updateGame(code, gg => {
        if (gg.status !== 'playing') return gg;
        const s = load(gg), rng = rngOf(s);
        if (!m.tick(s, Date.now(), rng)) return gg;
        save(gg, s);
        if (m.finished(s)) { gg.status = 'finished'; log(gg, winText(gg, m, s)); }
        return bump(gg);
      });
    }
  }
  const idx = g.players.findIndex(x => x.pid === auth.pid);
  if (since && Number(since) === g.version && !(g.status === 'playing' && m.deadline)) return { same: true, version: g.version };
  const s = g.state ? load(g) : null;
  return {
    code: g.code, game: g.game, id: m.id, name: m.name, status: g.status, version: g.version, opts: g.opts,
    min: m.min, max: m.max, options: m.options || [],
    me: { pid: auth.pid, idx, isHost: g.host === auth.pid },
    players: g.players.map((p, i) => ({ idx: i, name: p.name, color: p.color, avatar:avatarOf(p.avatar,i), isHost: p.pid === g.host })),
    log: g.log, now: Date.now(),
    data: s ? m.view(s, idx) : null,
  };
}

module.exports = { create, join, start, rematch, act, view, list, cleanCode, mod, MODS };
