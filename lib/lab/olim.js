// עולים לירושלים: מרוץ ידע על מפה תלת־ממדית של ארץ ישראל, 2–4 שחקנים, כל אחד מהטלפון שלו.
// בוחרים צומת שכן ועונים על שאלה כדי להתקדם. כולם עונים על כל שאלה: מי שלא בתור
// וענה נכון מקבל כוכבים, והראשון מביניהם גם אסימון חסימה. אפשר "להעז": שאלה קשה
// יותר תמורת צעד נוסף, וטעות עולה כוכבים. צומת תפוס או חסום באסימון חוסם את הדרך:
// כניסה אליו פותחת דו־קרב שבו שני הצדדים עונים על אותה שאלה, הראשון שעונה נכון
// מנצח והמפסיד נדחק אחורה (או שהחסימה מוסרת).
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
const SIDE_BONUS = 5;    // תשובה נכונה של מי שלא בתור
const BRAVE_COST = 5;    // טעות במצב "מעז"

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

// תאימות לחדרים שנפתחו בגרסה קודמת: משלימים שדות חדשים בברירות מחדל
function ensure(s) {
  if (!s.tokens) s.tokens = s.names.map(() => false);
  if (!s.blocks) s.blocks = [];
  for (const holder of [s.pending, s.duel]) {
    if (!holder) continue;
    if (!holder.side) holder.side = {};
    if (holder.sideFirst === undefined) holder.sideFirst = null;
    if (!holder.hidden) holder.hidden = {};
    if (!holder.hintUsed) holder.hintUsed = {};
  }
  if (s.duel && !s.duel.kind) s.duel.kind = 'occupant';
  return s;
}
const blockAt = (s, nodeId) => (s.blocks || []).find(b => b.node === nodeId) || null;

// תגמול למי שענה נכון מהצד. מוחל רק בהכרעה, כדי שהכוכבים לא ידליפו מי צדק לפני כן.
function applySideRewards(s, holder) {
  if (!holder || !holder.side) return;
  const rewarded = [];
  for (const [k, ok] of Object.entries(holder.side)) {
    if (!ok) continue;
    const i = Number(k);
    s.stars[i] += SIDE_BONUS;
    rewarded.push(s.names[i]);
  }
  let tokenNote = '';
  if (holder.sideFirst != null && !s.tokens[holder.sideFirst]) {
    s.tokens[holder.sideFirst] = true;
    tokenNote = ` 🧱 ${s.names[holder.sideFirst]} קיבל/ה אסימון חסימה!`;
  }
  if (rewarded.length) note(s, `👏 מהצד ענו נכון: ${rewarded.join(', ')} (+${SIDE_BONUS}⭐ כל אחד).${tokenNote}`);
  else if (tokenNote) note(s, tokenNote.trim());
}

// תשובת צד של שחקן שאינו הפעיל/מתמודד: פעם אחת, בלי להשפיע על ההכרעה
function sideAnswer(s, idx, holder, text) {
  if (holder.side[idx] !== undefined) throw userError('כבר עניתם על השאלה הזו');
  if (!holder.answers.includes(text) || (holder.hidden[idx] || []).includes(text)) throw userError('בחרו אחת מהתשובות');
  holder.side[idx] = text === holder.correct;
  if (holder.side[idx] && holder.sideFirst == null) holder.sideFirst = idx;
}

