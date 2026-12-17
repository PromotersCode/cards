// שבטי ישראל: תצוגה (מפה מופשטת, כרטיסי שבטים, "הידעת?")
import * as logic from './logic.js';
import { esc } from '../../core/ui.js';

const T = id => logic.tribe(id), R = logic.REGIONS;

const MAP = `<svg class="map" viewBox="0 0 100 160" preserveAspectRatio="none" aria-hidden="true">
  <defs><pattern id="waves" width="6" height="4" patternUnits="userSpaceOnUse"><path d="M0 2 q1.5 -1.5 3 0 t3 0" fill="none" stroke="#9cc3d6" stroke-width=".4"/></pattern></defs>
  <rect width="100" height="160" fill="#efe3c8"/>
  <path d="M68 0 H100 V160 H70 Z" fill="#e6d2aa"/>
  <path d="M0 118 H72 V160 H0 Z" fill="#ead9b0" opacity=".9"/>
  <path d="M0 0 H16 C14 25 15 40 12 60 C10 85 8 105 4 130 L0 160 Z" fill="#cfe4ee"/>
  <path d="M0 0 H16 C14 25 15 40 12 60 C10 85 8 105 4 130 L0 160 Z" fill="url(#waves)"/>
  <path d="M63 0 C63 10 62 18 63 24" stroke="#7fb0c8" stroke-width="1.2" fill="none"/>
  <ellipse cx="63" cy="30" rx="3.2" ry="6" fill="#a9d0e2"/>
  <path d="M63 36 C66 55 64 75 67 98" stroke="#7fb0c8" stroke-width="1.2" fill="none"/>
  <ellipse cx="67" cy="112" rx="3.4" ry="13" fill="#a9d0e2"/>
  <text x="5" y="80" font-size="3.6" fill="#5b8aa0" transform="rotate(-90 5 80)" text-anchor="middle">הים הגדול</text>
  <text x="71" y="70" font-size="3" fill="#5b8aa0" transform="rotate(-82 71 70)" text-anchor="middle">הירדן</text>
</svg>`;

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
