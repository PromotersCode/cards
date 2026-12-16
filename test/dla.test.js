// בדיקות לדְלֹאיָדַע: אימות הנתונים, אימות הכרזות, קופה ריקה וכל קלפי הפעולה. מריצים: node --test test/
const test = require('node:test');
const assert = require('node:assert/strict');
const E = require('../lib/dla-engine');
const R = E.R;

const seeded = seed => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const ctx = (seed = 1, now = 1000) => ({ rng: seeded(seed), now });
const players = n => Array.from({ length: n }, (_, i) => ({ pid: 'p' + i, name: 'שחקן' + i }));
// קלף שיש עליו מילה מסוימת (ובאיזו צלע)
const cardWith = (word, not = []) => { for (const c of R.DATA.wordCards) { if (not.includes(c.id)) continue; const side = R.SIDES.find(s => c.words[s] === word); if (side) return { card: c.id, side }; } throw new Error('אין קלף עם ' + word); };
const picksFor = (words, not = []) => { const used = [...not]; return words.map(w => { const p = cardWith(w, used); used.push(p.card); return p; }); };
const idiomByText = t => R.DATA.idioms.find(i => i.text === t);

// ───── 1. אימות נתונים ─────
test('נתונים: 48 קלפי מילים, 4 מילים שונות בכל קלף, 6 קלפי פעולה, 18 ביטויים', () => {
  assert.equal(R.DATA.wordCards.length, 48);
  assert.equal(R.DATA.actionCards.length, 6);
  assert.equal(R.DATA.idioms.length, 18);
  for (const c of R.DATA.wordCards) assert.equal(new Set(R.wordsOf(c.id)).size, 4, c.id);
});
test('נתונים: כל מילה שייכת לביטוי', () => {
  const all = new Set(R.DATA.idioms.flatMap(i => i.words));
  for (const c of R.DATA.wordCards) for (const w of R.wordsOf(c.id)) assert.ok(all.has(w), `${c.id}: ${w}`);
});
test('נתונים: כל ביטוי אפשר להרכיב שלם מקלפים שונים (bipartite matching)', () => {
  const ids = R.DATA.wordCards.map(c => c.id);
  for (const i of R.DATA.idioms) assert.equal(R.bestCover(ids, i.id).size, i.words.length, i.text);
});
test('נתונים: אורך כל ביטוי תואם את מספר המילים שלו', () => {
  for (const i of R.DATA.idioms) assert.equal(i.length, i.words.length, i.text);
});

