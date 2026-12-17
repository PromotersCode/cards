// מעגל השנה: תצוגה (שנת החודשים, כרטיסי מועדים, "הידעת?")
import * as logic from './logic.js';
import { esc } from '../../core/ui.js';

const E = id => logic.event(id);
const SEASON = { nisan: '#e3f0c8', iyar: '#e3f0c8', sivan: '#fbf0b8', tammuz: '#fbe1a8', av: '#fbe1a8', elul: '#fbe1a8',
  tishrei: '#f2d9b8', cheshvan: '#e6d9c4', kislev: '#d9e4ee', tevet: '#d9e4ee', shvat: '#d9e4ee', adar1: '#d9e4ee', adar: '#e8e6c4' };

export default {
  id: 'year',
  title: 'מעגל השנה · משחק ליחיד',
  short: 'מעגל השנה',
  emoji: '🌗',
  description: 'חגים, צומות, אירועי המקרא והעונות: משבצים כל אחד בחודש העברי הנכון, וגם מגלים מה משתנה בשנה מעוברת.',
  logic,
  rulesHtml: `<p>החודשים מסודרים כמו בתורה: <b>ניסן הוא החודש הראשון</b>, ואדר האחרון, ואחריו חוזרים לניסן. על כל חודש כתוב כמה כרטיסים חלים בו (יש חודשים ריקים).
    משבצים כל כרטיס בחודש שלו לפי הרמזים ולפי מה שאתם יודעים.</p>
    <ul><li><b>חל בחודש X</b>: רמז ישיר.</li>
    <li><b>בששת החודשים הראשונים</b>: ניסן עד אלול. השאר: תשרי עד אדר.</li>
    <li><b>מוקדם יותר, כשסופרים מניסן</b>: במקום לפני בשורת החודשים.</li>
    <li><b>k חודשים אחרי</b>: סופרים קדימה, ואחרי אדר ממשיכים לניסן.</li>
    <li><b>שנה מעוברת</b>: מתווסף חודש אדר א׳, והחודש האחרון נקרא אדר ב׳. פורים חל אז באדר ב׳ ויש גם פורים קטן. הלוח יראה אם השנה מעוברת.</li>
    <li>לכל שלב יש פתרון אחד בלבד.</li></ul>
    <p class="muted">התאריכים לפי הלוח העברי. חלק מהאירועים הם מהמקרא, וחלקם מהמסורת או מההיסטוריה המודרנית, ולכל אחד מצוין מקור.</p>`,
  items: level => level.finds,
  itemHtml: id => `<span class="sym" aria-hidden="true">${E(id).icon}</span><span>${esc(E(id).short)}</span>`,
  itemLabel: id => E(id).short,
  slots: level => level.layers.map((l, i) => ({
    id: l.id, capacity: l.capacity,
    label: `<b>${esc(l.name)}</b> <small>${l.capacity ? `(${l.capacity} ${l.capacity === 1 ? 'כרטיס' : 'כרטיסים'})` : '(חודש ריק)'}</small>`,
    ariaLabel: `חודש ${l.name}${l.capacity ? `, ${l.capacity} ${l.capacity === 1 ? 'מקום' : 'מקומות'}` : ', ריק'}`,
    style: `background:${SEASON[l.id]}${l.capacity ? '' : ';opacity:.55'}`,
  })),
  board: (level, { slots, slotHtml }) => `<div class="yearbar">${level.leap ? '🌗 שנה מעוברת: יש חודש אדר א׳' : '🌑 שנה פשוטה: 12 חודשים'}</div>
    <div class="timeline year">${slots.map(s => slotHtml(s)).join('')}</div>
    <div class="yearbar" aria-hidden="true">↻ אחרי ${esc(level.layers[level.layers.length - 1].name)} חוזרים לניסן</div>`,
  reveal: level => `<div class="era-list">${level.layers.filter(l => l.capacity).map(l => `<div><b>${esc(l.name)}</b>: ${level.finds.filter(f => level.solution[f] === l.id).map(f => esc(E(f).short)).join(', ')}</div>`).join('')}</div>`,
  facts: level => level.finds.slice().sort((a, b) => level.layers.findIndex(l => l.id === level.solution[a]) - level.layers.findIndex(l => l.id === level.solution[b]))
    .map(id => ({ title: `${E(id).icon} ${E(id).short} (${level.layers.find(l => l.id === level.solution[id]).name}):`, text: E(id).fact, source: E(id).source })),
};
