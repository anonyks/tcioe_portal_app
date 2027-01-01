// The portal can take many seconds to send a page, showing grey placeholders meanwhile. For the
// pages visited most, the last complete one is shown over them until the live one has arrived.
(function () {
  if (window.tcioeCache || location.hostname !== 'portal.tcioe.edu.np') return;
  window.tcioeCache = true;

  var PAGES = ['/dashboard', '/routine', '/classroom', '/results', '/marks'];
  var KEY = 'tcioe.copy:';

  var style = document.createElement('style');
  style.textContent = [
    '.tcioe-copy{position:fixed;z-index:30;overflow:auto;background:#fff}',
    'html.tcioe-dark .tcioe-copy{background:#000}',
    // Still fetching: a hairline that slides along the top, in the text's colour.
    '.tcioe-line{position:fixed;height:2px;overflow:hidden;z-index:31;pointer-events:none;color:#14161a}',
    'html.tcioe-dark .tcioe-line{color:#f3f4f6}',
    '.tcioe-line::after{content:"";position:absolute;top:0;bottom:0;left:0;width:30%;background:linear-gradient(90deg,transparent,currentColor,transparent);animation:tcioe-slide 1.1s ease-in-out infinite}',
    '@keyframes tcioe-slide{from{transform:translateX(-100%)}to{transform:translateX(334%)}}',
    // Says so without covering anything that can be pressed.
    '.tcioe-offline{position:fixed;left:50%;bottom:76px;transform:translateX(-50%);z-index:40;pointer-events:none;width:max-content;max-width:86vw;box-sizing:border-box;text-align:center;padding:7px 15px;border:1px solid rgba(128,128,128,.4);border-radius:18px;font:600 12px/1.45 sans-serif;background:#fff;color:#14161a}',
    '.tcioe-offline small{display:block;font:400 11px/1.45 sans-serif;opacity:.7}',
    'html.tcioe-dark .tcioe-offline{background:#111;color:#f3f4f6}',
    // The portal has a loading bar of its own along the very top: one line is enough.
    'body:has(.tcioe-line) div.fixed.inset-x-0.top-0.pointer-events-none[aria-hidden="true"]{display:none!important}',
    '@media (scripting: none){.tcioe-copy,.tcioe-line,.tcioe-offline{display:none!important}}'
  ].join('');
  document.documentElement.appendChild(style);

  var shown = null, line = null, shownPath = '', since = 0, retitled = null, readyAt = 0;
  // The portal sometimes builds its whole page again while changing tabs: the copy goes straight
  // back, before that can be seen.
  new MutationObserver(function () {
    if (shown && !shown.isConnected && document.body) document.body.appendChild(shown);
  }).observe(document.documentElement, { childList: true, subtree: true });
  function drop() {
    // The tap did not lead there after all: the header gets its own title back.
    if (retitled && location.pathname === retitled.at && retitled.node.nodeValue === retitled.to) retitled.node.nodeValue = retitled.from;
    retitled = null;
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
      return copy && Date.now() - copy.at < 60 * 86400000 ? copy : null;
    } catch (e) {
      return null;
    }
  }

  // Just under the portal's header, which lies over the top of the page.
  function hairline(box) {
    var menu = document.querySelector('[aria-label="Open navigation"]');
    var header = menu && menu.closest('.sticky');
    var under = (header && header.getBoundingClientRect().bottom) || Math.max(box.top, 0) + 60;
    // One line at a time: a second one would be left behind by whoever drew the first.
    [].forEach.call(document.querySelectorAll('.tcioe-line'), function (old) { old.remove(); });
    var node = document.createElement('div');
    node.className = 'tcioe-line';
    node.setAttribute('role', 'progressbar');
    node.setAttribute('aria-label', 'Updating');
    node.style.cssText = 'top:' + under + 'px;left:' + box.left + 'px;width:' + box.width + 'px';
    return document.body.appendChild(node);
  }

  // The copy stays until the app's own buttons are on the live page too, so nothing pops in.
  function complete(main) {
    return Date.now() - since > 6000 || ['.tcioe-edit', '.tcioe-todo', '[data-tcioe-today]'].every(function (part) {
      return !shown.querySelector(part) || !!main.querySelector(part);
    });
  }

  // Pulled down to refresh: fetch the page's data again and change what differs, in place.
  // Reloading the whole portal would blank the screen and build it all again.
  window.tcioeRefresh = function () {
    var router = window.next && window.next.router;
    var main = document.querySelector('main');
    var path = location.pathname;
    // Offline, a reload would only swap the page for an error: keep what is on screen.
    if (!online()) { window.tcioeNet(false); return true; }
    if (!router || !router.refresh || !main || path === '/' || path.indexOf('/login') === 0) return false;
    release();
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
    if (!shown && (window.tcioeBusy(main) || !main.querySelector('h1, h2'))) return;
    told = true;
    requestAnimationFrame(function () { requestAnimationFrame(function () { PortalApp.painted(); }); });
  }

  // The portal's own services fail at times and it says so on the page. Such a page is never
  // kept, so the last good copy survives.
  var FAILED = /could(n't| not) load|is unreachable|routine unavailable|request failed \(\d{3}\)/i;
  // What actually failed: the last request the portal made that came back with an error.
  var fault = null;
  if (window.PerformanceObserver) {
    new PerformanceObserver(function (list) {
      list.getEntries().forEach(function (entry) {
        if (!/fetch|xmlhttprequest/.test(entry.initiatorType) || !(entry.responseStatus >= 400)) return;
        var url = new URL(entry.name, location.href);
        if (url.search.indexOf('_rsc=') >= 0) return;
        fault = { page: location.pathname, status: entry.responseStatus, what: url.pathname.replace(/^\/(api\/)?/, ''), at: new Date() };
      });
    }).observe({ type: 'resource', buffered: true });
  }
  var KINDS = { 401: 'not signed in', 403: 'not allowed', 404: 'not found', 500: 'server error', 502: 'server not responding', 503: 'service unavailable', 504: 'server timed out' };
  // The error in full: the status and what was asked for, or else the portal's own sentence.
  function reason(main) {
    if (fault && fault.page === location.pathname) {
      return 'Error ' + fault.status + (KINDS[fault.status] ? ', ' + KINDS[fault.status] : '') + ' · ' + fault.what +
        ' · ' + fault.at.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    }
    var walk = document.createTreeWalker(main, NodeFilter.SHOW_TEXT), text;
    while ((text = walk.nextNode())) if (FAILED.test(text.nodeValue)) return text.nodeValue.trim();
    return '';
  }

  var verdict = null, judged = null;
  function failed(main) {
    // Kept per element: a swapped page brings a new one, which has to be read afresh.
    if (verdict === null || judged !== main) verdict = FAILED.test((judged = main).textContent);
    return verdict;
  }
  window.tcioeFailed = function () {
    var main = document.querySelector('main');
    return !!main && failed(main);
  };

  function title(node) {
    var walk = document.createTreeWalker(node, NodeFilter.SHOW_TEXT), text;
    while ((text = walk.nextNode())) if (text.nodeValue.trim() && !text.parentNode.closest('button')) return text;
    return null;
  }

  // Draws a kept page over the live one.
  function cover(copy, path, box) {
    // The live header stays uncovered, so its menu and buttons go on answering.
    var menu = document.querySelector('[aria-label="Open navigation"]');
    var header = menu && menu.closest('.sticky');
    var top = Math.max(box.top, header ? header.getBoundingClientRect().bottom : 0, 0);
    var bar = document.querySelector('.tcioe-bar');
    var bottom = innerHeight - (bar ? bar.offsetHeight : 0);
    shown = document.createElement('div');
    shown.className = 'tcioe-copy';
    shownPath = path;
    shown.style.cssText = 'top:' + top + 'px;left:' + box.left + 'px;width:' + box.width + 'px;height:' + (bottom - top) + 'px';
    var page = shown.appendChild(document.createElement('main'));
    page.className = copy.cls;
    page.innerHTML = copy.html;
    var twin = header && page.querySelector(':scope > .sticky');
    if (twin) {
      var mine = title(header), theirs = title(twin);
      if (mine && theirs && mine.nodeValue !== theirs.nodeValue) {
        retitled = { node: mine, from: mine.nodeValue, to: theirs.nodeValue, at: location.pathname };
        mine.nodeValue = theirs.nodeValue;
      }
      twin.remove();
    }
    // It is a picture of the page: its links still lead somewhere, and any other tap says why
    // nothing happened.
    shown.addEventListener('click', function (event) {
      event.preventDefault();
      event.stopPropagation();
      var link = event.target.closest('a[href]');
      var real = link && document.querySelector('aside a[href="' + link.getAttribute('href') + '"]');
      if (real) real.click();
      else if (!held) say(online() ? 'Still loading the live page' : "You're offline - saved copy");
    }, true);
    document.body.appendChild(shown);
    // The same colour as the page, so nothing flashes when the live one takes over.
    var paint = header && getComputedStyle(header).backgroundColor;
    if (paint && paint !== 'transparent' && paint !== 'rgba(0, 0, 0, 0)') shown.style.background = paint;
    var today = path === '/routine' && page.querySelector('[data-tcioe-today]');
    if (today) shown.scrollTop = today.getBoundingClientRect().top - shown.getBoundingClientRect().top - 12;

  }

  // Offline: the page on screen stays, and other tabs show their kept copy over it.
  function online() { return !window.PortalApp || !PortalApp.online || PortalApp.online(); }
  var note = null, held = '', under = '', broken = false;
  function release() {
    if (!held) return;
    held = window.tcioeView = '';
    broken = false;
    if (note) note.remove();
    drop();
  }
  function say(text, detail) {
    if (!document.body) return;
    if (!note) {
      note = document.createElement('div');
      note.className = 'tcioe-offline';
      note.setAttribute('role', 'status');
    }
    var both = text + '\n' + (detail || '');
    if (note.said !== both) {
      note.said = both;
      note.textContent = text;
      if (detail) note.appendChild(document.createElement('small')).textContent = detail;
    }
    if (!note.isConnected) document.body.appendChild(note);
  }
  window.tcioeNet = function (works) {
    if (!works) { say("You're offline"); return; }
    if (note) note.remove();
    var path = held;
    if (!path) return;
    release();
    var link = document.querySelector('aside a[href="' + path + '"]');
    if (link && path !== location.pathname) link.click();
  };
  // Opening another page offline would end in an error screen, so it is caught here.
  window.addEventListener('click', function (event) {
    if (!event.target.closest) return;
    // The menu button opens the app's own menu, which does not wait for the portal.
    if (window.PortalApp && PortalApp.menu && event.target.closest('[aria-label="Open navigation"]')) {
      event.preventDefault();
      event.stopImmediatePropagation();
      PortalApp.menu(window.tcioeView || location.pathname);
      return;
    }
    var link = event.target.closest('a[href]');
    if (!link || link.origin !== location.origin) return;
    if (online()) { head(link.pathname); return; }
    event.preventDefault();
    event.stopImmediatePropagation();
    var menu = document.querySelector('[aria-label="Close navigation"]');
    if (menu && menu.getBoundingClientRect().x >= 0) menu.click();
    var path = link.pathname, main = document.querySelector('main');
    if (path === location.pathname) { release(); window.tcioeNet(false); return; }
    var copy = PAGES.indexOf(path) >= 0 && stored(path);
    if (!copy || !main) { say("You're offline - that page isn't saved"); return; }
    var box = main.getBoundingClientRect();
    release();
    drop();
    cover(copy, path, box);
    held = window.tcioeView = path;
    under = location.pathname;
    say("You're offline - saved copy");
  }, true);

  // Online but slow: answer the tap at once, with the kept copy, while the page is fetched.
  var going = '';
  function arrive() {
    if (going) going = window.tcioeView = '';
  }
  function head(path) {
    arrive();
    if (path !== location.pathname) drop();
    if (PAGES.indexOf(path) < 0) return;
    var main = document.querySelector('main');
    if (path === location.pathname || !main) return;
    var box = main.getBoundingClientRect();
    var copy = stored(path);
    if (copy) cover(copy, path, box);
    shownPath = going = window.tcioeView = path;
    line = hairline(box);
    since = Date.now();
    setTimeout(function () {
      var menu = document.querySelector('[aria-label="Close navigation"]');
      if (menu && menu.getBoundingClientRect().x >= 0) menu.click();
    }, 0);
  }

  var ill = false, stale = '';
  // Back was pressed before the tapped page arrived.
  window.addEventListener('popstate', function () {
    verdict = null;
    if (going && location.pathname !== going) { arrive(); drop(); }
  });
  function show() {
    var path = location.pathname;
    if (going) {
      if (path !== going && Date.now() - since < 30000) return;
      if (path !== going) drop();
      arrive();
    }
    var main = document.querySelector('main');
    var loading = window.tcioeBusy(main);
    if (held) {
      // A copy standing in for a failed page goes as soon as the live one is well again.
      if (path === under && !(broken && main && !failed(main))) return;
      release();
    }
    // Home is left alone: only a part of it fails, and the rest of it still works.
    if (main && !loading && path !== '/dashboard' && PAGES.indexOf(path) >= 0 && failed(main)) {
      var why = reason(main);
      var old = stored(path);
      if (old && !FAILED.test(old.html)) {
        drop();
        cover(old, path, main.getBoundingClientRect());
        held = under = path;
        broken = true;
        say('College portal error - showing saved copy', why);
        return;
      }
    }
    // Online, yet the page says it could not load: that is the portal, and worth saying.
    var sick = !!main && !shown && !held && failed(main) && online();
    if (sick) say('College portal error', reason(main));
    else if (ill && note && !held && online()) note.remove();
    ill = sick;
    // The live page must stay whole for a moment: it can fall back to placeholders right after.
    var ready = !!shown && !loading && !!main && complete(main);
    if (!ready) readyAt = 0;
    else if (!readyAt) {
      readyAt = Date.now();
      setTimeout(show, 450);
    }
    if (shown && (path !== shownPath || (ready && Date.now() - readyAt >= 400))) drop();
    if (line && !shown && !loading) drop();
    if (note && !shown && !held && !ill && online()) note.remove();
    // A part of a page can stay a placeholder for good when its service is down. The live page
    // must not be left under a picture for that, with its buttons dead.
    if (stale !== path) stale = '';
    var patience = main && failed(main) ? 8000 : 30000;
    if (shown && !held && Date.now() - since > patience && main && main.querySelector('h1, h2')) { stale = path; drop(); }
    if (!loading || shown || !document.body || stale) return;
    var copy = PAGES.indexOf(path) >= 0 && stored(path);
    if (!copy) return;
    var box = main.getBoundingClientRect();
    cover(copy, path, box);
    line = hairline(box);
    since = Date.now();
  }

  // A page is read once, after it has been quiet for a tick since it last changed.
  var changed = true, steady = 0, seen = '';
  function keep() {
    var path = location.pathname;
    if (path === '/' || path.indexOf('/login') === 0) { forget(); return; }
    if (path !== seen) { seen = path; changed = true; }
    if (changed) { changed = false; steady = 0; return; }
    if (steady++) return;
    var main = document.querySelector('main');
    if (PAGES.indexOf(path) < 0 || !main || window.tcioeBusy(main) || main.innerText.length < 100 || (path !== '/dashboard' && failed(main))) return;
    // Home is kept even with a part failed, but never over a whole one from today.
    var old = path === '/dashboard' && failed(main) && stored(path);
    if (old && !FAILED.test(old.html) && Date.now() - old.at < 86400000) return;
    try {
      localStorage.setItem(KEY + path, JSON.stringify({ at: Date.now(), cls: main.className, html: main.innerHTML }));
    } catch (e) {
      forget();
    }
  }

  window.tcioeWatch(function (changes) {
    var main = document.querySelector('main');
    if (main && changes.some(function (change) { return main.contains(change.target); })) { changed = true; verdict = null; }
    show();
    tell(main);
  });
  // The notice follows the connection, and keeps a "not saved" message until the next change.
  var was = true;
  function watchNet() {
    var works = online();
    if (works !== was || (!works && !note)) window.tcioeNet(works);
    else if (!works && !note.isConnected && document.body) document.body.appendChild(note);
    was = works;
  }
  window.tcioeTick(function () { watchNet(); show(); keep(); tell(document.querySelector('main')); });
  show();
})();
