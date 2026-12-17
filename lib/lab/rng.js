// מחולל מספרים אקראיים דטרמיניסטי שמצבו נשמר בתוך מצב המשחק (state.seed, state.rn),
// כדי שאפשר יהיה לבדוק משחקים ולשחזר סיבוב. בשרת הזרע נבחר אקראית ביצירת המשחק.
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
// כל קריאה מקדמת את state.rn, ולכן אותו state נותן אותה סדרה
function rngOf(state) {
  return () => {
    state.rn = (state.rn || 0) + 1;
    return mulberry32((state.seed ^ Math.imul(state.rn, 2654435761)) >>> 0)();
  };
}
const int = (rng, n) => Math.floor(rng() * n);
const pick = (rng, arr) => arr[int(rng, arr.length)];
function shuffle(rng, arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = int(rng, i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
const userError = (msg, status = 400) => Object.assign(new Error(msg), { isUser: true, status });
module.exports = { rngOf, int, pick, shuffle, userError };
