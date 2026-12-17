// בקר משותף למשחקי "שיבוץ": פריטים שמשבצים במקומות (לכל מקום יש קיבולת).
// לחיצה על פריט בוחרת אותו, לחיצה על מקום משבצת. עובד גם במקלדת (Tab / Enter / Esc) וגם בגרירה.
import { gameStats, recordSolve } from './storage.js';
import { shareText, copyShare } from './share.js';
import * as fx from './fx.js';

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export { esc };

export function mount(root, game, { level, daily, difficulty }) {
  const L = game.logic, D = L.DIFFICULTIES[difficulty];
  const items = game.items(level), slots = game.slots(level);
  const cap = Object.fromEntries(slots.map(s => [s.id, s.capacity]));
  let place = {}, locked = new Set(), selected = null, history = [];
  let hints = 0, wrongChecks = 0, moves = 0, done = false, msg = '';

  const score = () => Math.max(10, 100 - hints * 10 - wrongChecks * 5);
  const inSlot = id => items.filter(i => place[i] === id);
  const snapshot = () => history.push({ place: { ...place }, locked: [...locked] });

  const statuses = () => level.clues.map(c => L.clueStatus(level, place, c));
  const slotEl = id => root.querySelector(`[data-slot="${id}"]`);
  const slotName = id => slots.find(s => s.id === id)?.ariaLabel || '';

  // משוב מיידי על המהלך: רמז שנשבר עכשיו = פיצוץ ותמרור, רמז שהתקיים עכשיו = מחיאות כפיים
  function feedback(item, slot, before, quiet) {
    if (done || !slot || quiet) return;
    const after = statuses();
    const broke = level.clues.findIndex((c, i) => after[i] === false && before[i] !== false);
    if (broke >= 0) {
      return fx.bad(slotEl(slot), `שמתם את ${esc(game.itemLabel(item))} ב${esc(slotName(slot))}, אבל זה סותר את הרמז: "${esc(level.clues[broke].text)}"`, root.querySelector('.board-wrap'));
    }
    const made = level.clues.filter((c, i) => after[i] === true && before[i] !== true);
    if (made.length) return fx.good(slotEl(slot), made.length > 1 ? `${made.length} רמזים מתקיימים עכשיו` : `"${esc(made[0].text)}" ✓`);
    fx.sounds.click();
  }

  function moveTo(item, slot, quiet) {
    if (locked.has(item) || done) return;
    const before = statuses();
    if (slot && place[item] === slot) { selected = null; return render(); }
    snapshot();
    if (slot) {
      const here = inSlot(slot);
      if (here.length >= cap[slot]) {
        // המקום מלא: מחליפים עם הפריט האחרון שם (אם אינו נעול)
        const out = here.filter(i => !locked.has(i)).pop();
        if (!out) { history.pop(); msg = 'המקום הזה כבר מלא ונעול.'; return render(); }
        if (place[item]) place[out] = place[item]; else delete place[out];
      }
      place[item] = slot;
    } else delete place[item];
    moves++; selected = null; msg = '';
    const v = L.validate(level, place);
    if (v.ok) return win();
    render();
    feedback(item, slot, before, quiet);
  }

  function hint() {
    if (done) return;
    // משחק יכול להגדיר רמז משלו (למשל כשיש כמה כרטיסים זהים)
    let hm = L.hintMove ? L.hintMove(level, place, locked) : null;
    if (!L.hintMove) {
      const wrong = items.filter(i => !locked.has(i) && place[i] !== level.solution[i]);
      // קודם פריט ששובץ לא נכון, אחרת פריט שעוד לא שובץ
      const w = wrong.find(i => place[i]) || wrong[0];
      if (w) hm = [w, level.solution[w]];
    }
    if (!hm) return;
    const [it, to] = hm;
    hints++;
    moveTo(it, to, true);
    locked.add(it);
    history = []; // אי אפשר לבטל רמז
    if (!done) { msg = `💡 ${game.itemLabel(it)} שובץ במקומו וננעל.`; render(); }
  }

  function check() {
    if (done) return;
    const v = L.validate(level, place);
    if (!v.wrongCount) {
      msg = Object.keys(place).length ? '✅ עד עכשיו הכול במקום.' : 'עוד לא שובץ כלום.'; render();
      if (Object.keys(place).length) fx.good(root.querySelector('.board-wrap'), 'כל מה ששובץ עד עכשיו נכון');
      return;
    }
    wrongChecks++;
    msg = `❌ ${v.wrongCount === 1 ? 'פריט אחד לא במקום' : v.wrongCount + ' פריטים לא במקום'} (−5)`;
    render();
    fx.bad(root.querySelector('.board-wrap'), msg);
  }

  function undo() {
    const h = history.pop(); if (!h || done) return;
    place = h.place; locked = new Set(h.locked); selected = null; msg = ''; render();
  }
  function reset() {
    if (done) return;
    snapshot();
    for (const i of items) if (!locked.has(i)) delete place[i];
    selected = null; msg = ''; render();
  }

  function win() {
    done = true;
    const sc = score();
    const stats = recordSolve(game.id, { difficulty, score: sc, daily });
    const text = shareText({ title: game.title, daily, difficultyLabel: D.label, score: sc, moves, hints, url: `${location.origin}/solo/play.html?g=${game.id}&d=${difficulty}${daily ? '' : `&s=${encodeURIComponent(level.seed)}`}` });
    const facts = game.facts(level);
    fx.celebrate(`${sc} נקודות`);
    openModal(`<h2>🎉 נפתר!</h2>
      <p class="big">${sc >= 90 ? '⭐⭐⭐' : sc >= 70 ? '⭐⭐' : '⭐'} <b>${sc}</b> נקודות · ${moves} מהלכים · ${hints} רמזים</p>
      ${daily ? `<p>🔥 רצף אתגרים יומיים: <b>${stats.streak}</b></p>` : ''}
      ${game.reveal ? game.reveal(level) : ''}
      <h3>💡 הידעת?</h3>
      <ul class="facts">${facts.map(f => `<li><b>${esc(f.title)}</b> ${esc(f.text)}${f.source ? ` <cite>(${esc(f.source)})</cite>` : ''}</li>`).join('')}</ul>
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
      <h3>שליטה</h3>
      <ul><li>לוחצים על כרטיס כדי לבחור אותו, ואז על מקום כדי לשבץ. אפשר גם לגרור.</li>
      <li>במקלדת: Tab עובר בין הכפתורים, Enter בוחר ומשבץ, Esc מבטל בחירה.</li>
      <li>מקום מלא? הכרטיס שהיה שם מתחלף עם הכרטיס שבחרתם.</li>
      <li>💡 רמז משבץ כרטיס אחד נכון ונועל אותו (−10). ✔ בדיקה אומרת כמה כרטיסים לא במקום (−5 אם יש טעות).</li></ul>`);
  }

  const itemBtn = (i, where) => `<button class="item${selected === i ? ' sel' : ''}${locked.has(i) ? ' locked' : ''}" data-item="${i}" data-focus="item-${i}"
    draggable="${!locked.has(i) && !done}" aria-pressed="${selected === i}" aria-label="${esc(game.itemLabel(i))}${locked.has(i) ? ', נעול' : ''}${where ? ', ' + where : ''}">${game.itemHtml(i)}${locked.has(i) ? '<span class="lock" aria-hidden="true">🔒</span>' : ''}</button>`;

  function slotHtml(s) {
    const here = inSlot(s.id), empty = Math.max(0, s.capacity - here.length);
    return `<div class="slot${selected ? ' armed' : ''}" data-slot="${s.id}" style="${s.style || ''}">
      <button class="slot-head" data-slot-btn="${s.id}" data-focus="slot-${s.id}" aria-label="${esc(s.ariaLabel)}${here.length ? ', יש בו ' + here.map(game.itemLabel).join(', ') : ', ריק'}">${s.label}</button>
      <div class="slot-items">${here.map(i => itemBtn(i, s.ariaLabel)).join('')}${'<span class="ph" aria-hidden="true"></span>'.repeat(empty)}</div>
    </div>`;
  }

  function render() {
    const focusKey = document.activeElement?.dataset?.focus;
    const st = s => s === true ? ['ok', '✓', 'מתקיים'] : s === false ? ['bad', '✗', 'לא מתקיים'] : ['wait', '○', 'עוד לא'];
    const tray = items.filter(i => !place[i]);
    root.innerHTML = `
      <div class="ghead">
        <div><h1>${esc(game.title)}</h1><div class="meta">${esc(D.label)}${daily ? ` · 📅 אתגר יומי ${daily}` : ''} · ${moves} מהלכים · ${score()} נקודות</div></div>
        <div class="tools" role="toolbar" aria-label="כלים">
          <button class="sbtn" data-act="undo" ${history.length && !done ? '' : 'disabled'} title="בטל">↶ בטל</button>
          <button class="sbtn" data-act="reset" ${done ? 'disabled' : ''}>⟲ התחלה</button>
          <button class="sbtn" data-act="hint" ${done ? 'disabled' : ''}>💡 רמז</button>
          <button class="sbtn" data-act="check" ${done ? 'disabled' : ''}>✔ בדיקה</button>
          <button class="sbtn" data-act="rules">? חוקים</button>
          <button class="sbtn" data-act="sound" data-focus="sound" aria-pressed="${fx.soundOn()}" title="צלילים">${fx.soundOn() ? '🔊' : '🔇'}<span class="vh">צלילים</span></button>
        </div>
      </div>
      <p class="msg" role="status" aria-live="polite">${esc(msg)}${done ? ' 🎉 נפתר!' : selected ? ` נבחר: ${esc(game.itemLabel(selected))}. עכשיו בחרו מקום.` : ''}</p>
      <div class="glayout">
        <section class="board-wrap" aria-label="הלוח">${game.board(level, { slots, slotHtml, done, place })}</section>
        <aside class="side">
          <section class="tray${selected ? ' armed' : ''}" data-tray aria-label="כרטיסים שעוד לא שובצו">
            <h2>כרטיסים <small>(${tray.length})</small></h2>
            <div class="tray-items">${tray.map(i => itemBtn(i, '')).join('') || '<span class="muted">כל הכרטיסים על הלוח</span>'}</div>
            ${selected && place[selected] ? `<button class="sbtn small" data-act="totray" data-focus="totray">↩ החזר לערימה</button>` : ''}
          </section>
          <section class="clues" aria-label="רמזים">
            <h2>רמזים</h2>
            <ol>${level.clues.map(c => { const [k, ic, word] = st(L.clueStatus(level, place, c));
              return `<li class="${k}"><span class="st" aria-label="${word}">${ic}</span><span>${esc(c.text)}${c.source ? `<cite>${esc(c.source)}</cite>` : ''}</span></li>`; }).join('')}</ol>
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
    if (act === 'check') return check();
    if (act === 'rules') return rules();
    if (act === 'sound') { fx.setSound(!fx.soundOn()); if (fx.soundOn()) fx.sounds.click(); return render(); }
    if (act === 'totray') return selected && moveTo(selected, null);
    const it = e.target.closest('[data-item]')?.dataset.item;
    const slotEl = e.target.closest('[data-slot]');
    if (it && !done) {
      // כרטיס אחר נבחר וזה נמצא בלוח: משבצים לשם (מחליפים)
      if (selected && selected !== it && place[it]) return moveTo(selected, place[it]);
      if (locked.has(it)) return;
      selected = selected === it ? null : it; msg = ''; return render();
    }
    if (slotEl && selected) return moveTo(selected, slotEl.dataset.slot);
    if (e.target.closest('[data-tray]') && selected && place[selected]) return moveTo(selected, null);
  });
  root.addEventListener('keydown', e => { if (e.key === 'Escape' && selected) { selected = null; render(); } });
  root.addEventListener('dragstart', e => { const it = e.target.closest('[data-item]')?.dataset.item; if (!it) return; e.dataTransfer.setData('text/plain', it); selected = it; });
  root.addEventListener('dragover', e => { if (e.target.closest('[data-slot],[data-tray]')) e.preventDefault(); });
  root.addEventListener('drop', e => {
    const it = e.dataTransfer.getData('text/plain'); if (!it) return;
    e.preventDefault();
    const s = e.target.closest('[data-slot]');
    if (s) moveTo(it, s.dataset.slot); else if (e.target.closest('[data-tray]')) moveTo(it, null);
  });

  render();
  const seen = 'solo:rules:' + game.id;
  try { if (!localStorage.getItem(seen)) { localStorage.setItem(seen, '1'); rules(); } } catch {}
  return { stats: () => gameStats(game.id) };
}

export function openModal(html, wire) {
  const prev = document.activeElement;
  const m = document.createElement('div');
  m.className = 'modal'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true');
  m.innerHTML = `<div class="box"><button class="x" aria-label="סגירה">✕</button>${html}</div>`;
  const close = () => { m.remove(); prev?.focus?.(); };
  m.addEventListener('click', e => { if (e.target === m || e.target.closest('.x')) close(); });
  m.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  document.body.appendChild(m);
  wire?.(m);
  m.querySelector('.x').focus();
  return close;
}
