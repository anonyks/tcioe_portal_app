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

  // The portal only shows its notification panel on screens 1280px or wider. It is still
  // loaded on a phone, so add a bell that opens that same panel full screen.
  var style = document.createElement('style');
  style.textContent = [
    '.tcioe-bell{position:fixed;top:12px;right:62px;z-index:35;width:40px;height:40px;border:0;border-radius:20px;background:transparent;color:inherit;display:flex;align-items:center;justify-content:center}',
    '.tcioe-dot{position:absolute;top:4px;right:3px;min-width:16px;height:16px;border-radius:8px;background:#e5484d;color:#fff;font:700 10px/16px sans-serif;text-align:center}',
    '.tcioe-close{position:fixed;bottom:22px;left:50%;transform:translateX(-50%);z-index:61;border:0;border-radius:18px;height:44px;padding:0 28px;box-shadow:0 2px 10px rgba(0,0,0,.3);background:#186e62;color:#fff;font:600 14px sans-serif;display:none}',
    'html.tcioe-notes .tcioe-close{display:block}',
    'html.tcioe-notes .tcioe-bell{display:none}',
    'html.tcioe-notes #portal-activity-rail{display:block!important;position:fixed!important;top:0;right:0;bottom:0;left:0;width:100%!important;z-index:60;border:0!important}',
    'html.tcioe-notes #portal-activity-rail>*{width:100%!important;max-width:100%!important}'
  ].join('');
  document.head.appendChild(style);

  var bell = document.createElement('button');
  bell.className = 'tcioe-bell';
  bell.setAttribute('aria-label', 'Notifications');
  bell.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg><span class="tcioe-dot"></span>';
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
  bell.onclick = function () {
    var rail = document.getElementById('portal-activity-rail');
    var page = rail.closest('.bg-app') || document.body;
    rail.style.background = getComputedStyle(page).backgroundColor;
    document.documentElement.classList.add('tcioe-notes');
  };
  // Following a notification leaves the panel, so the page it opens is not hidden behind it.
  document.addEventListener('click', function (event) {
    if (event.target.closest('#portal-activity-rail a')) setTimeout(closeNotes, 50);
  }, true);

  // The portal swaps pages without reloading, so keep checking whether the bell belongs.
  function update() {
    var rail = document.getElementById('portal-activity-rail');
    var menu = document.querySelector('[aria-label="Open navigation"]');
    var show = !!(rail && menu && menu.offsetParent);
    bell.style.display = show ? '' : 'none';
    if (!rail) closeNotes();
    var unread = rail && /(\d+) new/.exec(rail.textContent);
    var dot = bell.querySelector('.tcioe-dot');
    dot.style.display = unread ? '' : 'none';
    if (unread) dot.textContent = unread[1];
  }
  document.body.appendChild(bell);
  document.body.appendChild(close);
  update();
  setInterval(update, 700);
})();
