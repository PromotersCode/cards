// סוד הארבעה: צד הלקוח. הלוח בנוי מקלפים במיקום מוחלט, כך שכל החלקה מונפשת.
import { h, secondsLeft, playerDot } from './common.js';

const COLORS = { menorah: '#d89b00', magen: '#2f6fd0', luchot: '#5f6f86', shofar: '#a0612b', kos: '#9b2f5f' };
const TINT = { menorah: '#fff4d6', magen: '#e3edff', luchot: '#eef1f5', shofar: '#f8e9dc', kos: '#f9e3ec' };
const SVG = {
  menorah: `<path d="M30 54h4V22h-4z"/><path d="M18 58h28v-4H18z"/>
    <g fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"><path d="M14 22a18 18 0 0 0 36 0"/><path d="M20 22a12 12 0 0 0 24 0"/><path d="M26 22a6 6 0 0 0 12 0"/></g>
    <g><path d="M14 18c-2-3 0-6 0-8 2 2 3 5 0 8z"/><path d="M20 18c-2-3 0-6 0-8 2 2 3 5 0 8z"/><path d="M26 18c-2-3 0-6 0-8 2 2 3 5 0 8z"/><path d="M32 18c-2-3 0-6 0-8 2 2 3 5 0 8z"/><path d="M38 18c-2-3 0-6 0-8 2 2 3 5 0 8z"/><path d="M44 18c-2-3 0-6 0-8 2 2 3 5 0 8z"/><path d="M50 18c-2-3 0-6 0-8 2 2 3 5 0 8z"/></g>`,
  magen: `<g fill="none" stroke="currentColor" stroke-width="4.5" stroke-linejoin="round"><path d="M32 8 53 44H11z"/><path d="M32 56 11 20h42z"/></g>`,
  luchot: `<path d="M8 56V20a11 11 0 0 1 22 0v36z"/><path d="M34 56V20a11 11 0 0 1 22 0v36z"/>
    <g stroke="#fff" stroke-width="2.6" stroke-linecap="round" opacity=".9"><path d="M13 26h12M13 33h12M13 40h12M13 47h12M39 26h12M39 33h12M39 40h12M39 47h12"/></g>`,
  shofar: `<path d="M6 51C26 51 40 38 44 12l15 3C56 42 34 60 6 57z"/><ellipse cx="51.5" cy="13.5" rx="7.8" ry="3.6" transform="rotate(11 51.5 13.5)" fill="#fff" opacity=".45"/><path d="M14 52c10-1 19-5 25-12" stroke="#fff" stroke-width="2" fill="none" opacity=".35" stroke-linecap="round"/>`,
  kos: `<path d="M14 10h36c0 16-6 26-15 28v10h9v6H20v-6h9V38c-9-2-15-12-15-28z"/><path d="M19 16h26c-1 8-4 14-13 16-9-2-12-8-13-16z" fill="#fff" opacity=".35"/>`,
};
const icon = (id, cls = '') => `<svg viewBox="0 0 64 64" class="${cls}" style="color:${COLORS[id]}" fill="currentColor" aria-hidden="true">${SVG[id]}</svg>`;

const CSS = `
.sod-board { position: relative; width: 100%; max-width: 560px; aspect-ratio: 1; margin: 0 auto; background: #0b1729; border-radius: 18px; border: 2px solid var(--line); touch-action: manipulation; }
.sod-card { position: absolute; width: calc(100% / 6); height: calc(100% / 6); padding: 4px; transition: left .32s cubic-bezier(.3,1.3,.5,1), top .32s cubic-bezier(.3,1.3,.5,1); }
.sod-card > div { width: 100%; height: 100%; border-radius: 12px; display: grid; place-items: center; box-shadow: 0 3px 0 rgba(0,0,0,.35); position: relative; border: 3px solid transparent; }
.sod-card svg { width: 72%; height: 72%; }
.sod-card.can > div { cursor: pointer; border-color: #4fc3f7; animation: sodGlow 1.2s ease-in-out infinite; }
.sod-card.last > div { outline: 3px dashed #ffc857; outline-offset: -3px; }
.sod-card.win > div { border-color: #ffd54a; animation: sodWin .7s ease-in-out infinite alternate; }
.sod-hole { position: absolute; width: calc(100% / 6); height: calc(100% / 6); padding: 6px; transition: left .32s, top .32s; }
.sod-hole > div { width: 100%; height: 100%; border-radius: 12px; border: 2px dashed #2b4467; }
.sod-hole.used > div { display: grid; place-items: center; color: #4a688f; font-size: 1.4rem; opacity: .6; }
.sod-hole.choose { cursor: pointer; z-index: 2; } .sod-hole.choose > div { border-color: #ffc857; background: rgba(255,200,87,.2); }
.sod-card.pick > div { border-color: #ffc857; transform: scale(1.06); }
@keyframes sodGlow { 50% { box-shadow: 0 0 0 4px rgba(79,195,247,.35), 0 3px 0 rgba(0,0,0,.35); } }
@keyframes sodWin { to { transform: scale(1.08); box-shadow: 0 0 18px #ffd54a; } }
.sod-mini { width: 22px; height: 22px; vertical-align: middle; }
.sod-turn { font-size: 1.15rem; font-weight: 700; text-align: center; padding: 10px; border-radius: 14px; background: var(--panel2); margin-bottom: 10px; }
.sod-turn.mine { background: #1c4d36; border: 2px solid var(--ok); }
`;

