// Runs before the portal's own scripts. The portal sets its theme on an inner element, so the
// loading layer it shows between pages has none and flashes white. Setting it on <html> as well
// keeps every layer in the same theme.
(function () {
  if (window.tcioeTheme || location.hostname !== 'portal.tcioe.edu.np') return;
  window.tcioeTheme = true;

  // Light until the student picks dark with the portal's own button.
  if (!localStorage.getItem('portal.theme')) localStorage.setItem('portal.theme', 'light');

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
  new MutationObserver(apply).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-theme', 'class'] });
  apply();
})();