// ───── 2. אימות הכרזה ─────
test('הכרזה: ביטוי שלם, בכל סדר', () => {
  const idm = idiomByText('נכנס יין יצא סוד');
  const picks = picksFor(idm.words).reverse();
  const v = R.validateDeclare(picks.map(p => p.card), idm.id, picks, 4);
  assert.deepEqual(v, { ok: true, points: 4, full: true });
});
test('הכרזה: חלקי מותר רק בביטוי ארוך מהסף, ועם לפחות partialMin מילים', () => {
  const idm = idiomByText('מי יודע אם לעת כזאת הגעת למלכות'); // 7
  const picks = picksFor(idm.words.slice(0, 3));
  assert.deepEqual(R.validateDeclare(picks.map(p => p.card), idm.id, picks, 3), { ok: true, points: 3, full: false });
  assert.equal(R.validateDeclare(picks.map(p => p.card), idm.id, picks, 4).ok, false); // בינוני: צריך 4
  const short = picksFor(idm.words.slice(0, 2));
  assert.equal(R.validateDeclare(short.map(p => p.card), idm.id, short, 3).ok, false);
});
test('הכרזה: ביטוי קצר מהסף חייב להיות שלם', () => {
  const idm = idiomByText('והעיר שושן צהלה ושמחה'); // 4, בבינוני partialMin=4
  const picks = picksFor(idm.words.slice(0, 3));
  const v = R.validateDeclare(picks.map(p => p.card), idm.id, picks, 3); // קל: 4 > 3, מותר חלקי עם 3
  assert.equal(v.ok, true);
  const v2 = R.validateDeclare(picks.map(p => p.card), idm.id, picks, 4); // בינוני: 4 <= 4, חייב שלם
  assert.equal(v2.ok, false); assert.match(v2.error, /שלם/);
});
test('הכרזה: מילה כפולה ("וכאשר אבדתי אבדתי") מותרת פעמיים מקלפים שונים, לא שלוש', () => {
  const idm = idiomByText('וכאשר אבדתי אבדתי');
  const picks = picksFor(['וכאשר', 'אבדתי', 'אבדתי']);
  assert.equal(R.validateDeclare(picks.map(p => p.card), idm.id, picks, 3).ok, true);
  let extra; try { extra = picksFor(['אבדתי', 'אבדתי', 'אבדתי']); } catch { extra = null; }
  if (extra) assert.equal(R.validateDeclare(extra.map(p => p.card), idm.id, extra, 2).ok, false);
});
test('הכרזה: מילה שלא בביטוי נדחית, ואותו קלף פעמיים נדחה', () => {
  const idm = idiomByText('עד דלא ידע');
  const picks = picksFor(['עד', 'דלא']); picks.push(cardWith('שושן', picks.map(p => p.card)));
  assert.equal(R.validateDeclare(picks.map(p => p.card), idm.id, picks, 3).ok, false);
  const p = picksFor(['עד']);
  assert.equal(R.validateDeclare([p[0].card], idm.id, [p[0], p[0]], 1).ok, false);
});
test('הצעת צלעות: suggest מחזיר את הצלע הנכונה לכל קלף', () => {
  const idm = idiomByText('פור הוא הגורל');
  const picks = picksFor(idm.words);
  const sug = R.suggest(picks.map(p => p.card), idm.id);
  assert.equal(sug.length, 3);
  for (const s of sug) assert.ok(idm.words.includes(R.wordOf(s.card, s.side)));
});

// ───── מצבים לבדיקה ─────
const CLASSIC = { autoParallel: false, instantGift: false }; // כמו בשולחן: כל אחד בוחר בעצמו
function game(n = 4, seed = 3, opt = {}) { return E.newGame({ level: 'easy', length: 'short', players: players(n), ...opt }, ctx(seed)); }
// מעמיד את קלף הפעולה בראש הקופה, השחקן שבתור מושך אותו ליד ומפעיל אותו
function drawAction(s, key, seed = 5) {
  const id = R.DATA.actionCards.find(a => a.key === key).id;
  s = structuredClone(s); s.deck = [id, ...s.deck.filter(c => c !== id)];
  for (const p of s.players) p.hand = p.hand.filter(c => c !== id);
  s.discard = s.discard.filter(c => c !== id);
  const pid = s.players[s.turn].pid;
  s = E.applyAction(s, pid, { type: 'take', from: 'deck' }, ctx(seed));
  assert.ok(s.players[s.turn].hand.includes(id), 'קלף הפעולה נכנס ליד');
  return E.applyAction(s, pid, { type: 'play', card: id }, ctx(seed));
}

