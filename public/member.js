// חשבון המנוי למשחקים אונליין: הטוקן נשמר בדפדפן ונשלח בכותרת x-member.
// אם השרת עונה need=login או need=balance, שולחים לעמוד החשבון וחוזרים לאותו מקום אחרי הכניסה או הקנייה.
const Member = {
  token() { try { return localStorage.getItem('member:token') || ''; } catch { return ''; } },
  email() { try { return localStorage.getItem('member:email') || ''; } catch { return ''; } },
  save(token, email) { try { localStorage.setItem('member:token', token); localStorage.setItem('member:email', email); } catch {} },
  clear() { try { localStorage.removeItem('member:token'); localStorage.removeItem('member:email'); } catch {} },
  headers() { const t = Member.token(); return t ? { 'x-member': t } : {}; },
  // מחזיר true אם טיפל בשגיאה (מעבר לעמוד החשבון)
  handle(err) {
    if (!err || !err.need) return false;
    if (err.need === 'login') Member.clear();
    const next = encodeURIComponent(location.pathname + location.search);
    location.href = `/account.html?next=${next}${err.need === 'balance' ? '&need=balance' : ''}`;
    return true;
  },
};

// קישור "החשבון שלי" בדפי המשחק מציג את היתרה כשמחוברים
(() => {
  if (typeof document === 'undefined' || !Member.token()) return;
  let me = null;
  const paint = () => {
    const a = document.getElementById('acc-link');
    if (!a || !me || a.dataset.done) return;
    a.dataset.done = 1;
    a.textContent = `👤 היתרה שלי: ₪${(me.balance / 100).toLocaleString('he-IL', { maximumFractionDigits: 2 })}`;
  };
  fetch('/api/member/me', { headers: Member.headers() }).then(r => r.ok ? r.json() : null).then(m => { me = m; paint(); }).catch(() => {});
  new MutationObserver(paint).observe(document.documentElement, { childList: true, subtree: true });
})();
