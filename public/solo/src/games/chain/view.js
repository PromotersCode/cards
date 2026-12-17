// שרשרת הדורות: תצוגה (ציר זמן, כרטיסי אישים, "הידעת?")
import * as logic from './logic.js';
import { esc } from '../../core/ui.js';

const P = id => logic.person(id);

export default {
  id: 'chain',
  title: 'שרשרת הדורות · משחק ליחיד',
  short: 'שרשרת הדורות',
  emoji: '⏳',
  description: '48 אישים ואירועים, מאדם הראשון ועד שחרור ירושלים: מסדרים אותם על ציר הזמן לפי רמזים בלבד. זהירות מקלפי מלכודת 🃏.',
  logic,
  rulesHtml: `<p>על ציר הזמן יש מקומות ממוספרים: 1 הוא הקדום ביותר, והמספר הגבוה הוא המאוחר ביותר.
    צריך לסדר את כל הכרטיסים לפי הרמזים. אין תאריכים, רק יחסים בין האישים.</p>
    <ul><li><b>לפני</b>: מוקדם יותר על הציר (לא בהכרח צמוד).</li>
    <li><b>מיד אחרי</b>: בדיוק במקום הבא על הציר.</li>
    <li><b>בין X ל-Y</b>: איפשהו בין שניהם, באיזה כיוון שלא יהיה.</li>
    <li><b>יש לפחות N קלפים ביניהם</b>: סופרים רק את הכרטיסים שבשלב.</li>
    <li>רמזים כמו "בנו של" או "תלמידו של" אומרים שהוא בא <b>אחרי</b>.</li>
    <li><b>🃏 קלף מלכודת</b> (ברמות בינוני וקשה): יש במקרא שני אישים בשם הזה. אם רמז נראה סותר, אולי זה בכלל האיש השני. סמכו על הרמזים, לא על הזיכרון.</li>
    <li>לכל שלב יש סדר נכון אחד בלבד.</li></ul>`,
  items: level => level.people,
  itemHtml: id => `<span class="sym" aria-hidden="true">${P(id).icon}</span><span>${esc(P(id).name)}</span>${P(id).trap ? '<span class="trapb" title="קלף מלכודת" aria-hidden="true">🃏</span>' : ''}`,
  itemLabel: id => P(id).name + (P(id).trap ? ' (קלף מלכודת)' : ''),
  slots: level => level.slots.map((s, i, all) => ({
    id: s, capacity: 1,
    label: `<b>${i + 1}</b>${i === 0 ? ' · הקדום ביותר' : i === all.length - 1 ? ' · המאוחר ביותר' : ''}`,
    ariaLabel: `מקום ${i + 1} בציר${i === 0 ? ', הקדום ביותר' : i === all.length - 1 ? ', המאוחר ביותר' : ''}`,
  })),
  board: (level, { slots, slotHtml, done }) => `<div class="timeline">${slots.map((s, i) => {
    const who = Object.keys(level.solution).find(k => level.solution[k] === s.id);
    return slotHtml(done ? { ...s, label: s.label + ` <span class="era">${esc(logic.ERAS[P(who).era])}</span>` } : s);
  }).join('')}</div>`,
  facts: level => level.slots.map(s => Object.keys(level.solution).find(k => level.solution[k] === s))
    .map(id => ({ title: `${P(id).icon} ${P(id).fullName || P(id).name}${P(id).trap ? ' 🃏' : ''}:`, text: P(id).fact, source: P(id).source })),
};
