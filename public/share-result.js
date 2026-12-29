// שיתוף תוצאה בסוף משחק קבוצתי: פותח בהתלהבות, מראה את הטבלה ומזמין לשחק
window.ShareResult = (() => {
  const amount = (n, unit) => (n === 1 ? (unit === 'קלפים' ? 'קלף אחד' : 'נקודה אחת') : `${n} ${unit}`);
  const medal = i => ['👑', '🥈', '🥉'][i] || '▫️';
  // extra: שורה על מה שהיה במשחק, אחרי הטבלה (לא חובה)
  // players: [{name, score, me}] ; game: שם המשחק ; unit: נקודות / קלפים
  function text({ game, icon = '🎲', players, unit = 'נקודות', url, extra }) {
    const sorted = [...players].sort((a, b) => b.score - a.score);
    const top = sorted[0]?.score, myIdx = sorted.findIndex(p => p.me), me = sorted[myIdx];
    const tie = sorted.filter(p => p.score === top).length > 1;
    let open;
    if (me && me.score === top && !tie) open = `🏆 יש!!! ניצחתי ב${game} עם ${amount(me.score, unit)}!`;
    else if (me && me.score === top) open = `🤝 איזה מותח! סיימנו בתיקו על המקום הראשון ב${game}, ${amount(me.score, unit)}!`;
    else if (myIdx === 1) open = `🥈 איזה משחק! הגעתי למקום השני ב${game} עם ${amount(me.score, unit)}!`;
    else open = `🎉 איזה כיף היה! שיחקנו ${game} ${icon} ו${sorted[0].name} ניצח/ה.`;
    const table = sorted.slice(0, 5).map((p, i) => `${medal(i)} ${p.name}${p.me ? ' (אני)' : ''}: ${p.score}`).join('\n');
    return `${open}\n\n${table}${extra ? `\n\n${extra}` : ''}\n\n👈 גם אתם רוצים? פותחים שולחן, שולחים קוד לחברים, וכל אחד משחק מהטלפון שלו:\n${url}\n\n🃏 עוד משחקים, קלפים ומתנות באתר מנאטינג:\n${location.origin}/`;
  }
  async function share(t) {
    try { if (navigator.share) { await navigator.share({ text: t }); return 'shared'; } } catch (e) { if (e && e.name === 'AbortError') return 'cancelled'; }
    try { await navigator.clipboard.writeText(t); return 'copied'; } catch { return 'failed'; }
  }
  const buttons = () => `<div class="row-btns share-row"><button class="btn" data-share-result>📤 שיתוף התוצאה</button><a class="btn" data-share-wa target="_blank" rel="noopener" style="text-decoration:none">💬 וואטסאפ</a></div>`;
  // מחבר את הכפתורים בתוך root לטקסט
  function wire(root, t) {
    const b = root.querySelector('[data-share-result]'), w = root.querySelector('[data-share-wa]');
    if (w) w.href = 'https://wa.me/?text=' + encodeURIComponent(t);
    if (b) b.onclick = async () => {
      const r = await share(t);
      b.textContent = r === 'copied' ? '✓ הועתק, אפשר להדביק' : r === 'shared' ? '✓ שותף' : r === 'failed' ? '📤 שיתוף התוצאה' : b.textContent;
      if (r === 'failed') prompt('העתיקו את ההודעה:', t);
    };
  }
  return { text, share, buttons, wire };
})();
