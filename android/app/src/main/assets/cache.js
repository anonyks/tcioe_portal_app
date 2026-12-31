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
    '.tcioe-copy>p{position:sticky;bottom:8px;width:max-content;margin:0 auto;padding:4px 12px;border-radius:12px;background:rgba(127,127,127,.9);color:#fff;font:12px sans-serif}',
    '@media (scripting: none){.tcioe-copy{display:none!important}}'
  ].join('');
  document.documentElement.appendChild(style);

  var shown = null, shownPath = '';
  function drop() {
    if (shown) shown.remove();
    shown = null;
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
    var note = shown.appendChild(document.createElement('p'));
    note.textContent = 'Saved ' + new Date(copy.at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) + ' \u00b7 updating';
    // It is a picture of the page: it scrolls, but nothing on it acts.
    shown.addEventListener('click', function (event) {
      event.preventDefault();
      event.stopPropagation();
    }, true);
    document.body.appendChild(shown);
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
