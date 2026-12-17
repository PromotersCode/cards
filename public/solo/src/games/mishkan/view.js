// המשכן: תצוגה (תוכנית המשכן והמחנות, כרטיסי כלים ומחנות, "הידעת?")
import * as logic from './logic.js';
import { esc } from '../../core/ui.js';

const I = id => logic.item(id);
const PLAN = `<svg class="plan" viewBox="0 0 9 7" preserveAspectRatio="none" aria-hidden="true">
  <rect width="9" height="7" fill="#efe3c8"/>
  <rect x=".5" y=".5" width="8" height="6" rx=".4" fill="#e7d6b0" stroke="#c9b48a" stroke-width=".03" stroke-dasharray=".12 .08"/>
  <rect x="1.5" y="1.5" width="6" height="4" rx=".3" fill="#ead9b5" stroke="#b89c6e" stroke-width=".03" stroke-dasharray=".1 .06"/>
  <rect x="2" y="2" width="5" height="3" fill="#f8f3e6" stroke="#8a6d43" stroke-width=".05"/>
  <rect x="2" y="2" width="2" height="3" fill="#e9d3a2" stroke="#8a5a2b" stroke-width=".05"/>
  <rect x="2" y="2" width="1" height="3" fill="#d9b978"/>
  <line x1="3" y1="2" x2="3" y2="5" stroke="#7b2d5a" stroke-width=".07"/>
  <line x1="7" y1="2.4" x2="7" y2="4.6" stroke="#fff" stroke-width=".09"/>
</svg>
<div class="compass" aria-hidden="true"><span class="cn">צפון</span><span class="cs">דרום</span><span class="cw">מערב (ים)</span><span class="ce">מזרח (קדמה)</span></div>`;

export default {
  id: 'mishkan',
  title: 'המשכן · משחק ליחיד',
  short: 'המשכן',
  emoji: '🕎',
  description: 'מסדרים את כלי המשכן, משפחות הלויים ודגלי המחנות, כל אחד במקום שנקבע לו בתורה.',
  logic,
  rulesHtml: `<p>בתוכנית רואים את המשכן מלמעלה: הפתח במזרח (ימין), קודש הקודשים במערב (שמאל), ומסביב החצר, מחנה הלויים ומחנה ישראל.
    צריך לשבץ כל כרטיס במקום שלו לפי הרמזים.</p>
    <ul><li>חלק מהרמזים הם פסוקים: צריך להבין מהם איפה הכלי או המחנה. "קדמה" זה מזרח, "ימה" מערב, "תימנה" דרום, "צפנה" צפון.</li>
    <li><b>צמוד</b>: מקום שכן, לא באלכסון. <b>מול</b>: באותה שורה או עמודה, באותו מרחק משני צדי האמצע.</li>
    <li>לכל שלב יש פתרון אחד בלבד.</li></ul>
    <p class="muted">התוכנית סכמטית, לפי הסדר שבתורה (שמות כה–מ, במדבר ב–ג), ולא לפי קנה מידה.</p>`,
  items: level => level.items,
  itemHtml: id => `<span class="sym" aria-hidden="true">${I(id).icon}</span><span>${esc(I(id).name)}</span>`,
  itemLabel: id => I(id).name,
  slots: level => level.slots.map(s => {
    const it = I(level.slotOwner[s]);
    return { id: s, capacity: 1, label: '<span aria-hidden="true">·</span>', ariaLabel: `מקום בשורה ${it.y + 1} ובעמודה ${9 - it.x} (ספירה ממזרח)`,
      style: `left:${((it.x + .5) / 9) * 100}%;top:${((it.y + .5) / 7) * 100}%` };
  }),
  board: (level, { slots, slotHtml }) => `<div class="kplan">${PLAN}${slots.map(slotHtml).join('')}</div>
    <div class="klegend"><span><i style="background:#d9b978"></i>קודש הקודשים</span><span><i style="background:#e9d3a2"></i>הקודש</span><span><i style="background:#f8f3e6"></i>החצר</span><span><i style="background:#ead9b5"></i>מחנה הלויים</span><span><i style="background:#e7d6b0"></i>מחנה ישראל</span></div>`,
  facts: level => level.items.map(id => ({ title: `${I(id).icon} ${I(id).name}:`, text: `${I(id).fact} ("${I(id).verse.text}", ${I(id).verse.source})`, source: I(id).source })),
};