test('הכנה: מחלקים רק קלפי מילים, הערימה הגלויה נפתחת בקלף מילים, כל 54 הקלפים קיימים', () => {
  for (let seed = 1; seed < 40; seed++) {
    const s = game(6, seed);
    for (const p of s.players) { assert.equal(p.hand.length, 7); assert.ok(p.hand.every(R.isWord)); }
    assert.ok(R.isWord(s.discard[0]));
    const all = [...s.deck, ...s.discard, ...s.players.flatMap(p => p.hand)];
    assert.equal(all.length, 54); assert.equal(new Set(all).size, 54);
  }
});
test('תור: לוקחים, מכריזים, מניחים, משלימים יד', () => {
  let s = game(3, 7);
  const p = s.players[s.turn];
  s = E.applyAction(s, p.pid, { type: 'take', from: 'discard' }, ctx());
  assert.equal(s.players[s.turn].hand.length, 8);
  assert.throws(() => E.applyAction(s, p.pid, { type: 'take', from: 'deck' }, ctx()), /כבר לקחת/);
  const me = s.players.find(x => x.pid === p.pid);
  s = E.applyAction(s, p.pid, { type: 'place', card: me.hand[0] }, ctx());
  assert.equal(s.players.find(x => x.pid === p.pid).hand.length, 7);
  assert.notEqual(s.players[s.turn].pid, p.pid);
});
test('אי אפשר לקחת קלף פעולה מהערימה הגלויה', () => {
  let s = game(3, 7); s.discard.push(R.DATA.actionCards[0].id);
  assert.throws(() => E.applyAction(s, s.players[s.turn].pid, { type: 'take', from: 'discard' }, ctx()), /קלף פעולה/);
});
test('הכרזה במשחק: ניקוד, הקלפים חוזרים לקופה, ניצחון ביעד', () => {
  let s = game(2, 9);
  const p = s.players[s.turn], idm = idiomByText('מי יודע אם לעת כזאת הגעת למלכות');
  const picks = picksFor(idm.words);
  // הקלפים יוצאים מכל מקום אחר ונכנסים ליד
  const ids = picks.map(x => x.card);
  s.deck = s.deck.filter(c => !ids.includes(c)); s.discard = s.discard.filter(c => !ids.includes(c));
  for (const q of s.players) { const keep = q.hand.filter(c => !ids.includes(c)); s.deck.push(...q.hand.filter(c => ids.includes(c))); q.hand = keep; }
  p.hand.push(...ids); p.score = 15;
  s = E.applyAction(s, p.pid, { type: 'take', from: 'discard' }, ctx());
  const deckBefore = s.deck.length;
  s = E.applyAction(s, p.pid, { type: 'declare', idiom: idm.id, picks }, ctx());
  const me = s.players.find(x => x.pid === p.pid);
  assert.equal(me.score, 22); assert.equal(s.winner, p.pid); assert.equal(s.deck.length, deckBefore + 7);
  assert.ok(ids.every(c => !me.hand.includes(c)));
});
test('הכרזה אחת בתור; הכרזה לא תקינה לא מענישה', () => {
  let s = game(2, 11);
  const p = s.players[s.turn];
  s = E.applyAction(s, p.pid, { type: 'take', from: 'deck' }, ctx());
  if (s.phase !== 'main') return;
  const before = structuredClone(s);
  assert.throws(() => E.applyAction(s, p.pid, { type: 'declare', idiom: 'I01', picks: [{ card: s.players[s.turn].hand[0], side: 'top' }] }, ctx()));
  assert.deepEqual(s, before);
});
test('קופה ריקה: הערימה הגלויה חוץ מהעליון מתערבבת לקופה', () => {
  let s = game(2, 13);
  const p = s.players[s.turn];
  s.discard.push(...s.deck.filter(R.isWord)); s.deck = s.deck.filter(R.isAction).slice(0, 0);
  const top = s.discard[s.discard.length - 1], total = s.discard.length;
  s = E.applyAction(s, p.pid, { type: 'take', from: 'deck' }, ctx());
  assert.equal(s.discard[0], top);
  assert.ok(s.deck.length + s.discard.length + 1 >= total - 1);
  assert.ok(s.log.some(l => /עורבבה/.test(l.text)));
});

