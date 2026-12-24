const test = require('node:test');
const assert = require('node:assert');
const m = require('../lib/lab/olim');
const { dist } = m._;

// RNG דטרמיניסטי לבדיקות, כמו rngOf של המנוע אבל בלי תלות בו
function rngOf(st) {
  return () => {
    st.rn = (st.rn || 0) + 1;
    let a = (st.seed ^ Math.imul(st.rn, 2654435761)) >>> 0;
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const start = (n = 2) => {
  const st = { seed: 12345, rn: 0 };
  return Object.assign(st, m.init(Array.from({ length: n }, (_, i) => ({ name: 'p' + i })), {}, rngOf(st)));
};
const correctOf = st => (st.phase === 'duel' ? st.duel.correct : st.pending.correct);
const wrongOf = st => {
  const holder = st.phase === 'duel' ? st.duel : st.pending;
  return holder.answers.find(t => t !== holder.correct);
};
// מזיז שחקן לצומת שכן ועונה נכון
function moveAndAnswer(st, idx, to) {
  m.act(st, idx, { type: 'move', to }, rngOf(st));
  m.act(st, idx, { type: 'answer', text: correctOf(st) }, rngOf(st));
}

test('olim: init gives each player a different start, all 7 junctions from Jerusalem', () => {
  const st = start(4);
  assert.deepStrictEqual(st.pos, ['dan', 'akko', 'beersheva', 'ramot']);
  assert.strictEqual(new Set(st.pos).size, 4);
  st.pos.forEach(p => assert.strictEqual(dist[p], 7));
  assert.strictEqual(st.phase, 'choose');
  assert.strictEqual(st.turn, 0);
  assert.ok(m.view(st, 0).legal.length >= 2, 'first player has legal moves');
  assert.deepStrictEqual(m.view(st, 1).legal, [], 'others get no moves');
});

test('olim: illegal moves and out-of-turn actions are rejected', () => {
  const st = start(2);
  assert.throws(() => m.act(st, 1, { type: 'move', to: 'haifa' }, rngOf(st)), /לא התור/);
  assert.throws(() => m.act(st, 0, { type: 'move', to: 'jerusalem' }, rngOf(st)), /צומת שכן/);
  assert.throws(() => m.act(st, 0, { type: 'answer', text: 'x' }, rngOf(st)), /בחרו צומת/);
  m.act(st, 0, { type: 'move', to: 'hazor' }, rngOf(st));
  assert.strictEqual(st.phase, 'question');
  assert.throws(() => m.act(st, 1, { type: 'answer', text: correctOf(st) }, rngOf(st)), /לא התור/);
  assert.throws(() => m.act(st, 0, { type: 'answer', text: 'לא תשובה' }, rngOf(st)), /אחת מהתשובות/);
});

test('olim: correct answer moves and scores, wrong answer stays and passes turn', () => {
  const st = start(2);
  moveAndAnswer(st, 0, 'hazor');
  assert.strictEqual(st.pos[0], 'hazor');
  assert.strictEqual(st.stars[0], 10);
  assert.strictEqual(st.turn, 1);
  // שחקן 1 טועה ונשאר בעכו
  m.act(st, 1, { type: 'move', to: 'haifa' }, rngOf(st));
  m.act(st, 1, { type: 'answer', text: wrongOf(st) }, rngOf(st));
  assert.strictEqual(st.pos[1], 'akko');
  assert.strictEqual(st.stars[1], 0);
  assert.strictEqual(st.turn, 0);
  assert.strictEqual(st.last.ok, false);
  assert.ok(st.last.correct, 'correct answer revealed only after answering');
});

test('olim: shortcut asks a hard question and pays 20 stars', () => {
  const st = start(2);
  st.pos[0] = 'safed';
  m.act(st, 0, { type: 'move', to: 'nazareth' }, rngOf(st)); // קיצור דרך אדום
  assert.strictEqual(st.pending.shortcut, true);
  assert.strictEqual(st.pending.level, 3);
  m.act(st, 0, { type: 'answer', text: correctOf(st) }, rngOf(st));
  assert.strictEqual(st.pos[0], 'nazareth');
  assert.strictEqual(st.stars[0], 20);
});

test('olim: hint costs 5 stars and hides two wrong answers', () => {
  const st = start(2);
  assert.throws(() => { m.act(st, 0, { type: 'move', to: 'hazor' }, rngOf(st)); m.act(st, 0, { type: 'hint' }, rngOf(st)); }, /כוכבים/);
  st.stars[0] = 12;
  m.act(st, 0, { type: 'hint' }, rngOf(st));
  assert.strictEqual(st.stars[0], 7);
  const v = m.view(st, 0);
  assert.strictEqual(v.question.hidden.length, 2);
  assert.ok(!v.question.hidden.includes(st.pending.correct), 'hint never hides the correct answer');
  assert.throws(() => m.act(st, 0, { type: 'answer', text: v.question.hidden[0] }, rngOf(st)), /אחת מהתשובות/);
  assert.throws(() => m.act(st, 0, { type: 'hint' }, rngOf(st)), /כבר השתמשתם/);
});

test('olim: view never leaks the correct answer or the question to bystanders', () => {
  const st = start(3);
  m.act(st, 0, { type: 'move', to: 'hazor' }, rngOf(st));
  const mine = JSON.stringify(m.view(st, 0));
  assert.ok(!mine.includes('"correct"'), 'no correct marker for the answerer');
  const other = m.view(st, 1);
  assert.strictEqual(other.question.answering, 0);
  assert.strictEqual(other.question.text, undefined, 'bystander does not see the question');
  assert.strictEqual(other.question.answers, undefined);
});

test('olim: landing on an occupied junction starts a duel; defender win pushes attacker back', () => {
  const st = start(2);
  st.pos[0] = 'gibeon'; st.pos[1] = 'bethel';
  moveAndAnswer(st, 0, 'bethel');
  assert.strictEqual(st.phase, 'duel', 'occupied junction blocks free passage');
  assert.strictEqual(st.duel.attacker, 0);
  assert.strictEqual(st.duel.defender, 1);
  // צופה מהצד לא רואה את שאלת הדו־קרב
  const st3 = start(3);
  st3.pos[0] = 'gibeon'; st3.pos[1] = 'bethel'; st3.pos[2] = 'dan';
  moveAndAnswer(st3, 0, 'bethel');
  assert.strictEqual(m.view(st3, 2).duel.question, null);
  assert.ok(m.view(st3, 1).duel.question.text, 'defender sees the duel question');
  assert.ok(!JSON.stringify(m.view(st3, 1)).includes('"correct"'));
  // המגן עונה נכון ראשון
  m.act(st, 1, { type: 'answer', text: correctOf(st) }, rngOf(st));
  assert.strictEqual(st.pos[0], 'gibeon', 'attacker pushed back to where he came from');
  assert.strictEqual(st.pos[1], 'bethel', 'defender keeps the junction');
  assert.strictEqual(st.stars[1], 15, 'duel winner gets +15');
  assert.strictEqual(st.phase, 'choose');
  assert.strictEqual(st.turn, 1, 'turn passes on after the duel');
});

test('olim: attacker win in duel pushes defender to a farther junction', () => {
  const st = start(2);
  st.pos[0] = 'gibeon'; st.pos[1] = 'bethel';
  moveAndAnswer(st, 0, 'bethel');
  const starsBefore = st.stars[0];
  // המגן טועה, לתוקף עדיין יש הזדמנות
  m.act(st, 1, { type: 'answer', text: wrongOf(st) }, rngOf(st));
  assert.strictEqual(st.phase, 'duel', 'duel continues after one wrong answer');
  assert.throws(() => m.act(st, 1, { type: 'answer', text: correctOf(st) }, rngOf(st)), /כבר טעיתם/);
  m.act(st, 0, { type: 'answer', text: correctOf(st) }, rngOf(st));
  assert.strictEqual(st.pos[0], 'bethel', 'attacker takes the junction');
  assert.notStrictEqual(st.pos[1], 'bethel');
  assert.ok(dist[st.pos[1]] > dist.bethel, 'defender pushed farther from Jerusalem');
  assert.notStrictEqual(st.pos[1], 'jerusalem');
  assert.strictEqual(st.stars[0], starsBefore + 15);
});

test('olim: both duelists wrong sends the attacker back', () => {
  const st = start(2);
  st.pos[0] = 'gibeon'; st.pos[1] = 'bethel';
  moveAndAnswer(st, 0, 'bethel');
  m.act(st, 0, { type: 'answer', text: wrongOf(st) }, rngOf(st));
  assert.strictEqual(st.phase, 'duel');
  m.act(st, 1, { type: 'answer', text: wrongOf(st) }, rngOf(st));
  assert.strictEqual(st.pos[0], 'gibeon');
  assert.strictEqual(st.pos[1], 'bethel');
  assert.strictEqual(st.phase, 'choose');
  assert.strictEqual(st.turn, 1);
});

test('olim: tick passes the turn on timeout and resolves a timed-out duel against the attacker', () => {
  const st = start(2);
  assert.strictEqual(m.tick(st, st.deadlineAt - 1, rngOf(st)), false);
  assert.strictEqual(m.tick(st, st.deadlineAt + 1, rngOf(st)), true);
  assert.strictEqual(st.turn, 1, 'choice timeout passes the turn');
  // דו־קרב שפג זמנו
  const st2 = start(2);
  st2.pos[0] = 'gibeon'; st2.pos[1] = 'bethel';
  moveAndAnswer(st2, 0, 'bethel');
  assert.strictEqual(st2.phase, 'duel');
  assert.strictEqual(m.tick(st2, st2.deadlineAt + 1, rngOf(st2)), true);
  assert.strictEqual(st2.pos[0], 'gibeon', 'attacker loses a timed-out duel');
  assert.strictEqual(st2.phase, 'choose');
  assert.strictEqual(st2.turn, 1);
});

test('olim: reaching Jerusalem finishes the game with a winner', () => {
  const st = start(2);
  st.pos[0] = 'gibeon';
  moveAndAnswer(st, 0, 'jerusalem');
  assert.strictEqual(st.pos[0], 'jerusalem');
  assert.ok(m.finished(st));
  assert.deepStrictEqual(m.winners(st), [0]);
  assert.strictEqual(m.deadline(st), null);
  assert.throws(() => m.act(st, 1, { type: 'move', to: 'haifa' }, rngOf(st)), /נגמר/);
});

test('olim: state survives a JSON round-trip (Firestore single string)', () => {
  const st = start(2);
  st.pos[0] = 'gibeon'; st.pos[1] = 'bethel';
  moveAndAnswer(st, 0, 'bethel');
  const revived = JSON.parse(JSON.stringify(st));
  m.act(revived, 1, { type: 'answer', text: revived.duel.correct }, rngOf(revived));
  assert.strictEqual(revived.pos[0], 'gibeon');
  assert.strictEqual(revived.phase, 'choose');
});
