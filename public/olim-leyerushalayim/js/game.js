// "עולים לירושלים" — משחק ידע תלת־ממדי ב-HTML5 פשוט.
// בלי מנוע משחקים ובלי מודלים חיצוניים: כל הצורות נוצרות כאן בקוד (קוביות, גלילים, חרוטים).
(function () {
"use strict";

// ---------- מפה: צמתים ודרכים ----------
// [מזהה, שם, x, z, סוג]  x=מזרח/מערב, z=צפון(-)/דרום(+)
var NODES = [
["dan","דן",3.2,-6.8,"start"],["hazor","חצור",2.2,-6.2,""],["kedesh","קדש",1.2,-6.6,""],
["safed","צפת",1.6,-5.4,""],["tiberias","טבריה",2.8,-4.8,""],["katzrin","קצרין",4.2,-5.6,""],
["akko","עכו",-3.8,-5.2,"start"],["haifa","חיפה",-4.0,-3.9,""],["yodfat","יודפת",-1.4,-5.0,""],
["zippori","ציפורי",-0.6,-4.5,""],["nazareth","נצרת",0.2,-4.2,""],["eindor","עין דור",1.6,-3.9,""],
["beitshan","בית שאן",3.4,-3.4,""],["megiddo","מגידו",-1.6,-3.5,""],["yizrael","יזרעאל",-0.2,-3.3,""],
["dor","דור",-3.9,-2.7,""],["caesarea","קיסריה",-4.1,-1.9,""],["samaria","שומרון",0.6,-2.3,""],
["shechem","שכם",1.2,-1.9,""],["shiloh","שילה",2.0,-1.4,""],["ramot","רמות גלעד",5.8,-3.4,"start"],
["pnuel","פנואל",5.4,-2.9,""],["mahanayim","מחנים",5.0,-2.4,""],["sukkot","סוכות",4.2,-2.0,""],
["gilgal","גלגל",4.0,-1.1,""],["jericho","יריחו",4.4,-0.2,""],["beit_arava","בית הערבה",3.7,0.3,""],
["anatot","ענתות",3.2,-0.3,""],["aphek","אפק",-2.9,-1.2,""],["jaffa","יפו",-4.3,-0.1,""],
["lod","לוד",-2.4,0.3,""],["modiin","מודיעין",-1.3,-0.2,""],["beit_horon","בית חורון",-0.3,-0.7,""],
["gibeon","גבעון",0.7,-0.4,""],["bethel","בית אל",1.7,-0.8,""],["jerusalem","ירושלים",2.2,0.7,"goal"],
["gezer","גזר",-2.6,1.0,""],["ekron","עקרון",-3.2,0.5,""],["yavne","יבנה",-3.7,1.2,""],
["ashdod","אשדוד",-4.3,1.6,""],["beit_shemesh","בית שמש",-1.5,1.1,""],["azekah","עזקה",-2.1,1.9,""],
["gat","גת",-3.4,2.2,""],["ashkelon","אשקלון",-4.4,2.8,""],["lachish","לכיש",-2.7,2.8,""],
["beit_guvrin","בית גוברין",-1.9,2.7,""],["bethlehem","בית לחם",2.0,1.7,""],["tekoa","תקוע",2.9,2.1,""],
["ein_gedi","עין גדי",4.3,2.0,""],["qumran","קומראן",3.9,1.2,""],["hebron","חברון",1.3,3.1,""],
["beit_tzur","בית צור",1.7,2.4,""],["zif","זיף",2.0,4.0,""],["masada","מצדה",3.9,3.4,""],
["arad","ערד",2.6,4.6,""],["beersheva","באר שבע",-0.7,4.9,"start"],["gerar","גרר",-2.4,3.9,""],
["tziklag","צקלג",-3.0,3.4,""],["gaza","עזה",-4.6,3.8,""],["dimona","דימונה",0.9,5.4,""],
["kadesh_barnea","קדש ברנע",-1.9,6.4,""],["maon","מעון",1.2,4.3,""],["eshtemoa","אשתמוע",0.5,3.9,""]
];
// [צומת, צומת, "s" = קיצור דרך עם שאלה קשה]
var EDGES = [
["dan","hazor"],["dan","katzrin"],["hazor","kedesh"],["hazor","safed"],["kedesh","safed"],
["safed","tiberias"],["safed","zippori"],["tiberias","katzrin"],["tiberias","eindor"],
["akko","haifa"],["akko","yodfat"],["haifa","dor"],["yodfat","zippori"],["zippori","nazareth"],
["nazareth","eindor"],["nazareth","yizrael"],["eindor","beitshan"],["megiddo","yizrael"],
["megiddo","dor"],["yizrael","samaria"],["dor","caesarea"],["caesarea","aphek"],
["samaria","shechem"],["shechem","shiloh"],["shiloh","bethel"],["beitshan","sukkot"],
["ramot","pnuel"],["pnuel","mahanayim"],["mahanayim","sukkot"],["sukkot","gilgal"],
["gilgal","jericho"],["jericho","beit_arava"],["beit_arava","anatot"],["anatot","jerusalem"],
["aphek","jaffa"],["aphek","lod"],["jaffa","lod"],["lod","modiin"],["modiin","beit_horon"],
["beit_horon","gibeon"],["gibeon","bethel"],["gibeon","jerusalem"],["bethel","jerusalem"],
["lod","gezer"],["gezer","ekron"],["ekron","yavne"],["yavne","ashdod"],["ashdod","gat"],
["gezer","beit_shemesh"],["beit_shemesh","azekah"],["azekah","gat"],["gat","ashkelon"],
["azekah","lachish"],["lachish","beit_guvrin"],["beit_guvrin","eshtemoa"],["ashkelon","gaza"],
["gaza","tziklag"],["tziklag","gerar"],["gerar","beersheva"],
["beersheva","kadesh_barnea"],["beersheva","dimona"],["dimona","arad"],["arad","maon"],
["maon","zif"],["maon","eshtemoa"],["zif","hebron"],["hebron","beit_tzur"],
["beit_tzur","bethlehem"],["bethlehem","jerusalem"],["bethlehem","tekoa"],["tekoa","ein_gedi"],
["ein_gedi","qumran"],["qumran","beit_arava"],["ein_gedi","masada"],["masada","arad"],
["jericho","qumran"],["shiloh","gilgal"],["beitshan","gilgal"],["haifa","megiddo"],
["yodfat","megiddo"],["caesarea","megiddo"],["modiin","gezer"],
// קיצורי דרך: שאלה קשה, אבל חוסכים צומת
["safed","nazareth","s"],["tiberias","beitshan","s"],["shechem","bethel","s"],
["modiin","gibeon","s"],["lachish","beit_shemesh","s"],["caesarea","lod","s"],
["akko","zippori","s"],["beersheva","eshtemoa","s"],["ashkelon","lachish","s"]
];
var GOAL = "jerusalem";
var STARTS = NODES.filter(function (n) { return n[4] === "start"; }).map(function (n) { return n[0]; });

var nodeById = {}, adj = {};
NODES.forEach(function (n) { nodeById[n[0]] = { id: n[0], name: n[1], x: n[2], z: n[3], type: n[4] }; adj[n[0]] = []; });
EDGES.forEach(function (e) {
  adj[e[0]].push({ to: e[1], shortcut: e[2] === "s" });
  adj[e[1]].push({ to: e[0], shortcut: e[2] === "s" });
});
// מרחק (בצמתים) מכל צומת לירושלים
var distToGoal = {};
(function () {
  var q = [GOAL]; distToGoal[GOAL] = 0;
  while (q.length) {
    var cur = q.shift();
    adj[cur].forEach(function (e) {
      if (distToGoal[e.to] === undefined) { distToGoal[e.to] = distToGoal[cur] + 1; q.push(e.to); }
    });
  }
})();

// ---------- מצב משחק ----------
var players = [], phase = "start", currentQuestion = null, pendingMove = null;
var usedQuestions = {}, score = 0, streak = 0, busy = false;
var COLORS = [0x2471c9, 0xd64545, 0x8e44ad];
var NAMES = ["אתה", "דנה", "יואב"];

// ---------- סצנת תלת־מימד ----------
var container = document.getElementById("scene");
var scene = new THREE.Scene();
scene.background = new THREE.Color(0x9fd0ee);
scene.fog = new THREE.Fog(0x9fd0ee, 26, 46);
var camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 100);
var renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
container.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xffffff, 0x8a9a5b, 0.85));
var sun = new THREE.DirectionalLight(0xfff2cc, 0.9);
sun.position.set(8, 16, 6); sun.castShadow = true;
sun.shadow.camera.left = -12; sun.shadow.camera.right = 12;
sun.shadow.camera.top = 12; sun.shadow.camera.bottom = -12;
scene.add(sun);

