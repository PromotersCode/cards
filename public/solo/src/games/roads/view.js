// נתיבי השיירות: תצוגה עם בקר משלו (בניית דרכים על מפה), לא שיבוץ של כרטיסים
import * as logic from './logic.js';
import { esc, openModal } from '../../core/ui.js';
import { recordSolve, gameStats } from '../../core/storage.js';
import { shareText, copyShare } from '../../core/share.js';
import * as fx from '../../core/fx.js';

const W = 420, PAD = 46;

function project(level) {
  const cs = level.cities.map(logic.city);
  const lat0 = cs.reduce((s, c) => s + c.lat, 0) / cs.length, k = Math.cos(lat0 * Math.PI / 180);
  const xs = cs.map(c => c.lon * k), ys = cs.map(c => -c.lat);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  const spanX = Math.max(maxX - minX, 1e-6), spanY = Math.max(maxY - minY, 1e-6);
  const scale = (W - 2 * PAD) / spanX;
  const H = Math.min(1000, Math.max(300, spanY * scale + 2 * PAD));
  const s = Math.min(scale, (H - 2 * PAD) / spanY);
  const ox = (W - spanX * s) / 2, oy = (H - spanY * s) / 2;
  const pos = {};
  cs.forEach((c, i) => { pos[c.id] = { x: ox + (xs[i] - minX) * s, y: oy + (ys[i] - minY) * s }; });
  return { pos, H };
}

