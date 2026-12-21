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
.sod-card.mine > div::after { content: '★'; position: absolute; top: 1px; inset-inline-start: 4px; font-size: .7rem; color: #e0a100; }
.sod-hole { position: absolute; width: calc(100% / 6); height: calc(100% / 6); padding: 6px; transition: left .32s, top .32s; }
.sod-hole > div { width: 100%; height: 100%; border-radius: 12px; border: 2px dashed #2b4467; }
@keyframes sodGlow { 50% { box-shadow: 0 0 0 4px rgba(79,195,247,.35), 0 3px 0 rgba(0,0,0,.35); } }
@keyframes sodWin { to { transform: scale(1.08); box-shadow: 0 0 18px #ffd54a; } }
.sod-secret { display: flex; align-items: center; gap: 12px; }
.sod-secret .big { width: 64px; height: 64px; border-radius: 14px; display: grid; place-items: center; flex: none; }
.sod-secret .big svg { width: 76%; height: 76%; }
.sod-secret.hid .big { filter: blur(9px); }
.sod-mini { width: 22px; height: 22px; vertical-align: middle; }
.sod-turn { font-size: 1.15rem; font-weight: 700; text-align: center; padding: 10px; border-radius: 14px; background: var(--panel2); margin-bottom: 10px; }
.sod-turn.mine { background: #1c4d36; border: 2px solid var(--ok); }
.sod-pips { display: flex; gap: 4px; } .sod-pips i { width: 16px; height: 16px; border-radius: 4px; background: #0e1a2c; border: 1px solid var(--line); } .sod-pips i.on { background: var(--ok); }
`;

export default function mount(root, ctx) {
  if (!document.getElementById('sod-css')) document.head.append(h('style', { id: 'sod-css' }, CSS));
  let v = null, d = null, prevLongest = null, prevMoves = null, announced = false, hide = false;
  const cardEls = new Map();
  const board = h('div', { class: 'sod-board' }), hole = h('div', { class: 'sod-hole' }, h('div'));
  board.append(hole);
  const turnBox = h('div', { class: 'sod-turn' }), info = h('div', { class: 'row', style: 'justify-content:center;margin:8px 0' });
  const secret = h('div', { class: 'panel' }), side = h('div', { class: 'panel', style: 'margin-top:10px' }), logBox = h('div', { class: 'log' });
  root.replaceChildren(h('div', { class: 'grid2' },
    h('div', {}, turnBox, board, info),
    h('div', {}, secret, side, h('div', { class: 'panel', style: 'margin-top:10px' }, h('h2', {}, 'יומן'), logBox))));

  const pos = (el, i) => { el.style.left = (i % d.n) * 100 / d.n + '%'; el.style.top = Math.floor(i / d.n) * 100 / d.n + '%'; };
  async function move(i) {
    if (!d || d.over || d.turn !== v.me.idx || !d.legal.includes(i)) return;
    try { await ctx.act({ type: 'move', from: i }); } catch (e) { window.Reactions?.bad(board, e.message); }
  }

  function paintBoard() {
    const myId = d.mySym != null ? d.symbols[d.mySym].id : null, myTurn = !d.over && d.turn === v.me.idx;
    d.board.forEach((cid, i) => {
      if (cid < 0) { pos(hole, i); return; }
      let el = cardEls.get(cid);
      const sid = d.symbols[d.cards[cid]].id;
      if (!el) {
        el = h('div', { class: 'sod-card' }, h('div', { style: `background:${TINT[sid]}`, html: icon(sid), title: d.symbols[d.cards[cid]].name }));
        el.addEventListener('click', () => move(Number(el.dataset.at)));
        cardEls.set(cid, el); board.append(el);
      }
      el.dataset.at = i; pos(el, i);
      el.classList.toggle('can', myTurn && d.legal.includes(i));
      el.classList.toggle('last', i === d.lastTo && !d.over);
      el.classList.toggle('win', d.winRun.includes(i));
      el.classList.toggle('mine', !hide && sid === myId);
    });
  }

  function paint() {
    const myTurn = !d.over && d.turn === v.me.idx, who = v.players[d.turn];
    turnBox.className = 'sod-turn' + (myTurn ? ' mine' : '');
    turnBox.textContent = d.over ? (d.winners.length === 1 ? `🏆 ${v.players[d.winners[0]].name} ניצח/ה!` : `🤝 תיקו: ${d.winners.map(i => v.players[i].name).join(' ו')}`) : myTurn ? '👆 התור שלך: מחליקים קלף מסומן אל המקום הריק' : `התור של ${who?.name || ''}…`;
    info.replaceChildren(
      d.over ? '' : h('span', { class: 'tag', style: 'border-color:#ffc857' }, `⏱ ${secondsLeft(d.deadlineAt)} שנ׳`),
      h('span', { class: 'tag' }, `מהלך ${d.moves}/${d.limit}`),
      d.decoys.length ? h('span', { class: 'tag', html: 'בלי בעלים: ' + d.decoys.map(k => icon(d.symbols[k].id, 'sod-mini')).join('') }) : '');

    if (d.mySym != null) {
      const s = d.symbols[d.mySym];
      secret.replaceChildren(h('h2', {}, '🤫 הסמל הסודי שלך'),
        h('div', { class: 'sod-secret' + (hide ? ' hid' : '') }, h('div', { class: 'big', style: `background:${TINT[s.id]}`, html: icon(s.id) }),
          h('div', {}, h('b', { style: 'font-size:1.2rem' }, hide ? '••••' : s.name),
            h('div', { class: 'muted', style: 'font-size:.85rem' }, 'הרצף הכי ארוך שלך עכשיו:'),
            h('div', { class: 'sod-pips' }, [...Array(d.run)].map((_, k) => h('i', { class: k < d.myLongest ? 'on' : '' }))))),
        h('button', { class: 'sec', style: 'margin-top:8px', onclick: () => { hide = !hide; paint(); paintBoard(); } }, hide ? '👁 להציג' : '🙈 להסתיר (אם מישהו מציץ)'));
    } else secret.replaceChildren(h('p', { class: 'muted' }, 'אתם צופים במשחק'));

    side.replaceChildren(h('h2', {}, 'שחקנים'),
      ...v.players.map((p, i) => h('div', { class: 'pl' + (i === v.me.idx ? ' me' : '') }, playerDot(p), h('b', {}, p.name),
        !d.over && i === d.turn ? h('span', { class: 'tag' }, '⬅ בתור') : '',
        d.syms ? h('span', { html: icon(d.symbols[d.syms[i]].id, 'sod-mini') + ' ' + d.symbols[d.syms[i]].name, style: 'margin-inline-start:auto' }) : '',
        d.over && d.winners.includes(i) ? '🏆' : '')),
      h('p', { class: 'muted', style: 'font-size:.85rem;margin-top:10px' },
        `לכל שחקן סמל סודי אחד מתוך חמישה. בתור ${d.mode === 'line' ? 'בוחרים קלף באותה שורה או עמודה של המקום הריק, וכל הקלפים שביניהם מחליקים יחד' : 'מחליקים קלף שצמוד למקום הריק (למעלה, למטה או לצדדים)'}. מי שהסמל שלו יוצר ראשון רצף של 4 בשורה או בעמודה מנצח, גם אם מישהו אחר הזיז את הקלף. אסור להחזיר את הקלף שהוזז בתור הקודם. אם נגמרים ${d.limit} המהלכים, מנצח מי שהרצף שלו הכי ארוך. נסו לנחש את הסמלים של האחרים ולא לעזור להם!`));
    logBox.replaceChildren(...v.log.slice().reverse().map(l => h('div', {}, l.text)));
  }

  function react() {
    const R = window.Reactions; if (!R) { prevLongest = d.myLongest; prevMoves = d.moves; return; }
    if (d.over && !announced && prevMoves !== null) {
      announced = true;
      const others = d.winners.filter(i => i !== v.me.idx).map(i => v.players[i].name).join(' ו');
      if (d.winners.includes(v.me.idx) && d.winners.length > 1) R.good(board, 'תיקו! חולקים את הניצחון 🤝');
      else if (d.winners.includes(v.me.idx)) R.win?.('ניצחתם! הסוד נשמר עד הסוף 🏆');
      else if (d.winRun.length && d.lastBy === v.me.idx) R.bad(board, `אוי! השלמתם רצף ל${others}`);
      else R.bad(board, `${others} ניצח/ה הפעם`);
    } else if (prevMoves !== null && d.moves !== prevMoves && d.lastBy === v.me.idx && d.myLongest > prevLongest && d.myLongest >= 3) {
      R.good(board, `רצף של ${d.myLongest}! עוד ${d.run - d.myLongest} ואתם שם`);
    }
    if (d.over) announced = true;
    prevLongest = d.myLongest; prevMoves = d.moves;
  }

  setInterval(() => { if (d && !d.over) info.firstChild && (info.firstChild.textContent = `⏱ ${secondsLeft(d.deadlineAt)} שנ׳`); }, 1000);
  return { update(view) { v = view; d = view.data; paintBoard(); paint(); react(); } };
}
