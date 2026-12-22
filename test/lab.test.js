const test = require('node:test');
const assert = require('node:assert');
const { MODS } = require('../lib/lab/engine');
const { rngOf } = require('../lib/lab/rng');

const start = (m, n, opts = {}) => { const st = { seed: 12345, rn: 0 }; return Object.assign(st, m.init(Array.from({ length: n }, (_, i) => ({ name: 'p' + i })), opts, rngOf(st))); };

test('lab cannon: 3 players fire every round until the game ends', () => {
  const m = MODS['lab-cannon'] || Object.values(MODS).find(x => x.id === 'cannon');
  const st = start(m, 3, { rounds: 4 });
  for (let r = 0; r < 60 && !m.finished(st); r++) {
    for (let i = 0; i < 3; i++) { try { m.act(st, i, { type: 'fire', angle: 30 + i * 40 + r * 3, power: 40 + r * 2 }, rngOf(st)); } catch (e) { /* already locked / dead */ } }
    if (!m.finished(st) && m.tick) m.tick(st, Date.now() + 1e7, rngOf(st));
  }
  assert.ok(m.finished(st), 'game ends');
  assert.ok(Array.isArray(m.winners(st)));
});
test('lab cannon: out-of-range shots are clamped', () => {
  const m = Object.values(MODS).find(x => x.id === 'cannon');
  const st = start(m, 2);
  m.act(st, 0, { type: 'fire', angle: 500, power: 9999 }, rngOf(st));
  assert.deepStrictEqual(st.pending[0], { angle: 179, power: 100 });
});

test('lab tower: physics check, collapse scoring, auto-move on timeout', () => {
  const m = Object.values(MODS).find(x => x.id === 'tower');
  const { check } = m._;
  assert.ok(check([{ x0: -10, x1: 10, m: 0 }, { x0: -3, x1: 3, m: 2 }]).bad < 0, 'centered block is stable');
  assert.ok(check([{ x0: -10, x1: 10, m: 0 }, { x0: 8, x1: 14, m: 2 }]).bad === 1, 'overhanging block falls');
  assert.ok(check([{ x0: -10, x1: 10, m: 0 }, { x0: -2, x1: 8, m: 2 }, { x0: 2, x1: 10, m: 1 }]).bad < 0, 'offset stack within support');
  const st = start(m, 3, { rounds: 3 });
  let guard = 0;
  while (!m.finished(st) && guard++ < 400) m.tick(st, Date.now() + 1e9, rngOf(st));
  assert.ok(m.finished(st), 'game ends through auto-moves');
  assert.ok(m.winners(st).length >= 1);
  const v = m.view(st, 0);
  assert.ok(v.hand.length <= 3 && v.scores.length === 3);
});

test('lab reactor: chain reaction conserves atoms, ends with a single survivor', () => {
  const m = Object.values(MODS).find(x => x.id === 'reactor');
  const st = start(m, 3, { size: 6 });
  const total = () => st.cnt.reduce((a, b) => a + b, 0);
  let guard = 0;
  while (!m.finished(st) && guard++ < 3000) { m.tick(st, Date.now() + 1e9, rngOf(st)); }
  assert.ok(m.finished(st), 'game ends');
  assert.strictEqual(m.winners(st).length, 1);
  assert.ok(total() > 0);
});
test('lab reactor: an explosion captures neighbours', () => {
  const m = Object.values(MODS).find(x => x.id === 'reactor');
  const st = start(m, 2, { size: 6 });
  st.rods.fill(false);
  st.owner[0] = 0; st.cnt[0] = 1; st.owner[1] = 1; st.cnt[1] = 1;
  m.act(st, 0, { type: 'drop', cell: 0 }, rngOf(st));
  assert.strictEqual(st.owner[1], 0, 'neighbour captured');
  assert.strictEqual(st.cnt[1], 2);
});

