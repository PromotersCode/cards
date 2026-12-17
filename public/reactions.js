// תגובות חיות לכל המשחקים באתר: בנק תגובות למהלך נכון ובנק למהלך שגוי.
// כל פעם נבחרת תגובה אחרת ("שקית" מעורבבת שנשמרת בדפדפן, משותפת לכל המשחקים),
// כך שגם במעבר בין משחקים לא חוזרים על אותה תגובה עד שכל הבנק נוצל.
// צלילים מסונתזים (Web Audio), בלי קבצים. אפשר להשתיק; מי שביקש "פחות תנועה" מקבל גרסה שקטה.
(function () {
  const SOUND_KEY = 'rx:sound';
  const ls = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch {} },
  };
  const soundOn = () => ls.get(SOUND_KEY) !== 'off' && ls.get('solo:sound') !== 'off';
  const setSound = on => { ls.set(SOUND_KEY, on ? 'on' : 'off'); ls.set('solo:sound', on ? 'on' : 'off'); };
  const calm = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // ───── צלילים ─────
  let ctx = null;
  function ac() {
    if (!soundOn()) return null;
    try { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume(); return ctx; } catch { return null; }
  }
  function noise(a, dur) {
    const b = a.createBuffer(1, Math.max(1, Math.floor(a.sampleRate * dur)), a.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const s = a.createBufferSource(); s.buffer = b; return s;
  }
  function tone(a, t, f, dur, type = 'sine', vol = .18, to) {
    const o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .01); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + .03);
  }
  function burst(a, t, dur, { type = 'bandpass', f = 1200, to, q = 1, vol = .4 } = {}) {
    const s = noise(a, dur), fl = a.createBiquadFilter(), g = a.createGain();
    fl.type = type; fl.frequency.setValueAtTime(f, t); if (to) fl.frequency.exponentialRampToValueAtTime(to, t + dur); fl.Q.value = q;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    s.connect(fl).connect(g).connect(a.destination); s.start(t); s.stop(t + dur + .02);
  }
  const S = {
    applause: (a, t, n = 7, len = .5) => { for (let i = 0; i < n; i++) burst(a, t + Math.random() * len, .11, { f: rnd(900, 2000), q: .9, vol: rnd(.2, .4) }); },
    chime: (a, t) => { tone(a, t, 1318, .5, 'sine', .15); tone(a, t + .08, 1760, .6, 'sine', .12); },
    fanfare: (a, t) => [523, 659, 784, 1047].forEach((f, i) => tone(a, t + i * .1, f, i === 3 ? .45 : .14, 'square', .07)),
    harp: (a, t) => [523, 659, 784, 988, 1175].forEach((f, i) => tone(a, t + i * .06, f, .5, 'triangle', .1)),
    stamp: (a, t) => { tone(a, t, 120, .18, 'sine', .4, 50); burst(a, t, .08, { type: 'lowpass', f: 800, vol: .3 }); },
    pops: (a, t) => { for (let i = 0; i < 4; i++) { const tt = t + i * .12 + Math.random() * .05; tone(a, tt, rnd(500, 900), .06, 'sine', .25, 150); burst(a, tt, .04, { f: 2500, vol: .2 }); } },
    coins: (a, t) => { for (let i = 0; i < 6; i++) { const tt = t + i * .07; tone(a, tt, 1975, .12, 'square', .04); tone(a, tt + .03, 2637, .16, 'square', .035); } },
    gliss: (a, t) => tone(a, t, 300, .6, 'triangle', .14, 1400),
    drum: (a, t) => { for (let i = 0; i < 10; i++) burst(a, t + i * .04, .05, { type: 'lowpass', f: 400, vol: .25 }); burst(a, t + .45, .5, { type: 'highpass', f: 5000, vol: .25 }); },
    bell: (a, t) => { tone(a, t, 880, .9, 'sine', .14); tone(a, t, 1320, .7, 'sine', .07); tone(a, t, 2200, .4, 'sine', .04); },
    whoosh: (a, t) => burst(a, t, .6, { f: 300, to: 3000, q: 2, vol: .35 }),
    sparkle: (a, t) => { for (let i = 0; i < 5; i++) tone(a, t + i * .05, rnd(2000, 3200), .12, 'sine', .06); },
    // שגיאות
    buzzer: (a, t) => { tone(a, t, 150, .35, 'sawtooth', .14, 70); burst(a, t, .45, { type: 'lowpass', f: 900, to: 60, vol: .5 }); },
    honk: (a, t) => { tone(a, t, 330, .22, 'square', .1); tone(a, t, 415, .22, 'square', .08); tone(a, t + .28, 330, .3, 'square', .1); tone(a, t + .28, 415, .3, 'square', .08); },
    siren: (a, t) => { for (let i = 0; i < 2; i++) { tone(a, t + i * .5, 700, .25, 'triangle', .12, 1000); tone(a, t + i * .5 + .25, 1000, .25, 'triangle', .12, 700); } },
    crash: (a, t) => { burst(a, t, .5, { type: 'highpass', f: 2500, vol: .45 }); for (let i = 0; i < 5; i++) tone(a, t + rnd(0, .3), rnd(2500, 4500), .08, 'sine', .05); },
    thud: (a, t) => tone(a, t, 90, .3, 'sine', .5, 40),
    thunder: (a, t) => { burst(a, t, .15, { type: 'highpass', f: 1500, vol: .4 }); burst(a, t + .1, 1.2, { type: 'lowpass', f: 300, to: 60, vol: .6 }); },
    whistle: (a, t) => { tone(a, t, 2300, .18, 'sine', .14); tone(a, t + .22, 2300, .45, 'sine', .14); },
    boing: (a, t) => { const o = a.createOscillator(), g = a.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(180, t); o.frequency.exponentialRampToValueAtTime(520, t + .08); o.frequency.exponentialRampToValueAtTime(140, t + .45);
      g.gain.setValueAtTime(.3, t); g.gain.exponentialRampToValueAtTime(.001, t + .5); o.connect(g).connect(a.destination); o.start(t); o.stop(t + .55); },
    trombone: (a, t) => [[392, 370], [370, 349], [349, 330], [330, 262]].forEach(([f, to], i) => tone(a, t + i * .32, f, i === 3 ? .7 : .3, 'sawtooth', .07, to)),
    slide: (a, t) => tone(a, t, 1400, .55, 'sine', .14, 200),
    crackle: (a, t) => { for (let i = 0; i < 14; i++) burst(a, t + rnd(0, .5), .02, { type: 'highpass', f: 4000, vol: .3 }); },
    beeps: (a, t) => { for (let i = 0; i < 3; i++) tone(a, t + i * .18, 240, .12, 'square', .08); },
    click: (a, t) => tone(a, t, 520, .05, 'square', .04),
  };
  const play = name => { const a = ac(); if (a && S[name]) try { S[name](a, a.currentTime + .01); } catch {} };

  // ───── שכבת אפקטים ─────
  function css() {
    if (document.getElementById('rx-css')) return;
    const st = document.createElement('style'); st.id = 'rx-css';
    st.textContent = `
#rx-layer{position:fixed;inset:0;pointer-events:none;z-index:9000;overflow:hidden}
#rx-layer>*{position:absolute;transform:translate(-50%,-50%);will-change:transform,opacity}
.rx-e{font-size:var(--s,2.4rem);line-height:1}
.rx-fly{animation:rx-fly var(--d,.9s) ease-out forwards}
@keyframes rx-fly{from{opacity:1}to{transform:translate(calc(-50% + var(--dx)),calc(-50% + var(--dy))) scale(var(--sc,.5)) rotate(var(--r,0deg));opacity:0}}
.rx-pop{animation:rx-pop var(--d,1s) ease-out forwards}
@keyframes rx-pop{0%{transform:translate(-50%,-50%) scale(.2);opacity:0}25%{transform:translate(-50%,-70%) scale(1.35);opacity:1}100%{transform:translate(-50%,-150%) scale(1);opacity:0}}
.rx-bounce{animation:rx-bounce 1.1s cubic-bezier(.3,1.6,.5,1) forwards}
@keyframes rx-bounce{0%{transform:translate(-50%,40%) scale(.1)}35%{transform:translate(-50%,-50%) scale(1.2)}55%{transform:translate(-50%,-50%) scale(1)}85%{opacity:1}100%{transform:translate(-50%,-60%) scale(1);opacity:0}}
.rx-rise{animation:rx-rise var(--d,2.2s) ease-in forwards}
@keyframes rx-rise{to{transform:translate(calc(-50% + var(--dx,0px)),-110vh) rotate(var(--r,0deg))}}
.rx-fall{animation:rx-fall var(--d,2.4s) ease-in forwards}
@keyframes rx-fall{to{transform:translate(calc(-50% + var(--dx,0px)),110vh) rotate(var(--r,0deg))}}
.rx-stamp{font:700 var(--s,2.2rem)/1 Rubik,system-ui,sans-serif;padding:.15em .5em;border:.12em solid currentColor;border-radius:.3em;animation:rx-stamp 1.3s ease-out forwards;background:rgba(255,255,255,.85);white-space:nowrap}
@keyframes rx-stamp{0%{transform:translate(-50%,-50%) scale(3) rotate(-14deg);opacity:0}18%{transform:translate(-50%,-50%) scale(1) rotate(-14deg);opacity:1}80%{opacity:1}100%{transform:translate(-50%,-50%) scale(1) rotate(-14deg);opacity:0}}
.rx-sign{animation:rx-stamp 1.4s ease-out forwards;filter:drop-shadow(0 6px 10px rgba(0,0,0,.35))}
.rx-cross{animation:rx-cross 1.8s linear forwards}
@keyframes rx-cross{from{transform:translate(-50%,-50%) translateX(55vw)}to{transform:translate(-50%,-50%) translateX(-60vw)}}
.rx-arc{width:min(70vw,320px);height:min(35vw,160px);border-radius:50% 50% 0 0/100% 100% 0 0;border:14px solid transparent;border-top-color:#e63946;box-shadow:inset 0 0 0 14px #f4a261,inset 0 0 0 28px #e9c46a,inset 0 0 0 42px #2a9d8f,inset 0 0 0 56px #457b9d;border-bottom:0;animation:rx-arc 1.6s ease-out forwards;clip-path:inset(0 100% 0 0)}
@keyframes rx-arc{40%{clip-path:inset(0 0 0 0);opacity:1}100%{clip-path:inset(0 0 0 0);opacity:0}}
.rx-flash{inset:0!important;transform:none!important;animation:rx-flash var(--d,.6s) ease-out forwards}
@keyframes rx-flash{0%,30%{opacity:var(--o,.8)}100%{opacity:0}}
.rx-edge{inset:0!important;transform:none!important;box-shadow:inset 0 0 0 0 transparent;animation:rx-edge .5s ease-in-out 3 alternate}
@keyframes rx-edge{from{box-shadow:inset 0 0 40px 10px rgba(220,30,30,.75)}to{box-shadow:inset 0 0 90px 30px rgba(40,90,255,.6)}}
.rx-frost{inset:0!important;transform:none!important;background:radial-gradient(circle,transparent 35%,rgba(190,230,255,.75));animation:rx-flash 1.4s ease-out forwards}
.rx-shake{animation:rx-shake .5s}
@keyframes rx-shake{0%,100%{transform:none}20%{transform:translateX(-8px)}40%{transform:translateX(8px)}60%{transform:translateX(-5px)}80%{transform:translateX(5px)}}
.rx-wobble{animation:rx-wobble .7s}
@keyframes rx-wobble{0%,100%{transform:none}15%{transform:scale(1.15,.8)}30%{transform:scale(.85,1.15)}45%{transform:scale(1.08,.92)}60%{transform:scale(.96,1.04)}}
.rx-glow{animation:rx-glow .9s}
@keyframes rx-glow{0%{box-shadow:0 0 0 0 rgba(47,160,90,.75)}100%{box-shadow:0 0 0 18px rgba(47,160,90,0)}}
.rx-dot{width:var(--w,10px);height:var(--w,10px);border-radius:50%;background:var(--c)}
.rx-conf{width:9px;height:14px;border-radius:2px;background:var(--c)}
#rx-toast{position:fixed;top:12px;left:50%;transform:translate(-50%,-160%);z-index:9100;max-width:min(560px,calc(100% - 24px));padding:10px 16px;border-radius:16px;color:#fff;display:grid;gap:2px;box-shadow:0 10px 30px rgba(0,0,0,.3);transition:transform .3s cubic-bezier(.2,1.4,.4,1);text-align:center;font-family:Rubik,system-ui,sans-serif;pointer-events:none}
#rx-toast.show{transform:translate(-50%,0)}
#rx-toast b{font-size:1.2rem}
#rx-toast.good{background:#2f7d4a}#rx-toast.bad{background:#b23a2a}
.rx-mute{position:fixed;bottom:12px;left:12px;z-index:8000;width:42px;height:42px;border-radius:50%;border:0;background:rgba(30,30,30,.65);color:#fff;font-size:1.1rem;cursor:pointer}
@media (prefers-reduced-motion:reduce){#rx-toast{transition:none}}`;
    document.head.appendChild(st);
  }
  function layer() {
    css();
    let l = document.getElementById('rx-layer');
    if (!l) { l = document.createElement('div'); l.id = 'rx-layer'; l.setAttribute('aria-hidden', 'true'); document.body.appendChild(l); }
    return l;
  }
  function add(cls, html, x, y, ms, vars) {
    const e = document.createElement('div'); e.className = cls; e.innerHTML = html || '';
    if (x != null) { e.style.left = x + 'px'; e.style.top = y + 'px'; }
    for (const k in vars || {}) e.style.setProperty(k, vars[k]);
    layer().appendChild(e); setTimeout(() => e.remove(), ms);
    return e;
  }
  const spray = (x, y, n, chars, { dist = [40, 110], dur = .9, size = '1.4rem' } = {}) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + rnd(-.2, .2), d = rnd(...dist);
      add('rx-e rx-fly', pick(chars), x, y, dur * 1000 + 50, { '--dx': Math.cos(a) * d + 'px', '--dy': Math.sin(a) * d + 'px', '--d': dur + 's', '--s': size, '--r': rnd(-180, 180) + 'deg' });
    }
  };
  const classOn = (el, cls, ms) => { if (!el) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); setTimeout(() => el.classList.remove(cls), ms); };
  const COLORS = ['#e63946', '#f4a261', '#2a9d8f', '#e9c46a', '#457b9d', '#9b5de5', '#2bb673'];

  // ───── בנק תגובות למהלך נכון ─────
  const GOOD = [
    { id: 'applause', title: ['כל הכבוד! 👏', 'מחיאות כפיים! 👏'], run(x, y, el) { play('applause'); add('rx-e rx-pop', '👏', x, y, 1000, { '--s': '3rem' }); spray(x, y, 10, ['✨', '⭐', '🌟']); classOn(el, 'rx-glow', 900); } },
    { id: 'fireworks', title: ['זיקוקים! 🎆', 'וואו! 🎆'], run(x, y) { play('whoosh'); setTimeout(() => play('pops'), 250);
        for (let b = 0; b < 3; b++) { const bx = x + rnd(-90, 90), by = y - rnd(30, 120);
          setTimeout(() => { for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, d = rnd(40, 80);
            add('rx-dot rx-fly', '', bx, by, 1000, { '--c': COLORS[(i + b) % COLORS.length], '--dx': Math.cos(a) * d + 'px', '--dy': Math.sin(a) * d + 'px', '--w': '8px', '--d': '.9s', '--sc': '.2' }); } }, b * 220); } } },
    { id: 'thumbs', title: ['אהבתי! 👍', 'בול! 👍'], run(x, y) { play('chime'); add('rx-e rx-bounce', '👍', x, y, 1150, { '--s': '4.5rem' }); } },
    { id: 'trophy', title: ['אלופים! 🏆', 'גביע! 🏆'], run(x, y) { play('fanfare'); add('rx-e rx-pop', '🏆', x, y, 1300, { '--s': '4rem', '--d': '1.3s' }); spray(x, y, 8, ['⭐'], { dist: [60, 100] }); } },
    { id: 'hearts', title: ['איזה יופי! ❤️', 'מתוק! ❤️'], run(x) { play('harp'); for (let i = 0; i < 16; i++) add('rx-e rx-rise', pick(['❤️', '💛', '💚', '💙', '💜']), x + rnd(-140, 140), innerHeight + 20, 2600, { '--s': rnd(1.2, 2.2) + 'rem', '--d': rnd(1.6, 2.5) + 's', '--dx': rnd(-60, 60) + 'px' }); } },
    { id: 'stamp', title: ['חותמת איכות! ✅'], run(x, y) { play('stamp'); add('rx-stamp', pick(['מצוין!', 'נכון!', 'מושלם!', 'יופי!']), x, y, 1300, { color: '#2f7d4a' }); } },
    { id: 'balloons', title: ['חגיגה! 🎈', 'מסיבה! 🎈'], run(x) { play('pops'); for (let i = 0; i < 9; i++) add('rx-e rx-rise', '🎈', x + rnd(-160, 160), innerHeight + 30, 2800, { '--s': rnd(2, 3) + 'rem', '--d': rnd(1.8, 2.7) + 's', '--r': rnd(-20, 20) + 'deg' }); } },
    { id: 'coins', title: ['ג׳קפוט! 🪙', 'קופה! 💰'], run(x) { play('coins'); for (let i = 0; i < 18; i++) add('rx-e rx-fall', pick(['🪙', '💰', '🪙']), x + rnd(-150, 150), -30, 2400, { '--s': rnd(1.3, 2) + 'rem', '--d': rnd(1.2, 2) + 's', '--r': rnd(-360, 360) + 'deg' }); } },
    { id: 'rainbow', title: ['כמו קשת בענן! 🌈'], run(x, y) { play('gliss'); add('rx-arc', '', x, y, 1700); spray(x, y - 40, 6, ['✨'], { dist: [70, 120] }); } },
    { id: 'dance', title: ['ריקוד ניצחון! 💃', 'יאללה! 🕺'], run(x, y) { play('drum'); ['💃', '🕺', '🎶'].forEach((c, i) => add('rx-e rx-bounce', c, x + (i - 1) * 70, y, 1150, { '--s': '3rem' })); } },
    { id: 'crown', title: ['מלך! 👑', 'מלכה! 👑'], run(x, y, el) { play('bell'); add('rx-e rx-bounce', '👑', x, y - 30, 1150, { '--s': '4rem' }); classOn(el, 'rx-glow', 900); } },
    { id: 'rocket', title: ['טסים קדימה! 🚀', 'טיל! 🚀'], run(x, y) { play('whoosh'); add('rx-e rx-cross', '🚀', innerWidth / 2, y, 1800, { '--s': '3.4rem' }); spray(x, y, 6, ['💨', '✨']); } },
    { id: 'sparkle', title: ['מבריק! ✨', 'נוצץ! 💎'], run(x, y, el) { play('sparkle'); spray(x, y, 14, ['💎', '✨', '💫'], { dist: [30, 90], size: '1.2rem' }); classOn(el, 'rx-glow', 900); } },
  ];

  // ───── בנק תגובות למהלך שגוי ─────
  const BAD = [
    { id: 'boom', title: ['אופס! 💥', 'בום! 💥'], run(x, y, el, shake) { play('buzzer');
        add('', '<svg viewBox="0 0 100 100" width="86" height="86"><polygon points="30,2 70,2 98,30 98,70 70,98 30,98 2,70 2,30" fill="#c62828" stroke="#fff" stroke-width="5"/><text x="50" y="60" font-size="24" font-weight="700" fill="#fff" text-anchor="middle" font-family="Rubik,sans-serif">עצור</text></svg>', x, y, 1400, { '--s': '1px' }).className = 'rx-sign';
        add('rx-e rx-pop', '💥', x, y, 800, { '--s': '4rem', '--d': '.8s' }); spray(x, y, 10, ['💥', '🔥', '💢']); classOn(shake, 'rx-shake', 600); } },
    { id: 'light', title: ['רמזור אדום! 🚦', 'עצרו רגע! 🚦'], run(x, y) { play('honk'); add('rx-e rx-bounce', '🚦', x, y, 1150, { '--s': '4rem' }); add('rx-flash', '', null, null, 600, { background: 'rgba(220,30,30,.25)' }); } },
    { id: 'siren', title: ['אזעקה! 🚨', 'ווי-וו! 🚨'], run(x, y) { play('siren'); add('rx-edge', '', null, null, 1600); add('rx-e rx-bounce', '🚨', x, y, 1150, { '--s': '3.5rem' }); } },
    { id: 'plate', title: ['טראח! 🍽️', 'נשבר! 🍽️'], run(x, y, el, shake) { play('crash'); add('rx-e rx-pop', '🍽️', x, y, 700, { '--s': '3rem', '--d': '.6s' }); spray(x, y, 12, ['🔺', '◆', '▲', '✦'], { dist: [50, 130], size: '1rem' }); classOn(shake, 'rx-shake', 600); } },
    { id: 'xstamp', title: ['לא נכון ❌'], run(x, y) { play('thud'); add('rx-stamp', '✗ טעות', x, y, 1300, { color: '#c62828' }); } },
    { id: 'storm', title: ['סערה! ⛈️', 'ברקים ורעמים! ⚡'], run(x, y) { play('thunder'); add('rx-flash', '', null, null, 500, { background: '#fff', '--o': '.85', '--d': '.45s' }); add('rx-e rx-bounce', '⛈️', x, y - 20, 1150, { '--s': '4rem' }); spray(x, y, 5, ['⚡', '💧'], { dist: [40, 80] }); } },
    { id: 'card', title: ['כרטיס צהוב! 🟨', 'שריקה! 🟨'], run(x, y) { play('whistle'); add('rx-e rx-bounce', '🟨', x + 25, y, 1150, { '--s': '3.6rem' }); add('rx-e rx-pop', '😤', x - 35, y, 1000, { '--s': '2.6rem' }); } },
    { id: 'boing', title: ['בוינג! 🫨', 'קפץ החוצה! 🫨'], run(x, y, el, shake) { play('boing'); classOn(el || shake, 'rx-wobble', 700); add('rx-e rx-pop', '🫨', x, y, 1000, { '--s': '3rem' }); } },
    { id: 'trombone', title: ['וואה-וואה… 🎺', 'אוי ואבוי 🤦'], run(x, y) { play('trombone'); add('rx-e rx-bounce', '🤦', x, y, 1150, { '--s': '4rem' }); } },
    { id: 'banana', title: ['החלקה! 🍌', 'אופסי! 🍌'], run(x, y, el, shake) { play('slide'); add('rx-e rx-fly', '🍌', x, y, 900, { '--s': '3rem', '--dx': '-80px', '--dy': '60px', '--r': '-200deg', '--sc': '1' }); classOn(shake, 'rx-shake', 600); } },
    { id: 'freeze', title: ['קפוא! 🧊', 'ברררר… 🥶'], run(x, y) { play('crackle'); add('rx-frost', '', null, null, 1400); add('rx-e rx-bounce', '🥶', x, y, 1150, { '--s': '3.6rem' }); } },
    { id: 'noentry', title: ['אין כניסה! ⛔', 'חסום! ⛔'], run(x, y, el, shake) { play('beeps'); add('rx-e rx-bounce', '⛔', x, y, 1150, { '--s': '4rem' }); classOn(shake, 'rx-shake', 600); } },
  ];

  const PRAISE = ['איזה ראש!', 'רואים שאתם מבינים עניין', 'ככה עושים את זה!', 'בדיוק במקום', 'חד כמו תער', 'תותחים!', 'שיחקתם אותה', 'מקצוענים', 'עוד אחד כזה ואתם אלופים', 'אין עליכם'];
  const OOPS = ['קורה לטובים ביותר', 'נסו שוב, אתם קרובים', 'רגע, תחשבו שוב', 'לא נורא, ממשיכים', 'כמעט!', 'בפעם הבאה זה ייכנס', 'שווה לבדוק שוב את הרמזים', 'אל תוותרו!'];

  // "שקית": תגובה אחרת בכל פעם, משותפת לכל המשחקים
  function next(bank, key) {
    let bag = [];
    try { bag = JSON.parse(ls.get(key) || '[]').filter(i => i < bank.length); } catch {}
    if (!bag.length) { bag = bank.map((_, i) => i).sort(() => Math.random() - .5); const last = Number(ls.get(key + ':last')); if (bag[0] === last && bag.length > 1) bag.push(bag.shift()); }
    const i = bag.shift(); ls.set(key, JSON.stringify(bag)); ls.set(key + ':last', String(i));
    return bank[i];
  }

  let toastT;
  function toast(kind, title, text) {
    css();
    let t = document.getElementById('rx-toast');
    if (!t) { t = document.createElement('div'); t.id = 'rx-toast'; t.setAttribute('role', 'status'); t.setAttribute('aria-live', 'assertive'); document.body.appendChild(t); }
    t.className = kind; t.innerHTML = `<b>${title}</b>${text ? `<span>${text}</span>` : ''}`;
    void t.offsetWidth; t.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), kind === 'bad' ? 3400 : 2300);
  }
  const centerOf = el => { const r = el && el.getBoundingClientRect && el.getBoundingClientRect(); return r && r.width ? [r.left + r.width / 2, r.top + r.height / 2] : [innerWidth / 2, innerHeight / 2]; };

  // el: איפה זה קרה. text: מה בדיוק (HTML בטוח). opts.quiet: בלי טוסט. opts.shake: מה לנער. opts.raw: טקסט רגיל שצריך להימלט
  function react(kind, el, text, opts = {}) {
    const bank = kind === 'good' ? GOOD : BAD, r = next(bank, 'rx:bag:' + kind);
    const [x, y] = centerOf(el);
    if (opts.raw) text = esc(text);
    if (!opts.quiet) toast(kind, pick(r.title), text || pick(kind === 'good' ? PRAISE : OOPS));
    if (calm()) { play(kind === 'good' ? 'chime' : 'beeps'); return r.id; }
    try { r.run(x, y, el, opts.shake || el); } catch {}
    return r.id;
  }

  function win(text) {
    play('applause'); setTimeout(() => { const a = ac(); if (a) { S.applause(a, a.currentTime, 40, 2.2); S.fanfare(a, a.currentTime); } }, 10);
    toast('good', '🎉 ניצחון! כל הכבוד!', text || '');
    if (calm()) return;
    for (let i = 0; i < 120; i++) add('rx-conf rx-fall', '', Math.random() * innerWidth, -20, 3800, { '--c': COLORS[i % COLORS.length], '--dx': rnd(-100, 100) + 'px', '--r': rnd(-720, 720) + 'deg', '--d': rnd(2.2, 3.4) + 's', 'animation-delay': rnd(0, .8) + 's' });
  }

  // כפתור השתקה צף, למשחקים שאין להם כפתור משלהם
  function muteButton() {
    css();
    if (document.querySelector('.rx-mute')) return;
    const b = document.createElement('button'); b.className = 'rx-mute'; b.type = 'button';
    const set = () => { b.textContent = soundOn() ? '🔊' : '🔇'; b.setAttribute('aria-label', soundOn() ? 'השתקת צלילים' : 'הפעלת צלילים'); b.setAttribute('aria-pressed', String(soundOn())); };
    b.onclick = () => { setSound(!soundOn()); set(); if (soundOn()) play('click'); };
    set(); document.body.appendChild(b);
  }

  window.Reactions = {
    good: (el, text, opts) => react('good', el, text, opts),
    bad: (el, text, opts) => react('bad', el, text, opts),
    win, toast, play, soundOn, setSound, muteButton,
    banks: { good: GOOD.map(r => r.id), bad: BAD.map(r => r.id) },
  };
})();
