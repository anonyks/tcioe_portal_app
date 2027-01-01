// One watcher and one slow timer, shared by every script the app adds. Changes are handled together,
// at most once a frame and before it is drawn; what the app itself changes meanwhile is not
// reported back to it.
(function () {
  if (window.tcioeWatch) return;
  var watching = [], ticking = [], found = [], queued = false;
  function run(list, changes) {
    list.forEach(function (step) {
      try { step(changes); } catch (error) { console.error(error); }
    });
  }
  var observer = new MutationObserver(function (changes) {
    found = found.concat(changes);
    if (queued) return;
    queued = true;
    requestAnimationFrame(function () {
      var changes = found.concat(observer.takeRecords());
      found = [];
      queued = false;
      run(watching, changes);
      observer.takeRecords();
    });
  });
  observer.observe(document, { subtree: true, childList: true, characterData: true });
  window.tcioeWatch = function (step) { watching.push(step); };
  window.tcioeTick = function (step) { ticking.push(step); };
  setInterval(function () { if (!document.hidden) run(ticking); }, 3000);
})();

// Runs before the portal's own scripts. The portal sets its theme on an inner element, so the
// loading layer it shows between pages has none and flashes white. Setting it on <html> as well
// keeps every layer in the same theme.
(function () {
  if (window.tcioeTheme || location.hostname !== 'portal.tcioe.edu.np') return;
  window.tcioeTheme = true;

  // Light until the student picks dark with the portal's own button.
  if (!localStorage.getItem('portal.theme')) localStorage.setItem('portal.theme', 'light');

  // When the portal's own code crashes it leaves only "Application error" on screen. The app
  // loads the page again instead, and notes what broke.
  var lastError = '', told = false;
  window.addEventListener('error', function (event) { lastError = String(event.message || ''); });
  window.addEventListener('unhandledrejection', function (event) { lastError = String(event.reason); });
  window.tcioeWatch(function () {
    var title = document.querySelector('h2');
    if (told || !title || !/^Application error: a (client|server)-side exception/.test(title.textContent)) return;
    if (!window.PortalApp || !PortalApp.crashed) return;
    told = true;
    document.documentElement.style.visibility = 'hidden';
    PortalApp.crashed(lastError);
  });

  // Whether something visible is still loading. The portal keeps hidden placeholders on Home
  // for good, which must not count.
  window.tcioeBusy = function (root) {
    return !!root && [].some.call(root.querySelectorAll('.skeleton'), function (node) {
      return node.getClientRects().length > 0;
    });
  };

  var settle;
  var still = document.createElement('style');
  still.textContent = 'html.tcioe-switching *,html.tcioe-switching *::before,html.tcioe-switching *::after{transition:none!important}';
  if (document.documentElement) document.documentElement.appendChild(still);

  function apply() {
    var root = document.documentElement;
    if (!root) return;
    if (!still.isConnected) root.appendChild(still);
    var inner = document.querySelector('body [data-theme]');
    var theme = (inner && inner.getAttribute('data-theme')) || localStorage.getItem('portal.theme') || 'light';
    var changed = root.getAttribute('data-theme') !== theme;
    if (changed) {
      root.classList.add('tcioe-switching');
      clearTimeout(settle);
      settle = setTimeout(function () { root.classList.remove('tcioe-switching'); }, 150);
      root.setAttribute('data-theme', theme);
    }
    root.classList.toggle('tcioe-dark', theme === 'dark');
    root.style.colorScheme = theme;
    root.style.backgroundColor = theme === 'dark' ? '#000' : '';
    // The app's bottom bar and the phone's bars follow at once, not on the next timer tick.
    if (changed && window.tcioeRecolor) window.tcioeRecolor();
  }
  new MutationObserver(apply).observe(document, { subtree: true, attributes: true, attributeFilter: ['data-theme'] });
  window.tcioeWatch(apply);
  apply();
})();
