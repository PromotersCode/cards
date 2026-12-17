// מסע ההר: תצוגה (מפה עם נחלים, כרטיסי רצועות גובה, "הידעת?")
import * as logic from './logic.js';
import { esc } from '../../core/ui.js';
import { MAP } from '../../core/map.js';

const B = logic.BANDS, PL = id => logic.place(id);
const band = t => Number(t.slice(1, t.indexOf('_')));

export default {
  id: 'mountain',
  title: 'מסע ההר · משחק ליחיד',
  short: 'מסע ההר',
  emoji: '🏔️',
  description: 'מהחרמון ועד ים המלח: מגלים את הגובה של כל מקום על המפה, לפי הנחלים ולפי חוק אחד, מים זורמים רק במורד.',
  logic,
  rulesHtml: `<p>על המפה מסומנים מקומות אמיתיים בארץ, וביניהם נחלים (חיצים כחולים). לכל מקום צריך לשבץ את רצועת הגובה שלו:</p>
    <ul>${B.map(b => `<li>${b.icon} <b>${b.name}</b> (${b.range})</li>`).join('')}</ul>
    <p><b>חוק המים:</b> נחל זורם תמיד במורד, או בגובה שווה. לכן המקום שבתחילת החץ גבוה מהמקום שבסופו, או באותה רצועה.</p>
    <ul><li>יש בדיוק כרטיס אחד לכל מקום. ספרו כמה כרטיסים יש מכל רצועה, זה עוזר!</li>
    <li>חץ ירוק: הנחל זורם כמו שצריך. חץ אדום: המים "זורמים בעלייה", משהו לא מסתדר.</li>
    <li>לכל שלב יש פתרון אחד בלבד.</li></ul>
    <p class="muted">המפה מופשטת והמיקומים מקורבים. הגבהים מעוגלים.</p>`,
  items: level => level.tiles,
  itemHtml: t => { const b = B[band(t)]; return `<span class="sym" aria-hidden="true">${b.icon}</span><span>${esc(b.short)}</span>`; },
  itemLabel: t => 'כרטיס ' + B[band(t)].name,
  slots: level => level.slots.map(s => {
    const p = PL(s);
    return { id: s, capacity: 1, label: esc(p.name), ariaLabel: p.name, style: `left:${p.x}%;top:${(p.y / 160) * 100}%` };
  }),
  board: (level, { slots, slotHtml, done, place }) => {
    const st = s => { const c = level.clues.find(c => c.type === 'stream' && c.a === s.from && c.b === s.to) || { type: 'stream', a: s.from, b: s.to }; return logic.clueStatus(level, place, c); };
    const arrows = level.streams.map(s => {
      const a = PL(s.from), b = PL(s.to), v = st(s);
      return `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" class="stream ${v === true ? 'ok' : v === false ? 'bad' : ''}" marker-end="url(#arr-${v === true ? 'ok' : v === false ? 'bad' : 'n'})"><title>${esc(s.name)}</title></line>`;
    }).join('');
    const defs = ['n', 'ok', 'bad'].map(k => `<marker id="arr-${k}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="3.5" markerHeight="3.5" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" class="m-${k}"/></marker>`).join('');
    const reveal = done ? `<div class="elev-note">${level.slots.map(s => `<span>${esc(PL(s).name)}: ${PL(s).elev.toLocaleString('he-IL')} מ'</span>`).join('')}</div>` : '';
    return `<div class="tmap mmap">${MAP}<svg class="streams" viewBox="0 0 100 160" preserveAspectRatio="none" aria-hidden="true"><defs>${defs}</defs>${arrows}</svg>${slots.map(slotHtml).join('')}</div>${reveal}`;
  },
  facts: level => level.slots.map(s => PL(s)).sort((a, b) => b.elev - a.elev)
    .map(p => ({ title: `${B[p.band].icon} ${p.name} (${p.elev.toLocaleString('he-IL')} מ'):`, text: p.fact, source: p.source })),
};