function init(players, opts, rng) {
  const n = players.length;
  return {
    names: players.map(p => p.name),
    pos: players.map((_, i) => STARTS[i]),
    stars: players.map(() => 0),
    streak: players.map(() => 0),
    tokens: players.map(() => false), // אסימון חסימה אחד לכל היותר
    blocks: [],                       // [{node, owner}] חסימות פעילות על הלוח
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
  // חסימה פגה בתחילת התור הבא של בעליה
  const before = s.blocks.length;
  s.blocks = s.blocks.filter(b => b.owner !== s.turn);
  if (s.blocks.length < before) note(s, `🧱 החסימה של ${s.names[s.turn]} פגה`);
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

function startDuel(s, attacker, defender, from, rng, kind = 'occupant') {
  const node = s.pos[attacker];
  const q = pickQuestion(s, dist[node] <= 2 ? 3 : 2, rng);
  s.phase = 'duel';
  s.pending = null;
  s.duel = {
    attacker, defender, node, from, kind,
    side: {}, sideFirst: null,
    level: q.level, cat: q.cat, text: q.text, answers: q.answers, correct: q.correct,
    wrong: s.names.map(() => false),   // מי כבר טעה בדו־קרב הזה
    hidden: {},                        // idx -> [תשובות שהרמז הסתיר לו]
    hintUsed: {},
  };
  s.deadlineAt = Date.now() + DUEL_MS;
  s.last = { kind: 'duel-start', attacker, defender, node };
  note(s, kind === 'block'
    ? `🧱⚔️ ${s.names[attacker]} נכנס/ה לצומת החסום ${nameOf(node)} של ${s.names[defender]} — דו־קרב על החסימה!`
    : `⚔️ מפגש ב${nameOf(node)}! ${s.names[attacker]} נחת/ה על ${s.names[defender]} — דו־קרב, אין מעבר חופשי`);
}

function resolveDuel(s, winnerIdx, reason) {
  const d = s.duel;
  const loserIdx = winnerIdx === d.attacker ? d.defender : d.attacker;
  s.stars[winnerIdx] += DUEL_BONUS;
  applySideRewards(s, d);
  if (d.kind === 'block') {
    // דו־קרב על חסימה: תוקף מנצח מסיר אותה ונכנס; מפסיד חוזר למקור והחסימה נשארת.
    // בעל החסימה עצמו לא זז ממקומו.
    if (winnerIdx === d.attacker) s.blocks = s.blocks.filter(b => b.node !== d.node);
    else s.pos[d.attacker] = d.from;
    s.last = { kind: 'duel-end', winner: winnerIdx, loser: loserIdx, node: d.node, loserTo: s.pos[d.attacker], correct: d.correct, reason, block: true };
    note(s, winnerIdx === d.attacker
      ? `⚔️ ${s.names[winnerIdx]} פרץ/ה את החסימה ב${nameOf(d.node)} (+${DUEL_BONUS}⭐)`
      : `🧱 ${s.names[winnerIdx]} שמר/ה על החסימה ב${nameOf(d.node)} (+${DUEL_BONUS}⭐), ${s.names[d.attacker]} חוזר/ת ל${nameOf(d.from)}`);
    endTurn(s, d.attacker);
    return;
  }
  // תוקף שהפסיד חוזר לצומת שממנו בא; מגן שהפסיד נדחק לצומת שכן רחוק יותר
  const target = loserIdx === d.attacker ? d.from : retreatNode(s, loserIdx);
  s.pos[loserIdx] = target;
  s.last = { kind: 'duel-end', winner: winnerIdx, loser: loserIdx, node: d.node, loserTo: target, correct: d.correct, reason };
  note(s, `⚔️ ${s.names[winnerIdx]} ניצח/ה במפגש ב${nameOf(d.node)} (+${DUEL_BONUS}⭐), ${s.names[loserIdx]} נדחק/ה ל${nameOf(target)}`);
  endTurn(s, d.attacker);
}

function duelBothWrong(s) {
  const d = s.duel;
  applySideRewards(s, d);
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
  ensure(s);
  if (s.over) throw userError('המשחק נגמר');

  if (s.phase === 'choose') {
    if (idx !== s.turn) throw userError('לא התור שלכם');
    if (a.type === 'block') {
      // הנחת חסימה לא צורכת את התור; אחריה ממשיכים לבחור מהלך
      if (!s.tokens[idx]) throw userError('אין לכם אסימון חסימה');
      if (s.blocks.some(b => b.owner === idx)) throw userError('כבר יש לכם חסימה פעילה על הלוח');
      const edge = adj[s.pos[idx]].find(e => e.to === a.to);
      if (!edge) throw userError('אפשר לחסום רק צומת שכן');
      if (a.to === GOAL || dist[a.to] <= 1) throw userError('אי אפשר לחסום את ירושלים או את הדרכים האחרונות אליה');
      if (occupantAt(s, a.to, -1) !== null) throw userError('אי אפשר לחסום צומת ששחקן עומד בו');
      if (blockAt(s, a.to)) throw userError('הצומת הזה כבר חסום');
      s.tokens[idx] = false;
      s.blocks.push({ node: a.to, owner: idx });
      s.last = { kind: 'block-placed', by: idx, node: a.to };
      note(s, `🧱 ${s.names[idx]} חסם/ה את ${nameOf(a.to)}! מי שייכנס לשם יצטרך לנצח אותו/ה בדו־קרב`);
      return;
    }
    if (a.type !== 'move') throw userError('בחרו צומת שכן כדי להתקדם');
    const edge = adj[s.pos[idx]].find(e => e.to === a.to);
    if (!edge) throw userError('אפשר לעבור רק לצומת שכן');
    const brave = !!a.brave;
    const baseLevel = edge.shortcut ? 3 : (dist[edge.to] <= 2 ? 2 : (rng() < 0.6 ? 1 : 2));
    // מעז: שאלה בדרגה אחת קשה יותר (עד 3), תמורת צעד נוסף אם עונים נכון
    const level = brave ? Math.min(3, baseLevel + 1) : baseLevel;
    const q = pickQuestion(s, level, rng);
    s.phase = 'question';
    s.pending = {
      from: s.pos[idx], to: edge.to, shortcut: edge.shortcut, brave,
      level: q.level, cat: q.cat, text: q.text, answers: q.answers, correct: q.correct,
      hidden: {}, hintUsed: {}, side: {}, sideFirst: null,
    };
    s.deadlineAt = Date.now() + TURN_MS;
    return;
  }

  if (s.phase === 'question') {
    const p = s.pending;
    if (a.type === 'hint') {
      if (idx !== s.turn && p.side[idx] !== undefined) throw userError('כבר עניתם על השאלה הזו');
      useHint(s, idx, p);
      return;
    }
    if (a.type !== 'answer') throw userError('ענו על השאלה');
    // כולם עונים: מי שלא בתור עונה מהצד, בלי להשפיע על המעבר
    if (idx !== s.turn) { sideAnswer(s, idx, p, a.text); return; }
    if (!p.answers.includes(a.text) || (p.hidden[idx] || []).includes(a.text)) throw userError('בחרו אחת מהתשובות');
    applySideRewards(s, p);
    if (a.text !== p.correct) {
      s.streak[idx] = 0;
      const lost = p.brave ? Math.min(BRAVE_COST, s.stars[idx]) : 0;
      s.stars[idx] -= lost;
      s.last = { kind: 'answer', by: idx, ok: false, to: p.to, correct: p.correct, brave: p.brave, lost };
      note(s, p.brave
        ? `❌ ${s.names[idx]} העז/ה וטעה/תה — נשאר/ה ב${nameOf(p.from)} ומפסיד/ה ${lost}⭐`
        : `❌ ${s.names[idx]} טעה/תה ונשאר/ה ב${nameOf(p.from)}`);
      endTurn(s, idx);
      return;
    }
    s.streak[idx] += 1;
    const gained = (p.shortcut ? 20 : 10) + (s.streak[idx] > 1 ? (s.streak[idx] - 1) * 2 : 0);
    s.stars[idx] += gained;
    s.pos[idx] = p.to;
    s.last = { kind: 'answer', by: idx, ok: true, to: p.to, gained, correct: p.correct, brave: p.brave };
    const winGame = () => {
      s.over = true;
      s.winner = idx;
      s.phase = 'over';
      s.pending = null;
      note(s, `🏆 ${s.names[idx]} הגיע/ה לירושלים עם ${s.stars[idx]} כוכבים!`);
    };
    if (p.to === GOAL) { winGame(); return; }
    note(s, `✅ ${s.names[idx]} הגיע/ה ל${nameOf(p.to)} (+${gained}⭐)`);
    // צומת תפוס או חסום עוצר גם את מי שהעז: קודם דו־קרב, בלי צעד נוסף
    const occupant = occupantAt(s, p.to, idx);
    if (occupant !== null) { startDuel(s, idx, occupant, p.from, rng); return; }
    const block = blockAt(s, p.to);
    if (block && block.owner !== idx) { startDuel(s, idx, block.owner, p.from, rng, 'block'); return; }
    if (p.brave) {
      // צעד נוסף אוטומטי לכיוון ירושלים: שכן עם מרחק מינימלי, שוויון נשבר ב-rng
      const options = adj[p.to].map(e => e.to);
      const minDist = Math.min(...options.map(id => dist[id]));
      const best = options.filter(id => dist[id] === minDist);
      const extra = best[int(rng, best.length)];
      s.pos[idx] = extra;
      s.last = { ...s.last, to: extra, extraFrom: p.to };
      note(s, `🔥 ${s.names[idx]} העז/ה והצליח/ה — צעד נוסף ל${nameOf(extra)}!`);
      if (extra === GOAL) { winGame(); return; }
      const occ2 = occupantAt(s, extra, idx);
      if (occ2 !== null) { startDuel(s, idx, occ2, p.to, rng); return; }
      const block2 = blockAt(s, extra);
      if (block2 && block2.owner !== idx) { startDuel(s, idx, block2.owner, p.to, rng, 'block'); return; }
    }
    endTurn(s, idx);
    return;
  }

  if (s.phase === 'duel') {
    const d = s.duel;
    const inDuel = idx === d.attacker || idx === d.defender;
    if (!inDuel) {
      // צופים עונים מהצד לאותו תגמול, בלי להשפיע על ההכרעה
      if (a.type === 'hint') {
        if (d.side[idx] !== undefined) throw userError('כבר עניתם על השאלה הזו');
        useHint(s, idx, d);
        return;
      }
      if (a.type !== 'answer') throw userError('ענו על שאלת הדו־קרב');
      sideAnswer(s, idx, d, a.text);
      return;
    }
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
  ensure(s);
  if (s.over || now < s.deadlineAt) return false;
  if (s.phase === 'duel') {
    const d = s.duel;
    applySideRewards(s, d);
    s.pos[d.attacker] = d.from;
    s.last = { kind: 'duel-end', winner: null, loser: d.attacker, node: d.node, loserTo: d.from, correct: d.correct, reason: 'timeout' };
    note(s, `⏱ נגמר הזמן לדו־קרב ב${nameOf(d.node)} — ${s.names[d.attacker]} חוזר/ת ל${nameOf(d.from)}`);
    endTurn(s, d.attacker);
    s.deadlineAt = now + TURN_MS;
    return true;
  }
  // בחירה או תשובה שפג זמנן: התור עובר (תשובות צד נכונות עדיין מתוגמלות)
  if (s.phase === 'question') applySideRewards(s, s.pending);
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
    .map(e => {
      const block = blockAt(s, e.to);
      return {
        to: e.to,
        name: nameOf(e.to),
        shortcut: e.shortcut,
        dist: dist[e.to],
        occupant: occupantAt(s, e.to, idx),
        blockOwner: block ? block.owner : null,
      };
    })
    .sort((a, b) => a.dist - b.dist);
}

// צמתים שאפשר להניח עליהם חסימה בתור הנוכחי
function blockTargets(s, idx) {
  if (!s.tokens[idx] || s.blocks.some(b => b.owner === idx)) return [];
  return adj[s.pos[idx]].map(e => e.to)
    .filter(id => id !== GOAL && dist[id] > 1 && occupantAt(s, id, -1) === null && !blockAt(s, id))
    .map(id => ({ to: id, name: nameOf(id), dist: dist[id] }));
}

function view(s, idx) {
  ensure(s);
  const v = {
    names: s.names,
    pos: s.pos,
    posNames: s.pos.map(nameOf),
    distLeft: s.pos.map(p => dist[p]),
    stars: s.stars,
    streak: s.streak,
    tokens: s.tokens,
    blocks: s.blocks.map(b => ({ node: b.node, name: nameOf(b.node), owner: b.owner })),
    turn: s.turn,
    phase: s.phase,
    over: s.over,
    winner: s.winner,
    deadlineAt: s.deadlineAt,
    last: s.last,
    goal: GOAL,
    legal: s.phase === 'choose' && idx === s.turn && !s.over ? legalMoves(s, idx) : [],
    blockTargets: s.phase === 'choose' && idx === s.turn && !s.over ? blockTargets(s, idx) : [],
    question: null,
    duel: null,
  };
  if (s.phase === 'question' && s.pending) {
    // כולם רואים את השאלה ועונים; רואים מי כבר ענה, אבל לא מי צדק, עד ההכרעה
    v.question = {
      cat: s.pending.cat, text: s.pending.text, answers: s.pending.answers,
      hidden: s.pending.hidden[idx] || [], hintUsed: !!s.pending.hintUsed[idx],
      to: s.pending.to, toName: nameOf(s.pending.to), shortcut: s.pending.shortcut,
      brave: !!s.pending.brave, answering: s.turn,
      answered: Object.keys(s.pending.side).map(Number),
      myAnswered: idx !== s.turn && s.pending.side[idx] !== undefined,
    };
  }
  if (s.phase === 'duel' && s.duel) {
    const d = s.duel;
    const inDuel = idx === d.attacker || idx === d.defender;
    v.duel = {
      attacker: d.attacker, defender: d.defender, node: d.node, nodeName: nameOf(d.node),
      kind: d.kind || 'occupant',
      wrong: { attacker: d.wrong[d.attacker], defender: d.wrong[d.defender] },
      // כולם רואים את שאלת הדו־קרב (צופים עונים מהצד), בלי סימון התשובה הנכונה
      question: {
        cat: d.cat, text: d.text, answers: d.answers,
        hidden: d.hidden[idx] || [], hintUsed: !!d.hintUsed[idx],
        iWrong: inDuel ? d.wrong[idx] : false,
        answered: Object.keys(d.side).map(Number),
        myAnswered: !inDuel && d.side[idx] !== undefined,
      },
    };
  }
  return v;
}

const finished = s => s.over;
const winners = s => (s.winner == null ? [] : [s.winner]);
const noWinner = () => 'המשחק נגמר בלי מנצח';

module.exports = {
  id: 'olim', key: 'lab-olim', name: 'עולים לירושלים', family: 'main', min: 2, max: 4,
  tagline: 'מרוץ ידע על מפה תלת־ממדית של ארץ ישראל: 63 צמתים, 186 שאלות וקיצורי דרך אדומים. כולם עונים על כל שאלה, אפשר להעז בשביל צעד נוסף, וצומת תפוס או חסום עוצר את הדרך עד שמנצחים בדו־קרב. הראשון לירושלים מנצח.',
  options: [],
  init, act, view, tick, deadline: s => (s.over ? null : s.deadlineAt), finished, winners, noWinner,
  _: { dist, adj, nodeById, legalMoves, blockTargets, retreatNode, TURN_MS, DUEL_MS },
};
