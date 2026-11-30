// שליחת מיילים מהשרת דרך Gmail (SMTP). צריך:
//   SMTP_USER — כתובת ה-Gmail שממנה נשלח (למשל holechliklaf@gmail.com)
//   SMTP_PASS — "סיסמת אפליקציה" של אותו חשבון (נשמרת ב-Secret Manager בשם shop-smtp-password)
// בלי שניהם — לא נשלח מייל, וההודעה נשמרת רק בממשק הניהול.
const nodemailer = require('nodemailer');

const USER = process.env.SMTP_USER || '';
const PASS = (process.env.SMTP_PASS || '').replace(/\s+/g, ''); // גוגל מציגים את הסיסמה עם רווחים
const enabled = !!USER && !!PASS && PASS !== 'none';

const transport = enabled ? nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.gmail.com', port: 465, secure: true,
  auth: { user: USER, pass: PASS },
}) : null;

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// התראה לבעלי החנות על פנייה חדשה מטופס צור קשר
async function notifyContact(msg) {
  const to = process.env.CONTACT_NOTIFY_EMAIL || process.env.CONTACT_EMAIL || USER;
  if (!enabled || !to) return false;
  const store = process.env.STORE_NAME || 'חנות קלפים';
  const rows = [['שם', msg.name], ['טלפון', msg.phone], ['אימייל', msg.email]].filter(([, v]) => v);
  await transport.sendMail({
    from: { name: store, address: USER },
    to,
    replyTo: msg.email || undefined,
    subject: `פנייה חדשה מהאתר: ${msg.name}`.replace(/[\r\n]+/g, ' ').slice(0, 150),
    text: rows.map(([k, v]) => `${k}: ${v}`).join('\n') + `\n\n${msg.message}`,
    html: `<div dir="rtl" style="font-family:Arial,sans-serif;font-size:15px;line-height:1.6">
      <h2 style="color:#2bb673;margin:0 0 12px">פנייה חדשה מהאתר 🎲</h2>
      <table style="border-collapse:collapse">${rows.map(([k, v]) => `<tr><td style="padding:3px 0 3px 14px;color:#777">${k}</td><td><b>${esc(v)}</b></td></tr>`).join('')}</table>
      <p style="background:#f4f7fb;border-radius:10px;padding:14px;white-space:pre-wrap">${esc(msg.message)}</p>
      <p style="color:#777;font-size:13px">${msg.email ? 'אפשר להשיב ישירות למייל הזה והתשובה תגיע ללקוח.' : 'הלקוח לא השאיר אימייל, חזרו אליו בטלפון.'} הפנייה שמורה גם בממשק הניהול, בלשונית "פניות".</p>
    </div>`,
  });
  return true;
}

module.exports = { enabled, notifyContact };
