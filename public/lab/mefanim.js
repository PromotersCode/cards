// בעגלה: צד הלקוח. חושפים את כל הקלפים, ואז מורידים מהעגלה שלב אחר שלב.
import { h, secondsLeft } from './common.js';
import * as gdolim from './mefanim-art.js';
import * as time from './mefanim-time.js';
import * as builders from './mefanim-builders.js';

// ערכות הדמויות. f אצל דמות: המשא בלשון נקבה, many: בלשון רבים
const SETS = {
  gdolim: { people: gdolim.GREATS, scene: gdolim.scene, city: gdolim.city, holds: 'העגלה נושאת עד ', on: 'על העגלה', who: 'מי יעלה על העגלה?', stuck: 'תקענו!', go: 'נוסעים!', all: 'כולם נסעו', out: ['יורד', 'יורדת', 'יורדים'], allOut: 'כולם ירדו!', left: 'שירד', put: 'מעלים', moves: 'שהעגלה זזה', stop: 'תחנה', stops: 'תחנות', next: 'לתחנה הבאה', icon: '🛞', note: 'המספר הוא משקל המשא בלבד, ולא דירוג של גדולי ישראל.' },
  builders: { people: builders.PEOPLE, scene: builders.scene, city: builders.city, holds: 'הרכבת נושאת עד ', on: 'על הרכבת', who: 'מי יעלה על הרכבת?', stuck: 'הרכבת נתקעה!', go: 'נוסעים!', all: 'כולם נסעו', out: ['יורד', 'יורדת', 'יורדים'], allOut: 'כולם ירדו!', left: 'שירד', put: 'מעלים', moves: 'שהרכבת זזה', stop: 'תחנה', stops: 'תחנות', next: 'לתחנה הבאה', icon: '🚂', note: 'המספר הוא משקל המשא בלבד, ולא דירוג של האנשים.' },
  time: { people: time.PEOPLE, scene: time.scene, city: time.city, holds: 'המעלית נושאת עד ', on: 'במעלית', who: 'מי ייכנס למעלית?', stuck: 'ביפ! עומס יתר!', go: 'עולים!', all: 'כולם עלו', out: ['יוצא', 'יוצאת', 'יוצאים'], allOut: 'כולם יצאו!', left: 'שיצא', put: 'מכניסים', moves: 'שהמעלית עולה', stop: 'קומה', stops: 'קומות', next: 'לקומה הבאה', icon: '🛗', note: 'המספר הוא משקל המשא בלבד. הדמויות מצוירות מהדמיון.' },
};

