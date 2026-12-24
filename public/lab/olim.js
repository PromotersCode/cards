// עולים לירושלים: צד הלקוח. מפה תלת־ממדית (Three.js מ-CDN, נטען דינמית),
// חיילים בצבעי השחקנים, סימון "אתה כאן" על החייל של הצופה, וכפתורי צומת/תשובה/דו־קרב.
// השרת קובע הכול: כאן רק מציגים את ה-view ושולחים פעולות.
import { h, secondsLeft, scoreboard } from './common.js';

// [מזהה, שם, x, z, סוג] ודרכים — אותה מפה כמו בשרת, בלי בנק השאלות
const NODES = [["dan", "דן", 3.2, -6.8, "start"], ["hazor", "חצור", 2.2, -6.2, ""], ["kedesh", "קדש", 1.2, -6.6, ""], ["safed", "צפת", 1.6, -5.4, ""], ["tiberias", "טבריה", 2.8, -4.8, ""], ["katzrin", "קצרין", 4.2, -5.6, ""], ["akko", "עכו", -3.8, -5.2, "start"], ["haifa", "חיפה", -4.0, -3.9, ""], ["yodfat", "יודפת", -1.4, -5.0, ""], ["zippori", "ציפורי", -0.6, -4.5, ""], ["nazareth", "נצרת", 0.2, -4.2, ""], ["eindor", "עין דור", 1.6, -3.9, ""], ["beitshan", "בית שאן", 3.4, -3.4, ""], ["megiddo", "מגידו", -1.6, -3.5, ""], ["yizrael", "יזרעאל", -0.2, -3.3, ""], ["dor", "דור", -3.9, -2.7, ""], ["caesarea", "קיסריה", -4.1, -1.9, ""], ["samaria", "שומרון", 0.6, -2.3, ""], ["shechem", "שכם", 1.2, -1.9, ""], ["shiloh", "שילה", 2.0, -1.4, ""], ["ramot", "רמות גלעד", 5.8, -3.4, "start"], ["pnuel", "פנואל", 5.4, -2.9, ""], ["mahanayim", "מחנים", 5.0, -2.4, ""], ["sukkot", "סוכות", 4.2, -2.0, ""], ["gilgal", "גלגל", 4.0, -1.1, ""], ["jericho", "יריחו", 4.4, -0.2, ""], ["beit_arava", "בית הערבה", 3.7, 0.3, ""], ["anatot", "ענתות", 3.2, -0.3, ""], ["aphek", "אפק", -2.9, -1.2, ""], ["jaffa", "יפו", -4.3, -0.1, ""], ["lod", "לוד", -2.4, 0.3, ""], ["modiin", "מודיעין", -1.3, -0.2, ""], ["beit_horon", "בית חורון", -0.3, -0.7, ""], ["gibeon", "גבעון", 0.7, -0.4, ""], ["bethel", "בית אל", 1.7, -0.8, ""], ["jerusalem", "ירושלים", 2.2, 0.7, "goal"], ["gezer", "גזר", -2.6, 1.0, ""], ["ekron", "עקרון", -3.2, 0.5, ""], ["yavne", "יבנה", -3.7, 1.2, ""], ["ashdod", "אשדוד", -4.3, 1.6, ""], ["beit_shemesh", "בית שמש", -1.5, 1.1, ""], ["azekah", "עזקה", -2.1, 1.9, ""], ["gat", "גת", -3.4, 2.2, ""], ["ashkelon", "אשקלון", -4.4, 2.8, ""], ["lachish", "לכיש", -2.7, 2.8, ""], ["beit_guvrin", "בית גוברין", -1.9, 2.7, ""], ["bethlehem", "בית לחם", 2.0, 1.7, ""], ["tekoa", "תקוע", 2.9, 2.1, ""], ["ein_gedi", "עין גדי", 4.3, 2.0, ""], ["qumran", "קומראן", 3.9, 1.2, ""], ["hebron", "חברון", 1.3, 3.1, ""], ["beit_tzur", "בית צור", 1.7, 2.4, ""], ["zif", "זיף", 2.0, 4.0, ""], ["masada", "מצדה", 3.9, 3.4, ""], ["arad", "ערד", 2.6, 4.6, ""], ["beersheva", "באר שבע", -0.7, 4.9, "start"], ["gerar", "גרר", -2.4, 3.9, ""], ["tziklag", "צקלג", -3.0, 3.4, ""], ["gaza", "עזה", -4.6, 3.8, ""], ["dimona", "דימונה", 0.9, 5.4, ""], ["kadesh_barnea", "קדש ברנע", -1.9, 6.4, ""], ["maon", "מעון", 1.2, 4.3, ""], ["eshtemoa", "אשתמוע", 0.5, 3.9, ""]];
const EDGES = [["dan", "hazor"], ["dan", "katzrin"], ["hazor", "kedesh"], ["hazor", "safed"], ["kedesh", "safed"], ["safed", "tiberias"], ["safed", "zippori"], ["tiberias", "katzrin"], ["tiberias", "eindor"], ["akko", "haifa"], ["akko", "yodfat"], ["haifa", "dor"], ["yodfat", "zippori"], ["zippori", "nazareth"], ["nazareth", "eindor"], ["nazareth", "yizrael"], ["eindor", "beitshan"], ["megiddo", "yizrael"], ["megiddo", "dor"], ["yizrael", "samaria"], ["dor", "caesarea"], ["caesarea", "aphek"], ["samaria", "shechem"], ["shechem", "shiloh"], ["shiloh", "bethel"], ["beitshan", "sukkot"], ["ramot", "pnuel"], ["pnuel", "mahanayim"], ["mahanayim", "sukkot"], ["sukkot", "gilgal"], ["gilgal", "jericho"], ["jericho", "beit_arava"], ["beit_arava", "anatot"], ["anatot", "jerusalem"], ["aphek", "jaffa"], ["aphek", "lod"], ["jaffa", "lod"], ["lod", "modiin"], ["modiin", "beit_horon"], ["beit_horon", "gibeon"], ["gibeon", "bethel"], ["gibeon", "jerusalem"], ["bethel", "jerusalem"], ["lod", "gezer"], ["gezer", "ekron"], ["ekron", "yavne"], ["yavne", "ashdod"], ["ashdod", "gat"], ["gezer", "beit_shemesh"], ["beit_shemesh", "azekah"], ["azekah", "gat"], ["gat", "ashkelon"], ["azekah", "lachish"], ["lachish", "beit_guvrin"], ["beit_guvrin", "eshtemoa"], ["ashkelon", "gaza"], ["gaza", "tziklag"], ["tziklag", "gerar"], ["gerar", "beersheva"], ["beersheva", "kadesh_barnea"], ["beersheva", "dimona"], ["dimona", "arad"], ["arad", "maon"], ["maon", "zif"], ["maon", "eshtemoa"], ["zif", "hebron"], ["hebron", "beit_tzur"], ["beit_tzur", "bethlehem"], ["bethlehem", "jerusalem"], ["bethlehem", "tekoa"], ["tekoa", "ein_gedi"], ["ein_gedi", "qumran"], ["qumran", "beit_arava"], ["ein_gedi", "masada"], ["masada", "arad"], ["jericho", "qumran"], ["shiloh", "gilgal"], ["beitshan", "gilgal"], ["haifa", "megiddo"], ["yodfat", "megiddo"], ["caesarea", "megiddo"], ["modiin", "gezer"], ["safed", "nazareth", "s"], ["tiberias", "beitshan", "s"], ["shechem", "bethel", "s"], ["modiin", "gibeon", "s"], ["lachish", "beit_shemesh", "s"], ["caesarea", "lod", "s"], ["akko", "zippori", "s"], ["beersheva", "eshtemoa", "s"], ["ashkelon", "lachish", "s"]];
const GOAL = 'jerusalem';
const nodeById = {};
for (const [id, name, x, z, type] of NODES) nodeById[id] = { id, name, x, z, type };