function mat(color) { return new THREE.MeshLambertMaterial({ color: color }); }
function box(w, h, d, color, x, y, z) {
  var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color));
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; scene.add(m); return m;
}
function cone(r, h, color, x, y, z) {
  var m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), mat(color));
  m.position.set(x, y, z); m.castShadow = true; scene.add(m); return m;
}

// קרקע, ים, כתמי ירוק ומדבר
var ground = new THREE.Mesh(new THREE.PlaneGeometry(19, 17), mat(0xdcc98f));
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
var sea = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 17), mat(0x3d8fc4));
sea.rotation.x = -Math.PI / 2; sea.position.set(-7.2, 0.02, 0); scene.add(sea);
[[-1,-4.5,4.6,0x9fbf6a],[1.5,-2,4,0xa9c474],[-2.5,0.5,3.6,0xb5c67e],[0.5,3.5,4.4,0xe3cf9a],[4.5,1,3,0xe8d5a3]].forEach(function (p) {
  var c = new THREE.Mesh(new THREE.CircleGeometry(p[2], 24), mat(p[3]));
  c.rotation.x = -Math.PI / 2; c.position.set(p[0], 0.015, p[1]); c.receiveShadow = true; scene.add(c);
});
// גבעות ועצים פשוטים
var seed = 7;
function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
for (var i = 0; i < 26; i++) {
  var hx = -4 + rnd() * 10, hz = -7 + rnd() * 14;
  if (Math.hypot(hx - 2.2, hz - 0.7) < 1.6) continue;
  cone(0.5 + rnd() * 0.7, 0.5 + rnd() * 0.8, 0xbfae7d, hx, 0.3, hz);
}
for (var j = 0; j < 90; j++) {
  var tx = -4.6 + rnd() * 10.5, tz = -7 + rnd() * 12;
  cone(0.14, 0.42, 0x4e7d3a, tx, 0.28, tz);
  var trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.18, 5), mat(0x7a5230));
  trunk.position.set(tx, 0.09, tz); scene.add(trunk);
}
// הירדן
var riverPts = [[3.4,-6.6],[3.1,-5],[3.6,-3.6],[4.2,-2],[4.5,-0.4],[4.1,1.2],[4.4,2.6]];
for (var r = 0; r < riverPts.length - 1; r++) {
  var a = riverPts[r], b = riverPts[r + 1];
  var len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  var seg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.03, len), mat(0x4aa3d8));
  seg.position.set((a[0] + b[0]) / 2, 0.03, (a[1] + b[1]) / 2);
  seg.rotation.y = Math.atan2(b[0] - a[0], b[1] - a[1]); scene.add(seg);
}

