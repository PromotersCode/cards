// יהא מונח: צד הלקוח. עמודה לכל שחקן, קו באמצע השטר, והמטבעות נכנסים או יורדים אחד אחד.
import { h, secondsLeft } from './common.js';

const CSS = `
.ym-seats { display: grid; grid-template-columns: repeat(auto-fit, minmax(72px, 1fr)); gap: 8px; text-align: center; margin: 10px 0; }
.ym-seats .panel { padding: 8px 4px; overflow-wrap: anywhere; }
.ym-col { height: 196px; display: flex; flex-direction: column; justify-content: flex-end; align-items: center; margin: 6px 0; }
.ym-stack { display: flex; flex-direction: column-reverse; width: 46px; position: relative; }
.ym-cell { height: 30px; margin-top: 2px; border-radius: 6px; border: 1px dashed var(--soft); }
.ym-cell.full { background: var(--warn); border: 1px solid #b98a1f; }
.ym-half { position: absolute; inset-inline: -6px; border-top: 3px solid var(--ink); }
.ym-got { font-size: 1.6rem; font-weight: 700; }
.ym-coin { width: 18px; height: 18px; border-radius: 50%; background: var(--warn); display: inline-block; }
.ym-note { width: 56px; height: 76px; justify-content: center; font-size: 1.6rem; background: #e9e2cc; color: #1d2a2c; }
.ym-note.sel { outline: 4px solid var(--warn); }
`;

