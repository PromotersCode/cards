const test = require('node:test');
const assert = require('node:assert');
const m = require('../lib/lab/olim');
const { dist, adj, computeTurns } = m._;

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
const int = (rng, n) => Math.floor(rng() * n);
const correctOf = st => (st.phase === 'duel' ? st.duel.correct : st.pending.correct);
const wrongOf = st => {
  const holder = st.phase === 'duel' ? st.duel : st.pending;
  return holder.answers.find(t => t !== holder.correct);
};
// מציב שחקן בצומת (עם ביקור רשום) ומחשב מחדש את שלטי הפנייה אם זה תורו
function place(st, idx, node) {
  st.pos[idx] = node;
  st.visited[idx] = [node];
  if (idx === st.turn && st.phase === 'start') st.turns = computeTurns(st, idx, rngOf(st));
}
// מתחיל תור ועונה (נכון כברירת מחדל); אחרי תשובה נכונה השחקן בשלב בחירת פנייה
function beginAnswer(st, idx, { brave = false, correct = true } = {}) {
  m.act(st, idx, { type: 'begin', brave }, rngOf(st));
  m.act(st, idx, { type: 'answer', text: correct ? correctOf(st) : wrongOf(st) }, rngOf(st));
}
// בוחר את הפנייה שמובילה ליעד נתון (הבדיקה רואה את מצב השרת; השחקן לא)
function turnTo(st, idx, to) {
  const t = st.turns.find(x => x.to === to);
  assert.ok(t, `פנייה ל${to} מוצעת ב${st.pos[idx]}: ${JSON.stringify(st.turns)}`);
  m.act(st, idx, { type: 'turn', dir: t.dir }, rngOf(st));
}
// תור מלא: שאלה נכונה ואז פנייה ליעד
function moveTurn(st, idx, to, opts) {
  beginAnswer(st, idx, opts);
  turnTo(st, idx, to);
}

test('olim: init starts in start phase with hidden turns including a closer one', () => {
  const st = start(4);
  assert.deepStrictEqual(st.pos, ['dan', 'akko', 'beersheva', 'ramot']);
  assert.strictEqual(new Set(st.pos).size, 4);
  st.pos.forEach(p => assert.strictEqual(dist[p], 7));
  assert.strictEqual(st.phase, 'start');
  assert.strictEqual(st.turn, 0);
  assert.deepStrictEqual(st.visited, st.pos.map(p => [p]));
  assert.ok(st.turns.length >= 1 && st.turns.length <= 3);
  assert.ok(st.turns.some(t => dist[t.to] === dist[st.pos[0]] - 1), 'at least one turn gets closer');
  const v = m.view(st, 0);
  assert.strictEqual(v.turns.length, st.turns.length, 'signs are visible to everyone');
  assert.strictEqual(m.view(st, 1).turns.length, st.turns.length);
  assert.strictEqual(v.brave, false);
  assert.strictEqual(v.turnsLeft, 0);
});

test('olim: computeTurns always offers a closer turn, at most 3, with sane dirs', () => {
  const { NODES } = require('../lib/lab/olim-data');
  for (const [id] of NODES) {
    if (id === 'jerusalem') continue;
    for (let seed = 1; seed <= 25; seed++) {
      const fake = { pos: [id], seed, rn: 0 };
      const turns = computeTurns(fake, 0, rngOf(fake));
      assert.strictEqual(turns.length, Math.min(3, adj[id].length), `${id} offers up to 3 turns`);
      assert.ok(turns.some(t => dist[t.to] === dist[id] - 1), `${id} always has a closer turn`);
      assert.strictEqual(new Set(turns.map(t => t.to)).size, turns.length, 'no duplicate targets');
      const dirs = turns.map(t => t.dir);
      const expected = turns.length === 1 ? ['straight']
        : turns.length === 2 ? ['left', 'right'] : ['left', 'straight', 'right'];
      assert.deepStrictEqual(dirs, expected, `${id} dirs by count`);
      // כשיש יותר משלושה שכנים וקיצור דרך — הוא תמיד בין המוצעים
      if (adj[id].length > 3 && adj[id].some(e => e.shortcut)) {
        assert.ok(turns.some(t => t.shortcut), `${id} shortcut is always offered`);
      }
    }
    // בלי rng: דטרמיניסטי ועדיין מבטיח פנייה מקרבת (לתאימות חדרים ישנים)
    const det1 = computeTurns({ pos: [id] }, 0, null);
    const det2 = computeTurns({ pos: [id] }, 0, null);
    assert.deepStrictEqual(det1, det2);
    assert.ok(det1.some(t => dist[t.to] === dist[id] - 1), `${id} deterministic closer turn`);
  }
  // כיוונים לפי מיקום יחסי: מדן חצור משמאל (dx שלילי) וקצרין מימין
  const dan = computeTurns({ pos: ['dan'] }, 0, null);
  assert.deepStrictEqual(dan.map(t => [t.dir, t.to]), [['left', 'hazor'], ['right', 'katzrin']]);
  // שכן אחד בלבד = ישר
  assert.deepStrictEqual(computeTurns({ pos: ['ramot'] }, 0, null).map(t => t.dir), ['straight']);
});

