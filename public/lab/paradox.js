// פרדוקס: צד הלקוח. בוחרים קלף מהיד, בוחרים רווח בשורה, ומאשרים. השרת הוא שמחשב מה אמת ומה שקר.
import { h, secondsLeft, playerDot } from './common.js';

const ST = { T: ['✓ אמת', 't'], F: ['✗ שקר', 'f'], '?': ['? תלוי', 'q'] };
const BOTS = ['#8fa3bf', '#c9a27a', '#7fb5a8', '#b79ad0', '#c98f9b'];
const CSS = `
.px-turn { font-size: 1.1rem; font-weight: 700; text-align: center; padding: 10px; border-radius: 14px; background: var(--panel2); margin-bottom: 10px; }
.px-turn.mine { background: #1c4d36; outline: 2px solid var(--ok); }
.px-row { display: flex; flex-wrap: wrap; gap: 8px 0; min-height: 150px; align-items: stretch; background: #0b1729; border: 1px solid var(--line); border-radius: 16px; padding: 12px 6px; }
.px-unit { display: flex; align-items: stretch; }
button.px-slot { min-width: 12px; width: 12px; padding: 0; margin: 0; background: transparent; color: var(--warn); border-radius: 8px; justify-content: center; font-size: 1.3rem; }
button.px-slot:disabled { opacity: 1; }
button.px-slot.on { width: 34px; margin: 0 3px; background: rgba(255,200,87,.14); border: 2px dashed var(--warn); min-height: 130px; }
button.px-slot.sel { background: var(--warn); color: #3a2800; border-style: solid; }
.px-card { width: 122px; min-height: 134px; border-radius: 12px; background: #f6f1e4; color: #1d2636; padding: 7px 8px; display: flex; flex-direction: column; gap: 4px; border: 4px solid #8795aa; text-align: right; font-size: .86rem; line-height: 1.3; font-weight: 600; }
.px-card .top { display: flex; justify-content: space-between; font-size: .75rem; font-weight: 700; color: #4b586d; }
.px-card .txt { flex: 1; display: flex; align-items: center; }
.px-card .st { border-radius: 8px; padding: 1px 6px; font-weight: 700; text-align: center; font-size: .85rem; }
.px-card.t { border-color: #1f9d5b; } .px-card.t .st { background: #1c7f4b; color: #fff; }
.px-card.f { border-color: #d64545; } .px-card.f .st { background: #b93434; color: #fff; }
.px-card.q { border-color: #8a63c9; border-style: dashed; } .px-card.q .st { background: #6b45ab; color: #fff; }
.px-card .own { display: flex; align-items: center; gap: 4px; font-size: .75rem; overflow: hidden; white-space: nowrap; }
.px-card .own .dot { width: 11px; height: 11px; border-color: #1d2636; }
.px-card.new { box-shadow: 0 0 0 3px var(--warn); }
.px-hand { display: flex; flex-wrap: wrap; gap: 10px; justify-content: center; }
.px-hand button.px-card { align-items: stretch; cursor: pointer; min-height: 116px; }
.px-hand button.px-card.sel { border-color: var(--warn); transform: translateY(-6px); box-shadow: 0 0 0 3px var(--warn); }
.px-hand button.px-card:disabled { opacity: .75; }
.px-go { margin: 12px 0; text-align: center; }
.px-go .row { justify-content: center; margin-top: 8px; }
.px-boom { background: #4a1f28; border: 2px solid var(--bad); border-radius: 14px; padding: 10px; margin-bottom: 10px; }
.px-last { background: var(--panel2); border-radius: 14px; padding: 8px 12px; margin-bottom: 10px; }
.px-card .why { font-size: .72rem; font-weight: 500; color: #4b586d; text-align: center; }
button.px-slot.T { color: #6fe0a6; } button.px-slot.F { color: #ff9a9a; } button.px-slot.Q { color: #c9aef5; } button.px-slot.sel { color: #3a2800; }
.px-tut { border: 2px solid var(--accent); border-radius: 18px; background: var(--panel); color: var(--ink); width: min(520px, calc(100vw - 20px)); padding: 18px; max-height: 92vh; overflow: auto; }
.px-tut::backdrop { background: rgba(4,10,20,.8); } .px-tut p { margin: 8px 0; } .px-tut .cards { display: flex; gap: 8px; justify-content: center; margin: 12px 0; } .px-tut .row { justify-content: center; margin-top: 12px; }
.px-rules p, .px-rules li { font-size: .9rem; margin: 0 0 6px; color: var(--soft); } .px-rules ul { padding-inline-start: 18px; margin: 0; }
.px-rules b { color: var(--ink); }
`;

