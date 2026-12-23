// לוגיקה טהורה של חידון רש״י (נבדקת ב-test/parasha.test.js)
export const ROUND = 10;
export const LEVELS = {
  basic: { label: 'רגיל', points: 10, hint: 3, emoji: '📗' },
  hard: { label: 'מתקדם', points: 20, hint: 6, emoji: '📕' },
};
export const levelOf = q => (q.level in LEVELS ? q.level : 'basic');
export const byLevel = (questions, level) => questions.filter(q => levelOf(q) === level);
export const streakBonus = streak => Math.min(streak, 5) * 2;
// ניקוד של חידון שלם בבת אחת (מצב ״סיכום בסוף״), לפי אותם כללים של ניקוד אחרי כל שאלה
export function grade(goods, points) {
  let streak = 0;
  const gains = goods.map(ok => { if (!ok) { streak = 0; return 0; } return points + streakBonus(streak++); });
  return { gains, score: gains.reduce((a, b) => a + b, 0), right: goods.filter(Boolean).length };
}
export function shuffle(a, rnd = Math.random) {
  const r = [...a];
  for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; }
  return r;
}
export const pick = (a, n, rnd) => shuffle(a, rnd).slice(0, n);
export function rank(right, total) {
  const p = right / total;
  if (p === 1) return { emoji: '🏆', title: 'תלמיד חכם!' };
  if (p >= .7) return { emoji: '📚', title: 'כל הכבוד, בקי ברש״י' };
  if (p >= .4) return { emoji: '📖', title: 'התחלה טובה, כדאי לחזור' };
  return { emoji: '🌱', title: 'אפשר ללמוד ולנסות שוב' };
}
