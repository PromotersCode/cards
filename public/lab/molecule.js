// מעבדת הקשרים: צד הלקוח. האטומים מונחים על הלוח; לוחצים אטום ואז אטום אחר כדי ליצור קשר (לחיצה חוזרת מגדילה: 1, 2, 3, ביטול). גוררים לסידור.
import { h, secondsLeft, scoreboard } from './common.js';

const W = 640, H = 420, R = 26;
const COL = { H: '#e8eef7', O: '#ff6b6b', N: '#6b8cff', C: '#555e70' };
const TXT = { H: '#0b1626', O: '#2b0606', N: '#06122e', C: '#fff' };

export default function mount(root, ctx) {
  let v = null, data = null, pos = [], bonds = new Map(), pick = -1, key = '', drag = -1, moved = false, locked = false;
  const canvas = h('canvas', { class: 'lab', width: W, height: H, style: 'max-width:640px;margin:0 auto' });
  const g = canvas.getContext('2d');
  const info = h('div', { class: 'row', style: 'margin:8px 0' }), head = h('div', { class: 'panel', style: 'text-align:center' });
  const status = h('div', { class: 'muted', style: 'min-height:1.4em' }), res = h('div', { class: 'panel', style: 'margin-top:10px;display:none' });
  const submit = h('button', { onclick: () => send() }, '🧪 שליחת מולקולה'), clear = h('button', { class: 'sec', onclick: () => { bonds.clear(); pick = -1; draw(); } }, 'ניקוי קשרים');
  const side = h('div'), logBox = h('div', { class: 'log' });
  root.replaceChildren(h('div', { class: 'grid2' }, h('div', {}, head, info, canvas, h('div', { class: 'row', style: 'margin-top:8px' }, submit, clear, status), res), h('div', {}, h('div', { class: 'panel' }, side), h('div', { class: 'panel', style: 'margin-top:10px' }, h('h2', {}, 'יומן'), logBox))));

  const load = i => { let s = 0; for (const [k, o] of bonds) { const [a, b] = k.split('-').map(Number); if (a === i || b === i) s += o; } return s; };
  const at = e => { const r = canvas.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W, y = (e.clientY - r.top) / r.height * H; return { x, y, i: pos.findIndex(p => Math.hypot(p.x - x, p.y - y) < R + 4) }; };
  canvas.onpointerdown = e => { const p = at(e); drag = p.i; moved = false; if (drag >= 0) canvas.setPointerCapture(e.pointerId); };
  canvas.onpointermove = e => { if (drag < 0) return; const p = at(e); if (Math.hypot(p.x - pos[drag].x, p.y - pos[drag].y) > 3) moved = true; pos[drag].x = Math.max(R, Math.min(W - R, p.x)); pos[drag].y = Math.max(R, Math.min(H - R, p.y)); draw(); };
  canvas.onpointerup = e => {
    const i = drag; drag = -1; if (i < 0 || moved) return;
    if (pick < 0) { pick = i; } else if (pick === i) { pick = -1; } else {
      const k = Math.min(pick, i) + '-' + Math.max(pick, i), o = ((bonds.get(k) || 0) + 1) % 4;
      if (o) bonds.set(k, o); else bonds.delete(k); pick = -1;
    }
    draw();
  };
  async function send() {
    if (!data || locked) return;
    try { await ctx.act({ type: 'submit', bonds: [...bonds].map(([k, o]) => [...k.split('-').map(Number), o]) }); ctx.flash('✅ מולקולה חוקית!'); } catch (e) { ctx.flash(e.message); }
  }
  function layout() { pos = data.atoms.map((_, i) => { const a = i / data.atoms.length * Math.PI * 2; return { x: W / 2 + Math.cos(a) * 150, y: H / 2 + Math.sin(a) * 140 }; }); bonds = new Map(); pick = -1; }

  function bondLines(b, x1, y1, x2, y2, o) {
    const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1, nx = -dy / L * 5, ny = dx / L * 5;
    g.strokeStyle = b; g.lineWidth = 3; g.lineCap = 'round';
    for (let k = 0; k < o; k++) { const off = k - (o - 1) / 2; g.beginPath(); g.moveTo(x1 + nx * off, y1 + ny * off); g.lineTo(x2 + nx * off, y2 + ny * off); g.stroke(); }
  }
  function draw(ex) {
    if (!data) return;
    g.clearRect(0, 0, W, H); g.fillStyle = '#08111f'; g.fillRect(0, 0, W, H);
    const P = ex ? ex.pos : pos, B = ex ? ex.bonds : bonds;
    for (const [k, o] of (ex ? ex.bonds : bonds)) { const [a, b] = k.split('-').map(Number); bondLines('#cfe3ff', P[a].x, P[a].y, P[b].x, P[b].y, o); }
    data.atoms.forEach((el, i) => {
      const L = (() => { let s = 0; for (const [k, o] of B) { const [a, b] = k.split('-').map(Number); if (a === i || b === i) s += o; } return s; })(), need = data.val[el];
      g.beginPath(); g.arc(P[i].x, P[i].y, R, 0, 7); g.fillStyle = COL[el]; g.fill();
      g.lineWidth = i === pick ? 5 : 3; g.strokeStyle = i === pick ? '#4fc3f7' : L === need ? '#4cd08a' : L > need ? '#ff6b6b' : '#ffc857'; g.stroke();
      g.fillStyle = TXT[el]; g.font = 'bold 20px sans-serif'; g.textAlign = 'center'; g.fillText(el, P[i].x, P[i].y + 7);
      g.fillStyle = '#fffc'; g.font = '12px sans-serif'; g.fillText(`${L}/${need}`, P[i].x, P[i].y + R + 14);
    });
  }
  function paint() {
    const sub = (f) => f.replace(/(\d+)/g, '₍$1₎');
    head.replaceChildren(h('div', { class: 'muted' }, `מולקולה ${data.round}/${data.maxRounds}`), h('div', { style: 'font-size:2.2rem;font-weight:700;font-family:Fredoka,Rubik' }, data.formula.replace(/\d/g, d => '₀₁₂₃₄₅₆₇₈₉'[d])), h('div', { class: 'muted' }, data.fname));
    const solved = data.solved.includes(v.me.idx);
    locked = solved || data.wrong >= data.maxWrong || data.over;
    submit.disabled = locked; clear.disabled = locked;
    info.replaceChildren(h('span', { class: 'tag', style: 'border-color:#ffc857' }, `⏱ ${secondsLeft(data.deadlineAt)} שנ׳`), h('span', { class: 'tag' }, `פתרו: ${data.solved.length}/${v.players.length}`), h('span', { class: 'tag' }, `ניסיונות שנותרו: ${data.maxWrong - data.wrong}`));
    status.textContent = data.over ? 'המשחק נגמר' : solved ? '✅ פתרתם! מחכים לשאר' : 'חברו את האטומים כך שכל אטום מגיע לערכיות שלו (H=1, O=2, N=3, C=4) והכול מחובר';
    side.replaceChildren(h('h2', {}, 'ניקוד'), scoreboard(v.players, data.score.map((s, i) => [h('span', { class: 'tag' }, `${s} נק׳`), h('span', {}, data.solved.includes(i) ? '✅' : '')]), v.me.idx),
      h('p', { class: 'muted', style: 'font-size:.85rem' }, 'הראשון שפותר מקבל 3 נקודות, השני 2, האחרים 1. אטום מסומן בירוק כשמלאו כל הקשרים שלו. לחיצה על אטום ואחריה על אטום אחר יוצרת קשר; לחיצה נוספת הופכת אותו לכפול, משולש ולבסוף מבטלת אותו.'));
    logBox.replaceChildren(...v.log.slice().reverse().map(l => h('div', {}, l.text)));
    const l = data.last;
    if (l) { res.style.display = ''; res.replaceChildren(h('h2', {}, `סיבוב קודם: ${l.name}`), h('p', { class: 'muted' }, l.example ? 'דוגמה למבנה שנפתר:' : 'אף אחד לא פתר.'), l.example ? (() => { const c = h('canvas', { width: 320, height: 180, style: 'width:100%;max-width:320px;border-radius:10px;background:#08111f' }); setTimeout(() => miniDraw(c, l), 0); return c; })() : ''); }
  }
  function miniDraw(c, l) {
    const gg = c.getContext('2d'), n = l.atoms.length, P = l.atoms.map((_, i) => { const a = i / n * Math.PI * 2; return { x: 160 + Math.cos(a) * 110, y: 90 + Math.sin(a) * 65 }; });
    gg.lineWidth = 3; gg.strokeStyle = '#cfe3ff';
    l.example.forEach(([a, b, o]) => { const dx = P[b].x - P[a].x, dy = P[b].y - P[a].y, L = Math.hypot(dx, dy) || 1, nx = -dy / L * 4, ny = dx / L * 4; for (let k = 0; k < o; k++) { const off = k - (o - 1) / 2; gg.beginPath(); gg.moveTo(P[a].x + nx * off, P[a].y + ny * off); gg.lineTo(P[b].x + nx * off, P[b].y + ny * off); gg.stroke(); } });
    l.atoms.forEach((el, i) => { gg.beginPath(); gg.arc(P[i].x, P[i].y, 14, 0, 7); gg.fillStyle = COL[el]; gg.fill(); gg.fillStyle = TXT[el]; gg.font = 'bold 13px sans-serif'; gg.textAlign = 'center'; gg.fillText(el, P[i].x, P[i].y + 5); });
  }
  return { update(view) { v = view; data = view.data; const k = data.round + data.formula; if (k !== key) { key = k; layout(); } paint(); draw(); } };
}
