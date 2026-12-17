// מסע ההר: תצוגה (חתך גבהים מהפסגות עד מתחת לפני הים, כרטיסי מקומות, "הידעת?")
import * as logic from './logic.js';
import { esc } from '../../core/ui.js';

const S = id => logic.site(id), B = id => logic.band(id);

export default {
  id: 'mountain',
  title: 'מסע ההר · משחק ליחיד',
  short: 'מסע ההר',
  emoji: '🏔️',
  description: 'חתך גבהים של ארץ ישראל: מסדרים הרים, ערים ומקומות מהמקרא בפס הגובה הנכון, מהחרמון ועד ים המלח.',
  logic,
  rulesHtml: `<p>החתך מציג פסי גובה מעל פני הים. הפס העליון הוא הגבוה ביותר, ומתחת לפני הים מגיעים לפס התחתון. על כל פס כתוב כמה מקומות נמצאים בו.</p>
    <ul><li>משבצים כל מקום בפס הגובה שלו לפי הרמזים ולפי מה שאתם יודעים על הארץ.</li>
    <li><b>גבוה יותר</b>: בפס גבוה יותר (לא בהכרח צמוד). <b>שמיד מעל</b>: בפס שצמוד מלמעלה.</li>
    <li>הפסים נספרים מלמעלה: פס 1 הוא הגבוה ביותר.</li>
    <li>לכל שלב יש פתרון אחד בלבד. אחרי הפתרון מתגלים הגבהים והעובדות.</li></ul>
    <p class="muted">הגבהים מקורבים. ברמות הקשות יש יותר מקומות בכל פס.</p>`,
  items: level => level.finds,
  itemHtml: id => `<span class="sym" aria-hidden="true">${S(id).icon}</span><span>${esc(S(id).short)}</span>`,
  itemLabel: id => S(id).short,
  slots: level => level.layers.map((l, i, all) => ({
    id: l.id, capacity: l.capacity,
    label: `<b>${esc(B(l.band).range)}</b> <small>(פס ${i + 1} · ${l.capacity} ${l.capacity === 1 ? 'מקום' : 'מקומות'})</small>`,
    ariaLabel: `פס גובה ${i + 1}, ${B(l.band).range}, ${l.capacity} ${l.capacity === 1 ? 'מקום' : 'מקומות'}`,
    style: `--depth:${i / Math.max(1, all.length - 1)}`,
  })),
  board: (level, { slots, slotHtml }) => `<div class="dig ridge">
    <div class="surface sky" aria-hidden="true">☁️ הפסגות</div>
    ${slots.map(s => slotHtml(s)).join('')}
    <div class="bedrock" aria-hidden="true">הנמוך ביותר</div></div>`,
  reveal: level => `<div class="era-list">${level.layers.map((l, i) => `<div><b>פס ${i + 1}</b>: ${esc(B(l.band).name)}</div>`).join('')}</div>`,
  facts: level => level.finds.map(id => ({ title: `${S(id).icon} ${S(id).name}:`, text: S(id).fact, source: S(id).source })),
};
