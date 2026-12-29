const test = require('node:test');
const assert = require('node:assert');

test('בעגלה: 60 קלפים, איור לכל דמות, ורמה אתגרית בכל תחנה', async () => {
  const { GREATS, STATIONS, COLORS } = await import('../print/mefanim/deck.mjs');
  const { scene, city } = await import('../public/lab/mefanim-art.js');
  const { VALUES, LIFTS } = await import('../print/omes/logic.mjs');
  assert.deepEqual(GREATS.map(g => g.v), VALUES);
  assert.equal(GREATS.length * COLORS.length + STATIONS.length, 60);
  assert.equal(new Set(STATIONS.map(s => s.name)).size, 18);
  LIFTS.forEach((l, i) => { for (const n of [3, 4, 5, 6]) assert.equal(STATIONS[i][n], l[n]); });
  for (const s of STATIONS) for (const n of [3, 4, 5, 6]) assert.ok(Number.isInteger(s.hard[n]) && s.hard[n] < s[n], s.name + ': האתגרי חייב להיות נמוך מהרגיל');
  for (const svg of [...VALUES.map(scene), ...STATIONS.map(s => city(s.land))]) assert.doesNotMatch(svg, /undefined|NaN/);
});

const m = require('../lib/lab/mefanim');
const { rngOf } = require('../lib/lab/rng');
const begin = (n, seed = 7) => { const s = { seed, rn: 0 }; return Object.assign(s, m.init(Array.from({ length: n }, (_, i) => ({ name: 'ש' + i })), {}, rngOf(s))); };

