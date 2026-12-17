// תותחי הכבידה: צד הלקוח. קנבס עם השטח, התותחים והמסלולים; בקרים לזווית ולכוח; הנפשת היריות אחרי הסיבוב.
import { h, secondsLeft, scoreboard } from './common.js';

const PX = 4, VH = 105, CW = 800, CH = VH * PX;
const SKY = { earth: ['#2f6fb0', '#a9d3f2'], moon: ['#05060a', '#1a1d2b'], mars: ['#6b2e1c', '#d98a5f'], jupiter: ['#5a3a1c', '#d7a76a'] };
const GROUND = { earth: '#5b8a3c', moon: '#8d8d93', mars: '#a4522d', jupiter: '#9b6a3a' };
const V_PER_POWER = 0.41, DT = 0.02;

export default function mount(root, ctx) {
  let v = null, data = null, anim = null, shownRound = 0, floats = [], raf = 0, inited = false;
  const canvas = h('canvas', { class: 'lab', width: CW, height: CH });
  const g2 = canvas.getContext('2d');
  const info = h('div', { class: 'row', style: 'margin:8px 0' });
  const angle = h('input', { type: 'range', min: 1, max: 179, value: 60 }), power = h('input', { type: 'range', min: 5, max: 100, value: 60 });
  const aVal = h('b'), pVal = h('b');
  const fire = h('button', { onclick: () => lock() }, '🔒 נעילת יריה');
  const status = h('div', { class: 'muted', style: 'min-height:1.5em;margin-top:6px' });
  const side = h('div'), logBox = h('div', { class: 'log' });
  const ctl = h('div', { class: 'panel', style: 'margin-top:10px' },
    h('div', { class: 'grid2', style: 'grid-template-columns:1fr 1fr' },
      h('label', {}, h('span', {}, 'זווית ', aVal, '° ', h('span', { class: 'muted' }, '(0 ימינה · 90 למעלה · 180 שמאלה)')), angle),
      h('label', {}, h('span', {}, 'כוח ', pVal, '%'), power)),
    h('div', { class: 'row', style: 'margin-top:10px' }, fire, status));
  root.replaceChildren(h('div', { class: 'grid2' }, h('div', {}, info, canvas, ctl), h('div', {}, h('div', { class: 'panel' }, side), h('div', { class: 'panel', style: 'margin-top:10px' }, h('h2', {}, 'יומן'), logBox))));

  const sync = () => { aVal.textContent = angle.value; pVal.textContent = power.value; if (!anim) draw(); };
  angle.oninput = power.oninput = sync;

  async function lock() {
    if (!v || !data || data.mine || anim) return;
    fire.disabled = true;
    try { await ctx.act({ type: 'fire', angle: +angle.value, power: +power.value }); } catch { fire.disabled = false; }
  }

  // ───── ציור ─────
  const X = x => x * PX, Y = y => CH - y * PX;
  function drawWorld(terrain, tanks, dim) {
    const [c1, c2] = SKY[data.planet.key] || SKY.earth;
    const gr = g2.createLinearGradient(0, 0, 0, CH); gr.addColorStop(0, c1); gr.addColorStop(1, c2);
    g2.fillStyle = gr; g2.fillRect(0, 0, CW, CH);
    if (data.planet.key === 'moon' || data.planet.key === 'mars') { g2.fillStyle = '#fff8'; for (let i = 0; i < 40; i++) g2.fillRect((i * 97) % CW, (i * 53) % (CH * .6), 2, 2); }
    g2.beginPath(); g2.moveTo(0, CH);
    for (let i = 0; i <= data.w; i++) g2.lineTo(X(i), Y(terrain[i]));
    g2.lineTo(CW, CH); g2.closePath(); g2.fillStyle = GROUND[data.planet.key] || '#5b8a3c'; g2.fill();
    tanks.forEach((t, i) => {
      if (!t.alive) { g2.fillStyle = '#0006'; g2.fillRect(X(t.x) - 10, Y(terrainAt(terrain, t.x)) - 4, 20, 4); return; }
      const col = v.players[i].color, y = Y(terrainAt(terrain, t.x));
      g2.fillStyle = col; g2.fillRect(X(t.x) - 12, y - 10, 24, 10);
      g2.beginPath(); g2.arc(X(t.x), y - 10, 7, Math.PI, 0); g2.fill();
      g2.strokeStyle = '#fff'; g2.lineWidth = 1.5; g2.strokeRect(X(t.x) - 12, y - 10, 24, 10);
      g2.fillStyle = '#0008'; g2.fillRect(X(t.x) - 16, y - 28, 32, 5);
      g2.fillStyle = t.hp > 50 ? '#4cd08a' : t.hp > 25 ? '#ffc857' : '#ff6b6b'; g2.fillRect(X(t.x) - 16, y - 28, 32 * t.hp / 100, 5);
      g2.fillStyle = '#fff'; g2.font = '12px Rubik, sans-serif'; g2.textAlign = 'center'; g2.fillText(v.players[i].name + (t.locked && !dim ? ' ✔' : ''), X(t.x), y - 33);
    });
  }
  const terrainAt = (t, x) => { const i = Math.max(0, Math.min(t.length - 2, Math.floor(x))), f = x - i; return t[i] * (1 - f) + t[i + 1] * f; };

  function preview() {
    if (!data || !data.tanks[v.me.idx]?.alive || data.mine) return;
    const t = data.tanks[v.me.idx], rad = angle.value * Math.PI / 180, sp = power.value * V_PER_POWER;
    let vx = sp * Math.cos(rad), vy = sp * Math.sin(rad), x = t.x + 3 * Math.cos(rad), y = terrainAt(data.terrain, t.x) + 2 + 3 * Math.sin(rad);
    g2.fillStyle = '#fff'; 
    for (let k = 0; k < 60; k++) {
      vx += data.wind * DT; vy -= data.planet.g * DT; x += vx * DT; y += vy * DT;
      if (k % 6 === 0) { g2.globalAlpha = 1 - k / 70; g2.beginPath(); g2.arc(X(x), Y(y), 2.2, 0, 7); g2.fill(); }
    }
    g2.globalAlpha = 1;
    // חץ כיוון
    g2.strokeStyle = '#fff'; g2.lineWidth = 3; g2.beginPath(); g2.moveTo(X(t.x), Y(terrainAt(data.terrain, t.x)) - 12);
    g2.lineTo(X(t.x) + Math.cos(rad) * 26, Y(terrainAt(data.terrain, t.x)) - 12 - Math.sin(rad) * 26); g2.stroke();
  }

  function draw() {
    if (!data) return;
    drawWorld(data.terrain, data.tanks);
    preview();
  }

  // ───── הנפשת היריות ─────
  function playLast() {
    const L = data.last;
    shownRound = L.round;
    const longest = Math.max(1, ...L.shots.map(s => s.path.length / 2));
    const dur = Math.min(6, Math.max(2.2, longest * 0.06 / 3));
    anim = { L, t0: performance.now(), dur, rate: longest / dur };
    fire.disabled = true; status.textContent = 'היריות באוויר…';
    cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
  }
  function frame(now) {
    if (!anim) return;
    const el = (now - anim.t0) / 1000, L = anim.L;
    const pts = el * anim.rate;
    drawWorld(L.terrainBefore, data.tanks.map((t, i) => ({ ...t, hp: t.hp + (L.dmgTotal[i] || 0), alive: true, locked: false })), true);
    L.shots.forEach(s => {
      const col = v.players[s.idx].color, n = s.path.length / 2, k = Math.min(n - 1, Math.floor(pts));
      g2.strokeStyle = col; g2.lineWidth = 2.5; g2.beginPath();
      for (let i = 0; i <= k; i++) { const x = X(s.path[2 * i]), y = Y(s.path[2 * i + 1]); i ? g2.lineTo(x, y) : g2.moveTo(x, y); }
      g2.stroke();
      g2.fillStyle = '#fff'; g2.beginPath(); g2.arc(X(s.path[2 * k]), Y(s.path[2 * k + 1]), 4, 0, 7); g2.fill();
      if (k >= n - 1 && s.hit) {
        const age = Math.min(1, (pts - (n - 1)) / (anim.rate * 0.5));
        g2.fillStyle = `rgba(255,170,40,${1 - age * .6})`; g2.beginPath(); g2.arc(X(s.hit.x), Y(s.hit.y), 8 + age * 40, 0, 7); g2.fill();
      }
    });
    if (el < anim.dur + 0.8) raf = requestAnimationFrame(frame);
    else {
      floats = L.dmgTotal.map((d, i) => d ? { i, d, t: performance.now() } : null).filter(Boolean);
      anim = null; draw(); fire.disabled = !!data.mine || data.over || !data.tanks[v.me.idx].alive; paintTexts(); floatLoop();
    }
  }
  function floatLoop() {
    if (!floats.length || anim) return;
    const now = performance.now(); floats = floats.filter(f => now - f.t < 1800);
    draw();
    for (const f of floats) { const t = data.tanks[f.i]; g2.fillStyle = '#ff6b6b'; g2.font = 'bold 18px Rubik'; g2.textAlign = 'center'; g2.fillText('-' + f.d, X(t.x), Y(terrainAt(data.terrain, t.x)) - 44 - (now - f.t) / 25); }
    if (floats.length) requestAnimationFrame(floatLoop);
  }

  function paintTexts() {
    const t = data.tanks[v.me.idx];
    status.textContent = data.over ? 'המשחק נגמר' : !t.alive ? 'התותח שלך הושמד. צופים עד הסוף' : data.mine ? `🔒 נעלתם: ${data.mine.angle}° · ${data.mine.power}%. מחכים לשאר` : 'כוונו ונעלו את היריה';
    const left = data.deadlineAt ? secondsLeft(data.deadlineAt) : null;
    info.replaceChildren(
      h('span', { class: 'tag' }, `סיבוב ${data.round}/${data.maxRounds}`),
      h('span', { class: 'tag' }, `🪐 ${data.planet.name} · כבידה ${data.planet.g} מ׳/ש²`),
      h('span', { class: 'tag' }, `💨 רוח ${data.wind > 0 ? '→' : data.wind < 0 ? '←' : '·'} ${Math.abs(data.wind)}`),
      left != null && !data.over ? h('span', { class: 'tag', style: 'border-color:#ffc857' }, `⏱ ${left} שנ׳`) : h('span', { style: 'display:none' }));
    side.replaceChildren(h('h2', {}, 'לוח תוצאות'), scoreboard(v.players, data.tanks.map(t => [h('div', { class: 'bar' }, h('i', { style: `width:${t.hp}%` })), h('span', {}, t.alive ? t.hp : '✖'), h('span', { class: 'muted', title: 'נזק לאחרים' }, `⚔${t.dealt}`)]), v.me.idx),
      h('p', { class: 'muted', style: 'font-size:.85rem' }, 'כולם יורים יחד, והפיצוצים משנים את השטח. פגיעה ישירה מורידה עד 60. כוח 100 בכדור הארץ מגיע בערך 170 יחידות.'));
    logBox.replaceChildren(...v.log.slice().reverse().map(l => h('div', {}, l.text)));
  }

  setInterval(() => { if (data && !anim && data.deadlineAt && !data.over) paintTexts(); }, 1000);

  return {
    update(view) {
      v = view; data = view.data;
      const t = data.tanks[v.me.idx];
      if (!inited) { inited = true; shownRound = data.last ? data.last.round : 0; }
      else if (data.last && data.last.round > shownRound) playLast();
      if (!anim) { draw(); fire.disabled = !!data.mine || data.over || !t.alive; paintTexts(); }
      if (!data.mine && !anim) status.textContent = t.alive ? 'כוונו ונעלו את היריה' : status.textContent;
      sync();
    },
  };
}
