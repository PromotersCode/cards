// התקדמות נשמרת בדפדפן בלבד: שלבים שנפתרו, רצף ימים, שיאים
const KEY = 'solo:v1';
function load() { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; } }
function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {} }

export function gameStats(id) {
  const s = load()[id] || {};
  return { solved: s.solved || 0, best: s.best || {}, daily: s.daily || {}, streak: s.streak || 0, lastDaily: s.lastDaily || null };
}
// מעדכן אחרי פתרון. daily = התאריך אם זה האתגר היומי
export function recordSolve(id, { difficulty, score, daily }) {
  const all = load(), s = all[id] || {};
  s.solved = (s.solved || 0) + 1;
  s.best = s.best || {};
  if (s.best[difficulty] == null || score > s.best[difficulty]) s.best[difficulty] = score;
  if (daily) {
    s.daily = s.daily || {};
    if (s.daily[daily] == null) {
      s.daily[daily] = score;
      const prev = new Date(daily + 'T12:00:00'); prev.setDate(prev.getDate() - 1);
      const p = n => String(n).padStart(2, '0');
      const y = `${prev.getFullYear()}-${p(prev.getMonth() + 1)}-${p(prev.getDate())}`;
      s.streak = s.lastDaily === y ? (s.streak || 0) + 1 : 1;
      s.lastDaily = daily;
    }
  }
  all[id] = s; save(all);
  return gameStats(id);
}
