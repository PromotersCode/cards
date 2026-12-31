// קישור לסרטון של מוצר: יוטיוב (רגיל, קצר, שיתוף) או Vimeo. מחזיר כתובת לנגן מוטמע, או null אם הקישור לא מוכר
function parseVideo(link) {
  let u; try { u = new URL(String(link || '').trim()); } catch { return null; }
  if (!/^https?:$/.test(u.protocol)) return null;
  const host = u.hostname.replace(/^(www|m|music)\./, ''), parts = u.pathname.split('/').filter(Boolean);
  let id = null;
  if (host === 'youtu.be') id = parts[0];
  else if (host === 'youtube.com' || host === 'youtube-nocookie.com') id = parts[0] === 'watch' ? u.searchParams.get('v') : ['shorts', 'embed', 'live'].includes(parts[0]) ? parts[1] : null;
  else if (host === 'vimeo.com' || host === 'player.vimeo.com') {
    const at = parts.findIndex(p => /^\d{5,12}$/.test(p)); if (at < 0) return null;
    // סרטון לא רשום ב-Vimeo דורש גם את הקוד הנוסף שבקישור
    const h = u.searchParams.get('h') || parts[at + 1];
    return { embed: `https://player.vimeo.com/video/${parts[at]}?autoplay=1&dnt=1${/^[a-f0-9]{6,20}$/.test(h || '') ? '&h=' + h : ''}`, vertical: false };
  }
  if (!/^[\w-]{11}$/.test(id || '')) return null;
  return { embed: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1`, vertical: parts[0] === 'shorts' };
}
module.exports = { parseVideo };