test('בעגלה אונליין: אותם חוקים, תחנות ועומסים כמו בקלפים המודפסים', async () => {
  const { resolve } = await import('../print/omes/logic.mjs'), { STATIONS } = await import('../print/mefanim/deck.mjs');
  assert.deepEqual([m._.STATIONS.length, m._.HARD.length], [STATIONS.length, STATIONS.length]);
  m._.STATIONS.forEach((s, i) => assert.deepEqual([s[0], s[1], ...s.slice(2)], [STATIONS[i].name, STATIONS[i].land, ...[3, 4, 5, 6].map(n => STATIONS[i][n])]));
  m._.HARD.forEach((row, i) => assert.deepEqual(row, [3, 4, 5, 6].map(n => STATIONS[i].hard[n])));
  for (const n of [3, 4]) for (let x = 0; x < 7 ** n; x++) {
    const cards = Array.from({ length: n }, (_, i) => Math.floor(x / 7 ** i) % 7 + 1);
    for (const st of [0, 5, 11, 17]) {
      const a = m._.resolve(cards, m._.limitOf(st, n)), b = resolve(cards, m._.limitOf(st, n));
      assert.deepEqual([a.steps.flat(), a.taker, a.gain], [b.out, b.taker, b.gain]);
    }
  }
});
test('בעגלה אונליין: הבחירה סודית, ומהלכים לא חוקיים נדחים', () => {
  const s = begin(3), r = rngOf(s);
  m.act(s, 0, { type: 'pick', v: 7, round: 1 }, r);
  const v = m.view(s, 1);
  assert.equal(v.myPick, null); assert.ok(v.chose[0]); assert.ok(!('picks' in v) && !('route' in v));
  assert.ok(m.view(s, 0).hands[0].includes(7), 'הקלף שנבחר לא נעלם מהיד לפני החשיפה');
  assert.deepEqual(v.hands.map(h => h.length), [0, 7, 0], 'כל שחקן מקבל רק את הקלפים שלו');
  assert.ok(m.view(s, -1).hands.every(h => !h.length), 'צופה לא מקבל קלפים של אף אחד');
  assert.equal(m.options.find(o => o.id === 'left').default, 'hide');
  const o = m.init([{ name: 'א' }, { name: 'ב' }, { name: 'ג' }], { left: 'show' }, r);
  assert.deepEqual(m.view(o, 1).hands.map(h => h.length), [7, 7, 7], 'כשבחרו להציג, כולם רואים מה נשאר');
  assert.equal(m.view(s, 0).myPick, 7);
  assert.throws(() => m.act(s, 0, { type: 'pick', v: 6, round: 1 }, r), /כבר בחרתם/);
  assert.throws(() => m.act(s, 1, { type: 'pick', v: 8, round: 1 }, r), /אין לכם/);
  assert.throws(() => m.act(s, 1, { type: 'pick', v: 3, round: 2 }, r), /כבר נגמרה/);
  assert.throws(() => m.act(s, 1, { type: 'next', round: 1 }, r));
  m.act(s, 1, { type: 'pick', v: 3, round: 1 }, r); m.act(s, 2, { type: 'pick', v: 2, round: 1 }, r);
  assert.equal(s.phase, 'show'); assert.ok(!s.hands[0].includes(7));
  assert.throws(() => m.act(s, 1, { type: 'pick', v: 4, round: 1 }, r));
});
test('בעגלה אונליין: כל גודל שולחן מסתיים אחרי 7 תחנות, גם כשהזמן נגמר', () => {
  for (const n of [2, 3, 4, 5, 6]) for (let seed = 1; seed <= 30; seed++) {
    const s = begin(n, seed);
    assert.equal(s.names.length, Math.max(3, n));
    let g = 0;
    while (!m.finished(s) && g++ < 50) m.tick(s, Date.now() + 1e9, rngOf(s));
    assert.ok(m.finished(s)); assert.equal(g, 13); assert.ok(s.hands.every(h => !h.length));
    assert.ok(m.winners(s).every(i => i < n));
    if (n > 2) assert.ok(m.winners(s).length);
  }
});
test('בעגלה אונליין: סיכום המשחק מופיע רק בסוף, ומתאים לניקוד', () => {
  for (const n of [1, 2, 4, 6]) {
    const s = begin(n, 11 + n), r = rngOf(s);
    while (!s.over) {
      for (let i = 0; i < n; i++) m.act(s, i, { type: 'pick', v: s.hands[i][0], round: s.round }, r);
      if (s.over) break;
      assert.equal(m.view(s, 0).summary, null, 'באמצע המשחק ההיסטוריה לא נשלחת'); assert.equal(m.view(s, 0).winners, null);
      for (let i = 0; i < n; i++) m.act(s, i, { type: 'next', round: s.round }, r);
    }
    const { rows, titles, decided } = m.view(s, 0).summary;
    assert.equal(rows.length, 7);
    assert.deepEqual(s.names.map((_, i) => rows.reduce((t, x) => t + x.gain[i], 0)), s.score);
    for (const t of titles) assert.ok(t.who.length >= 1 && t.who.length <= 2 && !/undefined|NaN/.test(t.text));
    const top = Math.max(...s.score);
    if (s.score.filter(x => x === top).length === 1) assert.equal(s.score[decided.who], top); else assert.equal(decided, null);
  }
});
test('בעגלה אונליין: תחנות מיוחדות', () => {
  const R = m._.resolve;
  assert.deepEqual(R([5, 3, 1], 6, 'double').gain, [0, 6, 12]);
  // גשר צר: השווים יורדים גם כשיש מקום, ואז שוקלים כרגיל
  assert.deepEqual([R([4, 4, 2], 20, 'narrow').steps, R([4, 4, 2], 20, 'narrow').gain], [[[0, 1]], [0, 0, 10]]);
  assert.deepEqual([R([4, 4, 7, 2], 8, 'narrow').steps, R([4, 4, 7, 2], 8, 'narrow').gain], [[[0, 1], [2]], [0, 0, 0, 17]]);
  assert.deepEqual(R([3, 3, 3], 20, 'narrow').gain, [0, 0, 0]);
  // הפוכה: הכבד יורד כרגיל, והכבד ביותר שנשאר לוקח
  assert.deepEqual([R([1, 4, 7], 11, 'flip').steps, R([1, 4, 7], 11, 'flip').gain], [[[2]], [1, 11, 0]]);
  assert.deepEqual(R([7, 3, 3], 10, 'flip').gain, [0, 3, 3]);
  assert.equal(m.options.find(o => o.id === 'special').default, 'off'); assert.ok(!begin(3).special);
  for (let seed = 1; seed < 40; seed++) {
    const s = { seed, rn: 0 }, r = rngOf(s); Object.assign(s, m.init([{ name: 'א' }], { special: 'on', bots: 3 }, r));
    assert.equal(s.special.length, 7); assert.equal(s.special[0], null);
    assert.deepEqual(s.special.filter(Boolean).sort(), [...m._.KINDS].sort());
    assert.ok(!JSON.stringify(m.view(s, 0)).includes('flip'), 'לא מגלים מראש אילו תחנות מיוחדות מחכות');
  }
});
test('בעגלה אונליין: תיקו נשבר לפי מספר הקלפים, והאורח יכול להביס את שניכם', () => {
  const s = begin(2);
  Object.assign(s, { score: [10, 10, 5], cards: [2, 3, 1] }); assert.deepEqual(m.winners(s), [1]);
  Object.assign(s, { score: [10, 10, 12] }); assert.deepEqual(m.winners(s), []);
  assert.match(m.noWinner(s), /האורח ניצח/);
});

test('בעגלה אונליין: כל ערכת דמויות שלמה, והבחירה משנה רק שמות ואיורים', async () => {
  const art = { gdolim: await import('../public/lab/mefanim-art.js'), time: await import('../public/lab/mefanim-time.js'), builders: await import('../public/lab/mefanim-builders.js') };
  assert.deepEqual(m.options[0].values.map(v => v.v), Object.keys(m._.SETS));
  assert.deepEqual(Object.keys(art).sort(), Object.keys(m._.SETS).sort());
  for (const [set, places] of Object.entries(m._.SETS)) {
    const people = art[set].GREATS || art[set].PEOPLE;
    assert.deepEqual(people.map(p => p.v), [1, 2, 3, 4, 5, 6, 7]);
    assert.ok(people.every(p => p.name && p.load && p.src));
    assert.equal(new Set(places.map(p => p[0])).size, 18);
    for (const svg of [...people.map(p => art[set].scene(p.v)), ...places.map(p => art[set].city(p[1]))]) assert.doesNotMatch(svg, /undefined|NaN/);
    const s = { seed: 5, rn: 0 }; Object.assign(s, m.init([{ name: 'א' }, { name: 'ב' }, { name: 'ג' }], { set }, rngOf(s)));
    const v = m.view(s, 0);
    assert.equal(v.set, set); assert.equal(v.station.name, places[s.route[0]][0]); assert.equal(v.station.limit, m._.limitOf(s.route[0], 3));
  }
  const old = begin(3); delete old.set; // שולחן שנפתח לפני העדכון
  assert.equal(m.view(old, 0).set, 'gdolim');
});