// דרכים בין צמתים
EDGES.forEach(function (e) {
  var A = nodeById[e[0]], B = nodeById[e[1]];
  var len = Math.hypot(B.x - A.x, B.z - A.z);
  var road = new THREE.Mesh(
    new THREE.BoxGeometry(e[2] === "s" ? 0.07 : 0.11, 0.025, len),
    mat(e[2] === "s" ? 0xc0392b : 0xfff6dd));
  road.position.set((A.x + B.x) / 2, 0.04, (A.z + B.z) / 2);
  road.rotation.y = Math.atan2(B.x - A.x, B.z - A.z);
  road.receiveShadow = true; scene.add(road);
});

// צמתים + שמות
var nodeMeshes = {};
function makeLabel(text, big) {
  var c = document.createElement("canvas"); c.width = 256; c.height = 64;
  var g = c.getContext("2d");
  g.font = "bold 34px Arial"; g.textAlign = "center"; g.textBaseline = "middle";
  g.lineWidth = 7; g.strokeStyle = "rgba(255,252,240,0.92)";
  g.strokeText(text, 128, 34); g.fillStyle = "#173a5e"; g.fillText(text, 128, 34);
  var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthTest: false }));
  sp.scale.set(big ? 2.2 : 1.45, big ? 0.55 : 0.36, 1);
  return sp;
}
NODES.forEach(function (n) {
  var node = nodeById[n[0]];
  var isGoal = n[4] === "goal", isStart = n[4] === "start";
  var disc = new THREE.Mesh(
    new THREE.CylinderGeometry(isGoal ? 0.42 : 0.23, isGoal ? 0.48 : 0.27, 0.12, 18),
    mat(isGoal ? 0xf2c230 : isStart ? 0x7fb069 : 0xffffff));
  disc.position.set(node.x, 0.08, node.z);
  disc.castShadow = true; disc.receiveShadow = true;
  disc.userData.nodeId = n[0];
  scene.add(disc); nodeMeshes[n[0]] = disc;
  var label = makeLabel(node.name, isGoal);
  label.position.set(node.x, isGoal ? 1.75 : 0.48, node.z);
  scene.add(label);
});

// ירושלים: חומה, מגדלים וכיפה מזהב — הכול מקוביות וגלילים
(function buildJerusalem() {
  var j = nodeById[GOAL], g = new THREE.Group();
  function gb(w, h, d, color, x, y, z) {
    var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color));
    m.position.set(x, y, z); m.castShadow = true; g.add(m);
  }
  gb(1.5, 0.22, 1.5, 0xd8c49a, 0, 0.11, 0);
  gb(1.5, 0.5, 0.14, 0xcbb27f, 0, 0.45, -0.68); gb(1.5, 0.5, 0.14, 0xcbb27f, 0, 0.45, 0.68);
  gb(0.14, 0.5, 1.5, 0xcbb27f, -0.68, 0.45, 0); gb(0.14, 0.5, 1.5, 0xcbb27f, 0.68, 0.45, 0);
  [[-0.68,-0.68],[0.68,-0.68],[-0.68,0.68],[0.68,0.68]].forEach(function (p) {
    var t = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.85, 8), mat(0xbfa26e));
    t.position.set(p[0], 0.62, p[1]); t.castShadow = true; g.add(t);
  });
  gb(0.62, 0.42, 0.62, 0xe8dcc0, 0, 0.43, 0);
  var dome = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat(0xf2c230));
  dome.position.set(0, 0.64, 0); dome.castShadow = true; g.add(dome);
  g.position.set(j.x, 0, j.z); scene.add(g);
})();

