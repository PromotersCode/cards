// עולים לירושלים: נוסעים בכביש לירושלים, 2–4 שחקנים, כל אחד מהטלפון שלו.
// בתחילת התור רואים שלטי פנייה בצומת (שמאלה / ישר / ימינה, לפעמים קיצור דרך),
// אבל לא לאן כל פנייה מובילה — אלא אם כבר ביקרתם שם. קודם עונים על שאלה בצומת,
// ורק תשובה נכונה פותחת את בחירת הפנייה; אחרי הבחירה מתגלה אם התקרבתם או
// התרחקתם מירושלים וכמה צמתים נשארו. כולם עונים על כל שאלה: מי שלא בתור וענה
// נכון מקבל כוכבים, והראשון מביניהם גם אסימון חסימה. אפשר "להעז": שאלה קשה יותר
// תמורת שתי פניות ברצף, וטעות עולה כוכבים. צומת תפוס או חסום באסימון עוצר את
// הדרך: כניסה אליו פותחת דו־קרב שבו שני הצדדים עונים על אותה שאלה, הראשון שעונה
// נכון מנצח והמפסיד נדחק אחורה (או שהחסימה מוסרת).
// בנק השאלות ויעדי הפניות נמצאים רק בשרת (olim-data.js); ה-view לעולם לא חושף
// יעד של פנייה לפני שבוחרים בה (אלא אם הפעיל כבר ביקר ביעד), ולא מסמן תשובה נכונה.
const { NODES, EDGES, QUESTIONS, GOAL, STARTS } = require('./olim-data');

