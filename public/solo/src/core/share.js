// טקסט שיתוף: פותח בהתלהבות מהתוצאה, בלי ספוילרים, ונגמר בהזמנה לשחק
const OPEN_TOP = ['🎉 יש!!! פתרתי', '🔥 איזה כיף, פיצחתי', '🏆 בום! סגרתי', '🤩 וואו, ניצחתי'];
const OPEN_MID = ['💪 עשיתי את זה! פתרתי', '😎 יופי! פתרתי', '✨ הצלחתי! פתרתי'];
const OPEN_LOW = ['😅 היה קשה, אבל פתרתי', '💪 לא ויתרתי ופתרתי', '🧩 בסוף פיצחתי'];
const pick = (arr, n) => arr[n % arr.length];

export function shareText({ title, daily, difficultyLabel, score, moves, hints, url }) {
  const stars = score >= 90 ? '⭐⭐⭐' : score >= 70 ? '⭐⭐' : '⭐';
  const name = title.replace(/ · משחק ליחיד$/, '');
  const open = pick(score >= 90 ? OPEN_TOP : score >= 70 ? OPEN_MID : OPEN_LOW, moves + hints + score);
  return [
    `${open} את "${name}"${daily ? ' באתגר היומי' : ''}!`,
    `${stars} ${score} נקודות · ${difficultyLabel} · ${moves} מהלכים${hints ? ` · ${hints} רמזים` : ' · בלי רמזים'}`,
    '',
    daily ? '👈 אותו אתגר מחכה לכולם היום. תצליחו לעקוף אותי? כנסו ושחקו בחינם:' : '👈 זה בדיוק אותו שלב. תצליחו לעשות יותר טוב? כנסו ושחקו בחינם:',
    url,
    '',
    '🃏 עוד משחקים, קלפים ומתנות באתר מנאטינג:',
    url.replace(/^(https?:\/\/[^/]+).*$/, '$1/'),
  ].join('\n');
}
export async function copyShare(text) {
  try { if (navigator.share) { await navigator.share({ text }); return 'shared'; } } catch {}
  try { await navigator.clipboard.writeText(text); return 'copied'; } catch { return 'failed'; }
}