function mount(root, game, { level, daily, difficulty }) {
  const L = logic, D = L.DIFFICULTIES[difficulty];
  const { pos, H } = project(level);
  const E = Object.fromEntries(level.edges.map(e => [e.id, e]));
  let built = new Set(), locked = new Set(), history = [], hints = 0, moves = 0, done = false, msg = '';

  const snapshot = () => history.push({ built: [...built], locked: [...locked] });
  const state = () => L.validate(level, [...built]);

  function toggle(id) {
    if (done || !E[id]) return;
    if (E[id].forbidden) {
      msg = `🚫 ${L.city(E[id].a).name}–${L.city(E[id].b).name}: עלייה של ${E[id].rise} מ' בלי מקור מים בשני הקצוות. השיירה לא תעבור.`;
      fx.bad(root.querySelector(`[data-edge="${id}"]`), msg);
      return render();
    }
    if (locked.has(id)) { msg = 'הדרך הזאת נעולה (רמז).'; return render(); }
    snapshot();
    const before = state(), adding = !built.has(id);
    if (adding) built.add(id); else built.delete(id);
    moves++; msg = '';
    const v = state();
    if (v.ok) return win();
    render();
    const el = root.querySelector(`[data-edge="${id}"]`);
    const nm = c => L.city(c).name;
    // תגובות: חריגה מהתקציב, חיבור הרשת, עיר שקיבלה את הדרך השנייה שלה
    if (adding && v.cost > level.budget && before.cost <= level.budget)
      fx.bad(el, `חרגתם מהתקציב: ${v.cost} שעות הליכה, והתקציב ${level.budget}. אולי יש דרך קצרה יותר?`, root.querySelector('.board-wrap'));
    else if (adding && v.connected && !before.connected) fx.good(el, 'כל הערים מחוברות לרשת אחת!');
    else if (adding && [E[id].a, E[id].b].some(c => v.deg[c] === 2 && before.deg[c] === 1))
      fx.good(el, `ל${[E[id].a, E[id].b].filter(c => v.deg[c] === 2 && before.deg[c] === 1).map(nm).join(' ול')} יש עכשיו שתי דרכים`);
    else fx.sounds.click();
  }

  function hint() {
    if (done) return;
    const miss = level.solution.filter(id => !built.has(id));
    if (!miss.length) { msg = 'כל הדרכים של הרשת הזולה כבר נבנו, בדקו אם יש דרכים מיותרות.'; return render(); }
    snapshot(); hints++;
    const id = miss.map(i => E[i]).sort((p, q) => p.cost - q.cost)[0].id;
    built.add(id); locked.add(id); history = [];
    msg = `💡 נבנתה דרך ${L.city(E[id].a).name}–${L.city(E[id].b).name} (${E[id].cost} שעות) ונעלה. היא חלק מהרשת הזולה ביותר.`;
    if (state().ok) return win();
    render();
  }
  function undo() { const h = history.pop(); if (!h || done) return; built = new Set(h.built); locked = new Set(h.locked); msg = ''; render(); }
  function reset() { if (done) return; snapshot(); built = new Set([...built].filter(i => locked.has(i))); msg = ''; render(); }

  const score = () => Math.max(10, 100 - hints * 10);

  function win() {
    done = true;
    const v = state(), sc = score();
    const stats = recordSolve(game.id, { difficulty, score: sc, daily });
    const text = shareText({ title: game.title, daily, difficultyLabel: D.label, score: sc, moves, hints, url: `${location.origin}/solo/play.html?g=${game.id}&d=${difficulty}${daily ? '' : `&s=${encodeURIComponent(level.seed)}`}` });
    fx.celebrate(`${sc} נקודות`);
    openModal(`<h2>🎉 נפתר!</h2>
      <p class="big">${sc >= 90 ? '⭐⭐⭐' : sc >= 70 ? '⭐⭐' : '⭐'} <b>${sc}</b> נקודות · ${moves} מהלכים · ${hints} רמזים</p>
      <p>הרשת שלכם עלתה <b>${v.cost}</b> שעות הליכה. הרשת הזולה ביותר: <b>${level.optimum}</b>.</p>
      ${daily ? `<p>🔥 רצף אתגרים יומיים: <b>${stats.streak}</b></p>` : ''}
      <h3>💡 הידעת?</h3>
      <ul class="facts">${level.cities.map(id => { const c = L.city(id); return `<li><b>${esc(c.name)}</b> (כ-${c.elev} מ')${c.water ? ` · 💧 ${esc(c.waterName)}` : ''}: ${esc(c.fact)} <cite>(${esc(c.source)})</cite></li>`; }).join('')}</ul>
      <div class="row">
        <button class="sbtn primary" data-act="share">📤 שיתוף התוצאה</button>
        <a class="sbtn" href="?g=${game.id}&d=${difficulty}&s=${Math.random().toString(36).slice(2, 8)}">🎲 שלב חדש</a>
        <a class="sbtn" href="/solo/">🧩 כל המשחקים</a>
      </div>`, m => {
      m.querySelector('[data-act=share]').onclick = async e => {
        const r = await copyShare(text);
        e.target.textContent = r === 'copied' ? '✓ הועתק' : r === 'shared' ? '✓ שותף' : text;
      };
    });
    render();
  }

  function rules() {
    openModal(`<h2>איך משחקים</h2>${game.rulesHtml}
      <h3>שליטה</h3><ul><li>לוחצים על דרך (הקו או המספר שעליו) כדי לבנות אותה, ושוב כדי להסיר.</li>
      <li>לוחצים על עיר כדי לראות את הגובה ומקור המים שלה.</li>
      <li>במקלדת: Tab עובר בין הדרכים, Enter או רווח בונה.</li>
      <li>💡 רמז בונה דרך אחת מהרשת הזולה ביותר ונועל אותה (−10).</li></ul>`);
  }

  function render() {
    const focusKey = document.activeElement?.dataset?.focus;
    const v = state();
    const edgeParts = level.edges.map(e => {
      const a = pos[e.a], b = pos[e.b], on = built.has(e.id), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      const cls = e.forbidden ? 'forb' : on ? 'on' : 'off';
      const label = `${L.city(e.a).name} עד ${L.city(e.b).name}, ${e.cost} שעות${e.forbidden ? ', אסורה: עלייה תלולה בלי מים' : on ? ', נבנתה' : ', לא נבנתה'}${locked.has(e.id) ? ', נעולה' : ''}`;
      // הקווים בשכבה התחתונה והתגיות מעליהם, כדי שקו ארוך לא יסתיר תגית של דרך אחרת
      return [`<g class="edge ${cls}" data-edge="${e.id}" aria-hidden="true">
        <line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" class="hit"/>
        <line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" class="road"/></g>`,
        `<g class="edge ${cls}${locked.has(e.id) ? ' lock' : ''}" data-edge="${e.id}" data-focus="e-${e.id}" role="button" tabindex="0" aria-pressed="${on}" aria-label="${esc(label)}">
        <rect x="${mx - 13}" y="${my - 9}" width="26" height="18" rx="9" class="tag"/>
        <text x="${mx}" y="${my + 4}" class="tagtxt">${e.forbidden ? '🚫' : e.cost}</text></g>`];
    });
    const edgeSvg = edgeParts.map(x => x[0]).join('') + edgeParts.map(x => x[1]).join('');
    const citySvg = level.cities.map(id => {
      const c = L.city(id), p = pos[id], d = v.deg[id], bad = d < 2;
      return `<g class="city${bad ? ' lonely' : ''}" data-city="${id}" data-focus="c-${id}" role="button" tabindex="0" aria-label="${esc(c.name)}, גובה ${c.elev} מטר, ${c.water ? 'יש מקור מים' : 'אין מקור מים'}, ${d} דרכים">
        <circle cx="${p.x}" cy="${p.y}" r="13" class="dot"/>
        <text x="${p.x}" y="${p.y + 4}" class="deg">${d}</text>
        <text x="${p.x}" y="${p.y + 28}" class="nm">${esc(c.name)}${c.water ? ' 💧' : ''}</text>
        <text x="${p.x}" y="${p.y + 40}" class="el">${c.elev} מ'</text></g>`;
    }).join('');
    const pct = Math.min(100, Math.round(v.cost / level.budget * 100));
    root.innerHTML = `
      <div class="ghead">
        <div><h1>${esc(game.title)}</h1><div class="meta">${esc(D.label)}${daily ? ` · 📅 אתגר יומי ${daily}` : ''} · ${moves} מהלכים · ${score()} נקודות</div></div>
        <div class="tools" role="toolbar" aria-label="כלים">
          <button class="sbtn" data-act="undo" ${history.length && !done ? '' : 'disabled'}>↶ בטל</button>
          <button class="sbtn" data-act="reset" ${done ? 'disabled' : ''}>⟲ התחלה</button>
          <button class="sbtn" data-act="hint" ${done ? 'disabled' : ''}>💡 רמז</button>
          <button class="sbtn" data-act="rules">? חוקים</button>
          <button class="sbtn" data-act="sound" data-focus="sound" aria-pressed="${fx.soundOn()}" title="צלילים">${fx.soundOn() ? '🔊' : '🔇'}<span class="vh">צלילים</span></button>
        </div>
      </div>
      <p class="msg" role="status" aria-live="polite">${esc(msg)}${done ? ' 🎉 נפתר!' : ''}</p>
      <div class="glayout">
        <section class="board-wrap" aria-label="המפה">
          <svg class="roads-map" viewBox="0 0 ${W} ${H}" role="group" aria-label="מפת הערים והדרכים האפשריות">
            <text x="${W - 10}" y="18" class="north">צפון ↑</text>${edgeSvg}${citySvg}</svg>
          <p class="legend">💧 מקור מים · <span class="lg off"></span> דרך אפשרית · <span class="lg on"></span> נבנתה · 🚫 אסורה (עלייה של ${L.STEEP} מ' ומעלה בלי מים בשני הקצוות) · המספר בעיגול על העיר הוא מספר הדרכים שלה</p>
        </section>
        <aside class="side">
          <section class="clues" aria-label="מצב הרשת">
            <h2>מצב הרשת</h2>
            <div class="budget"><div class="bar ${v.inBudget ? '' : 'over'}" style="width:${pct}%"></div></div>
            <ol>
              <li class="${v.inBudget ? 'ok' : 'bad'}"><span class="st">${v.inBudget ? '✓' : '✗'}</span><span>עלות: <b>${v.cost}</b> שעות מתוך תקציב <b>${level.budget}</b></span></li>
              <li class="${v.connected ? 'ok' : 'wait'}"><span class="st">${v.connected ? '✓' : '○'}</span><span>כל הערים מחוברות לרשת אחת</span></li>
              <li class="${v.lonely.length ? 'wait' : 'ok'}"><span class="st">${v.lonely.length ? '○' : '✓'}</span><span>לכל עיר לפחות שתי דרכים${v.lonely.length ? `<cite>עוד חסר ב: ${v.lonely.map(c => esc(L.city(c).name)).join(', ')}</cite>` : ''}</span></li>
            </ol>
          </section>
        </aside>
      </div>`;
    if (focusKey) root.querySelector(`[data-focus="${focusKey}"]`)?.focus();
  }

  root.addEventListener('click', e => {
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'undo') return undo();
    if (act === 'reset') return reset();
    if (act === 'hint') return hint();
    if (act === 'rules') return rules();
    if (act === 'sound') { fx.setSound(!fx.soundOn()); if (fx.soundOn()) fx.sounds.click(); return render(); }
    const ed = e.target.closest('[data-edge]')?.dataset.edge;
    if (ed) return toggle(ed);
    const ct = e.target.closest('[data-city]')?.dataset.city;
    if (ct) { const c = L.city(ct); msg = `${c.name}: גובה כ-${c.elev} מ' · ${c.water ? '💧 ' + c.waterName : 'אין מקור מים ידוע'}`; render(); }
  });
  root.addEventListener('keydown', e => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const g = e.target.closest('[data-edge],[data-city]');
    if (g) { e.preventDefault(); g.dispatchEvent(new MouseEvent('click', { bubbles: true })); }
  });

  render();
  const seen = 'solo:rules:' + game.id;
  try { if (!localStorage.getItem(seen)) { localStorage.setItem(seen, '1'); rules(); } } catch {}
  return { stats: () => gameStats(game.id) };
}