// ───── קלפי פעולה ─────
for (const dir of [1, -1]) {
  const label = dir === 1 ? '' : ' (אחרי היפוך כיוון)';
  test('משלוח מנות: כל אחד מעביר קלף לשחקן ששיחק לפניו' + label, () => {
    let s = game(4, 21, { config: CLASSIC }); s.dir = dir;
    s = drawAction(s, 'mishloach_manot');
    assert.equal(s.phase, 'action');
    const gave = {};
    for (const p of s.players) { gave[p.pid] = p.hand[0]; }
    for (const p of s.players) s = E.applyAction(s, p.pid, { type: 'choose', card: gave[p.pid] }, ctx());
    // הקודם של i לפי הכיוון קיבל את הקלף של i
    s.players.forEach((p, i) => {
      const prev = s.players[((i - dir) % 4 + 4) % 4];
      assert.ok(prev.hand.includes(gave[p.pid]), `${prev.pid} קיבל מ-${p.pid}`);
      assert.ok(!p.hand.includes(gave[p.pid]));
    });
    assert.ok(R.isAction(s.discard.at(-1)) || s.phase === 'action');
  });
  test('רעשן: כל אחד מניח קלף ומושך חדש' + label, () => {
    let s = game(3, 22, { config: CLASSIC }); s.dir = dir;
    s = drawAction(s, 'raashan');
    const sizes = s.players.map(p => p.hand.length), put = s.players.map(p => p.hand[1]);
    for (const p of s.players) s = E.applyAction(s, p.pid, { type: 'choose', card: p.hand[1] }, ctx());
    s.players.forEach((p, i) => { assert.ok(!p.hand.includes(put[i])); });
    for (const c of put) assert.ok(s.discard.includes(c));
    // היד של מי שלא שלף נשארה באותו גודל; לשולף נוסף קלף אחרי הפעולה
    s.players.forEach((p, i) => { if (i !== s.turn) assert.equal(p.hand.length, sizes[i]); });
  });
  test('ונהפוך הוא: היפוך כיוון והחלפת ידיים' + label, () => {
    let s = game(4, 23); s.dir = dir;
    let t = drawAction(s, 'venahafoch_hu');
    const by = t.players[t.turn].pid;
    t = E.applyAction(t, by, { type: 'choose', mode: 'reverse' }, ctx());
    assert.equal(t.dir, -dir);
    let u = drawAction(s, 'venahafoch_hu');
    const [a, b] = [u.players[0], u.players[2]], ha = a.hand.slice(), hb = b.hand.slice();
    u = E.applyAction(u, u.players[u.turn].pid, { type: 'choose', mode: 'swap', a: a.pid, b: b.pid }, ctx());
    const A = u.players.find(x => x.pid === a.pid), B = u.players.find(x => x.pid === b.pid);
    // השולף מושך קלף נוסף אחרי הפעולה, ולכן משווים רק את הקלפים שהיו
    assert.ok(hb.every(c => A.hand.includes(c))); assert.ok(ha.every(c => B.hand.includes(c)));
  });
  test('עד דלא ידע: השחקן הבא חייב להניח את הקלף שנבחר' + label, () => {
    let s = game(3, 24); s.dir = dir;
    s = drawAction(s, 'ad_dela_yada');
    const byI = s.turn, nxtI = ((byI + dir) % 3 + 3) % 3, nxt = s.players[nxtI];
    const chosen = nxt.hand[2];
    s = E.applyAction(s, s.players[byI].pid, { type: 'choose', pos: 2 }, ctx());
    assert.equal(s.forced[nxt.pid], chosen);
    // השולף מסיים את התור
    const me = s.players[byI];
    if (s.phase === 'main') s = E.applyAction(s, me.pid, { type: 'place', card: me.hand[0] }, ctx());
    assert.equal(s.players[s.turn].pid, nxt.pid);
    s = E.applyAction(s, nxt.pid, { type: 'take', from: 'discard' }, ctx());
    const other = s.players[s.turn].hand.find(c => c !== chosen);
    assert.throws(() => E.applyAction(s, nxt.pid, { type: 'place', card: other }, ctx()), /עד דלא ידע/);
    s = E.applyAction(s, nxt.pid, { type: 'place', card: chosen }, ctx());
    assert.equal(s.discard.at(-1), chosen); assert.equal(s.forced[nxt.pid], undefined);
  });
  test('מתנות לאביונים: הצעה, קבלה והחלפה; וגם סירוב' + label, () => {
    let s = game(4, 25, { config: CLASSIC }); s.dir = dir;
    let t = drawAction(s, 'matanot_laevyonim');
    const byI = t.turn, by = t.players[byI], prev = t.players[((byI - dir) % 4 + 4) % 4];
    const gift = by.hand[0], back = prev.hand[0];
    t = E.applyAction(t, by.pid, { type: 'choose', card: gift }, ctx());
    assert.throws(() => E.applyAction(t, by.pid, { type: 'choose', accept: true }, ctx()));
    t = E.applyAction(t, prev.pid, { type: 'choose', accept: true }, ctx());
    t = E.applyAction(t, prev.pid, { type: 'choose', card: back }, ctx());
    assert.ok(t.players.find(x => x.pid === prev.pid).hand.includes(gift));
    assert.ok(t.players.find(x => x.pid === by.pid).hand.includes(back));
    let u = drawAction(s, 'matanot_laevyonim');
    const h = u.players.map(p => p.hand.slice());
    u = E.applyAction(u, by.pid, { type: 'choose', card: gift }, ctx());
    u = E.applyAction(u, prev.pid, { type: 'choose', accept: false }, ctx());
    assert.deepEqual(u.players.find(x => x.pid === prev.pid).hand, h[u.players.findIndex(x => x.pid === prev.pid)]);
  });
  test('נדדה שנת המלך: הצצה רק לשולף, ל-5 שניות' + label, () => {
    let s = game(3, 26); s.dir = dir;
    s = drawAction(s, 'nadda_shnat_hamelech');
    const by = s.players[s.turn], t = s.players[(s.turn + 1) % 3];
    s = E.applyAction(s, by.pid, { type: 'choose', target: t.pid, pos: 1 }, ctx(1, 1000));
    assert.equal(s.peeks.length, 1);
    assert.deepEqual({ pid: s.peeks[0].pid, card: s.peeks[0].card, until: s.peeks[0].until }, { pid: by.pid, card: t.hand[1], until: 6000 });
  });
}
test('קלף פעולה: נכנס ליד ולא מתבצע מיד; מפעילים מתי שרוצים, ואחר כך התור ממשיך', () => {
  let s = game(3, 31);
  const id = R.DATA.actionCards.find(a => a.key === 'venahafoch_hu').id;
  s.deck = [id, ...s.deck.filter(c => c !== id)];
  const by = s.players[s.turn];
  s = E.applyAction(s, by.pid, { type: 'take', from: 'deck' }, ctx());
  assert.equal(s.phase, 'main'); assert.ok(s.players[s.turn].hand.includes(id));
  // אי אפשר להפעיל קלף פעולה בתור של מישהו אחר, ואי אפשר להכריז איתו
  const other = s.players[(s.turn + 1) % 3];
  assert.throws(() => E.applyAction(s, other.pid, { type: 'play', card: id }, ctx()), /לא התור/);
  s = E.applyAction(s, by.pid, { type: 'play', card: id }, ctx());
  assert.equal(s.phase, 'action');
  s = E.applyAction(s, by.pid, { type: 'choose', mode: 'reverse' }, ctx());
  assert.equal(s.phase, 'main'); assert.equal(s.discard.at(-1), id); assert.equal(s.dir, -1);
  // אפשר גם להפעיל לפני הלקיחה, ואז ממשיכים ללקיחה
  let t = game(3, 32); t.players[t.turn].hand.push(id); t.deck = t.deck.filter(c => c !== id);
  t = E.applyAction(t, t.players[t.turn].pid, { type: 'play', card: id }, ctx());
  t = E.applyAction(t, t.players[t.turn].pid, { type: 'choose', mode: 'reverse' }, ctx());
  assert.equal(t.phase, 'take');
});
test('קלף פעולה אפשר גם להניח בלי להפעיל אותו', () => {
  let s = game(3, 33);
  const id = R.DATA.actionCards[0].id; s.deck = [id, ...s.deck.filter(c => c !== id)];
  const by = s.players[s.turn];
  s = E.applyAction(s, by.pid, { type: 'take', from: 'deck' }, ctx());
  s = E.applyAction(s, by.pid, { type: 'place', card: id }, ctx());
  assert.equal(s.discard.at(-1), id);
});
test('זמן: תור שנגמר מבוצע אוטומטית; בחירה מקבילה שנגמרה נבחרת אקראית', () => {
  let s = game(3, 41);
  const p = s.players[s.turn].pid;
  s = E.tick(s, { ...ctx(), now: s.deadline + 1 });
  assert.notEqual(s.players[s.turn].pid === p && s.phase === 'take', true);
  let t = drawAction(game(3, 42, { config: CLASSIC }), 'raashan');
  t = E.tick(t, { ...ctx(), now: t.deadline + 1 });
  assert.notEqual(t.pending?.key, 'raashan');
});
test('שחקן שעוזב: הקלפים חוזרים לקופה והמשחק ממשיך', () => {
  let s = game(3, 51);
  const leaving = s.players[s.turn], deck = s.deck.length;
  s = E.leave(s, leaving.pid, ctx());
  assert.equal(s.players.length, 2); assert.equal(s.deck.length, deck + 7); assert.equal(s.phase, 'take');
  s = E.leave(s, s.players[0].pid, ctx());
  assert.equal(s.phase, 'finished');
});
test('הכרזה עם כל הקלפים שביד: היד מושלמת והתור עובר', () => {
  let s = game(2, 61);
  const p = s.players[s.turn], idm = idiomByText('עד דלא ידע');
  const picks = picksFor(idm.words), ids = picks.map(x => x.card);
  for (const q of s.players) q.hand = q.hand.filter(c => !ids.includes(c));
  s.deck = s.deck.filter(c => !ids.includes(c)); s.discard = s.discard.filter(c => !ids.includes(c));
  s.deck.push(...p.hand); p.hand = ids.slice(0, 2);
  s.discard.push(ids[2]);
  s = E.applyAction(s, p.pid, { type: 'take', from: 'discard' }, ctx());
  s = E.applyAction(s, p.pid, { type: 'declare', idiom: idm.id, picks }, ctx());
  assert.equal(s.players.find(x => x.pid === p.pid).hand.length, 7);
  assert.notEqual(s.players[s.turn].pid, p.pid);
});

