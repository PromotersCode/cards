// עולים לירושלים: צד הלקוח. תצוגת כביש בגוף ראשון (Three.js מ-CDN, נטען דינמית):
// כביש שמתקרב לצומת עם שלטי פנייה שמאלה/ישר/ימינה בלי יעד, וירושלים באופק באמצע.
// הזרימה: קודם עונים נכון, ורק אז בוחרים פנייה — ורק אחרי הבחירה מתגלה אם התקרבנו.
// השרת קובע הכול: כאן רק מציגים את ה-view ושולחים פעולות.
import { h, secondsLeft, scoreboard } from './common.js';

// כיווני פנייה: שמאלה = שמאלה פיזית על המסך, גם בממשק RTL
const DIRS = {
  left: { arrow: '⬅️', sign: '←', label: 'שמאלה', side: -1 },
  straight: { arrow: '⬆️', sign: '↑', label: 'ישר', side: 0 },
  right: { arrow: '➡️', sign: '→', label: 'ימינה', side: 1 },
};
const DIR_ORDER = ['left', 'straight', 'right'];

function loadThree() {
  if (window.THREE) return Promise.resolve(window.THREE);
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = '/vendor/three-r128.min.js';
    s.onload = () => resolve(window.THREE);
    s.onerror = reject;
    document.head.append(s);
  });
}

