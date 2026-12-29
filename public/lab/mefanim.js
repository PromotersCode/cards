// בעגלה: צד הלקוח. חושפים את כל הקלפים, ואז מורידים מהעגלה שלב אחר שלב.
import { h, secondsLeft } from './common.js';
import * as gdolim from './mefanim-art.js';
import * as time from './mefanim-time.js';
import * as builders from './mefanim-builders.js';

// ערכות הדמויות. f אצל דמות: המשא בלשון נקבה, many: בלשון רבים
const SETS = {
  gdolim: { people: gdolim.GREATS, scene: gdolim.scene, city: gdolim.city, holds: 'העגלה נושאת עד ', on: 'על העגלה', who: 'מי יעלה על העגלה?', stuck: 'תקענו!', go: 'נוסעים!', all: 'כולם נסעו', out: ['יורד', 'יורדת', 'יורדים'], allOut: 'כולם ירדו!', left: 'שירד', put: 'מעלים', moves: 'שהעגלה זזה', stop: 'תחנה', stops: 'תחנות', next: 'לתחנה הבאה', icon: '🛞', ride: 'cart', the: 'העגלה', note: 'המספר הוא משקל המשא בלבד, ולא דירוג של גדולי ישראל.' },
  builders: { people: builders.PEOPLE, scene: builders.scene, city: builders.city, holds: 'הרכבת נושאת עד ', on: 'על הרכבת', who: 'מי יעלה על הרכבת?', stuck: 'הרכבת נתקעה!', go: 'נוסעים!', all: 'כולם נסעו', out: ['יורד', 'יורדת', 'יורדים'], allOut: 'כולם ירדו!', left: 'שירד', put: 'מעלים', moves: 'שהרכבת זזה', stop: 'תחנה', stops: 'תחנות', next: 'לתחנה הבאה', icon: '🚂', ride: 'train', the: 'הרכבת', note: 'המספר הוא משקל המשא בלבד, ולא דירוג של האנשים.' },
  time: { people: time.PEOPLE, scene: time.scene, city: time.city, holds: 'המעלית נושאת עד ', on: 'במעלית', who: 'מי ייכנס למעלית?', stuck: 'ביפ! עומס יתר!', go: 'עולים!', all: 'כולם עלו', out: ['יוצא', 'יוצאת', 'יוצאים'], allOut: 'כולם יצאו!', left: 'שיצא', put: 'מכניסים', moves: 'שהמעלית עולה', stop: 'קומה', stops: 'קומות', next: 'לקומה הבאה', icon: '🛗', ride: 'lift', the: 'המעלית', note: 'המספר הוא משקל המשא בלבד. הדמויות מצוירות מהדמיון.' },
};

// תחנות מיוחדות: שם לכל סוג נסיעה, והחוק במשפט אחד
const KINDS = {
  double: { icon: '⚡', cart: 'ירידה תלולה', train: 'מסילה מהירה', lift: 'מעלית מהירה', rule: () => 'כל הנקודות כאן כפולות.' },
  narrow: { icon: '🌉', cart: 'גשר צר', train: 'גשר צר', lift: 'דלת צרה', rule: t => `מי ששיחקו אותו מספר ${t.out[2]} יחד, עוד לפני ששוקלים.` },
  flip: { icon: '🙃', cart: 'דרך הפוכה', train: 'מסילה הפוכה', lift: 'קומה הפוכה', rule: t => `את מי ${t.left} לוקח דווקא המשא הכבד ביותר שנשאר, ולא הקל.` },
};
// תגובות אישיות ברגע שהמשא של השחקן יורד, או כשהוא לוקח הכול
const pick = a => a[Math.floor(Math.random() * a.length)];
const OFF = [(l, t) => `${l}: כבד מדי הפעם`, (l, t) => `${t.the} נאנחת בהקלה`, l => `מישהו אחר ישמח לקבל את ${l}`, (l, t) => `${t.the} אמרה את דברה`];
const OFF_SAME = [() => 'עוד מישהו שיחק אותו מספר, ואין מקום לשניכם', () => 'שניים אותו דבר? לא כאן!'];
const TOOK_FLIP = ['הפעם הכבד לוקח הכול!', 'עולם הפוך, וזה עבד!'];
const TOOK = ['המשא הקל ניצח!', 'קטן, אבל לוקח הכול!', 'סבלנות משתלמת!', 'מי שמוותר, מרוויח!'];