const userError = (msg, status = 400) => Object.assign(new Error(msg), { isUser: true, status });
const int = (rng, n) => Math.floor(rng() * n);
function shuffle(rng, arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = int(rng, i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

const TURN_MS = 90000;   // שלב אחד בתור: התחלה, מענה על שאלה או בחירת פנייה
const DUEL_MS = 60000;   // דו־קרב בצומת תפוס
const HINT_COST = 5;
const DUEL_BONUS = 15;
const SIDE_BONUS = 5;    // תשובה נכונה של מי שלא בתור
const BRAVE_COST = 5;    // טעות במצב "מעז"
const SHORTCUT_BONUS = 10;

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
const blockAt = (s, nodeId) => (s.blocks || []).find(b => b.node === nodeId) || null;
const DIR_HE = { left: 'שמאלה', straight: 'ישר', right: 'ימינה' };

// שלטי הפנייה בצומת של שחקן idx: עד שלושה שכנים, תמיד לפחות אחד שמקרב לירושלים
// (ב-BFS זה שכן במרחק dist-1). כשיש יותר משלושה שכנים בוחרים תת־קבוצה של שלושה:
// אחת מקרבת, עדיפות לכלול קיצור דרך אם יש, והשאר אקראי. הכיוונים נקבעים לפי
// המיקום היחסי של היעד (dx ואז dz): שכן אחד=ישר, שניים=שמאלה/ימינה,
// שלושה=שמאלה/ישר/ימינה. בלי rng הבחירה דטרמיניסטית (לתאימות חדרים ישנים),
// ועדיין מבטיחה פנייה מקרבת. היעד (to) נשאר בשרת בלבד.
function computeTurns(s, idx, rng) {
  const cur = s.pos[idx];
  const neighbors = adj[cur];
  let chosen;
  if (neighbors.length <= 3) {
    chosen = neighbors.slice();
  } else {
    const closer = neighbors.filter(e => dist[e.to] === dist[cur] - 1);
    const shortcuts = neighbors.filter(e => e.shortcut);
    const pickOne = pool => (rng ? pool[int(rng, pool.length)]
      : pool.slice().sort((a, b) => (a.to < b.to ? -1 : 1))[0]);
    chosen = [];
    const shortcutCloser = shortcuts.find(e => closer.includes(e));
    if (shortcutCloser) {
      chosen.push(shortcutCloser); // גם מקרב וגם קיצור דרך
    } else {
      if (closer.length) chosen.push(pickOne(closer));
      if (shortcuts.length) chosen.push(pickOne(shortcuts));
    }
    const rest = neighbors.filter(e => !chosen.includes(e));
    const ordered = rng ? shuffle(rng, rest) : rest.slice().sort((a, b) => (a.to < b.to ? -1 : 1));
    while (chosen.length < 3 && ordered.length) chosen.push(ordered.shift());
  }
  const dirs = chosen.length === 1 ? ['straight']
    : chosen.length === 2 ? ['left', 'right'] : ['left', 'straight', 'right'];
  return chosen
    .slice()
    .sort((a, b) => (nodeById[a.to].x - nodeById[cur].x) - (nodeById[b.to].x - nodeById[cur].x)
      || (nodeById[a.to].z - nodeById[cur].z) - (nodeById[b.to].z - nodeById[cur].z))
    .map((e, i) => ({ dir: dirs[i], to: e.to, shortcut: !!e.shortcut }));
}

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

// תאימות לחדרים שנפתחו בגרסה קודמת: משלימים שדות חדשים בברירות מחדל, וחדר
// באמצע משחק בזרימה הישנה (phase 'choose', או 'question' עם pending.to, בלי
// visited/turns) מומר לתחילת תור של השחקן הפעיל, עם פניות מחושבות דטרמיניסטית
// (ensure לא מקבל rng) ובלי קריסה. דו־קרב ישן נשמר כפי שהוא.
function ensure(s) {
  if (!s.tokens) s.tokens = s.names.map(() => false);
  if (!s.blocks) s.blocks = [];
  if (!Array.isArray(s.visited) || s.visited.length !== s.names.length) {
    s.visited = s.pos.map(p => [p]);
  } else {
    s.visited.forEach((v, i) => { if (!Array.isArray(v) || !v.length) s.visited[i] = [s.pos[i]]; });
  }
  if (s.brave === undefined) s.brave = false;
  if (s.turnsLeft === undefined) s.turnsLeft = 0;
  if (!s.deadlineAt) s.deadlineAt = Date.now() + TURN_MS;
  for (const holder of [s.pending, s.duel]) {
    if (!holder) continue;
    if (!holder.side) holder.side = {};
    if (holder.sideFirst === undefined) holder.sideFirst = null;
    if (!holder.hidden) holder.hidden = {};
    if (!holder.hintUsed) holder.hintUsed = {};
  }
  if (s.duel && !s.duel.kind) s.duel.kind = 'occupant';
  const validQuestion = s.phase === 'question' && s.pending && s.pending.to === undefined;
  if (s.phase === 'duel' && s.duel) {
    if (!Array.isArray(s.turns)) s.turns = [];
  } else if (s.over || s.phase === 'over') {
    s.phase = 'over';
    if (!Array.isArray(s.turns)) s.turns = [];
  } else if (s.phase === 'start' || s.phase === 'turn' || validQuestion) {
    if (!Array.isArray(s.turns) || !s.turns.length) s.turns = computeTurns(s, s.turn, null);
    if (s.phase === 'turn' && !s.turnsLeft) s.turnsLeft = 1;
  } else {
    // זרימה ישנה או שלב לא תקין: מתחילים את תור הפעיל מחדש
    s.phase = 'start';
    s.pending = null;
    s.duel = null;
    s.brave = false;
    s.turnsLeft = 0;
    s.turns = computeTurns(s, s.turn, null);
  }
  return s;
}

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
  const s = {
    names: players.map(p => p.name),
    pos: players.map((_, i) => STARTS[i]),
    visited: players.map((_, i) => [STARTS[i]]), // צמתים שכל שחקן כבר ביקר בהם
    stars: players.map(() => 0),
    streak: players.map(() => 0),
    tokens: players.map(() => false), // אסימון חסימה אחד לכל היותר
    blocks: [],                       // [{node, owner}] חסימות פעילות על הלוח
    turn: 0,
    phase: 'start',  // start | question | turn | duel | over
    turns: [],       // [{dir,to,shortcut}] שלטי הפנייה של הפעיל; to בשרת בלבד
    brave: false,    // האם הפעיל העז בתור הנוכחי
    turnsLeft: 0,    // פניות שנותרו לפעיל בשלב 'turn' (2 אם העז)
    pending: null,   // {brave,level,cat,text,answers,correct,hidden,hintUsed,side,sideFirst}
    duel: null,      // {attacker,defender,node,from,kind,level,cat,text,answers,correct,wrong:[],hidden:{},hintUsed:{},side,sideFirst}
    used: [],
    winner: null,
    over: false,
    last: null,
    deadlineAt: Date.now() + TURN_MS,
    notes: players.map((p, i) => `🏔️ ${p.name} יוצא/ת מ${nameOf(STARTS[i])}`),
    n,
  };
  s.turns = computeTurns(s, 0, rng);
  return s;
}

function endTurn(s, fromIdx, rng) {
  s.pending = null;
  s.duel = null;
  s.brave = false;
  s.turnsLeft = 0;
  s.phase = 'start';
  s.turn = (fromIdx + 1) % s.names.length;
  // חסימה פגה בתחילת התור הבא של בעליה
  const before = s.blocks.length;
  s.blocks = s.blocks.filter(b => b.owner !== s.turn);
  if (s.blocks.length < before) note(s, `🧱 החסימה של ${s.names[s.turn]} פגה`);
  s.turns = computeTurns(s, s.turn, rng);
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
  s.turns = [];
  s.duel = {
    attacker, defender, node, from, kind,
    side: {}, sideFirst: null,
    level: q.level, cat: q.cat, text: q.text, answers: q.answers, correct: q.correct,
    wrong: s.names.map(() => false),   // מי כבר טעה בדו־קרב הזה
    hidden: {},                        // idx -> [תשובות שהרמז הסתיר לו]
    hintUsed: {},
  };
  s.deadlineAt = Date.now() + DUEL_MS;
  s.last = { kind: 'duel-start', attacker, defender, nodeName: nameOf(node), duelKind: kind };
  note(s, kind === 'block'
    ? `🧱⚔️ ${s.names[attacker]} נכנס/ה לצומת החסום ${nameOf(node)} של ${s.names[defender]} — דו־קרב על החסימה!`
    : `⚔️ מפגש ב${nameOf(node)}! ${s.names[attacker]} נחת/ה על ${s.names[defender]} — דו־קרב, אין מעבר חופשי`);
}

function resolveDuel(s, winnerIdx, reason, rng) {
  const d = s.duel;
  const loserIdx = winnerIdx === d.attacker ? d.defender : d.attacker;
  s.stars[winnerIdx] += DUEL_BONUS;
  applySideRewards(s, d);
  if (d.kind === 'block') {
    // דו־קרב על חסימה: תוקף מנצח מסיר אותה ונכנס; מפסיד חוזר למקור והחסימה נשארת.
    // בעל החסימה עצמו לא זז ממקומו.
    if (winnerIdx === d.attacker) s.blocks = s.blocks.filter(b => b.node !== d.node);
    else { s.pos[d.attacker] = d.from; s.visited[d.attacker].push(d.from); }
    s.last = { kind: 'duel-end', winner: winnerIdx, loser: loserIdx, nodeName: nameOf(d.node), loserToName: nameOf(s.pos[d.attacker]), correct: d.correct, reason, block: true };
    note(s, winnerIdx === d.attacker
      ? `⚔️ ${s.names[winnerIdx]} פרץ/ה את החסימה ב${nameOf(d.node)} (+${DUEL_BONUS}⭐)`
      : `🧱 ${s.names[winnerIdx]} שמר/ה על החסימה ב${nameOf(d.node)} (+${DUEL_BONUS}⭐), ${s.names[d.attacker]} חוזר/ת ל${nameOf(d.from)}`);
    endTurn(s, d.attacker, rng);
    return;
  }
  // תוקף שהפסיד חוזר לצומת שממנו בא; מגן שהפסיד נדחק לצומת שכן רחוק יותר
  const target = loserIdx === d.attacker ? d.from : retreatNode(s, loserIdx);
  s.pos[loserIdx] = target;
  s.visited[loserIdx].push(target);
  s.last = { kind: 'duel-end', winner: winnerIdx, loser: loserIdx, nodeName: nameOf(d.node), loserToName: nameOf(target), correct: d.correct, reason };
  note(s, `⚔️ ${s.names[winnerIdx]} ניצח/ה במפגש ב${nameOf(d.node)} (+${DUEL_BONUS}⭐), ${s.names[loserIdx]} נדחק/ה ל${nameOf(target)}`);
  endTurn(s, d.attacker, rng);
}

function duelBothWrong(s, rng) {
  const d = s.duel;
  applySideRewards(s, d);
  s.pos[d.attacker] = d.from;
  s.visited[d.attacker].push(d.from);
  s.last = { kind: 'duel-end', winner: null, loser: d.attacker, nodeName: nameOf(d.node), loserToName: nameOf(d.from), correct: d.correct, reason: 'both-wrong' };
  note(s, `⚔️ שניהם טעו במפגש ב${nameOf(d.node)} — ${s.names[d.attacker]} חוזר/ת ל${nameOf(d.from)}, הצומת נשאר של ${s.names[d.defender]}`);
  endTurn(s, d.attacker, rng);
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

// הנחת חסימה על פנייה לפי כיוון, בלי לדעת לאן היא מובילה. כל כישלון שקשור
// ליעד (ירושלים, דרך אחרונה אליה, צומת תפוס/חסום, חסימה שנייה, כיוון שלא
// מוצע) מחזיר אותה שגיאה גנרית, כדי לא לדלוף מידע על היעד החבוי.
function placeBlock(s, idx, dir) {
  if (!s.tokens[idx]) throw userError('אין לכם אסימון חסימה');
  const t = (s.turns || []).find(x => x.dir === dir);
  const fail = () => { throw userError('אי אפשר לחסום את הפנייה הזו'); };
  if (!t) fail();
  if (s.blocks.some(b => b.owner === idx)) fail();
  if (t.to === GOAL || dist[t.to] <= 1) fail();
  if (occupantAt(s, t.to, -1) !== null) fail();
  if (blockAt(s, t.to)) fail();
  s.tokens[idx] = false;
  s.blocks.push({ node: t.to, owner: idx });
  s.last = { kind: 'block-placed', by: idx, dir };
  note(s, `🧱 ${s.names[idx]} חסם/ה פנייה בצומת ${nameOf(s.pos[idx])}`);
}

function act(s, idx, a, rng) {
  ensure(s);
  if (s.over) throw userError('המשחק נגמר');

  if (s.phase === 'start') {
    if (idx !== s.turn) throw userError('לא התור שלכם');
    if (a.type === 'block') { placeBlock(s, idx, a.dir); return; }
    if (a.type !== 'begin') throw userError('התחילו את התור: קודם עונים על שאלה בצומת, ורק אז בוחרים פנייה');
    const brave = !!a.brave;
    // רמת בסיס לפי מרחק הפעיל מירושלים; מעז = דרגה אחת קשה יותר (עד 3)
    const baseLevel = dist[s.pos[idx]] <= 2 ? 2 : (rng() < 0.6 ? 1 : 2);
    const level = brave ? Math.min(3, baseLevel + 1) : baseLevel;
    const q = pickQuestion(s, level, rng);
    s.brave = brave;
    s.phase = 'question';
    s.pending = {
      brave,
      level: q.level, cat: q.cat, text: q.text, answers: q.answers, correct: q.correct,
      hidden: {}, hintUsed: {}, side: {}, sideFirst: null,
    };
    s.deadlineAt = Date.now() + TURN_MS;
    return;
  }

  if (s.phase === 'question') {
    const p = s.pending;
    if (a.type === 'block') {
      if (idx !== s.turn) throw userError('לא התור שלכם');
      placeBlock(s, idx, a.dir);
      return;
    }
    if (a.type === 'hint') {
      if (idx !== s.turn && p.side[idx] !== undefined) throw userError('כבר עניתם על השאלה הזו');
      useHint(s, idx, p);
      return;
    }
    if (a.type !== 'answer') throw userError('ענו על השאלה');
    // כולם עונים: מי שלא בתור עונה מהצד, בלי להשפיע על הפנייה
    if (idx !== s.turn) { sideAnswer(s, idx, p, a.text); return; }
    if (!p.answers.includes(a.text) || (p.hidden[idx] || []).includes(a.text)) throw userError('בחרו אחת מהתשובות');
    applySideRewards(s, p);
    if (a.text !== p.correct) {
      s.streak[idx] = 0;
      const lost = p.brave ? Math.min(BRAVE_COST, s.stars[idx]) : 0;
      s.stars[idx] -= lost;
      s.last = { kind: 'answer', by: idx, ok: false, correct: p.correct, brave: p.brave, lost };
      note(s, p.brave
        ? `❌ ${s.names[idx]} העז/ה וטעה/תה — נשאר/ה ב${nameOf(s.pos[idx])} ומפסיד/ה ${lost}⭐`
        : `❌ ${s.names[idx]} טעה/תה ונשאר/ה ב${nameOf(s.pos[idx])}`);
      endTurn(s, idx, rng);
      return;
    }
    s.streak[idx] += 1;
    const gained = 10 + (s.streak[idx] > 1 ? (s.streak[idx] - 1) * 2 : 0);
    s.stars[idx] += gained;
    s.last = { kind: 'answer', by: idx, ok: true, gained, correct: p.correct, brave: p.brave };
    note(s, p.brave
      ? `✅ ${s.names[idx]} העז/ה וענה/תה נכון (+${gained}⭐) — עכשיו שתי פניות ברצף!`
      : `✅ ${s.names[idx]} ענה/תה נכון (+${gained}⭐) — עכשיו בוחר/ת פנייה`);
    s.pending = null;
    s.phase = 'turn';
    s.turnsLeft = p.brave ? 2 : 1;
    s.deadlineAt = Date.now() + TURN_MS;
    return;
  }

  if (s.phase === 'turn') {
    if (idx !== s.turn) throw userError('לא התור שלכם');
    if (a.type !== 'turn') throw userError('בחרו פנייה: שמאלה, ישר או ימינה');
    const t = (s.turns || []).find(x => x.dir === a.dir);
    if (!t) throw userError('אין פנייה כזו בצומת הזה — בחרו שמאלה, ישר או ימינה');
    const from = s.pos[idx];
    const to = t.to;
    s.pos[idx] = to;
    s.visited[idx].push(to);
    const closer = dist[to] < dist[from];
    const distLeft = dist[to];
    if (t.shortcut) s.stars[idx] += SHORTCUT_BONUS;
    s.last = { kind: 'turn', by: idx, from: nameOf(from), toName: nameOf(to), closer, distLeft, dir: t.dir, shortcut: !!t.shortcut };
    const leftText = distLeft === 1 ? 'נשאר צומת אחד לירושלים' : `נשארו ${distLeft} צמתים לירושלים`;
    const closerText = closer ? 'התקרבת לירושלים!'
      : dist[to] > dist[from] ? 'התרחקת מירושלים!' : 'נשארת באותו מרחק מירושלים.';
    note(s, `🧭 ${s.names[idx]} פנה/תה ${DIR_HE[t.dir]} והגיע/ה ל${nameOf(to)} — ${closerText} ${distLeft ? leftText + '.' : ''}${t.shortcut ? ` קיצור דרך! +${SHORTCUT_BONUS}⭐` : ''}`.trim());
    if (to === GOAL) {
      s.over = true;
      s.winner = idx;
      s.phase = 'over';
      s.pending = null;
      s.turns = [];
      s.turnsLeft = 0;
      note(s, `🏆 ${s.names[idx]} הגיע/ה לירושלים עם ${s.stars[idx]} כוכבים!`);
      return;
    }
    // צומת תפוס או חסום של אחר עוצר גם באמצע "מעז": קודם דו־קרב, בלי פנייה נוספת
    const occupant = occupantAt(s, to, idx);
    if (occupant !== null) { startDuel(s, idx, occupant, from, rng); return; }
    const block = blockAt(s, to);
    if (block && block.owner !== idx) { startDuel(s, idx, block.owner, from, rng, 'block'); return; }
    if (s.turnsLeft > 1) {
      s.turnsLeft -= 1;
      s.turns = computeTurns(s, idx, rng);
      s.deadlineAt = Date.now() + TURN_MS;
      return;
    }
    endTurn(s, idx, rng);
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
    if (a.text === d.correct) { resolveDuel(s, idx, 'answered', rng); return; }
    d.wrong[idx] = true;
    note(s, `⚔️ ${s.names[idx]} טעה/תה בדו־קרב ב${nameOf(d.node)}`);
    if (d.wrong[d.attacker] && d.wrong[d.defender]) duelBothWrong(s, rng);
    return;
  }

  throw userError('פעולה לא מוכרת');
}

function tick(s, now, rng) {
  ensure(s);
  if (s.over || now < s.deadlineAt) return false;
  if (s.phase === 'duel') {
    const d = s.duel;
    applySideRewards(s, d);
    s.pos[d.attacker] = d.from;
    s.visited[d.attacker].push(d.from);
    s.last = { kind: 'duel-end', winner: null, loser: d.attacker, nodeName: nameOf(d.node), loserToName: nameOf(d.from), correct: d.correct, reason: 'timeout' };
    note(s, `⏱ נגמר הזמן לדו־קרב ב${nameOf(d.node)} — ${s.names[d.attacker]} חוזר/ת ל${nameOf(d.from)}`);
    endTurn(s, d.attacker, rng);
    s.deadlineAt = now + TURN_MS;
    return true;
  }
  // פג תוקף בתחילת תור, במענה על שאלה או בבחירת פנייה: התור עובר
  // (תשובות צד נכונות עדיין מתוגמלות)
  if (s.phase === 'question') applySideRewards(s, s.pending);
  const who = s.turn;
  s.streak[who] = 0;
  s.last = { kind: 'timeout', by: who };
  note(s, `⏱ ${s.names[who]} איחר/ה, התור עובר`);
  endTurn(s, who, rng);
  s.deadlineAt = now + TURN_MS;
  return true;
}

function view(s, idx) {
  ensure(s);
  const v = {
    names: s.names,
    posNames: s.pos.map(nameOf),
    distLeft: s.pos.map(p => dist[p]),
    stars: s.stars,
    streak: s.streak,
    tokens: s.tokens,
    // רק מי חסם, בלי איפה: מיקום החסימה מתגלה רק בשלט הפנייה החסומה
    blocks: s.blocks.map(b => ({ owner: b.owner })),
    turn: s.turn,
    phase: s.phase,
    over: s.over,
    winner: s.winner,
    deadlineAt: s.deadlineAt,
    last: s.last,
    turnsLeft: s.turnsLeft || 0,
    brave: !!s.brave,
    // מי עומד איתי באותו צומת או בצומת שכן לי (לא כולל אותי)
    nearMe: s.pos[idx] === undefined ? [] : s.names
      .map((_, i) => i)
      .filter(i => i !== idx && (s.pos[i] === s.pos[idx] || adj[s.pos[idx]].some(e => e.to === s.pos[i]))),
    // שלטי הפנייה בצומת של הפעיל, לכל הצופים: כיוון, קיצור דרך, שם יעד רק אם
    // הפעיל כבר ביקר בו, ומי חסם את הפנייה. בלי יעד, בלי מרחק, בלי תופס.
    turns: ['start', 'question', 'turn'].includes(s.phase)
      ? (s.turns || []).map(t => {
        const block = blockAt(s, t.to);
        return {
          dir: t.dir,
          shortcut: !!t.shortcut,
          visitedName: s.visited[s.turn].includes(t.to) ? nameOf(t.to) : null,
          blockOwner: block ? block.owner : null,
        };
      })
      : [],
    question: null,
    duel: null,
  };
  if (s.phase === 'question' && s.pending) {
    // כולם רואים את השאלה ועונים; רואים מי כבר ענה, אבל לא מי צדק, עד ההכרעה
    v.question = {
      cat: s.pending.cat, text: s.pending.text, answers: s.pending.answers,
      hidden: s.pending.hidden[idx] || [], hintUsed: !!s.pending.hintUsed[idx],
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
  tagline: 'נוסעים בכביש לירושלים: עונים נכון בצומת ובוחרים פנייה — שמאלה, ישר או ימינה — ורק אחרי הבחירה מתגלה אם התקרבתם או התרחקתם. 186 שאלות, כולם עונים על כל שאלה, אפשר להעז בשביל שתי פניות, וצומת תפוס או חסום עוצר עד שמנצחים בדו־קרב.',
  options: [],
  init, act, view, tick, deadline: s => (s.over ? null : s.deadlineAt), finished, winners, noWinner,
  _: { dist, adj, nodeById, computeTurns, retreatNode, TURN_MS, DUEL_MS },
};
