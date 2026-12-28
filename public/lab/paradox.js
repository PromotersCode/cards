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
.px-rules p, .px-rules li { font-size: .9rem; margin: 0 0 6px; color: var(--soft); } .px-rules ul { padding-inline-start: 18px; margin: 0; }
.px-rules b { color: var(--ink); }
`;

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
  const clock = () => (d && !d.over ? `⏱ ${secondsLeft(d.deadlineAt)} שנ׳` : '');

  async function send(action) {
    if (sending) return;
    sending = true;
    try { await ctx.act(action); } catch (e) { ctx.flash(e.message); } finally { sending = false; }
  }
  const put = call => send({ type: 'place', card, at, call, round: d.round, played: d.played });

  function slot(i) {
    const on = myTurn() && card >= 0;
    return h('button', { class: 'px-slot' + (on ? ' on' : '') + (on && at === i ? ' sel' : ''), disabled: !on, 'aria-label': `להניח במקום ${i + 1}`, onclick: () => { at = i; paint(); } }, on ? '+' : '');
  }
  function rowCard(c, i) {
    const [label, cls] = ST[c.st], isNew = d.last && !d.last.boom && d.last.at === i;
    return h('div', { class: `px-card ${cls}${isNew ? ' new' : ''}` }, h('div', { class: 'top' }, h('span', {}, `מקום ${i + 1}`), h('span', {}, `${c.v} נק׳`)),
      h('div', { class: 'txt' }, c.text), h('div', { class: 'own' }, playerDot({ color: color(c.by) }), d.names[c.by]), h('div', { class: 'st' }, label));
  }

  function previewText() {
    const st = d.preview[card][at];
    if (st === null) return '💥 כאן ייווצר פרדוקס: אין שום דרך לחלק אמת ושקר בלי סתירה.';
    const old = st.slice(0, at) + st.slice(at + 1), mine = st[at], word = { T: 'אמת', F: 'שקר', '?': 'תלוי' };
    const flips = d.row.map((c, i) => (c.st !== old[i] ? `קלף ${i + 1}: ${word[c.st]} ← ${word[old[i]]}` : null)).filter(Boolean);
    const gain = d.names.map((_, p) => d.row.reduce((s, c, i) => s + (c.by === p && old[i] === 'T' ? c.v : 0), p === v.me.idx && mine === 'T' ? d.hand[card].v : 0) - d.table[p]);
    return `הקלף שלך יהיה ${word[mine]}. ${flips.length ? 'ישתנו: ' + flips.join(', ') + '.' : 'שום קלף אחר לא ישתנה.'} שינוי בנקודות על השולחן: ${d.names.map((n, p) => `${n} ${signed(gain[p])}`).join(', ')}.`;
  }

  function paint() {
    const mine = myTurn(), show = d.phase === 'show';
    turnBox.className = 'px-turn' + (mine ? ' mine' : '');
    turnBox.replaceChildren(d.over ? '🏁 המשחק נגמר' : show ? `סיבוב ${d.round} נגמר. קלפי האמת זיכו את בעליהם`
      : mine ? (card < 0 ? '👇 התור שלך: בוחרים קלף מהיד' : at < 0 ? '👆 ועכשיו בוחרים איפה להכניס אותו בשורה' : 'מניחים, או מכריזים על פרדוקס?') : `התור של ${d.names[d.turn]}…`);
    const L = d.last;
    lastBox.replaceChildren(!L ? '' : L.boom
      ? h('div', { class: 'px-boom' }, h('b', {}, `💥 פרדוקס! ${d.names[L.by]} ${signed(L.gain)}`), h('div', {}, `"${L.text}" במקום ${L.at + 1} סתר את השורה, והקלף נשרף. ${L.call ? 'ההכרזה הייתה נכונה.' : 'לא הייתה הכרזה, ולכן יש קנס.'}`))
      : h('div', { class: 'px-last' }, h('b', {}, d.names[L.by]), ` במקום ${L.at + 1}: "${L.text}"`, L.call ? h('b', {}, ` הוכרז פרדוקס, אבל אין סתירה: ${signed(L.gain)}`) : ''));
    rowBox.replaceChildren(...d.row.map((c, i) => h('div', { class: 'px-unit' }, slot(i), rowCard(c, i))), h('div', { class: 'px-unit' }, slot(d.row.length), d.row.length ? '' : h('p', { class: 'muted', style: 'margin:auto 10px' }, 'השורה ריקה. הקלף הראשון פותח אותה.')));
    goBox.replaceChildren();
    if (mine && card >= 0 && at >= 0) goBox.replaceChildren(
      d.preview ? h('div', { class: 'px-last' }, previewText()) : '',
      h('div', { class: 'row' }, h('button', { id: 'px-put', onclick: () => put(false) }, 'להניח את הקלף'), h('button', { id: 'px-call', class: 'danger', onclick: () => put(true) }, '💥 להניח ולהכריז: פרדוקס!')));
    if (show && !d.over) goBox.replaceChildren(h('button', { id: 'px-next', disabled: d.ready[v.me.idx], onclick: () => send({ type: 'next', round: d.round }) }, d.ready[v.me.idx] ? 'מחכים לשאר…' : 'לסיבוב הבא ←'));
    handBox.replaceChildren(...(show ? [] : d.hand.map((c, i) => h('button', { class: 'px-card' + (i === card ? ' sel' : ''), disabled: !mine, 'aria-pressed': String(i === card), onclick: () => { card = card === i ? -1 : i; if (card < 0) at = -1; paint(); } },
      h('div', { class: 'top' }, h('span', {}, 'ביד'), h('span', {}, `${c.v} נק׳`)), h('div', { class: 'txt' }, c.text)))));
    side.replaceChildren(h('h2', {}, `סיבוב ${d.round} מתוך ${d.rounds}`),
      h('div', { class: 'row', style: 'margin-bottom:6px' }, d.over ? '' : h('span', { class: 'tag px-clock' }, clock()), show ? '' : h('span', { class: 'tag' }, `נשארו ${d.left} תורות בסיבוב`)),
      ...d.names.map((n, i) => h('div', { class: 'pl' + (i === v.me.idx ? ' me' : '') }, playerDot({ color: color(i) }), h('b', {}, n), h('span', { style: 'margin-inline-start:auto' }, h('b', {}, signed(d.score[i]).replace('+', '')), ' ',
        h('span', { class: 'tag' }, show ? `${signed(d.table[i])} בסיבוב` : `${signed(d.table[i])} על השולחן`)))));
    logBox.replaceChildren(...v.log.slice().reverse().map(l => h('div', {}, l.text)));
  }

  function paintRules() {
    rules.replaceChildren(h('summary', { style: 'font-weight:700;cursor:pointer' }, 'איך משחקים'),
      h('p', {}, 'כל קלף הוא טענה על השורה. קלף הוא ', h('b', {}, 'אמת'), ' בדיוק כשמה שכתוב בו נכון, וזה תלוי בקלפים האחרים.'),
      h('ul', {}, ...[
        'בתור שלך מכניסים קלף אחד לכל מקום בשורה: בקצה או בין שני קלפים. המחשב מחשב מחדש מה אמת ומה שקר.',
        'בסוף הסיבוב כל קלף אמת שלך שווה את הנקודות שעליו. שקר ותלוי שווים 0.',
        '"תלוי" פירושו שיש יותר מדרך אחת לחלק אמת ושקר בלי סתירה, והקלף יוצא אמת בחלק מהן ושקר באחרות.',
        `פרדוקס: אין שום חלוקה בלי סתירה. הקלף נשרף. מי שהכריז מראש מקבל ${d.bounty} נקודות, מי שלא הכריז מפסיד ${d.fine}. גם הכרזת שווא עולה ${d.fine}.`,
        'טענה על שכן שלא קיים (בקצה השורה) היא שקר. מקום 1 הוא הימני ביותר, ובשורה חדשה ממשיכים את אותו רצף.',
      ].map(t => h('li', {}, t))),
      h('p', { style: 'margin-top:8px' }, h('b', {}, 'דוגמה: '), 'שני קלפים שכל אחד מהם אומר "השכן שלי שקר". אם הראשון אמת, השני שקר, ולהפך. שתי החלוקות אפשריות, ולכן שניהם תלויים. אם אחד אומר "השכן שלי אמת" והשני עונה "השכן שלי שקר", אין אף חלוקה אפשרית: פרדוקס.'));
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
    if (!key) paintRules();
    react();
    if (!myTurn()) { card = -1; at = -1; }
    key = k; paint();
  } };
}