// חיילי שחקנים
function makePawn(color) {
  var g = new THREE.Group();
  var body = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.55, 10), mat(color));
  body.position.y = 0.36; body.castShadow = true; g.add(body);
  var head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), mat(0xf2c99a));
  head.position.y = 0.78; head.castShadow = true; g.add(head);
  var staff = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.85, 5), mat(0x7a5230));
  staff.position.set(0.24, 0.45, 0); staff.rotation.z = 0.18; g.add(staff);
  scene.add(g); return g;
}
function placePawn(p, animateTo) {
  var node = nodeById[p.node];
  var same = players.filter(function (q) { return q.node === p.node; });
  var idx = same.indexOf(p);
  var off = same.length > 1 ? (idx - (same.length - 1) / 2) * 0.34 : 0;
  var target = { x: node.x + off, z: node.z + 0.12 };
  if (!animateTo) { p.mesh.position.set(target.x, 0.12, target.z); return Promise.resolve(); }
  var from = { x: p.mesh.position.x, z: p.mesh.position.z }, t0 = performance.now();
  return new Promise(function (resolve) {
    (function step(now) {
      var t = Math.min(1, (now - t0) / 650);
      p.mesh.position.x = from.x + (target.x - from.x) * t;
      p.mesh.position.z = from.z + (target.z - from.z) * t;
      p.mesh.position.y = 0.12 + Math.sin(t * Math.PI) * 0.45;
      if (t < 1) requestAnimationFrame(step); else resolve();
    })(t0);
  });
}

// סימון ברור של מיקום השחקן: טבעת זהב פועמת, חץ קופץ ושלט "אתה כאן"
var playerMarker = new THREE.Group();
var markerRing = new THREE.Mesh(new THREE.RingGeometry(0.36, 0.5, 32),
  new THREE.MeshBasicMaterial({ color: 0xffb300, side: THREE.DoubleSide, transparent: true, opacity: 0.95 }));
markerRing.rotation.x = -Math.PI / 2; markerRing.position.y = 0.17;
playerMarker.add(markerRing);
var markerArrow = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.42, 4), mat(0xffb300));
markerArrow.rotation.x = Math.PI; markerArrow.castShadow = true;
playerMarker.add(markerArrow);
var markerLabel = makeLabel("אתה כאן", false);
markerLabel.position.y = 1.85;
playerMarker.add(markerLabel);
playerMarker.visible = false;
scene.add(playerMarker);

// ---------- מצלמה: סיבוב וזום בגרירה ----------
var camAz = 0, camDist = 19, camHeight = 15;
function updateCamera() {
  camera.position.set(Math.sin(camAz) * camDist, camHeight, Math.cos(camAz) * camDist);
  camera.lookAt(0.2, 0, -0.3);
}
updateCamera();
var dragging = null, moved = 0, pinchDist = 0;
renderer.domElement.addEventListener("pointerdown", function (e) {
  dragging = { x: e.clientX, y: e.clientY }; moved = 0;
});
addEventListener("pointermove", function (e) {
  if (!dragging) return;
  var dx = e.clientX - dragging.x, dy = e.clientY - dragging.y;
  moved += Math.abs(dx) + Math.abs(dy);
  camAz -= dx * 0.005;
  camHeight = Math.max(7, Math.min(22, camHeight + dy * 0.04));
  dragging = { x: e.clientX, y: e.clientY };
  updateCamera();
});
addEventListener("pointerup", function (e) {
  if (dragging && moved < 7 && phase === "choose" && !busy) pickNode(e);
  dragging = null;
});
renderer.domElement.addEventListener("wheel", function (e) {
  camDist = Math.max(11, Math.min(27, camDist + e.deltaY * 0.02)); updateCamera();
}, { passive: true });
renderer.domElement.addEventListener("touchmove", function (e) {
  if (e.touches.length === 2) {
    var d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
    if (pinchDist) { camDist = Math.max(11, Math.min(27, camDist - (d - pinchDist) * 0.05)); updateCamera(); }
    pinchDist = d;
  }
}, { passive: true });
renderer.domElement.addEventListener("touchend", function () { pinchDist = 0; });