// הדרכה: שלוש שאלות קצרות על אותה שורה, ואז מה עושים בתור. רצה כולה בדפדפן
const RT = 'הקלף מימיני הוא אמת', RF = 'הקלף מימיני הוא שקר', LF = 'הקלף משמאלי הוא שקר';
const STEPS = [
  { cards: [[RT]], text: 'כל קלף אומר משהו על הקלף שלידו. אם זה נכון, הוא אמת. אם לא, הוא שקר. מה הקלף הזה? שימו לב: אין שום קלף מימינו.',
    opts: ['✓ אמת', '✗ שקר'], ok: 1, after: [[RT, 'F']], why: 'שקר. אין קלף מימין, ולכן מה שכתוב לא נכון.' },
  { cards: [[RT, 'F'], [RF]], text: 'הנחנו משמאלו קלף שני. הוא אומר שהקלף מימינו הוא שקר. מה הקלף החדש?',
    opts: ['✓ אמת', '✗ שקר'], ok: 0, after: [[RT, 'F'], [RF, 'T']], why: 'אמת! הקלף מימין באמת שקר. קלף אמת שלכם מביא נקודות בסוף הסיבוב.' },
  { cards: [[LF], [RT]], text: 'ועכשיו שני קלפים שמדברים זה על זה. הימני אומר "משמאלי שקר". השמאלי אומר "מימיני אמת". אפשר להחליט מי אמת ומי שקר?',
    opts: ['כן, אפשר', 'לא, יש סתירה'], ok: 1, after: [[LF], [RT]], why: 'יש סתירה. אם הימני אמת, השמאלי שקר, אבל הוא אמר דבר נכון. אם הימני שקר, השמאלי אמת, אבל הוא אמר דבר לא נכון. זה פרדוקס! הקלף שיצר אותו נשרף, ומי שהכריז "פרדוקס!" מראש מקבל 2 נקודות.' },
];
function tutorial(onClose) {
  const box = h('dialog', { class: 'px-tut', 'aria-label': 'הדרכה' });
  const close = () => box.close();
  box.addEventListener('close', () => { box.remove(); onClose(); });
  const cardsOf = list => h('div', { class: 'cards' }, list.map(([t, st]) => h('div', { class: 'px-card ' + (st ? ST[st][1] : '') }, h('div', { class: 'txt' }, t), st ? h('div', { class: 'st' }, ST[st][0]) : null)));
  function step(i, picked) {
    const s = STEPS[i], head = h('div', { class: 'row', style: 'justify-content:space-between;margin:0' }, h('b', {}, i < 3 ? `הדרכה: ${i + 1} מתוך 4` : 'הדרכה: 4 מתוך 4'), h('button', { class: 'sec', onclick: close }, i < 3 ? 'דילוג' : 'סגירה'));
    if (!s) return box.replaceChildren(head, h('h2', { style: 'margin-top:12px' }, 'מה עושים בתור'),
      h('ol', {}, h('li', {}, 'בוחרים קלף מהיד.'), h('li', {}, 'בוחרים מקום בשורה. ברמות הקלה והמודרכת רואים מראש מה הקלף יהיה שם: ✓ אמת, ✗ שקר, ? תלוי או 💥 פרדוקס.'), h('li', {}, 'לוחצים על הכפתור שמתחת לשורה.')),
      h('p', {}, 'בסוף הסיבוב סופרים רק קלפי ✓ אמת. קלף חדש יכול להפוך קלפים אחרים, גם של היריב.'),
      h('div', { class: 'row' }, h('button', { id: 'px-tut-go', onclick: close }, 'הבנתי, משחקים!')));
    const done = picked != null, right = picked === s.ok;
    box.replaceChildren(head, cardsOf(done ? s.after : s.cards), h('p', {}, s.text),
      done ? h('p', { role: 'status' }, h('b', { style: `color:var(--${right ? 'ok' : 'warn'})` }, right ? 'נכון! ' : 'לא בדיוק. '), s.why) : '',
      h('div', { class: 'row' }, done ? h('button', { class: 'px-tut-next', onclick: () => step(i + 1) }, 'הלאה ←') : s.opts.map((o, k) => h('button', { class: 'px-tut-opt', onclick: () => step(i, k) }, o))));
    box.querySelector('.px-tut-next')?.focus();
  }
  document.body.append(box); step(0); box.showModal();
}

