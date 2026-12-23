// אתגר לחבר: הקישור מכיל את השאלות (מזהה קצר לכל אחת), את שם המאתגר ומה ענה נכון. בלי שרת ובלי הרשמה.
// (הלוגיקה הטהורה נבדקת ב-test/challenge.test.js)
import { grade, LEVELS } from '/parasha/quiz.js';
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// המזהה נגזר מנוסח השאלה, ולכן קישור ממשיך לעבוד גם כשמוסיפים שאלות או משנים את הסדר
export function qid(q) {
  let x = 2166136261;
  for (const c of `${q.verse || ''}|${q.q}`) { x ^= c.codePointAt(0); x = Math.imul(x, 16777619); }
  return (x >>> 0).toString(36).padStart(7, '0');
}
export const cleanName = s => String(s || '').replace(/[\p{C}<>*_~]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 20);
export const encode = (qs, name) => new URLSearchParams({ c: qs.map(qid).join('.'), r: qs.map(q => (q.good ? 1 : 0)).join(''), by: cleanName(name) }).toString();
// מחזיר null אם אין אתגר בקישור או שהקישור פגום
export function decode(params, questions) {
  const ids = (params.get('c') || '').split('.').filter(Boolean), marks = params.get('r') || '', name = cleanName(params.get('by'));
  if (!ids.length || ids.length > 20 || new Set(ids).size !== ids.length || marks.length !== ids.length || !/^[01]+$/.test(marks)) return null;
  const byId = new Map(questions.map(q => [qid(q), q]));
  // שאלה שנוסחה השתנה מאז האתגר יורדת אצל שני הצדדים
  const found = ids.map((id, k) => ({ q: byId.get(id), good: marks[k] === '1' })).filter(x => x.q);
  if (!found.length) return null;
  return { name: name || 'חבר', qs: found.map(x => x.q), goods: found.map(x => x.good), missing: ids.length - found.length };
}
// מי ניצח: קודם מספר התשובות הנכונות, ובשוויון הנקודות
export function compare(mine, theirs, points) {
  const me = grade(mine, points), them = grade(theirs, points);
  return { me, them, win: Math.sign(me.right - them.right || me.score - them.score) };
}
const savedName = () => cleanName(localStorage.getItem('quiz:name'));

export const introHtml = (ch, title, level) => `<section class="box center"><div class="em">⚔️</div><h1>קיבלת אתגר מ${esc(ch.name)}!</h1>
  <p><b>${esc(title)}</b><br>${ch.qs.length} שאלות · ${LEVELS[level].label}</p>
  <p>התוצאה לניצחון: <b>${ch.goods.filter(Boolean).length} מתוך ${ch.qs.length}</b>. מחכות לך בדיוק אותן שאלות.</p>
  ${ch.missing ? '<p class="muted">חלק מהשאלות עודכנו מאז שהאתגר נשלח, אז הן לא נספרות לאף אחד.</p>' : ''}`;

export function versusHtml(ch, goods, points) {
  const { me, them, win } = compare(goods, ch.goods, points);
  const side = (name, g) => `<div><span>${esc(name)}</span><b>${g.right}</b><small>${g.score} נקודות</small></div>`;
  return `<section class="box center"><h1>${win > 0 ? '🏆 ניצחת את ' + esc(ch.name) + '!' : win < 0 ? '💪 הפעם הניצחון של ' + esc(ch.name) : '🤝 תיקו עם ' + esc(ch.name)}</h1>
    <div class="versus">${side('התוצאה שלך', me)}${side(ch.name, them)}</div>
    <p class="muted">קובע מספר התשובות הנכונות, ובשוויון קובעות הנקודות.</p></section>`;
}

export const sendHtml = ch => `<section class="box" id="chbox"><h2 style="margin-top:0">⚔️ ${ch ? 'לספר לחברים ולהעביר את האתגר הלאה' : 'אתגר לחבר'}</h2>
  <p>${ch ? 'שולחים את התוצאה עם קישור לאותן שאלות.' : 'שולחים קישור, והחבר מקבל בדיוק את אותן שאלות. מי יֵדע יותר?'}</p>
  <label for="chname">השם שלך (יופיע אצל מי שיקבל את הקישור)</label>
  <input id="chname" class="chname" maxlength="20" autocomplete="nickname" value="${esc(savedName())}">
  <div class="row"><button class="btn primary" id="chsend">📤 שליחת האתגר</button><button class="btn" id="chcopy">📋 העתקת הקישור</button></div>
  <p id="chmsg" class="muted" role="status"></p>
  <p>🏁 רוצים לשלוח לכמה אנשים? <a id="chrace" href="/quizzes/race.html">פותחים תחרות חידון</a> עם שאלות חדשות באותו נושא, ציון לפי דיוק ומהירות וטבלה משותפת.</p></section>`;
// קישור לתחרות על אותו חידון, נושא ורמה. base הוא ״b=נושא״ או ״p=פרשה״
export const raceUrl = (path, base, level) => `/quizzes/race.html?${new URLSearchParams({ quiz: path.split('/')[1], topic: [...new URLSearchParams(base).values()][0] || 'all', level })}`;

export function message({ qs, name, ch, title, level, url }) {
  const n = qs.length, mine = qs.map(q => q.good), right = mine.filter(Boolean).length;
  const top = ch ? `⚔️ ${name} מול ${ch.name}: ${right} מול ${ch.goods.filter(Boolean).length}, מתוך ${n} שאלות!` : `⚔️ קיבלת אתגר מ${name}! ${right} מתוך ${n} נכונות.`;
  return `${top}\n${title} (${LEVELS[level].label})\n\n👈 אותן שאלות בדיוק מחכות לך. מי יֵדע יותר?\n${url}`;
}
export function wireSend({ qs, ch, title, level, base }) {
  const $ = id => document.getElementById(id), msg = t => { $('chmsg').textContent = t; };
  const build = () => {
    const name = cleanName($('chname').value);
    if (!name) { msg('כתבו קודם את השם שלכם'); $('chname').focus(); return null; }
    localStorage.setItem('quiz:name', name);
    const url = `${location.origin}${location.pathname}?${base}&l=${level}&${encode(qs, name)}`;
    return { url, text: message({ qs, name, ch, title, level, url }) };
  };
  const copy = async (t, ok) => { try { await navigator.clipboard.writeText(t); msg(ok); } catch { msg(t); } };
  $('chrace').href = raceUrl(location.pathname, base, level);
  $('chsend').onclick = async () => {
    const b = build(); if (!b) return;
    if (navigator.share) { try { await navigator.share({ text: b.text }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    copy(b.text, 'ההודעה עם הקישור הועתקה. אפשר להדביק אותה בוואטסאפ.');
  };
  $('chcopy').onclick = () => { const b = build(); if (b) copy(b.url, 'הקישור הועתק'); };
}