test('olim: flow is begin -> question -> turn; out-of-turn and wrong-phase actions rejected', () => {
  const st = start(2);
  assert.throws(() => m.act(st, 1, { type: 'begin' }, rngOf(st)), /לא התור/);
  assert.throws(() => m.act(st, 0, { type: 'turn', dir: 'left' }, rngOf(st)), /קודם עונים/);
  assert.throws(() => m.act(st, 0, { type: 'answer', text: 'x' }, rngOf(st)), /קודם עונים/);
  assert.throws(() => m.act(st, 0, { type: 'move', to: 'hazor' }, rngOf(st)), /קודם עונים/, 'old move action is gone');
  m.act(st, 0, { type: 'begin', brave: false }, rngOf(st));
  assert.strictEqual(st.phase, 'question');
  assert.ok(st.pending.text && !('to' in st.pending), 'question has no destination');
  assert.throws(() => m.act(st, 0, { type: 'turn', dir: 'left' }, rngOf(st)), /ענו על השאלה/);
  assert.throws(() => m.act(st, 0, { type: 'begin' }, rngOf(st)), /ענו על השאלה/);
  assert.throws(() => m.act(st, 0, { type: 'answer', text: 'לא תשובה' }, rngOf(st)), /אחת מהתשובות/);
  m.act(st, 0, { type: 'answer', text: correctOf(st) }, rngOf(st));
  assert.strictEqual(st.phase, 'turn', 'correct answer opens the turn choice');
  assert.strictEqual(st.turnsLeft, 1);
  assert.strictEqual(st.pos[0], 'dan', 'still at the junction until a turn is chosen');
  assert.throws(() => m.act(st, 1, { type: 'turn', dir: 'left' }, rngOf(st)), /לא התור/);
  assert.throws(() => m.act(st, 0, { type: 'turn', dir: 'straight' }, rngOf(st)), /אין פנייה כזו/, 'dan has no straight');
  assert.throws(() => m.act(st, 0, { type: 'answer', text: 'x' }, rngOf(st)), /בחרו פנייה/);
  m.act(st, 0, { type: 'turn', dir: 'right' }, rngOf(st));
  assert.strictEqual(st.pos[0], 'katzrin');
  assert.strictEqual(st.phase, 'start');
  assert.strictEqual(st.turn, 1);
  assert.ok(st.turns.some(t => dist[t.to] === dist[st.pos[1]] - 1), 'next player signs computed');
});

test('olim: wrong answer stays and passes turn; correct scores and reveals closer/distLeft after the turn', () => {
  const st = start(2);
  beginAnswer(st, 0, { correct: false });
  assert.strictEqual(st.pos[0], 'dan');
  assert.strictEqual(st.stars[0], 0);
  assert.strictEqual(st.turn, 1);
  assert.strictEqual(st.phase, 'start');
  assert.strictEqual(st.last.ok, false);
  assert.ok(st.last.correct, 'correct answer revealed only after answering');
  assert.ok(!('to' in st.last), 'last carries no node id');
  // שחקן 1 עונה נכון ופונה שמאלה מעכו לחיפה: התקרב, נשארו 6
  moveTurn(st, 1, 'haifa');
  assert.strictEqual(st.pos[1], 'haifa');
  assert.strictEqual(st.stars[1], 10);
  assert.deepStrictEqual(
    { kind: st.last.kind, by: st.last.by, from: st.last.from, toName: st.last.toName, closer: st.last.closer, distLeft: st.last.distLeft, dir: st.last.dir, shortcut: st.last.shortcut },
    { kind: 'turn', by: 1, from: 'עכו', toName: 'חיפה', closer: true, distLeft: 6, dir: 'left', shortcut: false });
  assert.ok(st.notes.some(n => n.includes('התקרבת') && n.includes('חיפה') && n.includes('6')), 'note reveals closer + remaining');
  // פנייה שמרחיקה: מקצרין חזרה לדן
  const st2 = start(2);
  place(st2, 0, 'katzrin');
  moveTurn(st2, 0, 'dan');
  assert.strictEqual(st2.last.closer, false);
  assert.strictEqual(st2.last.distLeft, 7);
  assert.ok(st2.notes.some(n => n.includes('התרחקת') && n.includes('דן')));
  // פנייה באותו מרחק: מדן לחצור (שניהם 7)
  const st3 = start(2);
  moveTurn(st3, 0, 'hazor');
  assert.strictEqual(st3.last.closer, false);
  assert.strictEqual(st3.last.distLeft, 7);
  assert.ok(st3.notes.some(n => n.includes('באותו מרחק')));
  // רצף תשובות נכונות נותן בונוס
  const st4 = start(2);
  moveTurn(st4, 0, 'katzrin');
  beginAnswer(st4, 1, { correct: false });
  moveTurn(st4, 0, 'tiberias');
  assert.strictEqual(st4.streak[0], 2);
  assert.strictEqual(st4.stars[0], 10 + 12, 'second correct in a row pays +2 streak bonus');
});