const CSS = `
.mf-ride { position: relative; margin-bottom: 10px; padding: 14px 8px 0; border-radius: 14px; background: linear-gradient(#27466b, #1c3150 70%, #3a2f22 70%); overflow: hidden; }
.mf-body { width: min(100%, 420px); margin: 0 auto; position: relative; }
.mf-pass { display: flex; justify-content: center; align-items: flex-end; gap: 4px; min-height: 84px; padding: 0 6px; }
.mf-p { flex: 0 1 54px; min-width: 0; text-align: center; position: relative; }
.mf-p > div { aspect-ratio: 1 / 1.15; border-radius: 26px 26px 6px 6px; overflow: hidden; border: 3px solid var(--c); background: #f7ecd2; } .mf-p svg { display: block; width: 100%; height: 100%; }
.mf-p b { position: absolute; top: -8px; inset-inline-start: -2px; min-width: 24px; height: 24px; line-height: 24px; border-radius: 12px; background: var(--c); color: #fff; font: 700 1rem/24px Fredoka, Rubik, sans-serif; z-index: 1; }
.mf-p small { display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-size: .68rem; }
.mf-p.in { animation: mf-in .5s cubic-bezier(.3, 1.5, .5, 1); }
.mf-p.fly { animation: mf-fly 1.2s ease-in forwards; z-index: 3; }
.mf-p.took > div { box-shadow: 0 0 0 3px var(--warn); }
.mf-bed { height: 26px; border-radius: 4px 4px 14px 14px; background: #8b5a30; border: 2px solid #6d4324; display: grid; place-items: center; color: #fff; font: 700 .95rem/1 Fredoka, Rubik, sans-serif; }
.mf-wheels { display: flex; justify-content: space-between; padding: 0 12%; margin-top: -9px; height: 40px; } .mf-wheels span { width: 40px; height: 40px; }
.train .mf-bed { background: #2f5d50; border-color: #1c3b32; border-radius: 4px; }
.lift .mf-body { border: 3px solid #b9a26a; border-radius: 8px; padding-top: 12px; margin-bottom: 14px; background: #10203a88; } .lift .mf-bed { background: #6b7683; border: 0; border-radius: 0; } .lift .mf-wheels { display: none; }
.mf-ride.over .mf-body { animation: mf-shake .28s linear infinite; }
.mf-ride.go .mf-body { animation: mf-go .7s ease-in-out; } .mf-ride.go .mf-wheels span { animation: mf-roll .7s linear; } .mf-ride.lift.go .mf-body { animation: mf-up .8s ease-in-out; }
.mf-meter { position: relative; height: 18px; border-radius: 9px; background: #0e1a2c; overflow: hidden; margin: 4px 0 8px; }
.mf-meter i { display: block; height: 100%; width: var(--to); background: var(--ok); animation: mf-fill .45s ease-out; } .mf-meter.near i { background: var(--warn); } .mf-meter.over i { background: var(--bad); }
.mf-meter u { position: absolute; top: 0; bottom: 0; inset-inline-start: var(--lim); width: 3px; background: #fff; }
@keyframes mf-fill { from { width: var(--from); } }
@keyframes mf-in { from { transform: translateY(-90px); opacity: 0; } }
@keyframes mf-fly { 15% { transform: translateY(6px) scale(1.08, .9); } 100% { transform: translate(var(--dx), -150px) rotate(var(--r)); opacity: 0; } }
@keyframes mf-shake { 25% { transform: translate(-3px, 1px) rotate(-1.2deg); } 75% { transform: translate(3px, -1px) rotate(1.2deg); } }
@keyframes mf-go { 40% { transform: translateX(-22px); } }
@keyframes mf-up { 40% { transform: translateY(-14px); } }
@keyframes mf-roll { to { transform: rotate(-360deg); } }
.mf-sum { overflow-x: auto; } .mf-sum table { width: 100%; border-collapse: collapse; font-size: .88rem; text-align: center; }
.mf-sum th, .mf-sum td { padding: 5px 3px; border-bottom: 1px solid var(--line); } .mf-sum th:first-child { text-align: start; } .mf-sum thead th { max-width: 64px; overflow-wrap: anywhere; font-size: .78rem; vertical-align: bottom; }
.mf-sum td b { display: inline-block; min-width: 26px; border-radius: 7px; padding: 1px 5px; background: var(--c); color: #fff; } .mf-sum td.zero b { background: none; color: var(--soft); box-shadow: inset 0 0 0 1px var(--line); } .mf-sum td.off b { text-decoration: line-through; }
.mf-sum td small { display: block; color: var(--ok); font-weight: 700; } .mf-sum td.zero small { color: var(--soft); font-weight: 400; } .mf-sum td.took { background: #ffc85726; } .mf-sum tfoot { font-size: 1.05rem; font-weight: 700; }
.mf-titles { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 8px; margin: 10px 0; } .mf-titles div { background: var(--panel2); border-radius: 12px; padding: 8px 10px; } .mf-titles small { display: block; color: var(--soft); }
.mf { display: grid; gap: 10px; }
.mf-st { padding: 0; overflow: hidden; display: grid; grid-template-columns: minmax(110px, 38%) 1fr; align-items: center; }
.mf-st svg { display: block; width: 100%; height: 100%; min-height: 84px; }
.mf-st > div:last-child { padding: 8px 14px; } .mf-st b { font: 700 1.9rem/1.1 Fredoka, Rubik, sans-serif; color: var(--warn); }
.mf-hard { background: #8f2d27; border-color: #8f2d27; color: #fff; font-weight: 600; }
.mf-kind { margin-top: 6px; padding: 6px 10px; border-radius: 10px; background: #ffc85724; border: 1px solid var(--warn); font-size: .92rem; line-height: 1.35; } .mf-st .mf-kind b { display: block; font: 700 1rem/1.3 Rubik, sans-serif; }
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
@media (prefers-reduced-motion: reduce) { .mf-card { transition: none; } .mf-ride *, .mf-meter i { animation: none !important; } }
`;
const GUEST = '#7d8590', SEATS = ['#d9534f', '#2f7dc1', '#2f9e55', '#e0a100', '#8a4fc7', '#e0699a'], calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