export default {
  id: 'roads',
  title: 'נתיבי השיירות · משחק ליחיד',
  short: 'נתיבי השיירות',
  emoji: '🐪',
  description: 'בונים רשת דרכים בין ערי המקרא: כל עיר מחוברת, בתקציב של שעות הליכה, ובלי עלייה תלולה בלי מים.',
  logic,
  mount,
  rulesHtml: `<p>שיירות סוחרים צריכות רשת דרכים בין ערי הארץ. על המפה מסומנות דרכים אפשריות, ולכל דרך כתוב אורכה בשעות הליכה.</p>
    <ul><li>בנו דרכים כך ש<b>כל הערים מחוברות</b> לרשת אחת.</li>
    <li><b>לכל עיר לפחות שתי דרכים</b>, כדי שהשיירה תוכל להמשיך ולחזור בדרך אחרת.</li>
    <li>העלות הכוללת לא יכולה לעלות על <b>התקציב</b>.</li>
    <li><b>עלייה של ${logic.STEEP} מ' ומעלה</b> אפשרית רק אם יש מקור מים (💧) בשתי הערים: לפני העלייה ואחריה. דרכים כאלה בלי מים מסומנות 🚫 ואי אפשר לבנות אותן.</li>
    <li>התקציב נקבע לפי הרשת הזולה ביותר שאפשרית. ברמות הקלות יש מרווח, וברמה הקשה אין.</li></ul>
    <p class="muted">המיקומים והגבהים מקורבים, וכל עיר מופיעה במקרא. אורך הדרך מחושב מהמרחק האווירי (כל 3 ק"מ ≈ שעת הליכה).</p>`,
};
