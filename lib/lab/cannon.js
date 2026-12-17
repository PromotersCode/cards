// תותחי הכבידה (פיזיקה): כל שחקן שולט בתותח, ובכל סיבוב כולם מכוונים בסתר זווית וכוח, וכולם יורים יחד.
// המחשב מדמה את המסלולים: כבידה של כוכב הלכת, רוח, שטח שמשתנה מהפיצוצים. על הירח אותו כוח מגיע רחוק פי שישה, ובצדק קצר פי שניים וחצי.
//
// היחידות: העולם רחב 200 יחידות. מהירות הפתיחה = כוח × 0.41, כך שבכדור הארץ בזווית 45° כוח 100 מגיע לכ-170 יחידות.
const { int, pick, shuffle, userError } = require('./rng');

const W = 200, MAX_ROUND_MS = 45000, V_PER_POWER = 0.41, DT = 0.02, REC = 3;
const BLAST = 12, CRATER = 8, MAX_DMG = 60;
const PLANETS = {
  moon: { name: 'הירח', g: 1.62 }, mars: { name: 'מאדים', g: 3.71 }, earth: { name: 'כדור הארץ', g: 9.81 }, jupiter: { name: 'צדק', g: 24.79 },
};
const ROUNDS = { 8: 'קצר: 8 סיבובים', 12: 'רגיל: 12 סיבובים', 16: 'ארוך: 16 סיבובים' };

const terrainY = (t, x) => {
  if (x <= 0) return t[0];
  if (x >= W) return t[W];
  const i = Math.floor(x), f = x - i;
  return t[i] * (1 - f) + t[i + 1] * f;
};
const r1 = v => Math.round(v * 10) / 10;

function makeTerrain(rng) {
  const p1 = rng() * 6.28, p2 = rng() * 6.28, p3 = rng() * 6.28, a = 9 + rng() * 6;
  return Array.from({ length: W + 1 }, (_, x) => r1(Math.max(8, Math.min(50, 28 + a * Math.sin(x * 0.045 + p1) + 7 * Math.sin(x * 0.11 + p2) + 3 * Math.sin(x * 0.27 + p3)))));
}

function newRound(s, rng) {
  s.round += 1;
  const key = s.planetOpt === 'random' ? pick(rng, Object.keys(PLANETS)) : s.planetOpt;
  s.planet = key;
  s.wind = r1((rng() * 2 - 1) * (s.round === 1 ? 2 : 4));
  s.pending = {};
  s.deadlineAt = null; // נקבע בפעולה הראשונה, כדי שהשעון לא ירוץ בזמן שאף אחד לא נכנס
}

function init(players, opts, rng) {
  const n = players.length, terrain = makeTerrain(rng);
  const slots = shuffle(rng, Array.from({ length: n }, (_, i) => i));
  const tanks = players.map((_, i) => {
    const x = Math.round(18 + (n === 1 ? 82 : (W - 36) * slots[i] / (n - 1)));
    return { x, hp: 100, alive: true, dealt: 0 };
  });
  const s = { w: W, terrain, tanks, round: 0, maxRounds: Number(opts.rounds) || 12, planetOpt: PLANETS[opts.planet] || opts.planet === 'random' ? opts.planet : 'earth', last: null, over: false };
  newRound(s, rng);
  return s;
}

// מדמה יריה אחת על שטח נתון. מחזיר מסלול (מערך שטוח x,y,x,y…) ונקודת פגיעה
function simulate(s, idx, shot, terrain) {
  const planet = PLANETS[s.planet], me = s.tanks[idx];
  const rad = shot.angle * Math.PI / 180, v = shot.power * V_PER_POWER;
  let vx = v * Math.cos(rad), vy = v * Math.sin(rad);
  let x = me.x + 3 * Math.cos(rad), y = terrainY(terrain, me.x) + 2 + 3 * Math.sin(rad), t = 0;
  const path = [r1(x), r1(y)];
  for (let k = 1; k < 4500; k++) {
    vx += s.wind * DT; vy -= planet.g * DT;
    x += vx * DT; y += vy * DT; t += DT;
    if (x < 0 || x > W) { path.push(r1(Math.max(0, Math.min(W, x))), r1(y)); return { path, hit: null }; }
    let hit = y <= terrainY(terrain, x);
    if (!hit) for (let j = 0; j < s.tanks.length; j++) {
      const tk = s.tanks[j];
      if (!tk.alive || (j === idx && t < 0.6)) continue;
      if (Math.abs(x - tk.x) <= 2.5 && y >= terrainY(terrain, tk.x) - 0.5 && y <= terrainY(terrain, tk.x) + 3.5) hit = true;
    }
    if (hit) { path.push(r1(x), r1(Math.max(y, 0))); return { path, hit: { x: r1(x), y: r1(Math.max(y, terrainY(terrain, x))) } }; }
    if (k % REC === 0) path.push(r1(x), r1(y));
  }
  return { path, hit: null };
}