// רצף הכי ארוך שעובר בתא i (שורה/עמודה) לפי הלוח הנוכחי
function runLen(d, i) {
  const n = d.n, sym = c => (d.board[c] < 0 ? -1 : d.cards[d.board[c]]), me = sym(i);
  if (me < 0) return 0; let best = 1;
  for (const [dr, dc] of [[0, 1], [1, 0]]) {
    let k = 1; const r = Math.floor(i / n), c = i % n;
    for (const s of [1, -1]) { let rr = r + dr * s, cc = c + dc * s; while (rr >= 0 && rr < n && cc >= 0 && cc < n && sym(rr * n + cc) === me) { k++; rr += dr * s; cc += dc * s; } }
    best = Math.max(best, k);
  }
  return best;
}

export default function mount(root, ctx) {
  if (!document.getElementById('sod-css')) document.head.append(h('style', { id: 'sod-css' }, CSS));
  let v = null, d = null, prevMoves = null, announced = false, pick = -1; // pick: קלף שצמוד לשני המקומות הריקים ומחכה לבחירה
  const cardEls = new Map();
  const board = h('div', { class: 'sod-board' }), holeEls = [];
  const turnBox = h('div', { class: 'sod-turn' }), info = h('div', { class: 'row', style: 'justify-content:center;margin:8px 0' });
  const side = h('div', { class: 'panel' }), rules = h('div', { class: 'panel', style: 'margin-top:10px' }), logBox = h('div', { class: 'log' });
  root.replaceChildren(h('div', { class: 'grid2' },
    h('div', {}, turnBox, board, info),
    h('div', {}, side, rules, h('div', { class: 'panel', style: 'margin-top:10px' }, h('h2', {}, 'יומן'), logBox))));

  const pos = (el, i) => { el.style.left = (i % d.n) * 100 / d.n + '%'; el.style.top = Math.floor(i / d.n) * 100 / d.n + '%'; };
  async function move(i) {
    if (!d || d.over || d.turn !== v.me.idx) return;
    const ks = d.legal.filter(([f]) => f === i).map(([, k]) => k);
    if (!ks.length) return;
    if (ks.length > 1) { pick = pick === i ? -1 : i; paintBoard(); paint(); return; }
    send(i, ks[0]);
  }
  async function send(from, hole) {
    pick = -1;
    try { await ctx.act({ type: 'move', from, hole }); } catch (e) { window.Reactions?.bad(board, e.message); }
  }

  function paintBoard() {
    const myTurn = !d.over && d.turn === v.me.idx;
    if (!myTurn || !d.legal.some(([f]) => f === pick)) pick = -1;
    d.holes.forEach((o, k) => {
      if (!holeEls[k]) { holeEls[k] = h('div', { class: 'sod-hole' }, h('div')); holeEls[k].addEventListener('click', () => { if (pick >= 0) send(pick, k); }); board.append(holeEls[k]); }
      pos(holeEls[k], o.at);
      holeEls[k].className = 'sod-hole' + (o.used ? ' used' : '') + (pick >= 0 ? ' choose' : '');
      holeEls[k].firstChild.textContent = o.used && !d.over ? '✓' : '';
    });
    d.board.forEach((cid, i) => {
      if (cid < 0) return;
      let el = cardEls.get(cid);
      const sid = d.symbols[d.cards[cid]].id;
      if (!el) {
        el = h('div', { class: 'sod-card' }, h('div', { style: `background:${TINT[sid]}`, html: icon(sid), title: d.symbols[d.cards[cid]].name }));
        el.addEventListener('click', () => move(Number(el.dataset.at)));
        cardEls.set(cid, el); board.append(el);
      }
      el.dataset.at = i; pos(el, i);
      el.classList.toggle('can', myTurn && d.legal.some(([f]) => f === i));
      el.classList.toggle('pick', i === pick);
      el.classList.toggle('last', d.last.includes(i) && !d.over);
      el.classList.toggle('win', d.winRun.includes(i));
    });
  }

  function paint() {
    const myTurn = !d.over && d.turn === v.me.idx, who = v.players[d.turn];
    const step = d.holes.length > 1 ? ` (קלף ${d.holes.length - d.left + 1} מתוך ${d.holes.length})` : '';
    turnBox.className = 'sod-turn' + (myTurn ? ' mine' : '');
    turnBox.textContent = d.over ? (d.winners.length === 1 ? `🏆 ${v.players[d.winners[0]].name} ניצח/ה!` : '🤝 תיקו! אף אחד לא השלים רצף')
      : myTurn ? (pick >= 0 ? '👇 הקלף צמוד לשני המקומות הריקים. לחצו על המקום שאליו הוא יעבור' : `👆 התור שלך${step}: ${d.left < d.holes.length ? 'עכשיו קלף אל המקום הריק השני' : 'מזיזים קלף מסומן אל מקום ריק'}`) : `התור של ${who?.name || ''}${step}…`;
    info.replaceChildren(
      d.over ? '' : h('span', { class: 'tag', style: 'border-color:#ffc857' }, `⏱ ${secondsLeft(d.deadlineAt)} שנ׳`),
      h('span', { class: 'tag' }, `מהלך ${d.moves}/${d.limit}`));
    side.replaceChildren(h('h2', {}, 'שחקנים'),
      ...v.players.map((p, i) => h('div', { class: 'pl' + (i === v.me.idx ? ' me' : '') }, playerDot(p), h('b', {}, p.name),
        !d.over && i === d.turn ? h('span', { class: 'tag' }, '⬅ בתור') : '',
        d.over && d.winners.length === 1 && d.winners[0] === i ? '🏆' : '')));
    rules.replaceChildren(h('h2', {}, 'איך מנצחים'),
      h('p', { class: 'muted', style: 'font-size:.88rem;margin:0' },
        `על הלוח שני מקומות ריקים. בכל תור מזיזים קלף אחד אל כל אחד מהם, בסדר שתבחרו: רק קלף שצמוד למקום הריק (למעלה, למטה או לצדדים). ` +
        `מי שבמהלך שלו נוצר רצף של 4 קלפים זהים, מכל סמל שהוא, בשורה או בעמודה, מנצח. ` +
        `לפני שמסיימים כדאי לבדוק מה היריב יכול לעשות בשני המקומות הריקים. ` +
        `אסור להחזיר מיד קלף למקום שממנו הוא הגיע. אם נגמרים ${d.limit} המהלכים בלי רצף, זה תיקו.`));
    logBox.replaceChildren(...v.log.slice().reverse().map(l => h('div', {}, l.text)));
  }

  function react() {
    const R = window.Reactions;
    if (R && prevMoves !== null) {
      if (d.over && !announced) {
        const w = d.winners.length === 1 ? d.winners[0] : null;
        if (w === v.me.idx) R.win?.('רצף של 4! ניצחתם 🏆');
        else if (w != null) R.bad(board, `${v.players[w].name} השלים/ה רצף`);
        else R.good(board, 'תיקו! אף אחד לא נתן לשני לנצח 🤝');
      } else if (!d.over && d.moves !== prevMoves && d.lastBy === v.me.idx && d.last.length && runLen(d, d.last[d.last.length - 1]) === 3) {
        R.good(board, 'רצף של 3! עכשיו צריך רק עוד אחד');
      }
    }
    if (d.over) announced = true;
    prevMoves = d.moves;
  }

  setInterval(() => { if (d && !d.over) info.firstChild && (info.firstChild.textContent = `⏱ ${secondsLeft(d.deadlineAt)} שנ׳`); }, 1000);
  return { update(view) { v = view; d = view.data; paintBoard(); paint(); react(); } };
}
