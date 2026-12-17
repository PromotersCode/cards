// הארכיון של ירושלים: תצוגה (חתך שכבות, כרטיסי ממצאים, "הידעת?")
import * as logic from './logic.js';
import { esc } from '../../core/ui.js';

const F = id => logic.find(id), P = id => logic.period(id);

export default {
  id: 'archive',
  title: 'הארכיון של ירושלים · משחק ליחיד',
  short: 'הארכיון של ירושלים',
  emoji: '🏺',
  description: 'חפירה ארכאולוגית: מסדרים ממצאים אמיתיים מירושלים בשכבות הנכונות, לפי רמזי החופרים.',
  logic,
  rulesHtml: `<p>בחתך החפירה יש כמה שכבות. השכבה העליונה היא החדשה ביותר, וככל שיורדים למטה מגיעים לתקופות קדומות יותר.
    על כל שכבה כתוב כמה ממצאים נמצאו בה.</p>
    <ul><li>משבצים כל ממצא בשכבה שלו לפי רמזי החופרים.</li>
    <li><b>מעל</b>: בשכבה גבוהה יותר (לא בהכרח צמודה). <b>מיד מעל</b>: בשכבה שצמודה מלמעלה.</li>
    <li>השכבות נספרות מלמעלה: שכבה 1 היא העליונה.</li>
    <li>לכל שלב יש פתרון אחד בלבד. אחרי הפתרון מתגלה לאיזו תקופה שייכת כל שכבה.</li></ul>
    <p class="muted">החתך מדומה ומרכז ממצאים מאתרים שונים בעיר. התקופה של כל ממצא אמיתית.</p>`,
  items: level => level.finds,
  itemHtml: id => `<span class="sym" aria-hidden="true">${F(id).icon}</span><span>${esc(F(id).short)}</span>`,
  itemLabel: id => F(id).short,
  slots: level => level.layers.map((l, i, all) => ({
    id: l.id, capacity: l.capacity,
    label: `<b>שכבה ${i + 1}</b>${i === 0 ? ' · עליונה' : i === all.length - 1 ? ' · תחתונה' : ''} <small>(${l.capacity} ${l.capacity === 1 ? 'ממצא' : 'ממצאים'})</small>`,
    ariaLabel: `שכבה ${i + 1}${i === 0 ? ', העליונה' : i === all.length - 1 ? ', התחתונה' : ''}, ${l.capacity} ${l.capacity === 1 ? 'מקום' : 'מקומות'}`,
    style: `--depth:${i / Math.max(1, all.length - 1)}`,
  })),
  board: (level, { slots, slotHtml, done }) => `<div class="dig">
    <div class="surface" aria-hidden="true">🏙️ פני השטח · ירושלים של היום</div>
    ${slots.map((s, i) => slotHtml(done ? { ...s, label: s.label + ` <span class="era">${esc(P(level.layers[i].period).name)}</span>` } : s)).join('')}
    <div class="bedrock" aria-hidden="true">סלע האם</div></div>`,
  reveal: level => `<div class="era-list">${level.layers.map((l, i) => `<div><b>שכבה ${i + 1}</b>: ${esc(P(l.period).name)} <small>(${esc(P(l.period).range)})</small></div>`).join('')}</div>`,
  facts: level => level.finds.map(id => ({ title: `${F(id).icon} ${F(id).name}:`, text: F(id).fact, source: F(id).source })),
};
