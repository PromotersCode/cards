// מעגל השנה: תצוגה (מעגל חודשים צבוע לפי עונות, כרטיסים, "הידעת?")
import * as logic from './logic.js';
import { esc } from '../../core/ui.js';

const K = id => logic.card(id);
// מקום של חודש i מתוך n על המעגל: תשרי למעלה, ומשם עם כיוון השעון
const pos = (i, n, r) => {
  const a = (i / n) * 2 * Math.PI - Math.PI / 2;
  return [50 + r * Math.cos(a), 50 + r * Math.sin(a)];
};
// טבעת העונות: קשת לכל חודש בצבע העונה שלו
function ring(level) {
  const n = level.months.length;
  const arc = i => {
    const a0 = ((i - 0.5) / n) * 2 * Math.PI - Math.PI / 2, a1 = ((i + 0.5) / n) * 2 * Math.PI - Math.PI / 2;
    const R = 49, r = 27, p = (rad, a) => `${(50 + rad * Math.cos(a)).toFixed(2)} ${(50 + rad * Math.sin(a)).toFixed(2)}`;
    return `M${p(R, a0)} A${R} ${R} 0 0 1 ${p(R, a1)} L${p(r, a1)} A${r} ${r} 0 0 0 ${p(r, a0)}Z`;
  };
  return `<svg class="yring-bg" viewBox="0 0 100 100" aria-hidden="true">${level.months.map((m, i) =>
    `<path d="${arc(i)}" fill="${logic.SEASONS[logic.seasonOf(m)].color}" stroke="#fffaf0" stroke-width=".6"/>`).join('')}
    <circle cx="50" cy="50" r="26" fill="#fffaf0"/></svg>`;
}

export default {
  id: 'year',
  title: 'מעגל השנה · משחק ליחיד',
  short: 'מעגל השנה',
  emoji: '🌗',
  description: 'משבצים חגים, צומות, עונות חקלאיות ואירועים מהמקרא בחודש שלהם. ובשנה מעוברת? נוסף חודש, והכול זז.',
  logic,
  rulesHtml: `<p>המעגל הוא שנה עברית אחת: היא מתחילה בתשרי (למעלה) וממשיכה עם כיוון השעון עד אלול. צריך לשבץ כל כרטיס בחודש שלו. בכל חודש יש מקום לכרטיס אחד, וחלק מהחודשים נשארים ריקים.</p>
    <ul><li><b>פסוקים:</b> בתורה סופרים את החודשים מניסן: "החודש הראשון" הוא ניסן, "השביעי" הוא תשרי, "השנים עשר" הוא אדר.</li>
    <li><b>🌗 שנה מעוברת:</b> יש 13 חודשים, אדר א׳ ואדר ב׳. פורים ומחצית השקל עוברים לאדר ב׳, והמרחקים בין החודשים משתנים.</li>
    <li><b>מוקדם יותר בשנה:</b> לפי הסדר מתשרי עד אלול. <b>X חודשים אחרי:</b> סופרים קדימה בתוך אותה שנה (מתשרי לחשוון זה חודש אחד).</li>
    <li><b>עונות:</b> במשחק לכל עונה שלושה חודשים: סתיו (תשרי–כסלו), חורף (טבת–אדר), אביב (ניסן–סיוון), קיץ (תמוז–אלול). רואים אותן בצבעי המעגל.</li>
    <li>לכל שלב יש פתרון אחד בלבד.</li></ul>`,
  items: level => level.items,
  itemHtml: id => `<span class="sym" aria-hidden="true">${K(id).icon}</span><span>${esc(K(id).name)}</span>`,
  itemLabel: id => K(id).name,
  slots: level => level.months.map((m, i, all) => {
    const [x, y] = pos(i, all.length, 38);
    return { id: level.slots[i], capacity: 1, label: esc(logic.MONTHS[m]),
      ariaLabel: `חודש ${logic.MONTHS[m]} (${logic.SEASONS[logic.seasonOf(m)].name})`,
      style: `left:${x.toFixed(2)}%;top:${y.toFixed(2)}%` };
  }),
  board: (level, { slots, slotHtml }) => `<div class="yring${level.months.length > 12 ? ' leap' : ''}">${ring(level)}
    <div class="ycenter">${level.leap ? '<b>🌗 שנה מעוברת</b><span>13 חודשים</span>' : '<b>🌓 שנה רגילה</b><span>12 חודשים</span>'}</div>
    ${slots.map(slotHtml).join('')}</div>
    <div class="klegend">${Object.values(logic.SEASONS).map(s => `<span><i style="background:${s.color}"></i>${s.icon} ${s.name}</span>`).join('')}</div>`,
  facts: level => level.items.slice().sort((a, b) => level.slots.indexOf(level.solution[a]) - level.slots.indexOf(level.solution[b]))
    .map(id => ({ title: `${K(id).icon} ${K(id).name} (${logic.MONTHS[logic.monthOf(id, level.leap)]}):`, text: K(id).fact, source: K(id).source })),
};
