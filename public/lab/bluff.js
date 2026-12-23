// שקר אחד: צד הלקוח. השקרן רואה את הדמות שלו ואת מחיר כל תשובה, והיריבים רואים את התשובות ואת לוח הדמויות.
import { h, secondsLeft } from './common.js';

const CSS = `
.bl-tags { margin-bottom: 8px; }
.bl-say { font-weight: 700; font-size: 1.05rem; margin: 0 0 8px; }
.bl-scores { display: flex; flex-wrap: wrap; gap: 6px; margin: 8px 0; }
.bl-scores .pl { margin: 0; padding: 4px 10px; font-size: .92rem; }
.bl-qs { display: grid; gap: 5px; margin: 6px 0 0; }
.bl-q { display: flex; align-items: center; gap: 8px; width: 100%; text-align: start; padding: 7px 10px; border-radius: 10px; background: var(--panel2); color: var(--ink); border: 2px solid transparent; font-weight: 500; min-height: 40px; }
.bl-q span:nth-child(2) { flex: 1; }
.bl-q b { flex: none; } .bl-q b.y { color: var(--ok); } .bl-q b.n { color: var(--bad); }
.bl-q.sel, .bl-q.lie { border-color: var(--bad); background: #4a2230; }
.bl-board { display: grid; grid-template-columns: repeat(6, 1fr); gap: 5px; }
@media (max-width: 520px) { .bl-board { grid-template-columns: repeat(4, 1fr); } }
.bl-p { display: grid; justify-items: center; gap: 0; padding: 5px 2px; border-radius: 10px; background: var(--panel2); color: var(--ink); border: 2px solid transparent; font-weight: 600; font-size: .9rem; min-width: 0; min-height: 0; position: relative; }
.bl-p i { font-style: normal; font-size: 1.4rem; line-height: 1.25; }
.bl-p small { font-size: .7rem; color: var(--soft); min-height: 1.2em; }
.bl-p.fit { border-color: var(--ok); } .bl-p.one { border-color: var(--warn); }
.bl-p.out { opacity: .32; }
.bl-p.sel { background: var(--accent); color: #05243a; } .bl-p.sel small { color: #05243a; }
.bl-p.mark::after { content: '✕'; position: absolute; inset: 0; display: grid; place-items: center; font-size: 2.6rem; color: var(--bad); }
.bl-hand { display: grid; gap: 7px; }
.bl-hand button { justify-content: flex-start; text-align: start; }
.bl-two { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.bl-two button { flex-direction: column; justify-content: center; gap: 0; text-align: center; }
.bl-two small { font-weight: 500; }
.bl-secret { border-color: var(--warn); margin-bottom: 10px; }
.bl-act { margin-bottom: 10px; }
.row-btns { display: flex; flex-wrap: wrap; gap: 8px; }
.bl-act.stick { position: sticky; top: 6px; z-index: 5; box-shadow: 0 8px 20px #0009; }
.bl-act button.big { width: 100%; justify-content: center; margin-top: 8px; }
.bl-wrap { display: grid; gap: 10px; grid-template-columns: minmax(0, 1fr); }
.bl-res td, .bl-res th { padding: 5px 6px; text-align: start; border-bottom: 1px solid var(--line); vertical-align: top; }
.bl-res { width: 100%; border-collapse: collapse; }
.bl-res tr.lie td { background: #4a2230; }
`;
const signed = n => (n > 0 ? `+${n}` : String(n));
const pt = n => h('b', { dir: 'ltr' }, signed(n));
const yn = a => (a ? 'כן' : 'לא');

