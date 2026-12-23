// ״מצאת טעות?״ בתחתית כל שאלה: פותח מייל לכתובת החנות עם שם החידון ונוסח השאלה.
// הכתובת מגיעה מהגדרות האתר (CONTACT_EMAIL). עד שהיא נטענת, או אם אין כזאת, הקישור מוביל לטופס יצירת הקשר.
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const clip = (s, n) => { const c = [...String(s || '')]; return c.length > n ? c.slice(0, n).join('') + '…' : c.join(''); };
export const FALLBACK = '/#contact';
export function mailQuery(title, q) {
  const body = [`חידון: ${title}`, q.ref ? `נושא: ${q.ref}` : null, q.verse ? `קטע: ${clip(q.verse, 120)}` : null, `שאלה: ${clip(q.q, 250)}`, '', 'מה הטעות:', ''].filter(x => x != null);
  return `subject=${encodeURIComponent('טעות בשאלה: ' + title)}&body=${encodeURIComponent(body.join('\r\n'))}`;
}
let email = '';
const href = query => (email ? `mailto:${email}?${query}` : FALLBACK);
export const reportHtml = (title, q) => { const m = mailQuery(title, q); return `<p class="report"><a href="${esc(href(m))}" data-mail="${esc(m)}">מצאת טעות? שלח לנו מייל ✉️</a></p>`; };
if (typeof document !== 'undefined') fetch('/api/config').then(r => r.json()).then(c => {
  email = c.contact?.email || '';
  document.querySelectorAll('.report a').forEach(a => { a.href = href(a.dataset.mail); });
}).catch(() => { /* נשאר הקישור לטופס יצירת הקשר */ });
