// דרך המשי: צד הלקוח. מפה, שוק חי בעיר הנוכחית, טבלת מחירים לכל הערים, תכנון קנייה, מכירה ותנועה.
import { h, secondsLeft, scoreboard } from './common.js';

export default function mount(root, ctx) {
  let v = null, data = null, qty = {}, dest = null, escort = false, key = '';
  const NS = 'http://www.w3.org/2000/svg';
  const map = document.createElementNS(NS, 'svg'); map.setAttribute('viewBox', '0 0 108 64'); map.setAttribute('style', 'width:100%;border-radius:14px;background:#0b1a2e;border:1px solid #2b4467');
  const info = h('div', { class: 'row', style: 'margin:8px 0' }), market = h('div', { class: 'panel', style: 'margin-top:10px;overflow:auto' }), prices = h('div', { class: 'panel', style: 'margin-top:10px;overflow:auto' });
  const status = h('div', { class: 'muted', style: 'min-height:1.4em;margin-top:6px' });
  const side = h('div'), logBox = h('div', { class: 'log' });
  root.replaceChildren(h('div', { class: 'grid2' }, h('div', {}, info, map, market, status, prices), h('div', {}, h('div', { class: 'panel' }, side), h('div', { class: 'panel', style: 'margin-top:10px' }, h('h2', {}, 'יומן'), logBox))));
  const col = i => (v.players[i] ? v.players[i].color : '#888');
  const me = () => v.me.idx, here = () => data.pos[me()];
  const canPlan = () => !data.over && !data.mine;
  const nb = c => data.edges.filter(e => e.includes(c)).map(e => (e[0] === c ? e[1] : e[0]));
  const el = (tag, attrs, text) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (text != null) e.textContent = text; return e; };

  function drawMap() {
    map.replaceChildren();
    data.edges.forEach(([a, b]) => { const A = data.cities[a], B = data.cities[b], d = data.danger.includes(Math.min(a, b) + '-' + Math.max(a, b)); map.append(el('line', { x1: A.x, y1: A.y, x2: B.x, y2: B.y, stroke: d ? '#ff6b6b' : '#456', 'stroke-width': .8, 'stroke-dasharray': d ? '2 1.5' : '' })); });
    const reach = canPlan() ? nb(here()) : [];
    data.cities.forEach(c => {
      const g = el('g', { style: reach.includes(c.id) ? 'cursor:pointer' : '' });
      g.append(el('circle', { cx: c.x, cy: c.y, r: 4, fill: c.id === dest ? '#4cd08a' : reach.includes(c.id) ? '#4fc3f7' : '#2b4467', stroke: '#fff', 'stroke-width': .5 }));
      g.append(el('text', { x: c.x, y: c.y - 5.5, 'text-anchor': 'middle', fill: '#cfe3ff', 'font-size': 3.4 }, c.name));
      data.pos.forEach((p, i) => { if (p === c.id) g.append(el('circle', { cx: c.x - 3 + (i % 4) * 2.2, cy: c.y + 7, r: 1.6, fill: col(i), stroke: i === me() ? '#fff' : '#0008', 'stroke-width': .5 })); });
      if (reach.includes(c.id)) g.onclick = () => { dest = dest === c.id ? null : c.id; paint(); };
      map.append(g);
    });
  }
  function paint() {
    const c = here(), city = data.cities[c], pr = data.prices[c];
    info.replaceChildren(h('span', { class: 'tag' }, `יום ${data.round}/${data.maxRounds}`), h('span', { class: 'tag' }, `📍 ${city.name}`), h('span', { class: 'tag' }, `💰 ${data.coins}`), h('span', { class: 'tag' }, `📦 ${data.load}/${data.cap}`), h('span', { class: 'tag', style: 'border-color:#ffc857' }, `⏱ ${secondsLeft(data.deadlineAt)} שנ׳`));
    const planned = data.mine || null;
    market.replaceChildren(h('h2', {}, `שוק ב${city.name}`), h('table', { style: 'width:100%;border-collapse:collapse' }, ...data.goods.map(g => {
      const q = qty[g.id] || 0;
      return h('tr', { style: 'border-top:1px solid #2b4467' }, h('td', {}, `${g.icon} ${g.name}`), h('td', {}, `${pr[g.id]}₪`), h('td', { class: 'muted' }, `יש לכם ${data.inv[g.id]}`),
        h('td', { style: 'white-space:nowrap' }, h('button', { class: 'sec', style: 'min-height:32px;padding:2px 10px', disabled: !canPlan(), onclick: () => { qty[g.id] = q - 1; paint(); } }, '−'), h('b', { style: 'display:inline-block;min-width:34px;text-align:center' }, q > 0 ? `+${q}` : q), h('button', { class: 'sec', style: 'min-height:32px;padding:2px 10px', disabled: !canPlan(), onclick: () => { qty[g.id] = q + 1; paint(); } }, '+')));
    })),
      h('div', { class: 'row', style: 'margin-top:10px' }, h('label', { style: 'display:flex;align-items:center;gap:6px' }, h('input', { type: 'checkbox', style: 'min-height:auto', checked: escort, disabled: !canPlan(), onchange: e => { escort = e.target.checked; } }), `מלווה חמוש (${data.escortCost}₪, מונע שודדים)`),
        h('button', { disabled: !canPlan(), onclick: async () => { try { await ctx.act({ type: 'plan', trades: Object.entries(qty).filter(([, q]) => q).map(([good, q]) => ({ good, qty: q })), move: dest, escort }); } catch (e) { ctx.flash(e.message); } } }, dest != null ? `🔒 נעילה ויציאה ל${data.cities[dest].name}` : '🔒 נעילה ונשארים')));
    prices.replaceChildren(h('h2', {}, 'מחירים בכל הערים'), h('table', { style: 'width:100%;border-collapse:collapse;font-size:.85rem' }, h('tr', {}, h('th', {}), ...data.goods.map(g => h('th', {}, g.icon))), ...data.cities.map(ct => h('tr', { style: 'border-top:1px solid #2b4467' + (ct.id === c ? ';background:#1c3150' : '') }, h('td', {}, ct.name), ...data.goods.map(g => { const p = data.prices[ct.id][g.id], base = g.base, cls = p <= base * .75 ? 'color:#4cd08a' : p >= base * 1.3 ? 'color:#ff9c6b' : ''; return h('td', { style: 'text-align:center;' + cls }, p); })))),
      h('p', { class: 'muted', style: 'font-size:.8rem' }, 'ירוק = זול, כתום = יקר. כל קנייה מעלה מחיר ב־6% וכל מכירה מורידה ב־6%. אירועים משנים מחירים ל־3 ימים.'), ...data.events.map(e => h('div', { class: 'tag', style: 'margin:2px' }, '📜 ' + e.text)));
    status.textContent = data.over ? 'המשחק נגמר' : data.mine ? `🔒 נעלתם. ממתינים ל: ${data.names.filter((_, i) => !data.locked[i]).join(', ') || '…'}` : 'קנו ומכרו בעיר, ובחרו על המפה עיר שכנה כדי לצאת אליה. קווים אדומים מקווקווים: דרכים עם שודדים';
    side.replaceChildren(h('h2', {}, 'שווי (מזומן + סחורה)'), scoreboard(v.players, data.worth.map((w, i) => [h('span', { class: 'tag' }, `${w}₪`), h('span', { class: 'muted' }, data.cities[data.pos[i]].name), h('span', {}, data.locked[i] ? '🔒' : '')]), me()));
    logBox.replaceChildren(...v.log.slice().reverse().map(l => h('div', {}, l.text)));
    drawMap();
  }
  return { update(view) { v = view; data = view.data; const k = String(data.round); if (k !== key) { key = k; qty = {}; dest = null; escort = false; } paint(); } };
}
