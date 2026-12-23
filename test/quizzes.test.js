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
    assert.ok(n > min, `${q}: ${n} שאלות, בעמוד כתוב יותר מ-${min}`);
  }
  for (const f of ['index.html', 'online.html', 'mezuzot.html', 'organizations.html']) assert.ok(read(f).includes('<a href="/quizzes/">🧠 חידונים</a>'), f);
});