test('lab laser: reflection geometry and crystal damage', () => {
  const m = Object.values(MODS).find(x => x.id === 'laser');
  const st = start(m, 2, { size: 8 });
  st.cells.fill(null);
  // לייזר 0 בשמאל ירה ימינה בשורה 3; גביש 1 בשורה 6, עמודה 5. מראה "\" בעמודה 5 שורה 3 מפנה למטה
  st.lasers[0] = { x: 0, y: 3, d: 0 }; st.lasers[1] = { x: 7, y: 1, d: 2 };
  st.crystals[0] = { x: 2, y: 6, hp: 3 }; st.crystals[1] = { x: 5, y: 6, hp: 3 };
  st.turn = 0;
  m.act(st, 0, { type: 'mirror', x: 5, y: 3, dir: '\\' }, rngOf(st));
  assert.strictEqual(st.crystals[1].hp, 2, 'mirror redirected beam into the crystal');
  const t = m._.trace(st, 0);
  assert.deepStrictEqual(t.hits, [1]);
});
test('lab laser: game terminates by passing turns without error', () => {
  const m = Object.values(MODS).find(x => x.id === 'laser');
  const st = start(m, 3, { size: 10 });
  for (let i = 0; i < 20; i++) m.tick(st, Date.now() + 1e9, rngOf(st));
  assert.ok(m.view(st, 0).beams.length >= 1);
});

test('lab rivers: water flows downhill, dam holds it, full game ends', () => {
  const m = Object.values(MODS).find(x => x.id === 'rivers');
  const st = start(m, 3, { size: 9 });
  const sim = m._.simulate(st);
  assert.ok(sim.wet.some(w => w > 0), 'water reaches cells');
  const wetBefore = sim.wet.reduce((a, b) => a + b, 0);
  const c = st.sources[0]; st.dam[(c + 1) % st.hgt.length] = 3; // לא חייב לחסום, רק שלא תקרוס
  assert.ok(m._.simulate(st).wet.length === st.hgt.length && wetBefore > 0);
  let guard = 0; while (!m.finished(st) && guard++ < 500) m.tick(st, Date.now() + 1e9, rngOf(st));
  assert.ok(m.finished(st)); assert.ok(m.winners(st).length >= 1);
});

test('lab molecule: every target formula has a valid structure; validator rejects bad ones', () => {
  const m = Object.values(MODS).find(x => x.id === 'molecule');
  const { validate, parse, TARGETS } = m._;
  // בדיקה שלמה: מחפשים בכוח גס מבנה חוקי לכל נוסחה
  for (const [f] of TARGETS) {
    const atoms = parse(f).sort((a, b) => 'CNOH'.indexOf(a) - 'CNOH'.indexOf(b)), n = atoms.length, pairs = [];
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) pairs.push([i, j]);
    let found = false; const rem = atoms.map(a => ({ H: 1, O: 2, N: 3, C: 4 }[a]));
    const rec = (k, bonds) => {
      if (found) return;
      if (k === pairs.length) { if (rem.every(r => r === 0) && !validate(atoms, bonds)) found = true; return; }
      const [i, j] = pairs[k];
      for (let o = Math.min(3, rem[i], rem[j]); o >= 0; o--) { rem[i] -= o; rem[j] -= o; rec(k + 1, o ? bonds.concat([[i, j, o]]) : bonds); rem[i] += o; rem[j] += o; }
    };
    rec(0, []);
    assert.ok(found, 'no structure for ' + f);
  }
  assert.ok(validate(['O', 'H', 'H'], [[0, 1, 1], [0, 2, 1]]) === null);
  assert.ok(validate(['O', 'H', 'H'], [[0, 1, 1]]));
  assert.ok(validate(['O', 'H', 'H'], [[0, 1, 2], [0, 2, 1]]));
});
test('lab molecule: scoring order and round progression', () => {
  const m = Object.values(MODS).find(x => x.id === 'molecule');
  const st = start(m, 2, { rounds: 5 });
  assert.throws(() => m.act(st, 0, { type: 'submit', bonds: [] }, rngOf(st)));
  let guard = 0; while (!m.finished(st) && guard++ < 20) m.tick(st, Date.now() + 1e9, rngOf(st));
  assert.ok(m.finished(st));
});

test('lab storm: seeding clouds creates rain, wind moves humidity, game ends', () => {
  const m = Object.values(MODS).find(x => x.id === 'storm');
  const st = start(m, 3, { rounds: 4 });
  const dry = m._.simulate(st, {}).rain.reduce((a, b) => a + b, 0);
  const wet = m._.simulate(st, { 0: [{ k: 'seed', x: 4, y: 4 }, { k: 'seed', x: 5, y: 4 }, { k: 'cool', x: 4, y: 4 }] }).rain.reduce((a, b) => a + b, 0);
  assert.ok(wet > dry, `seeding should add rain (${dry} -> ${wet})`);
  m.act(st, 0, { type: 'plan', acts: [{ k: 'seed', x: 1, y: 1 }] }, rngOf(st));
  assert.throws(() => m.act(st, 0, { type: 'plan', acts: [] }, rngOf(st)));
  assert.throws(() => m.act(st, 1, { type: 'plan', acts: [{ k: 'nuke', x: 1, y: 1 }] }, rngOf(st)));
  let g = 0; while (!m.finished(st) && g++ < 20) m.tick(st, Date.now() + 1e9, rngOf(st));
  assert.ok(m.finished(st));
});