test('olim: view hides turn destinations until visited; no pos/goal/legal/blockTargets', () => {
  const st = start(3);
  for (const i of [0, 1, 2]) {
    const v = m.view(st, i);
    for (const gone of ['pos', 'goal', 'legal', 'blockTargets']) {
      assert.ok(!(gone in v), `view has no ${gone}`);
    }
    for (const t of v.turns) {
      assert.deepStrictEqual(Object.keys(t).sort(), ['blockOwner', 'dir', 'shortcut', 'visitedName']);
      assert.strictEqual(t.visitedName, null, 'unvisited destination stays hidden');
    }
    const json = JSON.stringify(v);
    assert.ok(!json.includes('"to":') && !json.includes('"dist":'), 'no target/dist leaked');
    assert.ok(!json.includes('חצור') && !json.includes('קצרין'), 'unvisited target names absent');
  }
  // אחרי ביקור בחצור וחזרה לתור של שחקן 0, השלט לדן מציג את השם
  moveTurn(st, 0, 'hazor');
  beginAnswer(st, 1, { correct: false });
  beginAnswer(st, 2, { correct: false });
  assert.strictEqual(st.turn, 0);
  const v = m.view(st, 0);
  const byDir = Object.fromEntries(v.turns.map(t => [t.dir, t.visitedName]));
  assert.ok(Object.values(byDir).includes('דן'), 'visited destination is named on the sign');
  assert.ok(Object.values(byDir).includes(null), 'unvisited destinations still hidden');
  const json = JSON.stringify(v);
  assert.ok(!json.includes('קדש') && !json.includes('צפת'), 'other target names still absent');
  // שאלה בלי יעד
  m.act(st, 0, { type: 'begin' }, rngOf(st));
  const q = m.view(st, 1).question;
  assert.deepStrictEqual(Object.keys(q).sort(),
    ['answered', 'answering', 'answers', 'brave', 'cat', 'hidden', 'hintUsed', 'myAnswered', 'text']);
  assert.ok(!('correct' in q), 'question carries no correct marker');
});

test('olim: nearMe lists players on my junction or a neighboring one', () => {
  const st = start(4);
  place(st, 1, 'hazor');   // שכן של דן
  place(st, 2, 'dan');     // אותו צומת כמו שחקן 0
  // שחקן 3 ברמות גלעד — רחוק
  assert.deepStrictEqual(m.view(st, 0).nearMe.slice().sort(), [1, 2]);
  assert.deepStrictEqual(m.view(st, 3).nearMe, []);
  assert.ok(!m.view(st, 1).nearMe.includes(1), 'nearMe excludes me');
});

test('olim: shortcut sign is marked and pays +10 extra on the turn', () => {
  const st = start(2);
  place(st, 0, 'akko');
  const v = m.view(st, 0);
  const shortcutSign = v.turns.find(t => t.shortcut);
  assert.ok(shortcutSign, 'shortcut is marked on the sign');
  assert.strictEqual(shortcutSign.visitedName, null, 'but its destination is still hidden');
  beginAnswer(st, 0);
  assert.strictEqual(st.stars[0], 10, 'correct answer pays 10');
  m.act(st, 0, { type: 'turn', dir: shortcutSign.dir }, rngOf(st));
  assert.strictEqual(st.pos[0], 'zippori');
  assert.strictEqual(st.stars[0], 20, 'shortcut turn pays +10 more');
  assert.strictEqual(st.last.shortcut, true);
  assert.strictEqual(st.last.closer, true);
});

test('olim: question level follows distance, brave adds a level', () => {
  const st = start(2);
  place(st, 0, 'gibeon'); // מרחק 1 מירושלים
  m.act(st, 0, { type: 'begin', brave: false }, rngOf(st));
  assert.strictEqual(st.pending.level, 2, 'near Jerusalem base level is 2');
  const st2 = start(2);
  place(st2, 0, 'gibeon');
  m.act(st2, 0, { type: 'begin', brave: true }, rngOf(st2));
  assert.strictEqual(st2.pending.level, 3, 'brave near Jerusalem asks level 3');
  assert.strictEqual(m.view(st2, 1).brave, true);
  assert.strictEqual(m.view(st2, 1).question.brave, true);
  const st3 = start(2);
  m.act(st3, 0, { type: 'begin', brave: true }, rngOf(st3));
  assert.ok(st3.pending.level >= 2, 'brave far away is at least level 2');
});

