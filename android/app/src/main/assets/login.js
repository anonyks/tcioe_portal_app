// The signed-out screens: the portal's home page, which the app opens on, and its sign-in page.
// Only their looks change: the form, and where the password goes, stay the college portal's own.
(function () {
  if (window.tcioeLogin || location.hostname !== 'portal.tcioe.edu.np') return;
  window.tcioeLogin = true;

  var on = 'html.tcioe-login';
  var style = document.createElement('style');
  style.textContent = [
    on + '{--l-bg:#fff;--l-ink:#14161a;--l-soft:#5f6673;--l-line:#e3e5ea;--l-field:#f6f7f9}',
    on + '[data-theme="dark"]{--l-bg:#000;--l-ink:#f3f4f6;--l-soft:#9ca3af;--l-line:#2a2e37;--l-field:#121317}',
    // Without the college website around it: its header, footer and side column.
    on + ' header,' + on + ' footer,' + on + ' main>div>div+div,' + on + ' .bug-fab{display:none!important}',
    on + ' body,' + on + ' body>div>div,' + on + ' main{background:var(--l-bg)!important;color:var(--l-ink)!important}',
    on + ' main{padding:68px 22px 20px!important}',
    on + ' main>div{display:block!important}',
    on + ' main>div>div:first-child,' + on + ' main>div>div:first-child div{background:transparent!important;border-color:var(--l-line)!important;box-shadow:none!important}',
    on + ' main>div>div:first-child,' + on + ' main>div>div:first-child>div{border:0!important;padding:0!important}',
    on + ' main h1{font-size:34px!important;font-weight:800!important;letter-spacing:-.02em;color:var(--l-ink)!important}',
    on + ' main p,' + on + ' main span,' + on + ' main li{color:var(--l-soft)!important}',
    on + ' main label,' + on + ' main a{color:var(--l-ink)!important}',
    on + ' main img{width:92px!important;height:auto!important}',
    on + ' main input:not([type=checkbox]){height:52px!important;border-radius:16px!important;background:var(--l-field)!important;border:1px solid var(--l-line)!important;color:var(--l-ink)!important}',
    on + ' main input::placeholder{color:var(--l-soft)!important;opacity:.6}',
    on + ' main button[type=button].w-full,' + on + ' main form button[type=submit]{height:52px!important;border-radius:26px!important;box-shadow:none!important;background:transparent!important;border:1px solid var(--l-line)!important;color:var(--l-ink)!important}',
    on + ' main form:first-of-type button[type=submit]{background:var(--l-ink)!important;border-color:var(--l-ink)!important;color:var(--l-bg)!important}',
    on + ' main form:first-of-type button[type=submit] *{color:var(--l-bg)!important}',
    // Passkeys wait on the college listing this app.
    on + ' main button[data-tcioe-soon]::after{content:"Soon";margin-left:8px;padding:2px 7px;border-radius:8px;background:#6b7280;color:#fff;font:700 10px/1.4 sans-serif}',
    // Campus Single Sign-On, the second form, does not work at present.
    on + ' main form:nth-of-type(2) button[type=submit]::after{content:"Broken";margin-left:8px;padding:2px 7px;border-radius:8px;background:#dc2626;color:#fff;font:700 10px/1.4 sans-serif}',
    '.tcioe-top,.tcioe-gets,.tcioe-foot{display:none}',
    'html.tcioe-front[data-theme="dark"]{--l-bg:#000;--l-ink:#f3f4f6;--l-line:#2a2e37}',
    'html.tcioe-front{--l-bg:#fff;--l-ink:#14161a;--l-line:#e3e5ea}',
    // One bar for the app in place of the website's own name and sign-in row.
    'html.tcioe-front header>div:nth-child(2){height:60px;padding:0!important}',
    'html.tcioe-front header>div:nth-child(2)>*,html.tcioe-front .bug-fab{display:none!important}',
    'html.tcioe-front .tcioe-top,' + on + ' .tcioe-top{display:flex;position:fixed;top:0;left:0;right:0;height:60px;padding:0 14px;align-items:center;gap:10px;z-index:60}',
    'html.tcioe-front .tcioe-top{background:var(--l-bg)}',
    '.tcioe-top b{flex:1;text-align:center;font:800 18px sans-serif;color:var(--l-ink);visibility:hidden;padding-right:50px}',
    'html.tcioe-front .tcioe-top b{visibility:visible}',
    // Its picture-heavy sections stay on the website, so the app fetches and keeps far less.
    'html.tcioe-front #events,html.tcioe-front #gallery,html.tcioe-front #journal,html.tcioe-front #departments,html.tcioe-front #notices li:nth-child(n+4){display:none!important}',
    // The home page has no dark look of its own. Its photo, footer and blue panel already are dark.
    'html.tcioe-front[data-theme="dark"] header,html.tcioe-front[data-theme="dark"] body>div>div{background:#000!important}',
    'html.tcioe-front[data-theme="dark"] section:not(:first-of-type):not([class*="bg-primary"]),html.tcioe-front[data-theme="dark"] section:not(:first-of-type):not([class*="bg-primary"]) img{filter:invert(.93) hue-rotate(180deg)}',
    '.tcioe-top button{flex:none;width:40px;height:40px;border-radius:20px;border:1px solid var(--l-line);background:var(--l-bg);color:var(--l-ink);display:flex;align-items:center;justify-content:center;padding:0}',
    on + ' .tcioe-gets{display:flex;justify-content:center;gap:26px;margin:2px 0 26px}',
    '.tcioe-gets div{display:flex;flex-direction:column;align-items:center;gap:6px;font:600 11px sans-serif;color:var(--l-soft)}',
    '.tcioe-gets svg{width:44px;height:44px;padding:11px;border-radius:22px;border:1px solid var(--l-line);color:var(--l-ink)}',
    on + ' .tcioe-foot{display:block;text-align:center;font:12px/1.5 sans-serif;color:var(--l-soft);padding:4px 30px 28px;background:var(--l-bg)}',
  ].join('');
  document.documentElement.appendChild(style);

  function icon(paths) {
    return '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' + paths + '</svg>';
  }
  function make(tag, className, html) {
    var node = document.createElement(tag);
    node.className = className;
    node.innerHTML = html || '';
    return node;
  }

  var sun = '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M19 5l-1.5 1.5M6.5 17.5L5 19"/>';
  var moon = '<path d="M20 14.5A8.5 8.5 0 0 1 9.500 4a8.500 8.500 0 1 0 10.500 10.500z"/>';
  var top = make('div', 'tcioe-top');
  function button(label, paths, action) {
    var node = top.appendChild(make('button', '', icon(paths)));
    node.type = 'button';
    node.setAttribute('aria-label', label);
    node.onclick = action;
    return node;
  }
  function dark() {
    return document.documentElement.getAttribute('data-theme') === 'dark';
  }
  button('About this app', '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7h.01"/>', function () { PortalApp.about(); });
  button('Report a problem', '<path d="M8 8a4 4 0 0 1 8 0v7a4 4 0 0 1-8 0z"/><path d="M12 11v8M3 9l5 2M21 9l-5 2M3 15h5M16 15h5M4 21l5-3M20 21l-5-3"/>', function () { PortalApp.reportProblem(); });
  top.appendChild(make('b', '', 'TCIOE'));
  // The same setting as the portal's own theme button, which only signed-in pages have.
  var mode = button('Light or dark', moon, function () {
    var next = dark() ? 'light' : 'dark';
    localStorage.setItem('portal.theme', next);
    document.documentElement.setAttribute('data-theme', next);
    place();
  });
  var gets = make('div', 'tcioe-gets', [
    ['Routine', '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 10h18"/>'],
    ['Results', '<path d="M5 21V10M12 21V3M19 21v-7"/>'],
    ['Notices', '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a2 2 0 0 0 3.4 0"/>']
  ].map(function (entry) { return '<div>' + icon(entry[1]) + entry[0] + '</div>'; }).join(''));
  var foot = make('p', 'tcioe-foot', 'Unofficial student app');

  function set(node, text) {
    if (node && node.textContent !== text) node.textContent = text;
  }
  function place() {
    // Sign-in and the steps around it: the two-step code and a forgotten password.
    var here = /^\/(login|forgot-password)(\/|$)/.test(location.pathname);
    var front = location.pathname === '/';
    document.documentElement.classList.toggle('tcioe-login', here);
    document.documentElement.classList.toggle('tcioe-front', front);
    if (!here && !front) return;
    var shows = dark() ? sun : moon;
    if (mode.dataset.shows !== shows) {
      mode.dataset.shows = shows;
      mode.innerHTML = icon(shows);
    }
    // The bar floats over the page from outside it, so it can be there from the first frame.
    if (top.parentNode !== document.documentElement) document.documentElement.appendChild(top);
    // Changes inside the portal's own page wait until React has taken that part over.
    if (front || !window.tcioeReady || !window.tcioeReady(document.querySelector('main h1'))) return;
    // The portal's words when Android will not give this app the passkey, which it will not
    // until the college lists the app (docs/passkey-request.md).
    [].forEach.call(document.querySelectorAll('main p, main div, main span'), function (node) {
      if (!node.children.length && node.textContent.trim() === 'Your device did not return a passkey.') {
        node.textContent = 'No passkey came back. Until the college approves this app, enter your code below.';
      }
    });
    [].forEach.call(document.querySelectorAll('main button'), function (node) {
      if (node.textContent.trim() === 'Use a passkey') node.setAttribute('data-tcioe-soon', '');
    });
    // The welcome belongs to the first step only.
    if (location.pathname !== '/login') {
      gets.remove();
      foot.remove();
      return;
    }
    var title = document.querySelector('main h1');
    if (!title) return;
    set(title, 'TCIOE');
    var line = title.nextElementSibling;
    set(line, 'Your campus, in your pocket');
    if (foot.parentNode !== document.body) document.body.appendChild(foot);
    if (line && line.parentNode.nextElementSibling !== gets) line.parentNode.parentNode.insertBefore(gets, line.parentNode.nextElementSibling);
  }
  window.addEventListener('load', place);
  var queued = false;
  new MutationObserver(function () {
    if (queued) return;
    queued = true;
    requestAnimationFrame(function () { queued = false; place(); });
  }).observe(document.documentElement, { childList: true, subtree: true });
  setInterval(place, 1000);
  place();
})();
