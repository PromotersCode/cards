// עזרים משותפים לצד הלקוח של משחקי המעבדה
export const h = (tag, props = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'html') e.innerHTML = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat()) if (c != null && c !== false) e.append(c.nodeType ? c : document.createTextNode(c));
  return e;
};
export const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// שעון השרת: מפרש הפרש בין השעון של המכשיר לשעון השרת, כדי שספירה לאחור תהיה זהה לכולם
let skew = 0;
export const syncClock = serverNow => { skew = serverNow - Date.now(); };
export const serverNow = () => Date.now() + skew;
export const secondsLeft = at => Math.max(0, Math.ceil((at - serverNow()) / 1000));
export function playerDot(p) { return h('span', { class: 'dot', style: `background:${p.color}` }); }
export function scoreboard(players, rows, meIdx) {
  return h('div', {}, players.map((p, i) => h('div', { class: 'pl' + (i === meIdx ? ' me' : '') }, playerDot(p), h('b', {}, p.name), ...(rows[i] || []))));
}
