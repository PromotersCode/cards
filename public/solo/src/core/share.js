// טקסט שיתוף בלי ספוילרים, בסגנון Wordle
export function shareText({ title, daily, difficultyLabel, score, moves, hints, url }) {
  const stars = score >= 90 ? '⭐⭐⭐' : score >= 70 ? '⭐⭐' : '⭐';
  return [
    `${title}${daily ? ` · אתגר יומי ${daily}` : ''}`,
    `${difficultyLabel} · ${stars} ${score} נקודות`,
    `🔁 ${moves} מהלכים · 💡 ${hints} רמזים`,
    url,
  ].join('\n');
}
export async function copyShare(text) {
  try { if (navigator.share) { await navigator.share({ text }); return 'shared'; } } catch {}
  try { await navigator.clipboard.writeText(text); return 'copied'; } catch { return 'failed'; }
}
