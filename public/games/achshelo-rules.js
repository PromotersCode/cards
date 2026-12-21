// אַחְשֶׁלּוֹ — כללי המשחק. אותו קובץ רץ בשרת (שם הוא הקובע) ובדפדפן (להדגשת מהלכים חוקיים).
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Achshelo = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const TRIBES = ['ראובן', 'שמעון', 'לוי', 'יהודה', 'דן', 'נפתלי', 'גד', 'אשר', 'יששכר', 'זבולון', 'יוסף', 'בנימין'];
  const COLORS = { r: 'אדום', b: 'כחול', n: 'חום', w: 'לבן' };
  const FATHERS = { A: 'אברהם', I: 'יצחק', Y: 'יעקב' };
  const SIZE = 5; // הרשת לעולם לא יותר מ-5 לרוחב ו-5 לגובה

  // וריאציות: אותם כללים, 12 קלפים אחרים בסדר משלהם וג'וקר משלהם.
  // short: השם הקצר שנכנס על הקלף (כשהשם המלא ארוך)
  const THEMES = {
    tribes: { names: TRIBES, jokers: FATHERS },
    kings: {
      names: ['דוד', 'שלמה', 'רחבעם', 'אסא', 'יהושפט', 'יואש', 'עוזיהו', 'אחז', 'חזקיהו', 'מנשה', 'יאשיהו', 'צדקיהו'],
      jokers: { A: 'שמואל', I: 'שמואל', Y: 'שמואל' },
    },
    wars: {
      names: ['מלחמת העצמאות', 'מבצע קדש', 'מלחמת ששת הימים', 'מלחמת ההתשה', 'מלחמת יום הכיפורים', 'מבצע אנטבה',
        'מבצע ליטני', 'מלחמת לבנון הראשונה', 'מבצע דין וחשבון', 'מבצע ענבי זעם', 'מבצע חומת מגן', 'מלחמת לבנון השנייה'],
      short: ['העצמאות', 'קדש', 'ששת הימים', 'ההתשה', 'יום כיפור', 'אנטבה', 'ליטני', "לבנון א'", 'דין וחשבון', 'ענבי זעם', 'חומת מגן', "לבנון ב'"],
      jokers: { A: 'יהודה המכבי', I: 'יהודה המכבי', Y: 'יהודה המכבי' },
    },
    // עברנו: 13 ציוני דרך, צבעים משלו ושני ג'וקרים בלבד (הרצל ובן-גוריון)
    avarnu: {
      names: ['פתח תקווה (1878)', 'הקונגרס הציוני (1897)', 'העלייה השנייה (1904)', 'הצהרת בלפור (1917)', 'האוניברסיטה העברית (1925)', 'חומה ומגדל (1936)',
        '11 הנקודות בנגב (1946)', 'כ״ט בנובמבר (1947)', 'הכרזת העצמאות (1948)', 'מרבד הקסמים (1949)', 'המוביל הארצי (1964)', 'ששת הימים (1967)', 'מבצע אנטבה (1976)'],
      short: ['פתח תקווה', 'הקונגרס', 'העלייה השנייה', 'הצהרת בלפור', 'האוניברסיטה', 'חומה ומגדל', '11 הנקודות', 'כ״ט בנובמבר', 'העצמאות', 'מרבד הקסמים', 'המוביל הארצי', 'ששת הימים', 'אנטבה'],
      jokers: { A: 'הרצל', I: 'בן-גוריון' },
      colors: { r: 'זהב', b: 'כחול', n: 'ירוק', w: 'לבן' },
      deckJokers: ['JA1', 'JI1'],
    },
  };
  const themeOf = t => THEMES[t] || THEMES.tribes;

  const HANDS = [
    { pts: 10, name: 'רצף בצבע' },
    { pts: 8, name: 'רביעייה' },
    { pts: 6, name: 'פול האוס' },
    { pts: 5, name: 'צבע' },
    { pts: 4, name: 'רצף' },
    { pts: 3, name: 'שלישייה' },
    { pts: 2, name: 'שני זוגות' },
    { pts: 1, name: 'זוג' },
  ];
  const handByPts = Object.fromEntries(HANDS.map(h => [h.pts, h]));

  // מזהה קלף: שבט (1-12) + צבע, למשל "7r". אב (ג'וקר): "J" + אות + עותק, למשל "JA1"
  // כמה קלפים בסדר יש בווריאציה (12 ברוב המשחקים, 13 בעברנו)
  const rankCount = theme => themeOf(theme).names.length;
  function makeDeck(theme) {
    const th = themeOf(theme), d = [];
    for (let t = 1; t <= th.names.length; t++) for (const c of Object.keys(COLORS)) d.push(t + c);
    if (th.deckJokers) d.push(...th.deckJokers);
    else for (const f of Object.keys(FATHERS)) d.push('J' + f + '1', 'J' + f + '2');
    return d;
  }
  function parse(id, theme) {
    const th = themeOf(theme);
    if (id[0] === 'J') return { joker: true, key: id[1], name: th.jokers[id[1]] };
    const t = parseInt(id, 10), c = id.slice(String(t).length);
    return { joker: false, t, c, name: th.names[t - 1], short: (th.short || th.names)[t - 1], color: (th.colors || COLORS)[c] };
  }
  function shuffle(arr, rand = Math.random) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  // ───── ניקוד שורה של 5 קלפים ─────
  // T: שבטים לפי סדר הישיבה בשורה, C: צבעים (null = אב, מתאים לכל צבע).
  // must: האינדקס של הקלף החמישי. לפי "חוק הקלף החמישי" הוא חייב להיות חלק מהיד.
  function bestFixed(T, C, mode, must) {
    const n = T.length;
    const real = C.filter(Boolean);
    const oneColor = real.every(c => c === real[0]);
    const counts = {};
    T.forEach(t => { counts[t] = (counts[t] || 0) + 1; });
    const ordered = () => {
      const up = T.every((t, i) => i === 0 || t === T[i - 1] + 1);
      const down = T.every((t, i) => i === 0 || t === T[i - 1] - 1);
      return up || down;
    };
    const anyOrder = () => { const s = T.slice().sort((a, b) => a - b); return s.every((t, i) => i === 0 || t === s[i - 1] + 1); };
    const straight = mode === 'hard' ? ordered() : anyOrder();

    const ALL = [0, 1, 2, 3, 4].slice(0, n);
    const ofTribe = t => ALL.filter(i => T[i] === t);
    if (straight && oneColor) return { pts: 10, used: ALL };
    const tribeOfMust = T[must];
    for (const t in counts) if (counts[t] >= 4 && Number(t) === tribeOfMust) return { pts: 8, used: ofTribe(tribeOfMust) };
    const cv = Object.values(counts).sort((a, b) => b - a);
    if (cv[0] === 3 && cv[1] === 2) return { pts: 6, used: ALL };
    if (oneColor) return { pts: 5, used: ALL };
    if (straight) return { pts: 4, used: ALL };
    if (counts[tribeOfMust] === 3) return { pts: 3, used: ofTribe(tribeOfMust) };

    // זוג = שני שבטים עוקבים. במסלול המאתגר הם גם יושבים צמודים בשורה
    const pairs = [];
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      if (Math.abs(T[i] - T[j]) !== 1) continue;
      if (mode === 'hard' && j !== i + 1) continue;
      pairs.push([i, j]);
    }
    const withMust = pairs.filter(p => p.includes(must));
    for (const p of withMust) for (const q of pairs)
      if (q !== p && !q.includes(p[0]) && !q.includes(p[1])) return { pts: 2, used: [...p, ...q].sort((a, b) => a - b) };
    if (withMust.length) return { pts: 1, used: withMust[0] };
    return { pts: 0, used: [] };
  }

  const memo = new Map();
  // cards: 5 מזהי קלפים לפי הסדר בשורה. מחזיר { pts, name, used, as } או pts=0 אם אין יד חוקית.
  // used: האינדקסים של הקלפים שיוצרים את היד. as: איזה שבט כל ג'וקר שבשימוש מייצג
  function scoreLine(cards, mode, must, ranks = 12) {
    const key = cards.join(',') + '|' + mode + '|' + must + '|' + ranks;
    if (memo.has(key)) return memo.get(key);
    const P = cards.map(parse);
    const jokers = P.map((p, i) => (p.joker ? i : -1)).filter(i => i >= 0);
    const T = P.map(p => (p.joker ? 0 : p.t)), C = P.map(p => (p.joker ? null : p.c));
    let best = { pts: 0, used: [] }, bestT = T.slice();
    const assign = k => {
      if (best.pts === 10) return;
      if (k === jokers.length) { const f = bestFixed(T, C, mode, must); if (f.pts > best.pts) { best = f; bestT = T.slice(); } return; }
      for (let t = 1; t <= ranks; t++) { T[jokers[k]] = t; assign(k + 1); }
    };
    assign(0);
    const as = {};
    for (const j of jokers) if (best.used.includes(j)) as[j] = bestT[j];
    const r = { pts: best.pts, name: best.pts ? handByPts[best.pts].name : '', used: best.used, as };
    if (memo.size > 5000) memo.clear();
    memo.set(key, r);
    return r;
  }

  // ───── הרשת ─────
  // board: [{ x, y, card }]. אין גבול קבוע: הרשת גדלה לכל כיוון, אבל המסגרת שלה לא עוברת 5×5
  const keyOf = (x, y) => x + ',' + y;
  function index(board) { const m = new Map(); board.forEach(b => m.set(keyOf(b.x, b.y), b.card)); return m; }
  function bounds(board) {
    if (!board.length) return null;
    const xs = board.map(b => b.x), ys = board.map(b => b.y);
    return { minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) };
  }

  // משבצות ריקות צמודות (לא באלכסון) שאפשר להניח בהן בלי לחרוג מ-5×5
  function openCells(board) {
    if (!board.length) return [{ x: 0, y: 0 }];
    const m = index(board), b = bounds(board), out = [], seen = new Set();
    for (const { x, y } of board) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, k = keyOf(nx, ny);
      if (m.has(k) || seen.has(k)) continue;
      seen.add(k);
      const w = Math.max(b.maxX, nx) - Math.min(b.minX, nx) + 1, h = Math.max(b.maxY, ny) - Math.min(b.minY, ny) + 1;
      if (w <= SIZE && h <= SIZE) out.push({ x: nx, y: ny });
    }
    return out;
  }

  // מה קורה אם מניחים את card ב-(x,y): אילו שורות/עמודות מושלמות, ובכמה נקודות
  function evaluateMove(board, card, x, y, mode, theme) {
    const m = index(board);
    m.set(keyOf(x, y), card);
    const lines = [];
    const row = [], col = [];
    // שורה מלאה = 5 קלפים רצופים שעוברים דרך המשבצת. מכיוון שהרשת לא רחבה מ-5, זה תמיד כל השורה
    for (let sx = x - 4; sx <= x; sx++) {
      const cells = [0, 1, 2, 3, 4].map(i => ({ x: sx + i, y }));
      if (cells.every(c => m.has(keyOf(c.x, c.y)))) { row.push(cells); break; }
    }
    for (let sy = y - 4; sy <= y; sy++) {
      const cells = [0, 1, 2, 3, 4].map(i => ({ x, y: sy + i }));
      if (cells.every(c => m.has(keyOf(c.x, c.y)))) { col.push(cells); break; }
    }
    for (const [kind, cells] of [...row.map(c => ['row', c]), ...col.map(c => ['col', c])]) {
      const cards = cells.map(c => m.get(keyOf(c.x, c.y)));
      const must = cells.findIndex(c => c.x === x && c.y === y);
      const s = scoreLine(cards, mode, must, rankCount(theme));
      lines.push({ kind, cells, cards, pts: s.pts, name: s.name, used: s.used, as: s.as });
    }
    // חוק הקלף החמישי: מותר להשלים רק שורה שיש בה יד מהטבלה
    const legal = lines.every(l => l.pts > 0);
    return { legal, lines, pts: lines.reduce((s, l) => s + l.pts, 0) };
  }

  function legalCells(board, card, mode, theme) {
    return openCells(board).filter(c => evaluateMove(board, card, c.x, c.y, mode, theme).legal);
  }
  function hasLegalMove(board, hand, mode, theme) {
    return hand.some(card => legalCells(board, card, mode, theme).length > 0);
  }

  return { TRIBES, THEMES, COLORS, FATHERS, HANDS, SIZE, rankCount, makeDeck, parse, shuffle, scoreLine, openCells, evaluateMove, legalCells, hasLegalMove, bounds };
});
