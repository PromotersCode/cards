// דְלֹאיָדַע: מנוע החוקים. פונקציות טהורות: applyAction(state, pid, action, ctx) מחזירה מצב חדש,
// tick(state, ctx) מבצעת את מה שמגיע כשנגמר זמן. ctx = { now, rng }, כך שבבדיקות ובסימולציה הכול דטרמיניסטי.
// בלי קריאה למסד נתונים ובלי רשת. את השמירה והתצוגה עושה lib/dla.js.
const Rules = require('../public/games/dla-rules');

// ההנחות מסעיף 10 במפרט, כהגדרות שקל לשנות
// קלף פעולה שנשלף נכנס ליד, והשחקן בוחר מתי להפעיל אותו בתור שלו (לפני הלקיחה או אחריה).
const CONFIG = {
  forcedCardInDeclare: false,  // קלף שנקבע ב"עד דלא ידע" לא משמש להכרזה: חייבים להניח אותו
  turnMs: 75000, choiceMs: 30000, peekMs: 5000,
  // התאמות לאונליין:
  autoParallel: true,  // משלוח מנות ורעשן: המחשב בוחר קלף אקראי מכל יד, בלי לחכות לאף אחד
  instantGift: true,   // מתנות לאביונים: נותנים קלף ומקבלים מיד קלף אקראי מהשחקן ששיחק לפני
};
const PARALLEL = ['mishloach_manot', 'raashan'];

