// הכור: צד הלקוח. לוח אטומים עם הנפשת תגובת השרשרת (גל אחרי גל).
import { h, secondsLeft, scoreboard } from './common.js';

const S = 640;

export default function mount(root, ctx) {
  let v = null, data = null, frame = null, seen = -1, timer = 0, hover = -1;
  const canvas = h('canvas', { class: 'lab', width: S, height: S, style: 'max-width:640px;margin:0 auto' });
  const g = canvas.getContext('2d');
  const info = h('div', { class: 'row', style: 'margin:8px 0' });
  const status = h('div', { class: 'muted', style: 'min-height:1.4em;margin-top:6px' });
  const side = h('div'), logBox = h('div', { class: 'log' });
  root.replaceChildren(h('div', { class: 'grid2' }, h('div', {}, info, canvas, status), h('div', {}, h('div', { class: 'panel' }, side), h('div', { class: 'panel', style: 'margin-top:10px' }, h('h2', {}, 'יומן'), logBox))));
  const col = i => v.players[i] ? v.players[i].color : '#888';
  const myTurn = () => data && !data.over && data.turn === v.me.idx && !frame;
  const cellOf = e => { const r = canvas.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * S, y = (e.clientY - r.top) / r.height * S, c = S / data.w; return Math.floor(y / c) * data.w + Math.floor(x / c); };
  canvas.onmousemove = e => { if (data) { hover = cellOf(e); draw(); } };
  canvas.onmouseleave = () => { hover = -1; draw(); };
  canvas.onclick = async e => {
    if (!myTurn()) return;
    const i = cellOf(e);
    if (data.rods[i] || (data.owner[i] !== -1 && data.owner[i] !== v.me.idx)) { ctx.flash('אפשר להניח רק בתא ריק או בתא שלכם'); return; }
    try { await ctx.act({ type: 'drop', cell: i }); } catch (err) { ctx.flash(err.message); }
  };

  function draw() {
    if (!data) return;
    const o = frame ? frame.o : data.owner, c = frame ? frame.c : data.cnt, n = data.w, cs = S / n, hot = frame ? frame.hot : [];
    g.clearRect(0, 0, S, S); g.fillStyle = '#08111f'; g.fillRect(0, 0, S, S);
    for (let i = 0; i < n * n; i++) {
      const x = (i % n) * cs, y = Math.floor(i / n) * cs;
      g.strokeStyle = '#2b4467'; g.lineWidth = 1; g.strokeRect(x + .5, y + .5, cs - 1, cs - 1);
      if (data.rods[i]) { g.fillStyle = '#39465c'; g.fillRect(x + 6, y + 6, cs - 12, cs - 12); g.fillStyle = '#ffc857'; g.font = `${cs * .45}px sans-serif`; g.textAlign = 'center'; g.fillText('☢', x + cs / 2, y + cs * .65); continue; }
      if (hot.includes(i)) { g.fillStyle = '#fff4'; g.fillRect(x + 1, y + 1, cs - 2, cs - 2); }
      if (myTurn() && hover === i && (o[i] === -1 || o[i] === v.me.idx)) { g.fillStyle = '#4fc3f733'; g.fillRect(x + 1, y + 1, cs - 2, cs - 2); }
      const k = c[i]; if (!k) continue;
      const crit = data.crit[i], R = cs * .17, cx = x + cs / 2, cy = y + cs / 2;
      const pos = k === 1 ? [[0, 0]] : k === 2 ? [[-1, 0], [1, 0]] : k === 3 ? [[-1, .8], [1, .8], [0, -.8]] : [[-1, -1], [1, -1], [-1, 1], [1, 1]];
      pos.slice(0, 4).forEach(([dx, dy]) => { g.beginPath(); g.arc(cx + dx * R * 1.15, cy + dy * R * 1.15, R, 0, 7); g.fillStyle = col(o[i]); g.fill(); g.strokeStyle = '#fff8'; g.lineWidth = 2; g.stroke(); });
      if (k === crit - 1 && !frame) { g.strokeStyle = '#ffc857'; g.lineWidth = 2; g.strokeRect(x + 3, y + 3, cs - 6, cs - 6); }
    }
  }
  function play(frames) {
    let k = 0; clearInterval(timer);
    timer = setInterval(() => { frame = frames[k++]; draw(); if (k > frames.length) { clearInterval(timer); frame = null; paint(); draw(); } }, 260);
  }
  function paint() {
    const t = data.names[data.turn];
    info.replaceChildren(h('span', { class: 'tag' }, `תור: ${t}`), h('span', { class: 'tag', style: 'border-color:#ffc857' }, `⏱ ${secondsLeft(data.deadlineAt)} שנ׳`));
    status.textContent = data.over ? 'המשחק נגמר' : myTurn() ? 'התור שלכם: הניחו אטום בתא ריק או בתא שלכם. מסגרת צהובה: התא על סף פיצוץ' : `מחכים ל${t}…`;
    side.replaceChildren(h('h2', {}, 'ניקוד'), scoreboard(v.players, data.score.map((s, i) => [h('span', { class: 'tag' }, `${s.cells} תאים · ${s.atoms} אטומים`), h('span', {}, data.alive[i] ? '' : '💀')]), v.me.idx),
      h('p', { class: 'muted', style: 'font-size:.85rem' }, 'תא מתפוצץ כשמספר האטומים בו שווה למספר שכניו (פינה 2, קצה 3, אמצע 4). הפיצוץ כובש את השכנים וגורר שרשרת. ☢ מוט בקרה בולע נויטרונים. מי שאיבד את כל התאים מודח.'));
    logBox.replaceChildren(...v.log.slice().reverse().map(l => h('div', {}, l.text)));
  }
  return {
    update(view) {
      v = view; data = view.data;
      const l = data.last;
      if (seen === -1) seen = l ? l.n : 0;
      else if (l && l.n > seen) { seen = l.n; if (l.frames.length) play(l.frames); }
      paint(); if (!frame) draw();
    },
  };
}