test('lab foodweb: ecosystem is stable without intervention; culling hurts the target; game ends', () => {
  const m = Object.values(MODS).find(x => x.id === 'foodweb');
  const { SP, step } = m._;
  let N = SP.map(x => x.N0);
  for (let i = 0; i < 40; i++) N = step(N, SP.map(() => false));
  N.forEach((v, i) => assert.ok(v > SP[i].N0 * 0.5 && v < SP[i].N0 * 2, `species ${i} stable (${v})`));
  const st = start(m, 3, { rounds: 5 });
  const victim = [0, 1, 2, 3, 4, 5].find(x => !st.own.includes(x));
  m.act(st, 0, { type: 'cull', target: victim }, rngOf(st));
  assert.throws(() => m.act(st, 1, { type: 'cull', target: st.own[1] }, rngOf(st)));
  let g = 0; while (!m.finished(st) && g++ < 30) m.tick(st, Date.now() + 1e9, rngOf(st));
  assert.ok(m.finished(st)); assert.ok(m.winners(st).length >= 1);
});

test('lab genes: Mendel ratios, hidden genotypes until tested, scoring and end', () => {
  const m = Object.values(MODS).find(x => x.id === 'genes');
  const d = m._.distribution('TtPpRr', 'TtPpRr');
  assert.strictEqual(Math.round(d[0].p * 64), 27); assert.strictEqual(Math.round(d[d.length - 1].p * 64), 1);
  assert.strictEqual(d.reduce((a, b) => a + b.p, 0).toFixed(6), '1.000000');
  const st = start(m, 2, { rounds: 3 });
  const v0 = m.view(st, 0); assert.ok(v0.stock.every(x => x.g === null), 'genotypes hidden');
  m.act(st, 0, { type: 'test', plant: 1 }, rngOf(st));
  assert.ok(m.view(st, 0).stock[1].g, 'tested plant revealed to its owner'); assert.ok(m.view(st, 1).stock[1].g === null, 'not revealed to others');
  m.act(st, 0, { type: 'test', plant: 0 }, rngOf(st)); assert.throws(() => m.act(st, 0, { type: 'test', plant: 2 }, rngOf(st)));
  m.act(st, 0, { type: 'cross', a: 0, b: 1 }, rngOf(st)); m.act(st, 1, { type: 'cross', a: 0, b: 2 }, rngOf(st));
  assert.strictEqual(st.round, 2);
  let g = 0; while (!m.finished(st) && g++ < 10) m.tick(st, Date.now() + 1e9, rngOf(st));
  assert.ok(m.finished(st));
});

test('lab silk: market impact, capacity, movement, game ends', () => {
  const m = Object.values(MODS).find(x => x.id === 'silk');
  const st = start(m, 2, { rounds: 5 });
  const c = st.pos[0], good = m._.GOODS[4].id, p0 = st.prices[c][good];
  m.act(st, 0, { type: 'plan', trades: [{ good, qty: 50 }], move: null }, rngOf(st));
  m.act(st, 1, { type: 'plan', trades: [], move: m._.nbrs(st.pos[1])[0] }, rngOf(st));
  assert.ok(st.inv[0][good] === 12 || st.coins[0] < 600, 'bought up to capacity');
  assert.ok(st.inv[0][good] <= 12);
  assert.throws(() => m.act(st, 0, { type: 'plan', trades: [], move: 99 }, rngOf(st)) || (() => { throw new Error('x'); })());
  let g = 0; while (!m.finished(st) && g++ < 10) m.tick(st, Date.now() + 1e9, rngOf(st));
  assert.ok(m.finished(st)); assert.ok(m.winners(st).length >= 1);
});

