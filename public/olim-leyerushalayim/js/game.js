// "עולים לירושלים" — משחק ידע ב-HTML5 פשוט, בתצוגת כביש בגוף ראשון.
// הזרימה: קודם עונים נכון, ורק אז בוחרים פנייה בצומת (שמאלה/ישר/ימינה) בלי לדעת
// לאן היא מובילה — ורק אחרי הבחירה מתגלה אם התקרבנו לירושלים או התרחקנו.
// בלי מנוע משחקים ובלי מודלים חיצוניים: כל הצורות נוצרות כאן בקוד.
(function () {
"use strict";

// ---------- גרף צמתים ודרכים ----------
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
// [צומת, צומת, "s" = דרך קיצור]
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
["safed","nazareth","s"],["tiberias","beitshan","s"],["shechem","bethel","s"],
["modiin","gibeon","s"],["lachish","beit_shemesh","s"],["caesarea","lod","s"],
["akko","zippori","s"],["beersheva","eshtemoa","s"],["ashkelon","lachish","s"]
];
var GOAL = "jerusalem";
var STARTS = NODES.filter(function (n) { return n[4] === "start"; }).map(function (n) { return n[0]; });
var DIRS = {
  left: { arrow: "⬅️", sign: "←", label: "שמאלה", side: -1 },
  straight: { arrow: "⬆️", sign: "↑", label: "ישר", side: 0 },
  right: { arrow: "➡️", sign: "→", label: "ימינה", side: 1 }
};
var DIR_ORDER = ["left", "straight", "right"];

var nodeById = {}, adj = {};
NODES.forEach(function (n) { nodeById[n[0]] = { id: n[0], name: n[1], x: n[2], z: n[3], type: n[4] }; adj[n[0]] = []; });
EDGES.forEach(function (e) {
  adj[e[0]].push({ to: e[1], shortcut: e[2] === "s" });
  adj[e[1]].push({ to: e[0], shortcut: e[2] === "s" });
});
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

// הפניות בצומת: עד שלוש (שמאלה/ישר/ימינה) בלי יעד גלוי. לא חוזרים לצומת שממנו באנו
// אם יש חלופה; בצומת עם יותר משלוש יציאות נשמרות שלוש — תמיד כולל דרך שמקרבת
// לירושלים, ודרך קיצור אם יש. הכיוון נקבע לפי הזווית יחסית לכיוון ההליכה.
function turnsFor(nodeId, prevId, visited, rng) {
  rng = rng || Math.random;
  var here = nodeById[nodeId];
  var options = adj[nodeId].filter(function (e) { return e.to !== prevId; });
  if (!options.length) options = adj[nodeId].slice();
  if (options.length > 3) {
    var sorted = options.slice().sort(function (a, b) { return distToGoal[a.to] - distToGoal[b.to]; });
    var keep = [sorted[0]];
    var shortcut = options.filter(function (e) { return e.shortcut && keep.indexOf(e) < 0; })[0];
    if (shortcut) keep.push(shortcut);
    var rest = options.filter(function (e) { return keep.indexOf(e) < 0; });
    while (keep.length < 3 && rest.length) keep.push(rest.splice(Math.floor(rng() * rest.length), 1)[0]);
    options = keep;
  }
  var fx, fz;
  if (prevId && nodeById[prevId]) { fx = here.x - nodeById[prevId].x; fz = here.z - nodeById[prevId].z; }
  else { fx = nodeById[GOAL].x - here.x; fz = nodeById[GOAL].z - here.z; }
  var fl = Math.hypot(fx, fz) || 1; fx /= fl; fz /= fl;
  var rx = -fz, rz = fx; // וקטור ימינה יחסית לכיוון ההליכה
  var angled = options.map(function (e) {
    var w = nodeById[e.to], wx = w.x - here.x, wz = w.z - here.z;
    return { edge: e, angle: Math.atan2(wx * rx + wz * rz, wx * fx + wz * fz) };
  }).sort(function (a, b) { return a.angle - b.angle; }); // משמאל לימין
  var slots;
  if (angled.length === 1) slots = ["straight"];
  else if (angled.length === 2) {
    if (angled[0].angle < -0.2 && angled[1].angle > 0.2) slots = ["left", "right"];
    else if (angled[1].angle <= 0.2) slots = ["left", "straight"];
    else slots = ["straight", "right"];
  } else slots = ["left", "straight", "right"];
  return angled.map(function (a, i) {
    return {
      dir: slots[i], to: a.edge.to, shortcut: !!a.edge.shortcut,
      visitedName: visited && visited[a.edge.to] ? nodeById[a.edge.to].name : null,
      blockOwner: null
    };
  });
}

// בלי דפדפן (בדיקות): מייצאים את הלוגיקה הטהורה ועוצרים
if (typeof document === "undefined") {
  if (typeof module !== "undefined" && module.exports) {
    module.exports = { NODES: NODES, EDGES: EDGES, distToGoal: distToGoal, turnsFor: turnsFor, GOAL: GOAL, STARTS: STARTS };
  }
  return;
}

// ---------- מצב משחק ----------
var players = [], phase = "start", currentQuestion = null, currentTurns = [];
var usedQuestions = {}, score = 0, streak = 0, token = false, block = null;
var brave = false, turnsLeft = 0, busy = false, sideAnswered = false, gameSeq = 0;
var COLORS = [0x2471c9, 0xd64545, 0x8e44ad];
var COLOR_CSS = ["#2471c9", "#d64545", "#8e44ad"];
var NAMES = ["אתה", "דנה", "יואב"];
var AI_SUCCESS = { 1: 0.72, 2: 0.58, 3: 0.42 };

function wait(ms) { return new Promise(function (res) { setTimeout(res, ms); }); }
function shuffle(arr) {
  for (var i = arr.length - 1; i > 0; i--) {
    var k = Math.floor(Math.random() * (i + 1)), t = arr[i]; arr[i] = arr[k]; arr[k] = t;
  }
  return arr;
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
function levelFor(player, isBrave) {
  if (isBrave) return 3;
  return distToGoal[player.node] <= 2 ? 2 : (Math.random() < 0.6 ? 1 : 2);
}
function withBlock(turns) {
  turns.forEach(function (t) { t.blockOwner = block && block.node === t.to ? 0 : null; });
  return turns;
}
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
function movePlayer(p, toId) {
  p.prev = p.node;
  p.node = toId;
  p.visited[toId] = true;
}

// ---------- סצנת כביש ----------
var hasThree = typeof window.THREE !== "undefined";
var container = document.getElementById("scene");
var scene = null, camera = null, renderer = null;
var dashes = [], trees = [], clouds = [], confetti = [];
var marker = null, markerRing = null, markerArrow = null;
var nearPawns = {}, signGroup = null, signKey = "";
var driveStart = 0, driveSide = 0;

function mat(color) { return new THREE.MeshLambertMaterial({ color: color }); }
function makeLabel(text, big) {
  var c = document.createElement("canvas"); c.width = 384; c.height = 96;
  var g = c.getContext("2d");
  g.font = "bold 46px Arial"; g.textAlign = "center"; g.textBaseline = "middle";
  g.lineWidth = 9; g.strokeStyle = "rgba(255,252,240,0.92)";
  g.strokeText(text, 192, 50); g.fillStyle = "#173a5e"; g.fillText(text, 192, 50);
  var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthTest: false }));
  sp.scale.set(big ? 3.2 : 2.1, big ? 0.8 : 0.53, 1);
  return sp;
}
function makePawn(color, label) {
  var g = new THREE.Group();
  var body = new THREE.Mesh(new THREE.ConeGeometry(0.38, 1.05, 12), mat(color));
  body.position.y = 0.55; body.castShadow = true; g.add(body);
  var head = new THREE.Mesh(new THREE.SphereGeometry(0.27, 14, 12), mat(0xf2c99a));
  head.position.y = 1.32; head.castShadow = true; g.add(head);
  var staff = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.5, 6), mat(0x7a5230));
  staff.position.set(0.46, 0.75, 0); staff.rotation.z = 0.16; g.add(staff);
  if (label) { var sp = makeLabel(label, false); sp.position.y = 2.05; g.add(sp); }
  return g;
}
function roundRectPath(g, x, y, w, h, r) {
  if (g.roundRect) { g.beginPath(); g.roundRect(x, y, w, h, r); return; }
  g.beginPath(); g.rect(x, y, w, h);
}
function makeSignBoard(t) {
  var d = DIRS[t.dir];
  var c = document.createElement("canvas"); c.width = 512; c.height = 288;
  var g = c.getContext("2d");
  g.fillStyle = t.shortcut ? "#b03a2e" : "#1e7a46";
  roundRectPath(g, 6, 6, 500, 276, 28); g.fill();
  g.lineWidth = 10; g.strokeStyle = "#ffffff";
  roundRectPath(g, 14, 14, 484, 260, 22); g.stroke();
  var sub = t.blockOwner != null ? "🧱 חסום!" : t.visitedName ? "ביקרת ב" + t.visitedName : "";
  g.fillStyle = "#ffffff"; g.textAlign = "center";
  g.font = "bold 118px Arial";
  g.fillText(d.sign, 256, sub ? 116 : 138);
  g.font = "bold 58px Arial";
  g.fillText(t.shortcut ? "דרך קיצור" : d.label, 256, sub ? 186 : 222);
  if (sub) { g.font = "bold 40px Arial"; g.fillStyle = "#ffe082"; g.fillText(sub, 256, 244, 460); }
  var board = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.4, 0.09),
    [mat(0x555f66), mat(0x555f66), mat(0x555f66), mat(0x555f66),
     new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c) }), mat(0x555f66)]);
  board.scale.set(1.5, 1.5, 1);
  board.castShadow = true;
  return board;
}
function makeBarrier(color) {
  var g = new THREE.Group();
  [-1.5, 1.5].forEach(function (off) {
    var post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.05, 0.16), mat(0x7a5230));
    post.position.set(off, 0.52, 0); post.castShadow = true; g.add(post);
  });
  for (var i = 0; i < 5; i++) {
    var seg = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.34, 0.12), mat(i % 2 ? 0xffffff : color));
    seg.position.set(-1.44 + i * 0.72, 0.88, 0); seg.castShadow = true; g.add(seg);
  }
  var label = makeLabel("🧱 חסום", false);
  label.position.y = 1.75; g.add(label);
  return g;
}
function buildSigns() {
  if (!scene) return;
  var turns = ["begin", "question", "turn", "ai-question"].indexOf(phase) >= 0 ? currentTurns : [];
  var key = JSON.stringify(turns.map(function (t) { return [t.dir, t.shortcut, t.visitedName, t.blockOwner]; }));
  if (key === signKey) return;
  signKey = key;
  if (signGroup) scene.remove(signGroup);
  signGroup = new THREE.Group();
  turns.forEach(function (t) {
    var board = makeSignBoard(t);
    if (t.dir === "straight") {
      board.position.set(0, 4.5, -12.35);
      [-2.95, 2.95].forEach(function (x) {
        var post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 5.6, 8), mat(0x6b7a86));
        post.position.set(x, 2.8, -12.5); signGroup.add(post);
      });
      var beam = new THREE.Mesh(new THREE.BoxGeometry(6.1, 0.14, 0.14), mat(0x6b7a86));
      beam.position.set(0, 5.6, -12.5); signGroup.add(beam);
    } else {
      var x = DIRS[t.dir].side * 4.9;
      board.position.set(x, 2.9, -12.05); // לפני העמוד, כדי שלא יסתיר את הכיתוב
      board.rotation.y = -DIRS[t.dir].side * 0.22;
      var post2 = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 2.9, 8), mat(0x6b7a86));
      post2.position.set(x, 1.45, -12.2); signGroup.add(post2);
    }
    signGroup.add(board);
    if (t.blockOwner != null) {
      var bar = makeBarrier(COLORS[t.blockOwner]);
      if (t.dir === "left") { bar.position.set(-5.6, 0, -15); bar.rotation.y = Math.PI / 2; }
      else if (t.dir === "right") { bar.position.set(5.6, 0, -15); bar.rotation.y = Math.PI / 2; }
      else bar.position.set(0, 0, -17.5);
      signGroup.add(bar);
    }
  });
  scene.add(signGroup);
}
function syncScene() {
  if (!scene) return;
  var wanted = [];
  if (players.length) {
    var meNode = players[0].node;
    players.forEach(function (p, i) {
      if (i === 0) return;
      var near = p.node === meNode || adj[meNode].some(function (e) { return e.to === p.node; });
      if (near) wanted.push(i);
    });
  }
  Object.keys(nearPawns).forEach(function (idx) {
    if (wanted.indexOf(Number(idx)) < 0) { scene.remove(nearPawns[idx]); delete nearPawns[idx]; }
  });
  wanted.forEach(function (idx, k) {
    if (!nearPawns[idx]) {
      nearPawns[idx] = makePawn(COLORS[idx], NAMES[idx]);
      scene.add(nearPawns[idx]);
    }
    nearPawns[idx].position.set(k % 2 ? 3.6 : -3.6, 0, -5.2 - Math.floor(k / 2) * 2.2);
  });
  if (marker) marker.visible = players.length > 0;
  buildSigns();
}
// הסצנה ממלאת רק את השטח שמעל הפאנל (ובטלפון שוכב: לידו), כדי שהשחקן והשלטים לא יוסתרו
var panelEl = document.getElementById("panel");
function fitScene() {
  document.documentElement.style.setProperty("--panel-h", panelEl.offsetHeight + "px");
  if (!renderer) return;
  var w = Math.max(container.clientWidth, 1), h = Math.max(container.clientHeight, 1);
  camera.aspect = w / h;
  // במסך צר מרחיבים את זווית המצלמה, כדי ששני שלטי הצד ייכנסו
  camera.fov = Math.max(50, 2 * Math.atan(0.38 / camera.aspect) * 180 / Math.PI);
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  renderer.render(scene, camera);
}
addEventListener("resize", fitScene);
if (window.ResizeObserver) new ResizeObserver(fitScene).observe(panelEl);
function buildScene() {
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x9fd0ee);
  scene.fog = new THREE.Fog(0x9fd0ee, 30, 72);
  camera = new THREE.PerspectiveCamera(55, 1, 0.1, 160);
  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  container.appendChild(renderer.domElement);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8a9a5b, 0.9));
  var sun = new THREE.DirectionalLight(0xfff2cc, 0.95);
  sun.position.set(10, 18, 4); sun.castShadow = true;
  sun.shadow.camera.left = -14; sun.shadow.camera.right = 14;
  sun.shadow.camera.top = 14; sun.shadow.camera.bottom = -20;
  scene.add(sun);
  function flat(w, d, color, x, y, z) {
    var m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat(color));
    m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.receiveShadow = true; scene.add(m);
  }
  flat(90, 90, 0xa9c474, 0, -0.02, -22);
  flat(5.6, 76, 0x3a3f44, 0, 0, -20);
  flat(46, 5.6, 0x3a3f44, 0, 0.005, -15);
  [-3.25, 3.25].forEach(function (x) { flat(0.9, 76, 0xcbb27f, x, 0.01, -20); });
  [-2.62, 2.62].forEach(function (x) { flat(0.14, 76, 0xffffff, x, 0.02, -20); });
  for (var i = 0; i < 15; i++) {
    var dash = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.03, 1.15), mat(0xffd34d));
    dash.position.set(0, 0.03, 6 - i * 1.7);
    scene.add(dash); dashes.push(dash);
  }
  var seed = 11;
  function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
  [[-17, -34, 9, 4.5], [18, -38, 11, 5.5], [-24, -20, 8, 3.6], [25, -18, 8, 3.8], [0, -52, 20, 6]].forEach(function (p) {
    var hill = new THREE.Mesh(new THREE.ConeGeometry(p[2], p[3], 9), mat(0x8fae62));
    hill.position.set(p[0], p[3] / 2 - 0.2, p[1]); scene.add(hill);
  });
  for (var j = 0; j < 34; j++) {
    var tree = new THREE.Group();
    var trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.7, 6), mat(0x7a5230));
    trunk.position.y = 0.35; tree.add(trunk);
    var top = new THREE.Mesh(new THREE.ConeGeometry(0.62 + rnd() * 0.35, 1.7 + rnd() * 0.8, 8), mat(0x4e7d3a));
    top.position.y = 1.45; top.castShadow = true; tree.add(top);
    tree.position.set((j % 2 ? 1 : -1) * (6.8 + rnd() * 4.6), 0, 6 - rnd() * 42);
    scene.add(tree); trees.push(tree);
  }
  for (var k = 0; k < 6; k++) {
    var cloud = new THREE.Mesh(new THREE.SphereGeometry(1.6 + rnd() * 1.4, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 }));
    cloud.scale.y = 0.42;
    cloud.position.set(-22 + rnd() * 44, 11 + rnd() * 5, -38 - rnd() * 18);
    scene.add(cloud); clouds.push(cloud);
  }
  // ירושלים כצללית באופק באמצע: חומה, מגדלים וכיפה זוהרת
  var jg = new THREE.Group();
  function jb(w, h, d, color, x, y, z) {
    var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color));
    m.position.set(x, y, z); jg.add(m);
  }
  jb(17, 3.1, 1.6, 0x8d99b8, 0, 1.55, 0);
  for (var b = 0; b < 9; b++) jb(0.9, 0.8, 1.7, 0x7e8cae, -7.6 + b * 1.9, 3.45, 0);
  [-8.2, 8.2].forEach(function (x) {
    var t = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.45, 5.6, 10), mat(0x7e8cae));
    t.position.set(x, 2.8, 0); jg.add(t);
  });
  jb(5.2, 2.6, 3.4, 0x9aa7c4, 0, 3.6, -1.6);
  var dome = new THREE.Mesh(new THREE.SphereGeometry(2.15, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0xffc928, fog: false }));
  dome.position.set(0, 4.9, -1.6); jg.add(dome);
  var glowC = document.createElement("canvas"); glowC.width = glowC.height = 128;
  var gg = glowC.getContext("2d");
  var grad = gg.createRadialGradient(64, 64, 4, 64, 64, 64);
  grad.addColorStop(0, "rgba(255,205,60,0.85)"); grad.addColorStop(1, "rgba(255,205,60,0)");
  gg.fillStyle = grad; gg.fillRect(0, 0, 128, 128);
  var glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(glowC), transparent: true, depthWrite: false }));
  glow.scale.set(11, 11, 1); glow.position.set(0, 5.6, -2.4); jg.add(glow);
  var jl = makeLabel("ירושלים", true);
  jl.scale.set(12, 3, 1); jl.material.fog = false; jl.position.set(0, 10.2, 0); jg.add(jl);
  jg.position.set(0, 0, -37);
  scene.add(jg);
  // החייל שלי על הכביש + סימון "אתה כאן"
  var myPawn = makePawn(COLORS[0], null);
  myPawn.position.set(0, 0, -3.2);
  scene.add(myPawn);
  marker = new THREE.Group();
  markerRing = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.85, 36),
    new THREE.MeshBasicMaterial({ color: 0xffb300, side: THREE.DoubleSide, transparent: true, opacity: 0.95 }));
  markerRing.rotation.x = -Math.PI / 2; markerRing.position.y = 0.06;
  marker.add(markerRing);
  markerArrow = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.72, 4), mat(0xffb300));
  markerArrow.rotation.x = Math.PI; markerArrow.castShadow = true;
  marker.add(markerArrow);
  var ml = makeLabel("אתה כאן", false);
  ml.position.y = 3.15; marker.add(ml);
  marker.position.set(0, 0, -3.2);
  marker.visible = false;
  scene.add(marker);
  var clock = new THREE.Clock();
  (function animate() {
    requestAnimationFrame(animate);
    var dt = Math.min(clock.getDelta(), 0.05);
    var t = clock.elapsedTime;
    var speed = 2.2, sway = 0;
    var driveP = driveStart ? (performance.now() - driveStart) / 1100 : 1;
    if (driveP < 1) {
      var env = Math.sin(Math.PI * driveP);
      speed = 2.2 + 11 * env;
      sway = driveSide * 1.5 * env;
    }
    dashes.forEach(function (dash) {
      dash.position.z += speed * dt;
      if (dash.position.z > 7.5) dash.position.z -= 25.5;
    });
    trees.forEach(function (tree) {
      tree.position.z += speed * 0.55 * dt;
      if (tree.position.z > 8) tree.position.z -= 44;
    });
    clouds.forEach(function (cloud) {
      cloud.position.x += dt * 0.35;
      if (cloud.position.x > 28) cloud.position.x = -28;
    });
    if (marker && marker.visible) {
      var pulse = 1 + Math.sin(t * 4) * 0.16;
      markerRing.scale.set(pulse, pulse, 1);
      markerArrow.position.y = 2.45 + Math.abs(Math.sin(t * 3.2)) * 0.3;
    }
    confetti.forEach(function (m) {
      m.position.y -= m.userData.v;
      m.rotation.x += 0.05; m.rotation.y += 0.07;
      if (m.position.y < 0.1) m.position.y = 6;
    });
    camera.position.set(sway, 3.6, 7.6);
    camera.lookAt(sway * 1.6, 1.7, -12);
    renderer.render(scene, camera);
  })();
  fitScene();
}
if (hasThree) buildScene();
else container.innerHTML = '<div style="position:absolute;inset:0;display:grid;place-items:center;color:#173a5e;font-weight:700;padding:16px;text-align:center">תצוגת הכביש לא נטענה, אבל אפשר לשחק עם הכפתורים למטה.</div>';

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
function el(id) { return document.getElementById(id); }
function banner(text, kind, ms) {
  var b = el("banner");
  b.textContent = text;
  b.className = kind || "";
  clearTimeout(banner._t);
  banner._t = setTimeout(function () { b.classList.add("hidden"); }, ms || 1900);
}
function addLog(text) {
  var box = el("log");
  var line = document.createElement("div");
  line.textContent = text;
  box.prepend(line);
  while (box.children.length > 30) box.lastChild.remove();
}
function updateHud() {
  el("score").textContent = "⭐ " + score + (streak > 1 ? "  🔥×" + streak : "") + (token ? "  🧱" : "");
  var order = players.map(function (p, i) { return i; })
    .sort(function (a, b) { return distToGoal[players[a].node] - distToGoal[players[b].node] || a - b; });
  var best = players.length ? Math.min.apply(null, players.map(function (p) { return distToGoal[p.node]; })) : 0;
  el("players").innerHTML = order.map(function (i) {
    var p = players[i];
    return '<span class="player-chip' + (p.active ? " active" : "") + '">' +
      '<span class="dot" style="background:' + COLOR_CSS[i] + '"></span>' +
      (distToGoal[p.node] === best && phase !== "over" ? "👑 " : "") +
      p.name + " · " + nodeById[p.node].name + " (" + distToGoal[p.node] + " צמתים)</span>";
  }).join("");
  el("distance").textContent = players.length
    ? "📍 אתה בצומת " + nodeById[players[0].node].name + " · נשארו " + distToGoal[players[0].node] + " צמתים לירושלים"
    : "";
}
function clearAreas() {
  el("choices").innerHTML = "";
  el("choices").classList.add("hidden");
  el("choices").classList.remove("turns");
  el("answers").innerHTML = "";
  el("answers").classList.add("hidden");
  el("blocks").innerHTML = "";
  el("hint").classList.add("hidden");
}
function renderBlocks() {
  var box = el("blocks");
  box.innerHTML = "";
  if (!token || ["begin", "question"].indexOf(phase) < 0 || !currentTurns.length) return;
  var title = document.createElement("div");
  title.className = "blocks-title";
  title.textContent = "🧱 יש לך אסימון חסימה! אפשר לחסום פנייה אחת בצומת שלך:";
  box.appendChild(title);
  DIR_ORDER.forEach(function (dir) {
    var t = currentTurns.filter(function (x) { return x.dir === dir; })[0];
    if (!t) return;
    var b = document.createElement("button");
    b.className = "choice-btn small-btn";
    b.textContent = "🧱 חסום פנייה " + DIRS[dir].label + (t.blockOwner != null ? " (כבר חסומה)" : "");
    b.disabled = t.blockOwner != null;
    b.onclick = function () {
      if (!token) return;
      token = false;
      block = { node: t.to, fresh: true };
      withBlock(currentTurns);
      el("message").textContent = "🧱 חסמת את הפנייה " + DIRS[dir].label + " בצומת " + nodeById[players[0].node].name +
        ". מי שייכנס לשם יצטרך לנצח אותך בדו־קרב. המחסום פג בתחילת התור הבא שלך.";
      addLog("🧱 חסמת את הפנייה " + DIRS[dir].label + " ב" + nodeById[players[0].node].name);
      beep(330, 0.15);
      updateHud(); renderBlocks(); syncScene();
    };
    box.appendChild(b);
  });
}
function renderAnswers(onPick) {
  var box = el("answers");
  box.classList.remove("hidden");
  box.innerHTML = "";
  shuffle([currentQuestion[3], currentQuestion[4], currentQuestion[5], currentQuestion[6]]).forEach(function (text) {
    var b = document.createElement("button");
    b.className = "answer-btn";
    b.textContent = text;
    b.onclick = function () { onPick(b, text); };
    box.appendChild(b);
  });
  var hintBtn = el("hint");
  hintBtn.classList.remove("hidden");
  hintBtn.disabled = score < 5;
  hintBtn.onclick = function () {
    if (score < 5 || hintBtn.disabled) return;
    score -= 5; hintBtn.disabled = true; updateHud();
    var wrong = Array.prototype.filter.call(box.children, function (b) {
      return b.textContent !== currentQuestion[3] && !b.disabled && b.style.visibility !== "hidden";
    });
    shuffle(wrong).slice(0, 2).forEach(function (b) { b.disabled = true; b.style.visibility = "hidden"; });
  };
}
function markAnswers(chosenBtn, revealCorrect) {
  Array.prototype.forEach.call(el("answers").children, function (b) {
    b.disabled = true;
    if (revealCorrect && b.textContent === currentQuestion[3]) b.classList.add("correct");
  });
  if (chosenBtn && chosenBtn.textContent !== currentQuestion[3]) chosenBtn.classList.add("wrong");
  el("hint").classList.add("hidden");
}
function questionHtml(prefix) {
  return prefix + '<span class="cat">' + currentQuestion[1] + "</span>" + currentQuestion[2];
}

