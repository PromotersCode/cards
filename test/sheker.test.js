const test = require('node:test'), assert = require('node:assert');
const load = () => import('../public/sheker/logic.js');

test('מותר לשקר פעם אחת: כל דמות וכל שקר מפוענחים נכון, בחפיסות אקראיות', async () => {
  const { PEOPLE, CARDS, makeDeck, decode } = await load();
  assert.equal(new Set(PEOPLE.map(p => p.name)).size, 16);
  for (let i = 0; i < 200; i++) {
    const deck = makeDeck(), seen = new Set();
    for (let person = 0; person < 16; person++) for (const lie of [null, ...Array(CARDS).keys()]) {
      // התשובות נגזרות ממה שהשחקן רואה על הקלפים, לא מהחתימות
      const answers = deck.cards.map((card, c) => Number(card.includes(person) !== (c === lie)));
      assert.deepEqual(decode(deck, answers), { person, lie });
      seen.add(answers.join(''));
    }
    assert.equal(seen.size, 128, 'כל סדרת תשובות מתאימה למצב אחד בדיוק');
  }
});

test('מותר לשקר פעם אחת: 8 דמויות בכל קלף, ואין דמות שמופיעה בכל הקלפים או באף קלף', async () => {
  const { CARDS, makeDeck } = await load();
  for (let i = 0; i < 200; i++) {
    const { cards } = makeDeck();
    assert.equal(cards.length, CARDS);
    cards.forEach(c => assert.equal(new Set(c).size, 8));
    for (let p = 0; p < 16; p++) { const n = cards.filter(c => c.includes(p)).length; assert.ok(n > 0 && n < CARDS); }
  }
});

test('מותר לשקר פעם אחת, מצב פענוח: לכל חידה פתרון יחיד, והניקוד נכון', async () => {
  const { makeRiddle, decode, scoreGuess, mismatches } = await load();
  const lies = new Set();
  for (let i = 0; i < 2000; i++) {
    const r = makeRiddle();
    lies.add(r.lie);
    r.answers.forEach((a, c) => assert.equal(a, Number(r.deck.cards[c].includes(r.person) !== (c === r.lie))));
    assert.deepEqual(decode(r.deck, r.answers), { person: r.person, lie: r.lie });
    const other = (r.person + 1) % 16;
    assert.ok(mismatches(r.deck, other, r.answers).length >= 2);
    assert.equal(scoreGuess(r, r.person, r.lie), 3);
    assert.equal(scoreGuess(r, r.person, r.lie === 0 ? null : 0), 1);
    assert.equal(scoreGuess(r, other, r.lie), 0);
  }
  assert.equal(lies.size, 8, 'שקר בכל אחד מהקלפים, וגם בלי שקר');
});

test('למדו את הקסם: החישוב בראש נותן את התשובה הנכונה בכל 128 המקרים', async () => {
  const { MAGIC_DECK, CARDS, PEOPLE, GROUPS, magicDecode, countYes, decode } = await load();
  MAGIC_DECK.cards.forEach(c => assert.equal(c.length, 8));
  for (let person = 0; person < 16; person++) for (const lie of [null, ...Array(CARDS).keys()]) {
    const answers = MAGIC_DECK.cards.map((card, c) => Number(card.includes(person) !== (c === lie)));
    assert.deepEqual(magicDecode(answers), { person, lie });
    assert.deepEqual(decode(MAGIC_DECK, answers), { person, lie });
    if (lie === null) GROUPS.forEach(g => assert.equal(countYes(answers, g.cards) % 2, 0));
  }
  // הדוגמה מההסבר: ״כן״ בקלפים 2, 3, 7
  const r = magicDecode([0, 1, 1, 0, 0, 0, 1]);
  assert.equal(PEOPLE[r.person].name, 'דוד'); assert.equal(r.lie, 5);
});