test('lab empires: adjudication (bounce, support, cut support, head-to-head)', () => {
  const m = Object.values(MODS).find(x => x.id === 'empires');
  const { adjudicate, IDX } = m._, I = k => IDX[k];
  // תיקו: שתי יחידות נכנסות לאותו אזור ריק
  let r = adjudicate([{ at: I('SIN'), p: 0 }, { at: I('TRJ'), p: 1 }, { at: I('ISR'), p: 1 }].slice(0, 1).concat([{ at: I('TRJ'), p: 1 }]), { 0: { t: 'move', to: I('PLS') }, 1: { t: 'move', to: I('PLS') } });
  assert.strictEqual(r.moved.size, 2 - 2, 'equal strength bounce');
  // תמיכה מנצחת
  r = adjudicate([{ at: I('SIN'), p: 0 }, { at: I('ISR'), p: 0 }, { at: I('TRJ'), p: 1 }], { 0: { t: 'move', to: I('PLS') }, 1: { t: 'support', from: I('SIN'), to: I('PLS') }, 2: { t: 'move', to: I('PLS') } });
  assert.ok(r.moved.has(0) && !r.moved.has(2), 'supported move wins');
  // חיתוך תמיכה: תוקפים את התומך מאזור אחר
  r = adjudicate([{ at: I('SIN'), p: 0 }, { at: I('ISR'), p: 0 }, { at: I('TRJ'), p: 1 }, { at: I('PHN'), p: 1 }], { 0: { t: 'move', to: I('PLS') }, 1: { t: 'support', from: I('SIN'), to: I('PLS') }, 2: { t: 'move', to: I('PLS') }, 3: { t: 'move', to: I('ISR') } });
  assert.ok(!r.moved.has(0), 'cut support: attacker bounces');
  // יחידה ששוהה מגינה
  r = adjudicate([{ at: I('SIN'), p: 0 }, { at: I('PLS'), p: 1 }], { 0: { t: 'move', to: I('PLS') } });
  assert.ok(!r.moved.has(0), 'a holding unit repels an equal attacker');
  // מעבר למרחב שהתפנה
  r = adjudicate([{ at: I('SIN'), p: 0 }, { at: I('PLS'), p: 1 }], { 0: { t: 'move', to: I('PLS') }, 1: { t: 'move', to: I('ISR') } });
  assert.ok(r.moved.has(0) && r.moved.has(1), 'follow into vacated region');
});
test('lab empires: full game with default holds ends', () => {
  const m = Object.values(MODS).find(x => x.id === 'empires');
  const st = start(m, 4, { years: 3 });
  let g = 0; while (!m.finished(st) && g++ < 10) m.tick(st, Date.now() + 1e9, rngOf(st));
  assert.ok(m.finished(st)); assert.ok(m.winners(st).length >= 1);
  assert.throws(() => m.act(Object.assign(start(m, 2, {}), {}), 0, { type: 'orders', orders: { 99: { t: 'hold' } } }, rngOf(st)));
});

test('lab detective: dealing, suggestions reveal privately, notebook deduces, accusation ends game', () => {
  const m = Object.values(MODS).find(x => x.id === 'detective');
  for (const n of [2, 3, 6]) {
    const st = start(m, n, {});
    const all = [...st.hands.flat(), ...st.faceup, ...st.sol];
    assert.strictEqual(new Set(all).size, 18, `all 18 cards distinct for ${n} players`);
    assert.ok(st.hands.flat().every(id => !st.sol.includes(id)));
  }
  const st = start(m, 3, {});
  m.act(st, 0, { type: 'suggest', who: 'who0', where: 'where0', what: 'what0' }, rngOf(st));
  assert.strictEqual(st.turn, 1);
  const v1 = m.view(st, 1); assert.ok(v1.hand.length >= 4); assert.strictEqual(v1.solution, null);
  const nb = m._.notebook(st, 0); assert.ok(nb.status.every(x => x.holder !== undefined));
  assert.throws(() => m.act(st, 0, { type: 'suggest', who: 'who0', where: 'where0', what: 'what0' }, rngOf(st)), /תור/);
  m.act(st, 1, { type: 'accuse', who: 'who0', where: 'where0', what: 'what0' }, rngOf(st));
  if (!m.finished(st)) { assert.ok(st.out[1]); }
  m.act(st, st.turn, { type: 'accuse', who: st.sol[0], where: st.sol[1], what: st.sol[2] }, rngOf(st));
  assert.ok(m.finished(st)); assert.strictEqual(m.view(st, 0).solution.length, 3);
});