export default function mount(root, ctx) {
  let v = null, data = null, lastVersion = -1;
  const info = h('div', { class: 'row', style: 'margin:8px 0;flex-wrap:wrap;gap:6px' });
  const sceneBox = h('div', {
    style: 'position:relative;height:min(52vh,84vw);min-height:270px;border-radius:14px;overflow:hidden;background:#9fd0ee;touch-action:none',
  }, h('div', { class: 'muted', style: 'position:absolute;inset:0;display:grid;place-items:center' }, 'טוענים את הכביש…'));
  const myLine = h('div', { style: 'margin:8px 0 2px;font-weight:700;font-size:1.05rem' });
  const progress = h('div', { class: 'row', style: 'margin:4px 0;flex-wrap:wrap;gap:6px;align-items:center' });
  const status = h('div', { style: 'min-height:1.4em;margin:6px 0;padding:8px 12px;border-radius:12px;font-weight:700;display:none' });
  const ctl = h('div', { style: 'margin-top:8px' });
  const side = h('div');
  const logBox = h('div', { class: 'log' });
  root.replaceChildren(h('div', { class: 'grid2' },
    h('div', {}, info, sceneBox, myLine, progress, status, h('div', { class: 'panel', style: 'margin-top:8px' }, ctl)),
    h('div', {}, h('div', { class: 'panel' }, side),
      h('div', { class: 'panel', style: 'margin-top:10px' }, h('h2', {}, 'יומן הדרך'), logBox)),
  ));

  const me = () => (v && v.me ? v.me.idx : 0);
  const nameOf = i => (v.players[i] ? v.players[i].name : '?');
  const colorOf = i => (v.players[i] ? v.players[i].color : '#888');
  let busy = false;
  async function go(action) {
    if (busy) return;
    busy = true;
    try { await ctx.act(action); } catch (e) { ctx.flash(e.message); }
    busy = false;
    if (data) paint(); // לשחרר כפתורים גם אם הפעולה נכשלה ולא הגיע view חדש
  }

  // ---------- סצנת כביש ----------
  let THREE = null, scene = null, camera = null, renderer = null;
  let dashes = [], trees = [], clouds = [];
  let myPawn = null, myPawnColor = null, marker = null, markerRing = null, markerArrow = null;
  let nearPawns = {}; // idx -> קבוצת חייל בצד הכביש
  let signGroup = null, signKey = '';
  let driveStart = 0, driveSide = 0; // אנימציית נסיעה אחרי בחירת פנייה
  let prevTurnKey = '';

  function mat(color) { return new THREE.MeshLambertMaterial({ color }); }
  function makeLabel(text, big) {
    const c = document.createElement('canvas'); c.width = 384; c.height = 96;
    const g = c.getContext('2d');
    g.font = 'bold 46px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 9; g.strokeStyle = 'rgba(255,252,240,0.92)';
    g.strokeText(text, 192, 50); g.fillStyle = '#173a5e'; g.fillText(text, 192, 50);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthTest: false }));
    sp.scale.set(big ? 3.2 : 2.1, big ? 0.8 : 0.53, 1);
    return sp;
  }
  function makePawn(colorCss, label) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.ConeGeometry(0.38, 1.05, 12), mat(new THREE.Color(colorCss).getHex()));
    body.position.y = 0.55; body.castShadow = true; g.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.27, 14, 12), mat(0xf2c99a));
    head.position.y = 1.32; head.castShadow = true; g.add(head);
    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.5, 6), mat(0x7a5230));
    staff.position.set(0.46, 0.75, 0); staff.rotation.z = 0.16; g.add(staff);
    if (label) {
      const sp = makeLabel(label, false);
      sp.position.y = 2.05; g.add(sp);
    }
    return g;
  }
  // שלט פנייה: לוח עם חץ וכיתוב, בלי יעד (אלא אם כבר ביקרנו שם)
  function makeSignBoard(t) {
    const d = DIRS[t.dir];
    const c = document.createElement('canvas'); c.width = 512; c.height = 288;
    const g = c.getContext('2d');
    g.fillStyle = t.shortcut ? '#b03a2e' : '#1e7a46';
    const rr = (x, y, w, hh, r) => { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, hh, r); else g.rect(x, y, w, hh); };
    rr(6, 6, 500, 276, 28); g.fill();
    g.lineWidth = 10; g.strokeStyle = '#ffffff';
    rr(14, 14, 484, 260, 22); g.stroke();
    const sub = t.blockOwner != null ? '🧱 חסום!' : t.visitedName ? `ביקרת ב${t.visitedName}` : '';
    g.fillStyle = '#ffffff'; g.textAlign = 'center';
    g.font = 'bold 118px Arial';
    g.fillText(d.sign, 256, sub ? 116 : 138);
    g.font = 'bold 58px Arial';
    g.fillText(t.shortcut ? 'דרך קיצור' : d.label, 256, sub ? 186 : 222);
    if (sub) { g.font = 'bold 40px Arial'; g.fillStyle = '#ffe082'; g.fillText(sub, 256, 244, 460); }
    const tex = new THREE.CanvasTexture(c);
    const board = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.4, 0.09),
      [mat(0x555f66), mat(0x555f66), mat(0x555f66), mat(0x555f66),
       new THREE.MeshBasicMaterial({ map: tex }), mat(0x555f66)]);
    board.scale.set(1.5, 1.5, 1);
    board.castShadow = true;
    return board;
  }
  function makeBarrier(ownerIdx) {
    const g = new THREE.Group();
    const color = new THREE.Color(colorOf(ownerIdx)).getHex();
    [-1.5, 1.5].forEach(off => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.05, 0.16), mat(0x7a5230));
      post.position.set(off, 0.52, 0); post.castShadow = true; g.add(post);
    });
    for (let i = 0; i < 5; i++) {
      const seg = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.34, 0.12), mat(i % 2 ? 0xffffff : color));
      seg.position.set(-1.44 + i * 0.72, 0.88, 0); seg.castShadow = true; g.add(seg);
    }
    const label = makeLabel('🧱 חסום', false);
    label.position.y = 1.75; g.add(label);
    return g;
  }
  function buildSigns() {
    if (!scene) return;
    const turns = (data && ['start', 'question', 'turn'].includes(data.phase) && data.turns) || [];
    const key = JSON.stringify(turns.map(t => [t.dir, t.shortcut, t.visitedName, t.blockOwner,
      t.blockOwner != null ? colorOf(t.blockOwner) : '']));
    if (key === signKey) return;
    signKey = key;
    if (signGroup) scene.remove(signGroup);
    signGroup = new THREE.Group();
    for (const t of turns) {
      if (!DIRS[t.dir]) continue;
      const board = makeSignBoard(t);
      if (t.dir === 'straight') {
        // שלט עילי מעל הכביש, כדי לא לחסום את הדרך לירושלים
        board.position.set(0, 4.5, -12.35);
        [-2.95, 2.95].forEach(x => {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 5.6, 8), mat(0x6b7a86));
          post.position.set(x, 2.8, -12.5); signGroup.add(post);
        });
        const beam = new THREE.Mesh(new THREE.BoxGeometry(6.1, 0.14, 0.14), mat(0x6b7a86));
        beam.position.set(0, 5.6, -12.5); signGroup.add(beam);
      } else {
        const x = DIRS[t.dir].side * 4.9;
        board.position.set(x, 2.9, -12.05); // לפני העמוד, כדי שלא יסתיר את הכיתוב
        board.rotation.y = -DIRS[t.dir].side * 0.22;
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 2.9, 8), mat(0x6b7a86));
        post.position.set(x, 1.45, -12.2); signGroup.add(post);
      }
      signGroup.add(board);
      if (t.blockOwner != null) {
        const bar = makeBarrier(t.blockOwner);
        if (t.dir === 'left') { bar.position.set(-5.6, 0, -15); bar.rotation.y = Math.PI / 2; }
        else if (t.dir === 'right') { bar.position.set(5.6, 0, -15); bar.rotation.y = Math.PI / 2; }
        else bar.position.set(0, 0, -17.5);
        signGroup.add(bar);
      }
    }
    scene.add(signGroup);
  }
  function syncScene() {
    if (!scene || !data) return;
    if (!myPawn || myPawnColor !== colorOf(me())) {
      if (myPawn) scene.remove(myPawn);
      myPawn = makePawn(colorOf(me()), null);
      myPawn.position.set(0, 0, -3.2);
      myPawnColor = colorOf(me());
      scene.add(myPawn);
    }
    const wanted = (data.nearMe || []).filter(i => i !== me());
    for (const idx of Object.keys(nearPawns)) {
      if (!wanted.includes(Number(idx))) { scene.remove(nearPawns[idx]); delete nearPawns[idx]; }
    }
    wanted.forEach((idx, k) => {
      if (!nearPawns[idx]) {
        nearPawns[idx] = makePawn(colorOf(idx), nameOf(idx));
        scene.add(nearPawns[idx]);
      }
      nearPawns[idx].position.set(k % 2 ? 3.6 : -3.6, 0, -5.2 - Math.floor(k / 2) * 2.2);
    });
    buildSigns();
  }
  function buildScene() {
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x9fd0ee);
    scene.fog = new THREE.Fog(0x9fd0ee, 30, 72);
    camera = new THREE.PerspectiveCamera(55, sceneBox.clientWidth / sceneBox.clientHeight, 0.1, 160);
    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(sceneBox.clientWidth, sceneBox.clientHeight);
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    sceneBox.replaceChildren(renderer.domElement);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x8a9a5b, 0.9));
    const sun = new THREE.DirectionalLight(0xfff2cc, 0.95);
    sun.position.set(10, 18, 4); sun.castShadow = true;
    sun.shadow.camera.left = -14; sun.shadow.camera.right = 14;
    sun.shadow.camera.top = 14; sun.shadow.camera.bottom = -20;
    scene.add(sun);
    const flat = (w, d, color, x, y, z) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat(color));
      m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.receiveShadow = true; scene.add(m); return m;
    };
    flat(90, 90, 0xa9c474, 0, -0.02, -22);              // שדות
    flat(5.6, 76, 0x3a3f44, 0, 0, -20);                 // אספלט ראשי
    flat(46, 5.6, 0x3a3f44, 0, 0.005, -15);             // כביש חוצה בצומת
    [-3.25, 3.25].forEach(x => flat(0.9, 76, 0xcbb27f, x, 0.01, -20)); // שוליים
    [-2.62, 2.62].forEach(x => flat(0.14, 76, 0xffffff, x, 0.02, -20)); // קווי שוליים
    // קו מקווקו באמצע — זז אלינו ויוצר תחושת נסיעה
    for (let i = 0; i < 15; i++) {
      const dash = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.03, 1.15), mat(0xffd34d));
      dash.position.set(0, 0.03, 6 - i * 1.7);
      scene.add(dash); dashes.push(dash);
    }
    // גבעות ועצים בצדדים
    let seed = 11;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    [[-17, -34, 9, 4.5], [18, -38, 11, 5.5], [-24, -20, 8, 3.6], [25, -18, 8, 3.8], [0, -52, 20, 6]].forEach(p => {
      const hill = new THREE.Mesh(new THREE.ConeGeometry(p[2], p[3], 9), mat(0x8fae62));
      hill.position.set(p[0], p[3] / 2 - 0.2, p[1]); scene.add(hill);
    });
    for (let i = 0; i < 34; i++) {
      const sideSign = i % 2 ? 1 : -1;
      const tree = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.7, 6), mat(0x7a5230));
      trunk.position.y = 0.35; tree.add(trunk);
      const top = new THREE.Mesh(new THREE.ConeGeometry(0.62 + rnd() * 0.35, 1.7 + rnd() * 0.8, 8), mat(0x4e7d3a));
      top.position.y = 1.45; top.castShadow = true; tree.add(top);
      tree.position.set(sideSign * (6.8 + rnd() * 4.6), 0, 6 - rnd() * 42);
      scene.add(tree); trees.push(tree);
    }
    for (let i = 0; i < 6; i++) {
      const cloud = new THREE.Mesh(new THREE.SphereGeometry(1.6 + rnd() * 1.4, 10, 8),
        new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 }));
      cloud.scale.y = 0.42;
      cloud.position.set(-22 + rnd() * 44, 11 + rnd() * 5, -38 - rnd() * 18);
      scene.add(cloud); clouds.push(cloud);
    }
    // ירושלים כצללית באופק באמצע: חומה, מגדלים וכיפה זוהרת — בלי לרמוז איזו פנייה מקרבת
    const jg = new THREE.Group();
    const jb = (w, hh, d, color, x, y, z) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, hh, d), mat(color));
      m.position.set(x, y, z); jg.add(m);
    };
    jb(17, 3.1, 1.6, 0x8d99b8, 0, 1.55, 0);
    for (let i = 0; i < 9; i++) jb(0.9, 0.8, 1.7, 0x7e8cae, -7.6 + i * 1.9, 3.45, 0);
    [-8.2, 8.2].forEach(x => {
      const t = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.45, 5.6, 10), mat(0x7e8cae));
      t.position.set(x, 2.8, 0); jg.add(t);
    });
    jb(5.2, 2.6, 3.4, 0x9aa7c4, 0, 3.6, -1.6);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(2.15, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xffc928, fog: false }));
    dome.position.set(0, 4.9, -1.6); jg.add(dome);
    const glowC = document.createElement('canvas'); glowC.width = glowC.height = 128;
    const gg = glowC.getContext('2d');
    const grad = gg.createRadialGradient(64, 64, 4, 64, 64, 64);
    grad.addColorStop(0, 'rgba(255,205,60,0.85)'); grad.addColorStop(1, 'rgba(255,205,60,0)');
    gg.fillStyle = grad; gg.fillRect(0, 0, 128, 128);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(glowC), transparent: true, depthWrite: false }));
    glow.scale.set(11, 11, 1); glow.position.set(0, 5.6, -2.4); jg.add(glow);
    const jl = makeLabel('ירושלים', true);
    jl.scale.set(12, 3, 1); jl.material.fog = false; jl.position.set(0, 10.2, 0); jg.add(jl);
    jg.position.set(0, 0, -37);
    scene.add(jg);
    // סימון "אתה כאן": טבעת זהב פועמת, חץ קופץ ושלט
    marker = new THREE.Group();
    markerRing = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.85, 36),
      new THREE.MeshBasicMaterial({ color: 0xffb300, side: THREE.DoubleSide, transparent: true, opacity: 0.95 }));
    markerRing.rotation.x = -Math.PI / 2; markerRing.position.y = 0.06;
    marker.add(markerRing);
    markerArrow = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.72, 4), mat(0xffb300));
    markerArrow.rotation.x = Math.PI; markerArrow.castShadow = true;
    marker.add(markerArrow);
    const ml = makeLabel('אתה כאן', false);
    ml.position.y = 3.15; marker.add(ml);
    marker.position.set(0, 0, -3.2);
    scene.add(marker);
    addEventListener('resize', () => {
      if (!renderer) return;
      camera.aspect = sceneBox.clientWidth / sceneBox.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(sceneBox.clientWidth, sceneBox.clientHeight);
    });
    const clock = new THREE.Clock();
    (function animate() {
      requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.elapsedTime;
      // נסיעה: רגועה תמיד, מואצת וסוטה לכיוון שנבחר אחרי פנייה
      let speed = 2.2, sway = 0;
      const driveP = driveStart ? (performance.now() - driveStart) / 1100 : 1;
      if (driveP < 1) {
        const env = Math.sin(Math.PI * driveP);
        speed = 2.2 + 11 * env;
        sway = driveSide * 1.5 * env;
      }
      for (const dash of dashes) {
        dash.position.z += speed * dt;
        if (dash.position.z > 7.5) dash.position.z -= 25.5;
      }
      for (const tree of trees) {
        tree.position.z += speed * 0.55 * dt;
        if (tree.position.z > 8) tree.position.z -= 44;
      }
      for (const cloud of clouds) {
        cloud.position.x += dt * 0.35;
        if (cloud.position.x > 28) cloud.position.x = -28;
      }
      if (marker) {
        const pulse = 1 + Math.sin(t * 4) * 0.16;
        markerRing.scale.set(pulse, pulse, 1);
        markerArrow.position.y = 2.45 + Math.abs(Math.sin(t * 3.2)) * 0.3;
      }
      camera.position.set(sway, 3.6, 7.6);
      camera.lookAt(sway * 1.6, 1.7, -12);
      renderer.render(scene, camera);
    })();
  }
  loadThree().then(t => { THREE = t; buildScene(); syncScene(); })
    .catch(() => {
      sceneBox.replaceChildren(h('div', { class: 'muted', style: 'position:absolute;inset:0;display:grid;place-items:center;padding:16px;text-align:center' },
        'תצוגת הכביש לא נטענה, אבל אפשר לשחק עם הכפתורים למטה.'));
    });

  // ---------- ממשק ----------
  const timerTag = h('span', { class: 'tag', style: 'border-color:#ffc857' }, '');
  function paintTimer() {
    timerTag.textContent = data && !data.over && data.deadlineAt ? `⏱ ${secondsLeft(data.deadlineAt)} שנ׳` : '';
    timerTag.style.display = timerTag.textContent ? '' : 'none';
  }
  setInterval(paintTimer, 500);

  function answerButtons(q, canAnswer) {
    return [
      h('p', { style: 'margin:6px 0' }, h('span', { class: 'tag' }, q.cat), ' ', h('b', {}, q.text)),
      h('div', { style: 'display:grid;grid-template-columns:1fr 1fr;gap:8px' },
        q.answers.filter(t => !(q.hidden || []).includes(t)).map(t =>
          h('button', { disabled: !canAnswer || busy, onclick: () => go({ type: 'answer', text: t }) }, t))),
      h('button', {
        class: 'sec', style: 'margin-top:8px',
        disabled: !canAnswer || q.hintUsed || data.stars[me()] < 5 || busy,
        onclick: () => go({ type: 'hint' }),
      }, q.hintUsed ? 'הרמז כבר נוצל' : '💡 רמז: מסתיר 2 תשובות שגויות (−5⭐)'),
    ];
  }
  function blockButtons() {
    const turns = data.turns || [];
    if (!data.tokens || !data.tokens[me()] || !turns.length) return null;
    return h('div', { style: 'margin-top:12px' },
      h('p', { style: 'margin:4px 0' }, '🧱 יש לך אסימון חסימה! אפשר לחסום פנייה אחת בצומת שלך (לא צורך את התור, פג בתחילת התור הבא שלך):'),
      h('div', { style: 'display:flex;gap:8px;flex-wrap:wrap' },
        DIR_ORDER.filter(dir => turns.some(t => t.dir === dir)).map(dir => {
          const t = turns.find(x => x.dir === dir);
          return h('button', {
            class: 'sec', disabled: busy || t.blockOwner != null,
            onclick: () => go({ type: 'block', dir }),
          }, `🧱 חסום פנייה ${DIRS[dir].label}${t.blockOwner != null ? ' (כבר חסומה)' : ''}`);
        })));
  }
  function turnsText() {
    const turns = data.turns || [];
    if (!turns.length) return null;
    return h('p', { class: 'muted', style: 'font-size:.9rem' },
      'שלטים בצומת: ' + DIR_ORDER.filter(dir => turns.some(t => t.dir === dir)).map(dir => {
        const t = turns.find(x => x.dir === dir);
        return `${DIRS[dir].arrow} ${DIRS[dir].label}` +
          (t.shortcut ? ' (דרך קיצור)' : '') +
          (t.visitedName ? ` (ביקרת ב${t.visitedName})` : '') +
          (t.blockOwner != null ? ` (🧱 חסום על ידי ${nameOf(t.blockOwner)})` : '');
      }).join(' · '));
  }
  function statusInfo() {
    const last = data.last;
    if (data.over) return [`🏆 ${nameOf(data.winner)} הגיע/ה ראשון/ה לירושלים עם ${data.stars[data.winner]} כוכבים!`, 'good'];
    if (!last) return ['', ''];
    switch (last.kind) {
      case 'turn': {
        const mine = last.by === me();
        const who = mine ? '' : `${nameOf(last.by)} פנה/תה ${DIRS[last.dir] ? DIRS[last.dir].label : ''} ו`;
        const text = last.closer
          ? `✅ ${who}התקרב${mine ? 'ת' : '/ה'} לירושלים! ${mine ? 'הגעת' : 'הגיע/ה'} ל${last.toName}, נשארו ${last.distLeft} צמתים${last.shortcut ? ' · דרך קיצור!' : ''}`
          : `↩️ ${who}התרחק${mine ? 'ת' : '/ה'} מירושלים… ${mine ? 'הגעת' : 'הגיע/ה'} ל${last.toName}, נשארו ${last.distLeft} צמתים`;
        return [text, last.closer ? 'good' : 'bad'];
      }
      case 'answer':
        return last.ok
          ? [`✅ ${last.by === me() ? 'ענית' : nameOf(last.by) + ' ענה/תה'} נכון!${last.gained ? ` +${last.gained}⭐` : ''}${last.brave ? ' 🔥 מעז!' : ''}${data.phase === 'turn' ? ' עכשיו בוחרים פנייה…' : ''}`, 'good']
          : [`❌ ${last.by === me() ? 'טעית' : nameOf(last.by) + ' טעה/תה'}. התשובה הנכונה הייתה: ${last.correct}${last.lost ? ` · −${last.lost}⭐` : ''}`, 'bad'];
      case 'duel-start':
        return ['⚔️ דו־קרב בצומת! שניהם עונים על אותה שאלה.', 'warn'];
      case 'duel-end':
        return [last.winner != null
          ? `⚔️ ${nameOf(last.winner)} ניצח/ה בדו־קרב, ${nameOf(last.loser)} נדחק/ה ל${last.loserToName}. התשובה הייתה: ${last.correct}${last.block ? ' · החסימה נשארת 🧱' : ''}`
          : `⚔️ הדו־קרב נגמר בלי מנצח, ${nameOf(last.loser)} חזר/ה ל${last.loserToName}. התשובה הייתה: ${last.correct}`, 'warn'];
      case 'block-placed':
        return [`🧱 ${nameOf(last.by)} חסם/ה את הפנייה ${DIRS[last.dir] ? DIRS[last.dir].label : ''} בצומת שלו/ה`, 'warn'];
      case 'timeout':
        return [`⏱ ${nameOf(last.by)} איחר/ה והתור עבר`, 'warn'];
      default:
        return ['', ''];
    }
  }

  function paint() {
    if (!data) return;
    const myTurn = data.turn === me() && !data.over;
    // אנימציית נסיעה כשמגיעה פנייה חדשה
    const last = data.last;
    const turnKey = last && last.kind === 'turn'
      ? [last.by, last.from, last.toName, last.distLeft, last.dir].join('|') : '';
    if (turnKey && turnKey !== prevTurnKey) {
      driveStart = performance.now();
      driveSide = DIRS[last.dir] ? DIRS[last.dir].side : 0;
    }
    prevTurnKey = turnKey;

    const phaseLabel = data.over ? 'המשחק נגמר'
      : data.phase === 'duel' ? '⚔️ דו־קרב בצומת'
      : data.phase === 'question' ? `❓ ${nameOf(data.turn)} עונה על שאלה`
      : data.phase === 'turn' ? `🧭 ${nameOf(data.turn)} בוחר/ת פנייה`
      : myTurn ? 'התור שלך — קודם שאלה!' : `תור: ${nameOf(data.turn)}`;
    info.replaceChildren(...[
      h('span', { class: 'tag' }, phaseLabel),
      timerTag,
      h('span', { class: 'tag' }, `⭐ ${data.stars[me()]}${data.streak[me()] > 1 ? ` 🔥×${data.streak[me()]}` : ''}`),
      data.tokens && data.tokens[me()] ? h('span', { class: 'tag', style: 'border-color:#b7791f' }, '🧱 יש לך אסימון חסימה') : null].filter(Boolean));
    paintTimer();
    myLine.textContent = `📍 אתה בצומת ${data.posNames[me()]} · נשארו ${data.distLeft[me()]} צמתים לירושלים`;
    // רצועת התקדמות: ממוינת לפי מרחק, המוביל ראשון (מימין ב-RTL)
    const order = data.names.map((_, i) => i).sort((a, b) => data.distLeft[a] - data.distLeft[b] || a - b);
    const best = Math.min(...data.distLeft);
    progress.replaceChildren(
      h('span', { class: 'muted', style: 'font-size:.9rem' }, '🏁 מרוץ לירושלים:'),
      ...order.map(i => h('span', {
        class: 'tag',
        style: `display:inline-flex;align-items:center;gap:5px${i === me() ? ';outline:2px solid var(--accent)' : ''}`,
      },
        h('span', { class: 'dot', style: `background:${colorOf(i)};width:11px;height:11px` }),
        `${!data.over && data.distLeft[i] === best ? '👑 ' : ''}${nameOf(i)} · ${data.distLeft[i]} צמתים`)),
    );
    const [statusText, statusKind] = statusInfo();
    status.textContent = statusText;
    status.style.display = statusText ? '' : 'none';
    status.style.background = statusKind === 'good' ? 'rgba(76,208,138,.18)'
      : statusKind === 'bad' ? 'rgba(255,107,107,.16)' : 'rgba(255,200,87,.14)';
    status.style.border = `1px solid ${statusKind === 'good' ? 'var(--ok)' : statusKind === 'bad' ? 'var(--bad)' : 'var(--warn)'}`;

    if (data.over) {
      ctl.replaceChildren(h('p', {}, 'כל הכבוד לעולי הרגל! אפשר להתחיל משחק חוזר מהכפתור למעלה.'));
    } else if (data.phase === 'start') {
      if (myTurn) {
        ctl.replaceChildren(h('div', {},
          h('p', { style: 'margin:4px 0;font-size:1.05rem' },
            h('b', {}, 'התור שלך! קודם עונים נכון — ורק אז בוחרים פנייה בצומת.'),
            ' לא תדע לאן כל פנייה מובילה עד אחרי הבחירה.'),
          h('div', { style: 'display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:8px' },
            h('button', {
              disabled: busy, style: 'font-size:1.1rem;padding:18px 10px;flex-direction:column;align-items:center',
              onclick: () => go({ type: 'begin', brave: false }),
            }, '🛡️ שאלה רגילה', h('small', { style: 'font-weight:400' }, 'תשובה נכונה = פנייה אחת')),
            h('button', {
              class: 'danger', disabled: busy, style: 'font-size:1.1rem;padding:18px 10px;flex-direction:column;align-items:center',
              onclick: () => go({ type: 'begin', brave: true }),
            }, '🔥 מעז!', h('small', { style: 'font-weight:400' }, 'שאלה קשה — שתי פניות, טעות −5⭐'))),
          blockButtons(),
          turnsText(),
        ));
      } else {
        ctl.replaceChildren(h('div', {},
          h('p', { class: 'muted' }, `ממתינים ל${nameOf(data.turn)} שיתחיל/תתחיל את התור…`),
          turnsText(),
        ));
      }
    } else if (data.phase === 'question') {
      const q = data.question;
      const answeredNames = (q.answered || []).map(nameOf).join(', ');
      ctl.replaceChildren(h('div', {},
        h('p', { style: 'margin:4px 0' }, myTurn
          ? `השאלה שלך${q.brave ? ' · 🔥 מעז! נכון = שתי פניות' : ''} — ענה נכון כדי לזכות בבחירת פנייה בצומת ${data.posNames[me()]}`
          : `${nameOf(q.answering != null ? q.answering : data.turn)} עונה על שאלה${q.brave ? ' ומעז/ה 🔥' : ''}. גם אתה יכול לענות מהצד: נכון = +5⭐, הראשון מהצד שעונה נכון מקבל גם אסימון חסימה 🧱`),
        q.myAnswered
          ? h('p', { class: 'muted' }, 'ענית, מחכים להכרעה…')
          : h('div', {}, ...answerButtons(q, true)),
        answeredNames ? h('p', { class: 'muted', style: 'font-size:.88rem' }, `כבר ענו: ${answeredNames}`) : null,
        myTurn ? blockButtons() : null,
        turnsText(),
      ));
    } else if (data.phase === 'turn') {
      if (myTurn) {
        const turns = data.turns || [];
        ctl.replaceChildren(h('div', {},
          h('p', { style: 'margin:4px 0;font-size:1.1rem' },
            h('b', {}, 'ענית נכון! לאן פונים? רק אחרי הבחירה תדע אם התקרבת לירושלים.'),
            data.turnsLeft === 2 ? ' 🔥 פנייה ראשונה מתוך שתיים!' : ''),
          // direction:ltr כדי ששמאלה יהיה שמאלה פיזית גם בממשק RTL
          h('div', { style: 'display:flex;gap:10px;direction:ltr;margin-top:8px' },
            DIR_ORDER.filter(dir => turns.some(t => t.dir === dir)).map(dir => {
              const t = turns.find(x => x.dir === dir);
              return h('button', {
                class: t.shortcut ? 'danger' : '',
                disabled: busy,
                style: 'flex:1;direction:rtl;font-size:1.15rem;padding:16px 8px;flex-direction:column;align-items:center;gap:2px',
                onclick: () => go({ type: 'turn', dir }),
              },
                h('span', { style: 'font-size:2.2rem;line-height:1' }, DIRS[dir].arrow),
                t.shortcut ? 'דרך קיצור' : DIRS[dir].label,
                t.visitedName ? h('small', { style: 'font-weight:400' }, `ביקרת ב${t.visitedName}`) : null,
                t.blockOwner != null ? h('small', { style: 'font-weight:700' },
                  t.blockOwner === me() ? '🧱 המחסום שלך' : `🧱 חסום על ידי ${nameOf(t.blockOwner)} — כניסה = דו־קרב!`) : null);
            })),
        ));
      } else {
        ctl.replaceChildren(h('div', {},
          h('p', { class: 'muted', style: 'font-size:1.05rem' }, `🧭 ${nameOf(data.turn)} בוחר/ת פנייה…`),
          turnsText(),
        ));
      }
    } else if (data.phase === 'duel') {
      const d = data.duel;
      const inDuel = me() === d.attacker || me() === d.defender;
      const head = d.kind === 'block'
        ? `🧱⚔️ ${nameOf(d.attacker)} נכנס/ה לצומת החסום ${d.nodeName} של ${nameOf(d.defender)}. שניהם עונים על אותה שאלה — תוקף מנצח פורץ את החסימה, מפסיד חוזר אחורה והחסימה נשארת.`
        : `⚔️ מפגש ב${d.nodeName}: ${nameOf(d.attacker)} נחת/ה על ${nameOf(d.defender)}. שניהם עונים על אותה שאלה — הראשון שעונה נכון מנצח, המפסיד נדחק אחורה.`;
      if (inDuel && d.question) {
        ctl.replaceChildren(h('div', {},
          h('p', { style: 'margin:4px 0' }, head),
          d.question.iWrong
            ? h('p', { class: 'muted' }, 'טעיתם. עכשיו מחכים ליריב: אם גם הוא יטעה או ייגמר הזמן, התוקף חוזר אחורה.')
            : h('div', {}, ...answerButtons(d.question, true)),
          h('p', { class: 'muted', style: 'font-size:.88rem' },
            d.wrong && (d.wrong.attacker || d.wrong.defender) ? 'היריב כבר טעה — תשובה נכונה שלכם סוגרת את הדו־קרב!' : 'מהר! מי שעונה נכון ראשון לוקח את הצומת.'),
        ));
      } else {
        const answeredNames = (d.question.answered || []).map(nameOf).join(', ');
        ctl.replaceChildren(h('div', {},
          h('p', { style: 'margin:4px 0' }, head + ' גם צופים יכולים לענות מהצד: נכון = +5⭐, הראשון מהצד שעונה נכון מקבל אסימון חסימה 🧱'),
          d.question.myAnswered
            ? h('p', { class: 'muted' }, 'ענית, מחכים להכרעת הדו־קרב…')
            : h('div', {}, ...answerButtons(d.question, true)),
          answeredNames ? h('p', { class: 'muted', style: 'font-size:.88rem' }, `כבר ענו מהצד: ${answeredNames}`) : null,
        ));
      }
    }
    side.replaceChildren(h('h2', {}, 'עולי הרגל'),
      scoreboard(v.players, data.names.map((_, i) => [
        h('span', { class: 'tag' }, `⭐ ${data.stars[i]}`),
        h('span', {}, `${data.posNames[i]} (${data.distLeft[i]})`),
        h('span', {}, `${data.tokens && data.tokens[i] ? '🧱' : ''}${(data.blocks || []).some(b => b.owner === i) ? '🚧' : ''}${i === data.turn && !data.over ? '◀' : ''}`),
      ]), me()),
      h('p', { class: 'muted', style: 'font-size:.85rem' },
        'איך משחקים? בכל תור קודם עונים על שאלה — ורק תשובה נכונה מזכה בבחירת פנייה בצומת: שמאלה, ישר או ימינה, בלי לדעת לאן היא מובילה. ' +
        'רק אחרי הבחירה מתגלה אם התקרבתם לירושלים או התרחקתם. שלט אדום הוא דרך קיצור, ושלט עם שם מקום אומר שכבר ביקרתם שם. ' +
        'כולם עונים על כל שאלה: מי שלא בתור וענה נכון מקבל +5⭐, והראשון מהצד גם אסימון חסימה 🧱 לחסימת פנייה בצומת שלו. ' +
        'אפשר להעז 🔥: שאלה קשה תמורת שתי פניות, וטעות עולה 5 כוכבים. צומת תפוס או חסום עוצר את הדרך: נכנסים אליו רק אם מנצחים בדו־קרב ידע, והמפסיד נדחק אחורה. הראשון שמגיע לירושלים מנצח.'));
    logBox.replaceChildren(...v.log.slice().reverse().map(l => h('div', {}, l.text)));
    syncScene();
  }

  return {
    update(view) {
      v = view;
      data = view.data;
      if (view.version === lastVersion && data) { syncScene(); return; }
      lastVersion = view.version;
      paint();
    },
  };
}