export default function mount(root, ctx) {
  if (!document.getElementById('ym-css')) document.head.append(h('style', { id: 'ym-css' }, CSS));
  let v = null, d = null, shown = 0, shownRound = 0, sel = null, anim = null;
  const head = h('div', { class: 'row' }), potBox = h('div', { class: 'panel', style: 'margin-top:8px' });
  const seats = h('div', { class: 'ym-seats' }), say = h('div', { class: 'panel', style: 'min-height:6em' });
  const actions = h('div', { class: 'row', style: 'justify-content:center;margin:10px 0' });
  const what = h('p', { class: 'muted', style: 'text-align:center' });
  root.replaceChildren(head, potBox, seats, say, actions, what);
  const act = async a => { try { await ctx.act(a); } catch (e) { ctx.flash(e.message); } };

  function explain() {
    const me = v.me.idx, L = d.last;
    if (d.phase === 'pot') return [d.dealer === me ? 'אתם הדיין. כמה מטבעות חדשים להניח בקופה?' : `ממתינים ש${d.names[d.dealer]} יקבע את הקופה…`];
    if (d.phase === 'pick') return [d.myPick == null ? 'בחרו שטר. אף אחד לא רואה אותו עד שכולם בוחרים.' : `הנחתם שטר ${d.myPick}. ממתינים לשאר…`];
    const sum = L.bids.reduce((a, b) => a + b, 0);
    const out = [`השטרות ביחד: ${sum}. המחצית: ${sum / 2}. בקופה: ${d.pot}.`];
    if (L.mode === 'give') out.push('הקופה לא עוברת את המחצית, אז מחלקים את מה שיש: מטבע לכל אחד, עד הקו הלבן.');
    else if (L.mode === 'take') out.push('הקופה עוברת את המחצית, אז מחלקים את מה שחסר: מתחילים מהשטר המלא ומורידים מטבע מכל אחד, לכל היותר עד הקו הלבן.');
    else out.push('יש מספיק לכולם: כל אחד מקבל את השטר המלא.');
    if (L.left && shown >= L.steps.length) out.push(`${L.left === 1 ? 'מטבע אחד נשאר' : L.left + ' מטבעות נשארו'} מונחים${d.over ? '.' : ' לסבב הבא.'}`);
    return out;
  }

  function paint() {
    const me = v.me.idx, L = d.phase === 'show' ? d.last : null;
    const done = L && shown >= L.steps.length;
    head.replaceChildren(
      h('span', { class: 'tag' }, `סבב ${d.round} מתוך ${d.rounds}`), h('span', { class: 'tag' }, 'הדיין: ' + d.names[d.dealer]),
      d.over ? null : h('span', { class: 'tag' }, `⏱ ${secondsLeft(d.deadlineAt)} שנ׳`));
    const pot = d.phase === 'pot' ? d.carry : d.pot;
    potBox.replaceChildren(h('div', {}, d.phase === 'pot' ? `מונח מהסבב הקודם: ${d.carry}` : `בקופה: ${pot}`),
      h('div', { class: 'row', style: 'min-height:20px;margin-top:4px' }, Array.from({ length: pot }, () => h('span', { class: 'ym-coin' }))));

    const now = L ? L.start.slice() : null;
    if (L) L.steps.slice(0, shown).forEach(([i, step]) => (now[i] += step));
    seats.replaceChildren(...d.names.map((name, i) => {
      const stack = h('div', { class: 'ym-stack' });
      if (L) {
        for (let c = 0; c < L.bids[i]; c++) stack.append(h('div', { class: 'ym-cell' + (c < now[i] ? ' full' : '') }));
        stack.append(h('div', { class: 'ym-half', style: `bottom:${(L.bids[i] / 2) * 32 - 1}px` }));
      }
      // הניקוד מתעדכן רק כשההנפשה מסתיימת
      const score = d.score[i] - (L && !done ? L.got[i] : 0);
      return h('div', { class: 'panel' + (i === me ? ' me' : '') },
        h('b', {}, name), h('div', { class: 'muted' }, `ניקוד: ${score}`),
        h('div', { class: 'ym-col' }, stack),
        h('div', { class: 'ym-got' }, L ? String(now[i]) : d.phase === 'pick' && d.chose[i] ? '✓' : '?'),
        h('div', { class: 'muted' }, L ? `שטר ${L.bids[i]}` : 'ביד: ' + d.hands[i].join(' ')));
    }));
    say.replaceChildren(...explain().map(t => h('div', {}, t)));

    const btns = [];
    if (d.phase === 'pot' && d.dealer === me) for (const n of [3, 4, 5, 6, 7, 8, 9]) btns.push(h('button', { onclick: () => act({ type: 'pot', n }) }, String(n)));
    if (!d.over && (d.phase === 'pot' || d.phase === 'pick')) {
      let marked = false;
      const open = d.phase === 'pick' && d.myPick == null;
      const hand = (d.hands[me] || []).map(n => {
        const on = !marked && open && sel === n;
        if (on) marked = true;
        return h('button', { class: 'ym-note' + (on ? ' sel' : ''), disabled: !open, 'aria-pressed': String(on), onclick: () => { sel = n; paint(); } }, String(n));
      });
      btns.push(h('div', { class: 'row', style: 'width:100%;justify-content:center' }, hand));
      if (open) btns.push(h('button', { disabled: sel == null, onclick: () => act({ type: 'pick', v: sel }) }, 'מניחים את השטר'));
    }
    if (d.phase === 'show' && !d.over && done && d.nextDealer === me) btns.push(h('button', { onclick: () => act({ type: 'next' }) }, 'לסבב הבא'));
    actions.replaceChildren(...btns);
    what.textContent = done && me >= 0 ? whatIf(L, me) : '';
  }

  // ומה אם הייתם מניחים שטר אחר מול אותם שטרות ואותה קופה (אותו כלל כמו בשרת)
  function whatIf(L, me) {
    return 'ומה אם? ' + [2, 4, 6].map(n => `עם ${n} הייתם מקבלים ${share(L.bids.map((b, i) => (i === me ? n : b)), d.pot, me)}`).join(' · ');
  }
  function share(bids, pot, me) {
    const half = bids.map(n => n / 2), sum = bids.reduce((a, b) => a + b, 0);
    if (pot >= sum) return bids[me];
    const give = pot <= sum / 2, moved = bids.map(() => 0);
    let left = give ? pot : sum - pot;
    while (left > 0) {
      const open = moved.map((m, i) => (m < half[i] ? i : -1)).filter(i => i >= 0);
      if (!open.length || (give && left < open.length)) break;
      for (const i of open) { moved[i]++; left--; }
    }
    return give ? moved[me] : bids[me] - moved[me];
  }

  return {
    update(view) {
      v = view; d = view.data;
      if (d.phase !== 'show') { sel = d.hands[v.me.idx]?.includes(sel) && d.phase === 'pick' ? sel : null; clearInterval(anim); anim = null; shownRound = 0; }
      else if (shownRound !== d.round) {
        shownRound = d.round; shown = 0; sel = null; clearInterval(anim);
        anim = setInterval(() => { if (shown >= d.last.steps.length) { clearInterval(anim); return; } shown++; paint(); }, 550);
      }
      paint();
    },
  };
}
