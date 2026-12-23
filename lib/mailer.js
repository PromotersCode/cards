// שליחת מיילים מהשרת. שתי אפשרויות (מספיקה אחת):
//   1. Resend (מומלץ): RESEND_API_KEY — מפתח מ-resend.com (נשמר ב-Secret Manager בשם shop-resend-api-key).
//      בלי דומיין משלכם, Resend שולח רק לכתובת שאיתה נרשמתם — וזה בדיוק מה שצריך להתראות.
//   2. Gmail SMTP: SMTP_USER + SMTP_PASS ("סיסמת אפליקציה", נשמרת בשם shop-smtp-password).
// בלי אף אחת — לא נשלח מייל, וההודעה נשמרת רק בממשק הניהול.
const nodemailer = require('nodemailer');

const USER = process.env.SMTP_USER || '';
const PASS = (process.env.SMTP_PASS || '').replace(/\s+/g, ''); // גוגל מציגים את הסיסמה עם רווחים
const RESEND_KEY = process.env.RESEND_API_KEY && process.env.RESEND_API_KEY !== 'none' ? process.env.RESEND_API_KEY.trim() : '';
const smtpOn = !!USER && !!PASS && PASS !== 'none';
const enabled = !!RESEND_KEY || smtpOn;
const via = RESEND_KEY ? 'resend' : smtpOn ? 'smtp' : 'none';

const transport = smtpOn ? nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.gmail.com', port: 465, secure: true,
  auth: { user: USER, pass: PASS },
}) : null;

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// התראה לבעלי החנות על פנייה חדשה מטופס צור קשר
async function send({ fromName, to, replyTo, subject, text, html }) {
  if (RESEND_KEY) {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST', signal: AbortSignal.timeout(15000),
      headers: { Authorization: `Bearer ${RESEND_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: `${fromName.replace(/[<>"]/g, '')} <${process.env.RESEND_FROM || 'onboarding@resend.dev'}>`,
        to: [to], reply_to: replyTo || undefined, subject, text, html,
      }),
    });
    if (!res.ok) throw new Error(`Resend ${res.status}: ${(await res.text()).slice(0, 200)}`);
    return;
  }
  await transport.sendMail({ from: { name: fromName, address: USER }, to, replyTo: replyTo || undefined, subject, text, html });
}

