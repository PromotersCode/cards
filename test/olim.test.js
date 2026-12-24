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
  // מי שלא בתור יכול לענות מהצד, אבל לא לבחור מהלך
  assert.throws(() => m.act(st, 1, { type: 'move', to: 'haifa' }, rngOf(st)), /ענו על השאלה/);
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

test('olim: everyone sees the question, but the view never leaks the correct answer', () => {
  const st = start(3);
  m.act(st, 0, { type: 'move', to: 'hazor' }, rngOf(st));
  for (const i of [0, 1, 2]) {
    const v = m.view(st, i);
    assert.ok(v.question.text, 'everyone answers, so everyone sees the question');
    assert.ok(!JSON.stringify(v).includes('"correct"'), 'no correct marker for anyone');
    assert.ok(!JSON.stringify(v).includes('sideFirst'), 'who was first correct stays hidden until resolution');
  }
  // מי שכבר ענה מהצד מסומן כענה, בלי לחשוף אם צדק
  m.act(st, 1, { type: 'answer', text: correctOf(st) }, rngOf(st));
  const v2 = m.view(st, 2);
  assert.deepStrictEqual(v2.question.answered, [1]);
  assert.strictEqual(v2.stars[1], 0, 'side reward is deferred so stars do not leak correctness');
  assert.strictEqual(m.view(st, 1).question.myAnswered, true);
});