test('olim: brave gives two turns in a row; wrong brave answer costs 5 stars', () => {
  const st = start(2);
  st.stars[0] = 20;
  beginAnswer(st, 0, { brave: true });
  assert.strictEqual(st.phase, 'turn');
  assert.strictEqual(st.turnsLeft, 2);
  turnTo(st, 0, 'katzrin');
  assert.strictEqual(st.phase, 'turn', 'brave keeps the turn for a second junction');
  assert.strictEqual(st.turn, 0);
  assert.strictEqual(st.turnsLeft, 1);
  assert.strictEqual(st.last.toName, 'קצרין');
  // שלטים חדשים מהצומת החדש, כולל חזרה לדן שכבר ביקר בו
  const v = m.view(st, 0);
  assert.ok(v.turns.some(t => t.visitedName === 'דן'));
  turnTo(st, 0, 'tiberias');
  assert.strictEqual(st.pos[0], 'tiberias');
  assert.strictEqual(st.phase, 'start');
  assert.strictEqual(st.turn, 1, 'turn passes after the second junction');
  assert.strictEqual(st.brave, false);
  assert.strictEqual(st.turnsLeft, 0);
  // טעות במצב מעז עולה 5 כוכבים, לא מתחת ל־0, ואין פניות
  const st2 = start(2);
  st2.stars[0] = 3;
  beginAnswer(st2, 0, { brave: true, correct: false });
  assert.strictEqual(st2.pos[0], 'dan');
  assert.strictEqual(st2.stars[0], 0, 'brave penalty capped at current stars');
  assert.strictEqual(st2.turn, 1);
  assert.strictEqual(st2.last.lost, 3);
  const st3 = start(2);
  st3.stars[0] = 20;
  beginAnswer(st3, 0, { brave: true, correct: false });
  assert.strictEqual(st3.stars[0], 15);
});

test('olim: hint costs 5 stars and hides two wrong answers', () => {
  const st = start(2);
  m.act(st, 0, { type: 'begin' }, rngOf(st));
  assert.throws(() => m.act(st, 0, { type: 'hint' }, rngOf(st)), /כוכבים/);
  st.stars[0] = 12;
  m.act(st, 0, { type: 'hint' }, rngOf(st));
  assert.strictEqual(st.stars[0], 7);
  const v = m.view(st, 0);
  assert.strictEqual(v.question.hidden.length, 2);
  assert.ok(!v.question.hidden.includes(st.pending.correct), 'hint never hides the correct answer');
  assert.throws(() => m.act(st, 0, { type: 'answer', text: v.question.hidden[0] }, rngOf(st)), /אחת מהתשובות/);
  assert.throws(() => m.act(st, 0, { type: 'hint' }, rngOf(st)), /כבר השתמשתם/);
});

test('olim: everyone answers — side correct earns stars, first correct earns a blockade token', () => {
  const st = start(3);
  m.act(st, 0, { type: 'begin' }, rngOf(st));
  // שחקן 2 עונה נכון ראשון מהצד, שחקן 1 טועה, ואז הפעיל מכריע בטעות
  m.act(st, 2, { type: 'answer', text: correctOf(st) }, rngOf(st));
  m.act(st, 1, { type: 'answer', text: wrongOf(st) }, rngOf(st));
  assert.throws(() => m.act(st, 2, { type: 'answer', text: correctOf(st) }, rngOf(st)), /כבר עניתם/);
  assert.strictEqual(st.stars[2], 0, 'no reward before resolution');
  assert.deepStrictEqual(m.view(st, 0).question.answered.slice().sort(), [1, 2]);
  assert.strictEqual(m.view(st, 2).question.myAnswered, true);
  assert.ok(!JSON.stringify(m.view(st, 1)).includes('sideFirst'), 'first correct stays hidden');
  m.act(st, 0, { type: 'answer', text: wrongOf(st) }, rngOf(st));
  assert.strictEqual(st.stars[2], 5, 'side correct +5 even though the active player was wrong');
  assert.strictEqual(st.tokens[2], true, 'first side correct earns the token');
  assert.strictEqual(st.stars[1], 0);
  assert.strictEqual(st.tokens[1], false);
  assert.strictEqual(st.pos[0], 'dan', 'active answer still decides');
  // אסימון שני לא ניתן למי שכבר מחזיק אחד; התגמול ניתן כשהפעיל עונה נכון, לפני הפנייה
  m.act(st, 1, { type: 'begin' }, rngOf(st));
  m.act(st, 2, { type: 'answer', text: correctOf(st) }, rngOf(st));
  m.act(st, 0, { type: 'answer', text: correctOf(st) }, rngOf(st));
  m.act(st, 1, { type: 'answer', text: correctOf(st) }, rngOf(st));
  assert.strictEqual(st.phase, 'turn');
  assert.strictEqual(st.stars[2], 10);
  assert.strictEqual(st.stars[0], 5, 'second side correct also earns stars');
  assert.strictEqual(st.tokens[0], false, 'token goes to the first correct only');
});

