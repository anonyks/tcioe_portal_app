// Runs before the portal's own scripts. The portal sets its theme on an inner element, so the
// loading layer it shows between pages has none and flashes white. Setting it on <html> as well
// keeps every layer in the same theme.
(function () {
  if (window.tcioeTheme || location.hostname !== 'portal.tcioe.edu.np') return;
  window.tcioeTheme = true;

  // Start in the phone's theme, so the portal does not load light and then switch.
  var phone = PortalApp.systemDark() ? 'dark' : 'light';
  if (localStorage.getItem('tcioe.phoneTheme') !== phone) {
    localStorage.setItem('tcioe.phoneTheme', phone);
    localStorage.setItem('portal.theme', phone);
  }

  function apply() {
    var root = document.documentElement;
    if (!root) return;
    var inner = document.querySelector('body [data-theme]');
    var theme = (inner && inner.getAttribute('data-theme')) || localStorage.getItem('portal.theme') || phone;
    if (root.getAttribute('data-theme') !== theme) root.setAttribute('data-theme', theme);
    root.classList.toggle('tcioe-dark', theme === 'dark');
    root.style.colorScheme = theme;
    root.style.backgroundColor = theme === 'dark' ? '#000' : '';
  }
  new MutationObserver(apply).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-theme', 'class'] });
  apply();
})();
