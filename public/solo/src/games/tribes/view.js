// שבטי ישראל: תצוגה (מפה מופשטת, כרטיסי שבטים, "הידעת?")
import * as logic from './logic.js';
import { esc } from '../../core/ui.js';
import { MAP } from '../../core/map.js';

const T = id => logic.tribe(id), R = logic.REGIONS;



export default {
  id: 'tribes',
  title: 'שבטי ישראל · משחק ליחיד',
  short: 'שבטי ישראל',
  emoji: '🗺️',
  description: 'משבצים כל שבט בנחלה שלו על המפה, לפי רמזים מהפסוקים ומהגאוגרפיה.',
  logic,
  rulesHtml: `<p>על המפה מסומנות נחלות ריקות. לכל נחלה רשום סוג האזור שלה (חוף, הר, עמק…).
    צריך לשבץ כל שבט בנחלה שלו לפי הרמזים.</p>
    <ul><li><b>גובל</b>: שתי הנחלות נוגעות זו בזו.</li>
    <li><b>צפונית / מערבית</b>: לפי המיקום על המפה (מערב הוא בצד של הים).</li>
    <li>ברמה הקשה הרמזים הם פסוקים, וצריך להבין מהם לאיזה אזור שייך השבט.</li>
    <li>לכל שלב יש פתרון אחד בלבד, ואפשר להגיע אליו בלי לנחש.</li></ul>
    <p class="muted">המפה מופשטת ומקורבת. לשבט לוי לא הייתה נחלה, ודן מופיע בנחלתו הראשונה בשפלה.</p>`,
  items: level => level.tribes,
  itemHtml: id => `<span class="sym" aria-hidden="true">${T(id).symbol}</span><span>${esc(T(id).name)}</span>`,
  itemLabel: id => 'שבט ' + T(id).name,
  slots: level => level.slots.map(s => {
    const t = T(level.slotOwner[s]), r = R[t.region];
    return { id: s, capacity: 1, label: `<span aria-hidden="true">${r.icon}</span> ${esc(r.name)}`,
      ariaLabel: `נחלה ב${r.name}, ${t.y < 50 ? 'בצפון' : t.y > 100 ? 'בדרום' : 'במרכז'}${t.x > 65 ? ', מזרחית לירדן' : ''}`,
      style: `left:${t.x}%;top:${(t.y / 160) * 100}%` };
  }),
  board: (level, { slots, slotHtml }) => `<div class="tmap">${MAP}${slots.map(slotHtml).join('')}</div>`,
  facts: level => level.tribes.map(id => {
    const t = T(id);
    return { title: `${t.symbol} ${t.name}:`, text: `${t.fact.text} סמל השבט: ${t.symbolName} ("${t.symbolVerse.text}", ${t.symbolVerse.source}).`, source: t.fact.source };
  }),
};