export default function mount(root, ctx) {
  if (!document.getElementById('bl-css')) document.head.append(h('style', { id: 'bl-css' }, CSS));
  let v = null, d = null, guess = null, call = null, marks = new Set(), markMode = false, key = '', roundKey = 0, painted = -1, sending = false;
  const clock = h('span', { class: 'tag' });
  const wrap = h('div', { class: 'bl-wrap' });
  root.replaceChildren(wrap);
  const timer = setInterval(() => { if (!root.isConnected) return clearInterval(timer); tickClock(); }, 500);
  const tickClock = () => { if (d) { const s = secondsLeft(d.deadlineAt); clock.textContent = `⏱ ${s} שנ׳`; clock.style.color = s <= 10 ? 'var(--bad)' : ''; } };
  const act = async a => {
    if (sending) return;
    sending = true;
    try { await ctx.act(a); } catch (e) { ctx.flash(e.message); } finally { sending = false; }
  };
  const nm = i => d.names[i];
  const person = p => `${d.people[p].icon} ${d.people[p].name}`;
  const me = () => v.me.idx;
  const canReact = () => d.phase === 'react' && me() !== d.liar && !d.done[me()] && !d.moved[me()];

  function headline() {
    const mine = me(), liar = mine === d.liar;
    if (d.phase === 'secret') return liar ? '🤥 אתם השקרנים! בחרו דמות בסתר:' : `${nm(d.liar)} בוחר/ת דמות בסתר…`;
    if (d.phase === 'ask') return d.asker === mine ? '🔎 תורכם לשאול. בחרו שאלה:' : `${nm(d.asker)} בוחר/ת שאלה…`;
    if (d.phase === 'answer') return liar ? `${nm(d.asker)} שואל/ת: ${d.question}` : `נשאלה השאלה: ${d.question} ממתינים לתשובה של ${nm(d.liar)}…`;
    if (d.phase === 'react') {
      if (liar) return 'היריבים חושבים…';
      if (d.done[mine]) return '✅ זיהיתם את הדמות! ממתינים לשאר.';
      return d.moved[mine] ? 'הבחירה נשמרה. ממתינים לשאר…' : 'מה עכשיו? אפשר לנחש, לסמן שקר, או לחכות.';
    }
    return '';
  }

  function secretBox() {
    const s = d.secret;
    if (!s || s.target == null) return null;
    return h('div', { class: 'panel bl-secret' }, h('b', {}, `🤫 הדמות שלכם: ${person(s.target)}`),
      h('div', { class: 'muted' }, s.lied ? `כבר שיקרתם, בתשובה ${s.lieAt + 1}. מעכשיו רק אמת.` : 'עוד לא שיקרתם. מותר פעם אחת בסיבוב.'));
  }

  function actions() {
    const mine = me(), s = d.secret;
    if (d.phase === 'secret' && s) return h('div', { class: 'bl-board', style: 'grid-template-columns:repeat(4,1fr)' }, s.offer.map(p => h('button', { class: 'bl-p', onclick: () => act({ type: 'choose', p }) }, h('i', {}, d.people[p].icon), d.people[p].name)));
    if (d.phase === 'ask' && d.asker === mine) return h('div', { class: 'bl-hand' }, d.hand.map(x => h('button', { class: 'sec', onclick: () => act({ type: 'ask', q: x.q }) }, x.text)));
    if (d.phase === 'answer' && s) {
      const btn = (lie, i) => h('button', { class: lie ? 'danger' : '', disabled: lie && s.lied, onclick: () => act({ type: 'answer', lie }) },
        h('span', {}, `${lie ? '🤥 לשקר' : '😇 אמת'}: ${yn(lie ? !s.truth : s.truth)}`), h('small', {}, lie && s.lied ? 'כבר שיקרתם' : `${s.after[i].clean} דמויות יתאימו לגמרי`));
      return h('div', {}, h('div', { class: 'bl-two' }, btn(false, 0), btn(true, 1)), h('p', { class: 'muted', style: 'margin:8px 0 0' }, 'אם הזמן ייגמר, תישלח התשובה האמיתית.'));
    }
    if (canReact()) {
      const parts = [guess != null ? `ניחוש: ${d.people[guess].name}` : null, call != null ? `שקר בתשובה ${call + 1}` : null].filter(Boolean);
      const first = !d.done.some(Boolean);
      return h('div', {},
        h('div', { class: 'muted' }, `לחצו על דמות כדי לנחש (${first ? d.pts.first : d.pts.later} נקודות)${d.caught ? '' : `, ועל תשובה כדי לסמן אותה כשקר (${d.pts.lie} נקודות)`}. כל טעות: 2 נקודות פחות.`),
        h('button', { class: 'big' + (parts.length ? '' : ' sec'), onclick: () => act({ type: 'react', at: d.asked.length, guess, call }) }, parts.length ? `שליחה: ${parts.join(' + ')}` : 'לחכות לשאלה הבאה'));
    }
    return null;
  }

  function answers() {
    if (!d.asked.length) return null;
    const open = canReact() && !d.caught, lieAt = d.summary ? d.summary.lieAt : d.secret ? d.secret.lieAt : null;
    return h('div', { class: 'panel' }, h('h2', {}, `התשובות (${d.asked.length} מתוך ${d.maxQ})`), h('div', { class: 'bl-qs' }, d.asked.map((x, i) =>
      h(open ? 'button' : 'div', { class: 'bl-q' + (open && call === i ? ' sel' : lieAt === i ? ' lie' : ''), 'aria-pressed': open ? String(call === i) : null, onclick: open ? () => { call = call === i ? null : i; paint(); } : null },
        h('span', { class: 'muted' }, `${i + 1}.`), h('span', {}, x.text), h('b', { class: x.a ? 'y' : 'n' }, (x.a ? '✓ ' : '✗ ') + yn(x.a))))));
  }

  function board() {
    if (d.phase === 'secret') return null;
    const open = canReact(), wrong = new Set(d.mine.filter(x => x.guess != null && !x.ok).map(x => x.guess));
    const canMark = !d.help && me() !== d.liar;
    return h('div', { class: 'panel' }, h('div', { class: 'row', style: 'justify-content:space-between;margin-bottom:6px' }, h('h2', { style: 'margin:0' }, 'הדמויות'),
      canMark ? h('button', { class: 'sec', 'aria-pressed': String(markMode), onclick: () => { markMode = !markMode; paint(); } }, markMode ? '✕ מוחקים דמויות (לסיום)' : '✏️ מחיקת דמויות') : null),
    d.misses && d.asked.length ? h('p', { class: 'muted', style: 'margin:0 0 6px' }, 'ירוק: מתאימה לכל התשובות. צהוב: מתאימה רק אם היה שקר אחד. חיוור: לא אפשרית.') : null,
    h('div', { class: 'bl-board' }, d.people.map((p, i) => {
      const n = d.misses ? d.misses[i] : null, showN = n != null && d.asked.length;
      const cls = ['bl-p', guess === i && open ? 'sel' : '', showN ? (n === 0 ? 'fit' : n === 1 ? 'one' : 'out') : '', marks.has(i) || wrong.has(i) ? 'mark' : ''].join(' ');
      const click = markMode && canMark ? () => { marks.has(i) ? marks.delete(i) : marks.add(i); paint(); } : open ? () => { guess = guess === i ? null : i; paint(); } : null;
      return h(click ? 'button' : 'div', { class: cls, onclick: click, 'aria-pressed': click ? String(markMode ? marks.has(i) : guess === i) : null }, h('i', { 'aria-hidden': 'true' }, p.icon), p.name, d.misses ? h('small', {}, showN ? (n === 0 ? 'מתאימה' : n === 1 ? 'אם שיקרו' : '') : '') : null);
    })));
  }

  // מה שגיליתם בסיבוב הזה. רק אתם רואים
  function myNotes() {
    if (!d.mine.length || d.summary) return null;
    return h('div', { class: 'panel' }, h('h2', {}, 'רק אתם יודעים'), d.mine.map(x => h('div', {}, x.guess != null ? `${person(x.guess)}: ${x.ok ? 'נכון! ' : 'לא נכון '}` : `תשובה ${x.call + 1}: ${x.ok ? 'באמת שקר! ' : 'דווקא אמת '}`, pt(x.pts))));
  }

  function summary() {
    const s = d.summary, mine = me();
    const story = i => (i === d.liar ? `שרד/ה ${s.survived} שאלות` : [
      s.foundAt[i] != null ? `זיהה/תה אחרי שאלה ${s.foundAt[i]}` : 'לא זיהה/תה',
      s.mine[i].some(x => x.call != null && x.ok) ? 'תפס/ה את השקר' : null,
      s.mine[i].filter(x => !x.ok).length ? `טעויות: ${s.mine[i].filter(x => !x.ok).length}` : null].filter(Boolean).join(', '));
    return h('div', { class: 'panel' },
      h('h2', {}, `${nm(d.liar)} בחר/ה ב: ${person(s.target)}`),
      h('p', { style: 'margin:0 0 8px' }, s.lieAt == null ? '😇 לא היה שקר בסיבוב הזה.' : `🤥 השקר היה בתשובה ${s.lieAt + 1}: ״${d.asked[s.lieAt].text}״ התשובה הנכונה היא ${yn(s.truth[s.lieAt])}.`),
      h('table', { class: 'bl-res' }, h('tbody', {}, d.names.map((n, i) => h('tr', {}, h('td', {}, h('b', {}, n)), h('td', {}, story(i)), h('td', {}, pt(s.delta[i])))))),
      h('details', { style: 'margin-top:8px' }, h('summary', {}, 'המקורות לתשובות'), h('table', { class: 'bl-res' }, h('tbody', {}, d.asked.map((x, i) => h('tr', { class: i === s.lieAt ? 'lie' : '' }, h('td', {}, x.text), h('td', {}, `האמת: ${yn(s.truth[i])}`), h('td', { class: 'muted' }, s.src[i])))))),
      d.over ? null : h('button', { style: 'margin-top:10px', disabled: d.ready[mine], onclick: () => act({ type: 'next' }) }, d.ready[mine] ? `ממתינים לשאר (${d.ready.filter(Boolean).length} מתוך ${d.names.length})` : 'לסיבוב הבא'),
      d.over && window.ShareResult ? shareBox() : null);
  }
  function shareBox() {
    const box = h('div', { style: 'margin-top:10px', html: window.ShareResult.buttons() });
    window.ShareResult.wire(box, window.ShareResult.text({ game: 'שקר אחד', icon: '🤥', players: d.names.map((name, i) => ({ name, score: d.score[i], me: i === me() })), url: `${location.origin}/lab.html?g=bluff` }));
    return box;
  }

  function paint() {
    const waiting = d.phase === 'react';
    const scores = h('div', { class: 'bl-scores' }, v.players.map((p, i) => h('div', { class: 'pl' + (i === me() ? ' me' : '') }, h('span', { class: 'dot', style: `background:${p.color}` }), h('b', {}, p.name),
      String(d.score[i]), i === d.liar ? ' 🤥' : d.done[i] ? ' ✅' : waiting && d.moved[i] ? ' ✔' : '')));
    const box = d.phase === 'show' ? summary() : h('div', { class: 'panel bl-act' + (canReact() ? ' stick' : '') }, h('p', { class: 'bl-say', 'aria-live': 'polite' }, headline()), actions());
    wrap.replaceChildren(...[
      h('div', {}, h('div', { class: 'row bl-tags' }, h('span', { class: 'tag' }, `סיבוב ${d.round} מתוך ${d.rounds}`), d.over ? null : clock), scores),
      secretBox(), box, answers(), myNotes(), board(),
      d.round === 1 && d.phase === 'secret' ? rules() : null].filter(Boolean));
    tickClock();
  }
  const rules = () => h('div', { class: 'panel' }, h('h2', {}, 'איך משחקים'),
    h('p', {}, 'השקרן בוחר דמות בסתר. היריבים שואלים בתורות, והוא עונה כן או לא. מותר לו לשקר פעם אחת בלבד.'),
    h('p', {}, 'אחרי כל תשובה כל היריבים בוחרים יחד: לנחש, לסמן שקר או לחכות. עד סוף הסיבוב רק אתם יודעים אם צדקתם.'),
    h('p', { style: 'margin:0' }, `זיהוי ראשון: ${d.pts.first} נקודות. זיהוי מאוחר יותר: ${d.pts.later}. סימון השקר: ${d.pts.lie}. טעות: 2 פחות. השקרן מקבל נקודה על כל שאלה עד הזיהוי הראשון.`));

  return {
    update(view) {
      v = view; d = view.data;
      if (roundKey !== d.round) { roundKey = d.round; marks = new Set(); markMode = false; }
      const k = `${d.round}:${d.phase}:${d.asked.length}`;
      if (k !== key) { key = k; guess = null; call = null; }
      // השרת עונה גם כשלא השתנה דבר. מציירים מחדש רק גרסה חדשה, כדי לא להפריע ללחיצות
      if (painted === v.version) return;
      painted = v.version;
      paint();
    },
  };
}
