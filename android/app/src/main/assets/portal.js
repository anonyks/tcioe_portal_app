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
    '@media (scripting: none){.tcioe-bar,.tcioe-actions,.tcioe-edit,.tcioe-sheet,.bug-fab{display:none!important}}',
    // Tighter spacing on a phone, so a screen holds more. Sizes are in rem, so this scales them.
    'html.tcioe-phone{font-size:14px}',
    // The app lock's switch: grey when off, green when on.
    '.tcioe-toggle{flex:none;margin-left:auto;width:30px;height:17px;border-radius:9px;background:rgba(128,128,128,.4);position:relative;transition:background .2s}',
    '.tcioe-toggle::after{content:"";position:absolute;top:2px;left:2px;width:13px;height:13px;border-radius:7px;background:#fff;transition:left .2s}',
    '[aria-checked="true"]>.tcioe-toggle{background:#16a34a}',
    '[aria-checked="true"]>.tcioe-toggle::after{left:15px}',
    'html.tcioe-phone main>.flex-1{padding:14px 14px 20px!important}',
    'html.tcioe-phone main h1{font-size:22px!important;line-height:1.2}',
    'html.tcioe-phone main .mb-8{margin-bottom:14px}',
    'html.tcioe-phone main .mt-10,html.tcioe-phone main .mt-8{margin-top:18px}',
    // Home: four figures in a two by two grid, and shorter graphs.
    'html.tcioe-phone main .grid.border-y{grid-template-columns:1fr 1fr!important;gap:14px 10px;padding:14px 0}',
    'html.tcioe-phone main .grid.border-y>div{gap:9px}',
    'html.tcioe-phone main .grid.border-y .chip{width:36px!important;height:36px!important}',
    'html.tcioe-phone section.viz{padding:13px}',
    // The portal fades graphs and cards in from blank, so each time a page arrived they vanished
    // and drew again over the copy already on screen.
    'html.tcioe-phone .stagger>*,html.tcioe-phone section.viz{animation:none!important;opacity:1!important}',
    'html.tcioe-phone section.viz .relative>div.flex[style*="px"]{height:104px!important}',
    '.tcioe-bell{position:relative}',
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
    // Parts of Home switched off with the pencil.
    '[data-tcioe-off]{display:none!important}',
    '.tcioe-sheet{position:fixed;inset:0;z-index:70;display:none;flex-direction:column;justify-content:flex-end;background:rgba(0,0,0,.5);font:14px sans-serif}',
    'html.tcioe-editing .tcioe-sheet{display:flex}',
    'html.tcioe-editing .bug-fab{display:none!important}',
    '.tcioe-sheet>div{max-height:82dvh;overflow:auto;background:#fff;color:#14161a;border-radius:22px 22px 0 0;padding:6px 18px 16px}',
    'html.tcioe-dark .tcioe-sheet>div{background:#141518;color:#f3f4f6;border-top:1px solid rgba(255,255,255,.14)}',
    '.tcioe-sheet header{display:flex;align-items:center;justify-content:space-between;height:52px;font-weight:700;font-size:17px}',
    '.tcioe-sheet header button{width:36px;height:36px;border-radius:18px;border:1px solid rgba(128,128,128,.35);background:none;color:inherit;display:flex;align-items:center;justify-content:center;padding:0}',
    '.tcioe-sheet h4{margin:10px 0 2px;font-size:11px;letter-spacing:.09em;text-transform:uppercase;opacity:.55}',
    '.tcioe-sheet label{display:flex;align-items:center;justify-content:space-between;height:46px;border-bottom:1px solid rgba(128,128,128,.18)}',
    '.tcioe-sheet input{appearance:none;width:42px;height:24px;border-radius:12px;background:rgba(128,128,128,.4);position:relative;margin:0;transition:background .18s}',
    '.tcioe-sheet input::after{content:"";position:absolute;top:3px;left:3px;width:18px;height:18px;border-radius:9px;background:#fff;transition:transform .18s}',
    '.tcioe-sheet input[type=text]{width:100%;height:40px;box-sizing:border-box;margin:6px 0 2px;padding:0 12px;border-radius:12px;border:1px solid rgba(128,128,128,.35);background:transparent;color:inherit;font:inherit}',
    '.tcioe-sheet input:checked{background:#14161a}',
    '.tcioe-sheet input:checked::after{transform:translateX(18px)}',
    'html.tcioe-dark .tcioe-sheet input:checked{background:#f3f4f6}',
    'html.tcioe-dark .tcioe-sheet input:checked::after{background:#141518}',
    '@keyframes tcioe-rise{from{transform:translateY(30%);opacity:0}to{transform:none;opacity:1}}',
    '@media (prefers-reduced-motion: no-preference){.tcioe-sheet>div{animation:tcioe-rise .24s cubic-bezier(.2,.8,.2,1)}}',
    // The date under the greeting: a large day number with the weekday and month beside it.
    '.tcioe-date{display:inline-flex;align-items:center;gap:7px}',
    '.tcioe-date b{font-size:28px;line-height:1;font-weight:800;letter-spacing:-.02em}',
    '.tcioe-date span{display:flex;flex-direction:column;font-size:10px;line-height:1.3;font-weight:700;letter-spacing:.1em;text-transform:uppercase}',
    '.tcioe-date small{font:inherit;opacity:.5}',
    // Today in the routine: framed and labelled in the list, a marked row in the table.
    'main section[data-tcioe-today]{border:2px solid #14161a!important;scroll-margin-top:70px}',
    'html.tcioe-dark main section[data-tcioe-today]{border-color:#fff!important}',
    'main section[data-tcioe-today] h2::after{content:"Today";margin-left:10px;padding:2px 9px;border-radius:9px;font-size:11px;font-weight:700;vertical-align:1px;background:#14161a;color:#fff}',
    'html.tcioe-dark main section[data-tcioe-today] h2::after{background:#fff;color:#111}',
    'main tr[data-tcioe-today]>td{background:rgba(20,22,26,.09)!important;border-top:2px solid #14161a!important;border-bottom:2px solid #14161a!important}',
    'main tr[data-tcioe-today]>td:first-child{background:#14161a!important;color:#fff!important;font-weight:700}',
    'html.tcioe-dark main tr[data-tcioe-today]>td{background:rgba(255,255,255,.11)!important;border-top-color:#fff!important;border-bottom-color:#fff!important}',
    'html.tcioe-dark main tr[data-tcioe-today]>td:first-child{background:#fff!important;color:#111!important}',
    // Dark mode is white and grey only. Red and green stay where they mean failed or passed.
    'html.tcioe-dark[data-theme="dark"],html.tcioe-dark [data-theme="dark"],html.tcioe-dark [data-theme="dark"] .viz,html.tcioe-dark[data-theme="dark"] .viz{--accent:#f3f4f6!important;--accent-hover:#fff!important;--accent-ink:#f3f4f6!important;--accent-soft:#9ca3af!important;--accent-wash:rgba(255,255,255,.08)!important;--accent-ring:rgba(255,255,255,.18)!important;--info:#d1d5db!important;--info-wash:rgba(255,255,255,.08)!important;--chip-blue:rgba(255,255,255,.08)!important;--chip-amber:rgba(255,255,255,.08)!important;--chip-mint:rgba(255,255,255,.08)!important;--chip-lilac:rgba(255,255,255,.08)!important;--chip-rose:rgba(255,255,255,.08)!important;--series-1:#e5e7eb!important;--series-2:#9ca3af!important;--series-3:#6b7280!important}',
    'html.tcioe-dark .bg-accent,html.tcioe-dark .bg-accent *,html.tcioe-dark .btn-primary,html.tcioe-dark .btn-primary *{color:#111!important}',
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
    '.tcioe-alerts{position:fixed;top:56px;right:10px;width:min(350px,calc(100vw - 20px));max-height:70vh;overflow:auto;z-index:2147483000;padding:10px;border:1px solid rgba(128,128,128,.3);border-radius:18px}',
    // Bug and mode buttons change places.
    'html.tcioe-swap .bug-fab,html.tcioe-swap [aria-label="Switch to dark mode"]:not(.tcioe-mode),html.tcioe-swap [aria-label="Switch to light mode"]:not(.tcioe-mode){display:none!important}',
    '.tcioe-actions{position:fixed;top:12px;right:10px;z-index:30;display:flex;gap:2px}',
    '.tcioe-actions button{width:36px;height:36px;display:flex;align-items:center;justify-content:center;padding:0;border:0;border-radius:18px;background:none;color:#6b7280}',
    'html.tcioe-dark .tcioe-actions button{color:#9ca3af}',
    '.tcioe-actions svg{width:20px;height:20px}',
    '.tcioe-mode{position:fixed;right:20px;bottom:20px;z-index:60;width:48px;height:48px;border-radius:24px;display:flex;align-items:center;justify-content:center;padding:0;background:#fff;color:#14161a;border:1px solid rgba(128,128,128,.35)}',
    'html.tcioe-phone .tcioe-mode{margin-bottom:62px}',
    'html.tcioe-dark .tcioe-mode{background:#1c1f26;color:#f3f4f6}',
    '.tcioe-mode svg{width:20px;height:20px}',
    'html.tcioe-notes .tcioe-mode,html.tcioe-editing .tcioe-mode,html.tcioe-front .tcioe-mode{display:none!important}',
    '@media (scripting: none){.tcioe-mode{display:none!important}}',
    'h1[data-tcioe-hello]{position:relative;visibility:hidden}',
    'h1[data-tcioe-hello]::after{content:attr(data-tcioe-hello);visibility:visible;position:absolute;left:0;right:0;top:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.tcioe-actions button,.tcioe-mode,[aria-label="Reminder"]{transition:color .2s,border-color .2s,background-color .2s,transform .15s}',
    // No scrollbar taking its own strip: a long page and a short one are then the same width, so
    // nothing stretches on the way from one to the other.
    'html.tcioe-phone main,html.tcioe-phone .tcioe-copy{scrollbar-width:none!important}',
    'html.tcioe-phone main::-webkit-scrollbar,html.tcioe-phone .tcioe-copy::-webkit-scrollbar{display:none}',
    // The reminder clock: unlit when off, lit green when on.
    '[aria-label="Reminder"][aria-pressed]{cursor:pointer;border:2.5px solid rgba(128,128,128,.22)!important;background:transparent!important;color:rgba(128,128,128,.6)!important}',
    '[aria-label="Reminder"][aria-pressed="true"]{border-color:#16a34a!important;color:#22c55e!important;background:rgba(22,163,74,.2)!important;filter:none!important}',
    // The bug button follows the theme.
    '.bug-fab{background:#fff!important;color:#14161a!important;border:1px solid rgba(128,128,128,.35)!important}',
    'html.tcioe-dark .bug-fab{background:#1c1f26!important;color:#f3f4f6!important}'
  ].join('');
  // Kept outside <body>, so adding them early cannot disturb the portal while it starts.
  document.documentElement.appendChild(style);

  // One way to move things, shared with the to-do list. Only opacity and position change, so
  // it stays smooth, and nothing moves when the phone asks for reduced motion.
  var still = matchMedia('(prefers-reduced-motion: reduce)');
  window.tcioeMove = function (node, frames, ms, done) {
    if (!node || !node.animate || still.matches) { if (done) done(); return null; }
    var run = node.animate(frames, { duration: ms, easing: 'cubic-bezier(.2,.8,.2,1)', fill: done ? 'forwards' : 'none' });
    if (done) run.onfinish = function () { done(); run.cancel(); };
    return run;
  };
  var SINK = [{ transform: 'none' }, { transform: 'translateY(100%)' }];
  var FADE = [{ opacity: 1 }, { opacity: 0 }];
  var SHRINK = [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-8px) scale(.96)' }];

  function live(selector) {
    return [].filter.call(document.querySelectorAll(selector), function (node) { return !node.closest('.tcioe-copy'); });
  }

  function icon(paths) {
    return '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + paths + '</svg>';
  }
  var scrim = document.createElement('div');
  scrim.className = 'tcioe-scrim';
  // The alerts as last seen, shown while the portal has not sent the live ones.
  var ALERTS = 'tcioe.copy:alerts';
  var savedAlerts = document.createElement('aside');
  savedAlerts.className = 'tcioe-alerts';
  var keptAlerts = '';
  function keepAlerts(rail) {
    var list = rail && rail.querySelector('.scroll-slim');
    if (!list || !list.querySelector('li')) return;
    var count = /(\d+) new/.exec(rail.textContent);
    var copy = JSON.stringify({ html: list.innerHTML, count: count ? count[1] : '' });
    if (copy === keptAlerts) return;
    keptAlerts = copy;
    try { localStorage.setItem(ALERTS, copy); } catch (full) {}
  }
  function lastAlerts() {
    try { return JSON.parse(localStorage.getItem(ALERTS)); } catch (bad) { return null; }
  }
  var closing = [];
  function stopClosing() {
    closing.forEach(function (run) { run.cancel(); });
    closing = [];
  }
  function closeNotes() {
    var wasOpen = document.documentElement.classList.contains('tcioe-notes');
    if (wasOpen && !closing.length) {
      var panel = savedAlerts.isConnected ? savedAlerts : document.getElementById('portal-activity-rail');
      var end = function () {
        savedAlerts.remove();
        document.documentElement.classList.remove('tcioe-notes');
        closing = [];
      };
      closing = [window.tcioeMove(scrim, FADE, 160), window.tcioeMove(panel, SHRINK, 160, end)].filter(Boolean);
    }
    return wasOpen;
  }
  // The back gesture closes whatever is open on top of the page before leaving it.
  window.tcioeBack = function () {
    if (window.tcioeTodoBack && window.tcioeTodoBack()) return true;
    if (closeSheet() || closeNotes()) return true;
    var menu = document.querySelector('[aria-label="Close navigation"]');
    if (menu && menu.getBoundingClientRect().x >= 0) { menu.click(); return true; }
    if (document.querySelector('[role="dialog"]')) {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      return true;
    }
    return false;
  };

  // Keep a copy of a page for offline reading once it has finished loading.
  var shownPath = '', shownFor = 0, savedPath = '', savedAt = {};
  function keepCopy() {
    if (location.pathname !== shownPath) { shownPath = location.pathname; shownFor = 0; savedPath = ''; }
    var busy = document.querySelector('.skeleton, .animate-pulse, .tcioe-copy') || document.documentElement.classList.contains('tcioe-notes');
    shownFor = busy ? 0 : shownFor + 1;
    if (shownFor === 4 && savedPath !== shownPath && !(Date.now() - savedAt[shownPath] < 600000)) {
      savedPath = shownPath;
      savedAt[shownPath] = Date.now();
      PortalApp.savePage(shownPath);
    }
  }
  scrim.onclick = closeNotes;

  function openNotes() {
    stopClosing();
    var rail = document.getElementById('portal-activity-rail');
    if (!rail || !rail.querySelector('li')) {
      var last = lastAlerts();
      if (last) {
        savedAlerts.innerHTML = last.html;
        savedAlerts.style.background = pageColor;
        document.body.appendChild(savedAlerts);
        document.documentElement.classList.add('tcioe-notes');
        return;
      }
    }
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
  var top = document.createElement('div');
  top.className = 'tcioe-actions';
  var report = document.createElement('button');
  report.type = 'button';
  report.setAttribute('aria-label', 'Report a bug');
  report.innerHTML = icon('<path d="m8 2 1.9 1.9M14.1 3.9 16 2M9 7.1v-1a3 3 0 1 1 6 0v1M12 20c-3.3 0-6-2.7-6-6v-3a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v3c0 3.3-2.7 6-6 6M12 20v-9M6.5 9C4.6 8.8 3 7.1 3 5M6 13H2M3 21c0-2.1 1.7-3.9 3.8-4M21 5c0 2.1-1.6 3.8-3.5 4M22 13h-4M17.2 17c2.1.1 3.8 1.9 3.8 4"/>');
  report.onclick = function () { PortalApp.reportProblem(); };
  bell.className = 'tcioe-bell';
  top.appendChild(bell);
  top.appendChild(report);
  var mode = document.createElement('button');
  mode.type = 'button';
  mode.className = 'tcioe-mode';
  function modeSwitch() { return document.querySelector('[aria-label="Switch to dark mode"]:not(.tcioe-mode),[aria-label="Switch to light mode"]:not(.tcioe-mode)'); }
  mode.onclick = function () {
    var theme = modeSwitch();
    if (!theme) return;
    if (!document.startViewTransition || still.matches) return theme.click();
    document.startViewTransition(function () {
      theme.click();
      return new Promise(function (done) { setTimeout(done, 90); });
    });
  };
  function placeButtons() {
    var path = location.pathname;
    var theme = modeSwitch();
    var inside = !!document.body && path !== '/' && path.indexOf('/login') !== 0 && path !== '/forgot-password' &&
      !!document.querySelector('[aria-label="Open navigation"]');
    document.documentElement.classList.toggle('tcioe-swap', inside);
    if (!inside) { top.remove(); mode.remove(); return; }
    if (!top.isConnected) document.body.appendChild(top);
    var label = theme ? theme.getAttribute('aria-label') : 'Light or dark';
    if (mode.getAttribute('aria-label') !== label) {
      mode.setAttribute('aria-label', label);
      mode.innerHTML = theme ? theme.innerHTML : icon('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>');
    }
    if (!mode.isConnected) document.body.appendChild(mode);
  }

  // The name in the greeting can be changed, on this phone only; the portal is not told.
  var NAME = 'tcioe.copy:name';
  // Drawn over the portal's own greeting rather than written into it, so whatever the portal
  // redraws while loading cannot put the old name back.
  function greeting() {
    var title = live('main h1')[0];
    var parts = title && /^(Good \w+, )(.*)$/.exec(title.textContent);
    return parts ? { title: title, hello: parts[1], portal: parts[2] } : null;
  }
  // Every greeting on screen, the saved copy of Home too, takes the name kept on the phone
  // before it is first painted.
  function applyName() {
    var name = localStorage.getItem(NAME);
    [].forEach.call(document.querySelectorAll('main h1'), function (title) {
      var parts = /^(Good \w+, )/.exec(title.textContent);
      var value = name && parts ? parts[1] + name : null;
      if (title.getAttribute('data-tcioe-hello') === value) return;
      if (value) title.setAttribute('data-tcioe-hello', value);
      else title.removeAttribute('data-tcioe-hello');
    });
  }
  new MutationObserver(applyName).observe(document.documentElement, { childList: true, subtree: true, characterData: true });

  // The clock on "Up next" turns the 10 minute reminder on and off.
  function upNextClock() {
    var title = heading('main section h2', 'Up next');
    return title && title.closest('section').querySelector('.panel .chip');
  }
  function markClock() {
    var clock = upNextClock();
    if (!clock || !ready(clock)) return;
    var state = String(PortalApp.reminderOn());
    if (clock.getAttribute('aria-pressed') === state) return;
    clock.setAttribute('role', 'button');
    clock.setAttribute('aria-label', 'Reminder');
    clock.setAttribute('aria-pressed', state);
  }
  document.addEventListener('click', function (event) {
    var clock = upNextClock();
    if (!clock || !clock.contains(event.target)) return;
    PortalApp.toggleReminders();
    setTimeout(markClock, applyName, 100);
    setTimeout(markClock, 600);
  });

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
    PortalApp.colors(p[0], p[1], p[2]);
  }

  window.tcioeRecolor = readColor;

  // A switch for the app lock, in the side menu above "Log out".
  var lockSwitch = document.createElement('button');
  lockSwitch.type = 'button';
  lockSwitch.onclick = function () { PortalApp.toggleLock(); };
  // Reminders 10 minutes before class are set from the routine as this page lists it.
  var remindSwitch = document.createElement('button');
  remindSwitch.type = 'button';
  remindSwitch.onclick = function () { PortalApp.toggleReminders(); };
  function placeRemindSwitch(before) {
    if (remindSwitch.nextSibling !== before) {
      remindSwitch.className = before.className;
      before.parentNode.insertBefore(remindSwitch, before);
    }
    var state = String(PortalApp.reminderOn());
    if (remindSwitch.getAttribute('aria-checked') !== state) {
      remindSwitch.setAttribute('role', 'switch');
      remindSwitch.setAttribute('aria-checked', state);
      remindSwitch.innerHTML = icon('<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a2 2 0 0 0 3.4 0"/>') + '<span>Reminder</span><i class="tcioe-toggle"></i>';
    }
  }
  var sentRoutine = '';
  function readRoutine() {
    if (location.pathname !== '/routine' || document.querySelector('.tcioe-copy')) return;
    var classes = [];
    [].forEach.call(live('main section'), function (section) {
      var day = section.querySelector('h2');
      [].forEach.call(section.querySelectorAll('li'), function (row) {
        var times = row.querySelectorAll(':scope > div:first-child > p');
        var about = row.querySelectorAll(':scope > div:nth-child(2) > p');
        if (!day || !times.length || !about.length || !/^\d{1,2}:\d\d$/.test(times[0].textContent.trim())) return;
        var name = about[0].childNodes[0] ? about[0].childNodes[0].textContent.trim() : '';
        if (!name) return;
        if (about[0].querySelector('span')) name += ' (Lab)';
        classes.push({ day: day.textContent.trim(), start: times[0].textContent.trim(), title: name,
          room: about[1] ? about[1].textContent.split(' \u00b7 ')[0].trim() : '' });
      });
    });
    var json = JSON.stringify(classes);
    if (!classes.length || json === sentRoutine) return;
    sentRoutine = json;
    PortalApp.routine(json);
  }

  function placeLockSwitch() {
    var logOut = [].slice.call(document.querySelectorAll('aside button, aside a')).filter(function (node) {
      return node !== lockSwitch && node.textContent.trim() === 'Log out';
    })[0];
    if (!ready(logOut)) return;
    var helpRow = [].slice.call(document.querySelectorAll('aside a')).filter(function (node) {
      return /^Help/.test(node.textContent.trim());
    })[0];
    if (aboutSwitch.nextSibling !== logOut) {
      aboutSwitch.className = (helpRow || logOut).className;
      logOut.parentNode.insertBefore(aboutSwitch, logOut);
    }
    if (!PortalApp.lockSupported()) { placeRemindSwitch(aboutSwitch); return; }
    if (lockSwitch.nextSibling !== aboutSwitch) {
      // Styled like the neutral rows, not like the red "Log out".
      lockSwitch.className = (helpRow || logOut).className;
      logOut.parentNode.insertBefore(lockSwitch, aboutSwitch);
    }
    placeRemindSwitch(lockSwitch);
    var state = String(PortalApp.lockOn());
    if (lockSwitch.getAttribute('aria-checked') !== state) {
      lockSwitch.setAttribute('role', 'switch');
      lockSwitch.setAttribute('aria-checked', state);
      lockSwitch.innerHTML = icon('<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>') + '<span>App lock</span><i class="tcioe-toggle"></i>';
    }
  }

  document.addEventListener('click', function (event) {
    var button = event.target.closest('aside button, aside a');
    if (button && button.textContent.trim() === 'Log out') PortalApp.logOut();
  }, true);

  var aboutSwitch = document.createElement('button');
  aboutSwitch.type = 'button';
  aboutSwitch.innerHTML = icon('<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7h.01"/>') + '<span>About this app</span>';
  aboutSwitch.onclick = function () { PortalApp.about(); };

  // The portal's bug button reports to the college site. In this app it opens the project's
  // GitHub issues instead.
  document.addEventListener('click', function (event) {
    if (!event.target.closest('.bug-fab')) return;
    event.preventDefault();
    event.stopPropagation();
    PortalApp.reportProblem();
  }, true);

  function viewButton(name) {
    return [].slice.call(live('main button[aria-pressed]')).filter(function (node) {
      return node.textContent.trim() === name;
    })[0];
  }
  var listedOn = null;
  function preferList() {
    if (location.pathname !== '/routine') { listedOn = null; return; }
    var list = viewButton('List');
    if (!ready(list) || listedOn === list || localStorage.getItem('tcioe.routineView') === 'Table') return;
    listedOn = list;
    if (list.getAttribute('aria-pressed') !== 'true') list.click();
  }
  document.addEventListener('click', function (event) {
    var button = event.isTrusted && event.target.closest('main button[aria-pressed]');
    var name = button && button.textContent.trim();
    if (name === 'Table' || name === 'List') localStorage.setItem('tcioe.routineView', name);
  }, true);

  // The pencil under the greeting chooses which parts of Home are shown.
  var parts = [
    ['projects', 'Department projects', 'Shortcuts'],
    ['shortcut', 'Routine button', 'Shortcuts'],
    ['classes', 'Classes today', 'Summary'],
    ['gpa', 'Latest GPA', 'Summary'],
    ['wifi', 'WiFi this month', 'Summary'],
    ['loans', 'Library loans', 'Summary'],
    ['upnext', 'Up next', 'Schedule'],
    ['todo', 'To-do', 'Schedule'],
    ['g-gpa', 'GPA by semester', 'Graphs'],
    ['g-grades', 'Grade distribution', 'Graphs'],
    ['g-load', 'Weekly class load', 'Graphs'],
    ['g-wifi', 'WiFi this month', 'Graphs']
  ];
  function hiddenParts() {
    var saved = localStorage.getItem('tcioe.hidden');
    if (saved !== null) return saved.split(',').filter(Boolean);
    // Carries over the earlier "Hide graphs" choice.
    return localStorage.getItem('tcioe.graphs') === 'off' ? ['g-gpa', 'g-grades', 'g-load', 'g-wifi'] : [];
  }
  function show(node, visible) {
    if (node) node.toggleAttribute('data-tcioe-off', !visible);
  }
  function heading(selector, text) {
    return [].slice.call(live(selector)).filter(function (node) {
      return node.textContent.trim() === text;
    })[0];
  }
  // The buttons under the greeting: Department projects, then the round routine button.
  function shortcuts() {
    var projects = [].slice.call(live('main header a, main header button')).filter(function (node) {
      return node.textContent.trim() === 'Department projects';
    })[0];
    var routine = projects && projects.nextElementSibling;
    return { projects: projects, routine: routine === pencil ? null : routine };
  }
  function applyParts() {
    if (location.pathname !== '/dashboard') return;
    // "Live from campus systems" is title enough for the graphs.
    var numbers = heading('main section h2', 'Your term in numbers');
    if (numbers) {
      show(numbers, false);
      if (numbers.nextElementSibling && !numbers.nextElementSibling.textContent) show(numbers.nextElementSibling, false);
    }
    var buttons = shortcuts();
    var hidden = hiddenParts();
    var grid = live('main .grid.border-y')[0];
    var graphSection = null, anyStat = false, anyGraph = false;
    parts.forEach(function (part) {
      var visible = hidden.indexOf(part[0]) < 0, node = null, title;
      if (part[2] === 'Summary' && grid) {
        node = [].slice.call(grid.children).filter(function (child) {
          var label = child.querySelector('p');
          return label && label.textContent.trim() === part[1];
        })[0];
        anyStat = anyStat || visible;
      } else if (part[2] === 'Shortcuts') {
        node = part[0] === 'projects' ? buttons.projects : buttons.routine;
      } else if (part[0] === 'todo') {
        node = live('main .tcioe-todo')[0];
      } else if (part[0] === 'upnext') {
        title = heading('main section h2', part[1]);
        node = title && title.closest('section');
      } else if (part[2] === 'Graphs') {
        title = heading('main section.viz h3', part[1]);
        node = title && title.closest('section.viz');
        if (node) graphSection = node.parentElement.closest('section');
        anyGraph = anyGraph || visible;
      }
      show(node, visible);
    });
    show(grid, anyStat);
    show(graphSection, anyGraph);
  }

  var sheet = document.createElement('div');
  sheet.className = 'tcioe-sheet';
  var sinking = [];
  function closeSheet() {
    var wasOpen = document.documentElement.classList.contains('tcioe-editing');
    if (wasOpen && !sinking.length) {
      var end = function () { document.documentElement.classList.remove('tcioe-editing'); sinking = []; };
      sinking = [window.tcioeMove(sheet, FADE, 190), window.tcioeMove(sheet.firstChild, SINK, 190, end)].filter(Boolean);
    }
    return wasOpen;
  }
  function openSheet() {
    sinking.forEach(function (run) { run.cancel(); });
    sinking = [];
    var hidden = hiddenParts(), group = '';
    sheet.innerHTML = '<div><header><span>Edit Home</span><button type="button" aria-label="Close">' + icon('<path d="M18 6 6 18M6 6l12 12"/>') + '</button></header></div>';
    var body = sheet.firstChild;
    body.querySelector('button').onclick = closeSheet;
    var found = greeting();
    if (found) {
      body.appendChild(document.createElement('h4')).textContent = 'Name';
      var name = body.appendChild(document.createElement('input'));
      name.type = 'text';
      name.maxLength = 24;
      name.setAttribute('aria-label', 'Name shown in the greeting');
      name.placeholder = found.portal;
      name.value = localStorage.getItem(NAME) || '';
      name.oninput = function () {
        var value = name.value.trim();
        if (value) localStorage.setItem(NAME, value);
        else localStorage.removeItem(NAME);
        applyName();
      };
    }
    parts.forEach(function (part) {
      if (part[2] !== group) {
        group = part[2];
        body.appendChild(document.createElement('h4')).textContent = group;
      }
      var row = body.appendChild(document.createElement('label'));
      row.appendChild(document.createElement('span')).textContent = part[1];
      var box = row.appendChild(document.createElement('input'));
      box.type = 'checkbox';
      box.checked = hidden.indexOf(part[0]) < 0;
      box.onchange = function () {
        var next = hiddenParts().filter(function (key) { return key !== part[0]; });
        if (!box.checked) next.push(part[0]);
        localStorage.setItem('tcioe.hidden', next.join(','));
        applyParts();
      };
    });
    document.documentElement.classList.add('tcioe-editing');
  }
  sheet.onclick = function (event) { if (event.target === sheet) closeSheet(); };

  var pencil = document.createElement('button');
  pencil.type = 'button';
  pencil.setAttribute('aria-label', 'Edit Home');
  pencil.innerHTML = icon('<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>');
  pencil.onclick = openSheet;
  var date = document.createElement('div');
  date.className = 'tcioe-date text-ink';
  function placeDate(row) {
    var original = row.projects.parentNode.firstElementChild;
    if (original === date) original = date.nextElementSibling;
    if (!original || !/^\d{1,2} \w+ \d{4}$/.test(original.textContent.trim())) return;
    var now = new Date();
    var html = '<b>' + now.getDate() + '</b><span>' + now.toLocaleDateString('en-GB', { weekday: 'short' }) +
      '<small>' + now.toLocaleDateString('en-GB', { month: 'short' }).slice(0, 3) + '</small></span>';
    if (date.innerHTML !== html) date.innerHTML = html;
    date.setAttribute('aria-label', original.textContent.trim());
    show(original, false);
    if (date.nextSibling !== original) original.parentNode.insertBefore(date, original);
  }
  function placePencil() {
    var row = location.pathname === '/dashboard' && shortcuts();
    if (!row || !row.projects) { pencil.remove(); if (location.pathname !== '/dashboard') closeSheet(); return; }
    if (!ready(row.projects)) return;
    placeDate(row);
    if (pencil.parentNode === row.projects.parentNode) return;
    pencil.className = (row.routine || row.projects).className + ' tcioe-edit';
    row.projects.parentNode.appendChild(pencil);
  }

  // Today's card (list) or row (table) stands out, and the list opens scrolled to it.
  var scrolledTo = null;
  function markToday() {
    if (location.pathname !== '/routine') { scrolledTo = null; return; }
    var day = new Date().toLocaleDateString('en-US', { weekday: 'long' });
    [].forEach.call(live('main h2'), function (title) {
      var card = title.parentElement.parentElement;
      var today = title.textContent.trim() === day;
      card.toggleAttribute('data-tcioe-today', today);
      if (today && !scrolledTo) {
        scrolledTo = card;
        requestAnimationFrame(function () { card.scrollIntoView({ block: 'start' }); });
      }
    });
    [].forEach.call(live('main tbody tr'), function (row) {
      row.toggleAttribute('data-tcioe-today', !!row.cells[0] && row.cells[0].textContent.trim() === day);
    });
  }

  function safely(step) {
    try { step(); } catch (error) { console.warn('TCIOE: a feature failed', error); }
  }

  // Home's "All results" button leads to every service instead.
  function allServices() {
    if (location.pathname !== '/dashboard') return;
    var link = live('main a.pill[href="/results"]')[0];
    if (!link || !link.firstChild || link.firstChild.textContent.trim() !== 'All results') return;
    link.firstChild.textContent = 'All services';
    link.setAttribute('href', '/services');
    link.setAttribute('data-tcioe-services', '');
  }
  // The portal's router still remembers the old address, so the tap is handled here.
  document.addEventListener('click', function (event) {
    if (!event.target.closest('a[data-tcioe-services]')) return;
    event.preventDefault();
    event.stopPropagation();
    if (window.next && window.next.router) window.next.router.push('/services');
    else location.assign('/services');
  }, true);

  // Some alerts link to a /notices page the portal does not have; show the app's notices.
  document.addEventListener('click', function (event) {
    if (!event.target.closest('a[href="/notices"],a[href="https://tcioe.edu.np/notices"]')) return;
    event.preventDefault();
    event.stopPropagation();
    closeNotes();
    PortalApp.openNotices();
  }, true);

  // Mail, Drive, Calendar and other sites open in their own apps when the phone has them.
  document.addEventListener('click', function (event) {
    var link = event.target.closest('a[href]');
    if (!link || !/^(https?:|\/google-sso)/.test(link.getAttribute('href'))) return;
    if (!PortalApp.openElsewhere(link.href)) return;
    event.preventDefault();
    event.stopPropagation();
  }, true);

  // Passkeys work in the app once the college lists it. Until then, this is the way to add one.
  var viaBrowser = document.createElement('button');
  viaBrowser.type = 'button';
  viaBrowser.textContent = 'Or add it in your browser';
  viaBrowser.style.cssText = 'display:block;width:100%;margin-top:4px;padding:4px 16px 10px;text-align:right;font-size:12px;text-decoration:underline;opacity:.75;background:none;border:0;color:inherit';
  viaBrowser.onclick = function () { PortalApp.openInBrowser(location.href); };
  function passkeyInBrowser() {
    var add = [].slice.call(live('main button')).filter(function (node) {
      return node.textContent.trim() === 'Add a passkey';
    })[0];
    if (!add) { viaBrowser.remove(); return; }
    var row = add.closest('form') || add.parentNode;
    if (row.nextSibling !== viaBrowser) row.parentNode.insertBefore(viaBrowser, row.nextSibling);
  }

  // The portal's service tiles open a new window. Its own pages are better in place, with the
  // bottom bar and theme; Google sign-in and other sites still get their own window.
  document.addEventListener('click', function (event) {
    var link = event.target.closest('a[target="_blank"]');
    var href = link && link.getAttribute('href');
    if (!href || href.charAt(0) !== '/' || href.indexOf('/google-sso') === 0 || !window.next || !window.next.router) return;
    event.preventDefault();
    event.stopPropagation();
    window.next.router.push(href);
  }, true);

  // Reads the course from the account page once, for picking notices. It stays on the phone.
  var askedCourse = false;
  function learnCourse() {
    if (askedCourse || location.pathname.indexOf('/login') === 0 || PortalApp.course()) return;
    askedCourse = true;
    fetch('/account', { credentials: 'same-origin' }).then(function (reply) { return reply.text(); }).then(function (html) {
      var text = new DOMParser().parseFromString(html, 'text/html').body.textContent;
      var found = /Program\W{0,6}(BCT|BEI|BCE|BAR|BME|BAM|BIE)/.exec(text);
      if (found) PortalApp.setCourse(found[1]);
    }).catch(function () {});
  }

  // Controls go into the portal's own layout as soon as React has taken over the spot they go
  // beside. Waiting for the whole page to finish loading could take many seconds.
  function ready(node) {
    return !!node && (document.readyState === 'complete' ||
      Object.keys(node).some(function (key) { return key.indexOf('__reactFiber') === 0; }));
  }
  window.tcioeReady = ready;
  // The phone layout resizes everything, so it goes on before the first frame, not a tick later.
  function phone() {
    var menu = document.querySelector('[aria-label="Open navigation"]');
    var signedOut = /^\/($|login|forgot-password)/.test(location.pathname);
    // Until the portal has drawn its menu button, go by the screen's width.
    document.documentElement.classList.toggle('tcioe-phone',
      menu ? !!menu.offsetParent : !signedOut && innerWidth < 1024);
  }
  function place() {
    phone();
    // Each on its own, so a change to the portal that breaks one feature leaves the rest working.
    [placeButtons,
      markClock, placeLockSwitch, passkeyInBrowser, readRoutine, placePencil, applyParts, allServices, preferList, markToday].forEach(safely);
  }

  // The portal swaps pages without reloading, so keep checking what belongs on screen.
  function update() {
    var rail = document.getElementById('portal-activity-rail');
    keepAlerts(rail);
    if (!rail && !savedAlerts.isConnected) closeNotes();
    // The live list has arrived: it takes the saved one's place.
    if (savedAlerts.isConnected && rail && rail.querySelector('li')) { savedAlerts.remove(); openNotes(); }
    var last = !rail && lastAlerts();
    var unread = rail ? /(\d+) new/.exec(rail.textContent) : last && last.count && [0, last.count];
    dot.style.display = unread ? '' : 'none';
    if (unread) dot.textContent = unread[1];
    buttons.forEach(function (button) {
      button.classList.toggle('on', button.path === location.pathname);
    });
    safely(readColor);
    place();
    safely(learnCourse);
    if (location.pathname.indexOf('/login') === 0) PortalApp.signedOut();
  }
  document.documentElement.appendChild(bar);
  document.documentElement.appendChild(scrim);
  document.documentElement.appendChild(sheet);

  // Put the app's controls in as soon as the portal draws its own, not on the next timer tick.
  var queued = false;
  new MutationObserver(function () {
    if (queued) return;
    queued = true;
    requestAnimationFrame(function () { queued = false; place(); });
  }).observe(document.documentElement, { childList: true, subtree: true });

  // The portal changes page without reloading: react at once.
  var lastPath = location.pathname;
  function moved() {
    if (location.pathname === lastPath) return;
    lastPath = location.pathname;
    requestAnimationFrame(function () {
      update();
      [].forEach.call(document.querySelectorAll('main > div:not(.sticky)'), function (page) {
        window.tcioeMove(page, [{ opacity: .6 }, { opacity: 1 }], 130);
      });
    });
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
