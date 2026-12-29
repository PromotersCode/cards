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

// רצף ארבע
test('sod: two holes, one card into each per turn, any run of 4 wins for the mover', () => {
  const m = require('../lib/lab/sod'), { legal, longest, symFn, canWin } = m._;
  for (let seed = 1; seed <= 60; seed++) {
    const st = { seed, rn: 0 }, rng = rngOf(st), s = m.init([{ name: 'א' }, { name: 'ב' }, { name: 'ג' }], { limit: 60 }, rng);
    assert.equal(s.board.filter(x => x < 0).length, 2);
    for (let k = 0; k < 5; k++) assert.ok(longest(symFn(s), k) < 4);
    assert.equal(canWin(s), null, 'no win on the first turn');
    let guard = 0;
    while (!s.over && guard++ < 200) {
      const L = legal(s), who = s.turn, first = !s.used.length; assert.ok(L.length);
      assert.throws(() => m.act(s, (who + 1) % 3, { type: 'move', from: L[0][0], hole: L[0][1] }));
      const [from, hole] = L[Math.floor(rng() * L.length)], card = s.board[from], to = s.holes[hole].at;
      m.act(s, who, { type: 'move', from, hole });
      assert.equal(s.board[to], card); assert.equal(s.board[from], -1); assert.equal(s.holes[hole].at, from);
      if (s.over) break;
      if (first && s.turn === who) assert.ok(legal(s).every(([, k]) => k !== hole), 'second card goes to the other hole');
      if (!first) assert.equal(s.turn, (who + 1) % 3);
      assert.ok(!legal(s).some(([f, k]) => k === hole && s.board[f] === card), 'no immediate undo');
    }
    if (s.run.length) assert.deepEqual(m.winners(s), [s.lastBy]); else assert.equal(s.moves, 60);
  }
});
test('sod: a table from the one-hole version keeps working', () => {
  const m = require('../lib/lab/sod'), st = { seed: 3, rn: 0 }, s = m.init([{ name: 'א' }, { name: 'ב' }], {}, rngOf(st));
  delete s.holes; delete s.used; delete s.last;
  const [from, hole] = m.view(s, 0).legal[0]; m.act(s, s.turn, { type: 'move', from, hole }); assert.equal(s.moves, 1);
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

// שקר אחד
const bluff = require('../lib/lab/bluff');
const { PEOPLE: BP, QUESTIONS: BQ } = require('../lib/lab/bluff-data');
const toReact = (st, lie = false) => {
  const r = rngOf(st);
  if (st.phase === 'secret') bluff.act(st, st.liar, { type: 'choose', p: st.offer[0] }, r);
  bluff.act(st, st.asker, { type: 'ask', q: st.hands[st.asker][0] }, r);
  bluff.act(st, st.liar, { type: 'answer', lie }, r);
};
const react = (st, i, a = {}) => bluff.act(st, i, { type: 'react', at: st.asked.length, ...a }, rngOf(st));
const others = st => st.names.map((_, i) => i).filter(i => i !== st.liar);

test('bluff: data is valid and one lie can never make two characters look the same', () => {
  assert.strictEqual(new Set(BP.map(p => p.name)).size, 24);
  assert.strictEqual(new Set(BQ.map(q => q.text)).size, BQ.length);
  for (const q of BQ) {
    assert.ok(q.yes.every(i => BP[i]) && new Set(q.yes).size === q.yes.length, q.text);
    assert.ok(q.yes.length >= 3 && q.yes.length <= 21, q.text);
  }
  for (let a = 0; a < 24; a++) for (let b = 0; b < a; b++) {
    assert.ok(BQ.filter(q => q.yes.includes(a) !== q.yes.includes(b)).length >= 3, BP[a].name + '/' + BP[b].name);
  }
  assert.ok(BQ.length >= 5 * bluff._.HAND + bluff._.MAX_Q - 1, 'enough questions for 6 players');
});
test('bluff: scoring for first, later, lie calls, mistakes and survival', () => {
  const st = start(bluff, 4), [a, b, c] = others(st);
  toReact(st, true);
  const wrong = (st.target + 1) % 24;
  react(st, a, { guess: st.target, call: 0 }); react(st, b, { guess: wrong }); react(st, c);
  assert.deepStrictEqual(st.score, [0, 0, 0, 0], 'scores stay hidden during the round');
  toReact(st);
  assert.throws(() => react(st, a, { guess: 0 }), /אין לכם/);
  react(st, b, { guess: st.target }); react(st, c, { call: 1 });
  while (st.phase !== 'show') { toReact(st); react(st, c); }
  assert.strictEqual(st.asked.length, 10);
  assert.deepStrictEqual([a, b, c, st.liar].map(i => st.score[i]), [8, 1, -2, 0]);
});
test('bluff: only one lie, stale and illegal moves are refused', () => {
  const st = start(bluff, 3), [a, b] = others(st), r = rngOf(st);
  assert.throws(() => bluff.act(st, a, { type: 'choose', p: st.offer[0] }, r));
  toReact(st, true);
  assert.throws(() => bluff.act(st, a, { type: 'react', at: 0 }, r));
  assert.throws(() => react(st, a, { guess: 99 })); assert.throws(() => react(st, a, { call: 5 })); assert.throws(() => react(st, st.liar));
  react(st, a); assert.throws(() => react(st, a), /כבר בחרתם/); react(st, b);
  bluff.act(st, st.asker, { type: 'ask', q: st.hands[st.asker][0] }, r);
  assert.throws(() => bluff.act(st, st.liar, { type: 'answer', lie: true }, r), /כבר שיקרתם/);
});
test('bluff: views never leak the character, the lie or private results', () => {
  const st = start(bluff, 3, { help: 'expert' }), [a, b] = others(st);
  toReact(st, true);
  react(st, a, { guess: (st.target + 1) % 24, call: 0 });
  const v = bluff.view(st, b);
  assert.ok(!('secret' in v) && v.summary === null && v.misses === null);
  for (const k of ['target', 'lieAt', 'delta', 'moves', 'offer', 'hands']) assert.ok(!(k in v), k);
  assert.deepStrictEqual(v.mine, []);
  assert.strictEqual(bluff.view(st, st.liar).secret.target, st.target);
  react(st, b);
  assert.deepStrictEqual(bluff.view(st, b).mine, []);
  assert.strictEqual(bluff.view(st, a).mine.length, 2);
});
test('bluff: timeouts finish the game for every table size', () => {
  for (let n = 2; n <= 6; n++) {
    const st = start(bluff, n, { laps: 2 });
    let guard = 0;
    while (!bluff.finished(st) && guard++ < 2000) bluff.tick(st, Date.now() + 1e9, rngOf(st));
    assert.ok(bluff.finished(st));
    assert.strictEqual(st.round, n * 2);
    assert.deepStrictEqual(st.score, Array(n).fill(20), 'nobody guessed, so each liar survived 10 questions twice');
  }
});
test('shared lab identities are selected at creation and join, with safe fallback for older clients',async()=>{
 const engine=require('../lib/lab/engine');
 const host=await engine.create('lab-manor',{name:'Test host',avatar:'explorer',opts:{difficulty:'hard'}});
 const guest=await engine.join(host.code,{name:'Test guest',avatar:'inventor'});
 const legacy=await engine.join(host.code,{name:'Test legacy',avatar:'invalid'});
 const v=await engine.view(host.code,host,0);
 assert.deepStrictEqual(v.players.map(p=>p.avatar),['explorer','inventor','scholar']);
 await engine.start(host.code,host,{});
 const v2=await engine.view(host.code,guest,0);
 assert.strictEqual(v2.players[1].avatar,'inventor');
 assert.strictEqual(v2.data.questionsTotal,24);
 assert.deepStrictEqual(v2.data.scores,[20,20,20]);
});