var raycaster = new THREE.Raycaster();
function pickNode(e) {
  var mouse = new THREE.Vector2((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  raycaster.setFromCamera(mouse, camera);
  var hits = raycaster.intersectObjects(Object.values(nodeMeshes));
  if (hits.length) {
    var id = hits[0].object.userData.nodeId;
    var edge = adj[players[0].node].filter(function (x) { return x.to === id; })[0];
    if (edge) chooseMove(edge);
  }
}

// הדגשת צמתים אפשריים
var highlighted = [];
function highlight(ids) {
  highlighted.forEach(function (id) {
    var m = nodeMeshes[id];
    m.material = mat(nodeById[id].type === "goal" ? 0xf2c230 : nodeById[id].type === "start" ? 0x7fb069 : 0xffffff);
    m.scale.set(1, 1, 1);
  });
  highlighted = ids.slice();
  highlighted.forEach(function (id) { nodeMeshes[id].material = mat(0xffd34d); });
}

// ---------- צלילים קטנים ----------
var audioCtx = null;
function beep(freq, dur, delay) {
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    var o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.frequency.value = freq; o.type = "sine";
    g.gain.setValueAtTime(0.12, audioCtx.currentTime + (delay || 0));
    g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + (delay || 0) + dur);
    o.connect(g); g.connect(audioCtx.destination);
    o.start(audioCtx.currentTime + (delay || 0)); o.stop(audioCtx.currentTime + (delay || 0) + dur);
  } catch (err) { /* בלי צליל זה גם בסדר */ }
}

// ---------- ממשק ----------
var el = function (id) { return document.getElementById(id); };
function banner(text, ms) {
  var b = el("banner"); b.textContent = text; b.classList.remove("hidden");
  clearTimeout(banner._t);
  banner._t = setTimeout(function () { b.classList.add("hidden"); }, ms || 1600);
}
function updateHud() {
  el("score").textContent = "⭐ " + score + (streak > 1 ? "  🔥×" + streak : "");
  el("players").innerHTML = players.map(function (p, i) {
    return '<span class="player-chip' + (p.active ? " active" : "") + '">' +
      '<span class="dot" style="background:#' + COLORS[i].toString(16).padStart(6, "0") + '"></span>' +
      p.name + " · " + nodeById[p.node].name + " (" + distToGoal[p.node] + ")</span>";
  }).join("");
  if (players.length) el("distance").textContent = "📍 אתה בצומת " + nodeById[players[0].node].name + " · נשארו " + distToGoal[players[0].node] + " צמתים לירושלים";
}
function shuffle(arr) {
  for (var i = arr.length - 1; i > 0; i--) {
    var k = Math.floor(Math.random() * (i + 1)), t = arr[i]; arr[i] = arr[k]; arr[k] = t;
  }
  return arr;
}

function showStartChoices() {
  phase = "start"; busy = false;
  el("turn-label").textContent = "בחרו נקודת מוצא";
  el("message").textContent = "מאיפה יוצאים לדרך? במפה " + NODES.length + " צמתים ו-" + window.QUESTIONS.length +
    " שאלות. כל מעבר לצומת הבא דורש תשובה נכונה. דרכים אדומות הן קיצורי דרך עם שאלה קשה. ואם נוחתים בצומת ששחקן אחר כבר עומד בו — אין מעבר חופשי: יש מפגש, שאלת דו־קרב, והמפסיד נדחק צומת אחד אחורה. הראשון שמגיע לירושלים מנצח — דנה ויואב כבר מחממים מנועים.";
  el("answers").classList.add("hidden"); el("hint").classList.add("hidden");
  var box = el("choices"); box.classList.remove("hidden"); box.innerHTML = "";
  var labels = { dan: "מהצפון הרחוק", akko: "מהחוף", beersheva: "מהנגב", ramot: "מעבר הירדן" };
  STARTS.forEach(function (id) {
    var b = document.createElement("button");
    b.className = "choice-btn";
    b.innerHTML = nodeById[id].name + "<small>" + labels[id] + " · " + distToGoal[id] + " צמתים לירושלים</small>";
    b.onclick = function () { startGame(id); };
    box.appendChild(b);
  });
  highlight(STARTS);
}

function startGame(startId) {
  players.forEach(function (p) { scene.remove(p.mesh); });
  score = 0; streak = 0; usedQuestions = {};
  var others = STARTS.filter(function (id) { return id !== startId; })
    .sort(function (a, b) { return Math.abs(distToGoal[a] - distToGoal[startId]) - Math.abs(distToGoal[b] - distToGoal[startId]); })
    .slice(0, 2);
  players = [startId].concat(others).map(function (node, i) {
    return { name: NAMES[i], node: node, mesh: makePawn(COLORS[i]), active: i === 0, ai: i > 0 };
  });
  players.forEach(function (p) { placePawn(p, false); });
  banner("יוצאים לדרך מ" + nodeById[startId].name + "! 🏔️");
  beep(523, 0.15); beep(659, 0.15, 0.12); beep(784, 0.25, 0.24);
  showChoices();
}

