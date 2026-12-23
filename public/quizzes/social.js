// עזרים משותפים לחידון החי ולחידון השבועי
export const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const $ = id => document.getElementById(id);
export async function api(url, { body, auth } = {}) {
  let r;
  try { r = await fetch(url, { method: body ? 'POST' : 'GET', headers: { 'content-type': 'application/json', ...(auth ? { 'x-player': `${auth.pid}.${auth.secret}` } : {}) }, body: body && JSON.stringify(body) }); }
  catch { throw Object.assign(new Error('אין חיבור לרשת. נסו שוב'), { status: 0 }); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.error || 'משהו השתבש, נסו שוב'), { status: r.status });
  return j;
}
export const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { localStorage.setItem(k, JSON.stringify(v)); },
  del(k) { localStorage.removeItem(k); },
};
export const myName = () => localStorage.getItem('quiz:name') || '';
export const saveName = n => localStorage.setItem('quiz:name', n);
// מחזיר הודעה להצגה, או ריק אם נפתח חלון השיתוף
export async function share(text) {
  if (navigator.share) { try { await navigator.share({ text }); return ''; } catch (e) { if (e?.name === 'AbortError') return ''; } }
  try { await navigator.clipboard.writeText(text); return 'ההודעה הועתקה. אפשר להדביק אותה בוואטסאפ.'; } catch { return text; }
}
// דירוג עם מקומות משותפים בשוויון
export function ranked(rows, val) {
  const r = [...rows].sort((a, b) => val(b) - val(a));
  let place = 0;
  return r.map((x, i) => { if (!i || val(x) !== val(r[i - 1])) place = i + 1; return { ...x, place }; });
}
export const medal = p => ['🥇', '🥈', '🥉'][p - 1] || p;
