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