function showChoices() {
  phase = "choose"; busy = false;
  players.forEach(function (p, i) { p.active = i === 0; });
  updateHud();
  var here = players[0].node;
  el("turn-label").textContent = "התור שלך · אתה ב" + nodeById[here].name;
  el("message").textContent = "לאן ממשיכים? בחרו צומת שכן (אפשר גם ללחוץ עליו במפה).";
  el("answers").classList.add("hidden"); el("hint").classList.add("hidden");
  var box = el("choices"); box.classList.remove("hidden"); box.innerHTML = "";
  var options = adj[here].slice().sort(function (a, b) { return distToGoal[a.to] - distToGoal[b.to]; });
  options.forEach(function (edge) {
    var b = document.createElement("button");
    b.className = "choice-btn" + (edge.shortcut ? " shortcut" : "");
    var occupant = players.slice(1).filter(function (q) { return q.node === edge.to; })[0];
    b.innerHTML = (edge.to === GOAL ? "🏆 " : "") + nodeById[edge.to].name +
      "<small>" + (edge.shortcut ? "קיצור דרך · שאלה קשה · ‎+20⭐" : "דרך רגילה") +
      " · משם " + distToGoal[edge.to] + " צמתים לירושלים" +
      (occupant ? "<br>⚔️ " + occupant.name + " כבר שם — נחיתה שם פירושה מפגש!" : "") + "</small>";
    b.onclick = function () { chooseMove(edge); };
    box.appendChild(b);
  });
  highlight(options.map(function (e) { return e.to; }));
}

function pickQuestion(level) {
  var pool = window.QUESTIONS.map(function (q, i) { return { q: q, i: i }; })
    .filter(function (x) { return x.q[0] === level && !usedQuestions[x.i]; });
  if (!pool.length) {
    window.QUESTIONS.forEach(function (q, i) { if (q[0] === level) delete usedQuestions[i]; });
    pool = window.QUESTIONS.map(function (q, i) { return { q: q, i: i }; }).filter(function (x) { return x.q[0] === level; });
  }
  var chosen = pool[Math.floor(Math.random() * pool.length)];
  usedQuestions[chosen.i] = true;
  return chosen.q;
}

function chooseMove(edge) {
  if (busy || phase !== "choose") return;
  phase = "question"; pendingMove = edge; highlight([]);
  var level = edge.shortcut ? 3 : (distToGoal[edge.to] <= 2 ? 2 : (Math.random() < 0.6 ? 1 : 2));
  currentQuestion = pickQuestion(level);
  el("turn-label").textContent = "בדרך ל" + nodeById[edge.to].name + (edge.shortcut ? " · קיצור דרך!" : "");
  el("message").innerHTML = '<span class="cat">' + currentQuestion[1] + "</span>" + currentQuestion[2];
  el("choices").classList.add("hidden");
  var box = el("answers"); box.classList.remove("hidden"); box.innerHTML = "";
  var answers = shuffle([currentQuestion[3], currentQuestion[4], currentQuestion[5], currentQuestion[6]]);
  answers.forEach(function (text) {
    var b = document.createElement("button");
    b.className = "answer-btn"; b.textContent = text;
    b.onclick = function () { answer(b, text); };
    box.appendChild(b);
  });
  var hintBtn = el("hint");
  hintBtn.classList.remove("hidden"); hintBtn.disabled = score < 5;
  hintBtn.onclick = function () {
    if (score < 5) return;
    score -= 5; hintBtn.disabled = true; updateHud();
    var wrong = Array.prototype.filter.call(box.children, function (b) { return b.textContent !== currentQuestion[3] && !b.disabled; });
    shuffle(wrong).slice(0, 2).forEach(function (b) { b.disabled = true; b.style.visibility = "hidden"; });
  };
}

function answer(btn, text) {
  if (busy) return;
  busy = true;
  var correct = text === currentQuestion[3];
  Array.prototype.forEach.call(el("answers").children, function (b) {
    b.disabled = true;
    if (b.textContent === currentQuestion[3]) b.classList.add("correct");
  });
  el("hint").classList.add("hidden");
  if (correct) {
    streak++;
    var gained = (pendingMove.shortcut ? 20 : 10) + (streak > 1 ? (streak - 1) * 2 : 0);
    score += gained;
    el("message").textContent = "נכון! +" + gained + "⭐" + (streak > 1 ? " (רצף של " + streak + "! 🔥)" : "") + " מתקדמים ל" + nodeById[pendingMove.to].name + ".";
    beep(784, 0.15); beep(1047, 0.25, 0.12);
    var prevNode = players[0].node;
    players[0].node = pendingMove.to;
    updateHud();
    placePawn(players[0], true).then(function () {
      players.forEach(function (p) { placePawn(p, false); });
      if (players[0].node === GOAL) return endGame(0);
      var occupant = occupantAt(players[0].node, players[0]);
      if (occupant) return startDuel(players[0], occupant, prevNode, function () { setTimeout(aiTurns, 500); });
      setTimeout(aiTurns, 700);
    });
  } else {
    streak = 0;
    btn.classList.add("wrong");
    el("message").textContent = "לא בדיוק. התשובה הנכונה: " + currentQuestion[3] + ". נשארים ב" + nodeById[players[0].node].name + " לסיבוב הזה.";
    beep(220, 0.3);
    updateHud();
    setTimeout(aiTurns, 1600);
  }
}

