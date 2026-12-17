// סערה בארץ: צד הלקוח. מפת לחות וטמפרטורה, שדות בצבעי השחקנים, תכנון התערבויות והנפשת הסימולציה.
import { h, secondsLeft, scoreboard } from './common.js';

const CS = 64;

export default function mount(root, ctx) {
  let v = null, data = null, kind = 'seed', plan = [], frame = null, seen = -1, timer = 0, key = '', hover = -1;
  const canvas = h('canvas', { class: 'lab', style: 'max-width:640px;margin:0 auto' });
  const g = canvas.getContext('2d');
  const info = h('div', { class: 'row', style: 'margin:8px 0' }), tools = h('div', { class: 'row', style: 'margin-top:8px' });
  const status = h('div', { class: 'muted', style: 'min-height:1.4em;margin-top:6px' });
  const side = h('div'), logBox = h('div', { class: 'log' });
  root.replaceChildren(h('div', { class: 'grid2' }, h('div', {}, info, canvas, h('div', { class: 'panel', style: 'margin-top:10px' }, tools, status)), h('div', {}, h('div', { class: 'panel' }, side), h('div', { class: 'panel', style: 'margin-top:10px' }, h('h2', {}, 'יומן'), logBox))));
  const col = i => (v.players[i] ? v.players[i].color : '#888');
  const canPlan = () => data && !data.over && !data.mine && !frame;
  const cellOf = e => { const r = canvas.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / r.width * data.w), y = Math.floor((e.clientY - r.top) / r.height * data.h); return { x, y, i: y * data.w + x }; };
  canvas.onmousemove = e => { if (data) { hover = cellOf(e).i; draw(); } };
  canvas.onmouseleave = () => { hover = -1; draw(); };
  canvas.onclick = e => { if (!canPlan()) return; if (plan.length >= data.energy) { ctx.flash('נגמרה האנרגיה. אפשר לבטל פעולה אחרונה'); return; } const c = cellOf(e); plan.push({ k: kind, x: c.x, y: c.y }); paint(); draw(); };
  const mk = (id, label) => h('button', { class: kind === id ? '' : 'sec', onclick: () => { kind = id; paint(); } }, label);

  function draw() {
    if (!data) return;
    const f = frame, hum = f ? f.hum : data.hum, tmp = f ? f.tmp : data.tmp, rain = f ? f.rain : null;
    canvas.width = data.w * CS; canvas.height = data.h * CS;
    for (let i = 0; i < data.w * data.h; i++) {
      const x = (i % data.w) * CS, y = Math.floor(i / data.w) * CS, hu = Math.min(10, hum[i]) / 10, t = tmp[i] / 10;
      g.fillStyle = `rgb(${Math.round(60 + t * 150 - hu * 40)},${Math.round(90 + (1 - Math.abs(t - .5)) * 50 + hu * 20)},${Math.round(60 + hu * 150 + (1 - t) * 50)})`; g.fillRect(x, y, CS, CS);
      if (hu > .55) { g.fillStyle = `rgba(255,255,255,${(hu - .45) * .8})`; g.beginPath(); g.arc(x + CS / 2, y + CS / 2 - 6, 16 + hu * 10, 0, 7); g.fill(); }
      g.fillStyle = '#0008'; g.font = '11px sans-serif'; g.textAlign = 'left'; g.fillText(`💧${hum[i].toFixed(0)} 🌡${tmp[i].toFixed(0)}`, x + 4, y + CS - 5);
      if (rain && rain[i]) { g.fillStyle = '#fff'; g.font = '20px sans-serif'; g.textAlign = 'center'; g.fillText('🌧'.repeat(Math.min(2, rain[i])), x + CS / 2, y + 28); }
      g.strokeStyle = '#0003'; g.strokeRect(x, y, CS, CS);
    }
    data.fields.forEach((cells, p) => cells.forEach(c => { const x = (c % data.w) * CS, y = Math.floor(c / data.w) * CS; g.strokeStyle = col(p); g.lineWidth = 5; g.strokeRect(x + 3, y + 3, CS - 6, CS - 6); g.fillStyle = col(p); g.font = '14px sans-serif'; g.textAlign = 'right'; g.fillText('🌾', x + CS - 6, y + 18); }));
    g.lineWidth = 1;
    const mine = data.mine || plan, icon = { seed: '☁', heat: '🔥', cool: '❄' };
    mine.forEach(a => { g.fillStyle = '#000a'; g.beginPath(); g.arc(a.x * CS + CS / 2, a.y * CS + CS / 2, 20, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = '22px sans-serif'; g.textAlign = 'center'; g.fillText(icon[a.k], a.x * CS + CS / 2, a.y * CS + CS / 2 + 8); });
    if (canPlan() && hover >= 0) { g.strokeStyle = '#fff'; g.lineWidth = 3; g.strokeRect((hover % data.w) * CS + 1, Math.floor(hover / data.w) * CS + 1, CS - 2, CS - 2); }
  }
  function playFrames(fr) { let k = 0; clearInterval(timer); timer = setInterval(() => { frame = fr[k++]; draw(); if (k > fr.length) { clearInterval(timer); frame = null; paint(); draw(); } }, 700); }
  function paint() {
    const me = v.me.idx, arrows = { '1,0': '→', '-1,0': '←', '0,1': '↓', '0,-1': '↑', '1,1': '↘', '-1,-1': '↖' };
    info.replaceChildren(h('span', { class: 'tag' }, `סיבוב ${data.round}/${data.maxRounds}`), h('span', { class: 'tag' }, `🌬 רוח ${data.wind[2]} ${arrows[data.wind[0] + ',' + data.wind[1]] || ''}`), h('span', { class: 'tag' }, `אנרגיה: ${data.energy - (data.mine || plan).length}`), h('span', { class: 'tag', style: 'border-color:#ffc857' }, `⏱ ${secondsLeft(data.deadlineAt)} שנ׳`));
    tools.replaceChildren(...Object.entries(data.kinds).map(([k, l]) => mk(k, l)),
      h('button', { class: 'sec', disabled: !canPlan() || !plan.length, onclick: () => { plan.pop(); paint(); draw(); } }, '↩ ביטול'),
      h('button', { disabled: !canPlan(), onclick: async () => { try { await ctx.act({ type: 'plan', acts: plan }); } catch (e) { ctx.flash(e.message); } } }, '🔒 נעילת תוכנית'));
    status.textContent = data.over ? 'המשחק נגמר' : data.mine ? `🔒 נעלתם. ממתינים ל: ${data.names.filter((_, i) => !data.locked[i]).join(', ') || '…'}` : 'לחצו על תאים כדי לתכנן התערבויות, ואז נעלו. כולם מדמים יחד';
    side.replaceChildren(h('h2', {}, 'ניקוד'), scoreboard(v.players, data.score.map((s, i) => [h('span', { class: 'tag' }, `${s} נק׳`), h('span', {}, data.locked[i] ? '🔒' : '')]), me),
      h('p', { class: 'muted', style: 'font-size:.85rem' }, 'בסוף הסיבוב: כל שדה 🌾 שקיבל גשם פעם או פעמיים מקבל +2. בלי גשם: −1. שיטפון (3 גשמים ומעלה): −2. הרוח מסיעה לחות בכיוון החץ, חום מאדה מים, ועננים גשמיים צריכים לחות 6+ וטמפרטורה עד 7.'));
    logBox.replaceChildren(...v.log.slice().reverse().map(l => h('div', {}, l.text)));
  }
  return {
    update(view) {
      v = view; data = view.data;
      const k = String(data.round); if (k !== key) { key = k; plan = []; }
      const l = data.last;
      if (seen === -1) seen = l ? l.n : 0; else if (l && l.n > seen) { seen = l.n; playFrames(l.frames); }
      paint(); if (!frame) draw();
    },
  };
}