// ───── התאמות לאונליין (ברירת המחדל) ─────
test('אונליין: תור של דקה ורבע', () => {
  const s = game(3, 70);
  assert.equal(s.cfg.turnMs, 75000);
});
for (const dir of [1, -1]) {
  test('אונליין: משלוח מנות מתבצע מיד, קלף אקראי מכל יד' + (dir === 1 ? '' : ' (הפוך)'), () => {
    let s = game(4, 71); s.dir = dir;
    const before = s.players.map(p => p.hand.length);
    s = drawAction(s, 'mishloach_manot');
    assert.equal(s.pending, null); assert.notEqual(s.phase, 'action');
    assert.ok(R.isAction(s.discard.at(-1)));
    // כל אחד נתן אחד וקיבל אחד: גודל היד נשמר (לשולף: +1 מהקופה, -1 קלף הפעולה)
    s.players.forEach((p, i) => assert.equal(p.hand.length, before[i]));
    assert.equal(s.players.reduce((n, p) => n + p.hand.length, 0) + s.deck.length + s.discard.length, 54);
  });
  test('אונליין: רעשן מתבצע מיד' + (dir === 1 ? '' : ' (הפוך)'), () => {
    let s = game(3, 72); s.dir = dir;
    const disc = s.discard.length;
    s = drawAction(s, 'raashan');
    assert.equal(s.pending, null);
    assert.equal(s.discard.length, disc + 3 + 1); // 3 קלפים מהשחקנים + קלף הפעולה
    assert.equal(s.players.reduce((n, p) => n + p.hand.length, 0) + s.deck.length + s.discard.length, 54);
  });
  test('אונליין: מתנות לאביונים: נותנים ומקבלים מיד קלף אקראי' + (dir === 1 ? '' : ' (הפוך)'), () => {
    let s = game(4, 73); s.dir = dir;
    let t = drawAction(s, 'matanot_laevyonim');
    const byI = t.turn, by = t.players[byI], prev = t.players[((byI - dir) % 4 + 4) % 4];
    const gift = by.hand[0], prevHand = prev.hand.slice(), bySize = by.hand.length;
    t = E.applyAction(t, by.pid, { type: 'choose', card: gift }, ctx());
    assert.equal(t.pending, null);
    const P = t.players.find(x => x.pid === prev.pid), B = t.players.find(x => x.pid === by.pid);
    assert.ok(P.hand.includes(gift)); assert.equal(P.hand.length, prevHand.length);
    const got = B.hand.filter(c => !by.hand.includes(c));
    assert.equal(got.length, 1); assert.ok(prevHand.includes(got[0])); assert.equal(B.hand.length, bySize);
  });
}

