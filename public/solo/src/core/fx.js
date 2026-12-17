// משוב חי: צלילים (מסונתזים, בלי קבצים) ואנימציות. כל הצלילים אפשר להשתיק, והאנימציות
// מתקצרות למי שביקש פחות תנועה במערכת.
const KEY = 'solo:sound';
let ctx = null;
export const soundOn = () => { try { return localStorage.getItem(KEY) !== 'off'; } catch { return true; } };
export const setSound = on => { try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch {} };
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function ac() {
  if (!soundOn()) return null;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  } catch { return null; }
}
function noise(a, dur) {
  const b = a.createBuffer(1, Math.floor(a.sampleRate * dur), a.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const s = a.createBufferSource(); s.buffer = b; return s;
}
// מחיאת כף אחת: פרץ רעש קצר דרך מסנן
function clap(a, t, vol = .5) {
  const s = noise(a, .12), f = a.createBiquadFilter(), g = a.createGain();
  f.type = 'bandpass'; f.frequency.value = 1100 + Math.random() * 900; f.Q.value = .9;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .004); g.gain.exponentialRampToValueAtTime(.001, t + .11);
  s.connect(f).connect(g).connect(a.destination); s.start(t); s.stop(t + .13);
}
function tone(a, t, freq, dur, type = 'sine', vol = .2, to) {
  const o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + .02);
}

export const sounds = {
  // כמה מחיאות כפיים קצרות
  good() { const a = ac(); if (!a) return; const t = a.currentTime;
    for (let i = 0; i < 6; i++) clap(a, t + i * .07 + Math.random() * .03, .35);
    tone(a, t, 660, .12, 'triangle', .12); tone(a, t + .1, 880, .18, 'triangle', .12); },
  // באזר + בום עמום
  bad() { const a = ac(); if (!a) return; const t = a.currentTime;
    tone(a, t, 150, .35, 'sawtooth', .16, 70);
    const s = noise(a, .5), f = a.createBiquadFilter(), g = a.createGain();
    f.type = 'lowpass'; f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(60, t + .45);
    g.gain.setValueAtTime(.6, t); g.gain.exponentialRampToValueAtTime(.001, t + .5);
    s.connect(f).connect(g).connect(a.destination); s.start(t); s.stop(t + .5); },
  // תשואות ארוכות + מנגינת ניצחון
  win() { const a = ac(); if (!a) return; const t = a.currentTime;
    for (let i = 0; i < 45; i++) clap(a, t + Math.random() * 2.2, .25 + Math.random() * .2);
    [523, 659, 784, 1047].forEach((f, i) => tone(a, t + i * .13, f, .35, 'triangle', .14)); },
  click() { const a = ac(); if (!a) return; tone(a, a.currentTime, 520, .05, 'square', .04); },
};

const GOOD = ['יפה מאוד! 👏', 'כל הכבוד! 👏', 'בדיוק! ✨', 'אלוף! 🏆', 'מעולה! 🌟', 'יש! 🙌'];
const BAD = ['אופס! 🛑', 'רגע, עצור! 🛑', 'לא מסתדר… 🛑', 'הופה! 🛑'];
const pick = a => a[Math.floor(Math.random() * a.length)];

function layer() {
  let l = document.getElementById('fx-layer');
  if (!l) { l = document.createElement('div'); l.id = 'fx-layer'; l.setAttribute('aria-hidden', 'true'); document.body.appendChild(l); }
  return l;
}
const centerOf = el => { const r = el?.getBoundingClientRect(); return r ? [r.left + r.width / 2, r.top + r.height / 2] : [innerWidth / 2, innerHeight / 2]; };
function at(cls, html, x, y, ms) {
  const e = document.createElement('div'); e.className = cls; e.innerHTML = html;
  e.style.left = x + 'px'; e.style.top = y + 'px';
  layer().appendChild(e); setTimeout(() => e.remove(), ms);
  return e;
}

// הודעה צפה (טוסט) בראש המסך
let toastT;
export function toast(kind, title, text) {
  let t = document.getElementById('fx-toast');
  if (!t) { t = document.createElement('div'); t.id = 'fx-toast'; t.setAttribute('role', 'status'); t.setAttribute('aria-live', 'assertive'); document.body.appendChild(t); }
  t.className = 'fx-toast ' + kind; t.innerHTML = `<b>${title}</b>${text ? `<span>${text}</span>` : ''}`;
  void t.offsetWidth; t.classList.add('show');
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), kind === 'bad' ? 3600 : 2200);
}

export function good(el, text) {
  sounds.good();
  toast('good', pick(GOOD), text);
  if (calm()) return;
  const [x, y] = centerOf(el);
  at('fx-pop', '👏', x, y, 900);
  for (let i = 0; i < 10; i++) {
    const s = at('fx-spark', pick(['✨', '⭐', '🌟']), x, y, 900);
    const ang = (i / 10) * Math.PI * 2, d = 50 + Math.random() * 40;
    s.style.setProperty('--dx', Math.cos(ang) * d + 'px'); s.style.setProperty('--dy', Math.sin(ang) * d + 'px');
  }
  el?.classList.add('fx-glow'); setTimeout(() => el?.classList.remove('fx-glow'), 900);
}

export function bad(el, text, shakeEl) {
  sounds.bad();
  toast('bad', pick(BAD), text);
  const [x, y] = centerOf(el);
  at('fx-stop', '<svg viewBox="0 0 100 100" width="90" height="90"><polygon points="30,2 70,2 98,30 98,70 70,98 30,98 2,70 2,30" fill="#c62828" stroke="#fff" stroke-width="5"/><text x="50" y="60" font-size="24" font-weight="700" fill="#fff" text-anchor="middle" font-family="Rubik, sans-serif">עצור</text></svg>', x, y - 10, 1500);
  if (calm()) return;
  at('fx-boom', '💥', x, y, 800);
  for (let i = 0; i < 12; i++) {
    const s = at('fx-spark', pick(['💥', '🔥', '💢']), x, y, 800);
    const ang = Math.random() * Math.PI * 2, d = 40 + Math.random() * 70;
    s.style.setProperty('--dx', Math.cos(ang) * d + 'px'); s.style.setProperty('--dy', Math.sin(ang) * d + 'px');
  }
  const sh = shakeEl || el; sh?.classList.add('fx-shake'); setTimeout(() => sh?.classList.remove('fx-shake'), 600);
}

export function celebrate() {
  sounds.win();
  if (calm()) return;
  const colors = ['#e63946', '#f4a261', '#2a9d8f', '#e9c46a', '#457b9d', '#8a5a2b', '#3f6b4f'];
  for (let i = 0; i < 120; i++) {
    const c = at('fx-confetti', '', Math.random() * innerWidth, -20, 3600);
    c.style.background = colors[i % colors.length];
    c.style.setProperty('--dx', (Math.random() * 200 - 100) + 'px');
    c.style.setProperty('--rot', (Math.random() * 720 - 360) + 'deg');
    c.style.animationDelay = Math.random() * .8 + 's';
    c.style.animationDuration = 2.2 + Math.random() * 1.2 + 's';
  }
}
