// Added to every portal page by the app.
(function () {
  if (window.tcioeApp) return;
  window.tcioeApp = true;

  // The portal scrolls inside its own panels, which the web view cannot see. On each touch,
  // report whether everything under the finger is at the top; only then may a swipe refresh.
  document.addEventListener('touchstart', function (event) {
    var node = event.target;
    while (node && node.nodeType === 1 && node.scrollTop <= 0) node = node.parentElement;
    PortalApp.touched(!node || node.nodeType !== 1);
  }, { capture: true, passive: true });

  if (location.hostname !== 'portal.tcioe.edu.np') return;

  // Phone layout added by the app: a bottom bar, and a full-screen view of the portal's
  // notification panel, which the portal itself only shows on screens 1280px or wider.
  var style = document.createElement('style');
  style.textContent = [
    '.tcioe-bar{position:fixed;left:0;right:0;bottom:0;height:62px;z-index:32;display:none;border-top:1px solid rgba(128,128,128,.25)}',
    '.tcioe-bar button{flex:1;position:relative;border:0;background:none;color:inherit;opacity:.6;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;font:600 11px sans-serif}',
    '.tcioe-bar button.on{opacity:1;color:#4c6fd8}',
    '.tcioe-dot{position:absolute;top:6px;left:54%;min-width:16px;height:16px;border-radius:8px;background:#e5484d;color:#fff;font:700 10px/16px sans-serif;text-align:center}',
    'html.tcioe-phone .tcioe-bar{display:flex}',
    'html.tcioe-phone .h-dvh{height:calc(100dvh - 62px)!important}',
    'html.tcioe-phone button:has(>svg.lucide-bug){margin-bottom:62px}',
    '.tcioe-close{position:fixed;bottom:22px;left:50%;transform:translateX(-50%);z-index:61;border:0;border-radius:22px;height:44px;padding:0 28px;box-shadow:0 2px 10px rgba(0,0,0,.3);background:#2e3a80;color:#fff;font:600 14px sans-serif;display:none}',
    'html.tcioe-notes .tcioe-close{display:block}',
    'html.tcioe-notes #portal-activity-rail{display:block!important;position:fixed!important;top:0;right:0;bottom:0;left:0;width:100%!important;z-index:60;border:0!important}',
    'html.tcioe-notes #portal-activity-rail>*{width:100%!important;max-width:100%!important}'
  ].join('');
  document.head.appendChild(style);

  function icon(paths) {
    return '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + paths + '</svg>';
  }
  var close = document.createElement('button');
  close.className = 'tcioe-close';
  close.textContent = 'Close';

  function closeNotes() {
    var wasOpen = document.documentElement.classList.contains('tcioe-notes');
    document.documentElement.classList.remove('tcioe-notes');
    return wasOpen;
  }
  window.tcioeCloseNotes = closeNotes;
  close.onclick = closeNotes;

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
    ['Results', '/results', '<circle cx="12" cy="8" r="6"/><path d="m8.5 13.5-1.5 8 5-3 5 3-1.5-8"/>'],
    ['Notices', null, '<path d="M5 3h10l4 4v14H5z"/><path d="M9 12h6M9 16h6"/>'],
    ['Alerts', null, '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>']
  ].map(function (item) {
    var button = document.createElement('button');
    button.innerHTML = icon(item[2]) + '<span>' + item[0] + '</span>';
    button.onclick = function () {
      if (item[1]) go(item[1]);
      else if (item[0] === 'Notices') PortalApp.openNotices();
      else openNotes();
    };
    button.path = item[1];
    bar.appendChild(button);
    return button;
  });
  var dot = document.createElement('span');
  dot.className = 'tcioe-dot';
  buttons[4].appendChild(dot);

  // Following a notification leaves the panel, so the page it opens is not hidden behind it.
  document.addEventListener('click', function (event) {
    if (event.target.closest('#portal-activity-rail a')) setTimeout(closeNotes, 50);
  }, true);

  // The page colour as red, green, blue, whatever notation the portal's theme uses.
  var pageColor = '#ffffff';
  var canvas = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  function readColor() {
    var page = document.querySelector('.bg-app') || document.body;
    var color = getComputedStyle(page).backgroundColor;
    canvas.clearRect(0, 0, 1, 1);
    canvas.fillStyle = color;
    canvas.fillRect(0, 0, 1, 1);
    var p = canvas.getImageData(0, 0, 1, 1).data;
    if (p[3] < 200) return;
    pageColor = color;
    bar.style.background = color;
    bar.style.color = getComputedStyle(page).color;
    PortalApp.colors(p[0], p[1], p[2]);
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
  }
  document.body.appendChild(bar);
  document.body.appendChild(close);
  update();
  setInterval(update, 700);
})();
