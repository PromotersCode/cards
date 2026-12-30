const test = require('node:test');
const assert = require('node:assert');
const { MODS } = require('../lib/lab/engine');
const { rngOf } = require('../lib/lab/rng');
const m = MODS['lab-paradox'], { solve, CLAIMS, DECK, EASY_DECK, botMove, moves } = m._;

const start = (n, opts = {}, seed = 7) => { const s = { seed, rn: 0 }; return Object.assign(s, m.init(Array.from({ length: n }, (_, i) => ({ name: 'p' + i })), opts, rngOf(s))); };
const st = (...ids) => { const r = solve(ids); return r.count ? r.st.join('') : null; };
const setup = (row, hand, n = 2) => { const s = start(n); s.turn = 0; s.row = row.map(id => ({ id, by: 1 })); s.hands[0] = hand; return s; };
const put = (s, card, at, call) => m.act(s, s.turn, { type: 'place', card, at, call, round: s.round, played: s.played }, rngOf(s));

test('פרדוקס: אמת, שקר, תלוי וסתירה', () => {
  assert.equal(st('rt'), 'F', 'אין שכן מימין');
  assert.equal(st('even'), 'T', 'אפס קלפי אמת אחרים הוא זוגי');
  assert.equal(st('few'), null, 'פרדוקס השקרן: קלף אחד שטוען שיש יותר שקר');
  assert.equal(st('lf', 'rf'), '??', 'שניים שמאשימים זה את זה');
  assert.equal(solve(['lf', 'rf']).count, 2);
  assert.equal(st('lt', 'rf'), null, 'אמת שמצביעה על שקרן שמכחיש');
  assert.equal(st('rt', 'rf'), 'FT', 'מקום 0 הוא הימני');
  assert.equal(st('even', 'rt', 'rf'), 'FFT', 'שני האחרים תמיד הפוכים, ולכן הזוגי שקר');
});

test('פרדוקס: הפותר תואם בדיקה ישירה של ההגדרה על שורות אקראיות', () => {
  const s = { seed: 3, rn: 0 }, rng = rngOf(s), ALL = [...DECK, ...EASY_DECK];
  for (let k = 0; k < 300; k++) {
    const ids = Array.from({ length: 1 + Math.floor(rng() * 7) }, () => ALL[Math.floor(rng() * ALL.length)]), n = ids.length, ok = [];
    const claim = { // ניסוח עצמאי של הטענות על מערך של ערכי אמת
      rt: (v, i) => v[i - 1] === true, lt: (v, i) => v[i + 1] === true, rf: (v, i) => v[i - 1] === false, lf: (v, i) => v[i + 1] === false,
      same: (v, i) => i > 0 && i < n - 1 && v[i - 1] === v[i + 1], diff: (v, i) => i > 0 && i < n - 1 && v[i - 1] !== v[i + 1],
      right: (v, i) => T(v.slice(0, i)) > T(v.slice(i + 1)), left: (v, i) => T(v.slice(0, i)) < T(v.slice(i + 1)),
      even: (v, i) => T(v.filter((_, j) => j !== i)) % 2 === 0, odd: (v, i) => T(v.filter((_, j) => j !== i)) % 2 === 1,
      most: v => T(v) > n - T(v), few: v => T(v) < n - T(v), x2: v => T(v) === 2, x3: v => T(v) === 3, x4: v => T(v) === 4, ends: v => v[0] === v[n - 1], yes: () => true, no: () => false,
    }, T = v => v.filter(Boolean).length;
    assert.deepEqual(Object.keys(claim).sort(), Object.keys(CLAIMS).sort());
    for (let a = 0; a < 2 ** n; a++) { const v = ids.map((_, i) => Math.floor(a / 2 ** i) % 2 === 1); if (ids.every((id, i) => claim[id](v, i) === v[i])) ok.push(v); }
    const want = ok.length ? ids.map((_, i) => (ok.every(v => v[i]) ? 'T' : ok.some(v => v[i]) ? '?' : 'F')).join('') : null;
    assert.equal(st(...ids), want, ids.join());
    assert.equal(solve(ids).count, ok.length);
  }
});