test('olim: blockade by direction, generic error for every target failure, expiry at owner next turn', () => {
  const st = start(2);
  assert.throws(() => m.act(st, 0, { type: 'block', dir: 'left' }, rngOf(st)), /אין לכם אסימון/);
  st.tokens[0] = true;
  assert.throws(() => m.act(st, 1, { type: 'block', dir: 'left' }, rngOf(st)), /לא התור/);
  assert.throws(() => m.act(st, 0, { type: 'block', dir: 'straight' }, rngOf(st)),
    /אי אפשר לחסום את הפנייה הזו/, 'unoffered direction gets the generic error');
  assert.strictEqual(st.tokens[0], true, 'failed block keeps the token');
  m.act(st, 0, { type: 'block', dir: 'left' }, rngOf(st)); // חוסם את הפנייה לחצור, בלי לדעת
  assert.strictEqual(st.tokens[0], false, 'token consumed');
  assert.deepStrictEqual(st.blocks, [{ node: 'hazor', owner: 0 }]);
  assert.deepStrictEqual(st.last, { kind: 'block-placed', by: 0, dir: 'left' });
  assert.ok(st.notes.some(n => n === '🧱 p0 חסם/ה פנייה בצומת דן'), 'note names only the current junction');
  assert.strictEqual(st.turn, 0, 'placing a blockade does not consume the turn');
  assert.strictEqual(st.phase, 'start');
  const v = m.view(st, 1);
  assert.deepStrictEqual(v.blocks, [{ owner: 0 }], 'view blocks carry owner only');
  assert.strictEqual(v.turns.find(t => t.dir === 'left').blockOwner, 0, 'blocked sign shows the owner');
  assert.strictEqual(v.turns.find(t => t.dir === 'left').visitedName, null, 'destination still hidden');
  // חסימה שנייה = אותה שגיאה גנרית
  st.tokens[0] = true;
  assert.throws(() => m.act(st, 0, { type: 'block', dir: 'right' }, rngOf(st)), /אי אפשר לחסום את הפנייה הזו/);
  st.tokens[0] = false;
  // פקיעה: החסימה של שחקן 0 פגה בתחילת התור הבא שלו
  moveTurn(st, 0, 'katzrin');
  assert.strictEqual(st.blocks.length, 1, 'block survives the opponent turn');
  moveTurn(st, 1, 'haifa');
  assert.strictEqual(st.turn, 0);
  assert.deepStrictEqual(st.blocks, [], 'block expires when owner turn starts again');
  // אסור לחסום ירושלים / דרך אחרונה / צומת תפוס / צומת חסום — הכל גנרי
  const generic = /אי אפשר לחסום את הפנייה הזו/;
  const st2 = start(2);
  place(st2, 0, 'gibeon');
  st2.tokens[0] = true;
  const dirTo = to => st2.turns.find(t => t.to === to)?.dir;
  assert.throws(() => m.act(st2, 0, { type: 'block', dir: dirTo('jerusalem') }, rngOf(st2)), generic);
  if (dirTo('bethel')) {
    assert.throws(() => m.act(st2, 0, { type: 'block', dir: dirTo('bethel') }, rngOf(st2)), generic, 'dist 1 is protected');
  }
  const st3 = start(2);
  place(st3, 1, 'hazor');
  st3.tokens[0] = true;
  assert.throws(() => m.act(st3, 0, { type: 'block', dir: 'left' }, rngOf(st3)), generic, 'occupied target');
  const st4 = start(2);
  st4.blocks = [{ node: 'hazor', owner: 1 }];
  st4.tokens[0] = true;
  assert.throws(() => m.act(st4, 0, { type: 'block', dir: 'left' }, rngOf(st4)), generic, 'already blocked target');
  // חסימה גם בשלב השאלה, אבל לא בשלב הפנייה
  const st5 = start(2);
  st5.tokens[0] = true;
  m.act(st5, 0, { type: 'begin' }, rngOf(st5));
  m.act(st5, 0, { type: 'block', dir: 'left' }, rngOf(st5));
  assert.deepStrictEqual(st5.blocks, [{ node: 'hazor', owner: 0 }]);
  m.act(st5, 0, { type: 'answer', text: correctOf(st5) }, rngOf(st5));
  st5.tokens[0] = true;
  assert.throws(() => m.act(st5, 0, { type: 'block', dir: 'right' }, rngOf(st5)), /בחרו פנייה/);
  // פנייה לתוך החסימה של עצמך עוברת חופשי
  turnTo(st5, 0, 'hazor');
  assert.strictEqual(st5.pos[0], 'hazor');
  assert.strictEqual(st5.phase, 'start');
});

