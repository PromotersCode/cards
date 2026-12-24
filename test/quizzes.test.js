const test = require('node:test'), assert = require('node:assert');
const fs = require('fs'), path = require('path');
const pub = path.join(__dirname, '..', 'public');
const read = f => fs.readFileSync(path.join(pub, f), 'utf8');
test('אזור החידונים מקשר לכל החידונים, והמספרים שבו נכונים', () => {
  const html = read('quizzes/index.html');
  for (const q of ['parasha', 'tanach', 'aramit', 'zionut', 'gedolim', 'physics', 'chemistry']) {
    assert.ok(html.includes(`href="/${q}/"`), q);
    assert.ok(read(`${q}/index.html`).includes('href="/quizzes/"'), 'חזרה מ-' + q);
    const min = Number(html.match(new RegExp(`data-min="${q}">([\\d,]+)<`))[1].replace(',', ''));
    const dir = path.join(pub, q, 'data');
    const n = fs.readdirSync(dir).reduce((t, f) => t + JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')).questions.length, 0);
    const more = html.includes(`יותר מ-<b data-min="${q}"`); // בלי "יותר מ-" המספר בעמוד צריך להיות מדויק
    assert.ok(more ? n > min : n === min, `${q}: ${n} שאלות, בעמוד כתוב ${more ? 'יותר מ-' : ''}${min}`);
  }
  for (const f of ['index.html', 'online.html', 'mezuzot.html', 'organizations.html']) assert.ok(read(f).includes('<a href="/quizzes/">🧠 חידונים</a>'), f);
});
test('בכל חידון יש קישור לדיווח על טעות, עם נוסח השאלה', async () => {
  const { mailQuery, reportHtml, FALLBACK } = await import('../public/parasha/report.js');
  const p = new URLSearchParams(mailQuery('חידון כימיה', { ref: 'סמלים', q: 'מה זה A & B?' }));
  assert.match(p.get('subject'), /חידון כימיה/);
  assert.ok(p.get('body').includes('שאלה: מה זה A & B?') && p.get('body').includes('נושא: סמלים') && !p.get('body').includes('קטע'));
  assert.ok(reportHtml('א', { q: '"><b>' }).includes(`href="${FALLBACK}"`) && !reportHtml('א', { q: '"><b>' }).includes('<b>'));
  const pages = [...['parasha', 'tanach', 'aramit', 'zionut', 'gedolim', 'physics', 'chemistry'].flatMap(q => [`${q}/index.html`, `${q}/play.html`]), 'quizzes/live.html', 'quizzes/weekly.html', 'quizzes/race.html'];
  for (const f of pages) { const h = read(f); assert.ok(!h.includes('איש תוכן'), f); if (!f.endsWith('index.html')) assert.ok(h.includes('${reportHtml('), f); }
});
