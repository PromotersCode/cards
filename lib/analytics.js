// Google Analytics: מזהה המדידה נקבע בממשק הניהול (settings/analytics). בלי מזהה, האתר לא טוען שום קוד של גוגל.
const fs = require('fs');
const path = require('path');
const store = require('./store');

const ID = /^G-[A-Z0-9]{6,14}$/;
let cache = null, cachedAt = 0, client = null;
async function get() {
  if (cache && Date.now() - cachedAt < 30000) return cache;
  let id = '';
  try { id = String((await store.getSettings('analytics'))?.id || ''); } catch (e) { console.error('[analytics]', e.message); }
  cache = { id: ID.test(id) ? id : '' }; cachedAt = Date.now();
  return cache;
}
async function save(b = {}) {
  const id = String(b.id || '').trim().toUpperCase();
  if (id && !ID.test(id)) throw Object.assign(new Error('מזהה המדידה צריך להתחיל ב-G- ואחריו אותיות באנגלית ומספרים, למשל G-AB12CD34EF'), { isUser: true });
  await store.saveSettings('analytics', { id, updated_at: new Date().toISOString() });
  cache = null;
  return get();
}
// הקוד שכל עמוד טוען מ-/ga.js
async function script() {
  const { id } = await get();
  if (!id) return '/* המדידה כבויה */';
  client ??= fs.readFileSync(path.join(__dirname, 'analytics-client.js'), 'utf8');
  return client.replace("'__GA_ID__'", JSON.stringify(id));
}
module.exports = { get, save, script };