const CSS = `
.mf { display: grid; gap: 10px; }
.mf-st { padding: 0; overflow: hidden; display: grid; grid-template-columns: minmax(110px, 38%) 1fr; align-items: center; }
.mf-st svg { display: block; width: 100%; height: 100%; min-height: 84px; }
.mf-st > div:last-child { padding: 8px 14px; } .mf-st b { font: 700 1.9rem/1.1 Fredoka, Rubik, sans-serif; color: var(--warn); }
.mf-hard { background: #8f2d27; border-color: #8f2d27; color: #fff; font-weight: 600; }
.mf-seats { display: grid; grid-template-columns: repeat(auto-fit, minmax(96px, 1fr)); gap: 8px; }
.mf-seat { padding: 8px 6px; text-align: center; overflow-wrap: anywhere; display: grid; gap: 4px; justify-items: center; align-content: start; }
.mf-slot { width: 88px; aspect-ratio: 63 / 88; }
.mf-card { width: 100%; aspect-ratio: 63 / 88; display: flex; flex-direction: column; border-radius: 9px; background: var(--c); padding: 4px; position: relative; color: #2b2118; min-height: 0; transition: transform .45s, opacity .45s, filter .45s; }
.mf-card .win { flex: 1; min-height: 0; width: 100%; border-radius: 40px 40px 3px 3px; overflow: hidden; border: 1.5px solid #f7ecd2; }
.mf-card svg { width: 100%; height: 100%; display: block; }
.mf-card .n { position: absolute; top: 1px; font: 700 1.25rem/1 Fredoka, Rubik, sans-serif; color: #fff; text-shadow: 0 1px 2px #0008; inset-inline-start: 5px; } .mf-card .n + .n { inset-inline: auto 5px; }
.mf-card .nm { width: 100%; background: #f7ecd2; border-radius: 3px; margin-top: 3px; font: 600 .7rem/1.15 Rubik, sans-serif; min-height: 2.35em; display: grid; place-items: center; text-align: center; }
.mf-card.out { transform: translateY(12px) rotate(-7deg) scale(.88); opacity: .5; filter: grayscale(.7); }
.mf-card.take { outline: 4px solid var(--warn); }
.mf-back { width: 100%; aspect-ratio: 63 / 88; border-radius: 9px; background: #3a2a1c; border: 2px solid #e9c46a; color: #e9c46a; display: grid; place-items: center; font-weight: 700; font-size: .95rem; }
.mf-back.empty { background: none; border: 2px dashed var(--line); color: var(--soft); font-weight: 400; }
.mf-say { font-size: 1.1rem; font-weight: 600; min-height: 3.2em; margin: 0; }
.mf-left { font-size: .8rem; }
.mf-hand { display: grid; grid-template-columns: repeat(auto-fill, minmax(78px, 1fr)); gap: 8px; max-width: 760px; }
.mf-hand .mf-card { border: 0; } .mf-hand .mf-card.sel { outline: 4px solid var(--warn); transform: translateY(-4px); }
.mf-go { position: sticky; bottom: 8px; z-index: 5; justify-content: center; width: 100%; max-width: 760px; }
@media (max-width: 480px) { .mf-seats { grid-template-columns: repeat(3, 1fr); } .mf-slot { width: 74px; } .mf-hand { grid-template-columns: repeat(4, 1fr); } }
@media (prefers-reduced-motion: reduce) { .mf-card { transition: none; } }
`;
const GUEST = '#7d8590', SEATS = ['#d9534f', '#2f7dc1', '#2f9e55', '#e0a100', '#8a4fc7', '#e0699a'], calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