// ───── קלאסביט: אותו מנוע, חבילת פתגמים ─────
const KB = require('../public/games/klasbit-data.json');
const KR = require('../public/games/dla-rules').create(KB);
const KE = require('../lib/dla-engine').make(KR);
test('קלאסביט: נתונים תקינים, וכל פתגם אפשר להרכיב מהקלפים', () => {
  const all = KB.wordCards.map(c => c.id), words = new Set(KB.idioms.flatMap(i => i.words));
  assert.equal(KB.idioms.length, 20);
  for (const c of KB.wordCards) {
    const w = Object.values(c.words);
    assert.equal(new Set(w).size, 4, c.id);
    for (const x of w) assert.ok(words.has(x), x);
  }
  for (const i of KB.idioms) assert.equal(KR.bestCover(all, i.id).size, i.length, i.text);
  assert.deepEqual(KB.actionCards.map(a => a.key).sort(), R.DATA.actionCards.map(a => a.key).sort());
});
test('קלאסביט: משחק מתחיל, והכרזה על פתגם שלם מזכה בנקודות', () => {
  let s = KE.newGame({ level: 'easy', length: 'short', players: players(2) }, ctx(80));
  assert.equal(s.deck.length + s.discard.length + s.players.reduce((n, p) => n + p.hand.length, 0), KB.wordCards.length + 6);
  const p = s.players[s.turn], idm = KB.idioms.find(i => i.text === 'מעז יצא מתוק');
  // מעמידים ביד קלפים שמכסים את הפתגם
  const cover = KR.bestCover(KB.wordCards.map(c => c.id), idm.id).picks;
  const ids = cover.map(x => x.card);
  for (const q of s.players) q.hand = q.hand.filter(c => !ids.includes(c));
  s.deck = s.deck.filter(c => !ids.includes(c)); s.discard = s.discard.filter(c => !ids.includes(c));
  p.hand = [...ids, ...p.hand].slice(0, 7);
  s.deck.push(...p.hand.splice(7));
  s = KE.applyAction(s, p.pid, { type: 'take', from: 'deck' }, ctx());
  s = KE.applyAction(s, p.pid, { type: 'declare', idiom: idm.id, picks: cover }, ctx());
  assert.equal(s.players.find(x => x.pid === p.pid).score, 3);
  assert.match(s.log.at(-1).text + s.reveal.text, /מעז יצא מתוק/);
});
