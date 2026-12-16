// דְלֹאיָדַע: חוקים משותפים לשרת ולדפדפן. כל הנתונים (קלפים, מילים, ביטויים) נטענים מ-dla-data.json,
// לא מוקלדים כאן. בשרת: require. בדפדפן: DlaRules.create(await (await fetch('/games/dla-data.json')).json()).
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = Object.assign(factory(require('./dla-data.json')), { create: factory });
  else root.DlaRules = { create: factory };
})(typeof self !== 'undefined' ? self : this, function (DATA) {
  const SIDES = ['top', 'right', 'bottom', 'left'];
  const cards = new Map([...DATA.wordCards, ...DATA.actionCards].map(c => [c.id, c]));
  const idioms = new Map(DATA.idioms.map(i => [i.id, i]));
  const isAction = id => cards.get(id)?.type === 'action';
  const isWord = id => cards.get(id)?.type === 'word';
  const wordOf = (id, side) => cards.get(id)?.words?.[side];
  const wordsOf = id => (isWord(id) ? SIDES.map(s => cards.get(id).words[s]) : []);

  // התאמה דו-צדדית (Kuhn): קלפים ← מקומות במילות הביטוי. מחזיר לכל קלף את המקום שלו, או -1.
  // allowed(cardIndex, slotIndex) קובע אם הקלף יכול לכסות את המקום.
  function match(nCards, nSlots, allowed) {
    const slotOwner = new Array(nSlots).fill(-1);
    const tryCard = (c, seen) => {
      for (let s = 0; s < nSlots; s++) {
        if (seen[s] || !allowed(c, s)) continue;
        seen[s] = true;
        if (slotOwner[s] < 0 || tryCard(slotOwner[s], seen)) { slotOwner[s] = c; return true; }
      }
      return false;
    };
    let size = 0;
    for (let c = 0; c < nCards; c++) if (tryCard(c, new Array(nSlots).fill(false))) size++;
    const cardSlot = new Array(nCards).fill(-1);
    slotOwner.forEach((c, s) => { if (c >= 0) cardSlot[c] = s; });
    return { size, cardSlot };
  }

  // כמה מילים מהביטוי אפשר לכסות לכל היותר בקלפים האלה (כל קלף נותן מילה אחת, באיזו צלע שנרצה)
  function bestCover(cardIds, idiomId) {
    const idm = idioms.get(idiomId);
    const ws = cardIds.map(wordsOf);
    const { size, cardSlot } = match(cardIds.length, idm.words.length, (c, s) => ws[c].includes(idm.words[s]));
    // לכל קלף שנכנס: באיזו צלע המילה שלו
    const picks = [];
    cardSlot.forEach((s, c) => {
      if (s < 0) return;
      const side = SIDES.find(sd => wordOf(cardIds[c], sd) === idm.words[s]);
      picks.push({ card: cardIds[c], side });
    });
    return { size, picks };
  }

  // הצעה ללקוח: לקלפים שנבחרו, איזו צלע לסובב למעלה כדי להתאים לביטוי. null אם אי אפשר להתאים את כולם
  function suggest(cardIds, idiomId) {
    const r = bestCover(cardIds, idiomId);
    return r.size === cardIds.length ? r.picks : null;
  }

  // אימות הכרזה. picks: [{ card, side }]. מחזיר { ok, points, full } או { ok:false, error }
  function validateDeclare(hand, idiomId, picks, partialMin) {
    const idm = idioms.get(idiomId);
    if (!idm) return { ok: false, error: 'הביטוי לא נמצא' };
    if (!Array.isArray(picks) || !picks.length) return { ok: false, error: 'בחרו קלפים להכרזה' };
    const seen = new Set();
    for (const p of picks) {
      if (!hand.includes(p.card)) return { ok: false, error: 'אחד הקלפים כבר לא ביד שלך' };
      if (seen.has(p.card)) return { ok: false, error: 'מכל קלף אפשר להשתמש במילה אחת בלבד' };
      seen.add(p.card);
      if (!isWord(p.card) || !SIDES.includes(p.side)) return { ok: false, error: 'קלף לא תקין' };
    }
    // כל מילה פעילה שייכת לביטוי, ולא יותר פעמים ממה שהיא מופיעה בו
    const need = {};
    idm.words.forEach(w => { need[w] = (need[w] || 0) + 1; });
    for (const p of picks) {
      const w = wordOf(p.card, p.side);
      if (!need[w]) return { ok: false, error: `המילה "${w}" לא שייכת ל"${idm.text}", או שיש אותה יותר פעמים מדי` };
      need[w]--;
    }
    const n = picks.length, L = idm.words.length;
    if (n === L) return { ok: true, points: n, full: true };
    if (L <= partialMin) return { ok: false, error: `"${idm.text}" קצר, ולכן צריך להוריד אותו שלם (${L} מילים)` };
    if (n < partialMin) return { ok: false, error: `בהורדה חלקית צריך לפחות ${partialMin} מילים` };
    return { ok: true, points: n, full: false };
  }

  return { DATA, SIDES, cards, idioms, isAction, isWord, wordOf, wordsOf, match, bestCover, suggest, validateDeclare };
});
