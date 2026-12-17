// נחלים ועמקים: צד הלקוח. מפת גבהים, תצוגה חיה של זרימת המים, כלים: סכר וחפירה.
import { h, secondsLeft, scoreboard } from './common.js';

const S = 640;

export default function mount(root, ctx) {
  let v = null, data = null, tool = 'dam', hover = -1;
  const canvas = h('canvas', { class: 'lab', width: S, height: S, style: 'max-width:640px;margin:0 auto' });
  const g = canvas.getContext('2d');
  const info = h('div', { class: 'row', style: 'margin:8px 0' });
  const tools = h('div', { class: 'row', style: 'margin-top:8px' });
  const status = h('div', { class: 'muted', style: 'min-height:1.4em;margin-top:6px' });
  const side = h('div'), logBox = h('div', { class: 'log' });
  root.replaceChildren(h('div', { class: 'grid2' }, h('div', {}, info, canvas, h('div', { class: 'panel', style: 'margin-top:10px' }, tools, status)), h('div', {}, h('div', { class: 'panel' }, side), h('div', { class: 'panel', style: 'margin-top:10px' }, h('h2', {}, 'יומן'), logBox))));
  const col = i => (v.players[i] ? v.players[i].color : '#888');
  const myTurn = () => data && !data.over && data.turn === v.me.idx && data.actions[v.me.idx] > 0 && !data.done[v.me.idx];
  const cellOf = e => { const r = canvas.getBoundingClientRect(), c = S / data.n; return Math.floor((e.clientY - r.top) / r.height * S / c) * data.n + Math.floor((e.clientX - r.left) / r.width * S / c); };
  canvas.onmousemove = e => { if (data) { hover = cellOf(e); draw(); } };
  canvas.onmouseleave = () => { hover = -1; draw(); };
  canvas.onclick = async e => { if (!myTurn()) return; try { await ctx.act({ type: tool, cell: cellOf(e) }); } catch (err) { ctx.flash(err.message); } };
  const mk = (id, label) => h('button', { class: tool === id ? '' : 'sec', onclick: () => { tool = id; paint(); } }, label);

  function draw() {
    if (!data) return;
    const n = data.n, cs = S / n, maxH = Math.max(6, ...data.h);
    g.clearRect(0, 0, S, S);
    data.h.forEach((hh, i) => {
      const x = (i % n) * cs, y = Math.floor(i / n) * cs, t = Math.min(1, hh / maxH);
      g.fillStyle = `rgb(${Math.round(70 + t * 140)},${Math.round(130 + t * 40 - t * t * 40)},${Math.round(60 + t * 20)})`; g.fillRect(x, y, cs, cs);
      if (data.wet[i]) { g.fillStyle = `rgba(40,140,255,${Math.min(.85, .25 + data.wet[i] * .12)})`; g.fillRect(x, y, cs, cs); }
      if (data.water[i]) { g.fillStyle = `rgba(10,70,200,${Math.min(.9, .4 + data.water[i] * .2)})`; g.fillRect(x + 2, y + 2, cs - 4, cs - 4); }
      g.fillStyle = '#0006'; g.font = `${cs * .28}px sans-serif`; g.textAlign = 'left'; g.fillText(hh, x + 3, y + cs * .3);
      if (data.dam[i]) { g.fillStyle = '#7a5230'; g.fillRect(x + 3, y + cs - 8, cs - 6, 6); g.fillStyle = '#fff'; g.font = `bold ${cs * .28}px sans-serif`; g.textAlign = 'right'; g.fillText('🧱'.repeat(1) + data.dam[i], x + cs - 3, y + cs * .3); }
      if (data.dug[i]) { g.strokeStyle = '#fff8'; g.setLineDash([3, 3]); g.strokeRect(x + 3, y + 3, cs - 6, cs - 6); g.setLineDash([]); }
      g.strokeStyle = '#0003'; g.strokeRect(x, y, cs, cs);
    });
    if (myTurn() && hover >= 0) { g.fillStyle = tool === 'dam' ? '#ffd16688' : '#ff6b6b66'; g.fillRect((hover % n) * cs, Math.floor(hover / n) * cs, cs, cs); }
    g.textAlign = 'center'; g.font = `${cs * .6}px sans-serif`;
    data.sources.forEach(i => { g.fillText('⛲', (i % n + .5) * cs, (Math.floor(i / n) + .72) * cs); });
    data.villages.forEach((i, p) => { const x = (i % n) * cs, y = Math.floor(i / n) * cs; g.fillStyle = col(p); g.fillRect(x + 3, y + 3, cs - 6, cs - 6); g.fillStyle = '#fff'; g.fillText('🏠', x + cs / 2, y + cs * .72); });
  }
  function paint() {
    const t = data.names[data.turn], me = v.me.idx;
    info.replaceChildren(h('span', { class: 'tag' }, `סבב ${data.round}/${data.maxRounds}`), h('span', { class: 'tag' }, `תור: ${t}`), h('span', { class: 'tag' }, `פעולות לכם: ${data.actions[me]}`), h('span', { class: 'tag', style: 'border-color:#ffc857' }, `⏱ ${secondsLeft(data.deadlineAt)} שנ׳`));
    tools.replaceChildren(mk('dam', '🧱 סכר (+1 גובה)'), mk('dig', '⛏ חפירה (−1)'), h('button', { class: 'sec', disabled: !myTurn(), onclick: () => ctx.act({ type: 'done' }).catch(e => ctx.flash(e.message)) }, '✔ סיימתי את הסבב'));
    status.textContent = data.over ? 'המשחק נגמר' : myTurn() ? 'התור שלכם: שנו את הגובה. הכחול מראה את זרימת המים כרגע' : `מחכים ל${t}…`;
    side.replaceChildren(h('h2', {}, 'ניקוד'), scoreboard(v.players, data.score.map((s, i) => [h('span', { class: 'tag' }, `${s} נק׳`), h('span', { class: 'muted' }, `🏠${data.villages[i] % data.n + 1},${Math.floor(data.villages[i] / data.n) + 1}`)]), me),
      h('p', { class: 'muted', style: 'font-size:.85rem' }, 'בסוף כל סבב המים זורמים מהמעיינות ⛲. מים שעוברים בכפר שלכם: עד 3 נקודות. מים שנעצרים בכפר ויוצרים בריכה: שיטפון, מינוס 3. המספרים הם הגבהים.'));
    logBox.replaceChildren(...v.log.slice().reverse().map(l => h('div', {}, l.text)));
  }
  return { update(view) { v = view; data = view.data; paint(); draw(); } };
}