test('olim: landing on an occupied junction starts a duel; defender win pushes attacker back', () => {
  const st = start(3);
  place(st, 0, 'gibeon'); place(st, 1, 'bethel');
  st.turns = [{ dir: 'straight', to: 'bethel', shortcut: false }]; // כופה את הפנייה לבדיקה
  moveTurn(st, 0, 'bethel');
  assert.strictEqual(st.phase, 'duel', 'occupied junction blocks free passage');
  assert.strictEqual(st.duel.attacker, 0);
  assert.strictEqual(st.duel.defender, 1);
  assert.deepStrictEqual(m.view(st, 2).turns, [], 'no signs during a duel');
  // צופה מהצד רואה את שאלת הדו־קרב ויכול לענות מהצד, בלי סימון תשובה נכונה
  assert.ok(m.view(st, 2).duel.question.text, 'spectator sees the duel question');
  assert.ok(!JSON.stringify(m.view(st, 2)).includes('"correct"'));
  assert.ok(m.view(st, 1).duel.question.text, 'defender sees the duel question');
  m.act(st, 2, { type: 'answer', text: correctOf(st) }, rngOf(st));
  // המגן עונה נכון ראשון
  m.act(st, 1, { type: 'answer', text: correctOf(st) }, rngOf(st));
  assert.strictEqual(st.pos[0], 'gibeon', 'attacker pushed back to where he came from');
  assert.strictEqual(st.pos[1], 'bethel', 'defender keeps the junction');
  assert.strictEqual(st.stars[1], 15, 'duel winner gets +15');
  assert.strictEqual(st.stars[2], 5, 'side correct in duel earns stars');
  assert.strictEqual(st.tokens[2], true, 'first side correct in duel earns the token');
  assert.strictEqual(st.phase, 'start');
  assert.strictEqual(st.turn, 1, 'turn passes on after the duel');
  assert.strictEqual(st.last.kind, 'duel-end');
  assert.strictEqual(st.last.loserToName, 'גבעון');
  assert.ok(!('loserTo' in st.last) && !('node' in st.last), 'duel-end last has names, not node ids');
});

test('olim: attacker win in duel pushes defender to a farther junction; both wrong sends attacker back', () => {
  const st = start(2);
  place(st, 0, 'gibeon'); place(st, 1, 'bethel');
  st.turns = [{ dir: 'straight', to: 'bethel', shortcut: false }];
  moveTurn(st, 0, 'bethel');
  const starsBefore = st.stars[0];
  m.act(st, 1, { type: 'answer', text: wrongOf(st) }, rngOf(st));
  assert.strictEqual(st.phase, 'duel', 'duel continues after one wrong answer');
  assert.throws(() => m.act(st, 1, { type: 'answer', text: correctOf(st) }, rngOf(st)), /כבר טעיתם/);
  m.act(st, 0, { type: 'answer', text: correctOf(st) }, rngOf(st));
  assert.strictEqual(st.pos[0], 'bethel', 'attacker takes the junction');
  assert.notStrictEqual(st.pos[1], 'bethel');
  assert.ok(dist[st.pos[1]] > dist.bethel, 'defender pushed farther from Jerusalem');
  assert.notStrictEqual(st.pos[1], 'jerusalem');
  assert.ok(st.visited[1].includes(st.pos[1]), 'pushed defender has visited the retreat junction');
  assert.strictEqual(st.stars[0], starsBefore + 15);
  assert.strictEqual(st.last.loserToName, m.view(st, 0).posNames[1]);
  // שניהם טועים
  const st2 = start(2);
  place(st2, 0, 'gibeon'); place(st2, 1, 'bethel');
  st2.turns = [{ dir: 'straight', to: 'bethel', shortcut: false }];
  moveTurn(st2, 0, 'bethel');
  m.act(st2, 0, { type: 'answer', text: wrongOf(st2) }, rngOf(st2));
  assert.strictEqual(st2.phase, 'duel');
  m.act(st2, 1, { type: 'answer', text: wrongOf(st2) }, rngOf(st2));
  assert.strictEqual(st2.pos[0], 'gibeon');
  assert.strictEqual(st2.pos[1], 'bethel');
  assert.strictEqual(st2.phase, 'start');
  assert.strictEqual(st2.turn, 1);
  // מעז לתוך צומת תפוס: דו־קרב כרגיל, בלי פנייה שנייה אחריו
  const st3 = start(2);
  place(st3, 0, 'gibeon'); place(st3, 1, 'bethel');
  st3.turns = [{ dir: 'straight', to: 'bethel', shortcut: false }];
  beginAnswer(st3, 0, { brave: true });
  assert.strictEqual(st3.turnsLeft, 2);
  turnTo(st3, 0, 'bethel');
  assert.strictEqual(st3.phase, 'duel');
  m.act(st3, 0, { type: 'answer', text: correctOf(st3) }, rngOf(st3));
  assert.strictEqual(st3.phase, 'start');
  assert.strictEqual(st3.turn, 1, 'no second brave turn after a duel');
});

