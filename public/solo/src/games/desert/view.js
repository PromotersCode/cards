// מסעות במדבר: תצוגה (שביל המסעות, כרטיסי תחנות, "הידעת?")
import * as logic from './logic.js';
import { esc } from '../../core/ui.js';

const P = id => logic.station(id);

export default {
  id: 'desert',
  title: 'מסעות במדבר · משחק ליחיד',
  short: 'מסעות במדבר',
  emoji: '⛺',
  description: '42 המסעות של בני ישראל לפי פרשת מסעי: משחזרים את סדר התחנות ממצרים ועד ערבות מואב לפי הרמזים.',
  logic,
  rulesHtml: `<p>בני ישראל חנו בתחנות רבות בדרך מרעמסס לערבות מואב. בשביל יש מקומות ממוספרים: 1 הוא התחנה הראשונה, והמספר הגבוה הוא האחרונה.
    בכל שלב מופיעות רק חלק מהתחנות, ואתם מסדרים אותן לפי הרמזים.</p>
    <ul><li><b>לפני</b>: מוקדם יותר במסע (לא בהכרח צמוד).</li>
    <li><b>מיד אחרי</b>: בדיוק במקום הבא בשביל.</li>
    <li><b>בין X ל-Y</b>: איפשהו בין שניהם, באיזה כיוון שלא יהיה.</li>
    <li><b>יש לפחות N קלפים ביניהם</b>: סופרים רק את הכרטיסים שבשלב.</li>
    <li>רמזים מהפסוקים ("מסכות נסעו לאיתם") אומרים שהתחנה באה <b>אחרי</b> השנייה.</li>
    <li>לכל שלב יש סדר נכון אחד בלבד.</li></ul>`,
  items: level => level.stops,
  itemHtml: id => `<span class="sym" aria-hidden="true">${P(id).icon}</span><span>${esc(P(id).name)}</span>`,
  itemLabel: id => P(id).name,
  slots: level => level.slots.map((s, i, all) => ({
    id: s, capacity: 1,
    label: `<b>${i + 1}</b>${i === 0 ? ' · הראשונה' : i === all.length - 1 ? ' · האחרונה' : ''}`,
    ariaLabel: `מקום ${i + 1} בשביל${i === 0 ? ', הראשון' : i === all.length - 1 ? ', האחרון' : ''}`,
  })),
  board: (level, { slots, slotHtml, done }) => `<div class="timeline trail">${slots.map(s => {
    const who = Object.keys(level.solution).find(k => level.solution[k] === s.id);
    return slotHtml(done ? { ...s, label: s.label + ` <span class="era">${esc(logic.LEGS[P(who).leg])}</span>` } : s);
  }).join('')}</div>`,
  facts: level => level.slots.map(s => Object.keys(level.solution).find(k => level.solution[k] === s))
    .map(id => ({ title: `${P(id).icon} ${P(id).name}:`, text: P(id).fact, source: P(id).source })),
};
