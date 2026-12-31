// The sign-in page as the app's first screen. Only its looks change: the form, and where the
// password goes, stay the college portal's own.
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
    on + ' main>div>div:first-child>div{border:0!important;padding:0!important}',
    on + ' main h1{font-size:34px!important;font-weight:800!important;letter-spacing:-.02em;color:var(--l-ink)!important}',
    on + ' main p,' + on + ' main span,' + on + ' main li{color:var(--l-soft)!important}',
    on + ' main label,' + on + ' main a{color:var(--l-ink)!important}',
    on + ' main img{width:92px!important;height:auto!important}',
    on + ' main input:not([type=checkbox]){height:52px!important;border-radius:16px!important;background:var(--l-field)!important;border:1px solid var(--l-line)!important;color:var(--l-ink)!important}',
    on + ' main input::placeholder{color:var(--l-soft)!important;opacity:.6}',
    on + ' main form button[type=submit]{height:52px!important;border-radius:26px!important;box-shadow:none!important;background:transparent!important;border:1px solid var(--l-line)!important;color:var(--l-ink)!important}',
    on + ' main form:first-of-type button[type=submit]{background:var(--l-ink)!important;border-color:var(--l-ink)!important;color:var(--l-bg)!important}',
    on + ' main form:first-of-type button[type=submit] *{color:var(--l-bg)!important}',
    '.tcioe-top,.tcioe-gets,.tcioe-foot,.tcioe-hint{display:none}',
    on + ' .tcioe-top{display:flex;position:fixed;top:12px;right:14px;gap:10px;z-index:50}',
    '.tcioe-top button{width:40px;height:40px;border-radius:20px;border:1px solid var(--l-line);background:var(--l-bg);color:var(--l-ink);display:flex;align-items:center;justify-content:center;padding:0}',
    on + ' .tcioe-gets{display:flex;justify-content:center;gap:26px;margin:2px 0 26px}',
    '.tcioe-gets div{display:flex;flex-direction:column;align-items:center;gap:6px;font:600 11px sans-serif;color:var(--l-soft)}',
    '.tcioe-gets svg{width:44px;height:44px;padding:11px;border-radius:22px;border:1px solid var(--l-line);color:var(--l-ink)}',
    on + ' .tcioe-foot{display:block;text-align:center;font:12px/1.5 sans-serif;color:var(--l-soft);padding:4px 30px 28px;background:var(--l-bg)}',
    on + ' .tcioe-hint{display:block;font:12px/1.5 sans-serif;color:var(--l-soft);text-align:center;margin-top:10px}'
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

  var top = make('div', 'tcioe-top');
  [['About this app', '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7h.01"/>', function () { PortalApp.about(); }],
    ['Report a problem', '<path d="M8 8a4 4 0 0 1 8 0v7a4 4 0 0 1-8 0z"/><path d="M12 11v8M3 9l5 2M21 9l-5 2M3 15h5M16 15h5M4 21l5-3M20 21l-5-3"/>', function () { PortalApp.reportProblem(); }]
  ].forEach(function (entry) {
    var button = top.appendChild(make('button', '', icon(entry[1])));
    button.type = 'button';
    button.setAttribute('aria-label', entry[0]);
    button.onclick = entry[2];
  });
  var gets = make('div', 'tcioe-gets', [
    ['Routine', '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 10h18"/>'],
    ['Results', '<path d="M5 21V10M12 21V3M19 21v-7"/>'],
    ['Notices', '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a2 2 0 0 0 3.4 0"/>']
  ].map(function (entry) { return '<div>' + icon(entry[1]) + entry[0] + '</div>'; }).join(''));
  var foot = make('p', 'tcioe-foot', 'Unofficial student app. Your password goes only to the college portal.');
  var hint = make('p', 'tcioe-hint', "Passkeys don't work in this app yet. Use your password and code.");

  function set(node, text) {
    if (node && node.textContent !== text) node.textContent = text;
  }
  function place() {
    var here = location.pathname === '/login';
    document.documentElement.classList.toggle('tcioe-login', here);
    // Added only once the portal has finished starting, so it cannot be disturbed.
    if (!here || document.readyState !== 'complete') return;
    var title = document.querySelector('main h1');
    if (!title) return;
    set(title, 'TCIOE');
    var line = title.nextElementSibling;
    set(line, 'Your campus, in your pocket');
    if (top.parentNode !== document.body) document.body.appendChild(top);
    if (foot.parentNode !== document.body) document.body.appendChild(foot);
    if (line && line.parentNode.nextElementSibling !== gets) line.parentNode.parentNode.insertBefore(gets, line.parentNode.nextElementSibling);
    var passkey = [].slice.call(document.querySelectorAll('main button')).filter(function (b) { return /passkey/i.test(b.textContent); })[0];
    if (passkey && passkey.nextElementSibling !== hint) passkey.parentNode.insertBefore(hint, passkey.nextElementSibling);
    if (!passkey) hint.remove();
  }
  window.addEventListener('load', place);
  setInterval(place, 400);
  place();
})();
