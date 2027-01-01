// The portal can take many seconds to send a page, showing grey placeholders meanwhile. For the
// pages visited most, the last complete one is shown over them until the live one has arrived.
(function () {
  if (window.tcioeCache || location.hostname !== 'portal.tcioe.edu.np') return;
  window.tcioeCache = true;

  var PAGES = ['/dashboard', '/routine', '/classroom', '/results', '/marks'];
  var KEY = 'tcioe.copy:';

  var style = document.createElement('style');
  style.textContent = [
    '.tcioe-copy{position:fixed;z-index:20;overflow:auto;background:#fff}',
    'html.tcioe-dark .tcioe-copy{background:#000}',
    // Still fetching: a hairline that slides along the top, in the text's colour.
    '.tcioe-line{position:fixed;height:2px;overflow:hidden;z-index:31;pointer-events:none;color:#14161a}',
    'html.tcioe-dark .tcioe-line{color:#f3f4f6}',
    '.tcioe-line::after{content:"";position:absolute;top:0;bottom:0;left:0;width:30%;background:linear-gradient(90deg,transparent,currentColor,transparent);animation:tcioe-slide 1.1s ease-in-out infinite}',
    '@keyframes tcioe-slide{from{transform:translateX(-100%)}to{transform:translateX(334%)}}',
    '@media (scripting: none){.tcioe-copy,.tcioe-line{display:none!important}}'
  ].join('');
  document.documentElement.appendChild(style);

  var shown = null, line = null, shownPath = '', since = 0;
  function drop() {
    if (shown) shown.remove();
    if (line) line.remove();
    shown = line = null;
  }
  // They are this student's pages: signed out, they go.
  function forget() {
    PAGES.concat('alerts', 'name').forEach(function (path) { localStorage.removeItem(KEY + path); });
  }
  function stored(path) {
    try {
      var copy = JSON.parse(localStorage.getItem(KEY + path));
      return copy && Date.now() - copy.at < 7 * 86400000 ? copy : null;
    } catch (e) {
      return null;
    }
  }

  // Just under the portal's header, which lies over the top of the page.
  function hairline(box) {
    var menu = document.querySelector('[aria-label="Open navigation"]');
    var header = menu && menu.closest('.sticky');
    var under = (header && header.getBoundingClientRect().bottom) || Math.max(box.top, 0) + 60;
    var node = document.createElement('div');
    node.className = 'tcioe-line';
    node.setAttribute('role', 'progressbar');
    node.setAttribute('aria-label', 'Updating');
    node.style.cssText = 'top:' + under + 'px;left:' + box.left + 'px;width:' + box.width + 'px';
    return document.body.appendChild(node);
  }

  // The copy stays until the app's own buttons are on the live page too, so nothing pops in.
  function complete(main) {
    return Date.now() - since > 6000 || ['.tcioe-edit', '.tcioe-todo'].every(function (part) {
      return !shown.querySelector(part) || !!main.querySelector(part);
    });
  }

  // Pulled down to refresh: fetch the page's data again and change what differs, in place.
  // Reloading the whole portal would blank the screen and build it all again.
  window.tcioeRefresh = function () {
    var router = window.next && window.next.router;
    var main = document.querySelector('main');
    var path = location.pathname;
    if (!navigator.onLine || !router || !router.refresh || !main || path === '/' || path.indexOf('/login') === 0) return false;
    var bar = hairline(main.getBoundingClientRect());
    var watch = new PerformanceObserver(function (list) {
      var arrived = list.getEntries().some(function (entry) {
        return entry.name.indexOf(path) >= 0 && entry.name.indexOf('_rsc=') >= 0;
      });
      if (arrived) end();
    });
    function end() {
      watch.disconnect();
      clearTimeout(limit);
      setTimeout(function () { bar.remove(); }, 250);
    }
    var limit = setTimeout(end, 20000);
    watch.observe({ type: 'resource' });
    router.refresh();
    return true;
  };

  var told = false;
  // Tells the app there is something to look at, once per page load.
  function tell(main) {
    if (told || !main || !window.PortalApp || !PortalApp.painted) return;
    if (!shown && (main.querySelector('.skeleton') || !main.querySelector('h1, h2'))) return;
    told = true;
    requestAnimationFrame(function () { requestAnimationFrame(function () { PortalApp.painted(); }); });
  }

  function show() {
    var path = location.pathname;
    var main = document.querySelector('main');
    var loading = !!main && !!main.querySelector('.skeleton');
    if (shown && (path !== shownPath || (!loading && main && complete(main)))) drop();
    if (!loading || shown || !document.body) return;
    var copy = PAGES.indexOf(path) >= 0 && stored(path);
    if (!copy) return;
    var box = main.getBoundingClientRect();
    var bar = document.querySelector('.tcioe-bar');
    var bottom = innerHeight - (bar ? bar.offsetHeight : 0);
    shown = document.createElement('div');
    shown.className = 'tcioe-copy';
    shownPath = path;
    var top = Math.max(box.top, 0);
    shown.style.cssText = 'top:' + top + 'px;left:' + box.left + 'px;width:' + box.width + 'px;height:' + (bottom - top) + 'px';
    var page = shown.appendChild(document.createElement('main'));
    page.className = copy.cls;
    page.innerHTML = copy.html;
    // It is a picture of the page: it scrolls, but nothing on it acts.
    shown.addEventListener('click', function (event) {
      event.preventDefault();
      event.stopPropagation();
    }, true);
    document.body.appendChild(shown);
    if (window.tcioeEnter) window.tcioeEnter(page);
    line = hairline(box);
    since = Date.now();
  }

  // A page is read only once it has been quiet for two ticks after changing, not every second.
  var changed = true, steady = 0, seen = '';
  function keep() {
    var path = location.pathname;
    if (path === '/' || path.indexOf('/login') === 0) { forget(); return; }
    if (path !== seen) { seen = path; changed = true; }
    if (changed) { changed = false; steady = 0; return; }
    if (steady > 1 || ++steady < 2) return;
    var main = document.querySelector('main');
    if (PAGES.indexOf(path) < 0 || !main || main.querySelector('.skeleton') || main.innerText.length < 100) return;
    try {
      localStorage.setItem(KEY + path, JSON.stringify({ at: Date.now(), cls: main.className, html: main.innerHTML }));
    } catch (e) {
      forget();
    }
  }

  window.tcioeWatch(function (changes) {
    var main = document.querySelector('main');
    if (main && changes.some(function (change) { return main.contains(change.target); })) changed = true;
    show();
    tell(main);
  });
  window.tcioeTick(function () { show(); keep(); });
  show();
})();