async function notifyContact(msg) {
  const to = process.env.CONTACT_NOTIFY_EMAIL || process.env.CONTACT_EMAIL || USER;
  if (!enabled || !to) return false;
  const store = process.env.STORE_NAME || 'מנאטינג';
  const rows = [['שם', msg.name], ['טלפון', msg.phone], ['אימייל', msg.email]].filter(([, v]) => v);
  await send({
    fromName: store,
    to,
    replyTo: msg.email,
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

const { mani } = require('../public/mani');
const shekel = a => '₪' + (a / 100).toLocaleString('he-IL', { minimumFractionDigits: a % 100 ? 2 : 0, maximumFractionDigits: 2 });

// התראה לבעלי החנות על הזמנה ששולמה
async function notifyOrder(o, { test = false, adminUrl = '', pendingBit = false } = {}) {
  const to = process.env.ORDER_NOTIFY_EMAIL || process.env.CONTACT_NOTIFY_EMAIL || process.env.CONTACT_EMAIL || USER;
  if (!enabled || !to) return false;
  const store = process.env.STORE_NAME || 'מנאטינג';
  const method = { card: 'אשראי', bit: 'ביט', bitmanual: 'ביט (העברה ידנית)' }[o.payment_method] || o.payment_method || '';
  const prefix = test ? '[בדיקה] ' : '';
  const items = o.items || [];
  const money = [['סכום ביניים', o.subtotal], o.discount ? [`הנחה${o.coupon_code ? ` (${o.coupon_code})` : ''}`, -o.discount] : null,
    ['משלוח', o.shipping], ['סה"כ שולם', o.total]].filter(Boolean);
  const customer = [['שם', o.customer_name], ['טלפון', o.phone], ['אימייל', o.email], [o.delivery === 'pickup' ? '📍 מסירה' : 'כתובת', o.address], ['הערות', o.notes]].filter(([, v]) => v);

  const text = (pendingBit
    ? `הזמנה חדשה #${o.number} ממתינה לתשלום בביט: ${shekel(o.total)}.\nבדקו באפליקציית ביט שההעברה הגיעה, ואז סמנו "שולם" בממשק הניהול.\n\n`
    : `${prefix}הזמנה חדשה #${o.number} שולמה (${method})\n\n`) +
    items.map(i => `${i.name} × ${i.qty} — ${shekel(i.unit_price * i.qty)}`).join('\n') + '\n\n' +
    money.map(([k, v]) => `${k}: ${v < 0 ? '−' + shekel(-v) : v ? shekel(v) : 'חינם'}`).join('\n') + '\n\n' +
    customer.map(([k, v]) => `${k}: ${v}`).join('\n') + (adminUrl ? `\n\nממשק הניהול: ${adminUrl}` : '');

  const td = 'padding:6px 0;border-bottom:1px solid #eee';
  const html = `<div dir="rtl" style="font-family:Arial,sans-serif;font-size:15px;line-height:1.6;max-width:560px">
    ${test ? '<p style="background:#fff4d6;padding:8px 12px;border-radius:8px">🧪 הזמנת בדיקה (מצב סליקה מדומה), לא בוצע חיוב אמיתי</p>' : ''}
    ${pendingBit ? `<h2 style="color:#0fb5ae;margin:0 0 4px">🕓 הזמנה חדשה #${o.number} ממתינה לתשלום בביט</h2>
    <p style="background:#e4f6fd;padding:10px 14px;border-radius:10px;margin:0 0 16px">הלקוח התבקש להעביר <b>${shekel(o.total)}</b> בביט עם מספר ההזמנה בהערה.
      כשההעברה מופיעה באפליקציה, סמנו את ההזמנה "שולם" בממשק הניהול. רק אז המלאי יירד.</p>`
    : `<h2 style="color:#2bb673;margin:0 0 4px">🎉 מכירה חדשה! הזמנה #${o.number}</h2>
    <p style="color:#777;margin:0 0 16px">שולם ב${esc(method)}: <b style="color:#1e2a3a">${shekel(o.total)}</b></p>`}
    <table style="width:100%;border-collapse:collapse">
      ${items.map(i => `<tr><td style="${td}">${esc(i.name)} × ${i.qty}</td><td style="${td};text-align:left">${shekel(i.unit_price * i.qty)}</td></tr>`).join('')}
      ${money.map(([k, v], n) => `<tr><td style="padding:4px 0;${n === money.length - 1 ? 'font-weight:bold;font-size:17px' : 'color:#777'}">${esc(k)}</td>
        <td style="padding:4px 0;text-align:left;${n === money.length - 1 ? 'font-weight:bold;font-size:17px' : 'color:#777'}">${v < 0 ? '−' + shekel(-v) : v ? shekel(v) : 'חינם'}</td></tr>`).join('')}
    </table>
    <h3 style="margin:20px 0 6px">פרטי הלקוח למשלוח</h3>
    <table style="border-collapse:collapse">${customer.map(([k, v]) => `<tr><td style="padding:3px 0 3px 14px;color:#777;vertical-align:top">${k}</td><td style="white-space:pre-wrap"><b>${esc(v)}</b></td></tr>`).join('')}</table>
    ${adminUrl ? `<p style="margin-top:20px"><a href="${esc(adminUrl)}" style="background:#2bb673;color:#fff;padding:10px 20px;border-radius:999px;text-decoration:none;font-weight:bold">לממשק הניהול</a></p>` : ''}
  </div>`;

  await send({
    fromName: store, to, replyTo: o.email,
    subject: ((pendingBit ? `🕓 הזמנה #${o.number} ממתינה לתשלום בביט: ${shekel(o.total)} מ${o.customer_name}` : `${prefix}🎉 הזמנה חדשה #${o.number}: ${shekel(o.total)} מ${o.customer_name}`) + (o.delivery === 'pickup' ? ' · איסוף עצמי' : '')).replace(/[\r\n]+/g, ' ').slice(0, 150),
    text, html,
  });
  return true;
}

// קוד התחברות לחשבון המשחקים. שימו לב: ב-Resend בלי דומיין מאומת אפשר לשלוח רק לכתובת של בעל החשבון,
// ולכן כדי ששחקנים יקבלו קוד צריך לאמת את הדומיין ב-Resend ולהגדיר RESEND_FROM (למשל no-reply@menating.store)
async function sendLoginCode(to, code) {
  const store = process.env.STORE_NAME || 'מנאטינג';
  await send({
    fromName: store, to,
    subject: `קוד הכניסה שלך: ${code}`,
    text: `קוד הכניסה שלך למשחקים של ${store}: ${code}\nהקוד תקף ל-10 דקות. אם לא ביקשת קוד, אפשר להתעלם מהמייל.`,
    html: `<div dir="rtl" style="font-family:Arial,sans-serif;font-size:15px;line-height:1.6">
      <h2 style="color:#2bb673;margin:0 0 8px">קוד הכניסה שלך 🎲</h2>
      <p style="font-size:32px;letter-spacing:8px;font-weight:bold;background:#f4f7fb;border-radius:12px;padding:12px 18px;display:inline-block;direction:ltr">${esc(code)}</p>
      <p>מקלידים את הקוד באתר. הוא תקף ל-10 דקות.</p>
      <p style="color:#777;font-size:13px">אם לא ביקשת קוד, אפשר להתעלם מהמייל.</p></div>`,
  });
}

// התראה לבעלי האתר על רכישת מנוי
async function notifySubscription({ email, plan, adminUrl = '', test = false }) {
  const to = process.env.ORDER_NOTIFY_EMAIL || process.env.CONTACT_NOTIFY_EMAIL || process.env.CONTACT_EMAIL || USER;
  if (!enabled || !to) return false;
  const store = process.env.STORE_NAME || 'מנאטינג';
  await send({
    fromName: store, to, replyTo: email,
    subject: `${test ? '[בדיקה] ' : ''}🎮 מנוי חדש: ${plan.name} (${shekel(plan.price)}) מ${email}`.replace(/[\r\n]+/g, ' ').slice(0, 150),
    text: `מנוי ${plan.name} נרכש ב-${shekel(plan.price)} (${mani(plan.value)})\nמייל: ${email}${adminUrl ? `\n\nממשק הניהול: ${adminUrl}` : ''}`,
    html: `<div dir="rtl" style="font-family:Arial,sans-serif;font-size:15px;line-height:1.6">
      <h2 style="color:#2bb673;margin:0 0 8px">🎮 מנוי חדש למשחקים אונליין</h2>
      <p>מנוי <b>${esc(plan.name)}</b> נרכש ב-<b>${shekel(plan.price)}</b> (${mani(plan.value)}).</p>
      <p>מייל: <b>${esc(email)}</b></p>
      ${adminUrl ? `<p><a href="${esc(adminUrl)}" style="background:#2bb673;color:#fff;padding:10px 20px;border-radius:999px;text-decoration:none;font-weight:bold">לממשק הניהול</a></p>` : ''}</div>`,
  });
  return true;
}

module.exports = { enabled, via, notifyContact, notifyOrder, sendLoginCode, notifySubscription };
