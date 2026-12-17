// בלש הזמן: צד הלקוח. מחברת מסקנות בשלוש עמודות (חשוד, מקום, פריט), בחירה, שאלה או האשמה, ויומן חקירה.
import { h, secondsLeft, scoreboard } from './common.js';

export default function mount(root, ctx) {
  let v = null, data = null, pick = {};
  const info = h('div', { class: 'row', style: 'margin:8px 0' }), grid = h('div', { class: 'grid2', style: 'grid-template-columns:repeat(3,minmax(0,1fr))' });
  const ctl = h('div', { class: 'row', style: 'margin-top:10px' }), status = h('div', { class: 'muted', style: 'min-height:1.4em;margin-top:6px' }), note = h('div', { class: 'panel', style: 'margin-top:10px;display:none' });
  const inq = h('div', { class: 'panel', style: 'margin-top:10px' });
  const side = h('div'), logBox = h('div', { class: 'log' });
  root.replaceChildren(h('div', { class: 'grid2' }, h('div', {}, info, grid, note, h('div', { class: 'panel', style: 'margin-top:10px' }, ctl, status), inq), h('div', {}, h('div', { class: 'panel' }, side), h('div', { class: 'panel', style: 'margin-top:10px' }, h('h2', {}, 'יומן'), logBox))));
  const me = () => v.me.idx, myTurn = () => data && !data.over && data.turn === me() && !data.out[me()];
  const nameOf = id => { for (const c of data.cats) for (const x of c.cards) if (x.id === id) return x.name; return id; };
  const stat = id => data.nb.status.find(s => s.id === id).holder;
  async function go(type) {
    try { await ctx.act({ type, who: pick.who, where: pick.where, what: pick.what }); } catch (e) { ctx.flash(e.message); }
  }
  function paint() {
    info.replaceChildren(h('span', { class: 'tag' }, `תור: ${data.names[data.turn]}`), h('span', { class: 'tag', style: 'border-color:#ffc857' }, `⏱ ${secondsLeft(data.deadlineAt)} שנ׳`), h('span', { class: 'tag' }, `בידיים שלכם: ${data.hand.length} קלפים`));
    grid.replaceChildren(...data.cats.map((cat, ci) => h('div', { class: 'panel' }, h('h2', {}, cat.name), ...cat.cards.map(c => {
      const hld = stat(c.id), mine = data.hand.includes(c.id), table = data.faceup.includes(c.id), sure = data.nb.sure[ci] === c.id, sel = pick[cat.k] === c.id;
      const tag = mine ? '✋ אצלכם' : table ? '🃏 על השולחן' : hld != null ? `🔒 ${data.names[hld]}` : sure ? '🎯 הפתרון!' : '';
      return h('button', { class: sel ? '' : 'sec', style: `width:100%;justify-content:space-between;margin:3px 0;${hld != null || mine || table ? 'opacity:.6' : ''}${sure ? ';outline:2px solid #4cd08a' : ''}`, onclick: () => { pick[cat.k] = c.id; paint(); } }, h('span', {}, c.name), h('small', {}, tag));
    }))));
    const ready = pick.who && pick.where && pick.what;
    ctl.replaceChildren(h('span', {}, ready ? `${nameOf(pick.who)} · ${nameOf(pick.where)} · ${nameOf(pick.what)}` : 'בחרו חשוד, מקום ופריט'),
      h('button', { disabled: !myTurn() || !ready, onclick: () => go('suggest') }, '🔍 שאלה לחוקרים'), h('button', { class: 'danger', disabled: !myTurn() || !ready, onclick: () => { if (confirm('להאשים? טעות מוציאה אתכם מהחקירה')) go('accuse'); } }, '⚖ האשמה סופית'));
    const n = (data.cats.flatMap(c => c.cards).find(c => c.id === pick.where) || {}).note, n2 = (data.cats.flatMap(c => c.cards).find(c => c.id === pick.what) || {}).note;
    note.style.display = n || n2 ? '' : 'none'; note.replaceChildren(h('b', {}, 'הידעת? '), [n, n2].filter(Boolean).join(' · '));
    status.textContent = data.over ? (data.winner != null ? `🏆 ${data.names[data.winner]} פתר/ה: ${data.solution.map(nameOf).join(' · ')}` : 'המשחק נגמר') : data.out[me()] ? 'יצאתם מהחקירה, אבל הקלפים שלכם עדיין מפריכים' : myTurn() ? 'התור שלכם. שאלה חושפת לכם קלף בסתר ממי שיכול להפריך. האשמה סופית מנצחת או מוציאה אתכם' : `ממתינים ל${data.names[data.turn]}…`;
    inq.replaceChildren(h('h2', {}, 'חקירות עד כה'), ...(data.log.length ? data.log.slice().reverse().map(e => h('div', { style: 'font-size:.88rem;margin:4px 0' }, h('b', {}, data.names[e.by] + ': '), e.pick.map(nameOf).join(' · '), ' → ', e.shower == null ? 'אף אחד לא הפריך' : `${data.names[e.shower]} הראה/תה קלף`, e.by === me() && e.shower != null ? (() => { const s = data.seen.find(x => x.from === e.shower && e.pick.includes(x.card)); return s ? h('b', { style: 'color:#4cd08a' }, ` (ראיתם: ${nameOf(s.card)})`) : ''; })() : '')) : [h('p', { class: 'muted' }, 'עוד לא נשאלו שאלות')]));
    side.replaceChildren(h('h2', {}, 'חוקרים'), scoreboard(v.players, data.names.map((_, i) => [h('span', { class: 'tag' }, `${data.handSizes[i]} קלפים`), h('span', {}, data.out[i] ? '🚫' : i === data.turn ? '◀' : '')]), me()),
      h('p', { class: 'muted', style: 'font-size:.85rem' }, 'מישהו מהארכיון לקח פריט ממקום מסוים. שלושת הקלפים הנעלמים הם הפתרון. במחברת, המחשב מסמן מסקנות שנובעות בהכרח מהשאלות והתשובות, כולל קלפים שהוכח שהם אצל מישהו.'));
    logBox.replaceChildren(...v.log.slice().reverse().map(l => h('div', {}, l.text)));
  }
  return { update(view) { v = view; data = view.data; paint(); } };
}