test('פרדוקס: הכרזה, קנס ושריפת הקלף', () => {
  let s = setup(['lt'], ['rf', 'rt', 'rt', 'rt']);
  put(s, 0, 1, true);
  assert.deepEqual([s.score[0], s.row.length, s.last.boom], [2, 1, true]);
  s = setup(['lt'], ['rf', 'rt', 'rt', 'rt']);
  put(s, 0, 1, false);
  assert.deepEqual([s.score[0], s.row.length], [-2, 1]);
  s = setup(['lt'], ['rf', 'rt', 'rt', 'rt']);
  put(s, 1, 0, true);
  assert.deepEqual([s.score[0], s.row.length, s.last.boom], [-2, 2, false], 'הכרזת שווא: הקלף נשאר');
  assert.equal(s.hands[0].length, 4);
});

test('פרדוקס: מהלכים לא חוקיים נדחים', () => {
  const s = setup([], ['rt', 'rt', 'rt', 'rt']), a = { type: 'place', card: 0, at: 0, round: 1, played: 0 };
  for (const [idx, x] of [[1, a], [0, { ...a, card: 9 }], [0, { ...a, at: 3 }], [0, { ...a, card: '0' }], [0, { ...a, played: 5 }], [0, { type: 'next', round: 1 }], [0, {}]]) assert.throws(() => m.act(s, idx, x, rngOf(s)), e => e.isUser);
  assert.equal(s.row.length, 0);
});

test('פרדוקס: תצוגה מקדימה רק ברמה המודרכת ובתור שלי, והיד של אחרים לא נחשפת', () => {
  const s = start(3), t = s.turn, o = (t + 1) % 3;
  assert.equal(m.view(s, t).preview.length, 4);
  assert.equal(m.view(s, o).preview, null);
  const e = start(3, { level: 'expert' });
  assert.equal(m.view(e, e.turn).preview, null);
  assert.ok(!('hands' in m.view(s, o)));
  assert.deepEqual(m.view(s, o).hand.map(c => c.id), s.hands[o]);
});

test('פרדוקס: משחק מלא בכל מספר שחקנים, כולל מחשבים, והחפיסה נשמרת', () => {
  for (const [n, opts] of [[1, {}], [1, { bots: 5, brain: 'sharp', level: 'guided' }], [2, {}], [3, { bots: 1 }], [4, { laps: 2, level: 'expert' }], [5, {}], [6, { bots: 5 }]]) {
    const s = start(n, opts), size = (s.easy ? EASY_DECK : DECK).length; let guard = 0;
    while (!m.finished(s) && guard++ < 1000) {
      if (s.deadlineAt) m.tick(s, s.deadlineAt, rngOf(s));
      else { // לבד אין שעון, ולכן השחקן חייב לפעול בעצמו
        assert.equal(s.humans, 1); assert.equal(m.tick(s, Date.now() + 1e9, rngOf(s)), false);
        if (s.phase === 'show') m.act(s, 0, { type: 'next', round: s.round }, rngOf(s)); else { assert.equal(s.turn, 0); put(s, 0, 0, false); }
      }
      assert.ok(s.row.length <= 12);
      const inRow = s.phase === 'show' ? 0 : s.row.length;
      assert.equal(s.deck.length + s.used.length + s.hands.flat().length + inRow, size);
      m.view(JSON.parse(JSON.stringify(s)), 0);
    }
    assert.ok(m.finished(s)); assert.ok(s.names.length >= 2 && s.names.length <= 6);
    assert.ok(m.winners(s).every(i => i < s.humans));
    assert.ok(m.winners(s).length || m.noWinner(s));
  }
});

test('פרדוקס: המחשב החריף לא יוצר פרדוקס בלי להכריז', () => {
  const s = start(2);
  for (let k = 0; k < 8; k++) { const b = botMove(s, s.turn, rngOf(s), true); assert.equal(b.call, !moves(s, s.turn).find(x => x.card === b.card && x.at === b.at).r.count); put(s, b.card, b.at, b.call); }
});

test('פרדוקס: ברמה הקלה יש רק טענות על שכן אחד ועובדות, והתשובות בהדרכה נכונות', () => {
  const s = start(6, { level: 'easy' });
  assert.deepEqual([...new Set([...s.deck, ...s.hands.flat()])].sort(), ['lf', 'lt', 'no', 'rf', 'rt', 'yes']);
  assert.ok(m.view(s, s.turn).easy && m.view(s, s.turn).preview);
  assert.ok(!m.view(start(2, { level: 'guided' }), 0).easy);
  assert.equal(st('rt'), 'F'); assert.equal(st('rt', 'rf'), 'FT'); assert.equal(st('lf', 'rt'), null);
});
