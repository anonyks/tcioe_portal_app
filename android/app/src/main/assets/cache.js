// The portal can take many seconds to send a page, showing grey placeholders meanwhile. For the
// pages visited most, the last complete one is shown over them until the live one has arrived.
(function () {
  if (window.tcioeCache || location.hostname !== 'portal.tcioe.edu.np') return;
  window.tcioeCache = true;

  var PAGES = ['/dashboard', '/routine', '/results', '/marks'];
  var KEY = 'tcioe.copy:';

  var style = document.createElement('style');
  style.textContent = [
    '.tcioe-copy{position:fixed;z-index:20;overflow:auto;background:#fff}',
    'html.tcioe-dark .tcioe-copy{background:#000}',
    // Still fetching: a hairline that slides along the top, in the text's colour.
    '.tcioe-line{position:fixed;height:2px;overflow:hidden;z-index:31;pointer-events:none;color:#14161a}',
    'html.tcioe-dark .tcioe-line{color:#f3f4f6}',
    '.tcioe-line::after{content:"";position:absolute;top:0;bottom:0;width:30%;background:linear-gradient(90deg,transparent,currentColor,transparent);animation:tcioe-slide 1.1s ease-in-out infinite}',
    '@keyframes tcioe-slide{from{left:-30%}to{left:100%}}',
    '@media (scripting: none){.tcioe-copy,.tcioe-line{display:none!important}}'
  ].join('');
  document.documentElement.appendChild(style);

  var shown = null, line = null, shownPath = '';
  function drop() {
    if (shown) shown.remove();
    if (line) line.remove();
    shown = line = null;
  }
  // They are this student's pages: signed out, they go.
  function forget() {
    PAGES.forEach(function (path) { localStorage.removeItem(KEY + path); });
  }
  function stored(path) {
    try {
      var copy = JSON.parse(localStorage.getItem(KEY + path));
      return copy && Date.now() - copy.at < 7 * 86400000 ? copy : null;
    } catch (e) {
      return null;
    }
  }

  function show() {
    var path = location.pathname;
    var main = document.querySelector('main');
    var loading = !!main && !!main.querySelector('.skeleton');
    if (shown && (!loading || path !== shownPath)) drop();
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
    // Just under the portal's header, which lies over the top of the page.
    var menu = document.querySelector('[aria-label="Open navigation"]');
    var header = menu && menu.closest('.sticky');
    var under = (header && header.getBoundingClientRect().bottom) || top + 60;
    line = document.createElement('div');
    line.className = 'tcioe-line';
    line.setAttribute('role', 'progressbar');
    line.setAttribute('aria-label', 'Updating');
    line.style.cssText = 'top:' + under + 'px;left:' + box.left + 'px;width:' + box.width + 'px';
    document.body.appendChild(line);
  }

  var last = '', steady = 0;
  function keep() {
    var path = location.pathname;
    if (path === '/' || path.indexOf('/login') === 0) { forget(); return; }
    var main = document.querySelector('main');
    if (PAGES.indexOf(path) < 0 || !main || main.querySelector('.skeleton') || main.innerText.length < 100) {
      steady = 0;
      return;
    }
    // Only a page that has stopped changing is worth keeping.
    var html = main.innerHTML;
    steady = html === last ? steady + 1 : 0;
    last = html;
    if (steady !== 2) return;
    try {
      localStorage.setItem(KEY + path, JSON.stringify({ at: Date.now(), cls: main.className, html: html }));
    } catch (e) {
      forget();
    }
  }

  var queued = false;
  new MutationObserver(function () {
    if (queued) return;
    queued = true;
    requestAnimationFrame(function () { queued = false; show(); });
  }).observe(document.documentElement, { childList: true, subtree: true });
  setInterval(function () { show(); keep(); }, 1000);
  show();
})();