function loadThree() {
  if (window.THREE) return Promise.resolve(window.THREE);
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
    s.onload = () => resolve(window.THREE);
    s.onerror = reject;
    document.head.append(s);
  });
}

export default function mount(root, ctx) {
  let v = null, data = null, lastVersion = -1;
  const info = h('div', { class: 'row', style: 'margin:8px 0;flex-wrap:wrap;gap:6px' });
  const sceneBox = h('div', {
    style: 'position:relative;height:52vh;min-height:320px;border-radius:14px;overflow:hidden;background:#9fd0ee;touch-action:none',
  }, h('div', { class: 'muted', style: 'position:absolute;inset:0;display:grid;place-items:center' }, 'טוענים את המפה…'));
  const myLine = h('div', { style: 'margin:8px 0;font-weight:700' });
  const status = h('div', { class: 'muted', style: 'min-height:1.4em;margin:4px 0' });
  const ctl = h('div', { style: 'margin-top:8px' });
  const side = h('div');
  const logBox = h('div', { class: 'log' });
  root.replaceChildren(h('div', { class: 'grid2' },
    h('div', {}, info, sceneBox, myLine, status, h('div', { class: 'panel', style: 'margin-top:8px' }, ctl)),
    h('div', {}, h('div', { class: 'panel' }, side),
      h('div', { class: 'panel', style: 'margin-top:10px' }, h('h2', {}, 'יומן הדרך'), logBox)),
  ));

  const me = () => v.me.idx;
  const nameOf = i => v.players[i].name;
  let braveMode = false; // מתג "מעז" לבחירת המהלך הבא
  let busy = false;
  async function go(action) {
    if (busy) return;
    busy = true;
    try { await ctx.act(action); } catch (e) { ctx.flash(e.message); }
    busy = false;
  }

  // ---------- סצנת תלת־ממד ----------
  let THREE = null, scene = null, camera = null, renderer = null;
  let pawns = [], pawnTargets = [], marker = null, markerRing = null, markerArrow = null;
  let blockMeshes = {}; // nodeId -> קבוצת מחסום
  let nodeMeshes = {}, highlighted = [];
  let camAz = 0, camDist = 19, camHeight = 15;

  function mat(color) { return new THREE.MeshLambertMaterial({ color }); }
  function makeLabel(text, big) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 64;
    const g = c.getContext('2d');
    g.font = 'bold 34px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 7; g.strokeStyle = 'rgba(255,252,240,0.92)';
    g.strokeText(text, 128, 34); g.fillStyle = '#173a5e'; g.fillText(text, 128, 34);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthTest: false }));
    sp.scale.set(big ? 2.2 : 1.45, big ? 0.55 : 0.36, 1);
    return sp;
  }
  function updateCamera() {
    if (!camera) return;
    camera.position.set(Math.sin(camAz) * camDist, camHeight, Math.cos(camAz) * camDist);
    camera.lookAt(0.2, 0, -0.3);
  }
  function buildScene() {
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x9fd0ee);
    scene.fog = new THREE.Fog(0x9fd0ee, 26, 46);
    camera = new THREE.PerspectiveCamera(50, sceneBox.clientWidth / sceneBox.clientHeight, 0.1, 100);
    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(sceneBox.clientWidth, sceneBox.clientHeight);
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    sceneBox.replaceChildren(renderer.domElement);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x8a9a5b, 0.85));
    const sun = new THREE.DirectionalLight(0xfff2cc, 0.9);
    sun.position.set(8, 16, 6); sun.castShadow = true;
    sun.shadow.camera.left = -12; sun.shadow.camera.right = 12;
    sun.shadow.camera.top = 12; sun.shadow.camera.bottom = -12;
    scene.add(sun);
    const cone = (r, hh, color, x, y, z) => {
      const m = new THREE.Mesh(new THREE.ConeGeometry(r, hh, 7), mat(color));
      m.position.set(x, y, z); m.castShadow = true; scene.add(m); return m;
    };
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(19, 17), mat(0xdcc98f));
    ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 17), mat(0x3d8fc4));
    sea.rotation.x = -Math.PI / 2; sea.position.set(-7.2, 0.02, 0); scene.add(sea);
    [[-1, -4.5, 4.6, 0x9fbf6a], [1.5, -2, 4, 0xa9c474], [-2.5, 0.5, 3.6, 0xb5c67e], [0.5, 3.5, 4.4, 0xe3cf9a], [4.5, 1, 3, 0xe8d5a3]].forEach(p => {
      const c = new THREE.Mesh(new THREE.CircleGeometry(p[2], 24), mat(p[3]));
      c.rotation.x = -Math.PI / 2; c.position.set(p[0], 0.015, p[1]); c.receiveShadow = true; scene.add(c);
    });
    let seed = 7;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let i = 0; i < 26; i++) {
      const hx = -4 + rnd() * 10, hz = -7 + rnd() * 14;
      if (Math.hypot(hx - 2.2, hz - 0.7) < 1.6) continue;
      cone(0.5 + rnd() * 0.7, 0.5 + rnd() * 0.8, 0xbfae7d, hx, 0.3, hz);
    }
    for (let j = 0; j < 90; j++) {
      const tx = -4.6 + rnd() * 10.5, tz = -7 + rnd() * 12;
      cone(0.14, 0.42, 0x4e7d3a, tx, 0.28, tz);
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.18, 5), mat(0x7a5230));
      trunk.position.set(tx, 0.09, tz); scene.add(trunk);
    }
    const riverPts = [[3.4, -6.6], [3.1, -5], [3.6, -3.6], [4.2, -2], [4.5, -0.4], [4.1, 1.2], [4.4, 2.6]];
    for (let r = 0; r < riverPts.length - 1; r++) {
      const a = riverPts[r], b = riverPts[r + 1];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const seg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.03, len), mat(0x4aa3d8));
      seg.position.set((a[0] + b[0]) / 2, 0.03, (a[1] + b[1]) / 2);
      seg.rotation.y = Math.atan2(b[0] - a[0], b[1] - a[1]); scene.add(seg);
    }
    for (const e of EDGES) {
      const A = nodeById[e[0]], B = nodeById[e[1]];
      const len = Math.hypot(B.x - A.x, B.z - A.z);
      const road = new THREE.Mesh(
        new THREE.BoxGeometry(e[2] === 's' ? 0.07 : 0.11, 0.025, len),
        mat(e[2] === 's' ? 0xc0392b : 0xfff6dd));
      road.position.set((A.x + B.x) / 2, 0.04, (A.z + B.z) / 2);
      road.rotation.y = Math.atan2(B.x - A.x, B.z - A.z);
      road.receiveShadow = true; scene.add(road);
    }
    for (const n of NODES) {
      const node = nodeById[n[0]];
      const isGoal = n[4] === 'goal', isStart = n[4] === 'start';
      const disc = new THREE.Mesh(
        new THREE.CylinderGeometry(isGoal ? 0.42 : 0.23, isGoal ? 0.48 : 0.27, 0.12, 18),
        mat(isGoal ? 0xf2c230 : isStart ? 0x7fb069 : 0xffffff));
      disc.position.set(node.x, 0.08, node.z);
      disc.castShadow = true; disc.receiveShadow = true;
      disc.userData.nodeId = n[0];
      scene.add(disc); nodeMeshes[n[0]] = disc;
      const label = makeLabel(node.name, isGoal);
      label.position.set(node.x, isGoal ? 1.75 : 0.48, node.z);
      scene.add(label);
    }
    // ירושלים: חומה, מגדלים וכיפה מזהב
    const j = nodeById[GOAL], g = new THREE.Group();
    const gb = (w, hh, d, color, x, y, z) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, hh, d), mat(color));
      m.position.set(x, y, z); m.castShadow = true; g.add(m);
    };
    gb(1.5, 0.22, 1.5, 0xd8c49a, 0, 0.11, 0);
    gb(1.5, 0.5, 0.14, 0xcbb27f, 0, 0.45, -0.68); gb(1.5, 0.5, 0.14, 0xcbb27f, 0, 0.45, 0.68);
    gb(0.14, 0.5, 1.5, 0xcbb27f, -0.68, 0.45, 0); gb(0.14, 0.5, 1.5, 0xcbb27f, 0.68, 0.45, 0);
    [[-0.68, -0.68], [0.68, -0.68], [-0.68, 0.68], [0.68, 0.68]].forEach(p => {
      const t = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.85, 8), mat(0xbfa26e));
      t.position.set(p[0], 0.62, p[1]); t.castShadow = true; g.add(t);
    });
    gb(0.62, 0.42, 0.62, 0xe8dcc0, 0, 0.43, 0);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat(0xf2c230));
    dome.position.set(0, 0.64, 0); dome.castShadow = true; g.add(dome);
    g.position.set(j.x, 0, j.z); scene.add(g);
    // סימון "אתה כאן": טבעת זהב פועמת, חץ קופץ ושלט
    marker = new THREE.Group();
    markerRing = new THREE.Mesh(new THREE.RingGeometry(0.36, 0.5, 32),
      new THREE.MeshBasicMaterial({ color: 0xffb300, side: THREE.DoubleSide, transparent: true, opacity: 0.95 }));
    markerRing.rotation.x = -Math.PI / 2; markerRing.position.y = 0.17;
    marker.add(markerRing);
    markerArrow = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.42, 4), mat(0xffb300));
    markerArrow.rotation.x = Math.PI; markerArrow.castShadow = true;
    marker.add(markerArrow);
    const ml = makeLabel('אתה כאן', false);
    ml.position.y = 1.85;
    marker.add(ml);
    marker.visible = false;
    scene.add(marker);
    updateCamera();
    // גרירה לסיבוב, גלגלת/צביטה לזום, לחיצה על צומת מודגש לבחירת מהלך
    let dragging = null, moved = 0, pinchDist = 0;
    const el = renderer.domElement;
    el.addEventListener('pointerdown', e => { dragging = { x: e.clientX, y: e.clientY }; moved = 0; });
    el.addEventListener('pointermove', e => {
      if (!dragging) return;
      const dx = e.clientX - dragging.x, dy = e.clientY - dragging.y;
      moved += Math.abs(dx) + Math.abs(dy);
      camAz -= dx * 0.005;
      camHeight = Math.max(7, Math.min(22, camHeight + dy * 0.04));
      dragging = { x: e.clientX, y: e.clientY };
      updateCamera();
    });
    el.addEventListener('pointerup', e => {
      if (dragging && moved < 7) pickNode(e);
      dragging = null;
    });
    el.addEventListener('wheel', e => {
      camDist = Math.max(11, Math.min(27, camDist + e.deltaY * 0.02)); updateCamera();
    }, { passive: true });
    el.addEventListener('touchmove', e => {
      if (e.touches.length === 2) {
        const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
        if (pinchDist) { camDist = Math.max(11, Math.min(27, camDist - (d - pinchDist) * 0.05)); updateCamera(); }
        pinchDist = d;
      }
    }, { passive: true });
    el.addEventListener('touchend', () => { pinchDist = 0; });
    const clock = new THREE.Clock();
    (function animate() {
      requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      for (const id of highlighted) {
        const s = 1 + Math.sin(t * 5) * 0.22;
        nodeMeshes[id].scale.set(s, 1, s);
      }
      // חיילים מחליקים אל מיקומם מהשרת בכל עדכון (polling)
      pawns.forEach((p, i) => {
        const target = pawnTargets[i];
        if (!target) return;
        p.position.x += (target.x - p.position.x) * 0.08;
        p.position.z += (target.z - p.position.z) * 0.08;
        const d = Math.hypot(target.x - p.position.x, target.z - p.position.z);
        p.position.y = 0.12 + Math.min(0.45, d * 0.35);
      });
      if (marker && pawns[me()]) {
        marker.visible = true;
        marker.position.set(pawns[me()].position.x, 0, pawns[me()].position.z);
        const pulse = 1 + Math.sin(t * 4) * 0.18;
        markerRing.scale.set(pulse, pulse, 1);
        markerArrow.position.y = 1.45 + Math.abs(Math.sin(t * 3.2)) * 0.22;
      }
      renderer.render(scene, camera);
    })();
  }
  function pickNode(e) {
    if (!data || data.phase !== 'choose' || data.turn !== me()) return;
    const rect = renderer.domElement.getBoundingClientRect();
    const mouse = new THREE.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    const ray = new THREE.Raycaster();
    ray.setFromCamera(mouse, camera);
    const hits = ray.intersectObjects(Object.values(nodeMeshes));
    if (hits.length) {
      const id = hits[0].object.userData.nodeId;
      if ((data.legal || []).some(mv => mv.to === id)) go({ type: 'move', to: id, brave: braveMode });
    }
  }
  function makePawn(colorCss) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.55, 10), mat(new THREE.Color(colorCss).getHex()));
    body.position.y = 0.36; body.castShadow = true; g.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), mat(0xf2c99a));
    head.position.y = 0.78; head.castShadow = true; g.add(head);
    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.85, 5), mat(0x7a5230));
    staff.position.set(0.24, 0.45, 0); staff.rotation.z = 0.18; g.add(staff);
    scene.add(g);
    return g;
  }
  function syncBlocks() {
    if (!scene || !data) return;
    const wanted = {};
    for (const b of data.blocks || []) wanted[b.node] = b;
    for (const nodeId of Object.keys(blockMeshes)) {
      if (!wanted[nodeId]) { scene.remove(blockMeshes[nodeId]); delete blockMeshes[nodeId]; }
    }
    for (const b of data.blocks || []) {
      if (blockMeshes[b.node]) continue;
      const node = nodeById[b.node];
      const g = new THREE.Group();
      const color = new THREE.Color(v.players[b.owner].color).getHex();
      // מחסום: שני עמודים וקורה בצבע הבעלים, עם שלט
      [-0.28, 0.28].forEach(off => {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.55, 0.09), mat(0x7a5230));
        post.position.set(off, 0.3, 0); post.castShadow = true; g.add(post);
      });
      const beam = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.16, 0.1), mat(color));
      beam.position.y = 0.5; beam.castShadow = true; g.add(beam);
      const beam2 = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.12, 0.08), mat(0xffffff));
      beam2.position.y = 0.3; g.add(beam2);
      const label = makeLabel('🧱 חסום', false);
      label.position.y = 0.95;
      g.add(label);
      g.position.set(node.x, 0.1, node.z);
      scene.add(g);
      blockMeshes[b.node] = g;
    }
  }
  function syncPawns() {
    if (!scene || !data) return;
    if (pawns.length !== v.players.length) {
      pawns.forEach(p => scene.remove(p));
      pawns = v.players.map(p => makePawn(p.color));
      pawns.forEach((p, i) => {
        const node = nodeById[data.pos[i]];
        p.position.set(node.x, 0.12, node.z + 0.12);
      });
    }
    pawnTargets = data.pos.map((posId, i) => {
      const node = nodeById[posId];
      const same = data.pos.filter(p => p === posId);
      const idx = data.pos.slice(0, i + 1).filter(p => p === posId).length - 1;
      const off = same.length > 1 ? (idx - (same.length - 1) / 2) * 0.34 : 0;
      return { x: node.x + off, z: node.z + 0.12 };
    });
    // הדגשת צמתים שאפשר לעבור אליהם בתורי
    for (const id of highlighted) {
      const m = nodeMeshes[id];
      m.material = mat(nodeById[id].type === 'goal' ? 0xf2c230 : nodeById[id].type === 'start' ? 0x7fb069 : 0xffffff);
      m.scale.set(1, 1, 1);
    }
    highlighted = (data.legal || []).map(mv => mv.to);
    for (const id of highlighted) nodeMeshes[id].material = mat(0xffd34d);
    syncBlocks();
  }
  loadThree().then(t => { THREE = t; buildScene(); syncPawns(); })
    .catch(() => {
      sceneBox.replaceChildren(h('div', { class: 'muted', style: 'position:absolute;inset:0;display:grid;place-items:center;padding:16px;text-align:center' },
        'המפה התלת־ממדית לא נטענה, אבל אפשר לשחק עם הכפתורים למטה.'));
    });

  // ---------- ממשק ----------
  const timerTag = h('span', { class: 'tag', style: 'border-color:#ffc857' }, '');
  setInterval(() => {
    if (data && !data.over && data.deadlineAt) timerTag.textContent = `⏱ ${secondsLeft(data.deadlineAt)} שנ׳`;
  }, 500);

  function answerButtons(q, canAnswer) {
    return [
      h('p', { style: 'margin:6px 0' }, h('span', { class: 'tag' }, q.cat), ' ', h('b', {}, q.text)),
      h('div', { style: 'display:grid;grid-template-columns:1fr 1fr;gap:8px' },
        q.answers.filter(t => !q.hidden.includes(t)).map(t =>
          h('button', { disabled: !canAnswer || busy, onclick: () => go({ type: 'answer', text: t }) }, t))),
      h('button', {
        class: 'sec', style: 'margin-top:8px',
        disabled: !canAnswer || q.hintUsed || data.stars[me()] < 5 || busy,
        onclick: () => go({ type: 'hint' }),
      }, q.hintUsed ? 'הרמז כבר נוצל' : '💡 רמז: מסתיר 2 תשובות שגויות (−5⭐)'),
    ];
  }

  function paint() {
    if (!data) return;
    const myTurn = data.turn === me() && !data.over;
    info.replaceChildren(
      h('span', { class: 'tag' }, data.over ? 'המשחק נגמר' : data.phase === 'duel' ? '⚔️ דו־קרב בצומת' : `תור: ${nameOf(data.turn)}`),
      timerTag,
      h('span', { class: 'tag' }, `⭐ ${data.stars[me()]}${data.streak[me()] > 1 ? ` 🔥×${data.streak[me()]}` : ''}`),
      data.tokens && data.tokens[me()] ? h('span', { class: 'tag', style: 'border-color:#b7791f' }, '🧱 יש לך אסימון חסימה') : null,
    );
    myLine.textContent = `📍 אתה בצומת ${data.posNames[me()]} · נשארו ${data.distLeft[me()]} צמתים לירושלים`;
    const last = data.last;
    status.textContent =
      data.over ? `🏆 ${nameOf(data.winner)} הגיע/ה ראשון/ה לירושלים עם ${data.stars[data.winner]} כוכבים!`
      : last && last.kind === 'answer' && !last.ok ? `${nameOf(last.by)} טעה/תה. התשובה הנכונה הייתה: ${last.correct}`
      : last && last.kind === 'duel-end' ? (last.winner != null
          ? `⚔️ ${nameOf(last.winner)} ניצח/ה במפגש, ${nameOf(last.loser)} נדחק/ה ל${nodeById[last.loserTo].name}. התשובה הייתה: ${last.correct}`
          : `⚔️ המפגש נגמר בלי מנצח, ${nameOf(last.loser)} חזר/ה ל${nodeById[last.loserTo].name}. התשובה הייתה: ${last.correct}`)
      : last && last.kind === 'block-placed' ? `🧱 ${nameOf(last.by)} חסם/ה את ${nodeById[last.node].name}`
      : last && last.kind === 'timeout' ? `⏱ ${nameOf(last.by)} איחר/ה והתור עבר`
      : '';
    if (data.over) {
      ctl.replaceChildren(h('p', {}, 'כל הכבוד לעולי הרגל! אפשר להתחיל משחק חוזר מהכפתור למעלה.'));
    } else if (data.phase === 'choose') {
      if (myTurn) {
        const braveBtn = (on, label, sub) => h('button', {
          class: braveMode === on ? '' : 'sec',
          disabled: busy,
          onclick: () => { braveMode = on; paint(); },
        }, label, h('small', { style: 'display:block;font-weight:400' }, sub));
        ctl.replaceChildren(h('div', {},
          h('p', { style: 'margin:4px 0' }, 'לאן ממשיכים? בחרו צומת שכן (אפשר גם ללחוץ עליו במפה). צומת תפוס או חסום = דו־קרב!'),
          h('div', { style: 'display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px' },
            braveBtn(false, '🛡️ דרך בטוחה', 'שאלה רגילה, צעד אחד'),
            braveBtn(true, '🔥 מעז!', 'שאלה קשה יותר, נכון = צעד נוסף, טעות = −5⭐')),
          h('div', { style: 'display:grid;grid-template-columns:1fr 1fr;gap:8px' },
            data.legal.map(mv => h('button', {
              class: mv.shortcut ? 'danger' : '',
              disabled: busy,
              onclick: () => go({ type: 'move', to: mv.to, brave: braveMode }),
            },
              `${mv.to === GOAL ? '🏆 ' : ''}${mv.name}`,
              h('small', { style: 'display:block;font-weight:400' },
                `${mv.shortcut ? 'קיצור דרך · שאלה קשה · +20⭐' : 'דרך רגילה'} · משם ${mv.dist} לירושלים` +
                (mv.occupant != null ? `\n⚔️ ${nameOf(mv.occupant)} כבר שם — חסימה!` : '') +
                (mv.blockOwner != null && mv.blockOwner !== me() ? `\n🧱 חסום על ידי ${nameOf(mv.blockOwner)} — כניסה = דו־קרב!` : ''))))),
          (data.blockTargets || []).length
            ? h('div', { style: 'margin-top:10px' },
                h('p', { style: 'margin:4px 0' }, '🧱 יש לך אסימון חסימה! אפשר להניח אותו על צומת שכן (לא צורך את התור, פג בתחילת התור הבא שלך):'),
                h('div', { style: 'display:grid;grid-template-columns:1fr 1fr;gap:8px' },
                  data.blockTargets.map(t => h('button', {
                    class: 'sec', disabled: busy,
                    onclick: () => go({ type: 'block', to: t.to }),
                  }, `🧱 חסום את ${t.name}`))))
            : null,
        ));
      } else {
        ctl.replaceChildren(h('p', { class: 'muted' }, `ממתינים ל${nameOf(data.turn)} שיבחר/תבחר דרך…`));
      }
    } else if (data.phase === 'question') {
      const q = data.question;
      const answeredNames = (q.answered || []).map(nameOf).join(', ');
      ctl.replaceChildren(h('div', {},
        h('p', { style: 'margin:4px 0' }, myTurn
          ? `בדרך ל${q.toName}${q.shortcut ? ' · קיצור דרך!' : ''}${q.brave ? ' · 🔥 מעז!' : ''} — התשובה שלך קובעת את המעבר`
          : `${nameOf(q.answering)} בדרך ל${q.toName}${q.brave ? ' ומעז/ה 🔥' : ''}. גם אתה יכול לענות מהצד: נכון = +5⭐, הראשון מהצד שעונה נכון מקבל גם אסימון חסימה 🧱`),
        q.myAnswered
          ? h('p', { class: 'muted' }, 'ענית! מחכים להכרעה של מי שבתור…')
          : h('div', {}, ...answerButtons(q, true)),
        answeredNames ? h('p', { class: 'muted', style: 'font-size:.88rem' }, `כבר ענו מהצד: ${answeredNames}`) : null,
      ));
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
            d.wrong.attacker || d.wrong.defender ? 'היריב כבר טעה — תשובה נכונה שלכם סוגרת את הדו־קרב!' : 'מהר! מי שעונה נכון ראשון לוקח את הצומת.'),
        ));
      } else {
        const answeredNames = (d.question.answered || []).map(nameOf).join(', ');
        ctl.replaceChildren(h('div', {},
          h('p', { style: 'margin:4px 0' }, head + ' גם צופים יכולים לענות מהצד: נכון = +5⭐, הראשון מהצד שעונה נכון מקבל אסימון חסימה 🧱'),
          d.question.myAnswered
            ? h('p', { class: 'muted' }, 'ענית! מחכים להכרעת הדו־קרב…')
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
        'כל אחד יוצא מנקודת מוצא אחרת, כולן 7 צמתים מירושלים. כולם עונים על כל שאלה: מי שלא בתור וענה נכון מקבל כוכבים, והראשון מהצד גם אסימון חסימה. ' +
        'אפשר להעז: שאלה קשה יותר תמורת צעד נוסף, וטעות עולה 5 כוכבים. צומת תפוס או חסום באסימון עוצר את הדרך: נכנסים אליו רק אם מנצחים בדו־קרב ידע, והמפסיד נדחק אחורה. הראשון שמגיע לירושלים מנצח.'));
    logBox.replaceChildren(...v.log.slice().reverse().map(l => h('div', {}, l.text)));
    syncPawns();
  }

  return {
    update(view) {
      v = view;
      data = view.data;
      if (view.version === lastVersion && data) { syncPawns(); return; }
      lastVersion = view.version;
      paint();
    },
  };
}
