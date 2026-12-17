// אור ומראות: צד הלקוח. לוח קנבס עם קרני לייזר צבעוניות, מראות ומפצלי קרן, וכלי בחירה.
import { h, secondsLeft, scoreboard } from './common.js';

const S = 640;

export default function mount(root, ctx) {
  let v = null, data = null, tool = 'mirror/', hover = -1;
  const canvas = h('canvas', { class: 'lab', width: S, height: S, style: 'max-width:640px;margin:0 auto' });
  const g = canvas.getContext('2d');
  const info = h('div', { class: 'row', style: 'margin:8px 0' });
  const tools = h('div', { class: 'row', style: 'margin-top:8px' });
  const status = h('div', { class: 'muted', style: 'min-height:1.4em;margin-top:6px' });
  const side = h('div'), logBox = h('div', { class: 'log' });
  root.replaceChildren(h('div', { class: 'grid2' }, h('div', {}, info, canvas, h('div', { class: 'panel', style: 'margin-top:10px' }, tools, status)), h('div', {}, h('div', { class: 'panel' }, side), h('div', { class: 'panel', style: 'margin-top:10px' }, h('h2', {}, 'יומן'), logBox))));
  const col = i => (v.players[i] ? v.players[i].color : '#888');
  const myTurn = () => data && !data.over && data.turn === v.me.idx;
  const cellOf = e => { const r = canvas.getBoundingClientRect(), c = S / data.n; return Math.floor((e.clientY - r.top) / r.height * S / c) * data.n + Math.floor((e.clientX - r.left) / r.width * S / c); };
  canvas.onmousemove = e => { if (data) { hover = cellOf(e); draw(); } };
  canvas.onmouseleave = () => { hover = -1; draw(); };
  canvas.onclick = async e => {
    if (!myTurn()) return;
    const i = cellOf(e), x = i % data.n, y = Math.floor(i / data.n), c = data.cells[i];
    let a;
    if (tool === 'mirror/' || tool === 'mirror\\') a = c && c.t !== 'S' ? { type: 'flip', x, y } : { type: 'mirror', x, y, dir: tool.slice(6) };
    else if (tool === 'split') a = { type: 'split', x, y };
    else if (tool === 'remove') a = { type: 'remove', x, y };
    try { await ctx.act(a); } catch (err) { ctx.flash(err.message); }
  };
  const mk = (id, label) => h('button', { class: tool === id ? '' : 'sec', onclick: () => { tool = id; paint(); } }, label);

  function draw() {
    if (!data) return;
    const n = data.n, cs = S / n, mid = i => (i + .5) * cs;
    g.clearRect(0, 0, S, S); g.fillStyle = '#08111f'; g.fillRect(0, 0, S, S);
    g.strokeStyle = '#1c3150'; g.lineWidth = 1;
    for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * cs, 0); g.lineTo(i * cs, S); g.moveTo(0, i * cs); g.lineTo(S, i * cs); g.stroke(); }
    if (myTurn() && hover >= 0) { g.fillStyle = '#4fc3f726'; g.fillRect((hover % n) * cs, Math.floor(hover / n) * cs, cs, cs); }
    data.beams.forEach(b => {
      g.strokeStyle = col(b.p); g.lineWidth = 4; g.globalAlpha = .85; g.shadowColor = col(b.p); g.shadowBlur = 8; g.lineCap = 'round';
      g.beginPath(); b.segs.forEach(([x1, y1, x2, y2]) => { g.moveTo(mid(x1), mid(y1)); g.lineTo(mid(x2), mid(y2)); }); g.stroke();
    });
    g.shadowBlur = 0; g.globalAlpha = 1;
    data.cells.forEach((c, i) => {
      if (!c) return; const cx = mid(i % n), cy = mid(Math.floor(i / n)), r = cs * .38;
      g.lineWidth = 6; g.lineCap = 'round';
      if (c.t === 'S') { g.fillStyle = '#9ad0ff'; g.strokeStyle = col(c.o); g.lineWidth = 3; g.beginPath(); g.moveTo(cx, cy - r); g.lineTo(cx + r, cy + r * .8); g.lineTo(cx - r, cy + r * .8); g.closePath(); g.fill(); g.stroke(); }
      else { g.strokeStyle = '#e8f3ff'; g.beginPath(); if (c.t === '/') { g.moveTo(cx - r, cy + r); g.lineTo(cx + r, cy - r); } else { g.moveTo(cx - r, cy - r); g.lineTo(cx + r, cy + r); } g.stroke(); g.strokeStyle = col(c.o); g.lineWidth = 2; g.stroke(); }
    });
    const arrows = ['▶', '▼', '◀', '▲'];
    data.lasers.forEach((l, p) => { if (!data.alive[p]) return; g.fillStyle = col(p); g.fillRect(l.x * cs + 4, l.y * cs + 4, cs - 8, cs - 8); g.fillStyle = '#fff'; g.font = `${cs * .5}px sans-serif`; g.textAlign = 'center'; g.fillText(arrows[l.d], mid(l.x), mid(l.y) + cs * .17); });
    data.crystals.forEach((c, p) => { if (!data.alive[p]) return; const cx = mid(c.x), cy = mid(c.y), r = cs * .4; g.fillStyle = col(p); g.globalAlpha = .35 + .2 * c.hp; g.beginPath(); g.moveTo(cx, cy - r); g.lineTo(cx + r, cy); g.lineTo(cx, cy + r); g.lineTo(cx - r, cy); g.closePath(); g.fill(); g.globalAlpha = 1; g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke(); g.fillStyle = '#fff'; g.font = `bold ${cs * .32}px sans-serif`; g.fillText(c.hp, cx, cy + cs * .11); });
  }
  function paint() {
    const t = data.names[data.turn];
    info.replaceChildren(h('span', { class: 'tag' }, `תור: ${t}`), h('span', { class: 'tag', style: 'border-color:#ffc857' }, `⏱ ${secondsLeft(data.deadlineAt)} שנ׳`));
    tools.replaceChildren(mk('mirror/', '╱ מראה'), mk('mirror\\', '╲ מראה'), mk('split', `△ מפצל (${data.split[v.me.idx]})`), mk('remove', '🗑 הסרה'), h('button', { class: 'sec', disabled: !myTurn(), onclick: () => ctx.act({ type: 'pass' }).catch(e => ctx.flash(e.message)) }, '⏭ דילוג'));
    status.textContent = data.over ? 'המשחק נגמר' : myTurn() ? 'התור שלכם. לחיצה על מראה קיימת הופכת אותה. אחרי כל מהלך כל הלייזרים יורים' : `מחכים ל${t}…`;
    side.replaceChildren(h('h2', {}, 'גבישים'), scoreboard(v.players, data.crystals.map((c, i) => [h('span', { class: 'tag' }, data.alive[i] ? '💎'.repeat(c.hp) : '💥 הושמד')]), v.me.idx),
      h('p', { class: 'muted', style: 'font-size:.85rem' }, 'כל קרן שפוגעת בגביש מורידה ממנו חיים בכל מהלך, גם בגביש שלכם. מפצל קרן ממשיך ישר ושולח עוד קרן ימינה. הניחו מראות כדי להפנות את הקרניים ליריבים.'));
    logBox.replaceChildren(...v.log.slice().reverse().map(l => h('div', {}, l.text)));
  }
  return { update(view) { v = view; data = view.data; paint(); draw(); } };
}
