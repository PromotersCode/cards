// מסעות במדבר: תצוגה (מסלול עם מד מים, כרטיסי תחנות, "הידעת?")
import * as logic from './logic.js';
import { esc } from '../../core/ui.js';

const S = id => logic.station(id), T = logic.TERRAIN;

export default {
  id: 'desert',
  title: 'מסעות במדבר · משחק ליחיד',
  short: 'מסעות במדבר',
  emoji: '⛺',
  description: 'משחזרים את סדר התחנות מרעמסס ועד ערבות מואב, לפי פרשת מסעי, ושומרים שהמים לא ייגמרו בדרך.',
  logic,
  rulesHtml: `<p>צריך לסדר את התחנות לפי הסדר שבו חנו בני ישראל, כמו בפרשת מסעי (במדבר לג). מקום 1 הוא התחנה הראשונה במסלול.</p>
    <ul><li><b>💧 מים:</b> יוצאים עם כמה מימיות, וכל מסע מתחנה לתחנה עולה מימייה אחת. בתחנות עם מים (רשום עליהן <b>+💧</b>) ממלאים. בשום שלב המים לא יכולים לרדת מתחת לאפס.</li>
    <li>מתחת לכל מקום רואים כמה מים נשארו, כשהמסלול שלפניו מלא.</li>
    <li><b>נסעו וחנו</b>: זו התחנה הבאה ממש, לפי הפסוק. <b>לפני</b>: מוקדם יותר, לא בהכרח צמוד.</li>
    <li>לכל שלב יש סדר נכון אחד בלבד.</li></ul>`,
  items: level => level.stations,
  itemHtml: id => `<span class="sym" aria-hidden="true">${T[S(id).terrain].icon}</span><span>${esc(S(id).name)}</span>${S(id).water ? `<span class="wbadge">+${S(id).water}💧</span>` : ''}`,
  itemLabel: id => S(id).name + (S(id).water ? `, ממלאים ${S(id).water} מימיות` : ''),
  slots: level => level.slots.map((s, i, all) => ({
    id: s, capacity: 1,
    label: `<b>${i + 1}</b>${i === 0 ? ' · יציאה' : i === all.length - 1 ? ' · סוף המסלול' : ''}`,
    ariaLabel: `תחנה ${i + 1} במסלול${i === 0 ? ', הראשונה' : i === all.length - 1 ? ', האחרונה' : ''}`,
  })),
  board: (level, { slots, slotHtml, place }) => {
    // מד המים: מחושב כל עוד המסלול מלא ברצף מההתחלה
    const route = [];
    for (const s of level.slots) { const it = Object.keys(place).find(k => place[k] === s); if (!it) break; route.push(it); }
    const w = logic.waterPath(level, route);
    return `<div class="water-start">⛺ יוצאים עם <b>${level.water}</b> 💧</div><div class="timeline desert">${slots.map((s, i) => {
      const v = w[i];
      const meter = v === undefined ? '<div class="wmeter">💧 ?</div>' : `<div class="wmeter ${v < 0 ? 'neg' : ''}" aria-label="נשארו ${v} מימיות">${v < 0 ? '⚠️ נגמרו המים' : '💧'.repeat(Math.min(v, 8)) + (v > 8 ? '+' : '') + (v === 0 ? '0 💧' : '')}</div>`;
      return `<div class="leg">${slotHtml(s)}${meter}</div>`;
    }).join('')}</div>`;
  },
  facts: level => level.slots.map(s => Object.keys(level.solution).find(k => level.solution[k] === s))
    .map(id => ({ title: `${T[S(id).terrain].icon} ${S(id).name}:`, text: S(id).event, source: S(id).source })),
};
