// התחברות לממשק הניהול: סיסמה מקובץ .env ועוגייה חתומה (HMAC).
const crypto = require('crypto');

// בענן יש כמה שרתים במקביל, ולכן חובה מפתח קבוע (מגיע מ-Secret Manager)
if (!process.env.SESSION_SECRET && process.env.K_SERVICE) console.error('SESSION_SECRET חסר — ההתחברות לניהול לא תישמר בין שרתים');
const SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const PASSWORD = process.env.ADMIN_PASSWORD || '';
const MAX_AGE_MS = 7 * 24 * 3600 * 1000;
// Firebase Hosting (הדומיין) מעביר לשרת רק עוגייה בשם __session, אז זה השם
const COOKIE = '__session';

const attempts = new Map(); // הגנה פשוטה מניחוש סיסמה

function sign(payload) { return crypto.createHmac('sha256', SECRET).update(payload).digest('base64url'); }

function safeEqual(a, b) {
  const ba = Buffer.from(String(a)), bb = Buffer.from(String(b));
  return ba.length === bb.length && crypto.timingSafeEqual(ba, bb);
}

function readCookie(req, name) {
  const m = (req.headers.cookie || '').split(';').map(s => s.trim()).find(s => s.startsWith(name + '='));
  return m ? decodeURIComponent(m.slice(name.length + 1)) : null;
}

function login(req, res) {
  const ip = req.ip;
  const a = attempts.get(ip) || { n: 0, until: 0 };
  if (Date.now() < a.until) return res.status(429).json({ error: 'יותר מדי ניסיונות. נסה שוב בעוד כמה דקות.' });
  if (!PASSWORD) return res.status(500).json({ error: 'ADMIN_PASSWORD לא הוגדר בקובץ .env' });

  if (!safeEqual(req.body?.password || '', PASSWORD)) {
    a.n += 1; if (a.n >= 5) { a.until = Date.now() + 10 * 60 * 1000; a.n = 0; }
    attempts.set(ip, a);
    return res.status(401).json({ error: 'סיסמה שגויה' });
  }
  attempts.delete(ip);
  const exp = Date.now() + MAX_AGE_MS;
  const value = `${exp}.${sign(String(exp))}`;
  const secure = (process.env.BASE_URL || '').startsWith('https') ? '; Secure' : '';
  res.setHeader('Set-Cookie', `${COOKIE}=${value}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${MAX_AGE_MS / 1000}${secure}`);
  res.json({ ok: true });
}

function logout(req, res) {
  res.setHeader('Set-Cookie', `${COOKIE}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0`);
  res.json({ ok: true });
}

function isAdmin(req) {
  const v = readCookie(req, COOKIE);
  if (!v) return false;
  const [exp, sig] = v.split('.');
  return !!sig && safeEqual(sig, sign(exp)) && Number(exp) > Date.now();
}

function requireAdmin(req, res, next) {
  if (!isAdmin(req)) return res.status(401).json({ error: 'נדרשת התחברות' });
  next();
}

module.exports = { login, logout, requireAdmin, isAdmin };
