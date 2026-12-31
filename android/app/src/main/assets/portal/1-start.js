// Added to every portal page by the app.
(function () {
  if (window.tcioeApp) return;
  window.tcioeApp = true;

  // The portal scrolls inside its own panels, which the web view cannot see. On each touch,
  // report whether everything under the finger is at the top; only then may a swipe refresh.
  document.addEventListener('touchstart', function (event) {
    var node = event.target;
    while (node && node.nodeType === 1 && node.scrollTop <= 0) {
      if (node.scrollWidth > node.clientWidth + 8 && /auto|scroll/.test(getComputedStyle(node).overflowX)) break;
      node = node.parentElement;
    }
    PortalApp.touched(!node || node.nodeType !== 1);
  }, { capture: true, passive: true });

  if (location.hostname !== 'portal.tcioe.edu.np') return;

  // Phone layout added by the app: a bottom bar, and a floating view of the portal's
  // notification panel, which the portal itself only shows on screens 1280px or wider.
