// עולים לירושלים: מרוץ ידע על מפה תלת־ממדית של ארץ ישראל, 2–4 שחקנים, כל אחד מהטלפון שלו.
// בוחרים צומת שכן ועונים על שאלה כדי להתקדם. צומת תפוס חוסם: נחיתה על שחקן אחר פותחת
// דו־קרב שבו שני השחקנים עונים על אותה שאלה, הראשון שעונה נכון מנצח והמפסיד נדחק אחורה.
// בנק השאלות נמצא רק בשרת (olim-data.js); ה-view לעולם לא מסמן איזו תשובה נכונה לפני הכרעה.
const { NODES, EDGES, QUESTIONS, GOAL, STARTS } = require('./olim-data');

const userError = (msg, status = 400) => Object.assign(new Error(msg), { isUser: true, status });
const int = (rng, n) => Math.floor(rng() * n);
function shuffle(rng, arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = int(rng, i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

const TURN_MS = 90000;   // בחירת צומת + מענה על שאלה
const DUEL_MS = 60000;   // דו־קרב בצומת תפוס
const HINT_COST = 5;
const DUEL_BONUS = 15;

const nodeById = {};
const adj = {};
for (const [id, name, x, z, type] of NODES) { nodeById[id] = { id, name, x, z, type }; adj[id] = []; }
for (const e of EDGES) {
  adj[e[0]].push({ to: e[1], shortcut: e[2] === 's' });
  adj[e[1]].push({ to: e[0], shortcut: e[2] === 's' });
}
// מרחק בצמתים מכל צומת לירושלים
const dist = { [GOAL]: 0 };
for (let q = [GOAL]; q.length;) {
  const cur = q.shift();
  for (const e of adj[cur]) if (dist[e.to] === undefined) { dist[e.to] = dist[cur] + 1; q.push(e.to); }
}
const nameOf = id => nodeById[id].name;
const note = (s, t) => { (s.notes = s.notes || []).push(t); };
const occupantAt = (s, nodeId, except) => {
  const i = s.pos.findIndex((p, k) => p === nodeId && k !== except);
  return i < 0 ? null : i;
};

function pickQuestion(s, level, rng) {
  let pool = QUESTIONS.map((q, i) => i).filter(i => QUESTIONS[i][0] === level && !s.used.includes(i));
  if (!pool.length) {
    s.used = s.used.filter(i => QUESTIONS[i][0] !== level);
    pool = QUESTIONS.map((q, i) => i).filter(i => QUESTIONS[i][0] === level);
  }
  const qi = pool[int(rng, pool.length)];
  s.used.push(qi);
  const q = QUESTIONS[qi];
  return { qi, level, cat: q[1], text: q[2], correct: q[3], answers: shuffle(rng, [q[3], q[4], q[5], q[6]]) };
}

function init(players, opts, rng) {
  const n = players.length;
  return {
    names: players.map(p => p.name),
    pos: players.map((_, i) => STARTS[i]),
    stars: players.map(() => 0),
    streak: players.map(() => 0),
    turn: 0,
    phase: 'choose', // choose | question | duel | over
    pending: null,   // {from,to,shortcut,level,cat,text,answers,correct,hidden,hintUsed}
    duel: null,      // {attacker,defender,node,from,level,cat,text,answers,correct,wrong:[],hidden:{},hintUsed:{}}
    used: [],
    winner: null,
    over: false,
    last: null,
    deadlineAt: Date.now() + TURN_MS,
    notes: players.map((p, i) => `🏔️ ${p.name} יוצא/ת מ${nameOf(STARTS[i])}`),
    n,
  };
}

function endTurn(s, fromIdx) {
  s.pending = null;
  s.duel = null;
  s.phase = 'choose';
  s.turn = (fromIdx + 1) % s.names.length;
  s.deadlineAt = Date.now() + TURN_MS;
}

// לאן נדחק המפסיד בדו־קרב: צומת שכן רחוק יותר מירושלים, מעדיף פנוי, לעולם לא ירושלים
function retreatNode(s, loserIdx) {
  const options = adj[s.pos[loserIdx]].map(e => e.to)
    .filter(id => id !== GOAL)
    .sort((a, b) => dist[b] - dist[a]);
  const free = options.filter(id => occupantAt(s, id, loserIdx) === null);
  return (free.length ? free : options)[0];
}

function startDuel(s, attacker, defender, from, rng) {
  const node = s.pos[attacker];
  const q = pickQuestion(s, dist[node] <= 2 ? 3 : 2, rng);
  s.phase = 'duel';
  s.pending = null;
  s.duel = {
    attacker, defender, node, from,
    level: q.level, cat: q.cat, text: q.text, answers: q.answers, correct: q.correct,
    wrong: s.names.map(() => false),   // מי כבר טעה בדו־קרב הזה
    hidden: {},                        // idx -> [תשובות שהרמז הסתיר לו]
    hintUsed: {},
  };
  s.deadlineAt = Date.now() + DUEL_MS;
  s.last = { kind: 'duel-start', attacker, defender, node };
  note(s, `⚔️ מפגש ב${nameOf(node)}! ${s.names[attacker]} נחת/ה על ${s.names[defender]} — דו־קרב, אין מעבר חופשי`);
}

function resolveDuel(s, winnerIdx, reason) {
  const d = s.duel;
  const loserIdx = winnerIdx === d.attacker ? d.defender : d.attacker;
  s.stars[winnerIdx] += DUEL_BONUS;
  // תוקף שהפסיד חוזר לצומת שממנו בא; מגן שהפסיד נדחק לצומת שכן רחוק יותר
  const target = loserIdx === d.attacker ? d.from : retreatNode(s, loserIdx);
  s.pos[loserIdx] = target;
  s.last = { kind: 'duel-end', winner: winnerIdx, loser: loserIdx, node: d.node, loserTo: target, correct: d.correct, reason };
  note(s, `⚔️ ${s.names[winnerIdx]} ניצח/ה במפגש ב${nameOf(d.node)} (+${DUEL_BONUS}⭐), ${s.names[loserIdx]} נדחק/ה ל${nameOf(target)}`);
  endTurn(s, d.attacker);
}

function duelBothWrong(s) {
  const d = s.duel;
  s.pos[d.attacker] = d.from;
  s.last = { kind: 'duel-end', winner: null, loser: d.attacker, node: d.node, loserTo: d.from, correct: d.correct, reason: 'both-wrong' };
  note(s, `⚔️ שניהם טעו במפגש ב${nameOf(d.node)} — ${s.names[d.attacker]} חוזר/ת ל${nameOf(d.from)}, הצומת נשאר של ${s.names[d.defender]}`);
  endTurn(s, d.attacker);
}

function useHint(s, idx, holder) {
  if (s.stars[idx] < HINT_COST) throw userError(`רמז עולה ${HINT_COST} כוכבים ואין לכם מספיק`);
  const hidden = holder.hidden[idx] || (holder.hidden[idx] = []);
  if (holder.hintUsed[idx]) throw userError('כבר השתמשתם ברמז בשאלה הזו');
  s.stars[idx] -= HINT_COST;
  holder.hintUsed[idx] = true;
  // מסתירים שתי תשובות שגויות, בלי לחשוף איזו נכונה
  const wrong = holder.answers.filter(t => t !== holder.correct && !hidden.includes(t));
  hidden.push(...wrong.slice(0, 2));
}

function act(s, idx, a, rng) {
  if (s.over) throw userError('המשחק נגמר');

  if (s.phase === 'choose') {
    if (idx !== s.turn) throw userError('לא התור שלכם');
    if (a.type !== 'move') throw userError('בחרו צומת שכן כדי להתקדם');
    const edge = adj[s.pos[idx]].find(e => e.to === a.to);
    if (!edge) throw userError('אפשר לעבור רק לצומת שכן');
    const level = edge.shortcut ? 3 : (dist[edge.to] <= 2 ? 2 : (rng() < 0.6 ? 1 : 2));
    const q = pickQuestion(s, level, rng);
    s.phase = 'question';
    s.pending = {
      from: s.pos[idx], to: edge.to, shortcut: edge.shortcut,
      level: q.level, cat: q.cat, text: q.text, answers: q.answers, correct: q.correct,
      hidden: {}, hintUsed: {},
    };
    s.deadlineAt = Date.now() + TURN_MS;
    return;
  }

  if (s.phase === 'question') {
    if (idx !== s.turn) throw userError('לא התור שלכם');
    const p = s.pending;
    if (a.type === 'hint') { useHint(s, idx, p); return; }
    if (a.type !== 'answer') throw userError('ענו על השאלה');
    if (!p.answers.includes(a.text) || (p.hidden[idx] || []).includes(a.text)) throw userError('בחרו אחת מהתשובות');
    if (a.text !== p.correct) {
      s.streak[idx] = 0;
      s.last = { kind: 'answer', by: idx, ok: false, to: p.to, correct: p.correct };
      note(s, `❌ ${s.names[idx]} טעה/תה ונשאר/ה ב${nameOf(p.from)}`);
      endTurn(s, idx);
      return;
    }
    s.streak[idx] += 1;
    const gained = (p.shortcut ? 20 : 10) + (s.streak[idx] > 1 ? (s.streak[idx] - 1) * 2 : 0);
    s.stars[idx] += gained;
    s.pos[idx] = p.to;
    s.last = { kind: 'answer', by: idx, ok: true, to: p.to, gained, correct: p.correct };
    if (p.to === GOAL) {
      s.over = true;
      s.winner = idx;
      s.phase = 'over';
      s.pending = null;
      note(s, `🏆 ${s.names[idx]} הגיע/ה לירושלים עם ${s.stars[idx]} כוכבים!`);
      return;
    }
    note(s, `✅ ${s.names[idx]} הגיע/ה ל${nameOf(p.to)} (+${gained}⭐)`);
    const occupant = occupantAt(s, p.to, idx);
    if (occupant !== null) { startDuel(s, idx, occupant, p.from, rng); return; }
    endTurn(s, idx);
    return;
  }

  if (s.phase === 'duel') {
    const d = s.duel;
    if (idx !== d.attacker && idx !== d.defender) throw userError('הדו־קרב הוא בין שני השחקנים שבצומת');
    if (d.wrong[idx]) throw userError('כבר טעיתם בדו־קרב הזה, מחכים ליריב');
    if (a.type === 'hint') { useHint(s, idx, d); return; }
    if (a.type !== 'answer') throw userError('ענו על שאלת הדו־קרב');
    if (!d.answers.includes(a.text) || (d.hidden[idx] || []).includes(a.text)) throw userError('בחרו אחת מהתשובות');
    if (a.text === d.correct) { resolveDuel(s, idx, 'answered'); return; }
    d.wrong[idx] = true;
    note(s, `⚔️ ${s.names[idx]} טעה/תה בדו־קרב ב${nameOf(d.node)}`);
    if (d.wrong[d.attacker] && d.wrong[d.defender]) duelBothWrong(s);
    return;
  }

  throw userError('פעולה לא מוכרת');
}

function tick(s, now) {
  if (s.over || now < s.deadlineAt) return false;
  if (s.phase === 'duel') {
    const d = s.duel;
    s.pos[d.attacker] = d.from;
    s.last = { kind: 'duel-end', winner: null, loser: d.attacker, node: d.node, loserTo: d.from, correct: d.correct, reason: 'timeout' };
    note(s, `⏱ נגמר הזמן לדו־קרב ב${nameOf(d.node)} — ${s.names[d.attacker]} חוזר/ת ל${nameOf(d.from)}`);
    endTurn(s, d.attacker);
    s.deadlineAt = now + TURN_MS;
    return true;
  }
  // בחירה או תשובה שפג זמנן: התור עובר
  const who = s.turn;
  s.streak[who] = 0;
  s.last = { kind: 'timeout', by: who };
  note(s, `⏱ ${s.names[who]} איחר/ה, התור עובר`);
  endTurn(s, who);
  s.deadlineAt = now + TURN_MS;
  return true;
}

function legalMoves(s, idx) {
  return adj[s.pos[idx]]
    .map(e => ({
      to: e.to,
      name: nameOf(e.to),
      shortcut: e.shortcut,
      dist: dist[e.to],
      occupant: occupantAt(s, e.to, idx),
    }))
    .sort((a, b) => a.dist - b.dist);
}

function view(s, idx) {
  const v = {
    names: s.names,
    pos: s.pos,
    posNames: s.pos.map(nameOf),
    distLeft: s.pos.map(p => dist[p]),
    stars: s.stars,
    streak: s.streak,
    turn: s.turn,
    phase: s.phase,
    over: s.over,
    winner: s.winner,
    deadlineAt: s.deadlineAt,
    last: s.last,
    goal: GOAL,
    legal: s.phase === 'choose' && idx === s.turn && !s.over ? legalMoves(s, idx) : [],
    question: null,
    duel: null,
  };
  if (s.phase === 'question' && s.pending) {
    // רק העונה רואה את השאלה; השאר רואים רק מי עונה ולאן הוא מנסה להגיע
    v.question = idx === s.turn
      ? {
          cat: s.pending.cat, text: s.pending.text, answers: s.pending.answers,
          hidden: s.pending.hidden[idx] || [], hintUsed: !!s.pending.hintUsed[idx],
          to: s.pending.to, toName: nameOf(s.pending.to), shortcut: s.pending.shortcut,
        }
      : { answering: s.turn, to: s.pending.to, toName: nameOf(s.pending.to), shortcut: s.pending.shortcut };
  }
  if (s.phase === 'duel' && s.duel) {
    const d = s.duel;
    const inDuel = idx === d.attacker || idx === d.defender;
    v.duel = {
      attacker: d.attacker, defender: d.defender, node: d.node, nodeName: nameOf(d.node),
      wrong: { attacker: d.wrong[d.attacker], defender: d.wrong[d.defender] },
      // רק שני המתמודדים רואים את שאלת הדו־קרב, ובלי סימון התשובה הנכונה
      question: inDuel
        ? {
            cat: d.cat, text: d.text, answers: d.answers,
            hidden: d.hidden[idx] || [], hintUsed: !!d.hintUsed[idx],
            iWrong: d.wrong[idx],
          }
        : null,
    };
  }
  return v;
}

const finished = s => s.over;
const winners = s => (s.winner == null ? [] : [s.winner]);
const noWinner = () => 'המשחק נגמר בלי מנצח';

module.exports = {
  id: 'olim', key: 'lab-olim', name: 'עולים לירושלים', family: 'main', min: 2, max: 4,
  tagline: 'מרוץ ידע על מפה תלת־ממדית של ארץ ישראל: 63 צמתים, 111 שאלות, קיצורי דרך אדומים — וצומת תפוס חוסם את הדרך עד שמנצחים בדו־קרב. הראשון לירושלים מנצח.',
  options: [],
  init, act, view, tick, deadline: s => (s.over ? null : s.deadlineAt), finished, winners, noWinner,
  _: { dist, adj, nodeById, legalMoves, retreatNode, TURN_MS, DUEL_MS },
};
