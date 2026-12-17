// סערה בארץ: אקלים. כל שחקן מתכנן התערבויות מזג אוויר (זריעת עננים, חימום, קירור); המחשב מדמה רוח, אידוי וגשם. מי שהשדות שלו קיבלו גשם מתאים מנצח.
const { userError, int, shuffle } = require('./rng');

const W = 10, H = 8, N = W * H, STEPS = 4, ENERGY = 3, ROUNDS = 6, ROUND_MS = 60000;
const WINDS = [[1, 0, 'מערבית'], [-1, 0, 'מזרחית'], [0, 1, 'צפונית'], [0, -1, 'דרומית'], [1, 1, 'צפון־מערבית'], [-1, -1, 'דרום־מזרחית']];
const KINDS = { seed: '☁ זריעת עננים', heat: '🔥 חימום', cool: '❄ קירור' };

function init(players, opts, rng) {
  const hum = Array.from({ length: N }, () => 3 + int(rng, 5)), tmp = Array.from({ length: N }, () => 3 + int(rng, 4));
  const order = shuffle(rng, [...Array(N).keys()]);
  const fields = players.map(() => []);
  const per = players.length <= 3 ? 7 : 5;
  order.slice(0, per * players.length).forEach((c, k) => fields[k % players.length].push(c));
  const s = { w: W, h: H, hum, tmp, fields, names: players.map(p => p.name), score: players.map(() => 0), plans: {}, round: 0, maxRounds: Number(opts.rounds) || ROUNDS, wind: null, last: null, over: false };
  nextRound(s, rng); return s;
}
function nextRound(s, rng) { s.round++; s.wind = WINDS[int(rng, WINDS.length)]; s.plans = {}; s.deadlineAt = Date.now() + ROUND_MS; }

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
function area(x, y, f) { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const xx = x + dx, yy = y + dy; if (xx >= 0 && yy >= 0 && xx < W && yy < H) f(yy * W + xx, dx === 0 && dy === 0 ? 1 : 0.5); } }

function simulate(s, plans) {
  let hum = s.hum.slice(), tmp = s.tmp.slice();
  for (const p of Object.keys(plans)) for (const a of plans[p]) area(a.x, a.y, (i, k) => { if (a.k === 'seed') hum[i] = clamp(hum[i] + 3 * k, 0, 10); else if (a.k === 'heat') tmp[i] = clamp(tmp[i] + 3 * k, 0, 10); else tmp[i] = clamp(tmp[i] - 3 * k, 0, 10); });
  const rain = Array(N).fill(0), frames = [{ hum: hum.map(v => Math.round(v * 10) / 10), tmp: tmp.map(v => Math.round(v * 10) / 10), rain: rain.slice() }];
  const [wx, wy] = s.wind;
  for (let st = 0; st < STEPS; st++) {
    const nh = hum.slice(), nt = tmp.slice();
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, ux = x - wx, uy = y - wy;
      const up = ux >= 0 && uy >= 0 && ux < W && uy < H ? hum[uy * W + ux] : 2;
      nh[i] = 0.5 * hum[i] + 0.5 * up + (tmp[i] >= 6 ? 0.4 : 0);          // רוח מסיעה, חום מאדה
      nt[i] = tmp[i] + (5 - tmp[i]) * 0.25;                                // הטמפרטורה חוזרת לנורמה
    }
    for (let i = 0; i < N; i++) { if (nh[i] >= 6 && nt[i] <= 7) { rain[i]++; nh[i] -= 3; } }
    hum = nh; tmp = nt;
    frames.push({ hum: hum.map(v => Math.round(v * 10) / 10), tmp: tmp.map(v => Math.round(v * 10) / 10), rain: rain.slice() });
  }
  return { hum, tmp, rain, frames };
}

function resolve(s, rng) {
  const r = simulate(s, s.plans);
  const gain = s.names.map((_, p) => s.fields[p].reduce((a, c) => a + (r.rain[c] === 0 ? -1 : r.rain[c] <= 2 ? 2 : -2), 0));
  gain.forEach((g, p) => { s.score[p] += g; });
  s.hum = r.hum.map(v => clamp(v, 0, 10)); s.tmp = r.tmp;
  s.last = { round: s.round, wind: s.wind, frames: r.frames, rain: r.rain, gain, plans: s.plans, n: s.round };
  (s.notes = s.notes || []).push(`סיבוב ${s.round} · רוח ${s.wind[2]}: ` + s.names.map((nm, p) => `${nm} ${gain[p] >= 0 ? '+' : ''}${gain[p]}`).join(' · '));
  if (s.round >= s.maxRounds) { s.over = true; return; }
  nextRound(s, rng);
}

function act(s, idx, a, rng) {
  if (s.over) throw userError('המשחק נגמר');
  if (a.type !== 'plan') throw userError('פעולה לא מוכרת');
  if (s.plans[idx]) throw userError('כבר נעלתם תוכנית');
  const acts = (Array.isArray(a.acts) ? a.acts : []).slice(0, ENERGY).map(x => ({ k: x.k, x: Math.round(Number(x.x)), y: Math.round(Number(x.y)) }));
  for (const x of acts) if (!KINDS[x.k] || !(x.x >= 0 && x.y >= 0 && x.x < W && x.y < H)) throw userError('פעולה לא תקינה');
  s.plans[idx] = acts;
  if (Object.keys(s.plans).length >= s.names.length) resolve(s, rng);
}
function tick(s, now, rng) { if (s.over || now < s.deadlineAt) return false; resolve(s, rng); return true; }

function view(s, idx) {
  const preview = (s.plans[idx] ? simulate(s, { [idx]: s.plans[idx] }) : simulate(s, {})).rain;
  return { w: W, h: H, hum: s.hum, tmp: s.tmp, fields: s.fields, names: s.names, score: s.score, round: s.round, maxRounds: s.maxRounds, wind: s.wind, energy: ENERGY, kinds: KINDS, locked: s.names.map((_, i) => !!s.plans[i]), mine: s.plans[idx] || null, deadlineAt: s.deadlineAt, last: s.last, over: s.over, preview };
}
const finished = s => s.over;
const winners = s => { const top = Math.max(...s.score); return s.score.map((v, i) => (v === top ? i : -1)).filter(i => i >= 0); };

module.exports = {
  id: 'storm', key: 'lab-storm', name: 'סערה בארץ', min: 2, max: 6,
  tagline: 'כולם מתכננים בסתר זריעת עננים, חימום וקירור, והמחשב מדמה רוח וגשם. גשם מתון על השדות שלכם מנצח, שיטפון או בצורת מפסידים.',
  options: [{ id: 'rounds', label: 'אורך', default: 6, values: [{ v: 4, label: '4 סיבובים' }, { v: 6, label: '6 סיבובים' }, { v: 9, label: '9 סיבובים' }] }],
  init, act, view, tick, deadline: s => s.deadlineAt, finished, winners,
  _: { simulate },
};
