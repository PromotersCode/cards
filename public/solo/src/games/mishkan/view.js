// המשכן והמחנה: תצוגה (מפה עם מזרח מימין, אחרי הפתרון מצוירים האוהל והחצר, "הידעת?")
import * as logic from './logic.js';
import { esc } from '../../core/ui.js';

const P = id => logic.item(id);
const LETTERS = 'אבגדהוזחטי';

export default {
  id: 'mishkan',
  title: 'המשכן · משחק ליחיד',
  short: 'המשכן',
  emoji: '🕎',
  description: 'פאזל חללים: משבצים את כלי המשכן ואת מחנות הלויים סביבו על המפה, לפי רמזי הכיוונים והמקורות.',
  logic,
  rulesHtml: `<p>המפה מציגה את המשכן ואת סביבתו מלמעלה. <b>מזרח מימין</b> (משם נכנסים), מערב משמאל, צפון למעלה ודרום למטה.
    על המפה יש מקומות מסומנים באותיות, ולכל כלי או משפחה יש מקום אחד נכון.</p>
    <ul><li>משבצים כל כרטיס במקום שלו לפי הרמזים.</li>
    <li><b>ממערב / ממזרח / מצפון / מדרום</b>: מקום כלשהו בכיוון הזה, לא בהכרח צמוד.</li>
    <li><b>על אותו קו מזרח-מערב</b>: באותה שורה של המפה.</li>
    <li>משפחות הלויים חנו בכיוון מפורש (גרשון מערבה, מררי צפונה, קהת דרומה, משה ואהרן מזרחה), ולכן לגביהן יש רמזים רק על הכיוון הזה.</li>
    <li>רמזי אזור ("בקודש הקודשים") מבוססים על הפסוקים. האוהל והחצר יצוירו אחרי הפתרון.</li>
    <li>לכל שלב יש שיבוץ נכון אחד בלבד.</li></ul>
    <p class="muted">המפה מפושטת ולא לפי קנה מידה. במקומות שבהם לתורה יש כיוון מפורש (צפון, דרום, מזרח, מערב) הוא נשמר.</p>`,
  items: level => level.items,
  itemHtml: id => `<span class="sym" aria-hidden="true">${P(id).icon}</span><span>${esc(P(id).name)}</span>`,
  itemLabel: id => P(id).name,
  slots: level => level.slots.map((s, i) => ({
    id: s.id, capacity: 1,
    label: `<b>${LETTERS[i]}</b>`,
    ariaLabel: `מקום ${LETTERS[i]} על המפה`,
    style: `grid-column:${s.x + 1};grid-row:${s.y + 1}`,
  })),
  board: (level, { slots, slotHtml, done }) => `<div class="mishkan-wrap">
    <div class="compass" aria-hidden="true"><span>צפון ↑</span><span>← מערב · מזרח (כניסה) →</span><span>דרום ↓</span></div>
    <div class="mishkan-map${done ? ' done' : ''}">
      ${done ? `<div class="court" style="grid-column:2/6;grid-row:2/5"><span>החצר</span></div>
      <div class="tent" style="grid-column:2/4;grid-row:2/5"><span>האוהל</span></div>` : ''}
      ${slots.map(s => slotHtml(s)).join('')}
    </div></div>`,
  reveal: level => `<div class="era-list">${level.items.map(id => `<div>${esc(P(id).icon)} <b>${esc(P(id).name)}</b>: ${esc(logic.ZONES[P(id).zone].name)}</div>`).join('')}</div>`,
  facts: level => level.items.slice().sort((a, b) => P(a).x - P(b).x || P(a).y - P(b).y)
    .map(id => ({ title: `${P(id).icon} ${P(id).name}:`, text: P(id).fact, source: P(id).source })),
};