test('olim: entering a blocked junction duels the owner; win breaks it, loss keeps it', () => {
  const st = start(2);
  st.blocks = [{ node: 'hazor', owner: 1 }];
  assert.strictEqual(m.view(st, 0).turns.find(t => t.dir === 'left').blockOwner, 1);
  moveTurn(st, 0, 'hazor');
  assert.strictEqual(st.phase, 'duel');
  assert.strictEqual(st.duel.kind, 'block');
  assert.strictEqual(st.duel.defender, 1, 'duel is against the blockade owner, wherever they are');
  m.act(st, 0, { type: 'answer', text: correctOf(st) }, rngOf(st));
  assert.strictEqual(st.pos[0], 'hazor', 'attacker breaks through and enters');
  assert.deepStrictEqual(st.blocks, [], 'blockade removed');
  assert.strictEqual(st.pos[1], 'akko', 'owner does not move');
  assert.strictEqual(st.last.block, true);
  assert.strictEqual(st.last.loserToName, 'חצור');
  // תוקף מפסיד: חוזר למקור, החסימה נשארת עד פקיעתה בתור הבעלים
  const st2 = start(3);
  st2.blocks = [{ node: 'hazor', owner: 2 }];
  moveTurn(st2, 0, 'hazor');
  m.act(st2, 2, { type: 'answer', text: correctOf(st2) }, rngOf(st2));
  assert.strictEqual(st2.pos[0], 'dan');
  assert.strictEqual(st2.stars[2], 15);
  assert.deepStrictEqual(st2.blocks, [{ node: 'hazor', owner: 2 }], 'blockade stays until expiry');
  assert.strictEqual(st2.last.loserToName, 'דן');
  // שניהם טועים: כמו הפסד תוקף
  const st3 = start(2);
  st3.blocks = [{ node: 'hazor', owner: 1 }];
  moveTurn(st3, 0, 'hazor');
  m.act(st3, 0, { type: 'answer', text: wrongOf(st3) }, rngOf(st3));
  m.act(st3, 1, { type: 'answer', text: wrongOf(st3) }, rngOf(st3));
  assert.strictEqual(st3.pos[0], 'dan');
  assert.strictEqual(st3.turn, 1, 'owner turn next, blockade expires then');
  assert.deepStrictEqual(st3.blocks, []);
});

test('olim: tick passes the turn on timeout in start/question/turn and resolves a timed-out duel', () => {
  // start
  const st = start(2);
  assert.strictEqual(m.tick(st, st.deadlineAt - 1, rngOf(st)), false);
  assert.strictEqual(m.tick(st, st.deadlineAt + 1, rngOf(st)), true);
  assert.strictEqual(st.turn, 1, 'start timeout passes the turn');
  assert.strictEqual(st.phase, 'start');
  assert.ok(st.turns.some(t => dist[t.to] === dist[st.pos[1]] - 1), 'signs computed for next player');
  // question: תשובות צד מתוגמלות, הפעיל לא זז
  const st2 = start(3);
  m.act(st2, 0, { type: 'begin' }, rngOf(st2));
  m.act(st2, 2, { type: 'answer', text: correctOf(st2) }, rngOf(st2));
  assert.strictEqual(m.tick(st2, st2.deadlineAt + 1, rngOf(st2)), true);
  assert.strictEqual(st2.turn, 1);
  assert.strictEqual(st2.pos[0], 'dan');
  assert.strictEqual(st2.stars[2], 5, 'side reward paid on question timeout');
  assert.strictEqual(st2.tokens[2], true);
  // turn: ענה נכון אבל לא בחר פנייה בזמן
  const st3 = start(2);
  beginAnswer(st3, 0, { brave: true });
  assert.strictEqual(st3.phase, 'turn');
  assert.strictEqual(m.tick(st3, st3.deadlineAt + 1, rngOf(st3)), true);
  assert.strictEqual(st3.turn, 1, 'turn-choice timeout passes the turn');
  assert.strictEqual(st3.pos[0], 'dan');
  assert.strictEqual(st3.brave, false);
  assert.strictEqual(st3.turnsLeft, 0);
  // duel
  const st4 = start(2);
  place(st4, 0, 'gibeon'); place(st4, 1, 'bethel');
  st4.turns = [{ dir: 'straight', to: 'bethel', shortcut: false }];
  moveTurn(st4, 0, 'bethel');
  assert.strictEqual(st4.phase, 'duel');
  assert.strictEqual(m.tick(st4, st4.deadlineAt + 1, rngOf(st4)), true);
  assert.strictEqual(st4.pos[0], 'gibeon', 'attacker loses a timed-out duel');
  assert.strictEqual(st4.phase, 'start');
  assert.strictEqual(st4.turn, 1);
  assert.strictEqual(st4.last.reason, 'timeout');
  assert.strictEqual(st4.last.loserToName, 'גבעון');
});

test('olim: reaching Jerusalem finishes the game with a winner', () => {
  const st = start(2);
  place(st, 0, 'gibeon'); // הפנייה המקרבת היחידה היא ירושלים, תמיד מוצעת
  assert.ok(st.turns.some(t => t.to === 'jerusalem'));
  moveTurn(st, 0, 'jerusalem');
  assert.strictEqual(st.pos[0], 'jerusalem');
  assert.strictEqual(st.phase, 'over');
  assert.strictEqual(st.last.toName, 'ירושלים');
  assert.strictEqual(st.last.closer, true);
  assert.strictEqual(st.last.distLeft, 0);
  assert.ok(m.finished(st));
  assert.deepStrictEqual(m.winners(st), [0]);
  assert.strictEqual(m.deadline(st), null);
  assert.deepStrictEqual(m.view(st, 1).turns, []);
  assert.throws(() => m.act(st, 1, { type: 'begin' }, rngOf(st)), /נגמר/);
});

