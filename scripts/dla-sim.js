// סימולציה של דְלֹאיָדַע עם בוטים פשוטים: בודקת שכל משחק מסתיים בניצחון, בלי מצב תקוע ובלי חריגה,
// ומודדת כמה סיבובים לוקח להגיע ליעד. מריצים: node scripts/dla-sim.js [מספר משחקים] [dla|klasbit]
const PACK = process.argv[3] || 'dla';
const E = PACK === 'dla' ? require('../lib/dla-engine') : require('../lib/dla-engine').make(require('../public/games/dla-rules').create(require(`../public/games/${PACK}-data.json`)));
const R = E.R;
const TOTAL = R.DATA.wordCards.length + R.DATA.actionCards.length;

const seeded = seed => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// ההכרזה הכי שווה שיש ביד, או null
function bestDeclare(s, p) {
  const hand = p.hand.filter(c => R.isWord(c) && !(s.forced[p.pid] === c));
  let best = null;
  for (const idm of R.DATA.idioms) {
    const { size, picks } = R.bestCover(hand, idm.id);
    const L = idm.words.length;
    const ok = size === L || (L > s.partialMin && size >= s.partialMin);
    if (ok && (!best || size > best.points)) best = { idiom: idm.id, picks, points: size };
  }
  return best;
}
// כמה קרוב הבוט לביטוי כלשהו (לבחירה מה לקחת ומה להניח)
function potential(s, hand) {
  let v = 0;
  for (const idm of R.DATA.idioms) { const n = R.bestCover(hand, idm.id).size; v = Math.max(v, n / idm.words.length + n * 0.01); }
  return v;
}
function bot(s, rng) {
  if (s.phase === 'action') {
    const pd = s.pending;
    if (pd.step === 'parallel') {
      const p = s.players.find(x => pd.choices[x.pid] === undefined && x.hand.length);
      return [p.pid, { type: 'choose', card: worst(s, p, rng) }];
    }
    const by = s.players.find(x => x.pid === pd.by), byI = s.players.indexOf(by);
    const prev = s.players[((byI - s.dir) % s.players.length + s.players.length) % s.players.length];
    const next = s.players[((byI + s.dir) % s.players.length + s.players.length) % s.players.length];
    switch (pd.key) {
      case 'venahafoch_hu': return [by.pid, rng() < 0.5 ? { type: 'choose', mode: 'reverse' } : { type: 'choose', mode: 'swap', a: by.pid, b: s.players[(byI + 1) % s.players.length].pid }];
      case 'ad_dela_yada': return [by.pid, { type: 'choose', pos: Math.floor(rng() * next.hand.length) }];
      case 'nadda_shnat_hamelech': return [by.pid, { type: 'choose', target: next.pid, pos: Math.floor(rng() * next.hand.length) }];
      case 'matanot_laevyonim':
        if (pd.step === 'choose') return [by.pid, by.hand.length ? { type: 'choose', card: worst(s, by, rng) } : { type: 'choose', skip: true }];
        if (pd.step === 'answer') return [prev.pid, { type: 'choose', accept: true }];
        return [prev.pid, { type: 'choose', card: worst(s, prev, rng) }];
    }
  }
  const p = s.players[s.turn];
  if (s.phase === 'take') {
    const top = s.discard[s.discard.length - 1];
    const useTop = top && R.isWord(top) && potential(s, [...p.hand, top]) > potential(s, p.hand) + 0.05;
    return [p.pid, { type: 'take', from: useTop ? 'discard' : 'deck' }];
  }
  // בוט פשוט: מפעיל קלף פעולה ברגע שיש לו
  const act = p.hand.find(c => R.isAction(c) && s.forced[p.pid] !== c);
  if (act) return [p.pid, { type: 'play', card: act }];
  if (!s.declared) { const d = bestDeclare(s, p); if (d) return [p.pid, { type: 'declare', idiom: d.idiom, picks: d.picks }]; }
  const forced = s.forced[p.pid];
  return [p.pid, { type: 'place', card: forced && p.hand.includes(forced) ? forced : worst(s, p, rng) }];
}
// הקלף שהכי פחות חבל לוותר עליו
function worst(s, p, rng) {
  let best = null, bv = -1;
  for (const c of p.hand) {
    const v = potential(s, p.hand.filter(x => x !== c)) + rng() * 0.001;
    if (v > bv) { bv = v; best = c; }
  }
  return best;
}

function play(level, length, n, seed) {
  const rng = seeded(seed);
  let s = E.newGame({ level, length, players: Array.from({ length: n }, (_, i) => ({ pid: 'b' + i, name: 'בוט' + i })) }, { rng, now: 0 });
  let steps = 0;
  while (!s.winner) {
    if (++steps > 20000) return { stuck: true, turns: s.turns };
    const [pid, a] = bot(s, rng);
    s = E.applyAction(s, pid, a, { rng, now: steps });
    // שמירת הקלפים: כל הקלפים בחבילה, כל אחד במקום אחד בלבד
    const all = [...s.deck, ...s.discard, ...s.players.flatMap(p => p.hand), ...(s.pending ? [s.pending.card] : [])];
    if (all.length !== TOTAL || new Set(all).size !== TOTAL) return { broken: true, turns: s.turns, count: all.length };
    if (s.players.some(p => p.hand.length > s.handSize + 2)) return { broken: true, turns: s.turns, overflow: true };
  }
  const w = s.players.find(p => p.pid === s.winner);
  return { turns: s.turns, rounds: s.turns / n, score: w.score, target: s.target };
}

const N = Number(process.argv[2]) || 1000;
const levels = Object.keys(R.DATA.levels), lengths = Object.keys(R.DATA.lengths), counts = [2, 3, 4, 5, 6];
const combos = levels.flatMap(l => lengths.flatMap(g => counts.map(n => [l, g, n])));
const per = Math.ceil(N / combos.length);
let games = 0, stuck = 0, broken = 0, notWon = 0;
const rounds4 = {};
const t0 = Date.now();
for (const [l, g, n] of combos) for (let k = 0; k < per; k++) {
  const r = play(l, g, n, 1000 * games + 17);
  games++;
  if (r.stuck) stuck++; else if (r.broken) { broken++; console.log('חריגה', l, g, n, r); }
  else if (r.score < r.target) notWon++;
  else if (n === 4) (rounds4[`${g}|${l}`] ||= []).push(r.rounds);
}
console.log(`משחקים: ${games} · נתקעו: ${stuck} · חריגות: ${broken} · נגמרו בלי ניצחון: ${notWon} · ${((Date.now() - t0) / 1000).toFixed(1)} שניות`);
console.log('\nסיבובים עד היעד, 4 שחקנים (ממוצע):');
console.log('יעד      | קל   | בינוני | קשה');
for (const g of lengths) {
  const avg = l => { const a = rounds4[`${g}|${l}`] || []; return a.length ? (a.reduce((x, y) => x + y, 0) / a.length).toFixed(1) : '-'; };
  console.log(`${String(R.DATA.lengths[g].target).padEnd(3)} נקודות | ${avg('easy').padEnd(4)} | ${avg('medium').padEnd(6)} | ${avg('hard')}`);
}
process.exit(stuck || broken || notWon ? 1 : 0);