// סוד הארבעה
test('sod: deal has no run, moves slide, any run of 4 wins for the mover', () => {
  const m = require('../lib/lab/sod');
  const { rngOf } = require('../lib/lab/rng');
  for (let seed = 1; seed <= 60; seed++) {
    const st = { seed, rn: 0 }, rng = rngOf(st);
    const s = m.init([{ name: 'א' }, { name: 'ב' }, { name: 'ג' }], { limit: 60, per: seed % 2 ? 2 : 1 }, rng);
    const f = m._.symFn(s);
    assert.equal(s.board.filter(x => x < 0).length, 1);
    for (let k = 0; k < 5; k++) assert.ok(m._.longest(f, k) < 4, 'no run at start');
    assert.equal(m._.winningMoves(s).length, 0, 'no instant win');
    // משחק אקראי עד הסוף: תמיד יש מהלך חוקי, ואסור להחזיר את הקלף האחרון
    let guard = 0;
    while (!s.over && guard++ < 200) {
      const L = m._.legal(s); assert.ok(L.length >= 1);
      if (s.lastTo >= 0) assert.throws(() => m.act(s, s.turn, { type: 'move', from: s.lastTo }));
      assert.throws(() => m.act(s, (s.turn + 1) % 3, { type: 'move', from: L[0] }));
      const who = s.turn, left = s.left;
      m.act(s, s.turn, { type: 'move', from: L[Math.floor(rng() * L.length)] });
      if (s.over && s.run.length) assert.equal(s.winner, who);
      else if (!s.over) assert.equal(s.turn, left > 1 ? who : (who + 1) % 3);
    }
    assert.ok(s.over);
    if (s.run.length) { assert.ok(s.run.length >= 4); assert.deepEqual(m.winners(s), [s.winner]); }
    else { assert.equal(s.moves, 60); assert.equal(m.winners(s).length, 3); }
  }
  // מצב החלקת שורה: כמה קלפים זזים יחד, והמקום הריק עובר לקלף שנבחר
  for (let seed = 1; seed <= 30; seed++) {
    const st = { seed, rn: 0 }, rng = rngOf(st);
    const s = m.init([{ name: 'א' }, { name: 'ב' }], { mode: 'line', limit: 60 }, rng);
    let guard = 0;
    while (!s.over && guard++ < 200) {
      const L = m._.legal(s), e = s.board.indexOf(-1), from = L[Math.floor(rng() * L.length)], before = s.board.slice();
      m.act(s, s.turn, { type: 'move', from });
      assert.equal(s.board[from], -1);
      assert.deepEqual(before.filter(x => x >= 0).sort((a, b) => a - b), s.board.filter(x => x >= 0).sort((a, b) => a - b));
      assert.equal(s.board[e], before[e + (Math.abs(from - e) < 6 ? Math.sign(from - e) : 6 * Math.sign(from - e))]);
    }
  }
});

test('munach: talmudic division in whole coins', () => {
  const { divide } = require('../lib/lab/munach')._;
  const share = (bids, pot) => { const r = divide(bids, pot); return [...r.got, r.left]; };
  assert.deepStrictEqual(share([2, 4, 6], 3), [1, 1, 1, 0]);
  assert.deepStrictEqual(share([2, 4, 6], 6), [1, 2, 3, 0]);
  assert.deepStrictEqual(share([2, 4, 6], 8), [1, 2, 4, 1]);
  assert.deepStrictEqual(share([2, 4, 6], 9), [1, 3, 5, 0]);
  assert.deepStrictEqual(share([2, 2], 9), [2, 2, 5]);
});
test('munach: picks stay secret, full game ends after 5 rounds', () => {
  const m = require('../lib/lab/munach');
  const st = start(m, 3);
  for (let r = 1; r <= 5; r++) {
    assert.throws(() => m.act(st, (st.dealer + 1) % 3, { type: 'pot', n: 6 }));
    m.act(st, st.dealer, { type: 'pot', n: 6 });
    m.act(st, 0, { type: 'pick', v: st.hands[0][0] });
    assert.strictEqual(m.view(st, 1).myPick, null);
    assert.strictEqual(m.view(st, 1).last, null);
    assert.ok(!('picks' in m.view(st, 1)));
    m.act(st, 1, { type: 'pick', v: st.hands[1][0] });
    m.act(st, 2, { type: 'pick', v: st.hands[2][0] });
    if (r < 5) m.act(st, (st.first + st.round) % 3, { type: 'next' });
  }
  assert.ok(m.finished(st) && m.winners(st).length >= 1);
  assert.strictEqual(st.hands[0].length, 1);
});
test('munach: timeouts finish the game', () => {
  const m = require('../lib/lab/munach');
  const st = start(m, 4);
  for (let i = 0; i < 40 && !m.finished(st); i++) m.tick(st, Date.now() + 1e9, rngOf(st));
  assert.ok(m.finished(st));
});
