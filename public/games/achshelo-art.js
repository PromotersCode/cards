// איורים לווריאציות של אחשלו: מלכי יהודה ומלחמות ישראל. כל איור הוא SVG קטן (viewBox 0..100),
// כדי שיהיה חד גם בקלף של 30 פיקסלים וגם בקלף גדול. אין כאן סמלים רשמיים: את הסמלים המצאנו.
(function (root) {
  'use strict';
  const INK = '#2b1d12';
  const svg = body => `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round">${body}</svg>`;

  // ───── מלכים ─────
  // לכל מלך: גוון עור, שיער/זקן, אורך זקן, כתר, צבע אבן, גלימה, ופריט ביד
  const KINGS = [
    { skin: '#f1c7a0', hair: '#b4542a', beard: 62, crown: 'spikes', gem: '#e0413a', robe: '#c23b58', item: 'lyre' },      // דוד
    { skin: '#e9b98f', hair: '#3b2416', beard: 72, crown: 'dome', gem: '#2f80ed', robe: '#6b3fa0', item: 'scroll' },     // שלמה
    { skin: '#dba67c', hair: '#2a1a10', beard: 70, crown: 'band', gem: '#2bb673', robe: '#2f5fb3', item: 'scepter' },    // רחבעם
    { skin: '#f0c49b', hair: '#6a4026', beard: 68, crown: 'tall', gem: '#f4a300', robe: '#1f8a70', item: 'none' },       // אסא
    { skin: '#e2ae84', hair: '#5a3a22', beard: 76, crown: 'spikes', gem: '#2f80ed', robe: '#8a2e2e', item: 'scepter' },  // יהושפט
    { skin: '#f3cba6', hair: '#c98a4b', beard: 58, crown: 'band', gem: '#e0413a', robe: '#3b8bd0', item: 'none' },       // יואש (מלך צעיר)
    { skin: '#d79f74', hair: '#9a9a9a', beard: 74, crown: 'dome', gem: '#2bb673', robe: '#a0522d', item: 'scepter' },    // עוזיהו
    { skin: '#e8b58c', hair: '#1f1712', beard: 66, crown: 'tall', gem: '#9b5de5', robe: '#4a4a6a', item: 'none' },       // אחז
    { skin: '#efc29a', hair: '#7a5232', beard: 74, crown: 'spikes', gem: '#2bb673', robe: '#1d6fa5', item: 'scroll' },   // חזקיהו
    { skin: '#dca57b', hair: '#3a2a20', beard: 70, crown: 'band', gem: '#9b5de5', robe: '#5b2a6e', item: 'scepter' },    // מנשה
    { skin: '#f1c6a0', hair: '#8b5a2b', beard: 60, crown: 'dome', gem: '#f4a300', robe: '#2e7d4f', item: 'scroll' },     // יאשיהו
    { skin: '#e4b088', hair: '#cfcfcf', beard: 80, crown: 'tall', gem: '#e0413a', robe: '#6d5a3a', item: 'none' },       // צדקיהו
  ];

  function crown(kind, gem) {
    const g = '#f6c431', s = `stroke="${INK}" stroke-width="2"`;
    if (kind === 'spikes') return `<path d="M32 33 L32 19 L39 26 L44 13 L50 24 L56 13 L61 26 L68 19 L68 33 Z" fill="${g}" ${s}/><circle cx="50" cy="29" r="3" fill="${gem}" ${s}/><circle cx="39" cy="30" r="1.8" fill="${gem}"/><circle cx="61" cy="30" r="1.8" fill="${gem}"/>`;
    if (kind === 'dome') return `<path d="M33 33 Q33 14 50 13 Q67 14 67 33 Z" fill="${gem}" ${s}/><path d="M33 33 L33 27 L67 27 L67 33 Z" fill="${g}" ${s}/><path d="M50 13 L50 27 M41 16 Q40 22 40 27 M59 16 Q60 22 60 27" stroke="${g}" stroke-width="3" fill="none"/><circle cx="50" cy="10" r="3.2" fill="${g}" ${s}/>`;
    if (kind === 'band') return `<path d="M32 34 L32 24 Q41 20 50 24 Q59 20 68 24 L68 34 Z" fill="${g}" ${s}/><circle cx="32" cy="21" r="2.6" fill="${g}" ${s}/><circle cx="50" cy="20" r="2.6" fill="${g}" ${s}/><circle cx="68" cy="21" r="2.6" fill="${g}" ${s}/><rect x="45" y="27" width="10" height="5" rx="1.5" fill="${gem}" ${s}/>`;
    return `<path d="M34 34 L34 22 L42 8 L46 22 L50 4 L54 22 L58 8 L66 22 L66 34 Z" fill="${g}" ${s}/><circle cx="50" cy="28" r="3" fill="${gem}" ${s}/>`;
  }
  function item(kind) {
    if (kind === 'lyre') return `<g transform="translate(70 62) rotate(12)"><path d="M0 0 Q-2 22 10 26 Q22 22 20 0" fill="none" stroke="#8a5a2b" stroke-width="4"/><path d="M0 2 L20 2" stroke="#8a5a2b" stroke-width="3"/><path d="M5 4 L6 22 M10 4 L10 24 M15 4 L14 22" stroke="#f6c431" stroke-width="1.3"/></g>`;
    if (kind === 'scroll') return `<g transform="translate(8 70) rotate(-12)"><rect x="4" y="0" width="22" height="14" fill="#f5ead0" stroke="${INK}" stroke-width="1.6"/><rect x="0" y="-2" width="5" height="18" rx="2" fill="#8a5a2b" stroke="${INK}" stroke-width="1.4"/><rect x="25" y="-2" width="5" height="18" rx="2" fill="#8a5a2b" stroke="${INK}" stroke-width="1.4"/><path d="M8 5 H22 M8 9 H20" stroke="#8a7a5a" stroke-width="1.2"/></g>`;
    if (kind === 'scepter') return `<path d="M80 100 L74 60" stroke="#c99a1d" stroke-width="4"/><circle cx="73.5" cy="57" r="5" fill="#f6c431" stroke="${INK}" stroke-width="1.8"/>`;
    return '';
  }
  function king(k) {
    const s = `stroke="${INK}" stroke-width="2"`;
    const b = k.beard;
    return svg(`
      <path d="M33 46 Q31 26 50 25 Q69 26 67 46 L68 58 Q50 52 32 58 Z" fill="${k.hair}" ${s}/>
      <path d="M16 100 Q18 72 50 68 Q82 72 84 100 Z" fill="${k.robe}" ${s}/>
      <path d="M36 72 Q50 84 64 72" fill="none" stroke="#f6c431" stroke-width="3"/>
      <ellipse cx="50" cy="46" rx="15" ry="17" fill="${k.skin}" ${s}/>
      <path d="M35 49 Q36 ${b} 50 ${b + 6} Q64 ${b} 65 49 Q58 58 50 57 Q42 58 35 49 Z" fill="${k.hair}" ${s}/>
      <path d="M43 55 Q50 52 57 55" fill="none" stroke="${INK}" stroke-width="1.6"/>
      <circle cx="44" cy="44" r="1.9" fill="${INK}"/><circle cx="56" cy="44" r="1.9" fill="${INK}"/>
      <path d="M40 39 L47 38 M53 38 L60 39" stroke="${INK}" stroke-width="1.6"/>
      <path d="M50 45 L48 51 L51 51" fill="none" stroke="${INK}" stroke-width="1.4"/>
      ${crown(k.crown, k.gem)}${item(k.item)}`);
  }
  // שמואל השופט: גלימה עם ברדס, זקן לבן ארוך וקרן השמן שבה משח מלכים
  const samuel = () => svg(`
    <path d="M14 100 Q16 70 50 64 Q84 70 86 100 Z" fill="#8c7a55" stroke="${INK}" stroke-width="2"/>
    <path d="M28 66 Q24 20 50 16 Q76 20 72 66 Q62 58 50 58 Q38 58 28 66 Z" fill="#a8946a" stroke="${INK}" stroke-width="2"/>
    <ellipse cx="50" cy="44" rx="14" ry="16" fill="#efc29c" stroke="${INK}" stroke-width="2"/>
    <path d="M36 46 Q36 84 50 90 Q64 84 64 46 Q58 56 50 55 Q42 56 36 46 Z" fill="#f4f1ea" stroke="${INK}" stroke-width="2"/>
    <path d="M42 53 Q50 50 58 53" fill="none" stroke="${INK}" stroke-width="1.5"/>
    <circle cx="44" cy="42" r="1.8" fill="${INK}"/><circle cx="56" cy="42" r="1.8" fill="${INK}"/>
    <path d="M39 37 L47 36 M53 36 L61 37" stroke="#f4f1ea" stroke-width="3"/>
    <path d="M66 82 Q82 78 86 58 L91 60 Q88 84 68 90 Z" fill="#e9d9b0" stroke="${INK}" stroke-width="2"/>
    <path d="M87 57 Q90 50 92 52" fill="none" stroke="#c99a1d" stroke-width="3"/>
    <circle cx="93" cy="49" r="2.5" fill="#f6c431"/>`);

  // ───── מלחמות: סמלים שהמצאנו, בתוך מדליה עגולה ─────
  const NAVY = '#1f3b73', SKY = '#3b8bd0', OLIVE = '#5b7f2e', SAND = '#d9b36c';
  const badge = inner => svg(`<circle cx="50" cy="50" r="46" fill="#fdf8ec" stroke="#c9a227" stroke-width="4"/><circle cx="50" cy="50" r="40" fill="none" stroke="#c9a227" stroke-width="1.2" stroke-dasharray="3 3"/>${inner}`);
  const star = (cx, cy, r, c) => `<path d="M${cx} ${cy - r} L${cx + r * .866} ${cy + r / 2} L${cx - r * .866} ${cy + r / 2} Z M${cx} ${cy + r} L${cx + r * .866} ${cy - r / 2} L${cx - r * .866} ${cy - r / 2} Z" fill="none" stroke="${c}" stroke-width="2.6"/>`;
  const WARS = [
    // העצמאות: הדגל
    () => `<path d="M26 22 L26 82" stroke="${INK}" stroke-width="3"/><path d="M27 24 Q50 18 74 24 L74 58 Q50 52 27 58 Z" fill="#fff" stroke="${INK}" stroke-width="2"/><path d="M27 29 Q50 23 74 29 M27 53 Q50 47 74 53" stroke="${SKY}" stroke-width="4" fill="none"/>${star(50.5, 40, 8, SKY)}`,
    // קדש: הר סיני וחץ
    () => `<path d="M14 74 L38 34 L50 52 L62 30 L86 74 Z" fill="${SAND}" stroke="${INK}" stroke-width="2"/><path d="M56 40 L62 30 L68 40" fill="#fff" stroke="${INK}" stroke-width="1.5"/><path d="M22 84 L74 84" stroke="${NAVY}" stroke-width="4"/><path d="M66 78 L76 84 L66 90" fill="none" stroke="${NAVY}" stroke-width="4"/>`,
    // ששת הימים: אבני הכותל
    () => { let b = ''; const row = (y, parts) => parts.forEach(([x, w]) => { b += `<rect x="${x}" y="${y}" width="${w}" height="11" rx="2" fill="#e8d4a2" stroke="${INK}" stroke-width="1.6"/>`; });
      for (let i = 0; i < 4; i++) row(28 + i * 12.5, i % 2 ? [[19, 9], [30, 19], [51, 19], [72, 9]] : [[19, 19], [40, 19], [61, 19]]);
      return b + `<path d="M30 39 q3 -5 6 0 M60 64 q3 -5 6 0" stroke="${OLIVE}" stroke-width="2.4" fill="none"/>`; },
    // ההתשה: מעוז על גדת התעלה
    () => `<path d="M20 58 L28 40 L72 40 L80 58 Z" fill="${SAND}" stroke="${INK}" stroke-width="2"/><rect x="40" y="30" width="20" height="10" fill="#b89252" stroke="${INK}" stroke-width="2"/><path d="M50 30 L50 18 L60 21 L50 24" fill="${SKY}" stroke="${INK}" stroke-width="1.5"/><path d="M14 68 q6 -5 12 0 t12 0 t12 0 t12 0 t12 0 t12 0 M14 79 q6 -5 12 0 t12 0 t12 0 t12 0 t12 0 t12 0" fill="none" stroke="${SKY}" stroke-width="3.5"/>`,
    // יום הכיפורים: טנק
    () => `<rect x="18" y="54" width="64" height="16" rx="8" fill="#6b7d3a" stroke="${INK}" stroke-width="2"/><circle cx="28" cy="62" r="4" fill="${INK}"/><circle cx="41" cy="62" r="4" fill="${INK}"/><circle cx="54" cy="62" r="4" fill="${INK}"/><circle cx="67" cy="62" r="4" fill="${INK}"/><path d="M26 54 L30 44 L66 44 L72 54 Z" fill="${OLIVE}" stroke="${INK}" stroke-width="2"/><path d="M38 44 L42 34 L58 34 L60 44 Z" fill="#7d9a42" stroke="${INK}" stroke-width="2"/><path d="M58 38 L88 32" stroke="${INK}" stroke-width="4"/><path d="M22 78 L78 78" stroke="${SAND}" stroke-width="3"/>`,
    // אנטבה: מטוס
    () => `<path d="M50 14 Q55 14 55 24 L55 44 L86 58 L86 64 L55 56 L54 76 L64 84 L64 88 L50 84 L36 88 L36 84 L46 76 L45 56 L14 64 L14 58 L45 44 L45 24 Q45 14 50 14 Z" fill="${NAVY}" stroke="${INK}" stroke-width="1.6"/>${star(50, 32, 4.2, '#fff')}`,
    // ליטני: הנהר וחץ צפונה
    () => `<path d="M14 70 Q30 56 46 66 T86 58" fill="none" stroke="${SKY}" stroke-width="10"/><path d="M14 70 Q30 56 46 66 T86 58" fill="none" stroke="#9fd0f5" stroke-width="3"/><path d="M50 52 L50 18" stroke="${NAVY}" stroke-width="5"/><path d="M40 28 L50 16 L60 28" fill="none" stroke="${NAVY}" stroke-width="5"/>`,
    // לבנון הראשונה (שלום הגליל): יונה עם ענף זית
    () => `<path d="M24 56 Q30 40 50 42 Q58 30 72 28 Q66 38 68 44 Q80 48 82 56 Q66 58 58 66 Q44 74 30 66 L18 72 Z" fill="#fff" stroke="${INK}" stroke-width="2"/><path d="M46 46 Q56 40 64 48" fill="none" stroke="${INK}" stroke-width="1.6"/><circle cx="74" cy="51" r="1.6" fill="${INK}"/><path d="M82 56 L90 58 M84 60 Q70 76 56 78" stroke="${OLIVE}" stroke-width="2.4" fill="none"/><ellipse cx="66" cy="74" rx="4" ry="2" fill="${OLIVE}" transform="rotate(-20 66 74)"/><ellipse cx="74" cy="69" rx="4" ry="2" fill="${OLIVE}" transform="rotate(-35 74 69)"/>`,
    // דין וחשבון: מאזניים
    () => `<path d="M50 20 L50 78 M36 80 L64 80" stroke="${INK}" stroke-width="3.5"/><path d="M22 32 L78 32" stroke="${INK}" stroke-width="3"/><circle cx="50" cy="18" r="4" fill="#f6c431" stroke="${INK}" stroke-width="1.6"/><path d="M22 32 L12 56 M22 32 L32 56 M78 32 L68 56 M78 32 L88 56" stroke="${INK}" stroke-width="1.4"/><path d="M10 56 Q22 68 34 56 Z M66 56 Q78 68 90 56 Z" fill="#f6c431" stroke="${INK}" stroke-width="2"/>`,
    // ענבי זעם: אשכול
    () => { let b = `<path d="M50 14 Q52 22 50 28 M50 22 Q60 14 70 20 Q62 26 52 24" fill="${OLIVE}" stroke="${INK}" stroke-width="1.6"/>`; const rows = [[36, 50, 64], [43, 57], [36, 50, 64], [43, 57], [50]]; rows.forEach((xs, i) => xs.forEach(x => { b += `<circle cx="${x}" cy="${36 + i * 11}" r="7.5" fill="#7b3fa0" stroke="${INK}" stroke-width="1.6"/>`; })); return b; },
    // חומת מגן: מגן ועליו חומה
    () => `<path d="M50 14 L80 24 Q80 62 50 86 Q20 62 20 24 Z" fill="${NAVY}" stroke="${INK}" stroke-width="2"/><path d="M30 48 L30 36 L36 36 L36 41 L42 41 L42 36 L48 36 L48 41 L52 41 L52 36 L58 36 L58 41 L64 41 L64 36 L70 36 L70 48 Q70 62 50 76 Q30 62 30 48 Z" fill="#e8d4a2" stroke="${INK}" stroke-width="1.6"/><path d="M30 52 H70 M36 62 H64 M50 48 V52 M42 52 V62 M58 52 V62" stroke="${INK}" stroke-width="1.2"/>`,
    // לבנון השנייה: ארז
    () => `<path d="M50 14 L58 28 L52 28 L66 44 L56 44 L74 60 L26 60 L44 44 L34 44 L48 28 L42 28 Z" fill="#2e7d4f" stroke="${INK}" stroke-width="2"/><rect x="45" y="60" width="10" height="18" fill="#8a5a2b" stroke="${INK}" stroke-width="2"/><path d="M28 82 L72 82" stroke="${SAND}" stroke-width="3"/>`,
  ];
  // יהודה המכבי: חשמונאי עם קסדה, מגן וחרב מונפת
  const maccabee = () => svg(`
    <path d="M78 64 L94 14" stroke="#c9ced6" stroke-width="5"/><path d="M78 64 L94 14" stroke="${INK}" stroke-width="1" opacity=".5"/>
    <path d="M70 60 L86 68" stroke="#8a5a2b" stroke-width="4"/><circle cx="76" cy="66" r="4" fill="#f6c431" stroke="${INK}" stroke-width="1.5"/>
    <path d="M18 100 Q20 72 50 68 Q80 72 82 100 Z" fill="#8a2e2e" stroke="${INK}" stroke-width="2"/>
    <path d="M30 76 L70 76 L66 100 L34 100 Z" fill="#c9a227" stroke="${INK}" stroke-width="2"/><path d="M38 82 H62 M36 90 H64" stroke="${INK}" stroke-width="1.2"/>
    <ellipse cx="50" cy="48" rx="14" ry="16" fill="#e3ad82" stroke="${INK}" stroke-width="2"/>
    <path d="M36 50 Q37 68 50 72 Q63 68 64 50 Q57 58 50 57 Q43 58 36 50 Z" fill="#2a1a10" stroke="${INK}" stroke-width="2"/>
    <circle cx="44" cy="46" r="1.8" fill="${INK}"/><circle cx="56" cy="46" r="1.8" fill="${INK}"/><path d="M40 41 L47 42 M53 42 L60 41" stroke="${INK}" stroke-width="2"/>
    <path d="M33 44 Q32 22 50 21 Q68 22 67 44 L62 44 Q60 34 50 33 Q40 34 38 44 Z" fill="#c98a3a" stroke="${INK}" stroke-width="2"/>
    <path d="M38 22 Q50 2 62 22" fill="#c23b58" stroke="${INK}" stroke-width="2"/>
    <circle cx="20" cy="72" r="15" fill="${NAVY}" stroke="${INK}" stroke-width="2"/><circle cx="20" cy="72" r="9" fill="none" stroke="#f6c431" stroke-width="2"/><circle cx="20" cy="72" r="2.5" fill="#f6c431"/>`);

  function art(theme, t) {
    if (theme === 'kings') return t === 'J' ? samuel() : king(KINGS[t - 1]);
    if (theme === 'wars') return t === 'J' ? maccabee() : badge(WARS[t - 1]());
    return '';
  }
  root.AchsheloArt = { art };
})(typeof self !== 'undefined' ? self : this);