class RuleError extends Error { constructor(m) { super(m); this.isUser = true; this.status = 400; } }
const fail = m => { throw new RuleError(m); };
const shuffle = (a, rng) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// המנוע עובד על כל חבילת נתונים באותו מבנה (דְלֹאיָדַע, קלאסביט...): make(Rules.create(data))
function make(R) {
// שמות קלפי הפעולה לפי חבילת הנתונים, להודעות
const T = key => R.DATA.actionCards.find(c => c.key === key)?.title || key;
const actionKey = id => R.cards.get(id).key;

// ───── הכנה ─────
function newGame({ level = 'easy', length = 'short', players, config = {} }, { now = Date.now(), rng = Math.random } = {}) {
  const lv = R.DATA.levels[level], ln = R.DATA.lengths[length];
  if (!lv || !ln) fail('רמה או אורך לא תקינים');
  if (!Array.isArray(players) || players.length < 2 || players.length > 6) fail('משחקים 2 עד 6 שחקנים');
  const cfg = { ...CONFIG, ...config };
  const s = {
    level, length, target: ln.target, handSize: lv.handSize, partialMin: lv.partialMin, cfg,
    players: players.map(p => ({ pid: p.pid, name: p.name, hand: [], score: 0, idioms: [] })),
    deck: shuffle(R.DATA.wordCards.map(c => c.id), rng), discard: [],
    turn: 0, dir: 1, phase: 'take', declared: false, pending: null, forced: {}, peeks: [],
    log: [], reveal: null, winner: null, deadline: now + cfg.turnMs, turns: 0, version: 0,
  };
  for (const p of s.players) p.hand = s.deck.splice(0, s.handSize);
  // קלפי הפעולה נכנסים לקופה רק אחרי החלוקה
  s.deck.push(...R.DATA.actionCards.map(c => c.id));
  shuffle(s.deck, rng);
  // הקלף הפותח את הערימה הגלויה הוא תמיד קלף מילים
  while (R.isAction(s.deck[0])) shuffle(s.deck, rng);
  s.discard.push(s.deck.shift());
  s.turn = Math.floor(rng() * s.players.length);
  log(s, `המשחק התחיל! ${cur(s).name} פותח/ת`);
  return s;
}

// ───── עזרים ─────
const cur = s => s.players[s.turn];
const idxOf = (s, pid) => s.players.findIndex(p => p.pid === pid);
const rel = (s, i, k) => ((i + k * s.dir) % s.players.length + s.players.length) % s.players.length; // k=1 הבא, k=-1 הקודם
function log(s, text, extra) { s.log.push({ text, at: s.turns, ...(extra || {}) }); if (s.log.length > 40) s.log.shift(); }

// משיכה אחת מהקופה. קופה ריקה: כל הערימה הגלויה חוץ מהקלף העליון מתערבבת לקופה חדשה
function drawOne(s, rng) {
  if (!s.deck.length && s.discard.length > 1) {
    const top = s.discard.pop();
    s.deck = shuffle(s.discard, rng); s.discard = [top];
    log(s, '🔄 הקופה נגמרה: הערימה הגלויה עורבבה לקופה חדשה');
  }
  return s.deck.length ? s.deck.shift() : null;
}
const drawWord = drawOne; // כל קלף שנמשך, גם קלף פעולה, נכנס ליד
function refill(s, p, rng) {
  while (p.hand.length < s.handSize) { const c = drawWord(s, rng); if (c == null) break; p.hand.push(c); }
}
function clearForced(s) { for (const pid in s.forced) { const p = s.players.find(x => x.pid === pid); if (!p || !p.hand.includes(s.forced[pid])) delete s.forced[pid]; } }

function takeFromDeck(s, p, ctx) {
  const c = drawOne(s, ctx.rng);
  if (c != null) p.hand.push(c);
  s.phase = 'main';
}
// הפעלת קלף פעולה מהיד. אחרי הביצוע התור ממשיך מאותו שלב
function startAction(s, p, card, ctx) {
  const key = actionKey(card), title = R.cards.get(card).title;
  log(s, `🎴 ${p.name} הפעיל/ה "${title}"`, { action: card });
  s.pending = { key, card, by: p.pid, after: s.phase, step: PARALLEL.includes(key) ? 'parallel' : 'choose', choices: {} };
  s.phase = 'action';
  s.deadline = ctx.now + s.cfg.choiceMs;
  if (!PARALLEL.includes(key)) return;
  // אם אין מה לבחור (למשל כולם בלי קלפים), מסיימים מיד
  if (s.players.every(x => !x.hand.length)) return finishAction(s, ctx);
  // באונליין: קלף אקראי מכל יד (עדיף לא את הקלף שנקבע ב"עד דלא ידע"), והפעולה מתבצעת מיד
  if (s.cfg.autoParallel) {
    for (const x of s.players) if (x.hand.length) {
      const pool = x.hand.length > 1 ? x.hand.filter(c => c !== s.forced[x.pid]) : x.hand;
      s.pending.choices[x.pid] = pool[Math.floor(ctx.rng() * pool.length)];
    }
    resolveParallel(s, ctx);
  }
}
// אחרי ביצוע: קלף הפעולה לערימה הגלויה, והתור ממשיך
function finishAction(s, ctx) {
  const pd = s.pending; s.pending = null;
  s.discard.push(pd.card);
  clearForced(s);
  s.deadline = ctx.now + s.cfg.turnMs;
  if (cur(s).pid !== pd.by) { s.phase = 'take'; return; } // מי שהפעיל עזב באמצע
  s.phase = pd.after || 'main';
  // אם נשאר בלי קלפים אחרי הלקיחה, אין מה להניח: משלימים יד והתור עובר
  if (s.phase === 'main' && !cur(s).hand.length) { refill(s, cur(s), ctx.rng); endTurn(s, ctx); }
}
function endTurn(s, ctx) {
  s.turn = rel(s, s.turn, 1); s.phase = 'take'; s.declared = false; s.turns++;
  s.deadline = ctx.now + s.cfg.turnMs;
}

// ───── פעולות קלפי פעולה ─────
function resolveParallel(s, ctx) {
  const pd = s.pending, n = s.players.length, by = idxOf(s, pd.by);
  const order = [...Array(n).keys()].map(k => (by + k * s.dir + n * 7) % n);
  if (pd.key === 'mishloach_manot') {
    // כל שחקן מעביר את הקלף שבחר לשחקן ששיחק לפניו
    const give = s.players.map(p => pd.choices[p.pid]);
    s.players.forEach((p, i) => { if (give[i] != null) p.hand.splice(p.hand.indexOf(give[i]), 1); });
    s.players.forEach((p, i) => { if (give[i] != null) s.players[rel(s, i, -1)].hand.push(give[i]); });
    log(s, `🎁 ${T('mishloach_manot')}: כל אחד העביר קלף לשחקן ששיחק לפניו`);
  } else {
    for (const i of order) { const p = s.players[i], c = pd.choices[p.pid]; if (c != null) { p.hand.splice(p.hand.indexOf(c), 1); s.discard.push(c); } }
    for (const i of order) { const p = s.players[i]; if (pd.choices[p.pid] != null) { const c = drawWord(s, ctx.rng); if (c != null) p.hand.push(c); } }
    log(s, `📣 ${T('raashan')}: כל אחד הניח קלף ומשך קלף חדש`);
  }
  finishAction(s, ctx);
}
function randomChoice(s, p, rng) { return p.hand.length ? p.hand[Math.floor(rng() * p.hand.length)] : null; }

function actionChoice(s, pid, a, ctx) {
  const pd = s.pending, me = s.players[idxOf(s, pid)];
  if (!me) fail('אינך במשחק');
  if (pd.step === 'parallel') {
    if (pd.choices[pid] !== undefined) fail('כבר בחרת');
    if (!me.hand.includes(a.card)) fail('הקלף הזה לא ביד שלך');
    pd.choices[pid] = a.card;
    if (s.players.every(p => pd.choices[p.pid] !== undefined || !p.hand.length)) resolveParallel(s, ctx);
    return;
  }
  const byI = idxOf(s, pd.by);
  if (pd.key === 'matanot_laevyonim' && pd.step !== 'choose') {
    const recv = s.players[rel(s, byI, -1)];
    if (pid !== recv.pid) fail('זה לא התור שלך לבחור');
    if (pd.step === 'answer') {
      if (!a.accept) { log(s, `🙅 ${recv.name} סירב/ה למתנה`); return finishAction(s, ctx); }
      pd.step = 'give'; s.deadline = ctx.now + s.cfg.choiceMs; return;
    }
    // give: המקבל נותן קלף מהיד שלו בתמורה
    if (!recv.hand.includes(a.card)) fail('הקלף הזה לא ביד שלך');
    const by = s.players[byI];
    by.hand.splice(by.hand.indexOf(pd.offer), 1); recv.hand.push(pd.offer);
    recv.hand.splice(recv.hand.indexOf(a.card), 1); by.hand.push(a.card);
    log(s, `🤝 ${by.name} ו${recv.name} החליפו קלפים (${T('matanot_laevyonim')})`);
    return finishAction(s, ctx);
  }
  if (pid !== pd.by) fail('רק מי ששלף את הקלף בוחר');
  const by = s.players[byI];
  switch (pd.key) {
    case 'venahafoch_hu':
      if (a.mode === 'reverse') { s.dir *= -1; log(s, `🔃 ${by.name} הפך/ה את כיוון המשחק`); }
      else if (a.mode === 'swap') {
        const A = s.players[idxOf(s, a.a)], B = s.players[idxOf(s, a.b)];
        if (!A || !B || A === B) fail('בחרו שני שחקנים שונים');
        [A.hand, B.hand] = [B.hand, A.hand];
        log(s, `🔁 ${A.name} ו${B.name} החליפו ביניהם את כל היד`);
      } else fail('בחרו: להפוך כיוון, או להחליף ידיים');
      return finishAction(s, ctx);
    case 'ad_dela_yada': {
      const nxt = s.players[rel(s, byI, 1)];
      if (!Number.isInteger(a.pos) || a.pos < 0 || a.pos >= nxt.hand.length) fail('בחרו קלף');
      s.forced[nxt.pid] = nxt.hand[a.pos];
      log(s, `🎭 ${by.name} בחר/ה איזה קלף ${nxt.name} יניח בתור הבא`);
      return finishAction(s, ctx);
    }
    case 'matanot_laevyonim':
      if (a.skip) { log(s, `${by.name} לא הציע/ה מתנה`); return finishAction(s, ctx); }
      if (!by.hand.includes(a.card)) fail('הקלף הזה לא ביד שלך');
      if (!s.players[rel(s, byI, -1)].hand.length) { log(s, 'לשחקן ששיחק לפני אין קלפים'); return finishAction(s, ctx); }
      if (s.cfg.instantGift) {
        // נותנים את הקלף, ומקבלים מיד קלף אקראי מהיד של המקבל (מתוך מה שהיה לו לפני המתנה)
        const recv = s.players[rel(s, byI, -1)];
        const back = recv.hand[Math.floor(ctx.rng() * recv.hand.length)];
        recv.hand.splice(recv.hand.indexOf(back), 1); by.hand.push(back);
        by.hand.splice(by.hand.indexOf(a.card), 1); recv.hand.push(a.card);
        log(s, `🤝 ${by.name} נתן/ה מתנה ל${recv.name} וקיבל/ה ממנו/ה קלף אקראי (${T('matanot_laevyonim')})`);
        return finishAction(s, ctx);
      }
      pd.offer = a.card; pd.step = 'answer'; s.deadline = ctx.now + s.cfg.choiceMs;
      log(s, `🎁 ${by.name} מציע/ה מתנה ל${s.players[rel(s, byI, -1)].name}`);
      return;
    case 'nadda_shnat_hamelech': {
      const t = s.players[idxOf(s, a.target)];
      if (!t || t === by) fail('בחרו שחקן אחר');
      if (!Number.isInteger(a.pos) || a.pos < 0 || a.pos >= t.hand.length) fail('בחרו קלף');
      s.peeks = s.peeks.filter(x => x.until > ctx.now);
      s.peeks.push({ pid: by.pid, target: t.pid, card: t.hand[a.pos], pos: a.pos, until: ctx.now + s.cfg.peekMs });
      log(s, `👁️ ${by.name} הציץ/ה בקלף של ${t.name}`);
      return finishAction(s, ctx);
    }
  }
  fail('פעולה לא מוכרת');
}

// ───── הפעולה הראשית ─────
// action: { type: 'take', from } | { type: 'play', card } | { type: 'declare', idiom, picks } | { type: 'place', card } | { type: 'choose', ... }
function applyAction(state, pid, action, ctx = {}) {
  ctx = { now: Date.now(), rng: Math.random, ...ctx };
  const s = structuredClone(state);
  if (s.winner) fail('המשחק נגמר');
  const a = action || {};
  if (a.type === 'choose') { if (s.phase !== 'action') fail('אין כרגע מה לבחור'); actionChoice(s, pid, a, ctx); return bump(s); }
  const p = cur(s);
  if (p.pid !== pid) fail('זה לא התור שלך');
  if (s.phase === 'action') fail('קודם מסיימים את קלף הפעולה');
  if (a.type === 'play') {
    if (!p.hand.includes(a.card) || !R.isAction(a.card)) fail('זה לא קלף פעולה שביד שלך');
    if (s.forced[pid] === a.card) fail(`את הקלף שנבחר לך ב"${T('ad_dela_yada')}" חייבים להניח`);
    p.hand.splice(p.hand.indexOf(a.card), 1);
    startAction(s, p, a.card, ctx);
    return bump(s);
  }
  if (a.type === 'take') {
    if (s.phase !== 'take') fail('כבר לקחת קלף בתור הזה');
    if (a.from === 'discard') {
      const top = s.discard[s.discard.length - 1];
      if (top == null || R.isAction(top)) fail('אי אפשר לקחת קלף פעולה מהערימה. לוקחים מהקופה');
      p.hand.push(s.discard.pop()); s.phase = 'main';
    } else takeFromDeck(s, p, ctx);
    return bump(s);
  }
  if (s.phase !== 'main') fail('קודם לוקחים קלף');
  if (a.type === 'declare') {
    if (s.declared) fail('מותרת הכרזה אחת בכל תור');
    const picks = Array.isArray(a.picks) ? a.picks : [];
    if (!s.cfg.forcedCardInDeclare && s.forced[pid] && picks.some(x => x.card === s.forced[pid])) fail(`את הקלף שנבחר לך ב"${T('ad_dela_yada')}" חייבים להניח, אי אפשר להכריז איתו`);
    const v = R.validateDeclare(p.hand, a.idiom, picks, s.partialMin);
    if (!v.ok) fail(v.error);
    const idm = R.idioms.get(a.idiom);
    p.hand = p.hand.filter(c => !picks.some(x => x.card === c));
    p.score += v.points; s.declared = true;
    p.idioms.push({ idiom: idm.id, text: idm.text, points: v.points, full: v.full, picks: picks.map(x => ({ card: x.card, side: x.side })) });
    s.reveal = { pid, name: p.name, idiom: idm.id, text: idm.text, points: v.points, full: v.full, picks: picks.map(x => ({ card: x.card, side: x.side })), at: ctx.now, seq: (s.reveal?.seq || 0) + 1 };
    // הקלפים חוזרים לקופה ומתערבבים
    s.deck.push(...picks.map(x => x.card)); shuffle(s.deck, ctx.rng);
    log(s, `✨ ${p.name} הוריד/ה "${idm.text}"${v.full ? '' : ' (חלקי)'} (+${v.points})`);
    if (p.score >= s.target) { s.winner = pid; s.phase = 'finished'; log(s, `🏆 ${p.name} ניצח/ה עם ${p.score} נקודות!`); }
    // הכריז/ה עם כל הקלפים שביד: אין מה להניח, אז משלימים יד והתור עובר
    else if (!p.hand.length) { refill(s, p, ctx.rng); endTurn(s, ctx); }
    return bump(s);
  }
  if (a.type === 'place') {
    if (!p.hand.includes(a.card)) fail('הקלף הזה לא ביד שלך');
    const forced = s.forced[pid];
    if (forced && p.hand.includes(forced) && a.card !== forced) fail(`ב"${T('ad_dela_yada')}" נקבע איזה קלף תניח/י בתור הזה`);
    p.hand.splice(p.hand.indexOf(a.card), 1); s.discard.push(a.card);
    delete s.forced[pid];
    refill(s, p, ctx.rng);
    endTurn(s, ctx);
    return bump(s);
  }
  fail('פעולה לא מוכרת');
}
const bump = s => { s.version++; return s; };

// ───── זמן שנגמר ─────
function tick(state, ctx = {}) {
  ctx = { now: Date.now(), rng: Math.random, ...ctx };
  if (state.winner || ctx.now < state.deadline) return state;
  const s = structuredClone(state);
  if (s.phase === 'action') {
    const pd = s.pending, by = s.players[idxOf(s, pd.by)];
    if (pd.step === 'parallel') {
      for (const p of s.players) if (pd.choices[p.pid] === undefined && p.hand.length) pd.choices[p.pid] = randomChoice(s, p, ctx.rng);
      resolveParallel(s, ctx);
    } else if (pd.key === 'matanot_laevyonim' && pd.step === 'answer') { log(s, '⏱️ הזמן נגמר: המתנה לא התקבלה'); finishAction(s, ctx); }
    else if (pd.key === 'matanot_laevyonim' && pd.step === 'give') {
      const recv = s.players[rel(s, idxOf(s, pd.by), -1)];
      actionChoice(s, recv.pid, { card: randomChoice(s, recv, ctx.rng) }, ctx);
    } else if (pd.key === 'venahafoch_hu') actionChoice(s, pd.by, { mode: 'reverse' }, ctx);
    else if (pd.key === 'ad_dela_yada') { const n = s.players[rel(s, idxOf(s, pd.by), 1)]; n.hand.length ? actionChoice(s, pd.by, { pos: Math.floor(ctx.rng() * n.hand.length) }, ctx) : finishAction(s, ctx); }
    else { log(s, `⏱️ הזמן של ${by?.name || ''} נגמר`); finishAction(s, ctx); }
    return bump(s);
  }
  // תור: לוקחים מהקופה ומניחים קלף אקראי
  const p = cur(s);
  log(s, `⏱️ הזמן של ${p.name} נגמר: המהלך נעשה אוטומטית`);
  let t = s;
  if (t.phase === 'take') t = applyAction(t, p.pid, { type: 'take', from: 'deck' }, ctx);
  if (t.phase === 'main') {
    const q = cur(t), card = t.forced[q.pid] && q.hand.includes(t.forced[q.pid]) ? t.forced[q.pid] : randomChoice(t, q, ctx.rng);
    if (card != null) t = applyAction(t, q.pid, { type: 'place', card }, ctx); else { endTurn(t, ctx); bump(t); }
  }
  return t;
}

// ───── שחקן שעוזב ─────
function leave(state, pid, ctx = {}) {
  ctx = { now: Date.now(), rng: Math.random, ...ctx };
  const s = structuredClone(state), i = idxOf(s, pid);
  if (i < 0) return state;
  const p = s.players[i], wasTurn = s.turn === i;
  s.deck.push(...p.hand); shuffle(s.deck, ctx.rng);
  s.players.splice(i, 1);
  delete s.forced[pid]; s.peeks = s.peeks.filter(x => x.pid !== pid && x.target !== pid);
  log(s, `👋 ${p.name} עזב/ה את השולחן`);
  if (s.players.length < 2) { s.winner = s.players[0]?.pid || null; s.phase = 'finished'; return bump(s); }
  const n = s.players.length;
  if (i < s.turn) s.turn--;
  else if (wasTurn) s.turn = s.dir === 1 ? i % n : (i - 1 + n) % n;
  if (s.pending) {
    const pd = s.pending;
    if (pd.by === pid) { s.pending = null; s.discard.push(pd.card); s.phase = 'take'; s.deadline = ctx.now + s.cfg.turnMs; }
    else if (pd.step === 'parallel') { delete pd.choices[pid]; if (s.players.every(x => pd.choices[x.pid] !== undefined || !x.hand.length)) resolveParallel(s, ctx); }
    else if (pd.key === 'matanot_laevyonim' && pd.step !== 'choose') finishAction(s, ctx);
  }
  if (wasTurn && !s.pending) { s.phase = 'take'; s.declared = false; s.deadline = ctx.now + s.cfg.turnMs; }
  return bump(s);
}


return { CONFIG, newGame, applyAction, tick, leave, RuleError, R };
}

module.exports = { ...make(Rules), make };