// ---------- מפגש בצומת: אין מעבר חופשי ----------
function occupantAt(nodeId, except) {
  return players.filter(function (q) { return q !== except && q.node === nodeId; })[0] || null;
}
function retreatNode(player) {
  var options = adj[player.node].map(function (e) { return e.to; })
    .filter(function (id) { return id !== GOAL; })
    .sort(function (a, b) { return distToGoal[b] - distToGoal[a]; });
  var free = options.filter(function (id) { return !occupantAt(id, player); });
  return (free.length ? free : options)[0];
}
function startDuel(attacker, defender, attackerReturnNode, onDone) {
  phase = "duel"; busy = false;
  highlight([]);
  banner("⚔️ מפגש בצומת " + nodeById[defender.node].name + "!", 1800);
  beep(392, 0.18); beep(392, 0.18, 0.22);
  var playerIsAttacker = attacker === players[0];
  currentQuestion = pickQuestion(distToGoal[defender.node] <= 2 ? 3 : 2);
  el("turn-label").textContent = "⚔️ מפגש ב" + nodeById[defender.node].name + ": אתה מול " + (playerIsAttacker ? defender.name : attacker.name);
  el("message").innerHTML = (playerIsAttacker
      ? defender.name + " כבר עומדת בצומת הזה ולא נותנת לעבור. ענה נכון והיא תידחק אחורה; טעה, ואתה חוזר לצומת שממנו באת.<br>"
      : attacker.name + " נחתה על הצומת שלך ומנסה לדחוק אותך. ענה נכון והיא תידחק אחורה; טעה, ואתה נדחק צומת אחד אחורה.<br>") +
    '<span class="cat">' + currentQuestion[1] + "</span>" + currentQuestion[2];
  el("choices").classList.add("hidden");
  var box = el("answers"); box.classList.remove("hidden"); box.innerHTML = "";
  shuffle([currentQuestion[3], currentQuestion[4], currentQuestion[5], currentQuestion[6]]).forEach(function (text) {
    var b = document.createElement("button");
    b.className = "answer-btn"; b.textContent = text;
    b.onclick = function () { duelAnswer(b, text, attacker, defender, attackerReturnNode, onDone); };
    box.appendChild(b);
  });
  var hintBtn = el("hint");
  hintBtn.classList.remove("hidden"); hintBtn.disabled = score < 5;
  hintBtn.onclick = function () {
    if (score < 5) return;
    score -= 5; hintBtn.disabled = true; updateHud();
    var wrong = Array.prototype.filter.call(box.children, function (b) { return b.textContent !== currentQuestion[3] && !b.disabled; });
    shuffle(wrong).slice(0, 2).forEach(function (b) { b.disabled = true; b.style.visibility = "hidden"; });
  };
}
function duelAnswer(btn, text, attacker, defender, attackerReturnNode, onDone) {
  if (busy) return;
  busy = true;
  var correct = text === currentQuestion[3];
  Array.prototype.forEach.call(el("answers").children, function (b) {
    b.disabled = true;
    if (b.textContent === currentQuestion[3]) b.classList.add("correct");
  });
  el("hint").classList.add("hidden");
  var loser, loserTarget;
  if (correct) {
    score += 15;
    loser = attacker === players[0] ? defender : attacker;
    loserTarget = retreatNode(loser);
    el("message").textContent = "ניצחת במפגש! +15⭐ " + loser.name + " נדחקת אחורה ל" + nodeById[loserTarget].name + ", והצומת נשאר שלך.";
    beep(880, 0.18); beep(1175, 0.3, 0.14);
  } else {
    btn.classList.add("wrong"); streak = 0;
    loser = players[0];
    loserTarget = attacker === players[0] ? attackerReturnNode : retreatNode(players[0]);
    el("message").textContent = "הפסדת במפגש. התשובה הנכונה: " + currentQuestion[3] + ". אתה נדחק אחורה ל" + nodeById[loserTarget].name + ".";
    beep(196, 0.35);
  }
  loser.node = loserTarget;
  updateHud();
  setTimeout(function () {
    placePawn(loser, true).then(function () {
      players.forEach(function (q) { placePawn(q, false); });
      updateHud();
      setTimeout(onDone, 500);
    });
  }, 900);
}

