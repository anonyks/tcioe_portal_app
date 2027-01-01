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
  var keptAlerts = '', alertsChanged = true;
  function keepAlerts(rail) {
    var list = rail && rail.querySelector('.scroll-slim');
    if (!list || !list.querySelector('li')) return;
    var count = /(\d+) new/.exec(rail.textContent);
    var copy = JSON.stringify({ html: list.innerHTML, count: count ? count[1] : '' });
    if (copy === keptAlerts) return;
    keptAlerts = copy;
    try { localStorage.setItem(ALERTS, copy); } catch (full) {}
    if (PortalApp.alertsChanged) PortalApp.alertsChanged();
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
    var busy = window.tcioeBusy(document) || document.querySelector('.tcioe-copy') || document.documentElement.classList.contains('tcioe-notes') || (location.pathname !== '/dashboard' && window.tcioeFailed && window.tcioeFailed());
    shownFor = busy ? 0 : shownFor + 1;
    if (shownFor === 2 && savedPath !== shownPath && !(Date.now() - savedAt[shownPath] < 600000)) {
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
  // For the app, when a pop-up is tapped.
  window.tcioeAlerts = function () {
    if (!document.querySelector('[aria-label="Open navigation"]')) return false;
    openNotes();
    return document.documentElement.classList.contains('tcioe-notes');
  };
  // The side menu's own link changes page without reloading the whole portal.
  function go(path) {
    closeNotes();
    var link = document.querySelector('aside a[href="' + path + '"]');
    if (link) link.click(); else if (!PortalApp.online || PortalApp.online()) location.href = path;
  }