function resolve(s, rng) {
  const before = s.terrain.slice();
  const shots = [];
  for (const [i, shot] of Object.entries(s.pending)) {
    const idx = Number(i);
    if (!s.tanks[idx].alive) continue;
    const r = simulate(s, idx, shot, before);
    shots.push({ idx, angle: shot.angle, power: shot.power, path: r.path, hit: r.hit, dmg: {} });
  }
  // פגיעות: נזק לפי המרחק, וקרטר בשטח. כולם נפגעים יחד אחרי שכל המסלולים חושבו
  const dmgTotal = s.tanks.map(() => 0);
  for (const sh of shots) {
    if (!sh.hit) continue;
    s.tanks.forEach((tk, j) => {
      if (!tk.alive) return;
      const d = Math.hypot(tk.x - sh.hit.x, terrainY(before, tk.x) + 1.5 - sh.hit.y);
      const dmg = d < BLAST ? Math.max(1, Math.round(MAX_DMG * (1 - d / BLAST))) : 0;
      if (dmg) { sh.dmg[j] = dmg; dmgTotal[j] += dmg; if (j !== sh.idx) s.tanks[sh.idx].dealt += dmg; }
    });
    for (let i = Math.max(0, Math.floor(sh.hit.x - CRATER)); i <= Math.min(W, Math.ceil(sh.hit.x + CRATER)); i++) {
      const dx = i - sh.hit.x, yc = sh.hit.y - Math.sqrt(Math.max(0, CRATER * CRATER - dx * dx));
      if (Math.abs(dx) <= CRATER) s.terrain[i] = r1(Math.max(2, Math.min(s.terrain[i], yc)));
    }
  }
  s.tanks.forEach((tk, j) => { tk.hp = Math.max(0, tk.hp - dmgTotal[j]); if (tk.hp === 0) tk.alive = false; });
  s.last = { round: s.round, planet: s.planet, wind: s.wind, terrainBefore: before, shots, dmgTotal, at: Date.now() };
  const alive = s.tanks.filter(t => t.alive).length;
  if (alive <= 1 || s.round >= s.maxRounds) s.over = true; else newRound(s, rng);
}

const clampInt = (v, lo, hi) => Math.max(lo, Math.min(hi, Math.round(Number(v) || 0)));

function act(s, idx, a, rng) {
  if (s.over) throw userError('המשחק נגמר');
  if (!s.tanks[idx].alive) throw userError('התותח שלך הושמד');
  if (a.type !== 'fire') throw userError('פעולה לא מוכרת');
  if (s.pending[idx]) throw userError('כבר נעלתם את היריה הזאת. מחכים לשאר');
  s.pending[idx] = { angle: clampInt(a.angle, 1, 179), power: clampInt(a.power, 5, 100) };
  if (!s.deadlineAt) s.deadlineAt = Date.now() + MAX_ROUND_MS;
  tickAll(s, rng);
}
function tickAll(s, rng, force) {
  if (s.over) return false;
  const waiting = s.tanks.map((t, i) => t.alive && !s.pending[i]).some(Boolean);
  if (!waiting || force) { resolve(s, rng); return true; }
  return false;
}
function tick(s, now, rng) {
  if (s.over) return false;
  if (s.deadlineAt && now >= s.deadlineAt) return tickAll(s, rng, true);
  return false;
}

function view(s, idx) {
  const planet = PLANETS[s.planet];
  const locked = Object.keys(s.pending).map(Number);
  return {
    w: s.w, terrain: s.terrain, round: s.round, maxRounds: s.maxRounds, over: s.over,
    planet: { key: s.planet, name: planet.name, g: planet.g }, wind: s.wind, deadlineAt: s.deadlineAt,
    tanks: s.tanks.map((t, i) => ({ x: t.x, y: terrainY(s.terrain, t.x), hp: t.hp, alive: t.alive, dealt: t.dealt, locked: locked.includes(i) })),
    mine: s.pending[idx] || null,
    last: s.last,
    planets: PLANETS,
  };
}

const finished = s => s.over;
function winners(s) {
  const score = s.tanks.map((t, i) => ({ i, hp: t.alive ? t.hp : 0, dealt: t.dealt }));
  const best = score.sort((a, b) => b.hp - a.hp || b.dealt - a.dealt)[0];
  return score.filter(x => x.hp === best.hp && x.dealt === best.dealt).map(x => x.i);
}

module.exports = {
  id: 'cannon', key: 'lab-cannon', name: 'תותחי הכבידה', min: 2, max: 6,
  tagline: 'כולם מכוונים בסתר, כולם יורים יחד. המחשב מדמה כבידה, רוח וקרטרים.',
  options: [
    { id: 'planet', label: 'כוכב לכת', default: 'earth', values: [{ v: 'earth', label: 'כדור הארץ' }, { v: 'moon', label: 'הירח' }, { v: 'mars', label: 'מאדים' }, { v: 'jupiter', label: 'צדק' }, { v: 'random', label: 'משתנה בכל סיבוב' }] },
    { id: 'rounds', label: 'אורך', default: 12, values: Object.entries(ROUNDS).map(([v, label]) => ({ v: Number(v), label })) },
  ],
  init, act, view, tick, deadline: s => s.deadlineAt, finished, winners,
  _: { simulate, terrainY, PLANETS, resolve },
};