export default function mount(root, ctx) {
  if (!document.getElementById('px-css')) document.head.append(h('style', { id: 'px-css' }, CSS));
  let v = null, d = null, card = -1, at = -1, key = '', shown = '', sending = false;
  const turnBox = h('div', { class: 'px-turn', 'aria-live': 'polite' }), lastBox = h('div'), rowBox = h('div', { class: 'px-row' }), goBox = h('div', { class: 'px-go' }), handBox = h('div', { class: 'px-hand' });
  const side = h('div', { class: 'panel' }), rules = h('details', { class: 'panel px-rules', style: 'margin-top:10px', open: true }), logBox = h('div', { class: 'log' });
  root.replaceChildren(h('div', { class: 'grid2' }, h('div', {}, turnBox, lastBox, rowBox, goBox, handBox),
    h('div', {}, side, rules, h('div', { class: 'panel', style: 'margin-top:10px' }, h('h2', {}, 'יומן'), logBox))));

  const color = i => v.players[i]?.color || BOTS[i - d.humans];
  const myTurn = () => !d.over && d.phase === 'play' && d.turn === v.me.idx;
  const signed = n => `\u2066${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n)}\u2069`; // בידוד כיווניות, כדי שהסימן יופיע לפני המספר
  const clock = () => (d && !d.over && d.deadlineAt ? `⏱ ${secondsLeft(d.deadlineAt)} שנ׳` : '');

  async function send(action) {
    if (sending) return;
    sending = true;
    try { await ctx.act(action); } catch (e) { ctx.flash(e.message); } finally { sending = false; }
  }
  const put = call => send({ type: 'place', card, at, call, round: d.round, played: d.played });

  function slot(i) {
    const on = myTurn() && card >= 0;
    // כשיש תצוגה מקדימה, כל מקום מראה מראש מה הקלף יהיה בו
    const p = on && d.preview ? d.preview[card][i] : undefined, r = p === undefined ? '' : p === null ? 'X' : p[i];
    const [mark, name] = { '': ['+', ''], X: ['💥', ': פרדוקס'], T: ['✓', ': אמת'], F: ['✗', ': שקר'], '?': ['?', ': תלוי'] }[r];
    return h('button', { class: 'px-slot' + (on ? ' on ' + (r === '?' ? 'Q' : r) : '') + (on && at === i ? ' sel' : ''), disabled: !on, 'aria-label': `להניח במקום ${i + 1}${name}`, onclick: () => { at = i; paint(); } }, on ? mark : '');
  }
  // ברמה הקלה כל טענה היא עובדה או טענה על שכן אחד, ולכן אפשר להסביר כל קלף במשפט
  function why(c, i) {
    if (c.id === 'yes' || c.id === 'no') return 'עובדה, לא משתנה';
    const j = c.id[0] === 'r' ? i - 1 : i + 1, n = d.row[j];
    return !n ? 'כי אין שם קלף' : c.st === '?' ? `תלוי בקלף ${j + 1}` : `כי קלף ${j + 1} הוא ${n.st === 'T' ? 'אמת' : 'שקר'}`;
  }
  function rowCard(c, i) {
    const [label, cls] = ST[c.st], isNew = d.last && !d.last.boom && d.last.at === i;
    return h('div', { class: `px-card ${cls}${isNew ? ' new' : ''}` }, h('div', { class: 'top' }, h('span', {}, `מקום ${i + 1}`), h('span', {}, `${c.v} נק׳`)),
      h('div', { class: 'txt' }, c.text), h('div', { class: 'own' }, playerDot({ color: color(c.by) }), d.names[c.by]), h('div', { class: 'st' }, label), d.easy ? h('div', { class: 'why' }, why(c, i)) : null);
  }

  function previewText() {
    const st = d.preview[card][at];
    if (st === null) return `💥 פרדוקס! הקלף סותר את השורה ויישרף. מכריזים ומקבלים ${d.bounty} נקודות.`;
    const old = st.slice(0, at) + st.slice(at + 1), mine = st[at], word = { T: 'אמת', F: 'שקר', '?': 'תלוי' }; // word: לרשימת הקלפים שהתהפכו
    const flips = d.row.map((c, i) => (c.st !== old[i] ? `קלף ${i + 1}: ${word[c.st]} ← ${word[old[i]]}` : null)).filter(Boolean);
    const gain = d.names.map((_, p) => d.row.reduce((s, c, i) => s + (c.by === p && old[i] === 'T' ? c.v : 0), p === v.me.idx && mine === 'T' ? d.hand[card].v : 0) - d.table[p]);
    const moved = d.names.map((n, p) => (gain[p] ? `${n} ${signed(gain[p])}` : null)).filter(Boolean);
    return `הקלף שלך יהיה ${ST[mine][0]}. ${flips.length ? 'ישתנו גם: ' + flips.join(', ') + '. ' : ''}${moved.length ? 'נקודות על השולחן: ' + moved.join(', ') + '.' : 'הנקודות על השולחן לא ישתנו.'}`;
  }

  function paint() {
    const mine = myTurn(), show = d.phase === 'show';
    turnBox.className = 'px-turn' + (mine ? ' mine' : '');
    turnBox.replaceChildren(d.over ? '🏁 המשחק נגמר' : show ? `סיבוב ${d.round} נגמר. קלפי האמת זיכו את בעליהם`
      : mine ? (card < 0 ? '👇 התור שלך: בוחרים קלף מהיד' : at < 0 ? '👇 ועכשיו בוחרים איפה להכניס אותו בשורה' : d.easy ? 'לוחצים על הכפתור, או בוחרים מקום אחר' : 'מניחים, או מכריזים על פרדוקס?') : `התור של ${d.names[d.turn]}…`);
    const L = d.last;
    lastBox.replaceChildren(!L ? '' : L.boom
      ? h('div', { class: 'px-boom' }, h('b', {}, `💥 פרדוקס! ${d.names[L.by]} ${signed(L.gain)}`), h('div', {}, `"${L.text}" במקום ${L.at + 1} סתר את השורה, והקלף נשרף. ${L.call ? 'ההכרזה הייתה נכונה.' : 'לא הייתה הכרזה, ולכן יש קנס.'}`))
      : h('div', { class: 'px-last' }, h('b', {}, d.names[L.by]), ` במקום ${L.at + 1}: "${L.text}"`, L.call ? h('b', {}, ` הוכרז פרדוקס, אבל אין סתירה: ${signed(L.gain)}`) : ''));
    rowBox.replaceChildren(...d.row.map((c, i) => h('div', { class: 'px-unit' }, slot(i), rowCard(c, i))), h('div', { class: 'px-unit' }, slot(d.row.length), d.row.length ? '' : h('p', { class: 'muted', style: 'margin:auto 10px' }, 'השורה ריקה. הקלף הראשון פותח אותה.')));
    goBox.replaceChildren();
    if (mine && card >= 0 && at >= 0) goBox.replaceChildren(
      d.preview ? h('div', { class: 'px-last' }, previewText()) : '',
      // ברמה הקלה מציגים רק את הכפתור המתאים
      h('div', { class: 'row' }, d.easy && d.preview[card][at] === null ? '' : h('button', { id: 'px-put', onclick: () => put(false) }, 'להניח את הקלף'),
        d.easy && d.preview[card][at] !== null ? '' : h('button', { id: 'px-call', class: 'danger', onclick: () => put(true) }, '💥 להניח ולהכריז: פרדוקס!')));
    if (show && !d.over) goBox.replaceChildren(h('button', { id: 'px-next', disabled: d.ready[v.me.idx], onclick: () => send({ type: 'next', round: d.round }) }, d.ready[v.me.idx] ? 'מחכים לשאר…' : 'לסיבוב הבא ←'));
    handBox.replaceChildren(...(show ? [] : d.hand.map((c, i) => h('button', { class: 'px-card' + (i === card ? ' sel' : ''), disabled: !mine, 'aria-pressed': String(i === card), onclick: () => { card = card === i ? -1 : i; if (card < 0) at = -1; paint(); } },
      h('div', { class: 'top' }, h('span', {}, 'ביד'), h('span', {}, `${c.v} נק׳`)), h('div', { class: 'txt' }, c.text)))));
    side.replaceChildren(h('h2', {}, `סיבוב ${d.round} מתוך ${d.rounds}`),
      h('div', { class: 'row', style: 'margin-bottom:6px' }, d.over || !d.deadlineAt ? '' : h('span', { class: 'tag px-clock' }, clock()), show ? '' : h('span', { class: 'tag' }, `נשארו ${d.left} תורות בסיבוב`)),
      ...d.names.map((n, i) => h('div', { class: 'pl' + (i === v.me.idx ? ' me' : '') }, playerDot({ color: color(i) }), h('b', {}, n), h('span', { style: 'margin-inline-start:auto' }, h('b', {}, signed(d.score[i]).replace('+', '')), ' ',
        h('span', { class: 'tag' }, show ? `${signed(d.table[i])} בסיבוב` : `${signed(d.table[i])} על השולחן`)))));
    logBox.replaceChildren(...v.log.slice().reverse().map(l => h('div', {}, l.text)));
  }

  function paintRules() {
    rules.replaceChildren(h('summary', { style: 'font-weight:700;cursor:pointer' }, 'איך משחקים'),
      h('button', { id: 'px-tut', class: 'sec', style: 'margin:8px 0', onclick: () => tutorial(() => {}) }, '🎓 הדרכה קצרה'),
      h('ul', {}, ...[
        'המטרה: שהקלפים שלך יהיו אמת בסוף הסיבוב. רק הם שווים נקודות.',
        'קלף הוא אמת אם מה שכתוב בו נכון. טענה על שכן שלא קיים היא שקר.',
        'בתור: בוחרים קלף, בוחרים מקום בשורה, ומניחים. קלף חדש יכול להפוך קלפים אחרים.',
        '"תלוי": אי אפשר לקבוע אם הקלף אמת או שקר. שווה 0.',
        `פרדוקס: השורה סותרת את עצמה, והקלף נשרף. מי שהכריז מראש מקבל ${d.bounty}, מי שלא הכריז מפסיד ${d.fine}. הכרזה לא נכונה עולה ${d.fine}.`,
        'מקום 1 הוא הימני ביותר. כשהשורה יורדת שורה, היא ממשיכה באותו רצף.',
      ].map(t => h('li', {}, t))));
  }

  function react() {
    const L = d.last, id = L ? `${d.round}:${L.n}` : '';
    if (key && id && id !== shown && L.by === v.me.idx && window.Reactions) {
      if (L.gain > 0) window.Reactions.good?.(turnBox, `פרדוקס מושלם! ${signed(L.gain)}`);
      else if (L.gain < 0) window.Reactions.bad?.(turnBox, L.boom ? 'יצא פרדוקס בלי הכרזה' : 'אין כאן פרדוקס');
    }
    shown = id;
  }

  setInterval(() => { const c = side.querySelector('.px-clock'); if (c) c.textContent = clock(); }, 1000);
  return { update(view) {
    v = view; d = view.data;
    const k = `${view.version}:${view.status}`;
    if (k === key) return; // השרת עונה בכל שנייה וחצי. בלי שינוי לא מציירים מחדש, כדי לא לאבד בחירה ומיקוד
    if (!key) {
      paintRules();
      let seen = true; try { seen = !!localStorage.getItem('paradox:tut'); } catch {}
      if (!seen && !d.over) tutorial(() => { try { localStorage.setItem('paradox:tut', '1'); } catch {} });
    }
    react();
    if (!myTurn()) { card = -1; at = -1; }
    key = k; paint();
  } };
}
