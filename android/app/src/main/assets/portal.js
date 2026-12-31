// Added to every portal page by the app.
(function () {
  if (window.tcioeApp) return;
  window.tcioeApp = true;

  // The portal scrolls inside its own panels, which the web view cannot see. On each touch,
  // report whether everything under the finger is at the top; only then may a swipe refresh.
  document.addEventListener('touchstart', function (event) {
    var node = event.target;
    while (node && node.nodeType === 1 && node.scrollTop <= 0) {
      if (node.scrollWidth > node.clientWidth + 8 && /auto|scroll/.test(getComputedStyle(node).overflowX)) break;
      node = node.parentElement;
    }
    PortalApp.touched(!node || node.nodeType !== 1);
  }, { capture: true, passive: true });

  if (location.hostname !== 'portal.tcioe.edu.np') return;

  // Phone layout added by the app: a bottom bar, and a floating view of the portal's
  // notification panel, which the portal itself only shows on screens 1280px or wider.
  var style = document.createElement('style');
  style.textContent = [
    '.tcioe-bar{position:fixed;left:0;right:0;bottom:0;height:62px;z-index:32;display:none;border-top:1px solid rgba(128,128,128,.25)}',
    '.tcioe-bar button{flex:1;position:relative;border:0;background:none;color:#4b5563;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;font:600 11px sans-serif}',
    '.tcioe-bar button.on{color:#14161a}',
    'html.tcioe-dark .tcioe-bar button{color:#8b919c}',
    'html.tcioe-dark .tcioe-bar button.on{color:#fff}',
    // The portal's faintest text is hard to read on a phone, and its bug icon vanishes in dark mode.
    'html.tcioe-phone .text-ink-faint,html.tcioe-phone .eyebrow{color:#5f6673!important}',
    'html.tcioe-dark .text-ink-faint,html.tcioe-dark .eyebrow{color:#a6adba!important}',
    // Saved copies of pages run no scripts, so the app's buttons would be dead there.
    '@media (scripting: none){.tcioe-bar,.tcioe-bell,.tcioe-graphs,.bug-fab{display:none!important}}',
    // Tighter spacing on a phone, so a screen holds more. Sizes are in rem, so this scales them.
    'html.tcioe-phone{font-size:14px}',
    'html.tcioe-phone main>.flex-1{padding:14px 14px 20px!important}',
    'html.tcioe-phone main h1{font-size:22px!important;line-height:1.2}',
    'html.tcioe-phone main .mb-8{margin-bottom:14px}',
    'html.tcioe-phone main .mt-10,html.tcioe-phone main .mt-8{margin-top:18px}',
    // Home: four figures in a two by two grid, and shorter graphs.
    'html.tcioe-phone main .grid.border-y{grid-template-columns:1fr 1fr!important;gap:14px 10px;padding:14px 0}',
    'html.tcioe-phone main .grid.border-y>div{gap:9px}',
    'html.tcioe-phone main .grid.border-y .chip{width:36px!important;height:36px!important}',
    'html.tcioe-phone section.viz{padding:13px}',
    'html.tcioe-phone section.viz .relative>div.flex[style*="px"]{height:104px!important}',
    '.tcioe-bell{position:relative}',
    '.tcioe-bell+button{margin-left:-8px!important}',
    'html.tcioe-dark .tcioe-dot{background:#fff!important;color:#111!important}',
    '.tcioe-dot{position:absolute;top:1px;right:0;min-width:16px;height:16px;border-radius:8px;background:#e5484d;color:#fff;font:700 10px/16px sans-serif;text-align:center}',
    'html.tcioe-phone .tcioe-bar{display:flex}',
    'html.tcioe-phone .h-dvh{height:calc(100dvh - 62px)!important}',
    'html.tcioe-phone .bug-fab{margin-bottom:62px}',
    // Alerts float over the page as a card under the bell; a tap outside closes it.
    '.tcioe-scrim{position:fixed;inset:0;z-index:59;display:none;background:rgba(0,0,0,.35)}',
    'html.tcioe-notes .tcioe-scrim{display:block}',
    'html.tcioe-notes #portal-activity-rail{display:block!important;position:fixed!important;top:56px!important;right:10px!important;left:auto!important;bottom:auto!important;width:min(350px,calc(100vw - 20px))!important;height:66dvh!important;z-index:60;overflow:hidden!important;border:1px solid rgba(128,128,128,.3)!important;border-radius:18px;box-shadow:0 16px 48px rgba(0,0,0,.45)}',
    'html.tcioe-notes #portal-activity-rail>*{width:100%!important;max-width:100%!important;height:100%!important}',
    'html.tcioe-notes .bug-fab{display:none!important}',
    // Graphs on Home can be switched off.
    'html.tcioe-nographs section.viz{display:none!important}',
    // Dark mode is white and grey only. Red and green stay where they mean failed or passed.
    'html.tcioe-dark [data-theme="dark"],html[data-theme="dark"].tcioe-dark{--accent:#f3f4f6!important;--accent-hover:#fff!important;--accent-ink:#f3f4f6!important;--accent-soft:#9ca3af!important;--accent-wash:rgba(255,255,255,.08)!important;--accent-ring:rgba(255,255,255,.18)!important;--info:#d1d5db!important;--info-wash:rgba(255,255,255,.08)!important;--chip-blue:rgba(255,255,255,.08)!important;--chip-amber:rgba(255,255,255,.08)!important;--chip-mint:rgba(255,255,255,.08)!important;--chip-lilac:rgba(255,255,255,.08)!important;--chip-rose:rgba(255,255,255,.08)!important;--series-1:#e5e7eb!important;--series-2:#9ca3af!important;--series-3:#6b7280!important}',
    'html.tcioe-dark .bg-accent,html.tcioe-dark .bg-accent *{color:#111!important}',
    'html.tcioe-dark .chip{filter:grayscale(1) brightness(1.25)}',
    'html.tcioe-dark aside .text-danger{color:#e5e7eb!important}',
    // Smoothness: no live blur behind the header, and wide tables scroll on their own layer.
    'html.tcioe-phone .backdrop-blur-md{-webkit-backdrop-filter:none!important;backdrop-filter:none!important;background:var(--app)!important}',
    'html.tcioe-phone .overflow-x-auto{overscroll-behavior-x:contain;will-change:scroll-position;scroll-behavior:auto!important}',
    // Touch feedback and movement.
    'html{-webkit-tap-highlight-color:transparent}',
    'button,a{transition:transform .12s ease,opacity .12s ease}',
    'html.tcioe-phone button:active,html.tcioe-phone a:active{opacity:.7;transform:scale(.97)}',
    '.tcioe-bar button svg{transition:transform .2s cubic-bezier(.2,.8,.2,1)}',
    '.tcioe-bar button.on svg{transform:translateY(-1px) scale(1.12)}',
    '@keyframes tcioe-pop{from{opacity:0;transform:translateY(-8px) scale(.96)}to{opacity:1;transform:none}}',
    '@keyframes tcioe-fade{from{opacity:0}to{opacity:1}}',
    '@media (prefers-reduced-motion: no-preference){html.tcioe-notes #portal-activity-rail{transform-origin:top right;animation:tcioe-pop .2s cubic-bezier(.2,.8,.2,1)}html.tcioe-notes .tcioe-scrim{animation:tcioe-fade .2s ease}}',
    // The bug button follows the theme.
    '.bug-fab{background:#fff!important;color:#14161a!important;border:1px solid rgba(128,128,128,.35)!important}',
    'html.tcioe-dark .bug-fab{background:#1c1f26!important;color:#f3f4f6!important}'
  ].join('');
  // Kept outside <body>, so adding them early cannot disturb the portal while it starts.
  document.documentElement.appendChild(style);

  function icon(paths) {
    return '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + paths + '</svg>';
  }
  var scrim = document.createElement('div');
  scrim.className = 'tcioe-scrim';
  function closeNotes() {
    var wasOpen = document.documentElement.classList.contains('tcioe-notes');
    document.documentElement.classList.remove('tcioe-notes');
    return wasOpen;
  }
  // The back gesture closes whatever is open on top of the page before leaving it.
  window.tcioeBack = function () {
    if (closeNotes()) return true;
    var menu = document.querySelector('[aria-label="Close navigation"]');
    if (menu && menu.getBoundingClientRect().x >= 0) { menu.click(); return true; }
    if (document.querySelector('[role="dialog"]')) {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      return true;
    }
    return false;
  };

  // Follow the phone's light or dark setting. The portal's own switch still works, and is
  // only overridden the next time the phone's setting changes.
  function followPhoneTheme() {
    var want = PortalApp.systemDark() ? 'dark' : 'light';
    if (localStorage.getItem('tcioe.phoneTheme') === want) return;
    var change = document.querySelector('[aria-label="Switch to ' + want + ' mode"]');
    var already = document.querySelector('[aria-label="Switch to ' + (want === 'dark' ? 'light' : 'dark') + ' mode"]');
    if (!change && !already) return;
    localStorage.setItem('tcioe.phoneTheme', want);
    if (change) change.click();
  }

  // Keep a copy of a page for offline reading once it has finished loading.
  var shownPath = '', shownFor = 0, savedPath = '', savedAt = {};
  function keepCopy() {
    if (location.pathname !== shownPath) { shownPath = location.pathname; shownFor = 0; savedPath = ''; }
    var busy = document.querySelector('.animate-pulse') || document.documentElement.classList.contains('tcioe-notes');
    shownFor = busy ? 0 : shownFor + 1;
    if (shownFor === 4 && savedPath !== shownPath && !(Date.now() - savedAt[shownPath] < 600000)) {
      savedPath = shownPath;
      savedAt[shownPath] = Date.now();
      PortalApp.savePage(shownPath);
    }
  }
  scrim.onclick = closeNotes;

  function openNotes() {
    var rail = document.getElementById('portal-activity-rail');
    if (!rail) return;
    rail.style.background = pageColor;
    document.documentElement.classList.add('tcioe-notes');
  }
  // The side menu's own link changes page without reloading the whole portal.
  function go(path) {
    closeNotes();
    var link = document.querySelector('aside a[href="' + path + '"]');
    if (link) link.click(); else location.href = path;
  }

  var bar = document.createElement('nav');
  bar.className = 'tcioe-bar';
  var buttons = [
    ['Home', '/dashboard', '<path d="M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z"/>'],
    ['Routine', '/routine', '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 10h18M8 2v4M16 2v4"/>'],
    ['Classroom', '/classroom', '<path d="M2 9.5 12 5l10 4.5L12 14z"/><path d="M6 11.5V17c3 2.5 9 2.5 12 0v-5.5M22 9.5V15"/>'],
    ['Notices', null, '<path d="M5 3h10l4 4v14H5z"/><path d="M9 12h6M9 16h6"/>']
  ].map(function (item) {
    var button = document.createElement('button');
    button.innerHTML = icon(item[2]) + '<span>' + item[0] + '</span>';
    button.onclick = function () {
      if (item[1]) go(item[1]);
      else PortalApp.openNotices();
    };
    button.path = item[1];
    bar.appendChild(button);
    return button;
  });
  // Alerts sit in the portal's header, beside its light and dark switch.
  var bell = document.createElement('button');
  bell.type = 'button';
  bell.setAttribute('aria-label', 'Alerts');
  bell.innerHTML = icon('<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>');
  bell.onclick = openNotes;
  var dot = document.createElement('span');
  dot.className = 'tcioe-dot';
  bell.appendChild(dot);
  function placeBell(rail) {
    var theme = document.querySelector('[aria-label="Switch to dark mode"],[aria-label="Switch to light mode"]');
    if (!rail || !theme) { bell.remove(); return; }
    if (bell.nextSibling === theme) return;
    bell.className = theme.className + ' tcioe-bell';
    theme.parentNode.insertBefore(bell, theme);
  }

  // Following a notification leaves the panel, so the page it opens is not hidden behind it.
  document.addEventListener('click', function (event) {
    if (event.target.closest('#portal-activity-rail a')) setTimeout(closeNotes, 50);
  }, true);

  // The page colour as red, green, blue, whatever notation the portal's theme uses.
  var pageColor = '';
  var canvas = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  function readColor() {
    var page = document.querySelector('.bg-app') || document.body;
    if (!page) return;
    var color = getComputedStyle(page).backgroundColor;
    if (color === pageColor) return;
    canvas.clearRect(0, 0, 1, 1);
    canvas.fillStyle = color;
    canvas.fillRect(0, 0, 1, 1);
    var p = canvas.getImageData(0, 0, 1, 1).data;
    if (p[3] < 200) return;
    pageColor = color;
    bar.style.background = color;
    document.documentElement.classList.toggle('tcioe-dark', p[0] + p[1] + p[2] < 384);
    PortalApp.colors(p[0], p[1], p[2]);
  }

  // A switch for the app's fingerprint lock, in the side menu above "Log out".
  var lockSwitch = document.createElement('button');
  lockSwitch.type = 'button';
  lockSwitch.onclick = function () { PortalApp.toggleLock(); };
  function placeLockSwitch() {
    var logOut = [].slice.call(document.querySelectorAll('aside button, aside a')).filter(function (node) {
      return node !== lockSwitch && node.textContent.trim() === 'Log out';
    })[0];
    if (!logOut) return;
    var helpRow = [].slice.call(document.querySelectorAll('aside a')).filter(function (node) {
      return /^Help/.test(node.textContent.trim());
    })[0];
    if (aboutSwitch.nextSibling !== logOut) {
      aboutSwitch.className = (helpRow || logOut).className;
      logOut.parentNode.insertBefore(aboutSwitch, logOut);
    }
    if (!PortalApp.lockSupported()) return;
    if (lockSwitch.nextSibling !== aboutSwitch) {
      // Styled like the neutral rows, not like the red "Log out".
      lockSwitch.className = (helpRow || logOut).className;
      logOut.parentNode.insertBefore(lockSwitch, aboutSwitch);
    }
    var label = 'Fingerprint lock: ' + (PortalApp.lockOn() ? 'on' : 'off');
    if (lockSwitch.textContent !== label) {
      lockSwitch.innerHTML = icon('<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>') + '<span>' + label + '</span>';
    }
  }

  var aboutSwitch = document.createElement('button');
  aboutSwitch.type = 'button';
  aboutSwitch.innerHTML = icon('<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7h.01"/>') + '<span>About this app</span>';
  aboutSwitch.onclick = function () { PortalApp.about(); };

  var graphs = document.createElement('button');
  graphs.type = 'button';
  function graphsOff() { return localStorage.getItem('tcioe.graphs') === 'off'; }
  graphs.onclick = function () {
    localStorage.setItem('tcioe.graphs', graphsOff() ? 'on' : 'off');
    placeGraphsSwitch();
  };
  function placeGraphsSwitch() {
    var home = location.pathname === '/dashboard';
    document.documentElement.classList.toggle('tcioe-nographs', home && graphsOff());
    var all = home && [].slice.call(document.querySelectorAll('main a, main button')).filter(function (node) {
      return node.textContent.trim() === 'All results';
    })[0];
    if (!all) { graphs.remove(); return; }
    if (graphs.nextSibling !== all) {
      graphs.className = all.className + ' tcioe-graphs';
      all.parentNode.insertBefore(graphs, all);
    }
    var label = graphsOff() ? 'Show graphs' : 'Hide graphs';
    if (graphs.textContent !== label) graphs.textContent = label;
  }

  // The portal's bug button reports to the college site. In this app it opens the project's
  // GitHub issues instead.
  document.addEventListener('click', function (event) {
    if (!event.target.closest('.bug-fab')) return;
    event.preventDefault();
    event.stopPropagation();
    PortalApp.reportProblem();
  }, true);

  function viewButton(name) {
    return [].slice.call(document.querySelectorAll('main button[aria-pressed]')).filter(function (node) {
      return node.textContent.trim() === name;
    })[0];
  }
  var listedOn = null;
  function preferList() {
    if (location.pathname !== '/routine') { listedOn = null; return; }
    var list = viewButton('List');
    if (!list || listedOn === list || localStorage.getItem('tcioe.routineView') === 'Table') return;
    listedOn = list;
    if (list.getAttribute('aria-pressed') !== 'true') list.click();
  }
  document.addEventListener('click', function (event) {
    var button = event.isTrusted && event.target.closest('main button[aria-pressed]');
    var name = button && button.textContent.trim();
    if (name === 'Table' || name === 'List') localStorage.setItem('tcioe.routineView', name);
  }, true);

  // Controls added inside the portal's own layout wait until the portal has finished starting.
  function place() {
    if (document.readyState !== 'complete') return;
    placeBell(document.getElementById('portal-activity-rail'));
    placeLockSwitch();
    placeGraphsSwitch();
    preferList();
  }

  // The portal swaps pages without reloading, so keep checking what belongs on screen.
  function update() {
    var rail = document.getElementById('portal-activity-rail');
    var menu = document.querySelector('[aria-label="Open navigation"]');
    document.documentElement.classList.toggle('tcioe-phone', !!(menu && menu.offsetParent));
    if (!rail) closeNotes();
    var unread = rail && /(\d+) new/.exec(rail.textContent);
    dot.style.display = unread ? '' : 'none';
    if (unread) dot.textContent = unread[1];
    buttons.forEach(function (button) {
      button.classList.toggle('on', button.path === location.pathname);
    });
    readColor();
    if (document.readyState === 'complete') followPhoneTheme();
    place();
    if (location.pathname.indexOf('/login') === 0) PortalApp.signedOut();
  }
  document.documentElement.appendChild(bar);
  document.documentElement.appendChild(scrim);

  // Put the app's controls in as soon as the portal draws its own, not on the next timer tick.
  var queued = false;
  new MutationObserver(function () {
    if (queued) return;
    queued = true;
    requestAnimationFrame(function () { queued = false; place(); });
  }).observe(document.documentElement, { childList: true, subtree: true });

  // The portal changes page without reloading: react at once and ease the new page in.
  function arrived() {
    update();
    var main = document.querySelector('main');
    if (main && main.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      main.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }],
        { duration: 220, easing: 'cubic-bezier(.2,.8,.2,1)' });
    }
  }
  var lastPath = location.pathname;
  function moved() {
    if (location.pathname === lastPath) return;
    lastPath = location.pathname;
    requestAnimationFrame(arrived);
  }
  ['pushState', 'replaceState'].forEach(function (name) {
    var original = history[name];
    history[name] = function () {
      var result = original.apply(this, arguments);
      setTimeout(moved, 0);
      return result;
    };
  });
  window.addEventListener('popstate', function () { setTimeout(moved, 0); });

  window.addEventListener('load', function () {
    update();
    // Fetch the bottom bar's pages ahead of time, so switching to them is quick.
    var router = window.next && window.next.router;
    if (router && router.prefetch && location.pathname.indexOf('/login') !== 0) {
      buttons.forEach(function (button) { if (button.path) router.prefetch(button.path); });
    }
  });

  update();
  setInterval(function () { update(); if (document.querySelector('[aria-label="Open navigation"]')) keepCopy(); }, 700);
})();