// ---------- זרימת משחק ----------
function showStartChoices() {
  phase = "start"; busy = false; currentTurns = [];
  clearAreas();
  el("turn-label").textContent = "בחרו נקודת מוצא";
  el("message").textContent = "מאיפה יוצאים לדרך? בכל תור קודם עונים נכון — ורק אז בוחרים פנייה בצומת: שמאלה, ישר או ימינה, בלי לדעת לאן היא מובילה. רק אחרי הבחירה תדעו אם התקרבתם לירושלים. במפה " +
    NODES.length + " צמתים ו-" + window.QUESTIONS.length + " שאלות. דנה ויואב כבר מחממים מנועים — הראשון שמגיע לירושלים מנצח.";
  var box = el("choices");
  box.classList.remove("hidden");
  var labels = { dan: "מהצפון הרחוק", akko: "מהחוף", beersheva: "מהנגב", ramot: "מעבר הירדן" };
  STARTS.forEach(function (id) {
    var b = document.createElement("button");
    b.className = "choice-btn";
    b.innerHTML = nodeById[id].name + "<small>" + labels[id] + " · " + distToGoal[id] + " צמתים לירושלים</small>";
    b.onclick = function () { startGame(id); };
    box.appendChild(b);
  });
  syncScene();
}
function startGame(startId) {
  gameSeq++;
  score = 0; streak = 0; token = false; block = null; usedQuestions = {};
  el("log").innerHTML = "";
  var others = STARTS.filter(function (id) { return id !== startId; })
    .sort(function (a, b) { return Math.abs(distToGoal[a] - distToGoal[startId]) - Math.abs(distToGoal[b] - distToGoal[startId]); })
    .slice(0, 2);
  players = [startId].concat(others).map(function (node, i) {
    var visited = {}; visited[node] = true;
    return { name: NAMES[i], node: node, prev: null, visited: visited, active: i === 0, ai: i > 0 };
  });
  banner("יוצאים לדרך מ" + nodeById[startId].name + "! 🏔️");
  addLog("🏔️ יצאת מ" + nodeById[startId].name + " · " + players[1].name + " מ" + nodeById[players[1].node].name +
    " · " + players[2].name + " מ" + nodeById[players[2].node].name);
  beep(523, 0.15); beep(659, 0.15, 0.12); beep(784, 0.25, 0.24);
  showBegin();
}
function showBegin() {
  if (block && !block.fresh) { block = null; addLog("🧱 המחסום שלך פג."); }
  phase = "begin"; busy = false;
  players.forEach(function (p, i) { p.active = i === 0; });
  currentTurns = withBlock(turnsFor(players[0].node, players[0].prev, players[0].visited));
  clearAreas();
  updateHud();
  el("turn-label").textContent = "התור שלך · אתה בצומת " + nodeById[players[0].node].name;
  el("message").textContent = "קודם עונים נכון — ורק אז בוחרים פנייה. השלטים בצומת לא מגלים לאן כל פנייה מובילה.";
  var box = el("choices");
  box.classList.remove("hidden");
  var normal = document.createElement("button");
  normal.className = "choice-btn big-btn";
  normal.innerHTML = "🛡️ שאלה רגילה<small>תשובה נכונה = פנייה אחת</small>";
  normal.onclick = function () { beginQuestion(false); };
  var braveBtn = document.createElement("button");
  braveBtn.className = "choice-btn big-btn brave-btn";
  braveBtn.innerHTML = "🔥 מעז!<small>שאלה קשה — שתי פניות, טעות −5⭐</small>";
  braveBtn.onclick = function () { beginQuestion(true); };
  box.appendChild(normal);
  box.appendChild(braveBtn);
  renderBlocks();
  syncScene();
}
function beginQuestion(isBrave) {
  if (phase !== "begin" || busy) return;
  phase = "question"; brave = isBrave;
  currentQuestion = pickQuestion(levelFor(players[0], brave));
  clearAreas();
  el("turn-label").textContent = brave ? "🔥 מעז! שאלה קשה" : "השאלה שלך";
  el("message").innerHTML = questionHtml(brave
    ? "ענה נכון ותזכה בשתי פניות. טעות תעלה 5 כוכבים.<br>"
    : "ענה נכון כדי לזכות בבחירת פנייה בצומת.<br>");
  renderAnswers(humanAnswer);
  renderBlocks();
  syncScene();
}
function humanAnswer(btn, text) {
  if (busy || phase !== "question") return;
  busy = true;
  var seq = gameSeq;
  var correct = text === currentQuestion[3];
  markAnswers(btn, true);
  el("blocks").innerHTML = "";
  if (correct) {
    streak++;
    var gained = (brave ? 20 : 10) + (streak > 1 ? (streak - 1) * 2 : 0);
    score += gained;
    el("message").textContent = "נכון! +" + gained + "⭐" + (streak > 1 ? " (רצף של " + streak + "! 🔥)" : "") +
      (brave ? " זכית בשתי פניות!" : " עכשיו בוחרים פנייה…");
    beep(784, 0.15); beep(1047, 0.25, 0.12);
    updateHud();
    turnsLeft = brave ? 2 : 1;
    wait(1000).then(function () { if (seq === gameSeq) showTurnChoice(); });
  } else {
    streak = 0;
    var lost = brave ? Math.min(5, score) : 0;
    score -= lost;
    el("message").textContent = "לא בדיוק. התשובה הנכונה: " + currentQuestion[3] +
      (lost ? " · −" + lost + "⭐" : "") + ". נשארים בצומת " + nodeById[players[0].node].name + " לסיבוב הזה.";
    addLog("❌ טעית בשאלה" + (brave ? " (מעז)" : "") + " — התשובה הייתה " + currentQuestion[3]);
    beep(220, 0.3);
    updateHud();
    wait(1700).then(function () { if (seq === gameSeq) endHumanTurn(); });
  }
}
function showTurnChoice() {
  phase = "turn"; busy = false;
  currentTurns = withBlock(turnsFor(players[0].node, players[0].prev, players[0].visited));
  clearAreas();
  updateHud();
  el("turn-label").textContent = "🧭 בחירת פנייה · צומת " + nodeById[players[0].node].name;
  el("message").innerHTML = "<b>ענית נכון! לאן פונים? רק אחרי הבחירה תדע אם התקרבת לירושלים.</b>" +
    (turnsLeft === 2 ? " 🔥 פנייה ראשונה מתוך שתיים!" : turnsLeft === 1 && brave ? " פנייה שנייה ואחרונה." : "");
  var box = el("choices");
  box.classList.remove("hidden");
  box.classList.add("turns"); // direction:ltr — שמאלה שמאלה פיזית
  DIR_ORDER.forEach(function (dir) {
    var t = currentTurns.filter(function (x) { return x.dir === dir; })[0];
    if (!t) return;
    var b = document.createElement("button");
    b.className = "choice-btn turn-btn" + (t.shortcut ? " shortcut" : "");
    b.innerHTML = '<span class="turn-arrow">' + DIRS[dir].arrow + "</span>" +
      (t.shortcut ? "דרך קיצור" : DIRS[dir].label) +
      (t.visitedName ? "<small>ביקרת ב" + t.visitedName + "</small>" : "") +
      (t.blockOwner != null ? "<small>🧱 המחסום שלך</small>" : "");
    b.onclick = function () { chooseTurn(t); };
    box.appendChild(b);
  });
  syncScene();
}
function revealText(who, t, fromDist, toId, mine) {
  var toDist = distToGoal[toId];
  if (toDist < fromDist) return "✅ " + who + "התקרב" + (mine ? "ת" : "ה") + " לירושלים! " + (mine ? "הגעת" : "הגיעה") +
    " ל" + nodeById[toId].name + ", נשארו " + toDist + " צמתים" + (t.shortcut ? " · דרך קיצור!" : "");
  if (toDist > fromDist) return "↩️ " + who + "התרחק" + (mine ? "ת" : "ה") + " מירושלים… " + (mine ? "הגעת" : "הגיעה") +
    " ל" + nodeById[toId].name + ", נשארו " + toDist + " צמתים";
  return "➖ " + who + "נשאר" + (mine ? "ת" : "ה") + " באותו מרחק מירושלים. " + (mine ? "הגעת" : "הגיעה") +
    " ל" + nodeById[toId].name + ", נשארו " + toDist + " צמתים";
}
function chooseTurn(t) {
  if (busy || phase !== "turn") return;
  busy = true;
  var seq = gameSeq;
  var meP = players[0];
  var fromDist = distToGoal[meP.node];
  var fromNode = meP.node;
  driveStart = performance.now();
  driveSide = DIRS[t.dir].side;
  movePlayer(meP, t.to);
  if (t.shortcut) score += 10;
  var text = revealText("", t, fromDist, t.to, true) + (t.shortcut ? " · +10⭐" : "");
  el("message").textContent = text;
  banner(text, distToGoal[t.to] < fromDist ? "good" : distToGoal[t.to] > fromDist ? "bad" : "", 2100);
  addLog("🧭 פנית " + DIRS[t.dir].label + " — " + text);
  beep(distToGoal[t.to] < fromDist ? 880 : 330, 0.2);
  currentTurns = [];
  clearAreas();
  updateHud();
  syncScene();
  wait(1500).then(function () {
    if (seq !== gameSeq) return;
    if (meP.node === GOAL) return endGame(0);
    var occupant = occupantAt(meP.node, meP);
    if (occupant) {
      // דו־קרב מסיים את התור, גם באמצע "מעז"
      return duelHuman(meP, occupant, fromNode, "occupant").then(function () {
        if (seq === gameSeq) endHumanTurn();
      });
    }
    turnsLeft--;
    if (turnsLeft > 0) showTurnChoice();
    else endHumanTurn();
  });
}
function endHumanTurn() {
  if (block) block.fresh = false;
  brave = false;
  aiTurns();
}
function aiTurns() {
  var seq = gameSeq;
  var chain = Promise.resolve();
  [1, 2].forEach(function (i) {
    chain = chain.then(function () {
      if (seq !== gameSeq || phase === "over") return;
      return aiMove(players[i], seq).then(function () {
        if (seq === gameSeq && players[i].node === GOAL) endGame(i);
      });
    });
  });
  chain.then(function () {
    if (seq === gameSeq && phase !== "over") showBegin();
  });
}
function aiMove(p, seq) {
  phase = "ai-question"; busy = false; sideAnswered = false;
  players.forEach(function (q) { q.active = q === p; });
  currentTurns = withBlock(turnsFor(p.node, p.prev, p.visited));
  var level = levelFor(p, false);
  currentQuestion = pickQuestion(level);
  clearAreas();
  updateHud();
  el("turn-label").textContent = "התור של " + p.name + " · צומת " + nodeById[p.node].name;
  el("message").innerHTML = questionHtml(p.name + " חושבת… גם אתה יכול לענות מהצד: נכון = +5⭐" +
    (token ? "" : ", וגם אסימון חסימה 🧱") + ".<br>");
  renderAnswers(function (btn, text) {
    if (sideAnswered || phase !== "ai-question") return;
    sideAnswered = true;
    var correct = text === currentQuestion[3];
    markAnswers(btn, false);
    if (correct) {
      score += 5;
      var gotToken = !token;
      token = true;
      el("message").textContent = "✅ ענית נכון מהצד! +5⭐" + (gotToken ? " וקיבלת אסימון חסימה 🧱" : "") +
        " עכשיו מחכים ל" + p.name + "…";
      beep(784, 0.15);
    } else {
      el("message").textContent = "❌ לא נכון מהצד. מחכים ל" + p.name + "…";
      beep(220, 0.2);
    }
    updateHud();
  });
  syncScene();
  return wait(3300).then(function () {
    if (seq !== gameSeq) return;
    markAnswers(null, true);
    var success = Math.random() < AI_SUCCESS[level];
    if (!success) {
      el("message").textContent = p.name + " טעתה. התשובה הנכונה: " + currentQuestion[3] +
        ". היא נשארת בצומת " + nodeById[p.node].name + ".";
      addLog("❌ " + p.name + " טעתה ונשארה ב" + nodeById[p.node].name);
      return wait(1500);
    }
    el("message").textContent = p.name + " ענתה נכון ובוחרת פנייה…";
    return wait(900).then(function () {
      if (seq !== gameSeq) return;
      // המחשב גם לא "יודע" לאן הפניות מובילות: נטייה למקרבת, אבל לא תמיד
      var fromDist = distToGoal[p.node];
      var fromNode = p.node;
      var closer = currentTurns.filter(function (t) { return distToGoal[t.to] < fromDist; });
      var other = currentTurns.filter(function (t) { return distToGoal[t.to] >= fromDist; });
      var pool = closer.length && (Math.random() < 0.65 || !other.length) ? closer : (other.length ? other : closer);
      var t = pool[Math.floor(Math.random() * pool.length)];
      movePlayer(p, t.to);
      var text = revealText(p.name + " פנתה " + DIRS[t.dir].label + " ו", t, fromDist, t.to, false);
      el("message").textContent = text;
      addLog("🧭 " + text);
      currentTurns = [];
      clearAreas();
      updateHud();
      syncScene();
      return wait(1500).then(function () {
        if (seq !== gameSeq || p.node === GOAL) return;
        if (block && block.node === p.node) {
          return duelHuman(p, players[0], fromNode, "block");
        }
        var occupant = occupantAt(p.node, p);
        if (occupant === players[0]) return duelHuman(p, players[0], fromNode, "occupant");
        if (occupant) {
          var loser = Math.random() < 0.5 ? p : occupant;
          var target = loser === p ? fromNode : retreatNode(loser);
          movePlayer(loser, target);
          el("message").textContent = "⚔️ מפגש ב" + nodeById[p.node].name + "! " + loser.name +
            " הפסידה בדו־קרב ונדחקה ל" + nodeById[target].name + ".";
          banner("⚔️ מפגש ב" + nodeById[p.node].name + "!", "warn", 1600);
          addLog("⚔️ " + loser.name + " נדחקה ל" + nodeById[target].name);
          updateHud(); syncScene();
          return wait(1400);
        }
      });
    });
  });
}
// דו־קרב שבו השחקן משתתף: צומת תפוס או מחסום. מחזיר Promise שמסתיים אחרי ההכרעה.
function duelHuman(attacker, defender, returnNode, kind) {
  var seq = gameSeq;
  phase = "duel"; busy = false; currentTurns = [];
  players.forEach(function (q) { q.active = q === attacker || q === defender; });
  var nodeName = nodeById[defender.node].name;
  currentQuestion = pickQuestion(distToGoal[defender.node] <= 2 ? 3 : 2);
  clearAreas();
  updateHud();
  banner(kind === "block" ? "🧱⚔️ פריצת מחסום ב" + nodeName + "!" : "⚔️ מפגש בצומת " + nodeName + "!", "warn", 1900);
  beep(392, 0.18); beep(392, 0.18, 0.22);
  var iAttack = attacker === players[0];
  el("turn-label").textContent = "⚔️ דו־קרב ב" + nodeName + ": אתה מול " + (iAttack ? defender.name : attacker.name);
  el("message").innerHTML = questionHtml((kind === "block"
    ? attacker.name + " נכנסה לצומת החסום שלך (" + nodeName + "). ענה נכון והיא תחזור אחורה והמחסום יישאר; טעה, והיא פורצת והמחסום נופל.<br>"
    : iAttack
      ? defender.name + " כבר עומדת בצומת הזה ולא נותנת לעבור. ענה נכון והיא תידחק אחורה; טעה, ואתה חוזר לצומת שממנו באת.<br>"
      : attacker.name + " נחתה על הצומת שלך ומנסה לדחוק אותך. ענה נכון והיא תידחק אחורה; טעה, ואתה נדחק צומת אחד אחורה.<br>"));
  syncScene();
  return new Promise(function (resolve) {
    renderAnswers(function (btn, text) {
      if (busy || phase !== "duel") return;
      busy = true;
      var correct = text === currentQuestion[3];
      markAnswers(btn, true);
      var loser, target;
      if (correct) {
        score += 15;
        loser = iAttack ? defender : attacker;
        target = iAttack ? retreatNode(defender) : returnNode;
        el("message").textContent = "ניצחת בדו־קרב! +15⭐ " + loser.name + " נדחקת אחורה ל" + nodeById[target].name +
          (kind === "block" ? ", והמחסום נשאר 🧱" : ", והצומת נשאר שלך") + ".";
        addLog("⚔️ ניצחת בדו־קרב ב" + nodeName + " — " + loser.name + " ל" + nodeById[target].name);
        beep(880, 0.18); beep(1175, 0.3, 0.14);
      } else {
        streak = 0;
        loser = players[0];
        target = iAttack ? returnNode : retreatNode(players[0]);
        if (kind === "block") block = null;
        el("message").textContent = "הפסדת בדו־קרב. התשובה הנכונה: " + currentQuestion[3] +
          ". אתה נדחק אחורה ל" + nodeById[target].name + (kind === "block" ? ", והמחסום נפל" : "") + ".";
        addLog("⚔️ הפסדת בדו־קרב ב" + nodeName + " — נדחקת ל" + nodeById[target].name);
        beep(196, 0.35);
      }
      movePlayer(loser, target);
      updateHud(); syncScene();
      wait(1500).then(function () { if (seq === gameSeq) resolve(); });
    });
  });
}
function launchConfetti() {
  if (!scene) return;
  for (var i = 0; i < 140; i++) {
    var m = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.18),
      new THREE.MeshBasicMaterial({ color: [0xf2c230, 0x2471c9, 0xd64545, 0x7fb069][i % 4], side: THREE.DoubleSide }));
    m.position.set((Math.random() - 0.5) * 7, 3 + Math.random() * 4, -3 - Math.random() * 5);
    m.userData.v = 0.012 + Math.random() * 0.025;
    scene.add(m); confetti.push(m);
  }
}
function endGame(winnerIdx) {
  phase = "over"; busy = true; currentTurns = [];
  players.forEach(function (p, i) { p.active = i === winnerIdx; });
  clearAreas();
  updateHud(); syncScene(); launchConfetti();
  el("turn-label").textContent = "המשחק נגמר";
  el("win-emoji").textContent = winnerIdx === 0 ? "🏆" : "🏔️";
  el("win-title").textContent = winnerIdx === 0 ? "הגעת לירושלים!" : players[winnerIdx].name + " הגיעה ראשונה לירושלים";
  el("win-text").textContent = winnerIdx === 0
    ? "כל הכבוד, עולה רגל! סיימת עם " + score + " כוכבים."
    : "הפעם " + players[winnerIdx].name + " הקדימה אותך. סיימת עם " + score + " כוכבים — ננסה שוב מדרך אחרת?";
  el("win").classList.remove("hidden");
  addLog("🏆 " + players[winnerIdx].name + " הגיעה לירושלים");
  beep(523, 0.2); beep(659, 0.2, 0.15); beep(784, 0.2, 0.3); beep(1047, 0.45, 0.45);
}
function reset() {
  gameSeq++;
  if (scene) confetti.forEach(function (m) { scene.remove(m); });
  confetti = [];
  el("win").classList.add("hidden");
  players = []; score = 0; streak = 0; token = false; block = null; brave = false;
  el("log").innerHTML = "";
  updateHud();
  showStartChoices();
}
el("restart").onclick = reset;
el("win-restart").onclick = reset;

updateHud();
showStartChoices();
})();