test('olim: state survives a JSON round-trip (Firestore single string)', () => {
  const st = start(2);
  place(st, 0, 'gibeon'); place(st, 1, 'bethel');
  st.turns = [{ dir: 'straight', to: 'bethel', shortcut: false }];
  moveTurn(st, 0, 'bethel');
  const revived = JSON.parse(JSON.stringify(st));
  m.act(revived, 1, { type: 'answer', text: revived.duel.correct }, rngOf(revived));
  assert.strictEqual(revived.pos[0], 'gibeon');
  assert.strictEqual(revived.phase, 'start');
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

test('olim: old-version state mid-game migrates to start without crashing', () => {
  // חדר ישן בשלב 'choose', בלי visited/turns/tokens/blocks
  const st = start(2);
  st.pos = ['hazor', 'haifa'];
  st.phase = 'choose';
  st.pending = null;
  delete st.visited; delete st.turns; delete st.tokens; delete st.blocks;
  delete st.brave; delete st.turnsLeft;
  const v = m.view(st, 0);
  assert.strictEqual(v.phase, 'start');
  assert.deepStrictEqual(st.visited, [['hazor'], ['haifa']], 'visited filled from positions');
  assert.strictEqual(st.pending, null);
  assert.ok(st.turns.some(t => dist[t.to] === dist.hazor - 1), 'migrated signs include a closer turn');
  assert.strictEqual(v.turns.length, st.turns.length);
  moveTurn(st, 0, 'safed'); // המשחק ממשיך כרגיל
  assert.strictEqual(st.pos[0], 'safed');
  // חדר ישן באמצע שאלה עם pending.to
  const st2 = start(2);
  st2.phase = 'question';
  st2.pending = {
    from: 'dan', to: 'hazor', shortcut: false, brave: false, level: 1,
    cat: 'x', text: 'y', answers: ['a', 'b', 'c', 'd'], correct: 'a', hidden: {}, hintUsed: {},
  };
  delete st2.visited; delete st2.turns;
  const v2 = m.view(st2, 1);
  assert.strictEqual(v2.phase, 'start', 'old question is discarded, turn restarts');
  assert.strictEqual(st2.pending, null);
  assert.strictEqual(v2.question, null);
  assert.ok(st2.turns.length >= 1);
  m.act(st2, 0, { type: 'begin' }, rngOf(st2));
  assert.strictEqual(st2.phase, 'question');
  // דו־קרב ישן נשמר
  const st3 = start(2);
  place(st3, 0, 'gibeon'); place(st3, 1, 'bethel');
  st3.turns = [{ dir: 'straight', to: 'bethel', shortcut: false }];
  moveTurn(st3, 0, 'bethel');
  delete st3.visited; delete st3.turns; delete st3.duel.kind;
  delete st3.duel.side; delete st3.duel.sideFirst;
  const v3 = m.view(st3, 0);
  assert.strictEqual(v3.phase, 'duel');
  assert.strictEqual(v3.duel.kind, 'occupant');
  m.act(st3, 1, { type: 'answer', text: correctOf(st3) }, rngOf(st3));
  assert.strictEqual(st3.pos[0], 'gibeon');
  assert.strictEqual(st3.phase, 'start');
});

test('olim: full simulated game, turns chosen randomly from the view only, ends with a winner', () => {
  const st = start(4);
  const rng = rngOf(st);
  let steps = 0;
  while (!st.over && steps++ < 20000) {
    if (st.phase === 'start') {
      const v = m.view(st, st.turn);
      if (v.tokens[st.turn] && rng() < 0.7) {
        // חוסם פנייה אקראית מהשלטים; כישלון גנרי הוא חלק מהמשחק
        try { m.act(st, st.turn, { type: 'block', dir: v.turns[int(rng, v.turns.length)].dir }, rng); } catch (e) { assert.ok(e.isUser); }
      }
      m.act(st, st.turn, { type: 'begin', brave: rng() < 0.35 }, rng);
    } else if (st.phase === 'question') {
      for (let i = 0; i < 4; i++) {
        if (i !== st.turn && rng() < 0.8) {
          m.act(st, i, { type: 'answer', text: rng() < 0.65 ? correctOf(st) : wrongOf(st) }, rng);
        }
      }
      m.act(st, st.turn, { type: 'answer', text: rng() < 0.65 ? correctOf(st) : wrongOf(st) }, rng);
    } else if (st.phase === 'turn') {
      // בחירת פנייה אקראית מה-view בלבד, בלי לדעת לאן היא מובילה
      const v = m.view(st, st.turn);
      assert.ok(v.turns.length >= 1);
      m.act(st, st.turn, { type: 'turn', dir: v.turns[int(rng, v.turns.length)].dir }, rng);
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
    if (steps % 100 === 0) JSON.parse(JSON.stringify(st)); // state נשאר סריאליזבילי
  }
  assert.ok(st.over, `game ended after ${steps} steps`);
  assert.deepStrictEqual(m.winners(st), [st.winner]);
  assert.strictEqual(st.pos[st.winner], 'jerusalem');
});
