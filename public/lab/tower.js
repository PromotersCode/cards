// מגדל האיזון: צד הלקוח. מבט צד על המגדל, בחירת קלף והזזתו, חיווי יציבות חי, והצגת קריסה.
import { h, secondsLeft, scoreboard } from './common.js';

const CW = 800, CH = 560, UNIT = 24, LVH = 26, GROUND = CH - 50;

const comFrom = (L, k) => { let M = 0, S = 0; for (let i = k; i < L.length; i++) { M += L[i].m; S += L[i].m * (L[i].x0 + L[i].x1) / 2; } return M ? S / M : 0; };
function stability(L, sway) {
  let worst = Infinity;
  for (let k = 1; k < L.length; k++) { const c = comFrom(L, k), s = L[k - 1]; worst = Math.min(worst, Math.min(c - s.x0, s.x1 - c) - sway); }
  return worst;
}

export default function mount(root, ctx) {
  let v = null, data = null, sel = 0, fall = null, seenCollapse = -1, raf = 0;
  const canvas = h('canvas', { class: 'lab', width: CW, height: CH });
  const g = canvas.getContext('2d');
  const info = h('div', { class: 'row', style: 'margin:8px 0' });
  const x = h('input', { type: 'range', min: -14, max: 14, step: 0.5, value: 0 });
  const cards = h('div', { class: 'row', style: 'margin-top:8px' });
  const go = h('button', { onclick: () => put() }, '⬇ הנחה');
  const gauge = h('span', { class: 'tag' }), status = h('div', { class: 'muted', style: 'min-height:1.4em' });
  const side = h('div'), logBox = h('div', { class: 'log' });
  root.replaceChildren(h('div', { class: 'grid2' },
    h('div', {}, info, canvas, h('div', { class: 'panel', style: 'margin-top:10px' }, cards, h('label', { style: 'margin-top:10px' }, h('span', {}, 'מיקום: הזיזו ימינה ושמאלה'), x), h('div', { class: 'row', style: 'margin-top:10px' }, go, gauge, status))),
    h('div', {}, h('div', { class: 'panel' }, side), h('div', { class: 'panel', style: 'margin-top:10px' }, h('h2', {}, 'יומן'), logBox))));
  x.oninput = () => draw();

  const px = u => CW / 2 + u * UNIT;
  const myTurn = () => data && !data.over && data.turn === v.me.idx && !fall;
  const cur = () => data.hand[sel] || data.hand[0];
  const candidate = () => { const b = cur(); if (!b) return null; const c = Number(x.value); return { x0: c - b.w / 2, x1: c + b.w / 2, m: b.m, mat: b.mat, w: b.w }; };

  async function put() {
    if (!myTurn()) return;
    go.disabled = true;
    try { await ctx.act({ type: 'place', i: sel, x: Number(x.value) }); } catch (e) { ctx.flash(e.message); go.disabled = false; }
  }

  function block(L, y, color, alpha = 1, rot = 0) {
    const w = (L.x1 - L.x0) * UNIT;
    g.save(); g.globalAlpha = alpha; g.translate(px((L.x0 + L.x1) / 2), y + LVH / 2); g.rotate(rot);
    g.fillStyle = color; g.strokeStyle = '#0006'; g.lineWidth = 2; g.fillRect(-w / 2, -LVH / 2, w, LVH); g.strokeRect(-w / 2, -LVH / 2, w, LVH);
    g.restore();
  }
  function draw() {
    if (!data) return;
    g.clearRect(0, 0, CW, CH);
    const grd = g.createLinearGradient(0, 0, 0, CH); grd.addColorStop(0, '#16304f'); grd.addColorStop(1, '#27517a'); g.fillStyle = grd; g.fillRect(0, 0, CW, CH);
    g.fillStyle = '#3d5a3a'; g.fillRect(0, GROUND, CW, CH - GROUND);
    const L = fall ? fall.levels : data.levels, mats = data.mats;
    const maxH = Math.floor((GROUND - 30) / LVH);
    const scale = L.length > maxH ? maxH / L.length : 1;
    g.save(); g.translate(0, GROUND * (1 - scale)); g.scale(1, scale === 1 ? 1 : scale); 
    L.forEach((lv, k) => {
      const y = GROUND - (k + 1) * LVH;
      if (k === 0) { g.fillStyle = '#5b6677'; g.fillRect(px(lv.x0), y, (lv.x1 - lv.x0) * UNIT, LVH); return; }
      const rot = fall && k >= fall.level ? fall.t * (k % 2 ? 1 : -1) * (0.3 + (k % 3) * 0.15) : 0;
      const dy = fall && k >= fall.level ? fall.t * fall.t * 120 : 0;
      block(lv, y + dy, mats[lv.mat].color, 1, rot);
    });
    if (!fall) {
      data.coms.forEach((c, k) => { if (k < 1) return; const y = GROUND - (k + 1) * LVH + LVH; g.fillStyle = '#ffd166'; g.beginPath(); g.moveTo(px(c), y + 8); g.lineTo(px(c) - 5, y + 16); g.lineTo(px(c) + 5, y + 16); g.fill(); });
      if (myTurn()) {
        const cd = candidate(); if (cd) { const ok = stability(data.levels.concat(cd), data.sway2) >= 0; block(cd, GROUND - (data.levels.length + 1) * LVH, ok ? '#4cd08a' : '#ff6b6b', .75); }
      }
    }
    g.restore();
    g.fillStyle = '#fff9'; g.font = '14px Rubik, sans-serif'; g.textAlign = 'right'; g.fillText(`גובה ${data.levels.length - 1} · שיא ${data.record}`, CW - 10, 20);
    if (data.sway > 0) { g.fillStyle = '#ffc857'; g.fillText(`💨 הרוח מנדנדת: נדרש שוליים של ${data.sway}`, CW - 10, 40); }
  }

  function paint() {
    const t = data.names[data.turn];
    const left = secondsLeft(data.deadlineAt);
    info.replaceChildren(h('span', { class: 'tag' }, `סיבוב ${data.round}/${data.maxRounds}`), h('span', { class: 'tag' }, `תור: ${t}`), h('span', { class: 'tag', style: 'border-color:#ffc857' }, `⏱ ${left} שנ׳`));
    cards.replaceChildren(...data.hand.map((b, i) => h('button', { class: i === sel ? '' : 'sec', style: `border-bottom:6px solid ${data.mats[b.mat].color}`, onclick: () => { sel = i; paint(); draw(); } }, `${data.mats[b.mat].name} · רוחב ${b.w} · משקל ${b.m}`)));
    const cd = candidate();
    const marg = cd ? stability(data.levels.concat(cd), data.sway2) : 0;
    gauge.textContent = myTurn() ? (marg >= 0 ? `✅ יציב (שוליים ${marg.toFixed(1)})` : '⚠ יקרוס!') : '';
    go.disabled = !myTurn();
    status.textContent = data.over ? 'המשחק נגמר' : myTurn() ? 'התור שלכם: בחרו קלף, מקמו והניחו' : `מחכים ל${t}…`;
    side.replaceChildren(h('h2', {}, 'ניקוד'), scoreboard(v.players, data.scores.map((s, i) => [h('span', { class: 'tag' }, `${s} נק׳`), h('span', { class: 'muted' }, i === data.turn && !data.over ? '◀ בתור' : '')]), v.me.idx),
      h('p', { class: 'muted', style: 'font-size:.85rem' }, 'מי שהמגדל קורס אצלו מפסיד את הסיבוב וכל השאר מקבלים נקודה. המשולשים הצהובים הם מרכזי המסה: כל אחד חייב להיות מעל הקומה שמתחתיו.'));
    logBox.replaceChildren(...v.log.slice().reverse().map(l => h('div', {}, l.text)));
  }

  function startFall(levels, level) {
    fall = { levels, level, t: 0 }; const t0 = performance.now();
    const step = now => { fall.t = (now - t0) / 1000; draw(); if (fall.t < 2.2) raf = requestAnimationFrame(step); else { fall = null; paint(); draw(); } };
    raf = requestAnimationFrame(step);
  }

  return {
    update(view) {
      v = view; data = view.data; data.sway2 = 0.45 * Math.max(0, data.levels.length - 5);
      if (sel >= data.hand.length) sel = 0;
      const l = data.last, cr = l && l.type === 'collapse' ? l.round : 0;
      if (seenCollapse === -1) seenCollapse = cr;
      else if (cr > seenCollapse) {
        seenCollapse = cr; ctx.flash(`🏚 המגדל קרס אצל ${data.names[l.by]}!`);
        const tw = data.over ? data.levels : data.lastTower; if (tw) startFall(tw, l.level);
      }
      paint(); if (!fall) draw();
    },
  };
}
