// מעבדת התורשה: צד הלקוח. כרטיסי צמחים (גובה, צבע פרח, צורת זרע), בדיקת גנוטיפ, בחירת הורים והצגת הצאצאים.
import { h, secondsLeft, scoreboard } from './common.js';

export default function mount(root, ctx) {
  let v = null, data = null, sel = [], key = '';
  const info = h('div', { class: 'row', style: 'margin:8px 0' }), tgt = h('div', { class: 'panel', style: 'text-align:center' });
  const plants = h('div', { class: 'row', style: 'margin-top:10px;align-items:stretch' }), ctl = h('div', { class: 'row', style: 'margin-top:10px' });
  const status = h('div', { class: 'muted', style: 'min-height:1.4em;margin-top:6px' }), res = h('div', { class: 'panel', style: 'margin-top:12px;display:none' });
  const side = h('div'), logBox = h('div', { class: 'log' });
  root.replaceChildren(h('div', { class: 'grid2' }, h('div', {}, tgt, info, plants, ctl, status, res), h('div', {}, h('div', { class: 'panel' }, side), h('div', { class: 'panel', style: 'margin-top:10px' }, h('h2', {}, 'יומן'), logBox))));

  const isDom = (ph, i) => ph[i] === data.traits[i].dom;
  function svg(ph) {
    const tall = isDom(ph, 0), purple = isDom(ph, 1), round = isDom(ph, 2), H = tall ? 90 : 50;
    return `<svg viewBox="0 0 100 120" width="90" height="108"><rect x="47" y="${110 - H}" width="6" height="${H}" fill="#4cae5c"/><ellipse cx="38" cy="95" rx="12" ry="5" fill="#4cae5c"/>
      <g transform="translate(50 ${110 - H})">${[0, 72, 144, 216, 288].map(a => `<ellipse cx="0" cy="-11" rx="7" ry="11" transform="rotate(${a})" fill="${purple ? '#a56bff' : '#fff'}" stroke="#0004"/>`).join('')}<circle r="5" fill="#ffc857"/></g>
      <g transform="translate(78 108)">${round ? '<circle r="7" fill="#c9a96b" stroke="#0005"/>' : '<path d="M-7 0 Q-3 -8 0 -4 Q3 -8 7 0 Q3 8 0 4 Q-3 8 -7 0Z" fill="#a88b4e" stroke="#0005"/>'}</g></svg>`;
  }
  const label = ph => ph.join(' · ');
  const pairP = () => { if (sel.length !== 2) return null; const k = Math.min(...sel) + '-' + Math.max(...sel); return data.dists[k]; };

  function paint() {
    const done = data.mine || data.over;
    tgt.replaceChildren(h('div', { class: 'muted' }, `סיבוב ${data.round}/${data.maxRounds} · הזן המבוקש`), h('div', { html: svg(data.target), style: 'display:inline-block' }), h('div', { style: 'font-weight:700' }, label(data.target)));
    info.replaceChildren(h('span', { class: 'tag', style: 'border-color:#ffc857' }, `⏱ ${secondsLeft(data.deadlineAt)} שנ׳`), h('span', { class: 'tag' }, `בדיקות גנוטיפ: ${data.stock.filter(s => s.g).length}/2`));
    plants.replaceChildren(...data.stock.map((p, i) => h('div', { class: 'panel' + (sel.includes(i) ? ' me' : ''), style: 'flex:1;min-width:140px;text-align:center;cursor:pointer', onclick: () => { if (done) return; sel = sel.includes(i) ? sel.filter(x => x !== i) : sel.concat(i).slice(-2); paint(); } },
      h('div', { html: svg(p.ph), style: 'display:inline-block' }), h('div', { style: 'font-size:.85rem' }, label(p.ph)),
      p.g ? h('div', { class: 'tag', style: 'margin-top:6px;display:inline-block;font-family:monospace;letter-spacing:.1em' }, p.g) : h('button', { class: 'sec', style: 'margin-top:6px', disabled: done || data.stock.filter(s => s.g).length >= 2, onclick: async e => { e.stopPropagation(); try { await ctx.act({ type: 'test', plant: i }); } catch (er) { ctx.flash(er.message); } } }, '🔬 בדיקת גנוטיפ'))));
    const pp = pairP();
    ctl.replaceChildren(h('button', { disabled: done || sel.length !== 2 && !(sel.length === 1), onclick: async () => { try { await ctx.act({ type: 'cross', a: sel[0], b: sel[1] ?? sel[0] }); } catch (e) { ctx.flash(e.message); } } }, '🌼 הכלאה'),
      pp != null ? h('span', { class: 'tag' }, `סיכוי לצאצא בזן המבוקש: ${Math.round(pp * 100)}%`) : h('span', { class: 'muted' }, sel.length === 2 ? 'בדקו גנוטיפ של שני ההורים כדי לראות הסתברות' : 'בחרו שני צמחים (או אחד, להאבקה עצמית)'));
    status.textContent = data.over ? 'המשחק נגמר' : data.mine ? `🌼 הכלאתם. ממתינים ל: ${data.names.filter((_, i) => !data.locked[i]).join(', ') || '…'}` : 'גנוטיפ: אות גדולה = אלל דומיננטי, קטנה = רצסיבי. אות אחת גדולה מספיקה כדי להציג את התכונה הדומיננטית';
    side.replaceChildren(h('h2', {}, 'ניקוד'), scoreboard(v.players, data.score.map((s, i) => [h('span', { class: 'tag' }, `${s} נק׳`), h('span', {}, data.locked[i] ? '🌼' : '')]), v.me.idx),
      h('p', { class: 'muted', style: 'font-size:.85rem' }, 'כל צאצא (6 לכל הכלאה) בזן המבוקש מזכה בנקודה, והמצליח ביותר מקבל בונוס של 2. T/t גובה, P/p צבע פרח, R/r צורת זרע. הכלאת שני צמחים הטרוזיגוטיים נותנת יחס 27:9:9:9:3:3:3:1.'));
    logBox.replaceChildren(...v.log.slice().reverse().map(l => h('div', {}, l.text)));
    const l = data.last;
    if (l) { res.style.display = ''; res.replaceChildren(h('h2', {}, `תוצאות סיבוב ${l.round}`), ...l.res.map(r => h('div', { style: 'margin:6px 0' }, h('b', {}, `${data.names[r.p]}: `), r.none ? 'לא הכליא' : h('span', {}, `${r.hit}/6 צאצאים בזן המבוקש (הסתברות לכל צאצא ${Math.round(r.expP * 100)}%) · +${r.pts}`)))); }
  }
  return { update(view) { v = view; data = view.data; const k = String(data.round); if (k !== key) { key = k; sel = []; } paint(); } };
}