export default function mount(root, ctx) {
  if (!document.getElementById('mf-css')) document.head.append(h('style', { id: 'mf-css' }, CSS));
  let v = null, d = null, painted = null, key = '', sel = null, sending = false, step = 0, anim = null;
  const wrap = h('div', { class: 'mf' }), clock = h('span', { class: 'tag' });
  root.replaceChildren(wrap);
  const me = () => v.me.idx, color = i => v.players[i]?.color || (d.guest ? GUEST : SEATS[i]), T = () => SETS[d.set] || SETS.gdolim, great = n => T().people[n - 1];
  const nm = i => (i === me() ? 'אתם' : d.names[i]);
  async function act(a) {
    if (sending) return;
    sending = true; paint();
    try { await ctx.act({ ...a, round: d.round }); } catch (e) { ctx.flash(e.message); }
    sending = false; paint();
  }
  const showClock = () => { clock.textContent = `⏱ ${secondsLeft(d.deadlineAt)} שנ׳`; };
  const timer = setInterval(() => { if (!root.isConnected) { clearInterval(timer); clearInterval(anim); } else if (d?.deadlineAt && !d.over) showClock(); }, 500);

  const card = (n, c, cls = '', tag = 'div', props = {}) => h(tag, { class: 'mf-card ' + cls, style: `--c:${c}`, ...props },
    h('div', { class: 'win', html: T().scene(n) }), h('span', { class: 'n' }, String(n)), h('span', { class: 'n', 'aria-hidden': 'true' }, String(n)), h('div', { class: 'nm' }, great(n).name));
  // step 0: נחשפו כולם. אחר כך שלב לכל ירידה, ובסוף שלב אחד של סיכום
  const done = () => d.phase === 'show' && step > d.last.steps.length;
  const gone = () => (d.phase === 'show' ? d.last.steps.slice(0, step).flat() : []);
  const form = p => (p.many ? 2 : p.f ? 1 : 0);
  const list = a => a.map(nm).join(' ו');

  function say() {
    if (d.phase === 'pick') {
      if (d.myPick != null) { const wait = d.names.filter((_, i) => i < d.humans && !d.chose[i]); return `בחרתם: ${great(d.myPick).name}, ${d.myPick}. ממתינים ל${wait.join(' ול')}…`; }
      return T().who + (d.round === 1 ? (d.humans === 1 ? ' המחשב לא רואה מה בחרתם.' : ' אף אחד לא רואה עד שכולם בוחרים.') : '');
    }
    const L = d.last, off = gone(), inside = L.cards.filter((_, i) => !off.includes(i)), sum = inside.reduce((a, b) => a + b, 0), lim = d.station.limit;
    const total = `${step ? 'נשארו' : T().on} ${sum}, מותר ${lim}.`;
    if (!done()) {
      if (!step) return sum > lim ? `${total} ${T().stuck}` : `${total} ${T().go}`;
      return `${L.steps[step - 1].map(i => `${great(L.cards[i]).load} (${nm(i)})`).join(' ו')} ${T().out[L.steps[step - 1].length > 1 ? 2 : form(great(L.cards[L.steps[step - 1][0]]))]}. ${total}${sum > lim ? ' עדיין כבד!' : ''}`;
    }
    if (!L.steps.length) return `${sum} מתוך ${lim}: ${T().all}, וכל אחד מקבל את המשא שלו.`;
    if (L.taker != null) return `המשא הקל ביותר היה של ${L.taker === me() ? 'כם' : d.names[L.taker]}. ${L.taker === me() ? 'לקחתם' : `${d.names[L.taker]} ${L.taker < d.humans ? 'לקח/ה' : 'לקח'}`} את ${off.map(i => great(L.cards[i]).load).join(' ואת ')}: ${L.gain[L.taker]} נקודות!`.replace('של כם', 'שלכם');
    return inside.length ? `${list(L.cards.map((_, i) => i).filter(i => !off.includes(i) && L.cards[i] === Math.min(...inside)))} הניחו את המשא הקל ביותר, ולכן אף אחד לא לקח את מי ${T().left}.` : `${T().allOut} אף אחד לא מקבל נקודות.`;
  }

  function seat(i) {
    const L = d.phase === 'show' ? d.last : null, off = gone(), guest = i >= d.humans;
    const slot = L ? card(L.cards[i], color(i), off.includes(i) ? 'out' : done() && L.taker === i ? 'take' : '')
      : d.chose[i] ? h('div', { class: 'mf-back' }, 'מוכן') : h('div', { class: 'mf-back empty' }, guest ? 'בהפתעה' : 'בוחרים…');
    // הניקוד מתעדכן רק כשההנפשה מסתיימת
    const score = d.score[i] - (L && !done() ? L.gain[i] : 0);
    return h('div', { class: 'panel mf-seat' + (i === me() ? ' me' : '') }, h('b', {}, d.names[i]), h('div', {}, `${score} נק׳`, done() ? h('b', { style: `color:var(--${L.gain[i] ? 'ok' : 'soft'})` }, ` (+${L.gain[i]})`) : null),
      h('div', { class: 'mf-slot' }, slot),
      d.open ? h('div', { class: 'muted mf-left' }, d.hands[i].length ? `נשארו: ${d.hands[i].join(' ')}` : 'אין קלפים') : null);
  }

  function hand() {
    const open = d.phase === 'pick' && d.myPick == null && !sending, mine = d.hands[me()] || [];
    if (!mine.length || d.over) return null;
    return h('div', { class: 'panel' }, h('h2', {}, 'הקלפים שלכם'),
      h('div', { class: 'mf-hand' }, mine.map(n => card(n, color(me()), sel === n || d.myPick === n ? 'sel' : '', 'button', { disabled: !open, 'aria-pressed': String(sel === n), 'aria-label': `${n}: ${great(n).name}, ${great(n).load}`, onclick: () => { sel = n; paint(); } }))),
      d.phase === 'pick' && d.myPick == null ? h('button', { class: 'mf-go', style: 'margin-top:8px', disabled: !open || !sel, onclick: () => act({ type: 'pick', v: sel }) }, sel ? `${T().put} את ${great(sel).name} (${sel})` : 'בחרו קלף') : null,
      open && sel ? h('p', { class: 'muted', style: 'margin:8px 0' }, `${great(sel).load}: ${great(sel).src}`) : null);
  }

  const rules = () => h('details', { class: 'panel', open: d.round === 1 && d.phase === 'pick' }, h('summary', {}, h('b', {}, 'איך משחקים')),
    h('p', {}, `לכולם אותם 7 קלפים, וכל קלף משחקים פעם אחת. בכל ${T().stop} כולם בוחרים בסתר וחושפים ביחד. אם הסכום לא עובר את המשקל המותר, כל אחד מקבל את הנקודות של הקלף שלו.`),
    h('p', {}, `עמוס מדי? המשא הכבד ביותר ${T().out[0]}, ושוב, עד ${T().moves}. בעל המשא הקל ביותר שנשאר לוקח את כל מי ${T().left}. שווים בראש ${T().out[2]} יחד. אם יותר משחקן אחד הניח את המשא הקל ביותר, אף אחד לא לוקח.`),
    d.hard ? h('p', {}, h('b', {}, 'רמה אתגרית: '), 'אותם חוקים, אבל יש פחות מקום, וקשה יותר להעביר משא כבד.') : null,
    h('p', {}, (d.open ? 'המספרים מתחת לכל שחקן הם הקלפים שנשארו לו.' : 'הקלפים שנשארו לאחרים לא מוצגים, ומי שזוכר מה כבר שיחקו מרוויח.') + ' אחרי 7 ' + T().stops + ' הסכום הגבוה מנצח.' + (!d.guest && d.names.length > d.humans ? ' שחקני המחשב בוחרים בלי לראות מה בחרתם.' : d.guest ? ' האורח משחק קלף אקראי. אם הוא מוביל בסוף, שניכם הפסדתם.' : '')),
    h('p', { class: 'muted', style: 'margin:0' }, T().note));

  function shareBox() {
    const box = h('div', { style: 'margin-top:10px', html: window.ShareResult.buttons() });
    window.ShareResult.wire(box, window.ShareResult.text({ game: 'בעגלה', icon: T().icon, players: d.names.map((name, i) => ({ name, score: d.score[i], me: i === me() })), url: `${location.origin}/lab.html?g=mefanim` }));
    return box;
  }

  function paint() {
    if (!d) return;
    const mine = me();
    if (d.deadlineAt) showClock();
    wrap.replaceChildren(...[
      h('div', { class: 'row' }, h('span', { class: 'tag' }, `${T().stop} ${d.round} מתוך ${d.rounds}`), d.hard ? h('span', { class: 'tag mf-hard' }, '🔥 רמה אתגרית') : null, d.over || !d.deadlineAt ? null : clock),
      h('div', { class: 'panel mf-st' }, h('div', { style: 'height:100%', html: T().city(d.station.land) }), h('div', {}, h('h2', { style: 'margin:0' }, d.station.name), h('div', {}, T().holds, h('b', {}, String(d.station.limit))))),
      h('div', { class: 'panel' }, h('p', { class: 'mf-say', 'aria-live': 'polite' }, say()),
        done() && !d.over ? h('button', { disabled: sending || d.ready[mine], onclick: () => act({ type: 'next' }) }, d.ready[mine] ? `ממתינים לשאר (${d.ready.filter(Boolean).length} מתוך ${d.humans})` : T().next) : null,
        done() && d.over && window.ShareResult ? shareBox() : null),
      h('div', { class: 'mf-seats' }, d.names.map((_, i) => seat(i))),
      hand(), rules()].filter(Boolean));
  }

  return {
    update(view) {
      v = view; d = view.data;
      const k = `${d.round}:${d.phase}`;
      if (k !== key) {
        key = k; sel = null; clearInterval(anim); step = 0;
        if (d.phase === 'show') {
          if (calm) step = d.last.steps.length + 1;
          else anim = setInterval(() => { step++; if (done()) clearInterval(anim); paint(); }, 1500);
        }
      }
      if (painted === v.version) return;
      painted = v.version;
      paint();
    },
  };
}