function aiTurns() {
  var chain = Promise.resolve();
  players.slice(1).forEach(function (p) {
    chain = chain.then(function () { return aiMove(p); });
  });
  chain.then(function () {
    var winner = players.findIndex(function (p) { return p.node === GOAL; });
    if (winner > 0) endGame(winner); else showChoices();
  });
}
function aiMove(p) {
  players.forEach(function (q) { q.active = q === p; });
  updateHud();
  el("turn-label").textContent = "התור של " + p.name;
  var options = adj[p.node].slice().sort(function (a, b) { return distToGoal[a.to] - distToGoal[b.to]; });
  var best = options[0];
  var shortcut = options.filter(function (e) { return e.shortcut && distToGoal[e.to] < distToGoal[best.to]; })[0];
  var edge = (shortcut && Math.random() < 0.35) ? shortcut : best;
  var success = Math.random() < (edge.shortcut ? 0.35 : 0.55);
  el("message").textContent = p.name + " מנסה להגיע ל" + nodeById[edge.to].name + "…";
  var prevNode = p.node;
  return new Promise(function (resolve) {
    setTimeout(function () {
      if (success) {
        p.node = edge.to;
        el("message").textContent = p.name + " ענתה נכון והגיעה ל" + nodeById[edge.to].name + ".";
        updateHud();
        placePawn(p, true).then(function () {
          players.forEach(function (q) { placePawn(q, false); });
          if (p.node === GOAL) return setTimeout(resolve, 350);
          var occupant = occupantAt(p.node, p);
          if (occupant === players[0]) {
            return startDuel(p, players[0], prevNode, function () { setTimeout(resolve, 300); });
          }
          if (occupant) {
            var loser = Math.random() < 0.5 ? p : occupant;
            var target = retreatNode(loser);
            el("message").textContent = "⚔️ מפגש ב" + nodeById[p.node].name + "! " + loser.name + " הפסידה בדו־קרב ונדחקה ל" + nodeById[target].name + ".";
            banner("⚔️ מפגש ב" + nodeById[p.node].name + "!", 1500);
            loser.node = target; updateHud();
            return placePawn(loser, true).then(function () {
              players.forEach(function (q) { placePawn(q, false); });
              setTimeout(resolve, 450);
            });
          }
          setTimeout(resolve, 350);
        });
      } else {
        el("message").textContent = p.name + " טעתה ונשארה ב" + nodeById[p.node].name + ".";
        setTimeout(resolve, 750);
      }
    }, 650);
  });
}

// קונפטי פשוט בסצנה
var confetti = [];
function launchConfetti() {
  var j = nodeById[GOAL];
  for (var i = 0; i < 160; i++) {
    var m = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.14),
      new THREE.MeshBasicMaterial({ color: [0xf2c230, 0x2471c9, 0xd64545, 0x7fb069][i % 4], side: THREE.DoubleSide }));
    m.position.set(j.x + (Math.random() - 0.5) * 2, 2.5 + Math.random() * 2, j.z + (Math.random() - 0.5) * 2);
    m.userData.v = 0.008 + Math.random() * 0.02;
    scene.add(m); confetti.push(m);
  }
}
function endGame(winnerIdx) {
  phase = "over"; busy = true; highlight([]);
  players.forEach(function (p, i) { p.active = i === winnerIdx; });
  updateHud(); launchConfetti();
  el("win-emoji").textContent = winnerIdx === 0 ? "🏆" : "🏔️";
  el("win-title").textContent = winnerIdx === 0 ? "הגעת לירושלים!" : players[winnerIdx].name + " הגיעה ראשונה לירושלים";
  el("win-text").textContent = (winnerIdx === 0
    ? "כל הכבוד, עולה רגל! סיימת עם " + score + " כוכבים."
    : "הפעם " + players[winnerIdx].name + " הקדימה אותך. סיימת עם " + score + " כוכבים — ננסה שוב מדרך אחרת?");
  el("win").classList.remove("hidden");
  beep(523, 0.2); beep(659, 0.2, 0.15); beep(784, 0.2, 0.3); beep(1047, 0.45, 0.45);
}
function reset() {
  playerMarker.visible = false;
  confetti.forEach(function (m) { scene.remove(m); }); confetti = [];
  el("win").classList.add("hidden");
  players.forEach(function (p) { scene.remove(p.mesh); }); players = [];
  score = 0; streak = 0; updateHud(); showStartChoices();
}
el("restart").onclick = reset;
el("win-restart").onclick = reset;

// לולאת ציור + פעימת הצמתים המודגשים
var clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  var t = clock.getElapsedTime();
  highlighted.forEach(function (id) {
    var s = 1 + Math.sin(t * 5) * 0.22;
    nodeMeshes[id].scale.set(s, 1, s);
  });
  if (players.length) {
    playerMarker.visible = true;
    playerMarker.position.set(players[0].mesh.position.x, 0, players[0].mesh.position.z);
    var pulse = 1 + Math.sin(t * 4) * 0.18;
    markerRing.scale.set(pulse, pulse, 1);
    markerArrow.position.y = 1.45 + Math.abs(Math.sin(t * 3.2)) * 0.22;
  } else {
    playerMarker.visible = false;
  }
  confetti.forEach(function (m) {
    m.position.y -= m.userData.v;
    m.rotation.x += 0.05; m.rotation.y += 0.07;
    if (m.position.y < 0.1) m.position.y = 3.5;
  });
  renderer.render(scene, camera);
}
animate();
addEventListener("resize", function () {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

updateHud();
showStartChoices();
})();
