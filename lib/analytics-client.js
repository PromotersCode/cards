// נשלח לדפדפן מ-/ga.js (ראו lib/analytics.js). מודד כניסות, מכירות ומשחקים, בלי פרטים אישיים:
// לא שולחים שמות, מיילים, קודי שולחן או מזהי הזמנה מהכתובת, ובלי פרסום מותאם.
(function () {
  var ID = '__GA_ID__', off;
  try { off = localStorage.getItem('ga:off') === '1'; } catch (e) {}
  if (off || navigator.globalPrivacyControl || window.gtag) return;
  var KEEP = /^(utm_[a-z]+|gclid|g)$/;
  function clean(href) {
    try {
      var u = new URL(href), q = new URLSearchParams();
      if (u.origin !== location.origin) return u.origin + '/';
      u.searchParams.forEach(function (v, k) { if (KEEP.test(k)) q.set(k, v); });
      return u.origin + u.pathname + (String(q) ? '?' + q : '');
    } catch (e) { return ''; }
  }
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { window.dataLayer.push(arguments); };
  gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'granted' });
  gtag('js', new Date());
  gtag('config', ID, {
    page_location: clean(location.href), page_referrer: document.referrer ? clean(document.referrer) : '',
    allow_google_signals: false, allow_ad_personalization_signals: false, cookie_flags: 'SameSite=Lax;Secure',
  });
  var s = document.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + ID;
  document.head.appendChild(s);

  function track(name, data) { try { gtag('event', name, data || {}); } catch (e) {} }
  window.track = track;

  // המשחקים: מזהים פתיחת שולחן, התחלה וסיום לפי הבקשות לשרת, במקום לשנות כל משחק בנפרד.
  // את הסיום מדווח רק מי שעשה את המהלך האחרון, ולכן כל משחק נספר פעם אחת.
  function game() {
    var p = location.pathname.replace(/\.html$/, '').split('/').filter(Boolean).pop() || '';
    return p === 'lab' ? 'lab-' + (new URLSearchParams(location.search).get('g') || '') : p === 'play' && location.pathname === '/play.html' ? 'achshelo' : p;
  }
  var ended = {}, real = window.fetch;
  function seen(path, body, res) {
    var m;
    if (path === '/api/member/verify') return track('login', { method: 'email' });
    if (path === '/api/checkout') return track('begin_checkout', { currency: 'ILS' });
    if (path === '/api/solo/start') { try { track('game_start', { game: 'solo-' + JSON.parse(body).game }); } catch (e) {} return; }
    if (/^\/api\/(games|pam|dla|klasbit|live|race|lab\/new\/[\w-]+)$/.test(path)) return track('table_open', { game: game() });
    m = path.match(/^\/api\/(?:games|pam|dla|klasbit|live|race|lab)\/([^/]+)\/([a-z]+)$/);
    if (!m) return;
    if (m[2] === 'join') return track('table_join', { game: game() });
    if (m[2] === 'start' || m[2] === 'rematch') { ended[m[1]] = false; return track('game_start', { game: game() }); }
    if (ended[m[1]] || !/json/.test(res.headers.get('content-type') || '')) return;
    res.clone().json().then(function (d) {
      if (!d || d.status !== 'finished' || ended[m[1]]) return;
      ended[m[1]] = true; track('game_end', { game: game(), players: (d.players || []).length });
    }).catch(function () {});
  }
  window.fetch = function (input, init) {
    var out = real.apply(this, arguments);
    if (init && String(init.method).toUpperCase() === 'POST' && typeof input === 'string') {
      var path = input.split('?')[0];
      out.then(function (res) { if (res.ok) try { seen(path, init.body, res); } catch (e) {} }, function () {});
    }
    return out;
  };
})();