test('olim: landing on an occupied junction starts a duel; defender win pushes attacker back', () => {
  const st = start(2);
  st.pos[0] = 'gibeon'; st.pos[1] = 'bethel';
  moveAndAnswer(st, 0, 'bethel');
  assert.strictEqual(st.phase, 'duel', 'occupied junction blocks free passage');
  assert.strictEqual(st.duel.attacker, 0);
  assert.strictEqual(st.duel.defender, 1);
  // צופה מהצד רואה את שאלת הדו־קרב ויכול לענות מהצד, בלי סימון תשובה נכונה
  const st3 = start(3);
  st3.pos[0] = 'gibeon'; st3.pos[1] = 'bethel'; st3.pos[2] = 'dan';
  moveAndAnswer(st3, 0, 'bethel');
  assert.ok(m.view(st3, 2).duel.question.text, 'spectator sees the duel question');
  assert.ok(!JSON.stringify(m.view(st3, 2)).includes('"correct"'));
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

test('olim: everyone answers — side correct earns stars, first correct earns a blockade token', () => {
  const st = start(3);
  m.act(st, 0, { type: 'move', to: 'hazor' }, rngOf(st));
  // שחקן 2 עונה נכון ראשון מהצד, שחקן 1 טועה, ואז הפעיל מכריע
  m.act(st, 2, { type: 'answer', text: correctOf(st) }, rngOf(st));
  m.act(st, 1, { type: 'answer', text: wrongOf(st) }, rngOf(st));
  assert.throws(() => m.act(st, 2, { type: 'answer', text: correctOf(st) }, rngOf(st)), /כבר עניתם/);
  assert.strictEqual(st.stars[2], 0, 'no reward before resolution');
  m.act(st, 0, { type: 'answer', text: wrongOf(st) }, rngOf(st));
  assert.strictEqual(st.stars[2], 5, 'side correct +5 even though the active player was wrong');
  assert.strictEqual(st.tokens[2], true, 'first side correct earns the token');
  assert.strictEqual(st.stars[1], 0);
  assert.strictEqual(st.tokens[1], false);
  assert.strictEqual(st.pos[0], 'dan', 'active answer still decides the move');
  // אסימון שני לא ניתן למי שכבר מחזיק אחד
  m.act(st, 1, { type: 'move', to: 'haifa' }, rngOf(st));
  m.act(st, 2, { type: 'answer', text: correctOf(st) }, rngOf(st));
  m.act(st, 0, { type: 'answer', text: correctOf(st) }, rngOf(st));
  m.act(st, 1, { type: 'answer', text: correctOf(st) }, rngOf(st));
  assert.strictEqual(st.stars[2], 10);
  assert.strictEqual(st.stars[0], 5, 'second side correct also earns stars');
  assert.strictEqual(st.tokens[0], false, 'token goes to the first correct only');
});

test('olim: brave mode asks harder, correct takes an extra step, wrong costs stars', () => {
  const st = start(2);
  st.stars[0] = 20;
  m.act(st, 0, { type: 'move', to: 'hazor', brave: true }, rngOf(st));
  assert.strictEqual(st.pending.brave, true);
  assert.ok(st.pending.level >= 2, 'brave question is one level harder');
  m.act(st, 0, { type: 'answer', text: correctOf(st) }, rngOf(st));
  assert.ok(dist[st.pos[0]] < dist.hazor, 'extra step toward Jerusalem after landing');
  assert.notStrictEqual(st.pos[0], 'hazor');
  assert.strictEqual(st.turn, 1);
  // טעות במצב מעז עולה 5 כוכבים, לא מתחת ל־0
  const st2 = start(2);
  st2.stars[0] = 3;
  m.act(st2, 0, { type: 'move', to: 'hazor', brave: true }, rngOf(st2));
  m.act(st2, 0, { type: 'answer', text: wrongOf(st2) }, rngOf(st2));
  assert.strictEqual(st2.pos[0], 'dan');
  assert.strictEqual(st2.stars[0], 0, 'brave penalty capped at current stars');
  // מעז לתוך צומת תפוס: דו־קרב כרגיל, בלי צעד נוסף
  const st3 = start(2);
  st3.pos[0] = 'gibeon'; st3.pos[1] = 'bethel';
  m.act(st3, 0, { type: 'move', to: 'bethel', brave: true }, rngOf(st3));
  m.act(st3, 0, { type: 'answer', text: correctOf(st3) }, rngOf(st3));
  assert.strictEqual(st3.phase, 'duel');
  assert.strictEqual(st3.pos[0], 'bethel');
});

test('olim: blockade token placement rules and expiry at owner next turn', () => {
  const st = start(2);
  assert.throws(() => m.act(st, 0, { type: 'block', to: 'hazor' }, rngOf(st)), /אין לכם אסימון/);
  st.tokens[0] = true;
  assert.throws(() => m.act(st, 0, { type: 'block', to: 'jerusalem' }, rngOf(st)), /צומת שכן/);
  assert.throws(() => m.act(st, 1, { type: 'block', to: 'haifa' }, rngOf(st)), /לא התור/);
  m.act(st, 0, { type: 'block', to: 'hazor' }, rngOf(st));
  assert.strictEqual(st.tokens[0], false, 'token consumed');
  assert.deepStrictEqual(st.blocks, [{ node: 'hazor', owner: 0 }]);
  assert.strictEqual(st.turn, 0, 'placing a blockade does not consume the turn');
  assert.strictEqual(st.phase, 'choose');
  const v = m.view(st, 0);
  assert.strictEqual(v.legal.find(x => x.to === 'hazor').blockOwner, 0);
  assert.deepStrictEqual(v.blockTargets, [], 'no second blockade while one is active');
  // אסור לחסום ליד ירושלים או צומת תפוס
  const st2 = start(2);
  st2.pos[0] = 'gibeon'; st2.tokens[0] = true;
  assert.throws(() => m.act(st2, 0, { type: 'block', to: 'jerusalem' }, rngOf(st2)), /אי אפשר לחסום/);
  assert.throws(() => m.act(st2, 0, { type: 'block', to: 'bethel' }, rngOf(st2)), /אי אפשר לחסום/, 'dist 1 from Jerusalem is protected');
  st2.pos[1] = 'beit_horon';
  assert.throws(() => m.act(st2, 0, { type: 'block', to: 'beit_horon' }, rngOf(st2)), /שחקן עומד/);
  // פקיעה: החסימה של שחקן 0 פגה בתחילת התור הבא שלו
  moveAndAnswer(st, 0, 'katzrin');
  assert.strictEqual(st.blocks.length, 1, 'block survives the opponent turn');
  moveAndAnswer(st, 1, 'haifa');
  assert.strictEqual(st.turn, 0);
  assert.deepStrictEqual(st.blocks, [], 'block expires when owner turn starts again');
});

test('olim: entering a blocked junction duels the owner; win breaks it, loss keeps it', () => {
  const st = start(2);
  st.pos[0] = 'dan'; st.pos[1] = 'akko';
  st.blocks = [{ node: 'hazor', owner: 1 }];
  moveAndAnswer(st, 0, 'hazor');
  assert.strictEqual(st.phase, 'duel');
  assert.strictEqual(st.duel.kind, 'block');
  assert.strictEqual(st.duel.defender, 1, 'duel is against the blockade owner, wherever they are');
  m.act(st, 0, { type: 'answer', text: correctOf(st) }, rngOf(st));
  assert.strictEqual(st.pos[0], 'hazor', 'attacker breaks through and enters');
  assert.deepStrictEqual(st.blocks, [], 'blockade removed');
  assert.strictEqual(st.pos[1], 'akko', 'owner does not move');
  // תוקף מפסיד: חוזר למקור, החסימה נשארת
  const st2 = start(2);
  st2.blocks = [{ node: 'hazor', owner: 1 }];
  moveAndAnswer(st2, 0, 'hazor');
  m.act(st2, 1, { type: 'answer', text: correctOf(st2) }, rngOf(st2));
  assert.strictEqual(st2.pos[0], 'dan');
  assert.strictEqual(st2.stars[1], 15);
  // החסימה נשארת עד פקיעתה — וכאן תור הבעלים מתחיל מיד אחרי הדו־קרב, אז היא פגה
  assert.strictEqual(st2.turn, 1);
  assert.deepStrictEqual(st2.blocks, [], 'blockade expires at owner next turn');
  // עם שלושה שחקנים החסימה שורדת את הדו־קרב עד תור הבעלים
  const st2b = start(3);
  st2b.blocks = [{ node: 'hazor', owner: 2 }];
  moveAndAnswer(st2b, 0, 'hazor');
  m.act(st2b, 2, { type: 'answer', text: correctOf(st2b) }, rngOf(st2b));
  assert.strictEqual(st2b.pos[0], 'dan');
  assert.deepStrictEqual(st2b.blocks, [{ node: 'hazor', owner: 2 }], 'blockade stays until expiry');
  // שניהם טועים: כמו הפסד תוקף
  const st3 = start(2);
  st3.blocks = [{ node: 'hazor', owner: 1 }];
  moveAndAnswer(st3, 0, 'hazor');
  m.act(st3, 0, { type: 'answer', text: wrongOf(st3) }, rngOf(st3));
  m.act(st3, 1, { type: 'answer', text: wrongOf(st3) }, rngOf(st3));
  assert.strictEqual(st3.pos[0], 'dan');
  assert.strictEqual(st3.turn, 1, 'owner turn next, blockade expires then');
});

test('olim: question bank is valid and large enough', () => {
  const { QUESTIONS } = require('../lib/lab/olim-data');
  assert.ok(QUESTIONS.length >= 180, `bank has ${QUESTIONS.length} questions`);
  const cats = new Set(['תנ"ך', 'חגים', 'שבת ומצוות', 'ירושלים והארץ', 'ידע כללי']);
  const seen = new Set();
  const levels = { 1: 0, 2: 0, 3: 0 };
  for (const q of QUESTIONS) {
    assert.strictEqual(q.length, 7, JSON.stringify(q));
    assert.ok([1, 2, 3].includes(q[0]), 'level 1-3: ' + q[2]);
    assert.ok(cats.has(q[1]), 'known category: ' + q[2]);
    assert.ok(!seen.has(q[2]), 'no duplicate question: ' + q[2]);
    seen.add(q[2]);
    assert.strictEqual(new Set(q.slice(3)).size, 4, 'four distinct answers: ' + q[2]);
    levels[q[0]]++;
  }
  assert.ok(levels[1] >= 70 && levels[3] >= 40, `level balance ${JSON.stringify(levels)}`);
});

test('olim: old-version state without new fields does not crash', () => {
  const st = start(2);
  delete st.tokens; delete st.blocks;
  m.act(st, 0, { type: 'move', to: 'hazor' }, rngOf(st));
  delete st.pending.side; delete st.pending.sideFirst;
  const v = m.view(st, 1);
  assert.ok(v.question.text);
  m.act(st, 1, { type: 'answer', text: correctOf(st) }, rngOf(st));
  m.act(st, 0, { type: 'answer', text: correctOf(st) }, rngOf(st));
  assert.strictEqual(st.pos[0], 'hazor');
  assert.strictEqual(st.tokens[1], true);
});

test('olim: full simulated game with the new mechanics ends with a winner', () => {
  const st = start(4);
  const rng = rngOf(st);
  let steps = 0;
  while (!st.over && steps++ < 5000) {
    if (st.phase === 'choose') {
      const targets = m.view(st, st.turn).blockTargets;
      if (targets.length && rng() < 0.7) { m.act(st, st.turn, { type: 'block', to: targets[0].to }, rng); continue; }
      const legal = m.view(st, st.turn).legal;
      const best = legal[0];
      m.act(st, st.turn, { type: 'move', to: best.to, brave: rng() < 0.35 }, rng);
    } else if (st.phase === 'question') {
      for (let i = 0; i < 4; i++) {
        if (i !== st.turn && rng() < 0.8) {
          m.act(st, i, { type: 'answer', text: rng() < 0.65 ? correctOf(st) : wrongOf(st) }, rng);
        }
      }
      m.act(st, st.turn, { type: 'answer', text: rng() < 0.65 ? correctOf(st) : wrongOf(st) }, rng);
    } else if (st.phase === 'duel') {
      const d = st.duel;
      for (let i = 0; i < 4; i++) {
        if (i !== d.attacker && i !== d.defender && rng() < 0.8) {
          m.act(st, i, { type: 'answer', text: rng() < 0.65 ? correctOf(st) : wrongOf(st) }, rng);
        }
      }
      for (const i of [d.attacker, d.defender]) {
        if (st.phase !== 'duel') break;
        if (!st.duel.wrong[i]) m.act(st, i, { type: 'answer', text: rng() < 0.65 ? correctOf(st) : wrongOf(st) }, rng);
      }
      if (st.phase === 'duel') m.tick(st, st.deadlineAt + 1, rng);
    }
    JSON.parse(JSON.stringify(st)); // state נשאר סריאליזבילי
  }
  assert.ok(st.over, `game ended after ${steps} steps`);
  assert.deepStrictEqual(m.winners(st), [st.winner]);
  assert.strictEqual(st.pos[st.winner], 'jerusalem');
});