export default function mount(root, ctx) {
  if (!document.getElementById('mf-css')) document.head.append(h('style', { id: 'mf-css' }, CSS));
  let v = null, d = null, painted = null, key = '', sel = null, sending = false, step = 0, anim = null, fresh = false, seen = false;
  const RX = () => window.Reactions, kind = () => d.station.kind, special = k => `${KINDS[k].icon} ${KINDS[k][T().ride]}`, ends = () => d.last.ends || [];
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
  const timer = setInterval(() => { if (!root.isConnected) { clearInterval(timer); clearTimeout(anim); } else if (d?.deadlineAt && !d.over) showClock(); }, 500);

  const card = (n, c, cls = '', tag = 'div', props = {}) => h(tag, { class: 'mf-card ' + cls, style: `--c:${c}`, ...props },
    h('div', { class: 'win', html: T().scene(n) }), h('span', { class: 'n' }, String(n)), h('span', { class: 'n', 'aria-hidden': 'true' }, String(n)), h('div', { class: 'nm' }, great(n).name));
  // step שלילי: עולים אחד אחד, מהקל לכבד. 0: כולם עלו. אחר כך שלב לכל ירידה, ובסוף שלב אחד של סיכום
  const order = () => d.last.cards.map((_, i) => i).sort((a, b) => d.last.cards[a] - d.last.cards[b] || a - b);
  const aboard = () => order().slice(0, d.last.cards.length + Math.min(0, step));
  const done = () => d.phase === 'show' && step > d.last.steps.length;
  const gone = () => (d.phase === 'show' ? d.last.steps.slice(0, step).flat() : []);
  const form = p => (p.many ? 2 : p.f ? 1 : 0);
  const list = a => a.map(nm).join(' ו');

  function say() {
    if (d.phase === 'pick') {
      if (d.myPick != null) { const wait = d.names.filter((_, i) => i < d.humans && !d.chose[i]); return `בחרתם: ${great(d.myPick).name}, ${d.myPick}. ממתינים ל${wait.join(' ול')}…`; }
      return T().who + (d.round === 1 ? (d.humans === 1 ? ' המחשב לא רואה מה בחרתם.' : ' אף אחד לא רואה עד שכולם בוחרים.') : '');
    }
    if (step < 0) return `${T().put}… ${aboard().reduce((t, i) => t + d.last.cards[i], 0)} מתוך ${d.station.limit}`;
    const L = d.last, off = gone(), inside = L.cards.filter((_, i) => !off.includes(i)), sum = inside.reduce((a, b) => a + b, 0), lim = d.station.limit;
    const total = `${step ? 'נשארו' : T().on} ${sum}, מותר ${lim}.`;
    if (!done()) {
      if (!step && kind() === 'narrow' && L.steps.length && new Set(L.cards).size < L.cards.length) return `${total} אבל יש מספרים זהים!`;
      if (!step) return sum > lim ? `${total} ${T().stuck}` : `${total} ${T().go}`;
      return `${L.steps[step - 1].map(i => `${great(L.cards[i]).load} (${nm(i)})`).join(' ו')} ${T().out[L.steps[step - 1].length > 1 ? 2 : form(great(L.cards[L.steps[step - 1][0]]))]}. ${total}${sum > lim ? kind() === 'narrow' && step === 1 ? ' כבד מדי!' : ' עדיין כבד!' : ''}`;
    }
    if (!L.steps.length) return `${sum} מתוך ${lim}: ${T().all}, וכל אחד מקבל את המשא שלו${kind() === 'double' ? ', כפול 2' : ''}.`;
    if (L.taker != null) return `המשא ${kind() === 'flip' ? 'הכבד' : 'הקל'} ביותר${kind() ? ' שנשאר' : ''} היה של ${L.taker === me() ? 'כם' : d.names[L.taker]}. ${L.taker === me() ? 'לקחתם' : `${d.names[L.taker]} ${L.taker < d.humans ? 'לקח/ה' : 'לקח'}`} את ${[...new Set(off.map(i => L.cards[i]))].map(c => great(c).load + (off.filter(i => L.cards[i] === c).length > 1 ? ` (×${off.filter(i => L.cards[i] === c).length})` : '')).join(' ואת ')}: ${L.gain[L.taker]} נקודות${kind() === 'double' ? ' (כפול 2)' : ''}!`.replace('של כם', 'שלכם');
    return inside.length ? `${list(ends())} הניחו את המשא ${kind() === 'flip' ? 'הכבד' : 'הקל'} ביותר, ולכן אף אחד לא לקח את מי ${T().left}.` : `${T().allOut} אף אחד לא מקבל נקודות.`;
  }

  // העגלה עם מי שעליה, ומד המשקל. האנימציות רצות רק כשהשלב התחלף, ולא בכל ציור מחדש
  function ride() {
    const L = d.last, lim = d.station.limit, n = L.cards.length, off = gone(), now = fresh && step > 0 && !done() ? L.steps[step - 1] : [];
    const on = aboard().filter(i => !off.includes(i) || now.includes(i)), sumAt = k => (k < 0 ? order().slice(0, n + k) : order().filter(i => !L.steps.slice(0, k).flat().includes(i))).reduce((t, i) => t + L.cards[i], 0);
    const sum = sumAt(step), before = step === 1 - n ? 0 : sumAt(step - 1), full = Math.max(lim, sumAt(0)), pc = x => `${x / full * 100}%`, over = sum > lim;
    const wheel = () => h('span', { html: gdolim.WHEEL(T().ride === 'train' ? '#a9bccf' : '#d39a5b') });
    return h('div', {}, h('div', { class: `mf-ride ${T().ride}${over ? ' over' : done() && fresh && sum ? ' go' : ''}`, 'aria-hidden': 'true' }, h('div', { class: 'mf-body' },
      h('div', { class: 'mf-pass' }, on.map((i, k) => h('div', { class: 'mf-p' + (now.includes(i) ? ' fly' : fresh && step <= 0 && k === on.length - 1 ? ' in' : done() && L.taker === i ? ' took' : ''), style: `--c:${color(i)};--dx:${k % 2 ? 90 : -90}px;--r:${k % 2 ? 200 : -200}deg` },
        h('b', {}, String(L.cards[i])), h('div', { html: T().scene(L.cards[i]) }), h('small', {}, nm(i))))),
      h('div', { class: 'mf-bed' }, `${sum} מתוך ${lim}`), h('div', { class: 'mf-wheels' }, wheel(), wheel()))),
    h('div', { class: 'mf-meter' + (over ? ' over' : sum > lim * .8 ? ' near' : ''), role: 'img', 'aria-label': `${sum} מתוך ${lim}` }, h('i', { style: `--from:${fresh ? pc(before) : pc(sum)};--to:${pc(sum)}` }), full > lim ? h('u', { style: `--lim:${pc(lim)}` }) : null));
  }
  // צלילים ותגובות. כל מכשיר מגיב רק למה שקרה לשחקן שלו
  function feel() {
    const R = RX(), L = d.last, i = me(), mine = i >= 0 ? great(L.cards[i]) : null, el = wrap.querySelector('.mf-ride');
    if (!R) return;
    if (step < 0) return R.play('click');
    const flip = kind() === 'flip', same = kind() === 'narrow' && step === 1 && L.cards.filter(c => i >= 0 && c === L.cards[i]).length > 1;
    if (!step) return R.play(L.steps.length ? 'beeps' : 'chime');
    if (!done()) return L.steps[step - 1].includes(i) ? R.bad(el, pick(same ? OFF_SAME : OFF)(mine.load, T())) : R.play('boing');
    if (d.over && d.winners.includes(i)) return R.win(`${d.score[i]} נקודות, מקום ראשון!`);
    if (L.taker === i) return R.good(el, `${pick(flip ? TOOK_FLIP : TOOK)} <b>+${L.gain[i]}</b>`);
    if (L.steps.length && L.taker == null && ends().includes(i)) return R.bad(el, `עוד מישהו הניח משא ${flip ? 'כבד' : 'קל'} כמו שלכם, ואף אחד לא לקח`);
    if (mine && L.gain[i] >= 5) return R.good(el, `${mine.load} הגיע עד הסוף! <b>+${L.gain[i]}</b>`.replace('הגיע', mine.many ? 'הגיעו' : mine.f ? 'הגיעה' : 'הגיע'));
    R.play('whoosh');
  }
  function advance(to) {
    step = to; fresh = true; paint(); fresh = false; feel();
    if (!done()) anim = setTimeout(() => root.isConnected && advance(step + 1), step < 0 ? 650 : 1500);
  }
  const verdict = () => {
    const x = d.summary && d.summary.decided;
    return !x ? null : x.round === d.rounds ? `🔥 הכול הוכרע ברגע האחרון, ב${x.name}` : x.round === 1 ? `🏁 הובלה מההתחלה ועד הסוף: ${d.names[x.who]}` : `🔀 ההובלה עברה ל${d.names[x.who]} ב${x.name}, ונשארה שם עד הסוף`;
  };
  function summary() {
    const S = d.summary;
    if (!S || !S.rows.length) return null;
    return h('div', { class: 'panel' }, h('h2', {}, 'סיכום המשחק'), verdict() ? h('p', { style: 'margin:0;font-weight:600' }, verdict()) : null,
      S.titles.length ? h('div', { class: 'mf-titles' }, S.titles.map(t => h('div', {}, h('b', {}, `${t.icon} ${t.title}: ${t.who.map(i => d.names[i]).join(' ו')}`), h('small', {}, t.text)))) : null,
      h('div', { class: 'mf-sum' }, h('table', {},
        h('thead', {}, h('tr', {}, h('th', {}, T().stop), d.names.map(n => h('th', {}, n)))),
        h('tbody', {}, S.rows.map(r => h('tr', {}, h('th', {}, r.name, r.kind ? h('span', { title: special(r.kind), 'aria-label': special(r.kind) }, ' ' + KINDS[r.kind].icon) : null, h('small', { class: 'muted', style: 'display:block;font-weight:400' }, `עד ${r.limit}`)),
          r.cards.map((c, i) => h('td', { class: (r.gain[i] ? '' : 'zero') + (r.out.includes(i) ? ' off' : '') + (r.taker === i ? ' took' : ''), title: great(c).name }, h('b', { style: `--c:${color(i)}` }, String(c)), h('small', { dir: 'ltr' }, r.gain[i] ? `+${r.gain[i]}` : '0')))))),
        h('tfoot', {}, h('tr', {}, h('th', {}, 'סה״כ'), d.score.map(x => h('td', {}, String(x))))))),
      h('p', { class: 'muted', style: 'margin:8px 0 0;font-size:.88rem' }, `קלף צבוע הביא נקודות. קו על המספר: לא הגיע עד הסוף. רקע צהוב: לקח את המשא של האחרים.`));
  }

  function seat(i) {
    const L = d.phase === 'show' && aboard().includes(i) ? d.last : null, off = gone(), guest = i >= d.humans;
    const slot = L ? card(L.cards[i], color(i), off.includes(i) ? 'out' : done() && L.taker === i ? 'take' : '')
      : d.chose[i] || d.phase === 'show' ? h('div', { class: 'mf-back' }, 'מוכן') : h('div', { class: 'mf-back empty' }, guest ? 'בהפתעה' : 'בוחרים…');
    // הניקוד מתעדכן רק כשההנפשה מסתיימת
    const score = d.score[i] - (L && !done() ? L.gain[i] : 0);
    return h('div', { class: 'panel mf-seat' + (i === me() ? ' me' : '') }, h('b', {}, d.names[i]), h('div', {}, `${score} נק׳`, done() ? h('b', { style: `color:var(--${L.gain[i] ? 'ok' : 'soft'})` }, ` (+${L.gain[i]})`) : null),
      h('div', { class: 'mf-slot' }, slot),
      d.open && (L || d.phase === 'pick') ? h('div', { class: 'muted mf-left' }, d.hands[i].length ? `נשארו: ${d.hands[i].join(' ')}` : 'אין קלפים') : null);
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
    d.special ? h('div', {}, h('p', { style: 'margin-bottom:0' }, h('b', {}, `${T().stops} מיוחדות: `), 'במשחק הזה יש 3, אחת מכל סוג, ומגלים אותן רק כשמגיעים.'),
      h('ul', { style: 'margin:4px 0;padding-inline-start:20px' }, Object.keys(KINDS).map(k => h('li', {}, h('b', {}, special(k) + ': '), KINDS[k].rule(T()))))) : null,
    d.hard ? h('p', {}, h('b', {}, 'רמה אתגרית: '), 'אותם חוקים, אבל יש פחות מקום, וקשה יותר להעביר משא כבד.') : null,
    h('p', {}, (d.open ? 'המספרים מתחת לכל שחקן הם הקלפים שנשארו לו.' : 'הקלפים שנשארו לאחרים לא מוצגים, ומי שזוכר מה כבר שיחקו מרוויח.') + ' אחרי 7 ' + T().stops + ' הסכום הגבוה מנצח.' + (!d.guest && d.names.length > d.humans ? ' שחקני המחשב בוחרים בלי לראות מה בחרתם.' : d.guest ? ' האורח משחק קלף אקראי. אם הוא מוביל בסוף, שניכם הפסדתם.' : '')),
    h('p', { class: 'muted', style: 'margin:0' }, T().note));

  function shareBox() {
    const box = h('div', { style: 'margin-top:10px', html: window.ShareResult.buttons() });
    // שם המשחק כבר מתחיל ב-ב׳: "ניצחתי בעגלה" ולא "בבעגלה"
    window.ShareResult.wire(box, window.ShareResult.text({ game: 'בעגלה', icon: T().icon, players: d.names.map((name, i) => ({ name, score: d.score[i], me: i === me() })), url: `${location.origin}/lab.html?g=mefanim`,
      extra: [verdict(), ...d.summary.titles.slice(0, 2).map(t => `${t.icon} ${t.title}: ${t.who.map(i => d.names[i]).join(' ו')} (${t.text})`)].filter(Boolean).join('\n') }).replace('בבעגלה', 'בעגלה'));
    return box;
  }

  function paint() {
    if (!d) return;
    const mine = me();
    if (d.deadlineAt) showClock();
    // מי ניצח כתוב בתחתית העמוד: לא מגלים לפני שהחשיפה נגמרת
    const foot = document.getElementById('foot'); if (foot) foot.hidden = d.over && !done();
    wrap.replaceChildren(...[
      h('div', { class: 'row' }, h('span', { class: 'tag' }, `${T().stop} ${d.round} מתוך ${d.rounds}`), d.hard ? h('span', { class: 'tag mf-hard' }, '🔥 רמה אתגרית') : null, d.over || !d.deadlineAt ? null : clock,
        RX() ? h('button', { class: 'sec', style: 'margin-inline-start:auto;padding:4px 12px', 'aria-label': RX().soundOn() ? 'השתקת צלילים' : 'הפעלת צלילים', onclick: () => { RX().setSound(!RX().soundOn()); paint(); } }, RX().soundOn() ? '🔊' : '🔇') : null),
      h('div', { class: 'panel mf-st' }, h('div', { style: 'height:100%', html: T().city(d.station.land) }), h('div', {}, h('h2', { style: 'margin:0' }, d.station.name), h('div', {}, T().holds, h('b', {}, String(d.station.limit))),
        kind() ? h('div', { class: 'mf-kind' }, h('b', {}, special(kind())), KINDS[kind()].rule(T())) : null)),
      h('div', { class: 'panel' }, d.phase === 'show' ? ride() : null, h('p', { class: 'mf-say', 'aria-live': 'polite' }, say()),
        done() && !d.over ? h('button', { disabled: sending || d.ready[mine], onclick: () => act({ type: 'next' }) }, d.ready[mine] ? `ממתינים לשאר (${d.ready.filter(Boolean).length} מתוך ${d.humans})` : T().next) : null,
        done() && d.over && window.ShareResult ? shareBox() : null),
      h('div', { class: 'mf-seats' }, d.names.map((_, i) => seat(i))),
      done() && d.over ? summary() : null,
      hand(), rules()].filter(Boolean));
  }

  return {
    update(view) {
      v = view; d = view.data;
      const k = `${d.round}:${d.phase}`;
      if (k !== key) {
        key = k; sel = null; clearTimeout(anim); step = 0;
        if (d.phase === 'show') {
          painted = v.version;
          // מי שרענן את העמוד באמצע רואה מיד את התוצאה
          if (!seen) step = d.last.steps.length + 1;
          else if (calm) { step = d.last.steps.length + 1; paint(); feel(); return; }
          else {
            advance(1 - d.last.cards.length);
            if (wrap.getBoundingClientRect().top < 0) wrap.scrollIntoView({ behavior: 'smooth', block: 'start' });
            return;
          }
          painted = null;
        }
      }
      seen = true;
      if (painted === v.version) return;
      painted = v.version;
      paint();
    },
  };
}
