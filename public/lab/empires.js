// אימפריות עתיקות: צד הלקוח. מפת המזרח הקדמון ב־SVG; בוחרים יחידה, ואז אזור לתנועה, או במצב תמיכה בוחרים יחידה לתמוך בה ויעד.
import { h, secondsLeft, scoreboard } from './common.js';

export default function mount(root, ctx) {
  let v = null, data = null, orders = {}, sel = null, mode = 'move', supFrom = null, key = '';
  const NS = 'http://www.w3.org/2000/svg';
  const map = document.createElementNS(NS, 'svg'); map.setAttribute('viewBox', '0 0 104 96'); map.setAttribute('style', 'width:100%;border-radius:14px;background:#10243b;border:1px solid #2b4467');
  const info = h('div', { class: 'row', style: 'margin:8px 0' }), tools = h('div', { class: 'row', style: 'margin-top:8px' }), status = h('div', { class: 'muted', style: 'min-height:1.4em;margin-top:6px' });
  const side = h('div'), logBox = h('div', { class: 'log' });
  root.replaceChildren(h('div', { class: 'grid2' }, h('div', {}, info, map, h('div', { class: 'panel', style: 'margin-top:10px' }, tools, status)), h('div', {}, h('div', { class: 'panel' }, side), h('div', { class: 'panel', style: 'margin-top:10px' }, h('h2', {}, 'יומן'), logBox))));
  const el = (tag, attrs, text) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (text != null) e.textContent = text; return e; };
  const col = p => (p >= 0 ? data.powers[p].color : '#3a4a60');
  const me = () => v.me.idx, can = () => data && !data.over && !data.mine;
  const unitAt = r => data.units.find(u => u.at === r);
  const R = r => data.regions[r];

  function click(r) {
    if (!can()) return;
    const u = unitAt(r);
    if (supFrom !== null) {
      if (supFrom === 'pick') { if (!u || r === sel) { ctx.flash('בחרו יחידה כלשהי לתמוך בה'); return; } supFrom = r; paint(); return; }
      if (!data.adj[sel].includes(r) && r !== supFrom) { ctx.flash('אפשר לתמוך רק באזור שגובל ביחידה שלכם'); return; }
      orders[sel] = { t: 'support', from: supFrom, to: r }; supFrom = null; mode = 'move'; sel = null; paint(); return;
    }
    if (u && u.p === me() && (sel === null || mode === 'move' && !data.adj[sel].includes(r) || sel === r)) { sel = r; paint(); draw(); return; }
    if (sel !== null && data.adj[sel].includes(r)) { orders[sel] = u && u.p === me() && u.at === sel ? { t: 'hold' } : { t: 'move', to: r }; sel = null; paint(); return; }
    if (u && u.p === me()) { sel = r; paint(); }
  }
  function arrow(a, b, color, dash) { const A = R(a), B = R(b); map.append(el('line', { x1: A.x, y1: A.y, x2: B.x, y2: B.y, stroke: color, 'stroke-width': 1.4, 'stroke-dasharray': dash || '', 'marker-end': 'url(#ah)' })); }
  function draw() {
    map.replaceChildren();
    const defs = el('defs', {}), mk = el('marker', { id: 'ah', markerWidth: 4, markerHeight: 4, refX: 3, refY: 2, orient: 'auto' }); mk.append(el('path', { d: 'M0 0 L4 2 L0 4Z', fill: '#fff' })); defs.append(mk); map.append(defs);
    data.edges.forEach(([a, b]) => map.append(el('line', { x1: R(a).x, y1: R(a).y, x2: R(b).x, y2: R(b).y, stroke: '#2c4663', 'stroke-width': .9 })));
    data.regions.forEach((r, i) => {
      const g = el('g', { style: 'cursor:pointer' }); g.onclick = () => click(i);
      g.append(el('circle', { cx: r.x, cy: r.y, r: 6, fill: col(data.owner[i]), 'fill-opacity': data.owner[i] >= 0 ? .55 : .35, stroke: i === sel ? '#fff' : r.c ? '#ffd166' : '#556a85', 'stroke-width': i === sel ? 1.2 : .6 }));
      if (r.c) g.append(el('text', { x: r.x, y: r.y - 1.2, 'text-anchor': 'middle', 'font-size': 3.6, fill: '#ffd166' }, '★'));
      g.append(el('text', { x: r.x, y: r.y + 9.2, 'text-anchor': 'middle', 'font-size': 3, fill: '#cfe3ff' }, r.name));
      const u = unitAt(i); if (u) { g.append(el('circle', { cx: r.x, cy: r.y + 1.8, r: 2.6, fill: col(u.p), stroke: '#fff', 'stroke-width': .5 })); g.append(el('text', { x: r.x, y: r.y + 2.9, 'text-anchor': 'middle', 'font-size': 3, fill: '#fff' }, '⚔')); }
      map.append(g);
    });
    const mine = data.mine || orders;
    Object.entries(mine).forEach(([at, o]) => { at = Number(at); if (o.t === 'move') arrow(at, o.to, '#fff'); else if (o.t === 'support') { arrow(at, o.to, '#4cd08a', '1.5 1'); } });
  }
  function paint() {
    setTimeout(draw, 0);
    const mine = data.units.filter(u => u.p === me());
    info.replaceChildren(h('span', { class: 'tag' }, `שנה ${data.year}/${data.maxYears}`), h('span', { class: 'tag', style: `border-color:${col(me())}` }, `אתם: ${data.powers[me()].name}`), h('span', { class: 'tag' }, `⚔ ${mine.length} צבאות`), h('span', { class: 'tag', style: 'border-color:#ffc857' }, `⏱ ${secondsLeft(data.deadlineAt)} שנ׳`));
    tools.replaceChildren(h('button', { class: mode === 'move' ? '' : 'sec', disabled: !can(), onclick: () => { mode = 'move'; supFrom = null; paint(); } }, '➡ תנועה / החזקה'), h('button', { class: mode === 'support' ? '' : 'sec', disabled: !can() || sel === null, onclick: () => { mode = 'support'; supFrom = 'pick'; paint(); } }, '🤝 תמיכה ביחידה אחרת'),
      h('button', { class: 'sec', disabled: !can(), onclick: () => { orders = {}; sel = null; supFrom = null; mode = 'move'; paint(); } }, 'איפוס'),
      h('button', { disabled: !can(), onclick: async () => { try { await ctx.act({ type: 'orders', orders }); } catch (e) { ctx.flash(e.message); } } }, '🔒 נעילת פקודות'));
    status.textContent = data.over ? 'המשחק נגמר' : data.mine ? `🔒 נעלתם. ממתינים ל: ${data.names.filter((_, i) => !data.locked[i]).join(', ') || '…'}` : supFrom === 'pick' ? 'בחרו את היחידה שרוצים לתמוך בה (או אזור גובל לתמיכה בהחזקה)' : supFrom !== null ? `בחרו את האזור שאליו היחידה ב${R(supFrom).name} נעה` : sel !== null ? `יחידה ב${R(sel).name}: לחצו על אזור גובל כדי לנוע, או על האזור עצמו כדי להחזיק` : 'לחצו על יחידה שלכם כדי לתת לה פקודה. בלי פקודה היחידה מחזיקה';
    side.replaceChildren(h('h2', {}, 'מרכזים ★'), scoreboard(v.players, data.centers.map((c, i) => [h('span', { class: 'tag', style: `border-color:${col(i)}` }, `${data.powers[i].name} · ${c} ★`), h('span', {}, data.locked[i] ? '🔒' : '')]), me()),
      h('p', { class: 'muted', style: 'font-size:.85rem' }, 'מי שמחזיק יותר ממחצית ה־★ מנצח, או מי שמחזיק הכי הרבה בסוף. מספר הצבאות שלכם שווה למספר המרכזים. תקיפה נכשלת אם יש בה כוח שווה או קטן מהמגן; תמיכה מוסיפה כוח, וחתוכה אם תוקפים את התומך. צבא שנדחק מהאזור שלו מושמד.'));
    logBox.replaceChildren(...v.log.slice().reverse().map(l => h('div', {}, l.text)));
  }
  return { update(view) { v = view; data = view.data; const k = String(data.year); if (k !== key) { key = k; orders = {}; sel = null; supFrom = null; mode = 'move'; } paint(); draw(); } };
}