test('בעגלה אונליין: הרמה האתגרית מורידה את העומס, והרגילה היא ברירת המחדל', () => {
  const mk = level => { const s = { seed: 11, rn: 0 }; return Object.assign(s, m.init([{ name: 'א' }, { name: 'ב' }, { name: 'ג' }, { name: 'ד' }], { level }, rngOf(s))); };
  const easy = mk(), hard = mk('hard'), st = hard.route[0];
  assert.deepEqual(easy.route, hard.route);
  assert.deepEqual([m.view(easy, 0).hard, m.view(hard, 0).hard], [false, true]);
  assert.equal(m.view(easy, 0).station.limit, m._.STATIONS[st][3]);
  assert.equal(m.view(hard, 0).station.limit, m._.HARD[st][1]);
  assert.ok(m.view(hard, 0).station.limit < m.view(easy, 0).station.limit);
  // החשיפה מחושבת לפי העומס הנמוך: סכום שמותר ברגיל ונתקע באתגרי
  Object.assign(easy, { route: [6, ...easy.route.slice(1)] }); Object.assign(hard, { route: [6, ...hard.route.slice(1)] });
  for (const s of [easy, hard]) [6, 4, 3, 2].forEach((v, i) => m.act(s, i, { type: 'pick', v, round: 1 }, rngOf(s)));
  assert.deepEqual([easy.last.steps, hard.last.steps], [[], [[0]]]);
  const old = begin(3); delete old.hard; assert.equal(m.view(old, 0).hard, false); // שולחן שנפתח לפני העדכון
});
test('בעגלה מול המחשב: גודל השולחן, בלי שעון לבד, והבחירה לא מודלפת', () => {
  const mk = (n, bots, seed = 3) => { const s = { seed, rn: 0 }; return Object.assign(s, m.init(Array.from({ length: n }, (_, i) => ({ name: 'ש' + i })), { bots }, rngOf(s))); };
  for (const [n, bots, seats, guest] of [[1, 0, 3, false], [1, 1, 3, false], [1, 5, 6, false], [2, 0, 3, true], [2, 1, 3, false], [3, 0, 3, false], [4, 5, 6, false], [6, 3, 6, false]]) {
    const s = mk(n, bots);
    assert.deepEqual([s.names.length, m.view(s, 0).guest], [seats, guest], `${n} שחקנים, ${bots} מחשבים`);
  }
  const two = mk(2, 1), r2 = rngOf(two);
  assert.ok(m.deadline(two) > Date.now(), 'עם אנשים נוספים יש שעון');
  m.act(two, 0, { type: 'pick', v: 3, round: 1 }, r2); assert.equal(two.phase, 'pick');
  m.act(two, 1, { type: 'pick', v: 4, round: 1 }, r2); assert.notEqual(two.phase, 'pick');
  const s = mk(1, 2), r = rngOf(s);
  assert.equal(m.deadline(s), null); assert.equal(m.tick(s, Date.now() + 1e9, r), false);
  assert.ok(s.picks.every(p => p == null), 'המחשב בוחר רק בחשיפה, אז אין מה להדליף');
  for (let i = 1; i <= 7; i++) { m.act(s, 0, { type: 'pick', v: s.hands[0][0], round: i }, r); if (i < 7) m.act(s, 0, { type: 'next', round: i }, r); }
  assert.ok(m.finished(s) && s.hands.every(h => !h.length));
  Object.assign(s, { score: [1, 30, 2] }); assert.deepEqual(m.winners(s), []); assert.match(m.noWinner(s), /רובי ניצח/);
});
test('בעגלה מול המחשב: המחשב חזק משחקן אקראי', () => {
  for (const [seats, level] of [[3, 'regular'], [6, 'regular'], [3, 'hard'], [6, 'hard']]) {
    const N = 200; let human = 0;
    for (let g = 1; g <= N; g++) {
      const s = { seed: g * 7919, rn: 0 }; Object.assign(s, m.init([{ name: 'א' }], { bots: seats - 1, level }, rngOf(s)));
      const r = rngOf(s);
      while (!s.over) { m.act(s, 0, { type: 'pick', v: s.hands[0][Math.floor(r() * s.hands[0].length)], round: s.round }, r); if (!s.over) m.act(s, 0, { type: 'next', round: s.round }, r); }
      human += m.winners(s).length;
    }
    assert.ok(human / N < 0.95 / seats, `${seats}, ${level}: אקראי ניצח ${(100 * human / N).toFixed(1)}%`);
  }
});
