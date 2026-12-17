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
