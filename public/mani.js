// "מני" (ברבים "מנים"): המטבע של משחקי האונליין. קונים מנוי בשקלים, מקבלים מנים, וכל משחק עולה מנים.
// במסד הנתונים הסכומים נשמרים במאיות של מני (170 = 1.7 מנים). הקובץ משמש גם את האתר וגם את השרת.
(function (root) {
  function mani(a) {
    const n = Math.round(Number(a) || 0) / 100;
    return n === 1 ? 'מני אחד' : n.toLocaleString('he-IL', { maximumFractionDigits: 2 }) + ' מנים';
  }
  // תנועה בחשבון עם סימן (HTML): הסימן והמספר נשארים יחד גם בטקסט מימין לשמאל
  function maniSigned(a) {
    const s = a < 0 ? '−' : '+', t = mani(Math.abs(a)), m = t.match(/^([\d.,]+) (.*)$/);
    return m ? `<span dir="ltr">${s}${m[1]}</span> ${m[2]}` : `<span dir="ltr">${s}1</span> מני`;
  }
  if (typeof module === 'object' && module.exports) module.exports = { mani, maniSigned };
  else { root.mani = mani; root.maniSigned = maniSigned; }
})(typeof window === 'undefined' ? globalThis : window);
