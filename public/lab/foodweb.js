// שרשרת המזון: צד הלקוח. עמודות אוכלוסייה לכל מין, חצי טרף, היסטוריה, ובחירת פעולה סודית.
import { h, secondsLeft, scoreboard } from './common.js';

const W = 640, Hh = 360;

export default function mount(root, ctx) {
  let v = null, data = null, pick = null, key = '', frame = null, seen = -1, timer = 0;
  const canvas = h('canvas', { class: 'lab', width: W, height: Hh, style: 'max-width:640px;margin:0 auto' });
  const g = canvas.getContext('2d');
  const info = h('div', { class: 'row', style: 'margin:8px 0' }), acts = h('div', { class: 'row', style: 'margin-top:8px' }), targets = h('div', { class: 'row', style: 'margin-top:8px' });
  const status = h('div', { class: 'muted', style: 'min-height:1.4em;margin-top:6px' }), hist = h('canvas', { class: 'lab', width: W, height: 150, style: 'max-width:640px;margin:10px auto 0' });
  const side = h('div'), logBox = h('div', { class: 'log' });
  root.replaceChildren(h('div', { class: 'grid2' }, h('div', {}, info, canvas, h('div', { class: 'panel', style: 'margin-top:10px' }, acts, targets, status), hist), h('div', {}, h('div', { class: 'panel' }, side), h('div', { class: 'panel', style: 'margin-top:10px' }, h('h2', {}, 'יומן'), logBox))));
  const col = i => (v.players[i] ? v.players[i].color : '#888');
  const ownerOf = sp => data.own.indexOf(sp);
  const COLS = ['#5cb85c', '#c9b037', '#d6a76a', '#6fb7a0', '#e0793b', '#a08cd6'];

  function draw() {
    if (!data) return;
    const N = frame || data.N, max = Math.max(80, ...N) * 1.1, bw = W / 6;
    g.clearRect(0, 0, W, Hh); g.fillStyle = '#08111f'; g.fillRect(0, 0, W, Hh);
    data.species.forEach((sp, i) => {
      const x = i * bw + 12, hgt = N[i] / max * (Hh - 110), y = Hh - 50 - hgt, o = ownerOf(i);
      g.fillStyle = COLS[i]; g.fillRect(x, y, bw - 24, hgt);
      g.strokeStyle = o >= 0 ? col(o) : '#0000'; g.lineWidth = 4; if (o >= 0) g.strokeRect(x, y, bw - 24, hgt);
      g.fillStyle = '#fff'; g.font = '30px sans-serif'; g.textAlign = 'center'; g.fillText(sp.icon, x + (bw - 24) / 2, Hh - 14);
      g.font = 'bold 15px sans-serif'; g.fillText(Math.round(N[i]), x + (bw - 24) / 2, y - 6);
      g.fillStyle = '#9db3d1'; g.font = '11px sans-serif'; g.fillText(sp.name, x + (bw - 24) / 2, Hh - 40);
      g.fillStyle = o >= 0 ? col(o) : '#6b7a90'; g.fillText(o >= 0 ? v.players[o].name : 'טבע', x + (bw - 24) / 2, 16);
      // רמז לטרף: סמלי טרף קטנים
      g.fillStyle = '#9db3d1'; g.font = '12px sans-serif'; if (sp.prey.length) g.fillText('אוכל ' + sp.prey.map(p => data.species[p].icon).join(''), x + (bw - 24) / 2, 34);
    });
    const hc = hist.getContext('2d'), H = data.hist; hc.clearRect(0, 0, W, 150); hc.fillStyle = '#08111f'; hc.fillRect(0, 0, W, 150);
    const hm = Math.max(80, ...H.flat());
    for (let i = 0; i < 6; i++) { hc.strokeStyle = COLS[i]; hc.lineWidth = ownerOf(i) === v.me.idx ? 4 : 2; hc.beginPath(); H.forEach((row, t) => { const x = 10 + t / Math.max(1, data.maxRounds) * (W - 20), y = 140 - row[i] / hm * 125; t ? hc.lineTo(x, y) : hc.moveTo(x, y); }); hc.stroke(); }
  }
  function playFrames(fr) { let k = 0; clearInterval(timer); timer = setInterval(() => { frame = fr[k++]; draw(); if (k > fr.length) { clearInterval(timer); frame = null; paint(); draw(); } }, 650); }
  function paint() {
    const me = v.me.idx, mySp = data.own[me], can = !data.over && !data.mine && !frame;
    info.replaceChildren(h('span', { class: 'tag' }, `סיבוב ${data.round}/${data.maxRounds}`), h('span', { class: 'tag' }, `המין שלכם: ${data.species[mySp].icon} ${data.species[mySp].name}`), h('span', { class: 'tag', style: 'border-color:#ffc857' }, `⏱ ${secondsLeft(data.deadlineAt)} שנ׳`));
    acts.replaceChildren(...['boost', 'shelter', 'cull'].map(a => h('button', { class: pick === a ? '' : 'sec', disabled: !can, onclick: () => { pick = a; paint(); if (a !== 'cull') lock({ type: a }); } }, data.actions[a])), h('button', { class: 'sec', disabled: !can, onclick: () => lock({ type: 'none' }) }, '⏭ בלי פעולה'));
    targets.replaceChildren(...(pick === 'cull' && can ? data.species.map((s, i) => i === mySp ? null : h('button', { class: 'sec', onclick: () => lock({ type: 'cull', target: i }) }, `${s.icon} ${s.name}`)).filter(Boolean) : []));
    status.textContent = data.over ? 'המשחק נגמר' : data.mine ? `🔒 נעלתם. ממתינים ל: ${data.names.filter((_, i) => !data.locked[i]).join(', ') || '…'}` : 'בחרו פעולה אחת בסתר; כולם נחשפים יחד';
    side.replaceChildren(h('h2', {}, 'ניקוד'), scoreboard(v.players, data.score.map((s, i) => [h('span', { class: 'tag' }, `${data.species[data.own[i]].icon} ${s}`), h('span', {}, data.locked[i] ? '🔒' : '')]), me),
      h('p', { class: 'muted', style: 'font-size:.85rem' }, 'כל סיבוב מקבלים עד 20 נקודות לפי שגשוג המין שלכם ביחס להתחלה (10 = כמו בהתחלה). מין שנכחד נפסל. טורפים מצמצמים את הטרף, ולכן ציד של טרף של יריב או חיזוק הטורף שלו פוגעים בו בעקיפין.'));
    logBox.replaceChildren(...v.log.slice().reverse().map(l => h('div', {}, l.text)));
  }
  async function lock(a) { try { await ctx.act(a); pick = null; } catch (e) { ctx.flash(e.message); } }
  return {
    update(view) {
      v = view; data = view.data; const k = String(data.round); if (k !== key) { key = k; pick = null; }
      const l = data.last; if (seen === -1) seen = l ? l.n : 0; else if (l && l.n > seen) { seen = l.n; playFrames(l.frames); }
      paint(); if (!frame) draw();
    },
  };
}
